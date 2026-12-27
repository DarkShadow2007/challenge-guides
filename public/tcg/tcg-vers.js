/* The same card as normal, reverse holo, Poké Ball holo ...: which versions come out of packs, which ones you pulled (SV().v: "KEY|code" -> how many), the switch on the big card,
   the foil on the small cards of the pack overview and the album, and swapping duplicates of the album for a missing card */
'use strict';
const VERS = window.VERS = (() => {
  const num = n => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG);
  const C = ['RV', 'BL', 'PB', 'MB', 'CF', 'UF', 'RF'], M = {}, NB = {friendball: 'Friend Ball', loveball: 'Love Ball', quickball: 'Quick Ball', duskball: 'Dusk Ball', pokeball: 'Poké Ball', 'team-rocket': 'Team Rocket'};
  const packs = s => PACKS.all().p.filter(p => p.s === X().sets[s][0]);
  // all cards of a set that come out of its packs in this version
  const of = (s, c) => { const k = G + s + c, L = packs(s); if (M[k] && M[k].n === L.length) return M[k].S; const S = new Set(); L.forEach(p => (PACKS.pool(p)[c === 'BL' && p.s === 'ASC' ? 'RV' : c] || []).forEach(i => { if (c !== 'BL' || p.s !== 'ASC' || HOLO.ball(i)) S.add(i); })); M[k] = {n: L.length, S}; return S; };
  const list = s => C.filter(c => of(s, c).size), codes = i => list(X().c[i][0]).filter(c => of(X().c[i][0], c).has(i)), lab = (c, i) => c === '' ? t('vsN') : c === 'BL' && i != null && NB[HOLO.ball(i)] ? NB[HOLO.ball(i)] + ' Holo' : PACKS.lab(c);
  const ownV = (s, i, c) => (s.v || {})[X().key[i] + '|' + c] || 0, add = (s, o) => { if (C.includes(o.c)) { s.v = s.v || {}; const k = X().key[o.i] + '|' + o.c; s.v[k] = (s.v[k] || 0) + 1; } };
  /* ---------- the switch under the big card ---------- */
  function chips(b, i, cur) {
    const L = codes(i); if (!L.length || b.parentNode.querySelector('.vsw')) return; const s = PACKS.SV(); if (cur && !L.includes(cur)) cur = '';
    b.insertAdjacentHTML('afterend', `<div class="bar vsw" role="group" aria-label="${esc(t('vsT'))}">${['', ...L].map(c => `<button data-a="vsw" data-i="${i}" data-v="${c}" class="${c === cur ? 'on' : ''}" aria-pressed="${c === cur}">${esc(lab(c, i))}${c && ownV(s, i, c) ? ` <small>×${ownV(s, i, c)}</small>` : ''}</button>`).join('')}</div>`);
  }
  A.vsw = e => { const k = document.querySelector('#dlg .bigk .k'); if (!k || !X().c[+e.dataset.i]) return; HOLO.foil(k, +e.dataset.i, e.dataset.v); e.parentNode.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === e); b.setAttribute('aria-pressed', b === e); }); };
  /* ---------- small cards show their foil while they are on the screen ---------- */
  const IO = new IntersectionObserver(L => L.forEach(x => { const k = x.target; if (x.isIntersecting) { if (!k.querySelector('.hlw')) { const im = k.querySelector('[data-i]'); if (im) { k.classList.add('hos'); HOLO.foil(k, +im.dataset.i, k.dataset.f); } } } else k.querySelectorAll('.hlw').forEach(e => e.remove()); }), {rootMargin: '40px'});
  new MutationObserver(() => { IO.disconnect(); document.querySelectorAll('#m .bxc .k[data-f],#m .bxm:not(.no) .k[data-f]').forEach(k => IO.observe(k)); }).observe(document.querySelector('#m'), {childList: true});
  /* ---------- duplicates for a missing card: rarer cards are worth more and cost more ---------- */
  const VAL = [1, 2, 4, 10, 25, 50], COST = [4, 10, 25, 60, 150, 300], LV = {};
  const lvOf = i => { const n = PACKS.all().p.length; if (!LV[G] || LV[G].n !== n) { const o = {}; PACKS.all().p.forEach(p => { const P = PACKS.pool(p); for (const c in P) if (!C.includes(c)) P[c].forEach(j => o[j] = Math.min(o[j] ?? 9, PACKS.lv(c))); }); LV[G] = {n, o}; } return LV[G].o[i] ?? (EXTRA.kind(i) ? EXTRA.rank(i) : 1); };
  const cost = i => COST[lvOf(i)], vers = (s, k) => C.filter(c => (s.v || {})[k + '|' + c]), sp = (s, k) => { const n = s.c[k] || 0, V = vers(s, k), f = V.reduce((a, c) => a + s.v[k + '|' + c], 0); return Math.max(0, n - Math.max(1, V.length + (n > f ? 1 : 0))); };
  const spare = s => Object.keys(s.c).map(k => [k, idA(k), sp(s, k)]).filter(x => x[1] != null && x[2] > 0).map(([k, i, n]) => [k, n, VAL[lvOf(i)]]), worth = s => spare(s).reduce((a, x) => a + x[1] * x[2], 0);
  // cheapest duplicates first, then the ones that turned out not to be needed go back
  function plan(s, i) { let need = cost(i); const out = []; for (const [k, n, v] of spare(s).sort((a, b) => a[2] - b[2] || b[1] - a[1])) { if (need <= 0) break; const m = Math.min(n, Math.ceil(need / v)); out.push([k, m, v]); need -= m * v; } if (need > 0) return null; for (const x of out) { const m = Math.min(x[1], Math.floor(-need / x[2])); x[1] -= m; need += m * x[2]; } return out.filter(x => x[1]); }
  let done = '';
  function box(i) {
    const s = PACKS.SV(), k = X().key[i]; if (done === k) return `<div class="c" id="trb"><p class="ok"><b>✓ ${t('dwOk')}</b></p></div>`; if (s.c[k] || !Object.keys(s.c).length || !EXTRA.kind(i) && !packs(X().c[i][0]).some(p => Object.values(PACKS.pool(p)).some(L => L.includes(i)))) return '';
    const P = plan(s, i), w = worth(s); return `<div class="c" id="trb"><h2>🔁 ${t('dwT')}</h2><p class="sm">${t('dwP', num(cost(i)), num(w))}</p>${P ? `<details><summary>${t('dwG', P.reduce((a, x) => a + x[1], 0))}</summary><p class="sm">${P.map(([k, n]) => `${n}× ${esc(nm(fOf(idA(k))[0]))} <span class="mu">${esc(k)}</span>`).join('<br>')}</p></details><button class="pri" data-a="trGo" data-k="${esc(k)}">🔁 ${t('dwB')}</button>` : `<p class="mu sm">${t('dwNo', num(cost(i) - w))}</p>`}</div>`;
  }
  A.trGo = e => {
    const k = e.dataset.k, i = idA(k), s = PACKS.SV(), P = i != null && !s.c[k] && plan(s, i); if (!P) return;
    for (const [q, n] of P) for (let z = 0; z < n; z++) { const V = vers(s, q), f = V.reduce((a, c) => a + s.v[q + '|' + c], 0); if (s.c[q] > f && (s.c[q] - f > 1 || !V.some(c => s.v[q + '|' + c] > 1))) s.c[q]--; else { const c = V.sort((a, b) => s.v[q + '|' + b] - s.v[q + '|' + a])[0]; s.v[q + '|' + c]--; s.c[q]--; } }
    s.c[k] = 1; if (!LS.s('packs-' + G, s)) return; own(); DAILY.add('tr'); SFX.card(3, 1); done = k; const el = $('#trb'); if (el) el.outerHTML = box(i); done = ''; const y = scrollY; draw(); scrollTo(0, y);
  };
  const line = s => { const w = worth(s); return w ? `<p class="sm">🔁 ${t('dwL', num(w))}</p>` : ''; };
  // called for every big card in the viewer
  const view = (b, i, cur) => { const g = G; (i < X().nc ? PACKS.base() : PACKS.need()).then(() => { if (!b.isConnected || g !== G) return; chips(b, i, cur); const h = box(i), q = document.querySelector('#dlg #pkb'); if (h && !document.querySelector('#trb')) (q || b.parentNode.lastElementChild).insertAdjacentHTML(q && EXTRA.kind(i) ? 'afterend' : 'beforebegin', h); }).catch(() => {}); };
  return {codes, list, of, lab, own: ownV, add, view, line, worth, plan, cost, lvOf, spare};
})();
