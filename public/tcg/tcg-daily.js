/* Three daily missions with bonus tickets, for each of the two games on its own.
   LS day-<G> = {d: day, c: {what: how many today}, m: the three missions, g: collected ones (3 = all three)}. Bonus tickets go into the album's SV().e. Finished but not collected ones are paid by themselves the next day. */
'use strict';
const DAILY = window.DAILY = (() => {
  const PAY = [10, 15, 25, 25], num = n => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG), now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const v = (x, m) => Math.min(m[2], x.c[m[0] + (m[1] ? ':' + m[1] : '')] || 0), full = (x, i) => x.m ? i === 3 ? x.m.every(m => v(x, m) >= m[2]) : v(x, x.m[i]) >= x.m[i][2] : false, due = x => [0, 1, 2, 3].filter(i => full(x, i) && !x.g.includes(i));
  const give = (g, n) => { const s = LS.g('packs-' + g, {n: {}, c: {}, b: []}); s.e = (s.e || 0) + n; return LS.s('packs-' + g, s); }, sum = L => L.reduce((a, i) => a + PAY[i], 0);
  function rec(g = G) { let x = LS.g('day-' + g, null); const d = now(); if (!x || x.d !== d) { const L = x ? due(x) : []; if (L.length) give(g, sum(L)); x = {d, c: {}, m: null, g: []}; LS.s('day-' + g, x); } return x; }
  // the same three for everybody on the same day: something quick, something for the collection, something for the head
  function get() {
    const x = rec(); if (x.m || !PACKS.ready()) return x; let h = [...x.d + G].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); const rnd = n => { h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = (h ^ h >>> 13) >>> 0; return h % n; }, one = L => L[rnd(L.length)];
    const S = [...new Set(PACKS.all().p.filter(p => !p.r && (G === 'pocket' || !/[oj]/.test(p.q))).map(p => p.s))].map(c => X().sets.find(s => s[0] === c)).sort((a, b) => a[2] < b[2] ? 1 : -1).slice(0, 6), s = PACKS.SV(), have = Object.values(s.c).filter(Boolean).length;
    x.m = [one([['pk', '', 5], ['pk', one(S)[0], 3], ['ty', one([...'GRWLPFDM']), G === 'real' ? 8 : 4]]), one([['wp', '', 3], ...(X().nc - have > 200 ? [['nw', '', 5]] : []), ...(VERS.worth(s) >= 60 ? [['tr', '', 1]] : [])]), one([['wn', '', 1], ['pz', '', 1]])]; LS.s('day-' + G, x); return x;
  }
  const add = (k, n = 1, g = G) => { const x = rec(g); x.c[k] = (x.c[k] || 0) + n; LS.s('day-' + g, x); };
  // cards were opened (f 'n') or picked (f 'w')
  function took(p, L, f, n) { if (f === 'w') add('wp'); else if (f === 'n') { add('pk', n); add('pk:' + p.s, n); } else return; const T = {}; let nw = 0; L.forEach(o => { const q = fOf(o.i); if (o.nw) nw++; if (f === 'n' && q[1] === 0) for (const c of new Set(q[2])) T[c] = (T[c] || 0) + 1; }); if (nw) add('nw', nw); for (const c in T) add('ty:' + c, T[c]); }
  const say = ([a, q, n]) => a === 'pk' ? q ? t('exPk', n, esc(setN(X().sets.find(s => s[0] === q)))) : t('dyPk', n) : a === 'ty' ? t('dyTy', n, en(q)) : a === 'wp' ? t('exWp', n) : a === 'nw' ? t('dyNw', n) : a === 'tr' ? t('dyTr') : a === 'wn' ? t('exWn', n) : t('dyPz');
  const go = ([a, q]) => `#${G}/` + (a === 'wp' ? 'pick' : a === 'wn' ? 'play' : a === 'pz' ? 'puzzle' : a === 'tr' ? 'album' : q && a === 'pk' ? 'packs/' + encodeURIComponent(PACKS.all().p.find(p => p.s === q && !p.r).i) : 'packs');
  const row = (x, i) => { const m = x.m[i], a = i === 3 ? [0, 1, 2].filter(j => full(x, j)).length : v(x, m), n = i === 3 ? 3 : m[2], ok = x.g.includes(i); return `<div class="dyr"><div><b>${i === 3 ? '🏅 ' + t('dyA') : say(m)}</b><div class="pb"><i style="width:${a / n * 100}%"></i></div><span class="mu sm">${num(a)}/${num(n)} · 🎟️ +${PAY[i]}</span></div>${ok ? '<b class="ok" aria-label="✓">✓</b>' : full(x, i) ? `<button class="pri" data-a="dyGet" data-v="${i}">🎟️ +${PAY[i]}</button>` : i === 3 ? '' : `<a class="btn" href="${go(m)}">${t('exGo')} ›</a>`}</div>`; };
  const view = () => { const x = get(); return x.m ? `<div class="c"><h2>📅 ${t('dyT')}</h2><p class="mu sm">${t('dyP')}</p>${[0, 1, 2, 3].map(i => row(x, i)).join('')}</div>` : ''; };
  A.dyGet = e => { const i = +e.dataset.v, x = get(); if (!full(x, i) || x.g.includes(i)) { draw(); return; } x.g.push(i); if (!LS.s('day-' + G, x) || !give(G, PAY[i])) return; SFX.goal(); const y = scrollY; draw(); scrollTo(0, y); toast(`🎟️ +${PAY[i]} · ${t('exTk', num(EXTRA.state().tk))}`); };
  return {view, give, add, took, rec, get, ready: () => due(get()).length, done: () => { const x = rec(); return [0, 1, 2].filter(i => full(x, i)).length; }};
})();
