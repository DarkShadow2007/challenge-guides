/* Battles against another person, for every guide (Pokémon Champions, main games, cards, GO). The two phones are connected by ../worker/index.js, which only passes messages on:
   no names, no accounts, no chat. NET.join / NET.make / NET.quick open a room, NET.ui draws the page before the battle. A phone that goes to sleep comes back by itself: every message has
   a number, and after a break each side sends again what the other one doesn't have. Texts: i18n-net.js */
'use strict';
const NET = window.NET = (() => {
  const ABC = 'BCDFGHJKLMNPQRSTVWXZ', HOST = () => (window.NETHOST || location.origin).replace(/^http/, 'ws'), rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => ABC[x % ABC.length]).join('');
  const me = () => { let v = ''; try { v = sessionStorage.getItem('netme') || ''; if (!v) sessionStorage.setItem('netme', v = rnd(16).toLowerCase()); } catch (e) { v = me.v = me.v || rnd(16).toLowerCase(); } return v; };
  /* st: off | wait (quick match) | open (room, nobody else yet) | on (both there) | lost (the other one is away) | re (we are away) | bad (why) */
  let N = null;
  const VER = 1, ON = {}, fire = (k, x, y) => { const f = ON[k]; if (f) f(x, y); }, state = (st, why) => { if (!N) return; N.st = st; N.why = why || ''; fire('state', st, N.why); };
  const raw = o => { try { if (N && N.ws && N.ws.readyState === 1) { N.ws.send(JSON.stringify(o)); return true; } } catch (e) {} return false; };
  function sock(url, msg) {
    const n = N; let ws; try { ws = new WebSocket(url); } catch (e) { return retry(); }
    n.ws = ws; n.url = url; const t = setTimeout(() => { if (ws.readyState === 0) ws.close(); }, 9000); let alive = Date.now();
    const ping = setInterval(() => { if (n.ws !== ws) return clearInterval(ping); if (Date.now() - alive > 45000) { ws.close(); return drop(); } if (ws.readyState === 1) ws.send('ping'); }, 15000);
    const drop = () => { clearTimeout(t); clearInterval(ping); if (N !== n || n.ws !== ws) return; n.ws = null; if (!n.end) retry(); };
    ws.onmessage = e => { alive = Date.now(); if (N !== n || n.ws !== ws || e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } n.tries = 0; msg(d, ws); }; ws.onclose = ws.onerror = drop;
  }
  function retry() { const n = N; if (!n || n.end) return; n.tries = (n.tries || 0) + 1; if (n.tries > (n.live ? 40 : 4)) return stop('net'); if (n.st !== 're') state('re'); clearTimeout(n.rt); n.rt = setTimeout(() => { if (N === n && !n.ws && !n.end) n.line && !n.code ? line() : room(); }, Math.min(6000, 400 * n.tries * n.tries)); }
  const stop = why => { if (!N) return; N.end = 1; if (N.ws) try { N.ws.close(); } catch (e) {} N.ws = null; state('bad', why); };
  /* ---- the room ---- */
  const room = () => sock(`${HOST()}/api/room/${N.code}?me=${me()}&g=${encodeURIComponent(N.g)}${N.make ? '&new=1' : ''}`, rmsg);
  function rmsg(d, ws) {
    if (d.$) {
      if (d.$ === 'hi') { N.seat = d.seat; N.make = 0; N.live = 1; if (d.on) hello(); else { state(N.met ? 'lost' : 'open'); if (N.line && !N.met) { clearTimeout(N.no); N.no = setTimeout(() => { if (N && N.line && N.st === 'open') { const g = N.g; leave(1); quick(g); } }, 12000); } } }
      else if (d.$ === 'peer') { if (d.on) hello(); else if (!N.end) state('lost'); }
      else if (d.$ === 'taken') { N.code = rnd(5); N.ws = null; room(); }
      else if (d.$ === 'other' && d.g) N.og = d.g; else stop(d.$); return;
    }
    if (d.h != null) { N.out = N.out.filter(x => x.n > d.h); if (d.v !== VER) return stop('ver'); clearTimeout(N.no); N.met = 1; for (const x of N.out) raw(x); const f = N.st !== 'on'; if (!d.r) raw({h:N.got, v:VER, r:1}); if (f) { state('on'); } return; }
    if (d.a) { N.out = N.out.filter(x => x.n > d.a); if (!d.n) return; }
    if (d.f) return fire('fast', d.f); if (d.n !== N.got + 1) { if (d.n > N.got + 1) raw({h:N.got, v:VER}); return; }
    N.got = d.n; clearTimeout(N.at); N.at = setTimeout(() => raw({a:N ? N.got : 0}), 400); fire('msg', d.d);
  }
  const hello = () => raw({h:N.got, v:VER});
  const open = (g, code, make, o) => { leave(1); N = {g, code, make, out:[], n:0, got:0, st:'', seat:make ? 0 : 1, ...o}; state('open'); room(); };
  const send = d => { if (!N || N.end) return; const x = {n:++N.n, a:N.got, d}; N.out.push(x); if (N.out.length > 400) return stop('net'); if (N.st === 'on') raw(x); };
  const leave = q => { if (!N) return; const n = N; if (!q) fire('left'); n.end = 1; clearTimeout(n.no); clearTimeout(n.rt); clearTimeout(n.at); if (n.ws) { const w = n.ws; n.ws = null; setTimeout(() => { try { w.close(1000); } catch (e) {} }, 150); } N = null; };
  /* ---- quick match: wait in line, then both get the same room ---- */
  const line = () => sock(`${HOST()}/api/line/${encodeURIComponent(N.g)}`, d => { if (d.$ === 'wait') state('wait'); else if (d.$ === 'match') { const w = N.ws; N.ws = null; try { w.close(); } catch (e) {} N.code = d.room; N.make = 0; N.live = 1; N.seat = d.seat; state('open'); if (d.seat) setTimeout(() => N && N.code === d.room && !N.ws && room(), 500); else { N.make = 1; room(); } } });
  const quick = g => { leave(1); N = {g, line:1, out:[], n:0, got:0, st:'', seat:0, t0:Date.now()}; state('wait'); line(); };
  addEventListener('online', () => { if (N && !N.ws && !N.end) { clearTimeout(N.rt); N.tries = 0; N.line && !N.code ? line() : room(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden || !N || N.end) return; if (!N.ws) { clearTimeout(N.rt); N.tries = 0; N.line && !N.code ? line() : room(); } else if (N.ws.readyState === 1) { const w = N.ws; w.send('ping'); if (N.code) hello(); } });
  addEventListener('beforeunload', e => { if (N && N.met && !N.end && ON.busy && ON.busy()) { e.preventDefault(); e.returnValue = ''; } });
  return {make:(g, o) => open(g, rnd(5), 1, o), join:(g, c, o) => open(g, String(c).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), 0, o), quick, send, fast:f => { if (N && N.st === 'on') raw({f}); }, leave, stop, on:o => Object.assign(ON, o), get st() { return N ? N.st : 'off'; }, get why() { return N ? N.why : ''; }, get code() { return N ? N.code || '' : ''; }, get seat() { return N ? N.seat : 0; }, get met() { return !!(N && N.met); }, get line() { return !!(N && N.line); }, get og() { return N ? N.og : ''; }, get t0() { return N ? N.t0 : 0; }, ABC, link:p => { const u = new URL(location.href); u.hash = p && p.hash || ''; u.searchParams.set('room', N ? N.code : ''); return u.href; }};
})();
