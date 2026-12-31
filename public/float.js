/* The small window over the game (Android app, tools/app/…/FloatButton.java). app.js loads this file only there: the guide's own page runs in it as always, hidden, and this file shows the answer on top.
   A tap on the ⚔️ button = FLO.shot(): fetches the picture of the screen from the app, lets the guide read it (photo.js) and shows who does well in the next big battle.
   Live: the app looks at the game about twice a second and hands over only its dots (FLO.frame); ../live.js reads them, bb2/engine/live.js knows what to say, this file says it (caption over the game, voice).
   What a guide can do is in window.FLOP = {read(file, tell) -> {n: Pokémon found, ok: sure enough to be used, h}, mine(tell) -> {h, q}}, bb2/engine/ask.js. Questions go to the chat's engine (ask.js). Texts: fl… in i18n-app.js */
window.FLO = (() => {
  const D = document, A = window.CGA, L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), t = k => { const r = (window.APPT || {})[k] || (window.LOOKT || {})[k]; return r ? r[Math.max(0, L12.indexOf(D.documentElement.lang || 'en'))] : k; };
  /* windows of the page (news, tutorial) would lie on top of everything */
  HTMLDialogElement.prototype.showModal = function () {};
  const css = D.createElement('style'); css.textContent = '#flo .flh .lvb{width:auto;padding:0 12px;height:32px;border:1px solid var(--bd);border-radius:99px;font-weight:700;font-size:.85rem}#flo .flh .lvb.on{background:#d3352b;border-color:#d3352b;color:#fff}#flo .lvm{display:flex;gap:6px;margin:0 0 10px}#flo .lvm button{flex:1;min-height:40px;border:1px solid var(--bd);border-radius:12px;background:none;color:inherit;font:inherit;font-size:.85rem}#flo .lvm .on{background:var(--ac);border-color:var(--ac);color:var(--onac,#fff);font-weight:700}html,html.flo body{background:var(--card)!important;overflow:hidden!important}html.flo body>:not(#flo){display:none!important}#flo{position:fixed;inset:0;display:flex;flex-direction:column;background:var(--card);color:var(--tx);font-size:15px;line-height:1.4}#flo .flh{display:flex;align-items:center;gap:2px;padding:2px 4px 2px 14px;border-bottom:1px solid var(--bd)}#flo.gr .flh{position:relative;padding-top:8px;touch-action:none}#flo.gr .flh:before{content:"";position:absolute;top:5px;left:50%;width:40px;height:4px;margin-left:-20px;border-radius:9px;background:var(--bd)}#flo .flv{margin:10px 0 8px}#flo .flh b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#flo .flh button{flex:none;width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.05rem}#flo .flb{overflow-y:auto;overscroll-behavior:contain;padding:10px 14px 12px}#flo .aska{all:unset;display:block;overflow-wrap:anywhere}#flo .askm>*{min-height:34px;pointer-events:none}#flo .askm img{width:28px;height:28px}#flo .askt img{max-height:44px;max-width:44px}#flo .askg>:not([data-fl]){display:none}#flo .fl6{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#flo .fl6>*{padding:2px 6px 2px 3px;gap:4px;border-radius:11px}#flo .fl6>*>span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.77rem}#flo .fl6 small{display:block;font-size:.82rem}#flo .low{border-color:#e0862c}#flo .aska>:last-child{margin-bottom:0}#flo .askt{margin:10px 0 8px}#flo .aska p{margin:0 0 7px}#flo .aska h3{font-size:1rem;margin:0}#flo details{margin:0 0 8px}';
  D.head.append(css);
  /* ---------- Live ---------- */
  const LV = {on: 0, m: (() => { try { return localStorage.getItem('app:lvm') || 'a'; } catch (e) { return 'a'; } })(), g: null, o: null, at: 0, bad: 0, try: 0, now: null, q: null}, BASE = (D.currentScript || {}).src.replace(/float\.js.*$/, '');
  const lvOk = () => { try { return !!A.live && (G.id === 'bb2' || G.gen === 5); } catch (e) { return false; } }, js = f => new Promise((ok, no) => { const x = D.createElement('script'); x.src = BASE + f; x.onload = ok; x.onerror = no; D.head.append(x); }), keepOn = v => { try { v ? sessionStorage.setItem('lv', 1) : sessionStorage.removeItem('lv'); } catch (e) { } };
  const cap = (x, ms) => { A.cap(x, ms || 2600 + x.length * 65); }, lang = () => D.documentElement.lang || 'en';
  /* one voice at a time: a new hint for the turn replaces the old one, but who the opponent is may be said to the end first */
  const talk = q => { if (LV.m === 't' || !ASK.voice.can(lang())) return; if (LV.now && LV.now.k !== q.k && !/turn|send/.test(LV.now.k) && Date.now() - LV.now.at < 9000) { LV.q = q; return; } const me = LV.now = {...q, at: Date.now()}; LV.q = null; ASK.voice.say(q.x, lang(), () => { if (LV.now !== me) return; LV.now = null; const n = LV.q; LV.q = null; if (n && LV.on) talk(n); }); };
  const told = q => { if (!LV.on || LV.m === 'i' && q.i < 2) return; cap(q.x); if (q.i > 0) talk(q); if (up === 2) lvW(); };
  async function liveOn() {
    if (!lvOk() || LV.on) return; LV.on = 1; keepOn(1); await there(); try { if (!window.LIVE) await js('live.js'); if (!window.PHOTO) await js('photo.js'); if (!window.PIXEL) await js('glyphs.js'); if (!window.LIVEG) await js('bb2/engine/live.js'); await LIVEG.load(); await SIMX.load(); } catch (e) { console.warn(e); LV.on = 0; keepOn(0); set(`<p>${E(ASK.t('none'))}</p>`); return; }
    if (!LV.on) return; LIVEG.tell = told; if (LV.m !== 't') ASK.voice.wake(); head(); hide(); A.liveOn(); LV.try = 0; const g = grids()[A.size()]; if (g) { LV.g = g; LV.bad = 0; go2(); } else { cap(t('lvS'), 6000); seek(); }
    clearInterval(LV.iv); let n = 0; LV.iv = setInterval(() => { if (!LV.on) return; /* the app only sends what has changed: the last look counts again */ if (LV.o && Date.now() - LV.at > 450) see(LV.o); if (++n % 90 === 0 && !LIVEG.b && SVA.st === 'ok') svaRead().catch(() => {}); }, 500);
  }
  function liveOff(quiet) { if (!LV.on) return; LV.on = 0; keepOn(0); clearInterval(LV.iv); clearTimeout(LV.tm); LV.o = LV.now = LV.q = null; A.liveOff(); ASK.voice.stop(); head(); if (quiet !== 1) A.cap('', 0); }
  /* where the dots of the game are on this screen: found once, kept per size of the screen */
  const grids = () => { try { return JSON.parse(localStorage.getItem('app:lvg') || '{}'); } catch (e) { return {}; } }, go2 = () => { const {A: a, B: b} = LV.g; A.live(a.join(), b.join()); };
  const seek = () => { if (LV.on) A.liveFull(); };
  async function full() {
    if (!LV.on) return; const P = []; for (let o = 0, s; s = A.shot(o, 1 << 20); o += 1 << 20) P.push(un64(s)); A.shotDone(); let ok = 0;
    if (P.length) try { const b = await createImageBitmap(new Blob(P, {type: 'image/png'})), c = PHOTO.dots(b); if (c && c.width >= 256 && c.height >= 192) { const F = {w: c.width, h: c.height}, d = c.getContext('2d').getImageData(0, 0, F.w, F.h).data; F.d = new Uint8Array(F.w * F.h * 3); for (let i = 0, j = 0; i < d.length; i += 4) { F.d[j++] = d[i]; F.d[j++] = d[i + 1]; F.d[j++] = d[i + 2]; } const at = LIVE.find(F, LIVEG.places()); if (at) { LV.g = {A: c.grid.A.slice(at.ox, at.ox + 256), B: c.grid.B.slice(at.oy, at.oy + 384)}; const S = grids(); S[A.size()] = LV.g; try { localStorage.setItem('app:lvg', JSON.stringify(S)); } catch (e) { } ok = 1; } } } catch (e) { console.warn(e); }
    if (!LV.on) return; if (ok) { LV.bad = 0; cap(t('lvR')); go2(); } else LV.tm = setTimeout(seek, ++LV.try < 12 ? 2200 : 5000);
  }
  function see(o) { LV.o = o; try { LIVEG.on(o); } catch (e) { console.warn(e); } }
  function frame() {
    const s = A.frame(); if (!LV.on || !s || !LV.g) return; const d = un64(s), F = {w: 256, h: d.length / 768 | 0, d}; LV.at = Date.now(); let o; try { o = LIVE.look(F, 0, 192); } catch (e) { console.warn(e); return; } see(o);
    /* nothing to read for a long time: maybe the game sits somewhere else now (turned, other layout) */
    if (o.L || o.foe || o.me || o.P || o.T) LV.bad = LV.at; else if (LV.at - (LV.bad = LV.bad || LV.at) > 180000) { LV.bad = 0; LV.try = 0; seek(); }
  }
  const hide = () => { up = 0; A.close(); }, lvW = () => { up = 2; const L = window.LIVEG ? LIVEG.now : [], b = (k, x) => `<button type="button" data-fl="lm:${k}" aria-pressed="${LV.m === k}"${LV.m === k ? ' class="on"' : ''}>${E(t(x))}</button>`; set(`<p>${E(t('lvP'))}</p>${L.length ? `<ul>${L.slice().reverse().map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}<div class="lvm">${b('a', 'lvA')}${b('i', 'lvI')}${b('t', 'lvX')}</div>` + ASK.go([`<button type="button" data-fl="live">${LV.on ? '⏹ ' + E(t('lvOff')) : '👁 ' + E(t('lvOn'))}</button>`, `<button type="button" class="two" data-fl="again">📷 ${E(t('lvM'))}</button>`]) + (LV.m === 't' ? '' : vox()) + `<p class="mu sm">${E(t('lvB'))}</p>`, 1); };
  let el = null, body, no = 0, up = 0, stale = 0, tm = 0;
  const fit = () => { if (el) A.tall(Math.ceil(el.firstChild.offsetHeight + body.firstChild.offsetHeight + 24)); };
  const set = (h, top) => { body.innerHTML = `<div class="aska">${h}</div>`; if (top) body.scrollTop = 0; fit(); body.querySelectorAll('img').forEach(i => i.addEventListener('load', fit)); };
  /* the natural voice: loaded once for the whole app, also from here (the app doesn't share it with the browser) */
  const vox = s => { const l = lang(), i = ASK.voice.info(l), b = (k, x, on) => `<button type="button" data-fl="${k}"${on === undefined ? '' : ` aria-pressed="${on}"${on ? ' class="on"' : ''}`}>${x}</button>`, lic = `<p class="mu sm">Supertonic 3 · © Supertone · OpenRAIL-M</p>`; return '<div class="flv">' + (i.p >= 0 ? `<p>${E(ASK.t('zL'))} <output>${Math.floor(i.p * 100)} %</output></p>${lic}` : i.nat ? `<div class="lvm">${b('vf', '👩 ' + E(ASK.t('zF')), ASK.voice.g === 'f')}${b('vm', '👨 ' + E(ASK.t('zM')), ASK.voice.g === 'm')}</div>${lic}` : i.get ? (s ? '' : `<p>${E(t('flV'))}</p>`) + ASK.go([b('vg', '✨ ' + E(ASK.t(i.err ? 'zE' : 'zG')))]) : '') + '</div>'; };
  const voxT = () => { clearInterval(LV.vt); LV.vt = setInterval(() => { const e = body.querySelector('.flv'), i = ASK.voice.info(lang()); if (e) { const o = e.querySelector('output'); if (i.p >= 0 && o) o.textContent = Math.floor(i.p * 100) + ' %'; else { e.outerHTML = vox(); fit(); } } if (!(i.p >= 0)) { clearInterval(LV.vt); head(); if (i.nat) cap('✨ ' + ASK.t('zN')); } }, 1000); };
  const busy = s => set(`<p>⏳ ${E(s)}</p>`), go = L => ASK.go(L.map(([k, x, two]) => `<button type="button" data-fl="${k}"${two ? ' class="two"' : ''}>${E(x)}</button>`));
  const name = () => { try { return G.name; } catch (e) { return D.title; } };
  const head = () => { const s = window.ASK && ASK.voice && ASK.voice.can(D.documentElement.lang || 'en'); el.firstChild.innerHTML = `<b>${E(name())}</b>${lvOk() ? `<button type="button" class="lvb${LV.on ? ' on' : ''}" data-fl="live" aria-pressed="${!!LV.on}">👁 ${E(t('lvT'))}</button>` : ''}${s ? `<button type="button" data-fl="say" aria-pressed="${ASK.loud}" aria-label="${E(ASK.t('say'))}">${ASK.loud ? '🔊' : '🔈'}</button>` : ''}${A.fold ? `<button type="button" data-fl="fold" aria-label="${E(t('flDn'))}">—</button>` : `<button type="button" data-fl="flip" aria-label="${E(t('flMv'))}">⇅</button>`}<button type="button" data-fl="x" aria-label="${E(t('x'))}">✕</button>`; };
  function ui() { el = D.createElement('div'); el.id = 'flo'; if (A.fold) el.className = 'gr'; el.innerHTML = '<div class="flh"></div><div class="flb" aria-live="polite"></div>'; body = el.lastChild; D.body.append(el); D.documentElement.classList.add('flo'); head(); busy(t('flL')); A.ready(); addEventListener('resize', fit); }
  const there = async () => { for (let i = 0; i < 480 && !(D.body.classList.contains('ready') && window.FLOP && window.ASK && ASK.on); i++) await new Promise(r => setTimeout(r, 125)); };
  const un64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  /* how the window can be moved and folded up: said the first three times */
  const how = () => { if (!A.fold) return ''; let n = 0; try { n = +localStorage.getItem('app:flh') || 0; localStorage.setItem('app:flh', n + 1); } catch (e) { } return n < 3 ? `<p class="mu sm">${E(t('flH'))}</p>` : ''; };
  const show = (r, me, top) => { if (me !== no) return; const i = ASK.loud && ASK.voice.info(lang()); if (top) LV.how = how(); set(r.h + (i && (i.get || i.p >= 0) ? vox(1) : '') + (LV.how || '') + (r.q && r.q.length ? ASK.chips(r.q.slice(0, A.fold ? 3 : 4)) : ''), top); };

  async function shot() {
    up = 1; if (stale) { location.reload(); return; }/* the app keeps the picture until it was fetched */
    const me = ++no; busy(t('flB')); const P = []; for (let o = 0, s; s = A.shot(o, 1 << 20); o += 1 << 20) P.push(un64(s)); A.shotDone(); await there(); head(); if (me !== no) return;
    if (!P.length) { set(`<p>${E(t('flE'))}</p>` + go([['again', '📷 ' + t('flAg')]])); return; }
    try {
      const r = await FLOP.read(new File(P, 'screen.png', {type: 'image/png'}), s => { if (me === no) busy(s); }); if (me !== no) return;
      if (!r.n) { const x = {h: `<p>${E(t('flN'))}</p>`, q: ASK._chips()}; show(x, me, 1); ASK.tell(x.h); return; }
      if (!r.ok) { set(r.h + `<p>${E(t('flQ'))}</p>` + go([['app', t('flOpen')], ['mine', t('flUse'), 1]]), 1); return; }
      await mine(me);
    } catch (e) { console.warn(e); set(`<p>${E(ASK.t('none'))}</p>` + go([['again', '📷 ' + t('flAg')]])); }
  }
  /* Android wants to be asked again, but the phone doesn't let the button open the question (Xiaomi and others) */
  const locked = () => { ++no; up = 1; set(`<p>${E(t('flK'))}</p>`, 1); };
  async function mine(me) { let first = 1; const r = await FLOP.mine(x => { if (x) { show(x, me, first); first = 0; } return me === no; }); show(r, me, first); if (me === no) ASK.tell(r.h); }
  async function ask(q, sub) { const me = ++no; set(`<p><b>${E(q)}</b></p><p>⏳ <span class="fw">${E(ASK.t('think'))}</span></p>`, 1); await new Promise(r => setTimeout(r, 30)); const h = await ASK.reply(q, sub); if (me !== no) return; set(`<p><b>${E(q)}</b></p>` + h, 1); ASK.tell(h); }
  const hush = () => { up = 0; if (window.ASK && ASK.voice) ASK.voice.stop(); };

  /* the page behind it must not react to these buttons */
  addEventListener('click', e => {
    const b = el && e.target.closest && e.target.closest('#flo button,#flo a'); if (!b) return; const d = b.dataset, k = d.fl;
    if (k == null && !d.ask && !d.asks) { if (b.tagName === 'BUTTON') { e.stopPropagation(); e.preventDefault(); } return; } e.stopPropagation(); e.preventDefault();
    if (d.asks) ask(b.textContent, d.asks); else if (d.ask) ask(d.ask); else if (k === 'live') { if (LV.on) { liveOff(); hush(); lvW(); } else if (up === 2) liveOn(); else lvW(); } else if (/^lm:/.test(k)) { LV.m = k.slice(3); try { localStorage.setItem('app:lvm', LV.m); } catch (x) { } if (LV.m === 't') ASK.voice.stop(); else ASK.voice.wake(); lvW(); } else if (k === 'x') { hush(); A.close(); } else if (k === 'flip') A.flip(); else if (k === 'fold') { up = 0; A.fold(); } else if (k === 'vg') { ASK.voice.load(); const e = body.querySelector('.flv'); if (e) { e.outerHTML = vox(); fit(); } voxT(); } else if (k === 'vf' || k === 'vm') { ASK.voice.g = k[1]; ASK.voice.wake(); body.querySelector('.flv').outerHTML = vox(); ASK.voice.say(ASK.t('zS'), lang()); } else if (k === 'again') A.again(); else if (k === 'say') { ASK.loud = !ASK.loud; if (!ASK.loud) ASK.voice.stop(); else ASK.voice.wake(); head(); } else if (k === 'app') A.open(location.href.split('#')[0] + '#pic=party'); else if (k === 'mine') { const me = ++no; FLOP.keep(); mine(me); }
  }, true);
  addEventListener('toggle', () => fit(), true);
  /* changed in the app meanwhile: load again while nobody is looking */
  const again = () => { stale = 1; clearTimeout(tm); tm = setTimeout(() => { if (up) return; if (LV.on && window.LIVEG && LIVEG.b) { again(); return; } location.reload(); }, 5000); };
  if (D.body) ui(); else D.addEventListener('DOMContentLoaded', ui);
  /* it was on before this page was loaded again */
  try { if (sessionStorage.getItem('lv')) there().then(liveOn); } catch (e) { }
  return {get there() { return !!el; }, full, frame, live: () => { lvW(); }, liveOn, /* Android closed the view, or the screen was turned */ over() { if (!LV.on) return; liveOff(1); cap(t('lvE'), 9000); }, turned() { if (!LV.on) return; LV.o = null; LV.try = 0; const g = grids()[A.size()]; if (g) { LV.g = g; go2(); } else seek(); }, get lv() { return LV; }, shot, locked, hush, stale: again, wait: s => { const x = body && body.querySelector('.fw'); if (x) x.textContent = s; }};
})();
