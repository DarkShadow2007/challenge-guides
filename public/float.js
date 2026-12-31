/* The small window over the game (Android app, tools/app/…/FloatButton.java). app.js loads this file only there: the guide's own page runs in it as always, hidden, and this file shows the answer on top.
   A tap on the ⚔️ button = FLO.shot(): fetches the picture of the screen from the app, lets the guide read it (photo.js) and shows who does well in the next big battle, or in the middle of a battle what to do now.
   Live (starts by itself in the games it can read, until the reader stops it: key app:lvoff): what to do stays on the screen until the turn is played (strip), a tap shows more (nowW), and the open window keeps up with the battle. The app looks at the game about twice a second and hands over only its dots (FLO.frame); ../live.js reads them, bb2/engine/live.js knows what to say, this file says it (caption over the game, voice).
   What a guide can do is in window.FLOP = {read(file, tell) -> {n: Pokémon found, ok: sure enough to be used, h}, mine(tell) -> {h, q}}, bb2/engine/ask.js. Questions go to the chat's engine (ask.js). Texts: fl… in i18n-app.js */
window.FLO = (() => {
  const D = document, A = window.CGA, L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), t = k => { const r = (window.APPT || {})[k] || (window.LOOKT || {})[k]; return r ? r[Math.max(0, L12.indexOf(D.documentElement.lang || 'en'))] : k; };
  /* windows of the page (news, tutorial) would lie on top of everything */
  HTMLDialogElement.prototype.showModal = function () {};
  const css = D.createElement('style'); css.textContent = '#flo .flh .lvb{width:auto;padding:0 12px;height:32px;border:1px solid var(--bd);border-radius:99px;font-weight:700;font-size:.85rem}#flo .flh .lvb.on{background:#d3352b;border-color:#d3352b;color:#fff}#flo .lvm{display:flex;gap:6px;margin:0 0 10px}#flo .lvm button{flex:1;min-height:40px;border:1px solid var(--bd);border-radius:12px;background:none;color:inherit;font:inherit;font-size:.85rem}#flo .lvm .on{background:var(--ac);border-color:var(--ac);color:var(--onac,#fff);font-weight:700}html,html.flo body{background:var(--card)!important;overflow:hidden!important}html.flo body>:not(#flo){display:none!important}#flo{position:fixed;inset:0;display:flex;flex-direction:column;background:var(--card);color:var(--tx);font-size:15px;line-height:1.4}#flo .flh{display:flex;align-items:center;gap:2px;padding:2px 4px 2px 14px;border-bottom:1px solid var(--bd)}#flo.gr .flh{position:relative;padding-top:8px;touch-action:none}#flo.gr .flh:before{content:"";position:absolute;top:5px;left:50%;width:40px;height:4px;margin-left:-20px;border-radius:9px;background:var(--bd)}#flo .flv{margin:10px 0 8px}#flo .flh b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#flo .flh button{flex:none;width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.05rem}#flo .flb{overflow-y:auto;overscroll-behavior:contain;padding:10px 14px 12px}#flo .aska{all:unset;display:block;overflow-wrap:anywhere}#flo .askm>*{min-height:34px;pointer-events:none}#flo .askm img{width:28px;height:28px}#flo .askt img{max-height:44px;max-width:44px}#flo .askg>:not([data-fl]){display:none}#flo .fli{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#flo .fli button{display:flex;align-items:center;gap:6px;min-height:42px;padding:4px 12px;border:1px solid var(--bd);border-radius:12px;background:none;color:inherit;font:inherit;font-size:.92rem;text-align:left}#flo .fli img{width:28px;height:28px}#flo .fli [aria-pressed=true]{background:var(--ac);border-color:var(--ac);color:var(--onac,#fff);font-weight:700}#flo .rvl{list-style:none;margin:8px 0;padding:0;font-size:.88rem}#flo .rvl li{padding:5px 0;border-top:1px solid var(--bd)}#flo .fli small{color:var(--mu)}#flo .abc button{min-width:42px;justify-content:center}#flo .fl6{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#flo .fl6>*{padding:2px 6px 2px 3px;gap:4px;border-radius:11px}#flo .fl6>*>span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.77rem}#flo .fl6 small{display:block;font-size:.82rem}#flo .low{border-color:#e0862c}#flo .aska>:last-child{margin-bottom:0}#flo .askt{margin:10px 0 8px}#flo .aska p{margin:0 0 7px}#flo .aska h3{font-size:1rem;margin:0}#flo details{margin:0 0 8px}';
  D.head.append(css);
  /* ---------- Live ---------- */
  const LV = {st: '', sa: 0, nk: '', on: 0, m: (() => { try { return localStorage.getItem('app:lvm') || 'a'; } catch (e) { return 'a'; } })(), g: null, o: null, at: 0, bad: 0, try: 0, now: null, q: null}, BASE = (D.currentScript || {}).src.replace(/float\.js.*$/, '');
  const lvOk = () => { try { return !!A.live && (G.id === 'bb2' || G.gen === 5); } catch (e) { return false; } }, js = f => new Promise((ok, no) => { const x = D.createElement('script'); x.src = BASE + f; x.onload = ok; x.onerror = no; D.head.append(x); });
  const off = v => { try { if (v === undefined) return !!localStorage.getItem('app:lvoff') || !!sessionStorage.getItem('lvx'); v ? localStorage.setItem('app:lvoff', 1) : localStorage.removeItem('app:lvoff'); } catch (e) { } };
  const cap = (x, ms) => { LV.st = ''; A.cap(x, ms || 2600 + x.length * 65); }, lang = () => D.documentElement.lang || 'en';
  /* one voice at a time: a new hint for the turn replaces the old one, but who the opponent is may be said to the end first */
  const talk = q => { if (LV.m === 't' || !ASK.voice.can(lang())) return; if (LV.now && LV.now.k !== q.k && !/turn|send/.test(LV.now.k) && Date.now() - LV.now.at < 9000) { LV.q = q; return; } const me = LV.now = {...q, at: Date.now()}; LV.q = null; ASK.voice.say(q.v || q.x, lang(), () => { if (LV.now !== me) return; LV.now = null; const n = LV.q; LV.q = null; if (n && LV.on) talk(n); }); };
  const told = q => { if (q.k === 'soon') { if (LV.on && LV.m !== 't' && ASK.voice.prep && !LV.now) ASK.voice.prep(q.x, lang()); return; } if (up === 3 && (q.k === 'rev' || !LV.on && nkey() !== LV.nk)) nowW(); if (!LV.on || LV.m === 'i' && q.i < 2) return; if (/turn|send/.test(q.k)) strip(); else cap(q.x); if (q.i > 0 && !q.pre) talk(q); if (up === 2) lvW(); };
  /* what to do now: stays under the game until the turn is played */
  function strip() {
    const a = LV.on && window.LIVEG && LIVEG.adv, s = a && !(LV.m === 'i' && a.i < 2) ? '➤ ' + a.x + (a.s ? '\n⇄ ' + a.s : '') + (a.pre ? ' …' : '') : ''; if (!s) { if (LV.st) { LV.st = ''; A.cap('', 0); } return; }
    if (s !== LV.st || Date.now() - LV.sa > 4000) { A.cap(s, 15000); LV.st = s; LV.sa = Date.now(); }
  }
  /* the open window keeps up with the battle */
  const nkey = () => { const b = window.LIVEG && LIVEG.b, a = b && LIVEG.adv; return b ? [b.fa, b.a, b.un, Math.round((b.hp[b.a] || 0) * 50), Math.round((b.fhp[b.fa] || 0) * 50), a && a.x, a && a.s, LV.pend ? 1 : 0].join('|') : LV.pend ? 'p' : ''; }, akey = () => { const b = window.LIVEG && LIVEG.b, a = b && LIVEG.adv; return b ? 'b' + (a ? a.x : '') : ''; },
    /* an answer stays until there is something new to do */
    keep = () => { strip(); if (up === 3 && nkey() !== LV.nk || up === 4 && akey() !== LV.ak && akey() !== 'b') nowW(); };
  /* the questions fit what is on the screen right now */
  const ctx = more => { let L = []; try { L = FLOP.ctx(window.LIVEG && LIVEG.b, window.LIVEG ? LIVEG.place : ''); } catch (e) { console.warn(e); } const T = new Set(L.map(x => x[0])); L = L.concat((more || []).filter(x => !T.has(x)).map(x => [x])).slice(0, 4); return L.length ? `<div class="askc">${L.map(([x, s]) => `<button type="button" ${s ? `data-asks="${E(s)}"` : `data-ask="${E(x)}"`}>${E(x)}</button>`).join('')}</div>` : ''; };
  /* what they hold: tapped in once */
  const itW = (k, all) => { up = 5; set(FLOP.items(k, all) + go([['now', '↩ ' + ASK.t(window.LIVEG && LIVEG.b ? 'qDo' : 'qNext'), 1]]), 1); };
  /* healing items in the bag, and how the last battle went */
  const bagW = () => { up = 5; set(FLOP.bag() + go([['now', '↩ ' + ASK.t(window.LIVEG && LIVEG.b ? 'qDo' : 'qNext'), 1]]), 1); };
  const revW = () => { up = 6; LIVEG.rev.seen = 1; set(FLOP.rev() + go([['now', '↩ ' + ASK.t('qNext'), 1]]), 1); };
  function nowW() {
    up = 3; LV.nk = nkey(); const b = window.LIVEG && LIVEG.b, me = ++no; if (LV.pend) { set(LV.pend + `<p>${E(t('flQ'))}</p>` + go([['app', t('flOpen')], ['mine', t('flUse'), 1]]), 1); return; }
    if (!b && FLOP.itLeft() && !LV.it) { LV.it = 1; itW(); return; }
    if ((!b || b.done) && window.LIVEG && LIVEG.rev && !LIVEG.rev.seen && Date.now() - LIVEG.rev.at < 6e5) { revW(); return; }
    if (b) set(FLOP.fight(b, LIVEG.adv) + ctx() + (LV.on ? '' : `<p class="mu sm">${E(t('lvP'))}</p>` + ASK.go([`<button type="button" data-fl="live">👁 ${E(t('lvOn'))}</button>`])), 1); else if (!FLOP.has()) set(`<p>${E(t('lvNo'))}</p>` + ctx(ASK._chips()), 1); else mine(me);
  }
  const eyes = async () => { if (!window.LIVE) await js('live.js'); if (!window.PHOTO) await js('photo.js'); if (!window.PIXEL) await js('glyphs.js'); if (!window.LIVEG) await js('bb2/engine/live.js'); LIVEG.tell = told; LIVEG.want = party; await LIVEG.load(); await SIMX.load(); };
  /* a party the guide doesn't know is on the screen: read once from a whole picture */
  const party = () => { if (!LV.on || LV.rd || A.over && A.over()) return; LV.rd = 1; A.liveFull(); };
  async function read1(P) {
    try { const r = await FLOP.read(new File(P, 'screen.png', {type: 'image/png'}), () => {}); if (r.n && r.ok) { LV.pend = ''; LIVEG.again(); cap('✓ ' + t('lvPr') + (FLOP.itLeft() ? ' ' + t('liT') + ' ⚔️' : ''), 9000); } else if (r.n && r.h !== LV.last) { LV.pend = LV.last = r.h; cap(t('lvPq'), 7000); } } catch (e) { console.warn(e); } LV.rd = 0; keep();
  }
  /* self = 1: started by itself, an open window stays */
  async function liveOn(self) {
    if (!lvOk() || LV.on) return; LV.on = 1; await there(); try { await eyes(); } catch (e) { console.warn(e); LV.on = 0; set(`<p>${E(ASK.t('none'))}</p>`); return; }
    if (!LV.on) return; if (LV.m !== 't') ASK.voice.wake(); head(); if (self !== 1) hide(); A.liveOn(); LV.fast = 0; LV.rd = 0; LV.try = 0; const g = grids()[A.size()]; if (g) { LV.g = g; LV.bad = 0; go2(); } else { cap(t('lvS'), 6000); seek(); }
    clearInterval(LV.iv); let n = 0; LV.iv = setInterval(() => { if (!LV.on) return; /* the app only sends what has changed: the last look counts again */ if (LV.o && Date.now() - LV.at > 450) see(LV.o); page(); keep(); if (++n % 90 === 0 && !LIVEG.b && SVA.st === 'ok') svaRead().catch(() => {}); }, 500);
  }
  function liveOff(quiet) { if (!LV.on) return; LV.on = 0; clearInterval(LV.iv); clearTimeout(LV.tm); LV.o = LV.now = LV.q = null; LV.st = ''; A.liveOff(); ASK.voice.stop(); head(); if (quiet !== 1) A.cap('', 0); }
  /* where the dots of the game are on this screen: found once, kept per size of the screen */
  const grids = () => { try { return JSON.parse(localStorage.getItem('app:lvg') || '{}'); } catch (e) { return {}; } }, go2 = () => { const {A: a, B: b} = LV.g; A.live(a.join(), b.join()); };
  const seek = () => { if (LV.on) A.liveFull(); };
  /* finds the game in a whole picture and remembers where it is; -> the dots of the picture and the corner of the game in it */
  async function spot(P) {
    const b = await createImageBitmap(new Blob(P, {type: 'image/png'})), c = PHOTO.dots(b); if (!c || c.width < 256 || c.height < 192) return null; const F = {w: c.width, h: c.height}, d = c.getContext('2d').getImageData(0, 0, F.w, F.h).data; F.d = new Uint8Array(F.w * F.h * 3); for (let i = 0, j = 0; i < d.length; i += 4) { F.d[j++] = d[i]; F.d[j++] = d[i + 1]; F.d[j++] = d[i + 2]; }
    const at = LIVE.find(F, LIVEG.places()); if (!at) return null; LV.g = {A: c.grid.A.slice(at.ox, at.ox + 256), B: c.grid.B.slice(at.oy, at.oy + 384)}; const S = grids(); S[A.size()] = LV.g; try { localStorage.setItem('app:lvg', JSON.stringify(S)); } catch (e) { } return {F, at};
  }
  /* one look at the battle on a whole picture, without Live: is there one? */
  async function glance(P) {
    if (LV.on || !lvOk()) return !!(LV.on && window.LIVEG && LIVEG.b); try { await eyes(); const q = await spot(P); if (!q) return false; const {F, at} = q, h = Math.min(384, F.h - at.oy), G2 = {w: 256, h, d: new Uint8Array(256 * h * 3)}; for (let y = 0; y < h; y++) G2.d.set(F.d.subarray(((at.oy + y) * F.w + at.ox) * 3, ((at.oy + y) * F.w + at.ox + 256) * 3), y * 768); const o = LIVE.look(G2, 0, 192); if (!o.foe || !o.me) return false; LIVEG.on(o); LIVEG.on(o); return !!LIVEG.b; } catch (e) { console.warn(e); return false; }
  }
  async function full() {
    if (!LV.on) return; const P = []; for (let o = 0, s; s = A.shot(o, 1 << 20); o += 1 << 20) P.push(un64(s)); A.shotDone(); if (LV.rd) { if (LV.g) go2(); if (P.length) read1(P); else LV.rd = 0; return; } let ok = 0;
    if (P.length) try { if (await spot(P)) ok = 1; } catch (e) { console.warn(e); }
    if (!LV.on) return; if (ok) { LV.bad = 0; cap(t('lvR')); go2(); } else LV.tm = setTimeout(seek, ++LV.try < 12 ? 2200 : 5000);
  }
  /* a picture that stands still and shows nothing Live knows: maybe the page of one Pokémon with its item */
  function page() { const F = LV.F; if (!F || Date.now() - LV.at < 600) return; LV.F = null; if (window.LIVEG && !LIVEG.b) try { LIVEG.page(LIVE.words(F)); } catch (e) { console.warn(e); } }
  function see(o) { LV.o = o; try { LIVEG.on(o); } catch (e) { console.warn(e); } }
  function frame() {
    const s = A.frame(); if (!LV.on || !s || !LV.g) return; const d = un64(s), F = {w: 256, h: d.length / 768 | 0, d}; LV.at = Date.now(); let o, two = 192; const fast = window.LIVEG && LIVEG.b ? 1 : 0; if (A.pace && fast !== LV.fast) A.pace((LV.fast = fast) ? 160 : 420);
    /* our own window may lie on the lower screen (then only the upper one counts) or on the upper one (then nothing does) */
    const r = A.over ? A.over() : ''; if (r) { const [y0, y1] = r.split(',').map(Number), Y = LV.g.B; if (y0 < Y[191] && y1 > Y[0]) return; if (y1 > Y[192] && y0 < Y[Y.length - 1]) two = null; }
    try { o = LIVE.look(F, 0, two); } catch (e) { console.warn(e); return; } LV.F = o.L || o.foe || o.me || o.P || o.T ? null : F; see(o);
    /* nothing to read for a long time: maybe the game sits somewhere else now (turned, other layout) */
    if (o.L || o.foe || o.me || o.P || o.T) LV.bad = LV.at; else if (LV.at - (LV.bad = LV.bad || LV.at) > 180000) { LV.bad = 0; LV.try = 0; seek(); }
  }
  const hide = () => { up = 0; A.close(); }, lvW = () => { up = 2; const L = window.LIVEG ? LIVEG.now : [], b = (k, x) => `<button type="button" data-fl="lm:${k}" aria-pressed="${LV.m === k}"${LV.m === k ? ' class="on"' : ''}>${E(t(x))}</button>`; set(`<p>${E(t('lvP'))}</p>${L.length ? `<ul>${L.slice().reverse().map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}<div class="lvm">${b('a', 'lvA')}${b('i', 'lvI')}${b('t', 'lvX')}</div>` + ASK.go([`<button type="button" data-fl="live">${LV.on ? '⏹ ' + E(t('lvOff')) : '👁 ' + E(t('lvOn'))}</button>`, `<button type="button" class="two" data-fl="again">📷 ${E(t('lvM'))}</button>`, `<button type="button" class="two" data-fl="it:">🎒 ${E(t('liB'))}</button>`, RNS.noi ? '' : `<button type="button" class="two" data-fl="bg:">🧴 ${E(t('bgT'))}</button>`]) + (LV.m === 't' ? '' : vox()) + `<p class="mu sm">${E(t('lvB'))}</p>`, 1); };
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
  const show = (r, me, top) => { if (me !== no) return; const i = ASK.loud && ASK.voice.info(lang()); if (top) LV.how = how(); set(r.h + (i && (i.get || i.p >= 0) ? vox(1) : '') + (LV.how || '') + (r.q && r.q.length ? ctx(r.q) : ''), top); };

  async function shot() {
    up = 1; if (stale) { location.reload(); return; }/* the app keeps the picture until it was fetched */
    const me = ++no; busy(t('flB')); const P = []; for (let o = 0, s; s = A.shot(o, 1 << 20); o += 1 << 20) P.push(un64(s)); A.shotDone(); await there(); head(); if (me !== no) return;
    if (!P.length) { set(`<p>${E(t('flE'))}</p>` + go([['again', '📷 ' + t('flAg')]])); return; }
    try {
      /* in the middle of a battle: what to do now */
      if (await glance(P)) { if (me === no) nowW(); return; } if (me !== no) return;
      const r = await FLOP.read(new File(P, 'screen.png', {type: 'image/png'}), s => { if (me === no) busy(s); }); if (me !== no) return;
      if (!r.n && FLOP.has()) { await mine(me); return; }
      if (!r.n) { const x = {h: `<p>${E(t('flN'))}</p>`, q: ASK._chips()}; show(x, me, 1); ASK.tell(x.h); return; }
      if (!r.ok) { set(r.h + `<p>${E(t('flQ'))}</p>` + go([['app', t('flOpen')], ['mine', t('flUse'), 1]]), 1); return; }
      await mine(me);
    } catch (e) { console.warn(e); set(`<p>${E(ASK.t('none'))}</p>` + go([['again', '📷 ' + t('flAg')]])); }
  }
  /* Android wants to be asked again, but the phone doesn't let the button open the question (Xiaomi and others) */
  const locked = () => { ++no; up = 1; set(`<p>${E(t('flK'))}</p>`, 1); };
  async function mine(me) { let first = 1; const r = await FLOP.mine(x => { if (x) { show(x, me, first); first = 0; } return me === no; }); show(r, me, first); if (me === no) ASK.tell(r.h); }
  async function ask(q, sub) { const me = ++no; set(`<p><b>${E(q)}</b></p><p>⏳ <span class="fw">${E(ASK.t('think'))}</span></p>`, 1); await new Promise(r => setTimeout(r, 30)); const h = await ASK.reply(q, sub); if (me !== no) return; const b = window.LIVEG && LIVEG.b; if (up === 3) up = 4; LV.ak = akey(); set(`<p><b>${E(q)}</b></p>` + h + (up === 4 ? go([['now', '↩ ' + ASK.t(b ? 'qDo' : 'qNext'), 1]]) : ''), 1); ASK.tell(h); }
  const hush = () => { up = 0; if (window.ASK && ASK.voice) ASK.voice.stop(); };

  /* the page behind it must not react to these buttons */
  addEventListener('click', e => {
    const b = el && e.target.closest && e.target.closest('#flo button,#flo a'); if (!b) return; const d = b.dataset, k = d.fl;
    if (k == null && !d.ask && !d.asks) { if (b.tagName === 'BUTTON') { e.stopPropagation(); e.preventDefault(); } return; } e.stopPropagation(); e.preventDefault();
    if (d.asks) ask(b.textContent, d.asks); else if (d.ask) ask(d.ask); else if (k === 'live') { if (b.closest('.flh') && (up !== 2 || LV.on)) up === 2 ? nowW() : lvW(); else if (LV.on) { off(1); liveOff(); hush(); lvW(); } else { off(0); try { sessionStorage.removeItem('lvx'); } catch (x) { } liveOn(); } } else if (/^lm:/.test(k)) { LV.m = k.slice(3); try { localStorage.setItem('app:lvm', LV.m); } catch (x) { } if (LV.m === 't') ASK.voice.stop(); else ASK.voice.wake(); lvW(); } else if (k === 'x') { hush(); A.close(); } else if (k === 'flip') A.flip(); else if (k === 'fold') { up = 0; A.fold(); } else if (k === 'vg') { ASK.voice.load(); const e = body.querySelector('.flv'); if (e) { e.outerHTML = vox(); fit(); } voxT(); } else if (k === 'vf' || k === 'vm') { ASK.voice.g = k[1]; ASK.voice.wake(); body.querySelector('.flv').outerHTML = vox(); ASK.voice.say(ASK.t('zS'), lang()); } else if (k === 'again') A.again(); else if (k === 'now') { hush(); nowW(); } else if (/^i[tsm]:/.test(k)) { const [a, n] = k.slice(3).split('|'); hush(); if (k[1] === 't') itW(a); else if (k[1] === 'm') itW(a, n); else { LIVEG.holds(a, n); const x = FLOP.itNext(a); if (LIVEG.b) nowW(); else if (!x && !LIVEG.bagS() && !RNS.noi) bagW(); else itW(x); } } else if (/^bg:/.test(k)) { hush(); if (k.length > 3) LIVEG.bagSet(k.slice(3)); bagW(); } else if (k === 'say') { ASK.loud = !ASK.loud; if (!ASK.loud) ASK.voice.stop(); else ASK.voice.wake(); head(); } else if (k === 'app') A.open(location.href.split('#')[0] + '#pic=party'); else if (k === 'mine') { const me = ++no; FLOP.keep(); LV.pend = ''; if (window.LIVEG) LIVEG.again(); mine(me); }
  }, true);
  addEventListener('toggle', () => fit(), true);
  /* changed in the app meanwhile: load again while nobody is looking */
  const again = () => { stale = 1; clearTimeout(tm); tm = setTimeout(() => { if (up) return; if (LV.on && window.LIVEG && LIVEG.b) { again(); return; } location.reload(); }, 5000); };
  if (D.body) ui(); else D.addEventListener('DOMContentLoaded', ui);
  /* Live is meant to be on: a hint should be there without a tap. Not after the reader stopped it, not after Android closed the view (it would ask again out of nowhere) */
  there().then(() => { if (lvOk() && !off()) liveOn(1); });
  return {get there() { return !!el; }, full, frame, live: nowW, liveOn() { off(0); try { sessionStorage.removeItem('lvx'); } catch (e) { } return liveOn(); }, /* Android closed the view, or the screen was turned */ over() { if (!LV.on) return; try { sessionStorage.setItem('lvx', 1); } catch (e) { } liveOff(1); cap(t('lvE'), 9000); }, turned() { if (!LV.on) return; LV.o = null; LV.try = 0; const g = grids()[A.size()]; if (g) { LV.g = g; go2(); } else seek(); }, get lv() { return LV; }, shot, locked, hush, stale: again, wait: s => { const x = body && body.querySelector('.fw'); if (x) x.textContent = s; }};
})();
