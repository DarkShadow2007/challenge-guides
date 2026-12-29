/* Battles against another person, for every guide (Pokémon Champions, main games, cards, GO). The two phones are connected by ../worker/index.js, which only passes messages on:
   no accounts, no chat, names only if the reader typed one. NET.join / NET.make / NET.quick open a room, NET.ui draws the page before the battle. A phone that goes to sleep comes back by itself: every message has
   a number, and after a break each side sends again what the other one doesn't have. Texts: i18n-net.js */
'use strict';
const NET = window.NET = (() => {
  const ABC = 'BCDFGHJKLMNPQRSTVWXZ', HOST = () => (window.NETHOST || location.origin).replace(/^http/, 'ws'), rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => ABC[x % ABC.length]).join('');
  const me = () => { let v = ''; try { v = sessionStorage.getItem('netme') || ''; if (!v) sessionStorage.setItem('netme', v = rnd(16).toLowerCase()); } catch (e) { v = me.v = me.v || rnd(16).toLowerCase(); } return v; };
  /* st: off | wait (quick match) | open (room, nobody else yet) | on (both there) | lost (the other one is away) | re (we are away) | bad (why) */
  let N = null; const wantB = () => { try { return localStorage.getItem('net:bo') === '3' ? 3 : 1; } catch (e) { return 1; } };
  const VER = 3, KEEP = 'netroom', keep = () => { try { if (N && N.code && !N.end) sessionStorage.setItem(KEEP, JSON.stringify({g:N.g, c:N.code, s:N.seat, t:Date.now(), l:N.line ? 1 : 0, b:N.bo || 0, k:N.sc || null, r:N.run || 0, w:N.want || 1})); } catch (e) {} }, forget = () => { try { sessionStorage.removeItem(KEEP); } catch (e) {} }, saved = () => { try { const x = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); return x && Date.now() - x.t < 7200e3 ? x : null; } catch (e) { return null; } }, ON = {}, fire = (k, x, y) => { const f = ON[k]; if (f) f(x, y); }, state = (st, why) => { if (!N) return; N.st = st; N.why = why || ''; fire('state', st, N.why); };
  const raw = o => { try { if (N && N.ws && N.ws.readyState === 1) { N.ws.send(JSON.stringify(o)); return true; } } catch (e) {} return false; };
  function sock(url, msg) {
    const n = N; let ws; try { ws = new WebSocket(url); } catch (e) { return retry(); }
    n.ws = ws; n.url = url; const t = setTimeout(() => { if (ws.readyState === 0) ws.close(); }, 9000); let alive = Date.now();
    const ping = setInterval(() => { if (n.ws !== ws) return clearInterval(ping); if (Date.now() - alive > 45000) { ws.close(); return drop(); } if (ws.readyState === 1) ws.send('ping'); }, 15000);
    const drop = () => { clearTimeout(t); clearInterval(ping); if (N !== n || n.ws !== ws) return; n.ws = null; if (!n.end) retry(); };
    ws.onmessage = e => { alive = Date.now(); if (N !== n || n.ws !== ws || e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } n.tries = 0; msg(d, ws); }; ws.onclose = ws.onerror = drop;
  }
  function retry() { const n = N; if (!n || n.end) return; n.tries = (n.tries || 0) + 1; if (n.tries > (n.live ? 40 : 4)) return stop('net'); if (n.st !== 're') state('re'); clearTimeout(n.rt); n.rt = setTimeout(() => { if (N === n && !n.ws && !n.end) n.line && !n.code ? line() : room(); }, Math.min(6000, 400 * n.tries * n.tries)); }
  const stop = why => { if (!N) return; N.end = 1; forget(); if (N.ws) try { N.ws.close(); } catch (e) {} N.ws = null; state('bad', why); };
  /* ---- the room ---- */
  const room = () => sock(`${HOST()}/api/room/${N.code}?me=${me()}&g=${encodeURIComponent(N.g)}${N.make ? '&new=1' : ''}`, rmsg);
  function rmsg(d, ws) {
    if (d.$) {
      if (d.$ === 'hi') { N.seat = d.seat; N.make = 0; N.live = 1; keep(); if (d.on) hello(); else { state(N.met ? 'lost' : 'open'); if (N.line && !N.met) { clearTimeout(N.no); N.no = setTimeout(() => { if (N && N.line && N.st === 'open') { const g = N.g; leave(1); quick(g); } }, 12000); } } }
      else if (d.$ === 'peer') { if (d.on) hello(); else if (!N.end) state('lost'); }
      else if (d.$ === 'taken') { N.code = rnd(5); N.ws = null; room(); }
      else if (d.$ === 'other' && d.g) N.og = d.g; else stop(d.$); return;
    }
    if (d.h != null) {
      if (d.v !== VER) return stop('ver'); if (d.u !== undefined) N.fu = okName(d.u); if (!N.bo) N.bo = N.line ? N.want === 3 && d.b === 3 ? 3 : 1 : (N.seat === 0 ? N.want : d.b) === 3 ? 3 : 1; clearTimeout(N.no);
      /* the other page was loaded again: it knows nothing any more, so both count from 1 and the guide sends everything once more */
      if (N.pe && N.pe !== d.e) { N.pe = d.e; N.got = 0; N.n = 0; N.out = []; N.met = 1; raw(hiM({h:0})); state('on'); fire('again'); return; }
      N.pe = d.e; N.out = N.out.filter(x => x.n > d.h); N.met = 1; keep(); for (const x of N.out) raw(x); const f = N.st !== 'on'; if (!d.r) raw(hiM({r:1})); if (f) { state('on'); } return; }
    if (d.a) { N.out = N.out.filter(x => x.n > d.a); if (!d.n) return; }
    if (d.f) return fire('fast', d.f); if (d.n !== N.got + 1) { if (d.n > N.got + 1) raw({h:N.got, v:VER, e:N.ep}); return; }
    N.got = d.n; if (!N.at) N.at = setTimeout(() => { if (N) { N.at = 0; raw({a:N.got}); } }, 400); fire('msg', d.d);
  }
  const hiM = o => ({h:N.got, v:VER, e:N.ep, u:myName(), b:N.want || 1, ...o}), hello = () => raw(hiM());
  const open = (g, code, make, o) => { const k = saved(); leave(1); N = {g, code, make, ep:rnd(6), out:[], n:0, got:0, st:'', seat:make ? 0 : 1, want:wantB(), ...o}; if (k && k.c === code && k.g === g && !make) Object.assign(N, {bo:k.b, sc:k.k, run:k.r, want:k.w || 1, line:k.l}); state('open'); room(); };
  const send = d => { if (!N || N.end) return; const x = {n:++N.n, a:N.got, d}; N.out.push(x); if (N.out.length > 400) return stop('net'); if (N.st === 'on') raw(x); };
  const leave = q => { forget(); if (!N) return; const n = N; if (!q) fire('left'); n.end = 1; clearTimeout(n.no); clearTimeout(n.rt); clearTimeout(n.at); if (n.ws) { const w = n.ws; n.ws = null; setTimeout(() => { try { w.close(1000); } catch (e) {} }, 150); } N = null; };
  /* ---- quick match: wait in line, then both get the same room ---- */
  const line = () => sock(`${HOST()}/api/line/${encodeURIComponent(N.g)}`, d => { if (d.$ === 'wait') state('wait'); else if (d.$ === 'match') { const w = N.ws; N.ws = null; try { w.close(); } catch (e) {} N.code = d.room; N.make = 0; N.live = 1; N.seat = d.seat; state('open'); if (d.seat) setTimeout(() => N && N.code === d.room && !N.ws && room(), 500); else { N.make = 1; room(); } } });
  const quick = g => { leave(1); N = {g, line:1, want:wantB(), ep:rnd(6), out:[], n:0, got:0, st:'', seat:0, t0:Date.now()}; state('wait'); line(); };
  addEventListener('online', () => { if (N && !N.ws && !N.end) { clearTimeout(N.rt); N.tries = 0; N.line && !N.code ? line() : room(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden || !N || N.end) return; if (!N.ws) { clearTimeout(N.rt); N.tries = 0; N.line && !N.code ? line() : room(); } else if (N.ws.readyState === 1) { const w = N.ws; w.send('ping'); if (N.code) hello(); } });
  addEventListener('beforeunload', e => { if (N && N.met && !N.end && ON.busy && ON.busy()) { e.preventDefault(); e.returnValue = ''; } });
  /* ---- the page before the battle, the same in every guide. o: {g: key of the room, q: key of the waiting line, n: name of the game, opt: choices of the guide (HTML), can: 0 = no team yet (then no = what to do), draw(): draw again, mo: 1 = a mono-type room, stands in the link} ---- */
  const LG = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], E = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const tx = (k, ...a) => { const L = window.NETT[k] || [k], i = LG.indexOf(document.documentElement.lang); return a.reduce((s, x, j) => s.split('{' + j + '}').join(x), L[i] || L[0]); };
  let O = null, cop = 0, typed = '';
  const url = () => { const u = new URL(location.href); u.hash = O && O.hash || ''; u.searchParams.set('room', N ? N.code || '' : ''); if (O && O.mo) u.searchParams.set('mono', '1'); else u.searchParams.delete('mono'); return u.href; };
  const CSS = '.net{display:flex;flex-direction:column;gap:12px}.net>*{margin:0}.net button,.net .nbt{width:100%;min-height:48px;justify-content:center;box-sizing:border-box}.net .tb{display:flex;flex-wrap:wrap;gap:8px}.net .tb button{flex:1;width:auto;min-height:44px}.net button:disabled{opacity:.5}.net .askt{width:auto;align-self:flex-start;min-height:44px}.net .nme{width:auto;align-self:flex-start;min-height:44px;gap:6px}.nser{margin:0;font-size:1.05rem}.nbar+.nser{margin-top:4px}.net .nwho label{display:block;margin:0 0 8px;font-size:.88rem}.net .nwho input{display:block;width:100%;box-sizing:border-box;min-height:44px;font:inherit;font-size:1rem;padding:4px 12px;margin-top:4px;border-radius:12px;border:1px solid var(--bd,#8886);background:var(--bg,Canvas);color:inherit}.net .nwho p{margin:0}.net .nrow{display:flex;gap:8px}.net .nrow input{flex:1;min-width:0;min-height:48px;font:inherit;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-align:center;border-radius:12px;border:1px solid var(--bd,#8886);background:var(--bg,Canvas);color:inherit;box-sizing:border-box;padding:4px 8px}.net .nrow button{width:auto;flex:none;padding:0 18px}.net .ncode{font-size:2.1rem;font-weight:800;letter-spacing:.2em;text-align:center;padding:12px 0 12px .2em;border-radius:14px;background:var(--chip,#8882);user-select:all}.net .nspin{width:34px;height:34px;border-radius:50%;border:4px solid #8884;border-top-color:currentColor;align-self:center;animation:nspin 1s linear infinite}@keyframes nspin{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){.net .nspin{animation-duration:4s}}.nbar{display:flex;align-items:center;gap:8px;border-radius:12px;padding:8px 12px;margin:0 0 8px;background:#e0a10033;font-size:.92rem}';
  const css = () => { if (document.getElementById('netcss')) return; const s = document.createElement('style'); s.id = 'netcss'; s.textContent = CSS; document.head.append(s); };
  function html(o) {
    O = o; css(); const st = N ? N.st : 'off', nn = !myName(), B = (k, h, c = '') => `<button type="button" data-net="${k}"${c ? ` class="${c}"` : ''}${nn && /^(make|quick|join)$/.test(k) ? ' disabled' : ''}>${h}</button>`, pri = o.pri || 'on';
    if (st === 'bad') return `<div class="net"><p role="alert">${E(tx('b' + ({taken:'net', bad:'net'}[N.why] || N.why)))}</p>${N.why === 'other' && where(N.og) ? `<a class="nbt btn ${pri}" href="${E(room1(where(N.og), N.code))}">${E(tx('that'))}</a>` : ''}${B('off', E(tx('back')))}</div>`;
    if (st === 'wait') return `<div class="net"><i class="nspin" aria-hidden="true"></i><p role="status" style="text-align:center"><b>${E(tx('wait'))}</b></p>${Date.now() - N.t0 > 15000 ? `<p>${E(tx('none'))}</p>${B('make', '🔗 ' + E(tx('inv')))}` : ''}${B('off', E(tx('x')))}</div>`;
    if (st === 'open' && N.make !== undefined && !N.line && (N.seat === 0)) return `<div class="net"><p><b>${E(tx('room'))}</b></p><div class="ncode">${E(N.code)}</div><p>${E(tx('roomP'))}</p>${B('share', '📤 ' + E(tx('share')), pri)}${B('copy', cop ? '✓ ' + E(tx('copied')) : '📋 ' + E(tx('copy')))}${B('off', E(tx('x')))}</div>`;
    if (st !== 'off') return `<div class="net"><i class="nspin" aria-hidden="true"></i><p role="status" style="text-align:center">${E(tx(st === 'lost' ? 'lost' : st === 're' ? 're' : N.live && st === 'open' ? 'turn' : 'con'))}</p>${B('off', E(tx('x')))}</div>`;
    const inv = o.room && !o.gone ? o.room : ''; if (inv && !typed) typed = inv;
    return `<div class="net">${inv ? `<p>🎉 <b>${E(tx('in'))}</b></p>` : `<p class="mu">${E(tx('p'))}</p>${window.TUT ? TUT.btn('net') : ''}`}${o.can === 0 ? o.no : `${whoH()}${inv ? '' : `${o.opt || ''}<div class="tb">${[1, 3].map(n => `<button type="button" data-net="bo${n}" class="${wantB() === n ? pri : ''}" aria-pressed="${wantB() === n}">${n === 3 ? '🏅 ' : ''}${E(tx('bo' + n))}</button>`).join('')}</div>${wantB() === 3 ? `<p class="mu sm">${E(tx('boQ'))}</p>` : ''}${B('make', '🔗 ' + E(tx('inv')), pri)}${B('quick', '🔎 ' + E(tx('quick')))}`}<div class="nrow"><input id="netc" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" aria-label="${E(tx('code'))}" value="${E(typed)}">${B('join', E(tx('join')), inv ? pri : '')}</div><p class="mu sm">${E(tx('fair'))}</p>${recH(o.rk || o.g)}`}</div>`;
  }
  /* ---- the name the other side sees: needed to play, typed once for all guides, stays on the device, the server never keeps it.
     No addresses in names; names with insults are shown as "Other player" ---- */
  const LSG = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, LSS = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };
  const BADW = /nigg|fagg|hitler|nazi|fuck|cunt|bitch|whore|penis|vagina|porn|rapist|hure|fotze|wichs|schlampe|arschl|putain|salope|encul|^puta|mierda|cabron|cazzo|troia|stronz|caralho|buceta|viado|siegheil|kys/;
  const okName = v => { const s = String(v == null ? '' : v).normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14), k = s.toLowerCase().replace(/[ _-]/g, '').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's'); return s.length < 2 || BADW.test(k) || /\d{6}/.test(s) ? '' : s; };
  const myName = () => okName(LSG('net:name')), foe = () => N && N.fu || tx('foe');
  let ned = 0; const whoH = () => ned || !myName() ? `<div class="nwho"><label>👤 <b>${E(tx('nm'))}</b><input id="netn" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" required value="${E(LSG('net:name'))}"></label><p class="mu sm">${E(tx('nmP'))}</p></div>` : `<button type="button" class="nme" data-net="ned" aria-label="${E(tx('nm') + ': ' + myName())}">👤 <b>${E(myName())}</b> ✏️</button>`;
  /* after a battle: wins so far */
  const card = g => `<div class="net">${serH()}${recH(g)}</div>`;
  /* one battle or best of 3. Every guide says when a battle begins (begin) and who won it (rec: 1 = me); both phones count the same. In a private room the choice of the one who
     opened it counts, in a quick match it is only best of 3 if both wanted that. A draw is played again */
  const over3 = () => !!(N && N.sc && Math.max(...N.sc) > 1), begin = () => { if (!N || N.run) return; if (over3()) N.sc = [0, 0]; N.run = 1; keep(); };
  const inS = () => !!(N && N.bo === 3 && N.sc && N.sc[0] + N.sc[1] && !over3()), serH = () => { if (!N || N.bo !== 3) return ''; const [a, b] = N.sc || [0, 0]; return `<p class="nser">🏅 <b>${E(over3() ? tx(a > b ? 'seW' : 'seL') + ' ' + a + ' : ' + b : tx('bo3') + (a + b ? ': ' + tx('seC', a, b) : ''))}</b></p>`; }, nextT = () => tx(inS() ? 'next' : 'again');
  const RK = 'net:rec', rec = (g, w) => { if (!N || !N.run) return; N.run = 0; if (N.bo === 3 && w != null) { N.sc = N.sc || [0, 0]; N.sc[w === 1 ? 0 : 1]++; } keep(); try { const R = JSON.parse(localStorage.getItem(RK) || '{}'), r = R[g] = R[g] || [0, 0]; if (w === 1) r[0]++; else if (w === 0) r[1]++; localStorage.setItem(RK, JSON.stringify(R)); } catch (e) {} }, recH = g => { try { const r = JSON.parse(localStorage.getItem(RK) || '{}')[g]; return r && r[0] + r[1] ? `<p class="mu sm">📈 ${E(tx('rec', r[0], r[1]))}</p>` : ''; } catch (e) { return ''; } };
  const where = g => { const r = document.currentScript ? '' : BASE, m = String(g || ''); return m === 'champ' ? r + 'champions/' : m === 'go' ? r + 'go/' : m === 'real' || m === 'pocket' ? r + 'tcg/#' + m + '/play' : m.startsWith('m-') && FG[m.slice(2)] !== undefined ? r + 'main/play/?g=' + (FG[m.slice(2)] || m.slice(2)) : ''; };
  /* first game of a group of main games */
  const FG = {rb:'red', yellow:'', gs:'gold', crystal:'', rs:'ruby', emerald:'', frlg:'firered', dp:'diamond', platinum:'', hgss:'heartgold', bw:'black', b2w2:'black2', xy:'x', oras:'omega-ruby', sm:'sun', usum:'ultra-sun', lgpe:'lets-go-pikachu', swsh:'sword', bdsp:'brilliant-diamond', sv:'scarlet'}, room1 = (u, c) => { const x = new URL(u, location.href); x.searchParams.set('room', c); return x.href; };
  const BASE = (document.currentScript ? document.currentScript.src : location.href).replace(/net\.js.*$/, '');
  /* the thin line above a battle while someone is away */
  const bar = () => { css(); const st = N ? N.st : 'off'; return st === 'lost' || st === 're' ? `<div class="nbar" role="status">📡 ${E(tx(st))}</div>` : ''; };
  setInterval(() => { if (N && N.st === 'wait' && O && Date.now() - N.t0 > 15000 && !N.sl) { N.sl = 1; O.draw(); } }, 1000);
  document.addEventListener('input', e => { const i = e.target.id; if (i === 'netc') typed = e.target.value; else if (i === 'netn') { ned = 1; LSS('net:name', e.target.value.trim()); const no = !myName(); document.querySelectorAll('.net [data-net=make],.net [data-net=quick],.net [data-net=join]').forEach(b => { b.disabled = no; }); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'netn' && e.key === 'Enter' && myName()) { e.preventDefault(); LSS('net:name', myName()); ned = 0; if (O) O.draw(); } });
  document.addEventListener('change', e => { const x = e.target; if (x.id === 'netn') { x.value = okName(x.value); LSS('net:name', x.value); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'netc' && e.key === 'Enter') { const b = document.querySelector('[data-net=join]'); if (b) b.click(); } });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-net]'); if (!b) return; if (!O) return; const k = b.dataset.net, o = O;
    if (k === 'bo1' || k === 'bo3') { LSS('net:bo', k === 'bo3' ? '3' : ''); o.draw(); return; }
    if (k === 'ned') { ned = 1; o.draw(); const i = document.getElementById('netn'); if (i) { i.focus(); i.select(); } return; }
    if (k === 'make' || k === 'quick' || k === 'join') { if (!myName()) { const i = document.getElementById('netn'); if (i) i.focus(); return; } ned = 0; }
    if (k === 'make') { leave(1); open(o.g, rnd(5), 1); } else if (k === 'quick') quick(o.q || o.g); else if (k === 'join') { const c = typed.replace(/[^a-z]/gi, ''); if (c.length < 5) { const i = document.getElementById('netc'); if (i) i.focus(); return; } open(o.g, c.toUpperCase().slice(0, 5), 0); if (o.joined) o.joined(); }
    else if (k === 'off') { leave(1); typed = ''; clean(); if (o.off) o.off(); }
    else if (k === 'share') { const t = tx('shT', o.n, N.code), u = url(); try { if (navigator.share) return void await navigator.share({text:t, url:u}); } catch (x) { if (x && x.name === 'AbortError') return; } return copy(t + ' ' + u, o); } else if (k === 'copy') return copy(url(), o);
    o.draw();
  });
  const copy = async (t, o) => { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); } cop = 1; o.draw(); setTimeout(() => { cop = 0; if (N && N.st === 'open') o.draw(); }, 2500); };
  /* ?room=ABCDE in the address = an invitation; taken out of the address once used */
  const inv = mo => { if (mo) return new URLSearchParams(location.search).get('mono') === '1'; const c = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); return c.length === 5 ? c : ''; }, clean = () => { try { const u = new URL(location.href); if (!u.searchParams.has('room')) return; u.searchParams.delete('room'); u.searchParams.delete('mono'); history.replaceState(history.state, '', u.href); } catch (e) {} };
  return {make:(g, o) => open(g, rnd(5), 1, o), join:(g, c, o) => open(g, String(c).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), 0, o), quick, send, fast:f => { if (N && N.st === 'on') raw({f}); }, leave, stop, on:o => Object.assign(ON, o), get st() { return N ? N.st : 'off'; }, get why() { return N ? N.why : ''; }, get code() { return N ? N.code || '' : ''; }, get seat() { return N ? N.seat : 0; }, get met() { return !!(N && N.met); }, get line() { return !!(N && N.line); }, get og() { return N ? N.og : ''; }, get key() { return N ? N.g : ''; }, html, bar, rec, recH, card, begin, serH, nextT, get series() { return inS(); }, foe, t:tx, E, inv, clean, saved};
})();
