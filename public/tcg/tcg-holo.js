/* The shine of a card. Only cards that are foil in real life or in Pocket shine (holo.json, tools/tcg/holo.py), each with the pattern of its time and only where the foil is.
   HOLO.on(box, i, code): the card tilts with finger or mouse, never by itself; code = how it came out of the pack (RV = reverse holo). HOLO.kind(i, code) = null or [pattern, area, colour]
   HOLO.pop(box, i): the Pokémon comes out of the frame (outlines: cut-*.json, tools/tcg/cutout.js). HOLO.dive(i): the animation of the ☆☆☆ cards, made from the still picture.
   How the patterns look: tcg-foil.js */
'use strict';
const HOLO = window.HOLO = (() => {
  let E = null, x = 0, y = 0, tx = 0, ty = 0, held = false, raf = 0, FD = null, WT = null; const CUT = {}, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, cl = v => Math.max(-1, Math.min(1, v));
  /* the card only tilts with the finger. The light always moves a little by itself, and with the phone (GY: how far it was turned lately), like when you hold a real card under a lamp */
  let lx = 0, ly = 0, T0 = 0, last2 = 0; const GY = {a: 0, b: 0, a0: null, b0: null};
  const put = z => {
    raf = 0; if (!E || !E.isConnected) { E = null; return; } const move = Math.abs(tx - x) + Math.abs(ty - y) > .004, live = E.dataset.q && !calm() && !document.hidden; if (move) { x += (tx - x) * .22; y += (ty - y) * .22; E.style.setProperty('--hx', x.toFixed(3)); E.style.setProperty('--hy', y.toFixed(3)); E.style.setProperty('--hd', Math.min(1, Math.hypot(x, y)).toFixed(3)); }
    if (E.dataset.q && (move || z - last2 > 30)) { last2 = z; if (!T0) T0 = z; const s = live ? (z - T0) / 1000 : 0, w = held ? .15 : 1, gx = cl(x + GY.a + w * .62 * Math.sin(s * .85 + .35)), gy = cl(y + GY.b + w * .45 * Math.sin(s * .53 + .3)); lx += (gx - lx) * .2; ly += (gy - ly) * .2; const S = E.style; S.setProperty('--lx', lx.toFixed(3)); S.setProperty('--ly', ly.toFixed(3)); S.setProperty('--ld', Math.min(1, .35 + Math.hypot(lx, ly) * .7).toFixed(3)); for (let k = 0; k < 3; k++) S.setProperty('--f' + (k + 1), (.5 + .5 * Math.cos(lx * 6.5 + ly * 5 + k * 2.094)).toFixed(3)); }
    if (move || live) raf = requestAnimationFrame(put);
  };
  addEventListener('deviceorientation', e => { if (!E || e.gamma == null || calm()) return; const g = e.gamma, b = e.beta; if (GY.a0 == null || Math.abs(g - GY.a0) > 60 || Math.abs(b - GY.b0) > 60) { GY.a0 = g; GY.b0 = b; } GY.a0 += (g - GY.a0) * .012; GY.b0 += (b - GY.b0) * .012; GY.a = cl((g - GY.a0) / 16); GY.b = cl((b - GY.b0) / 16); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && E && !raf) raf = requestAnimationFrame(put); });
  const to = (a, b) => { tx = cl(a); ty = cl(b); if (!raf) raf = requestAnimationFrame(put); };
  /* ---------- which cards are foil ---------- */
  const load = () => WT = WT || get('holo.json').then(j => { FD = j; }).catch(() => { WT = null; }), cuts = () => { const g = G; return CUT[g] = CUT[g] || get(`cut-${g}.json`).then(j => CUT[g].d = j).catch(() => { delete CUT[g]; }); };
  const inn = (s, n) => !!s && s.split(',').some(r => { if (r === n) return true; const m = r.match(/^(\d+)-(\d+)$/); return !!m && /^\d+$/.test(n) && +n >= +m[1] && +n <= +m[2]; });
  const BALL = {pokeball: 1, duskball: 1, loveball: 1, friendball: 1, quickball: 1, 'team-rocket': 1, masterball: 1}, SPEC = {cosmos: 'cosmos', galaxy: 'cosmos', tinsel: 'tinsel', 'cracked-ice': 'ice', mirror: 'plain', lenticular: 'line'};
  // the holo pattern of each time
  function era(s, old) {
    if (!old) return /^(BLK|WHT)$/.test(s[0]) ? 'tinsel' : 'mirage'; if (/^(BS|JU|FO|EVO)$/.test(s[0])) return 'star'; if (s[0] === 'LC') return 'cosmos'; if (s[0] === 'CELC') return 'cosmos';
    return {'Base Set': 'cosmos', Neo: 'cosmos', 'E-Card': 'cosmos', EX: 'cosmos', 'Diamond & Pearl': 'cosmos', Platinum: 'cosmos', 'HeartGold & SoulSilver': 'cosmos', 'Black & White': 'tinsel', XY: 'sheen', 'Sun & Moon': 'web', 'Sword & Shield': 'line'}[s[7]] || 'mirage';
  }
  // reverse holo: everything except the picture; nearly every time had its own pattern
  const REV = {LC: 'fire', HL: 'typeHL', RG: 'ballRG', TRR: 'ballRG', DX: 'pin', EM: 'ballEM', UF: 'ballEM', EVO: 'plain'}, ball = i => { const d = X(), s = d.sets[d.c[i][0]], r = G === 'real' && s[0] === 'ASC' && ((FD || {}).real || {}).ASC; for (const k in r && r.r || {}) if (BALL[k] && inn(r.r[k], d.c[i][1])) return k; return ''; };
  function rev(s, old, f) {
    if (!old) return s[0] !== 'ASC' && (/^(TEF|SFA|SCR|SSP)$/.test(s[0]) && /Ancient|Future/.test(f[0]) || s[2] >= '2025-09') ? 'plain' : 'typeSV';
    return REV[s[0]] || {'Diamond & Pearl': 'col', Platinum: 'col', 'HeartGold & SoulSilver': 'col', 'Black & White': 'typeBW', XY: 'typeBW', 'Sun & Moon': 'typeSM', 'Sword & Shield': 'typeSS'}[s[7]] || 'plain';
  }
  const serJ = s => s[10] || s[7], JR = {'Double Rare': ['streak'], 'Triple Rare': ['tex'], 'Super Rare': ['tex'], 'Ultra Rare': ['tex', 'gold'], 'Art Rare': ['tex'], 'Special Art Rare': ['tex', 'hi'], 'Mega Ultra Rare': ['tex', 'gold'], 'Shiny Super Rare': ['shiny'], 'Shiny Rare': ['shiny'], 'Trainer Rare': ['line'], 'Character Rare': ['tex'], 'Character Super Rare': ['tex', 'hi'], 'Radiant Rare': ['hatch'], 'Amazing Rare': ['glit'], 'Rare Prism Star': ['hatch'], 'ACE SPEC Rare': ['line', 'pink'], 'Pikachu Rare': ['cosmos'], 'Mega Attack Rare': ['streak', 'hi'], 'Black White Rare': ['tex', 'mono'], 'Futuristic Rare': ['ice'], 'RGB Rare': ['line', 'hi'], 'Shining': ['cosmos']};
  // Japanese cards: by rarity mark; promos only shine when they are an ex, V, GX ..., for the others nobody lists it
  function kindJ(s, f, r, n, code) {
    const b = ((X().ah || {})[s[0]] || {}).r || {}; if (code === 'RV') return [s[0] === 'JP-M2a' ? 'typeSV' : 'plain', 'out', f[2]]; if (code === 'MB') return ['masterball', 'out']; if (code === 'PB' || code === 'BL') { for (const k in b) if ((k === 'pokeball') === (code === 'PB') && inn(b[k], n)) return [k, 'out']; return ['pokeball', 'out']; }
    const rx = / (ex|EX|GX|V|VMAX|VSTAR|V-UNION|LV\.X|LEGEND|BREAK)$/.test(f[0]); if (r === 'Hyper Rare') return ['tex', 'full', 'pas']; if (JR[r]) return [JR[r][0], 'full', JR[r][1]]; if (/^(Common|Uncommon|Normal)$/.test(r)) return rx ? ['streak', 'full'] : null; if (r === 'Promo') return rx ? ['streak', 'full'] : null; return [era([s[0], 0, s[2], 0, 0, 0, 0, serJ(s)], !/^(Scar|Mega)/.test(serJ(s))), 'win'];
  }
  function kind(i, code) {
    const d = X(), c = d.c[i], s = d.sets[c[0]], f = fOf(i), r = d.r[c[3]], n = c[1], P = (FD || {})[G] || {}; if (s[6] === 2) return kindJ(s, f, r, n, code);
    if (G === 'pocket') {
      const ex = / ex$/.test(f[0]); if (P.S && inn(P.S[s[0]], n)) return ['shiny', 'full']; if (code === 'CF' || code === 'UF') return ['plain', 'win']; if (r === '◊' || r === '◊◊') return null;
      if (r === 'Promo' || r === '???') { const o = P[s[0]] || {}; if (inn(o.i, n)) return ['rays', 'full']; if (inn(o.h, n)) return ['tex', 'full', 'hi']; return ex ? ['streak', 'full'] : inn(o.f, n) || r === '???' ? ['tex', 'full'] : inn(o.s, n) ? ['band', 'win'] : null; }
      return {'◊◊◊': ['band', 'win'], '◊◊◊◊': ['streak', 'full'], '☆': ['tex', 'full'], '☆☆': ['tex', 'full', 'hi'], '☆☆☆': ['rays', 'full'], 'Crown Rare': ['tex', 'full', 'gold']}[r] || null;
    }
    const old = i >= d.nc, o = P[s[0]] || {}, pat = era(s, old), rx = / (ex|EX|GX|V|VMAX|VSTAR|V-UNION|LV\.X|LEGEND|BREAK|-GX|-EX)$/.test(f[0]);
    if (code === 'BL') return [ball(i) || 'pokeball', 'out']; if (code === 'RV') return [rev(s, old, f), /^(DS|LM|HP|CG|DF|PK)$/.test(s[0]) ? 'win' : 'out', f[2]]; if (code === 'PB' || code === 'MB') return [code === 'PB' ? 'pokeball' : 'masterball', s[0] === 'MEW' ? 'full' : 'out'];
    let foil = !(/^(Common|Uncommon|None)$/.test(r) || r === 'Rare' && old); if (inn(o.x, n)) foil = !foil; if (!foil) return null;
    for (const k in o.p || {}) if (SPEC[k] && inn(o.p[k], n)) return [SPEC[k], rx ? 'full' : 'win'];
    const big = {'Double rare': ['streak'], 'ACE SPEC Rare': ['line', 'pink'], 'Rare ACE': ['line', 'pink'], 'Pikachu Rare': ['cosmos'], 'Ultra Rare': ['tex'], 'Rare Ultra': ['tex'], 'Illustration rare': ['tex'], 'Special illustration rare': ['tex', 'hi'], 'Hyper rare': ['tex', 'gold'], 'Mega Hyper Rare': ['tex', 'gold'], 'Mega Attack Rare': ['streak', 'hi'], 'Black White Rare': ['tex', 'mono'], 'Futuristic Rare': ['ice'], 'RGB Rare': ['line', 'hi'], 'Shiny rare': ['shiny'], 'Shiny Ultra Rare': ['shiny'], 'Rare Shiny': ['shiny'], 'Rare Shiny GX': ['shiny'],
      'Rare Rainbow': ['tex', 'pas'], 'Rare BREAK': ['plain', 'gold'], 'Rare Prism Star': ['hatch'], 'Radiant Rare': ['hatch'], 'Amazing Rare': ['glit'], 'Trainer Gallery Rare Holo': ['tex'], 'Rare Holo VMAX': ['tex'], 'Rare Holo VSTAR': ['tex'], 'Rare Holo V': ['streak'], 'Rare Holo GX': ['streak'], 'Rare Holo LV.X': ['cosmos'], 'Rare Prime': ['cosmos'], LEGEND: ['cosmos'], 'Rare Holo Star': ['star'], 'Classic Collection': [pat]}[r];
    if (big) return [big[0], 'full', big[1]]; if (r === 'Rare Secret') return /^(Sun|Sword)/.test(s[7]) ? ['tex', 'full', 'gold'] : /^(Black|XY)/.test(s[7]) ? ['tex', 'full'] : [pat, 'win'];
    if (r === 'Rare Holo EX') return s[7] === 'EX' ? [pat, 'win'] : ['streak', 'full']; return [pat, rx ? 'full' : 'win'];
  }
  /* ---------- where the picture is on the card: left, top, right, bottom in % (Pokémon, Trainer), looked up on one card of every time ---------- */
  const WIN = {'Base Set': [[10.8, 11, 89.2, 51.3], [11.5, 22.5, 88.5, 57]], 'E-Card': [[9.5, 11.3, 96.8, 49], [12, 14.5, 90, 50]], EX: [[5.5, 8.5, 94.5, 47], [6, 14, 93, 49]], 'Diamond & Pearl': [[6, 8.5, 94, 50], [7, 16, 93, 51]], 'HeartGold & SoulSilver': [[3, 7.5, 97, 52.5], [6, 14, 94, 53]], 'Black & White': [[7, 10, 93, 51], [8.5, 16, 91.5, 51]], 'Sun & Moon': [[8, 9.8, 92.5, 48], [8, 13, 92, 53]], sv: [[8, 9.8, 92.5, 47.5], [8, 14.5, 92, 47.5]], pk: [[7.5, 10.3, 92.5, 47.5], [7.5, 14.5, 92.5, 50]]};
  WIN.Neo = WIN['Base Set']; WIN.Platinum = WIN['Diamond & Pearl']; WIN.XY = WIN['Black & White']; WIN['Sword & Shield'] = WIN['Sun & Moon'];
  function clip(i, a) {
    if (a === 'full') return 'inset(0 round 4.5% / 3.3%)'; const s = X().sets[X().c[i][0]], [l, t0, r, b] = WIN[G === 'pocket' ? 'pk' : s[0] === 'EVO' || s[0] === 'JP-CP6' ? 'Base Set' : s[6] === 2 ? /^(Scar|Mega)/.test(serJ(s)) ? 'sv' : serJ(s) : i >= X().nc ? s[7] : 'sv'][fOf(i)[1] === 0 ? 0 : 1];
    const P = G === 'pocket' && a === 'win' && ((FD || {})[G] || {})[s[0]] || {}, nr = X().c[i][1], pt = inn(P.q, nr) ? [[82, 34.2], [97, 34.2], [98.2, 35.2], [98.2, 45.9], [97, 46.9], [82, 46.9], [80.8, 45.9], [80.8, 35.2]] : inn(P.o, nr) ? [...Array(24).keys()].map(k => [+(89.8 + 8.7 * Math.sin(k * Math.PI / 12)).toFixed(1), +(40.1 - 6.2 * Math.cos(k * Math.PI / 12)).toFixed(1)]) : 0;
    const ev = G === 'pocket' && a === 'win' && fOf(i)[1] === 0 && fOf(i)[4] > 0 && [[l, 15.9], [12.8, 15.9], [15.8, 13.5], [15.8, t0]];  // not over the small picture of the earlier stage
    if (pt || ev) return `polygon(${[...ev || [[l, t0]], [r, t0], [r, b], [l, b], ev ? ev[0] : [l, t0], ...pt ? [...pt, pt[0], ev ? ev[0] : [l, t0]] : []].map(p => p[0] + '% ' + p[1] + '%').join(',')})`;  // promo badge: shines as a whole
    if (a === 'win') return `inset(${t0}% ${100 - r}% ${100 - b}% ${l}%)`; const m = 3.6, n = 2.6; return `polygon(evenodd,${m}% ${n}%,${100 - m}% ${n}%,${100 - m}% ${100 - n}%,${m}% ${100 - n}%,${m}% ${n}%,${l}% ${t0}%,${r}% ${t0}%,${r}% ${b}%,${l}% ${b}%,${l}% ${t0}%,${m}% ${n}%)`;
  }
  // Pocket: what shines on the lower half of the card
  const mark = i => { const f = fOf(i); return f[0] === 'Arceus' || (f[11] || []).some(a => / Link$/.test(a[0]) && /Arceus/.test(a[1])) ? 'ring' : PARA.test(f[0]) ? 'right' : ''; }, PARA = /^(Iron [A-Z]\w+|Roaring Moon|Walking Wake|Gouging Fire|Raging Bolt|Great Tusk|Scream Tail|Brute Bonnet|Flutter Mane|Slither Wing|Sandy Shocks)$/;
  // puts the layers of a foil on a card (also when the reader looks at another version of it)
  function foil(k, i, code) {
    k.querySelectorAll('.hlw').forEach(e => e.remove()); k.className = k.className.replace(/ [pac]-\S+/g, ''); const q = kind(i, code); if (!q) { delete k.dataset.q; return; } const P = q[0] === 'tex' && poly(i), m = P ? mid(P) : [50, 38], s = X().sets[X().c[i][0]], glit = q[0] === 'glit';
    k.dataset.q = q[0]; k.classList.add('p-' + q[0], 'a-' + q[1]); if (/^(gold|hi|pink|pas|mono)$/.test(q[2] || '')) k.classList.add('c-' + q[2]); k.style.setProperty('--hc', glit ? 'inset(0 0 48% 0)' : clip(i, q[1]));
    k.insertAdjacentHTML('beforeend', `<span class="hlw" aria-hidden="true">${FOIL.html(q[0], q[2], '', {ox: m[0], oy: m[1], seed: i, sp: q[1] === 'full' && !/^(star|cosmos|glit|ice)$/.test(q[0])})}${q[1] === 'win' && (G === 'real' ? !s[6] : q[0] === 'band') ? FOIL.more(G === 'pocket', G === 'pocket' && mark(i)) : ''}</span>`);
  }
  function on(box, i, code, still) {
    const k = box && (box.matches('.k') ? box : box.querySelector('.k')); if (!k || k.classList.contains('hol')) return; k.classList.add('hol'); E = k; x = y = tx = ty = 0; foil(k, i, code); if (!raf) raf = requestAnimationFrame(put);
    if (still) return; let p0 = null, far = false; const at = e => { const r = (box.closest('.bigk,.bxn') || box).getBoundingClientRect(); to(((e.clientX - r.left) / r.width - .5) * 2, -((e.clientY - r.top) / r.height - .5) * 2); }, end = () => { held = false; p0 = null; to(0, 0); };
    box.addEventListener('pointerdown', e => { p0 = [e.clientX, e.clientY]; far = false; held = true; }); box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !p0) return; held = true; if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 9) far = true; if (!p0 || far) at(e); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(n, end); box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('click', e => { if (far) { far = false; e.stopPropagation(); e.preventDefault(); } }, true);  // moving a card is not a tap
  }
  /* ---------- the Pokémon comes out of the frame ---------- */
  const poly = i => { const s = (CUT[G] && CUT[G].d || {})[X().key[i]]; if (!s) return null; const P = []; for (let k = 0; k < s.length; k += 4) P.push([parseInt(s.slice(k, k + 2), 36) / 12.95, parseInt(s.slice(k + 2, k + 4), 36) / 12.95]); return P; };
  const mid = P => { const a = P.map(p => p[0]), b = P.map(p => p[1]); return [(Math.min(...a) + Math.max(...a)) / 2, (Math.min(...b) + Math.max(...b)) / 2]; }, path = P => `polygon(${P.map(p => p[0].toFixed(1) + '% ' + p[1].toFixed(1) + '%').join(',')})`;
  function pop(box, i, late) {
    const k = box && box.querySelector('.k'), im = k && k.querySelector('img'), P = im && poly(i); if (!P || k.querySelector('.hq')) return false; const m = mid(P);
    k.insertAdjacentHTML('beforeend', `<span class="hq ${late ? 'late' : ''}" style="--ox:${m[0].toFixed(1)}%;--oy:${m[1].toFixed(1)}%" aria-hidden="true"><img src="${esc(im.currentSrc || im.src)}" alt="" style="clip-path:${path(P)}"></span>`); return true;
  }
  /* ---------- ☆☆☆: into the picture and out again ---------- */
  function dive(i, end) {
    const u = url(i, true); if (!u || calm() || document.querySelector('.dv')) return end && end(); const P = poly(i), m = P ? mid(P) : [50, 40], e = document.createElement('div'); let fin = 0, T1; e.className = 'dv'; e.setAttribute('role', 'button'); e.tabIndex = 0; e.setAttribute('aria-label', t('bxSkip')); e.style.cssText = `--ox:${m[0].toFixed(1)}%;--oy:${m[1].toFixed(1)}%;--mx:${(50 - m[0]).toFixed(1)}%;--my:${(50 - m[1]).toFixed(1)}%`;
    e.innerHTML = `<div class="dvs"><span class="dvb"><img src="${esc(u)}" alt=""></span><span class="dvl"></span>${P ? `<span class="dvf"><img src="${esc(u)}" alt="" style="clip-path:${path(P)}"></span>` : ''}</div>${[...Array(26).keys()].map(k => `<i style="left:${(k * 37 + 11) % 100}%;--d:${(k * 53 % 40) / 10}s;--z:${.5 + k % 5 * .35};--w:${k % 2 ? 1 : -1}"></i>`).join('')}<b class="dvw"></b>`;
    const bye = () => { if (fin) return; fin = 1; clearTimeout(T1); e.classList.add('out'); setTimeout(() => e.remove(), 320); end && end(); }, im = e.querySelector('img'), go = () => { if (fin || e.classList.contains('go')) return; e.classList.add('go'); T1 = setTimeout(bye, 7000); };
    e.addEventListener('click', ev => { ev.stopPropagation(); bye(); }); e.addEventListener('keydown', ev => { if (/^(Enter|Escape| )$/.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); bye(); } }); (document.querySelector('#dlg[open]') || document.body).append(e); e.focus({preventScroll: true}); T1 = setTimeout(bye, 6000); im.complete && im.naturalWidth ? go() : (im.onload = go, im.onerror = bye);
  }
  const lv = i => { const r = X().r[X().c[i][3]]; if (G === 'pocket') return /☆☆|✨✨|Crown|\?/.test(r) ? 2 : /◊◊◊◊|☆|✨|Promo/.test(r) ? 1 : 0; return /^(Common|Uncommon|None|Normal)$/.test(r) || r === 'Rare' && i >= X().nc ? 0 : /^(Rare|Rare Holo|Promo|Double [rR]are|Classic|Trainer Gallery)/.test(r) ? 1 : 2; };
  // the big card in the viewer; a card that was tapped in the opened pack keeps the foil it came with
  let last = null; document.addEventListener('click', e => { const k = e.target.closest('.k[data-k]'); last = k ? [k.dataset.k, k.dataset.f || ''] : null; }, true);
  new MutationObserver(() => { const b = document.querySelector('#dlg .bigk'), k = b && b.querySelector('[data-i]'); if (!b || !k || b.dataset.h) return; b.dataset.h = 1; const i = +k.dataset.i, g = G, L = last; last = null; load().then(() => { if (b.isConnected && g === G) { const c = L && L[0] === X().key[i] ? L[1] : ''; on(b, i, c); VERS.view(b, i, c); } }); if (lv(i) > 1) { cuts().then(() => { if (b.isConnected && g === G) pop(b, i); }); if (X().r[X().c[i][3]] === '☆☆☆' && !calm()) { b.insertAdjacentHTML('afterend', `<p style="text-align:center"><button data-a="dive" data-i="${i}">▶ ${t('bxDv')}</button></p>`); } } }).observe(document.querySelector('#dlg'), {childList: true});
  A.dive = e => { SFX.dive(); dive(+e.dataset.i); };
  return {on, foil, ball, lv, kind, clip, load, cuts, pop, dive, poly, calm, state: () => [x, y, tx, ty, lx, ly]};
})();
