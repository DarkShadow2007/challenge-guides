/* Puzzles: "win this turn" (puzzles-<game>.json, found and checked by tools/tcg/make_puzzles.js) and your own mistakes from the battle review. They are played on the battle board (tcg-play.js). */
'use strict';
const PUZ = window.PUZ = (() => {
  const Z = (g, k) => g === 'real' ? k + '-r' : k, L0 = {}, own = () => LS.g(Z(G, 'pzo'), []), done = () => LS.g(Z(G, 'pzd'), {});
  /* a moment of a battle for keeping: without log and habits; n = the names of its cards, to notice when the card numbers have changed after an update of the data */
  const ids = S => [...new Set(S.P.flatMap(P1 => [...P1.hand, ...P1.deck, ...P1.disc, ...(P1.prz || []), ...P1.m.filter(Boolean).map(m => m.f)]))];
  const pack = S => { const s = {...S, log: [], P: S.P.map(x => ({...x, wt: null}))}; return {S: s, n: Object.fromEntries(ids(s).map(i => [i, X().f[i][0]]))}; };
  const fits = p => Object.entries(p.n).every(([i, n]) => X().f[i] && X().f[i][0] === n);
  const nameD = id => { const d = X().m.d.find(x => 'top/' + x[0] === id || x[0] === id); return d ? dn(d) : ''; };
  // from the battle review: the biggest mistake that still mattered
  function keep(g, L, me, foe, lost) {
    if (g !== G) return; const O = own(); for (const x of L) if (x.wb - x.wa >= 7 && x.wb >= 12) { const id = 'o' + Date.now() + x.t; O.unshift({id, ...pack(x.S), a: x.a, b: x.b, c: [x.wa, x.wb], me, foe, lost: lost ? 1 : 0, d: new Date().toISOString().slice(0, 10)}); break; } LS.s(Z(g, 'pzo'), O.slice(0, 20));
  }
  async function load() { if (!L0[G]) try { L0[G] = await get('puzzles-' + G + '.json'); } catch (e) { L0[G] = []; } await PLAY.load(G); }
  const all = () => L0[G].filter(fits), next = () => { const D1 = done(), L = all(), c = PLAY.pz()?.id, i = L.findIndex(p => p.id === c), Q = [...L.slice(i + 1), ...L.slice(0, i + 1)]; return L.find(p => D1[p.id] == null) || Q.find(p => D1[p.id] !== 1); };
  P.puzzle = () => {
    const L = all(), D1 = done(), O = own().filter(fits), ok = L.filter(p => D1[p.id] === 1).length, n = next(), st = p => D1[p.id] === 1 ? '✅' : D1[p.id] === 2 ? '💡' : D1[p.id] === 0 ? '❌' : '';
    return `<h1>🧩 ${t('puT')}</h1><p class="mu sm">${t('puP')}</p><div class="c"><h2>🏆 ${t('puWin')}</h2><p class="sm">${t('puWinP')}</p>${L.length ? `<div class="pb"><i style="width:${ok / L.length * 100}%"></i></div><p class="mu sm">${t('puN', ok, L.length)}</p>${n ? `<button class="pri" data-a="puGo" data-v="${n.id}">▶ ${t('puNext')}</button>` : `<p class="w g">🎉 ${t('puAll')}</p>`}<details><summary>${t('puList')}</summary><div class="cg">${L.map((p, i) => `<button data-a="puGo" data-v="${p.id}" style="border-radius:12px;padding:4px;justify-content:center" aria-label="${esc(t('puNo', i + 1))}">${i + 1} ${'★'.repeat(p.lv)}${st(p)}</button>`).join('')}</div></details>` : `<p class="w sm">${t('puOld')}</p>`}</div>
<div class="c"><h2>🔍 ${t('puOwn')}</h2><p class="sm">${t('puOwnP')}</p>${O.length ? O.map(p => { const a = p.S.P[0].m[0], b = p.S.P[1].m[0]; return `<div class="o"><span style="display:flex;gap:8px;align-items:center">${a ? K(X().best[a.f], null, {flat: 1}) : ''}${b ? K(X().best[b.f], null, {flat: 1}) : ''}<span>${esc(p.me.replace('🧩 ', ''))} – ${esc(p.foe)}<br><span class="mu sm">${t('rvTurn', p.S.t)} · ${day(p.d)}${p.lost ? ' · 💀' : ''}</span></span></span><button data-a="puGo" data-v="${p.id}">▶ ${st(p)}</button></div>`; }).join('') : `<p class="mu sm">${t('puOwn0')}</p><a class="btn" href="#${G}/play">⚔️ ${t('plTab')}</a>`}</div>`;
  };
  P.puzzle.get = load;
  const head = p => `<b>🧩 ${t(p.k === 'win' ? 'puWin' : 'puOwnQ')}</b>${p.k === 'win' ? '' : `<p class="mu sm" style="margin:0">${t('puOwnQP')}</p>`}`;
  // result under the board
  function end(p, S) {
    const right = p.r === 1, more = p.k === 'win' ? next() : null; let s = `<h2>${right ? '🎉 ' + t('puYes') : '🤔 ' + t(p.k === 'win' ? 'puNo1' : 'puNo2')}</h2>`;
    if (p.k === 'own') s += `<p class="sm" style="margin:0">${t('puBest')}: <b>${PLAY.past(p.S, p.b)}</b>${p.c && !right ? `<br><span class="mu">${t('rvW', p.c[0], p.c[1])}</span>` : ''}</p><p class="mu sm" style="margin:0">${t('puThen')}: ${PLAY.past(p.S, p.a)}</p>`; else if (right && p.help) s += `<p class="mu sm" style="margin:0">${t('puHelp')}</p>`;
    return s + `<div class="two">${right ? '' : `<button class="pri" data-a="puAgain">🔁 ${t('puAgain')}</button>`}${p.k === 'win' && !right ? `<button data-a="puShow">⭐⭐ ${t('puShow')}</button>` : ''}${more ? `<button class="${right ? 'pri' : ''}" data-a="puGo" data-v="${more.id}">▶ ${t('puNext')}</button>` : ''}<button data-a="plQuit">${t('puBack')}</button></div>`;
  }
  const mark = p => { const D1 = done(), v = p.r === 1 ? p.help ? 2 : 1 : 0; if (D1[p.id] !== 1 && (v || D1[p.id] == null)) D1[p.id] = v; LS.s(Z(G, 'pzd'), D1); if (v === 1) DAILY.add('pz'); };
  const start = id => { const p = all().find(x => x.id === id), o = p ? null : own().find(x => x.id === id), y = p || o; if (!y) return; const E = PLAY.engine(G), S = JSON.parse(JSON.stringify(y.S)); if (E.tune) S.P.forEach(x => { x.wt = E.tune([...x.hand, ...x.deck, ...x.disc, ...(x.prz || []), ...x.m.filter(Boolean).flatMap(m => [m.f, ...(m.u || [])])]); }); PLAY.puzzle({k: p ? 'win' : 'own', id, S, a: y.a, b: y.b, me: p ? nameD(y.me) : y.me, foe: p ? nameD(y.foe) : y.foe}); };
  Object.assign(A, {puGo(e) { start(e.dataset.v); }, puAgain() { start(PLAY.pz().id); }, puShow() { start(PLAY.pz().id); A.plAuto(); }});
  return {head, end, done: mark, keep, pack, fits};
})();
