/* Shiny counter (HUNT), a page of the Living Pokédex (#hunt, or #hunt=emerald from a guide). Every hunt counts tries, time and the chance to have met one by now.
   Kept on the device: dx:hunt = {c: open hunt, L: [{i id, n Pokédex number, g game or '', m method, x: {extra: value}, o own odds, s: [[chance, tries], …], b tries it started with, t time in ms, a last try or 0 when paused, k tries per tap, f day it was found}]}.
   s keeps the odds of every try, so a change of method or a new Shiny Charm in the middle of a hunt counts from then on only.
   Odds (RATE): D = 1 in D per roll, r = rolls, one more roll = one more chance; q = a fixed chance [without, with Shiny Charm], ~ in front = only roughly known.
   Checked against serebii.net (Sword/Shield, Brilliant Diamond, Legends: Arceus, Scarlet/Violet, Legends: Z-A, Let's Go) and the guide on pokemondb.net/pokebase/403360 on 2026-12-30. What depends on a chain or a search level step by step (DexNav, Ultra Warp Ride) isn't listed: own odds. */
'use strict';
const HUNT = (() => {
  const CAP = 6e5, B1 = {k: 'base', r: 1}, MAS = {k: 'mas', r: 6}, sp = r => [0, 1, 2, 3].map(i => [i, r * i]);
  const RATE = {
    g2: {D: 8192, m: [B1, {k: 'egg2', q: [64]}]}, g3: {D: 8192, m: [B1]}, g4: {D: 8192, m: [B1, {k: 'mas', r: 5}]}, dp: {D: 8192, m: [B1, {k: 'mas', r: 5}, {k: 'rad', q: [200], e: 1}]}, bw: {D: 8192, m: [B1, MAS]}, b2: {D: 8192, ch: 2, m: [B1, MAS]},
    xy: {D: 4096, ch: 2, m: [B1, MAS, {k: 'saf', r: 5}, {k: 'rad', q: [200], e: 1}, {k: 'fis', q: [96], e: 1}]}, or: {D: 4096, ch: 2, m: [B1, MAS, {k: 'fis', q: [96], e: 1}]}, sm: {D: 4096, ch: 2, m: [B1, MAS, {k: 'sos', r: 13}]},
    lg: {D: 4096, ch: 2, m: [{...B1, w: ['lure']}, ...[['11–20', 3], ['21–30', 7], ['31+', 11]].map(([a, r]) => ({k: 'cmb', a, r: 1 + r, w: ['lure']}))]},
    ss: {D: 4096, ch: 2, m: [B1, MAS, ...[1, 50, 100, 200, 300, 500].map((a, i) => ({k: 'bri', a, r: 2 + i})), {k: 'dyn', q: [300, 100]}]},
    bd: {D: 4096, ch: 2, m: [{...B1, no: 1}, {k: 'egg', r: 1}, MAS, {k: 'rad', q: [99]}, {k: 'und', r: 2, no: 1}]},
    la: {D: 4096, ch: 3, m: [{...B1, w: ['res']}, {k: 'out', r: 26, w: ['res']}, {k: 'mmo', r: 13, w: ['res']}]},
    sv: {D: 4096, ch: 2, m: [{...B1, w: ['san']}, MAS, {k: 'ou3', a: 30, r: 2, w: ['san']}, {k: 'ou3', a: 60, r: 3, w: ['san']}]},
    za: {D: 4096, ch: 3, m: [{...B1, w: ['don']}]}
  };
  const XT = {lure: [[0, 0], [1, 1]], res: [[0, 0], [1, 1], [2, 3]], san: sp(1), don: sp(1)};
  const FAM = {gold: 'g2', silver: 'g2', crystal: 'g2', ruby: 'g3', sapphire: 'g3', emerald: 'g3', firered: 'g3', leafgreen: 'g3', diamond: 'dp', pearl: 'dp', platinum: 'dp', heartgold: 'g4', soulsilver: 'g4', black: 'bw', white: 'bw', black2: 'b2', white2: 'b2', x: 'xy', y: 'xy', 'omega-ruby': 'or', 'alpha-sapphire': 'or', sun: 'sm', moon: 'sm', 'ultra-sun': 'sm', 'ultra-moon': 'sm', 'lets-go-pikachu': 'lg', 'lets-go-eevee': 'lg', sword: 'ss', shield: 'ss', 'brilliant-diamond': 'bd', 'shining-pearl': 'bd', 'legends-arceus': 'la', scarlet: 'sv', violet: 'sv', 'legends-za': 'za'};
  const ok = h => h && h.n >= 1 && Array.isArray(h.s), Z = LS.g('hunt', null) || {}; Z.L = (Array.isArray(Z.L) ? Z.L : []).filter(ok);
  let F = null, FQ = '', TK = 0, WL = null, SAY = null, from = '';
  const put = () => LS.s('hunt', Z), by = i => Z.L.find(h => h.i === +i), cur = () => { const h = by(Z.c); return h && !h.f ? h : Z.L.find(x => !x.f); };
  const met = h => { const R = RATE[FAM[h.g]]; return R && (R.m[h.m] || R.m[0]); };
  /* the chance of one try: [chance, only roughly known] */
  const rate = h => { const R = RATE[FAM[h.g]], m = met(h); if (!m) return [1 / Math.max(1, +h.o || 4096), 0]; const x = h.x || {}, c = R.ch && !m.no && x.ch; if (m.q) return [1 / (c && m.q[1] || m.q[0]), m.e]; let r = m.r + (c ? R.ch : 0); for (const w of m.w || []) r += (XT[w].find(y => y[0] === +x[w]) || [0, 0])[1]; return [1 - Math.pow(1 - 1 / R.D, r), 0]; };
  const cnt = h => h.s.reduce((a, x) => a + x[1], 0), luck = h => 1 - h.s.reduce((a, [p, n]) => a * Math.pow(1 - p, n), 1), one = p => num(Math.round(1 / p));
  const add = (h, n) => { const p = rate(h)[0], l = h.s[h.s.length - 1]; if (n > 0) { l && l[0] === p ? l[1] += n : h.s.push([p, n]); return; } n = -n; while (n && h.s.length) { const l = h.s[h.s.length - 1], k = Math.min(n, l[1]); l[1] -= k; n -= k; if (!l[1]) h.s.pop(); } };
  const ms = h => h.t + (h.a ? Math.min(Date.now() - h.a, CAP) : 0), runs = h => h.a && Date.now() - h.a < CAP;
  const clock = x => { const s = Math.floor(x / 1000), p = n => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
  const pct = x => num(x * 100, x < .1 ? 1 : 0), nm = n => N.n[n - 1], gm = h => h.g ? gN(D.g.indexOf(h.g)) : t('dhOth');
  const mN = m => t('dh_' + m.k, m.a || 0), how = h => { const m = met(h), x = h.x || {}; if (!m) return ''; const R = RATE[FAM[h.g]]; return [mN(m), R.ch && !m.no && x.ch && !(m.q && !m.q[1]) && t('dhCh'), ...(m.w || []).map(w => +x[w] ? xN(w, +x[w]) : '')].filter(Boolean).join(' · '); };
  const xN = (w, v) => w === 'res' ? t('dhRes' + v) : w === 'lure' ? t('dhLure') : t(w === 'san' ? 'dhSan' : 'dhDon', v);
  const pic = (n, c = '') => `<img class="${c}" crossorigin="anonymous" data-spr="${n}-0" data-sh="1" alt="">`;
  /* the screen stays on while a hunt runs */
  const wake = async on => { try { if (on && !WL && navigator.wakeLock && !document.hidden) { WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => { WL = null; }); } else if (!on && WL) { const w = WL; WL = null; await w.release(); } } catch (e) { WL = null; } };

  function curH(h) {
    const [p, e] = rate(h), c = luck(h), n = cnt(h), half = Math.ceil(Math.log(.5) / Math.log(1 - p)), T = ms(h), hr = (n - (h.b || 0)) / (T / 36e5), H = how(h);
    return `<section class="dhc"><div class="dhp">${pic(h.n)}<div><h2>${E(nm(h.n))}</h2><p>${E(gm(h))}${H ? ' · ' + E(H) : ''}</p><p><b>${e ? '≈ ' : ''}${E(t('dhIn', one(p)))}</b> <button type="button" class="dhe" data-a="hEdit:${h.i}">✏️ ${E(t('dhEd'))}</button></p></div></div>
<div class="dhn" id="dhn" role="status" aria-label="${E(t('dhTr', num(n)))}">${num(n)}</div>
<div class="dhb"><button type="button" data-a="hSub" aria-label="${E(t('dhUn'))}"${n ? '' : ' disabled'}>−${h.k > 1 ? num(h.k) : ''}</button><button type="button" class="dhx" data-a="hAdd">+${num(h.k || 1)}</button><button type="button" data-a="hPause" aria-label="${E(t(runs(h) ? 'dhPa' : 'dhGo'))}">${runs(h) ? '❚❚' : '▶'}</button></div>
<p class="dht" id="dht">${timeH(h)}</p>
<div class="dhl"><div class="dhbar" aria-hidden="true"><i style="width:${(c * 100).toFixed(2)}%"></i><u></u></div><p><b>${E(t('dhLk', pct(c)))}</b><br><span class="mu">${E(t('dhHalf', num(half)))}</span></p></div>
<button type="button" class="dxy" data-a="hGot">✨ ${E(t('dhGot'))}</button></section>`;
  }
  const timeH = h => { const T = ms(h), n = cnt(h) - (h.b || 0), r = T > 6e4 && n > 1 ? Math.round(n / (T / 36e5)) : 0; return `⏱ ${clock(T)}${r ? ` · ${E(t('dhHr', num(r)))}` : ''}${!runs(h) && cnt(h) ? ` · ${E(t('dhPd'))}` : ''}`; };
  function draw() {
    document.documentElement.lang = LANG; document.title = t('dhT') + ' · Challenge Guides'; const h = cur(), A1 = Z.L.filter(x => !x.f), D1 = Z.L.filter(x => x.f).sort((a, b) => b.f - a.f); if (h) Z.c = h.i;
    $('#m').innerHTML = `<div class="dxh">${LOOK.menuB()}<h1>✨ ${E(t('dhT'))}</h1><label class="ib"><span aria-hidden="true">${LN[LANG][0]}</span><select id="lang" aria-label="Language">${Object.entries(LN).map(([k, x]) => `<option value="${k}"${k === LANG ? ' selected' : ''}>${x[0]} ${x[1]}</option>`).join('')}</select></label></div>
<p class="mu" style="margin:2px 0 6px">${E(t('dhP'))}</p><div class="dxr dhr" role="group"><button type="button" data-a="hBack">‹ ${E(t('dxT'))}</button><button type="button" data-a="hNew"${h ? '' : ' class="pri"'}>＋ ${E(t('dhNew'))}</button>${A1.length > 1 ? A1.map(x => `<button type="button" class="dhs" data-a="hCur:${x.i}" aria-pressed="${x === h}" aria-label="${E(nm(x.n))}, ${num(cnt(x))}">${pic(x.n)}${num(cnt(x))}</button>`).join('') : ''}</div>
${SAY ? `<section class="dhc dhw">${pic(SAY.n)}<h2>✨ ${E(t('dhWon', nm(SAY.n)))}</h2><p>${E(doneT(SAY))}</p><button type="button" data-a="hOk">OK</button></section>` : ''}${h ? curH(h) : SAY ? '' : `<section class="dhc dh0"><p>${E(t('dh0'))}</p><button type="button" class="dxy" data-a="hNew">＋ ${E(t('dhNew'))}</button></section>`}
${h ? `<p class="mu dhq">${E(t('dhEq'))}</p>` : ''}${D1.length ? `<h3>${E(t('dhFnd', num(D1.length)))}</h3><div class="dhf">${D1.map(x => `<div>${pic(x.n)}<span><b>${E(nm(x.n))}</b><small>${E(doneT(x))}<br>${E(gm(x))} · ${new Date(x.f).toLocaleDateString(LANG === 'pt' ? 'pt-BR' : LANG)}</small></span><button type="button" data-a="hRe:${x.i}" aria-label="${E(t('dhRe'))}" title="${E(t('dhRe'))}">↩️</button><button type="button" data-a="hDel:${x.i}" aria-label="${E(t('dhDel'))}" title="${E(t('dhDel'))}">🗑️</button></div>`).join('')}</div>` : ''}`;
    foot(); fill(); clearInterval(TK); TK = setInterval(() => { const e = $('#dht'), h = cur(); if (!on() || !e || !h) { clearInterval(TK); wake(0); return; } const b = $('[data-a=hPause]'), r = runs(h); e.innerHTML = timeH(h); if (b && (b.textContent === '❚❚') !== !!r) { b.textContent = r ? '❚❚' : '▶'; b.setAttribute('aria-label', t(r ? 'dhPa' : 'dhGo')); } if (!r) wake(0); }, 1000);
  }
  /* 100 people with the same odds: how many needed longer */
  const doneT = h => { const c = luck(h), n = cnt(h); return t('dhTr', num(n)) + ' · ' + clock(h.t) + (n ? ' · ' + (c < .5 ? t('dhFast', num(Math.max(1, Math.min(99, Math.round((1 - c) * 100))))) : t('dhSlow', num(Math.max(1, Math.min(99, Math.round(c * 100)))))) : ''); };

  /* ---------- new hunt, or another method for a running one ---------- */
  const gmL = n => D.g.filter((g, i) => FAM[g] && games(n).has(i));
  function form() {
    const d = $('#dlg'), f = F, G1 = f.n ? gmL(f.n) : [], mine = G1.filter(g => MINE.has(g)), rest = G1.filter(g => !MINE.has(g)), R = RATE[FAM[f.g]], m = met(f), op = g => `<option value="${g}"${g === f.g ? ' selected' : ''}>${E(gN(D.g.indexOf(g)))}</option>`, sel = (k, L, v) => `<select data-hf="${k}">${L.map(([x, n]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${E(n)}</option>`).join('')}</select>`;
    const [p, e] = rate(f); d.dataset.n = ''; d.innerHTML = `<div class="dxd"><h2>${E(t(f.i ? 'dhEd' : 'dhNew'))}</h2><button type="button" data-a="close" aria-label="${E(t('dxCl'))}">✕</button></div>${!f.n ? `<div class="dxs"><input type="search" id="hq" value="${E(FQ)}" placeholder="🔎 ${E(t('dxQ'))}" aria-label="${E(t('dxQ'))}" autocomplete="off"></div><div id="hg">${pickH()}</div>` : `<div class="dhp">${pic(f.n)}<div><h2>${E(nm(f.n))}</h2>${f.i ? '' : `<button type="button" class="dhe" data-a="hPick:0">🔄 ${E(t('dhOther'))}</button>`}</div></div>
<label class="dhi"><span>${E(t('dhGm'))}</span><select data-hf="g">${mine.map(op).join('')}${rest.map(op).join('')}<option value=""${f.g ? '' : ' selected'}>${E(t('dhOth'))}</option></select></label>${R ? `${R.m.length > 1 ? `<label class="dhi"><span>${E(t('dhMe'))}</span>${sel('m', R.m.map((x, i) => [i, mN(x)]), f.m || 0)}</label>` : ''}${R.ch && !m.no && !(m.q && !m.q[1]) ? `<label class="dhk"><input type="checkbox" data-hf="ch"${f.x.ch ? ' checked' : ''}><span>${E(t('dhCh'))}</span></label>` : ''}${(m.w || []).map(w => w === 'lure' ? `<label class="dhk"><input type="checkbox" data-hf="lure"${+f.x.lure ? ' checked' : ''}><span>${E(xN('lure', 1))}</span></label>` : `<label class="dhi"><span>${E(t('dhW_' + w))}</span>${sel(w, XT[w].map(([v]) => [v, v ? xN(w, v) : t('dhNo')]), +f.x[w] || 0)}</label>`).join('')}` : `<label class="dhi"><span>${E(t('dhOwn'))}</span><input type="number" inputmode="numeric" min="1" max="999999" data-hf="o" value="${+f.o || 4096}"></label>`}
<div class="dh2"><label class="dhi"><span>${E(t('dhCn'))}</span><input type="number" inputmode="numeric" min="0" max="9999999" data-hf="c" value="${f.c}"></label><label class="dhi"><span>${E(t('dhSt'))}</span><input type="number" inputmode="numeric" min="1" max="99" data-hf="k" value="${f.k}"></label></div>
<p class="dho"><b id="ho">${e ? '≈ ' : ''}${E(t('dhIn', one(p)))}</b></p><button type="button" class="dxy" data-a="hSave">${E(t(f.i ? 'dhSv' : 'dhStart'))}</button>${f.i ? `<button type="button" class="dhd" data-a="hDel:${f.i}">🗑️ ${E(t('dhDel'))}</button>` : `<p class="mu">${E(t('dhLock'))}</p>`}`}`;
    if (!d.open) d.showModal(); fill();
  }
  const pickH = () => { const q = FQ.trim().toLowerCase(), L = all().filter(n => !SHI.has(n) || q).filter(n => !q || String(n) === q.replace(/^#?0*/, '') || nm(n).toLowerCase().includes(q) || D.n[n - 1].toLowerCase().includes(q) || NAMES.hit(D.n[n - 1], FQ)).filter(n => gmL(n).length || q).slice(0, 60); return L.length ? `<div class="dxg">${L.map(n => `<button type="button" class="dhg" data-a="hPick:${n}" aria-label="${E(nm(n))}">${pic(n)}<small>${E(nm(n))}</small></button>`).join('')}</div>` : `<p class="mu">${E(t('dxGone'))}</p>`; };
  const start = n => { const l = Z.L.find(x => !x.f && x.i === Z.c) || Z.L[Z.L.length - 1]; F = {n: 0, g: '', m: 0, x: {ch: l && l.x && l.x.ch ? 1 : 0}, o: 4096, c: 0, k: 1}; FQ = ''; if (n) pick(n, l); };
  const pick = (n, l) => { F.n = n; const G1 = gmL(n), w = [from, l && l.g, ...[...MINE]].find(g => G1.includes(g)); F.g = w || G1[G1.length - 1] || ''; F.m = 0; };
  const on = () => /^#hunt/.test(location.hash), show = () => { const m = /^#hunt=([\w-]+)$/.exec(location.hash); if (m) from = m[1]; draw(); };
  Object.assign(A, {
    hunt() { location.hash = 'hunt'; }, hBack() { location.hash = ''; }, hNew() { start(); form(); }, hPick(n) { if (+n) { pick(+n, by(Z.c)); } else F.n = 0; form(); if (!+n) $('#hq').focus(); }, hOne(n) { start(+n); location.hash = 'hunt'; form(); },
    hCur(i) { const h = cur(); if (h && h.a) { h.t = ms(h); h.a = 0; } Z.c = +i; put(); draw(); },
    hEdit(i) { const h = by(i); F = {...h, x: {...h.x}, c: cnt(h)}; form(); },
    hSave() { const c = Math.max(0, Math.min(9999999, Math.round(+F.c) || 0)), k = Math.max(1, Math.min(99, Math.round(+F.k) || 1)), o = Math.max(1, Math.min(999999, Math.round(+F.o) || 4096)); let h = F.i && by(F.i); if (!h) { const l = cur(); if (l && l.a) { l.t = ms(l); l.a = 0; } h = {i: Math.max(0, ...Z.L.map(x => x.i)) + 1, n: F.n, s: [], b: c, t: 0, a: 0}; Z.L.push(h); } Object.assign(h, {g: F.g, m: +F.m || 0, x: F.x, o, k}); const df = c - cnt(h); if (df) { add(h, df); if (F.i) h.b = Math.max(0, Math.min(c, (h.b || 0) + df)); } Z.c = h.i; SAY = null; put(); $('#dlg').close(); draw(); },
    hAdd() { const h = cur(); if (!h) return; h.t = ms(h); h.a = Date.now(); add(h, h.k || 1); put(); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* not allowed yet */ } wake(1); tick1(h); },
    hSub() { const h = cur(); if (!h) return; add(h, -(h.k || 1)); put(); tick1(h); },
    hPause() { const h = cur(); if (!h) return; const r = runs(h); h.t = ms(h); h.a = r ? 0 : Date.now(); put(); wake(!r); tick1(h); },
    hGot() { const h = cur(); if (!h) return; h.t = ms(h); h.a = 0; h.f = Date.now(); if (!SHI.has(h.n)) { SHI.add(h.n); h.sh = 1; LS.s('shiny', [...SHI].sort((a, b) => a - b)); } SAY = h; put(); wake(0); draw(); scrollTo(0, 0); },
    hOk() { SAY = null; draw(); }, hRe(i) { const h = by(i); delete h.f; if (h.sh) { SHI.delete(h.n); delete h.sh; LS.s('shiny', [...SHI].sort((a, b) => a - b)); } Z.c = h.i; SAY = null; put(); draw(); scrollTo(0, 0); },
    hDel(i) { const h = by(i); if (!h || !confirm(t('dhDelQ', nm(h.n), num(cnt(h))))) return; Z.L = Z.L.filter(x => x !== h); if (SAY === h) SAY = null; put(); $('#dlg').close(); draw(); }
  });
  /* only what a tap changes, so fast tapping never loses the button */
  function tick1(h) { const s = $('.dhc:not(.dhw)'), x = document.createElement('div'); if (!s) return draw(); x.innerHTML = curH(h); for (const q of ['.dhn', '.dht', '.dhl']) s.querySelector(q).replaceWith(x.querySelector(q)); const a = s.querySelector('[data-a=hSub]'), b = x.querySelector('[data-a=hSub]'), c = s.querySelector('[data-a=hPause]'), d = x.querySelector('[data-a=hPause]'); a.disabled = b.disabled; c.textContent = d.textContent; c.setAttribute('aria-label', d.getAttribute('aria-label')); const k = document.querySelector(`.dhs[data-a="hCur:${h.i}"]`); if (k) k.lastChild.data = num(cnt(h)); if (moveOn()) s.querySelector('.dhn').animate([{scale: 1.12}, {scale: 1}], 160); }
  document.addEventListener('input', e => { if (e.target.id === 'hq') { FQ = e.target.value; $('#hg').innerHTML = pickH(); fill(); return; } const k = e.target.dataset && e.target.dataset.hf; if (!k || !F) return; if (/^[ock]$/.test(k)) { F[k] = e.target.value; if (k === 'o') $('#ho').textContent = t('dhIn', one(rate(F)[0])); } });
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.hf; if (!k || !F || /^[ock]$/.test(k)) return; const v = e.target.type === 'checkbox' ? +e.target.checked : e.target.value; if (k === 'g') { F.g = v; F.m = 0; } else if (k === 'm') F.m = +v; else F.x = {...F.x, [k]: +v}; form(); const n = $(`#dlg [data-hf="${k}"]`); if (n) n.focus({preventScroll: true}); });
  document.addEventListener('keydown', e => { if (!on() || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('#dlg').open || document.querySelector('dialog[open]') || !cur()) return; const g = e.target.closest('input,select,textarea,button,a,summary'); if (e.key === '+' || !g && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); A.hAdd(); } else if (!g && (e.key === '-' || e.key === 'Backspace')) { e.preventDefault(); A.hSub(); } });
  document.addEventListener('visibilitychange', () => { const h = !document.hidden && on() && cur(); if (h && runs(h)) wake(1); });
  /* for the backup code */
  const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), code = () => Z.L.length ? '.H-' + b64(JSON.stringify(Z.L.map(h => ({...h, a: 0, t: Math.round(ms(h))})))) : '';
  function load(v) { const m = /\.H-([\w-]+)/.exec(v); if (!m) return 0; try { const L = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))).filter(h => ok(h) && h.n <= D.n.length && h.s.every(x => x[0] > 0 && x[0] <= 1 && x[1] > 0)); let c = 0, i = Math.max(0, ...Z.L.map(x => x.i)); for (const h of L) { if (Z.L.some(x => x.n === h.n && x.g === h.g && cnt(x) >= cnt(h) && !!x.f === !!h.f)) continue; const o = {i: ++i, n: +h.n, g: FAM[h.g] ? h.g : '', m: +h.m || 0, x: Object.fromEntries(Object.entries(h.x || {}).filter(x => /^(ch|lure|res|san|don)$/.test(x[0])).map(([k, y]) => [k, +y || 0])), o: +h.o || 4096, s: h.s.map(x => [+x[0], +x[1]]), b: +h.b || 0, t: +h.t || 0, a: 0, k: +h.k || 1}; if (h.f) o.f = +h.f; Z.L.push(o); c++; } put(); return c; } catch (e) { return 0; } }
  LOOK.items = () => [['📕', t('dxT'), 'data-a="hBack"'], ['✨', t('dhT'), 'data-a="hunt"']];
  return {get on() { return on(); }, draw, show, code, load, n: () => Z.L.filter(h => !h.f).length, rate, RATE, FAM};
})();
