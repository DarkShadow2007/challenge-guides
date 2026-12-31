/* Champions: puts the team from photos or screenshots into the team builder. The reading is ../photo.js (on the device), loaded with the first picture.
   What the pictures don't show is the Pokémon's usual set, and the page says so. */
window.PIC = (() => {
  const {E, tr, LP, LS, norm, setOf, fromSet, loadTeam, rerender, fillSp} = CHK, F = window.GAME.files;
  let MONS, BYK, MV, MVN, AB, MS, ITEMS, NATS, TEAM, FMT, USE, FMS = null;
  /* the guide's data as it is right now */
  const now = () => { ({MONS, BYK, MV, MVN, AB, MS, ITEMS, NATS, TEAM, FMT, USE} = CHK.pic()); if (!FMS) { FMS = new Map(); MONS.forEach(m => { if (m.tag) return; const a = FMS.get(m.d); a ? a.push(m.k) : FMS.set(m.d, [m.k]); }); } };
  const forms = k => FMS.get(BYK.get(k).d) || [k], abs = m => CHK.abOf(m).map(a => a.n), raw = (m, n) => { const v = MV[MVN[norm(n)]]; return v && m.raw.includes(v.id); };
  const fits = (k, x) => { const m = BYK.get(k); return (x.m || []).reduce((s, n) => s + (raw(m, n) ? 1 : -1), 0) + (x.a || []).reduce((s, n) => s + (abs(m).includes(n) ? 1.5 : -1.5), 0); };
  const base = n => n.replace(/^(Alolan|Galarian|Hisuian|Paldean) /, '').replace(/ \(.*\)$/, '');
  let busy = '', msg = '', bad = '', open = 0, N = null, NL = '';
  const lang = () => LS.g('slang', null) || (['ja', 'ko', 'zh', 'zh-TW'].includes(CHK.pic().LANG) ? CHK.pic().LANG : 'en');
  const load = () => window.PHOTO ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../photo.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('photo.js')); }; document.head.append(s); });
  async function names(l) {
    if (N && NL === l) return N;
    const B = {p:[...FMS.values()].map(ks => { const m = BYK.get(ks.find(k => k.endsWith('-0')) || ks[0]); return [m.k, base(m.n)]; }), m:Object.values(MV).map(x => [x.n, x.n]), a:Object.values(AB).map(x => [x.n, x.n]), i:Object.keys(ITEMS).map(x => [x, x]), n:Object.keys(NATS).map(x => [x, x]), t:CHK.TY.map(x => [x, x])};
    N = await PHOTO.names(B, q => [F.names + q + '.json'], PHOTO.langs(l)); NL = l; return N;
  }
  /* stats at level 50 -> nature and Stat Points. Several numbers were read per row (the stat, its points, bits of the bars): the right ones are those
     that fit each other by the game's formula and stay within the 66 points. One row that wasn't read gets what is left */
  function points(m, z) {
    if (!z.rows) return null; const G = window.GAME.sp, all = [];
    for (const n in NATS) {
      if (z.nat ? n !== z.nat : z.up && NATS[n][0] !== z.up || z.dn && NATS[n][1] !== z.dn) continue;
      const O = z.rows.map((R, i) => { const A = []; for (let p = 0; p <= G.max; p++) { const s = [0, 0, 0, 0, 0, 0]; s[i] = p; const v = CHK.stats(m, 50, n, s)[i]; if (R.includes(v)) A.push([p, 3 + (R.includes(p) ? 1 : 0)]); } return A.sort((a, b) => b[1] - a[1]).slice(0, 5); }), miss = O.filter(A => !A.length).length;
      if (miss > 2) continue; const go = (i, sp, sum, sc) => { if (sum > G.total) return; if (i === 6) { const L = G.total - sum, no = sp.indexOf(null); if (miss > 1 && L || miss && L > G.max) return; all.push({n, sp:sp.map((x, j) => x == null ? j === no && miss === 1 ? L : 0 : x), sc:sc + (L && !miss ? 0 : 1.5)}); return; } if (!O[i].length) go(i + 1, sp.concat(null), sum, sc); else for (const [p, q] of O[i]) go(i + 1, sp.concat(p), sum + p, sc + q); };
      go(0, [], 0, 0);
    }
    all.sort((a, b) => b.sc - a.sc); return all.length && (all.length === 1 || all[0].sc > all[1].sc) ? all[0] : null;
  }
  function member(z, old) {
    let k = z.key; const b = BYK.get(k), mg = z.it && MONS.find(m => m.tag && MS[m.k] === z.it && m.d === b.d); if (mg) k = mg.k;
    const t = old && BYK.get(old.k).d === b.d && (!z.it || old.k === k) ? old : fromSet(k, setOf(k, FMT)), p = points(b, z);
    if (z.it) t.it = z.it; if (z.ab && abs(b).includes(z.ab)) t.ab = z.ab; const mv = z.mv.filter(n => raw(b, n)); if (mv.length) t.mv = mv.slice(0, 4);
    if (p) { t.nat = p.n; t.sp = p.sp; } else if (z.nat) { t.nat = z.nat; t.sp = fillSp(t); } t.r = ''; return t;
  }
  const imgs = files => [...files || []].filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|heic)$/i.test(f.name)).slice(0, 20);
  /* pictures added while others are being read wait for their turn. tell = the chat wants to know how far it is; SES = who was read since the page is open: later pictures add to them */
  let Q = Promise.resolve(), tell = null; const SES = new Set(), read = f => { f = imgs(f); return Q = Q.then(() => read1(f)); }, foe = f => { f = imgs(f); return Q = Q.then(() => foe1(f)); };
  async function read1(files) {
    if (!files.length) return;
    open = 1; msg = bad = ''; busy = tr('pcLoad'); draw();
    try {
      now(); await load(); const l = lang(), R = await PHOTO.read(files, {names:await names(l), forms, fits, lang:l, on:(a, i, n) => { busy = a === 'load' ? tr('pcLoad') : tr('pcBusy', i, n); if (tell) tell(busy); draw(); }});
      now(); const T = TEAM, A = R.mons.slice(0, 6), at = z => T.findIndex(t => BYK.get(t.k).d === BYK.get(z.key).d);
      if (!A.length) bad = tr('pcNone');
      else { let L; if (A.every(z => at(z) >= 0)) { L = T.slice(); for (const z of A) L[at(z)] = member(z, Object.assign({}, T[at(z)])); } else if (T.length && T.length < 6 && (A.length === 1 || T.every(t => SES.has(BYK.get(t.k).d)))) { L = T.slice(); for (const z of A) { const i = at(z); if (i >= 0) L[i] = member(z, Object.assign({}, T[i])); else if (L.length < 6) L.push(member(z)); } } else L = A.map(z => member(z, at(z) >= 0 ? Object.assign({}, T[at(z)]) : null));
        A.forEach(z => SES.add(BYK.get(z.key).d)); loadTeam(L); msg = tr('chPcOk', A.map(z => LP(BYK.get(z.key).n)).join(', ')) + (R.nicks.length ? ' ' + tr('chPcNick', R.nicks.map(x => x.nick).join(', ')) : ''); }
    } catch (e) { console.warn(e); bad = tr('pcErr'); }
    busy = ''; if (window.PHOTO) PHOTO.done(); rerender();
  }
  const btn = cam => `<label class="pcf${cam ? '' : ' alt'}"><input type="file" accept="image/*"${cam ? ' capture="environment"' : ' multiple'} data-chp="1"><span>${E(tr(cam ? 'pcCam' : 'pcPick'))}</span></label>`;
  const many = () => `<p class="mu sm">${E(tr('pcMany') + (window.CGA ? ' ' + tr('pcHold') : ''))}</p>`;
  const body = () => busy ? `<p role="status"><span class="pcw" aria-hidden="true"></span> ${E(busy)}</p><div class="bar">${btn(1)}${btn(0)}</div>` : `${msg ? `<p class="adv" role="status">✅ ${E(msg)}</p>` : ''}${bad ? `<p class="warn sm" role="alert">${E(bad)}</p>` : ''}<p class="mu sm">${E(tr('chPcP'))}</p><div class="bar">${btn(1)}${btn(0)}</div>${many()}<p class="mu sm">🔒 ${E(tr('pcPriv'))}</p><label class="mu sm pcg">${E(tr('pcLang'))} <select data-chpl="1">${[['en', tr('pcLat')], ['ja', '日本語'], ['ko', '한국어'], ['zh', '简体中文'], ['zh-TW', '繁體中文']].map(([a, b]) => `<option value="${a}"${a === lang() ? ' selected' : ''}>${E(b)}</option>`).join('')}</select></label>`;
  const html = () => `<details class="c" id="chpic"${open ? ' open' : ''}><summary><b>${E(tr('pcT'))}</b></summary><div>${body()}</div></details>`;
  const draw = () => { const d = document.querySelector('#chpic>div'); if (d) d.innerHTML = body(); };
  document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.chp) { const f = [...e.target.files || []]; e.target.value = ''; read(f); } else if (d.chpl) LS.s('slang', e.target.value); });
  document.addEventListener('toggle', e => { if (e.target.id === 'chpic') { open = e.target.open ? 1 : 0; if (!open) msg = bad = ''; } }, true);
  document.addEventListener('paste', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !document.getElementById('chpic') && !document.getElementById('chfoe')) return; const f = e.clipboardData && [...e.clipboardData.files].filter(x => /^image\//.test(x.type)); if (f && f.length) (document.getElementById('chpic') ? read : foe)(f); });
  /* ---------- the opponent's team before a battle: a photo of the team preview -> who to bring ----------
     F0 = {R: six rows of [{key, v}] best first, L: the six picked, un: rows that aren't sure, own: own team in the photo}, FL = all opponents read since the page is open.
     Several photos of the same team: every row comes from the photo where it is clearest */
  let F0 = null, FL = [], fb = '', fx = '', fo = 0, SPL = null;
  const use = k => { const x = USE[FMT].top.find(z => z[0] === k); return x ? x[1] : 0; };
  /* pictures and types of everything that can stand there; what is used a lot is a little more likely */
  const sprites = () => { SPL = SPL || MONS.filter(m => !m.tag && CHK.gpic(m.k) && CHK.teamK(m.k) === m.k).map(m => ({key:m.k, src:CHK.gpic(m.k), t:m.t.map(t => CHK.TC[t])})); return SPL.map(x => { const u = FMS.get(BYK.get(x.key).d).reduce((a, k) => a + use(k), 0) + MONS.filter(m => m.tag && m.d === BYK.get(x.key).d).reduce((a, m) => a + use(m.k), 0); return Object.assign({}, x, {b:u ? Math.min(.07, .03 + u * .002) : 0}); }); };
  const warm = async () => { try { now(); await load(); await PHOTO.warm(lang(), sprites()); names(lang()); } catch (e) { console.warn(e); } };
  /* the usual sets; who mostly comes with a Mega Stone gets it */
  function foeMons(L) { let mg = 0; const it = new Set(); return L.map(k => { const b = BYK.get(k), M = MONS.filter(m => m.tag && m.d === b.d && CHK.baseOf(m).k === k).sort((x, y) => use(y.k) - use(x.k))[0]; let q = k; if (M && mg < 2 && use(M.k) > use(k) && setOf(M.k, FMT)) { q = M.k; mg++; } const t = fromSet(q, setOf(q, FMT)); if (t.it && it.has(t.it) && t.it !== MS[q]) { const S = CHK.SETS && CHK.SETS[q], o = S && (S[FMT] || []).find(z => z.it && !it.has(z.it)); if (o) t.it = o.it; } it.add(t.it); return t; }); }
  const foeSet = () => { now(); CHK.foeP(foeMons(F0.L), tr('chFoN')); };
  const sure = q => q[0].v - (q[1] ? q[1].v : 0), dex = k => BYK.get(k).d;
  /* the six of the rows: nobody twice; what the reader has corrected stays */
  function six(F) { const L = [], fix = F.fix || (F.fix = {}); F.un = F.R.map((q, i) => !fix[i] && (q[0].v < .3 || sure(q) < .08)); F.R.forEach((q, i) => { const z = fix[i] ? {key:fix[i]} : q.find(x => !L.some(k => dex(k) === dex(x.key))) || q[0]; L.push(z.key); }); F.L = L; return F; }
  async function foe1(files) {
    if (!files.length) return []; fo = 1; fx = ''; fb = tr('pcLoad'); fdraw(); const got = []; let no = 0;
    try {
      now(); await load(); const l = lang(), N = await names(l), S = sprites();
      for (const [i, f] of files.entries()) {
        const R = await PHOTO.foes(f, {names:N, lang:l, sprites:S, on:a => { fb = a === 'load' ? tr('pcLoad') : a === 'match' ? tr('chFoCmp') + (files.length > 1 ? ` (${i + 1}/${files.length})` : '') : tr('pcBusy', i + 1, files.length); if (tell) tell(fb); fdraw(); }});
        now(); let F = six({R:R.rows, own:R.own.filter((k, i) => R.own.indexOf(k) === i)}); if (F.un.filter(Boolean).length > 3) { no++; continue; }
        const same = FL.find(o => o.L.filter((k, i) => dex(k) === dex(F.L[i])).length > 2 || o.L.filter(k => F.L.some(q => dex(q) === dex(k))).length > 3);
        if (same) { same.R = same.R.map((q, i) => sure(F.R[i]) > sure(q) ? F.R[i] : q); same.own = [...new Set(same.own.concat(F.own))]; F = six(same); } else { FL.push(F); if (FL.length > 9) FL.shift(); }
        if (!got.includes(F)) got.push(F);
      }
      if (got.length) { F0 = got[got.length - 1]; if (!TEAM.length && F0.own.length > 3) loadTeam(F0.own.slice(0, 6).map(k => member({key:k, mv:[]}))); foeSet(); } else if (no) fx = tr('chFoNo');
    } catch (e) { console.warn(e); fx = tr('pcErr'); }
    fb = ''; fdraw(); const d = document.getElementById('chfoe'); if (F0 && d) d.scrollIntoView({block:'start'}); return got;
  }
  const nm = k => LP(BYK.get(k).n), fbtn = cam => `<label class="pcf${cam ? '' : ' alt'}"><input type="file" accept="image/*"${cam ? ' capture="environment"' : ' multiple'} data-chf="1"><span>${E(tr(cam ? 'pcCam' : 'pcPick'))}</span></label>`;
  function answer() {
    const b = CHK.best(); if (!b.best.length) return ''; const l = b.leads[0];
    return `<p class="adv" aria-live="polite">⭐ <b>${E(tr('chFoB', b.best.map(nm).join(', ')))}</b>${l ? '<br>' + E(tr('chFoL', l.t.map(nm).join(' + '), l.m.map(nm).join(' + '))) : ''}</p>`;
  }
  function fbody() {
    if (fb) return `<p aria-live="polite"><span class="pcw" aria-hidden="true"></span> ${E(fb)}</p><div class="bar">${fbtn(1)}${fbtn(0)}</div>`; let h = ''; now();
    if (F0) { const all = MONS.filter(m => !m.tag && CHK.teamK(m.k) === m.k).map(m => [m.k, LP(m.n)]).sort((a, c) => a[1].localeCompare(c[1])), op = (k, s) => `<option value="${k}"${s ? ' selected' : ''}>${E(nm(k))}</option>`, miss = F0.own.length > 3 && TEAM.length && F0.own.filter(k => TEAM.some(t => BYK.get(t.k).d === BYK.get(k).d)).length < F0.own.length / 2;
      h = (FL.length > 1 ? `<div class="foc" role="group">${FL.map((o, i) => `<button type="button" data-chfo="${i}" aria-pressed="${o === F0}"><b>${i + 1}</b>${o.L.map(k => CHK.spr(k, 0, 'ps', nm(k))).join('')}</button>`).join('')}</div>` : '') + answer() + `<p class="mu sm">${E(tr('chFoChk'))}${F0.un.some(Boolean) ? ' ' + E(tr('chFoUn')) : ''}</p><div class="fog">${F0.L.map((k, i) => `<label class="${F0.un[i] ? 'un' : ''}">${CHK.spr(k, 0, 'ps', nm(k))}<span>${E(nm(k))} ▾</span><select data-chfi="${i}" aria-label="${E(nm(k))}"><optgroup label="≈">${[...new Set([k, ...F0.R[i].map(x => x.key)])].map(q => op(q, q === k)).join('')}</optgroup><optgroup label="A–Z">${all.map(([q]) => op(q)).join('')}</optgroup></select></label>`).join('')}</div>${miss ? `<div class="bar"><button type="button" data-chfm="1">📥 ${E(tr('chFoMine'))}</button></div>` : ''}`; }
    return `${h}${fx ? `<p class="warn sm" role="alert">${E(fx)}</p>` : ''}${F0 ? '' : `<p class="mu sm">${E(tr('chFoP'))}</p>`}<div class="bar">${fbtn(1)}${fbtn(0)}</div>${many()}<p class="mu sm">🔒 ${E(tr('pcPriv'))}</p>`;
  }
  const foeH = () => `<details class="c" id="chfoe"${fo ? ' open' : ''}><summary><b>${E(tr('chFoT'))}</b></summary><div>${fo ? fbody() : ''}</div></details>`;
  const fdraw = () => { const d = document.querySelector('#chfoe>div'); if (d) d.innerHTML = fbody(); };
  document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.chf) { const f = [...e.target.files || []]; e.target.value = ''; foe(f); } else if (d.chfi != null && F0) { const i = +d.chfi; F0.fix[i] = F0.L[i] = e.target.value; F0.un[i] = false; foeSet(); fdraw(); } });
  document.addEventListener('click', e => { const o = e.target.closest && e.target.closest('[data-chfo]'), g = e.target.closest && e.target.closest('[data-chgo]'); if (o && FL[+o.dataset.chfo]) { F0 = FL[+o.dataset.chfo]; foeSet(); fdraw(); return; } if (g) { const [k, i] = g.dataset.chgo.split(':'); if (FL[+i] && k === 'foe') { F0 = FL[+i]; foeSet(); } setTimeout(() => to(k), 30); return; } if (e.target.closest && e.target.closest('[data-chfm]') && F0) { now(); loadTeam(F0.own.map(k => member({key:k, mv:[]}, TEAM.find(t => BYK.get(t.k).d === BYK.get(k).d)))); foeSet(); fdraw(); } });
  document.addEventListener('toggle', e => { if (e.target.id !== 'chfoe') return; const was = fo; fo = e.target.open ? 1 : 0; if (fo && !was) { fdraw(); warm(); } else if (!fo && was && !fb) { fx = ''; if (window.PHOTO) PHOTO.done(); } }, true);
  /* pictures sent to the Android app from the share menu (../app.js) */
  /* the place where the pictures go */
  function to(k) { if (k === 'team') { open = 1; CHK.tsub('my'); CHK.go('team'); } else { fo = 1; CHK.go('battle'); warm(); } const d = document.getElementById(k === 'team' ? 'chpic' : 'chfoe'); if (d) d.scrollIntoView({block:'start'}); }
  /* called without pictures: only opens the place (📷 on the home menu, address #pic=foe) */
  window.SHAREIN = {team: f => { to('team'); if (f) read(f); }, foe: f => { to('foe'); if (f) foe(f); }};
  /* 📷 in the chat (../ask.js): what can be in the pictures, and the answer to them */
  window.PICASK = {kinds: () => [['foe', '⚔️', 'picO'], ['team', '🧩', 'picT']], async run(k, f, on) {
    const t = ASK.t, who = L => `<div class="askm">${L.map(q => `<span>${CHK.spr(q, 0, 'ps', '')}${E(nm(q))}</span>`).join('')}</div>`; tell = on; let G = null, ok = '';
    try { if (k === 'foe') G = await foe(f); else { await read(f); ok = msg; } } finally { tell = null; }
    if (k === 'team') return ok ? `<p>✅ ${E(ok)}</p>` + ASK.go([`<button type="button" data-chgo="team:0">🧩 ${E(tr('lkMy'))}</button>`]) : `<p>${E(bad || tr('pcNone'))}</p>`;
    if (!G.length) return `<p>${E(fx || tr('pcNone'))}</p>`;
    return G.map((F, i) => { F0 = F; foeSet(); return (G.length > 1 ? `<h3>${E(t('picO'))} ${i + 1}</h3>` : '') + who(F.L) + (answer() || `<p>${E(tr('chNoTeam'))}</p>`) + (F.un.some(Boolean) ? `<p>${E(t('picU', F.L.filter((q, j) => F.un[j]).map(nm).join(', ')))}</p>` : '') + ASK.go([`<button type="button" class="two" data-chgo="foe:${FL.indexOf(F)}">✏️ ${E(t('picK'))}</button>`]); }).join('');
  }};
  return {html, foeH};
})();
