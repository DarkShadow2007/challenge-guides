/* What the guide knows about you: best deck from the cards you own, a warning when your deck is falling, your battle record and the mistakes you repeat. Everything stays on this device. */
'use strict';
const MINE = window.MINE = (() => {
  const Z = (g, k) => g === 'real' ? k + '-r' : k, pc = x => Math.round(x * 100), link = d => `<a href="#${G}/deck/${encodeURIComponent(d[0])}">${esc(dn(d))}</a>`;
  /* ---------- is a deck like yours falling? ---------- */
  function near(c) { // the top deck most like this list: [place, share of the same cards]
    const mine = norm(Object.entries(c)); let b = null; X().m.d.forEach((y, i) => { let s = 0; for (const [f, [, n]] of norm(y[8])) s += Math.min(n, mine.get(f)?.[1] || 0); s /= RULE[G].size; if (!b || s > b[1]) b = [i, s]; }); return b && b[1] >= .5 ? b : null;
  }
  const duel = (a, b) => { const m = (X().mu[a] || []).find(x => x[0] === b); return m && m[1] + m[2] >= 20 ? (m[1] + 10) / (m[1] + m[2] + 20) : null; };
  const falls = c => { const n = near(c); if (!n) return null; const r = trend(X().m.d[n[0]]); return r && r[2] && r[1] < 0 ? [n[0], r[1]] : null; };
  function fall(x) {
    if (size(x.c) < RULE[G].size) return ''; const z = falls(x.c); if (!z) return ''; const m = X().m, D1 = m.d, [i, d] = z, all = D1.map((y, j) => ({y, j, p: duel(i, j)}));
    const bad = all.filter(o => o.p != null && o.p < .47).sort((a, b) => (.5 - b.p) * b.y[3] - (.5 - a.p) * a.y[3]).slice(0, 3);
    // who does better against exactly these decks, and well overall
    const alt = bad.length ? D1.map((y, j) => { const q = bad.map(o => o.j === j ? null : duel(j, o.j)).filter(v => v != null); return {y, j, n: q.length, v: q.reduce((a, b) => a + b, 0) / (q.length || 1), t: trend(y)}; }).filter(o => o.j !== i && o.n >= Math.min(2, bad.length) && o.v > .52 && adj(o.y) >= .5 && !(o.t && o.t[2] && o.t[1] < 0)).sort((a, b) => b.v + adj(b.y) - a.v - adj(a.y)).slice(0, 2) : [];
    return `<div class="c"><h2>📉 ${t('faT')}</h2><p class="sm">${t('faP', link(D1[i]), num1(Math.abs(d)))}</p>${bad.length ? `<p style="margin:0"><b>${t('faBad')}</b></p>${bad.map(o => `<div class="o"><span>⚠️ ${link(o.y)} ${trTag(o.y)}</span><b>${pc(o.p)}%</b></div>`).join('')}` : ''}${alt.length ? `<p style="margin:8px 0 0"><b>${t('faAlt')}</b></p>${alt.map(o => `<div class="o"><span>👍 ${link(o.y)} ${trTag(o.y)}</span><b>${pc(o.v)}%</b></div>`).join('')}` : ''}<p class="mu sm">${t('faN')}</p></div>`;
  }
  const tag = x => { const z = size(x.c) === RULE[G].size && falls(x.c); return z ? `<span class="tag no">📉 −${num1(Math.abs(z[1]))}</span>` : ''; };
  /* ---------- the best deck from the cards you own ---------- */
  let O = null, or = 0; const own0 = f => have(f);
  // a tournament list with what you own; the gaps are filled with your other cards, first those that players of this deck use
  // buy: cards you would buy, counted as if you had them
  function fill(y, E, buy, src) {  // src: other cards than your own (tcg-pull.js: the opened ones)
    const have = f => (src ? basicE(X().f[f]) ? 99 : src[f] || 0 : own0(f)) + (buy && buy.get(f) || 0);
    const Fc = X().f, S0 = RULE[G], want = new Map([...norm(y[8])].map(([f, [, n]]) => [f, n])), me = new Map(), out = []; let mis = 0; const nN = {}, cnt = () => [...me.values()].reduce((a, b) => a + b, 0), put = (f, n) => { me.set(f, (me.get(f) || 0) + n); nN[Fc[f][0]] = (nN[Fc[f][0]] || 0) + n; };
    for (const [f, n] of want) { const h = Math.min(n, have(f)); if (h) put(f, h); if (h < n) { mis += n - h; out.push([f, n - h]); } }
    const ace = () => [...me.keys()].some(f => Fc[f][9] === 'ACE SPEC'), hasN = n => (nN[n] || 0) > 0, fit = f => { const c = Fc[f]; return c[1] || !c[5] || hasN(c[5]) || c[4] === 2 && hasN('Rare Candy') && !!E.card(f).st; };
    const free = f => Math.min(have(f) - (me.get(f) || 0), basicE(Fc[f]) ? 99 : S0.max - (nN[Fc[f][0]] || 0), Fc[f][9] === 'ACE SPEC' ? ace() ? 0 : 1 : 99), legal = f => G !== 'real' || Fc[f][10] || basicE(Fc[f]), add = [];
    const take = (f, n) => { n = Math.min(n, free(f), S0.size - cnt()); if (n > 0 && legal(f)) { put(f, n); add.push([f, n]); } };
    // the same Pokémon or card in another version first
    for (const [f, n] of out) { let k = n; for (const g of X().byName[Fc[f][0].toLowerCase()] || []) if (g !== f && k > 0 && have(g) && !basicE(Fc[g]) && Fc[g][5] === Fc[f][5]) { const b = me.get(g) || 0; take(g, k); k -= (me.get(g) || 0) - b; } }
    for (let again = 1; again;) { again = 0; for (const f of [...me.keys()]) if (!fit(f)) { nN[Fc[f][0]] -= me.get(f); me.delete(f); const i = add.findIndex(a => a[0] === f); if (i >= 0) add.splice(i, 1); again = 1; } }
    const use = y[9].map(([k, p, a]) => [X().c[idx(k)][2], p, a]); for (const [f, p, a] of use) if (cnt() < S0.size && p >= 5 && !basicE(Fc[f]) && fit(f)) take(f, Math.max(0, Math.round(a) - (me.get(f) || 0)));
    const P1 = Object.keys(src || OWN).map(Number).filter(f => Fc[f][1] === 1 && X().pop[f] > 0 && legal(f)).sort((a, b) => X().pop[b] - X().pop[a]); for (const f of P1) if (cnt() < S0.size) take(f, G === 'real' ? 2 : 1); for (const [f] of use) if (cnt() < S0.size && !basicE(Fc[f]) && fit(f)) take(f, 1); for (const [f] of want) if (cnt() < S0.size && basicE(Fc[f])) take(f, 3);
    if (G === 'real' && cnt() < S0.size) { const ty = y[8].map(([k]) => fOf(idx(k))).filter(f => f[1] === 0).sort((a, b) => b[3] - a[3])[0]?.[2]; const e = Fc.findIndex(c => basicE(c) && E.card(Fc.indexOf(c)).be === ty); if (e >= 0) take(e, 6); }
    const minus = [...want].map(([f, n]) => [f, n - (me.get(f) || 0)]).filter(([, n]) => n > 0), plus = [...me].map(([f, n]) => [f, n - (want.get(f) || 0)]).filter(([, n]) => n > 0); return {y, me, mis, ok: cnt() === S0.size && [...me.keys()].some(f => !Fc[f][1] && !Fc[f][4]) && !minus.some(([f]) => !Fc[f][1] && Fc[f][3] >= 200 && !me.has(f) && n1(want, f)), minus, plus};
    function n1(w, f) { return w.get(f) >= S0.max - 1; } // the Pokémon the deck is built around is missing
  }
  async function best() {
    const g = G, r = ++or, on = () => r === or; O = {g, i: 0, n: 1}; box(); try { await PLAY.load(g); } catch (e) { if (on()) { O = {g, err: 1}; box(); } return; } if (!on()) return; const E = PLAY.engine(g), L = X().m.d.map(y => fill(y, E)).filter(o => o.ok && o.minus.reduce((a, [, n]) => a + n, 0) <= RULE[g].size * .4), miss = o => o.minus.reduce((a, [, n]) => a + n, 0) / RULE[g].size;
    L.sort((a, b) => adj(b.y) - miss(b) * .5 - adj(a.y) + miss(a) * .5); const C = L.slice(0, 12); if (!C.length) { O = {g, L: []}; box(); return; } const real = g === 'real', J = real ? [3, 8] : [2, 6]; O.n = C.length * J[0] + Math.min(5, C.length) * J[1];
    for (const o of C) { o.c = await COACH.setup(g, E, [...o.me].flatMap(([f, n]) => Array(n).fill(f))); o.T = o.c.foes.map(() => [0, 0]); } if (!on()) return;
    const run = (S, k) => Promise.all(S.flatMap(o => Array.from({length: k}, () => PLAY.ask({g, vs: o.c.foes.map(y => y.k), me: o.c.me, n: 100, ms: 900}).then(R => { if (!on()) return; if (R) R.forEach((q, j) => { o.T[j][0] += q[0]; o.T[j][1] += q[1]; }); O.i++; box(); })))), rate = () => C.forEach(o => { o.p = COACH.rate(o.c, o.T).p; });
    await run(C, J[0]); if (!on()) return; rate(); C.sort((a, b) => b.p - a.p); await run(C.slice(0, 5), J[1]); if (!on()) return; rate(); C.sort((a, b) => b.p - a.p); O.L = C.map(o => ({y: o.y, p: o.p, me: o.me, minus: o.minus, plus: o.plus, n: o.T.reduce((a, q) => a + q[1], 0)})); O.e = Math.round(o1(C[0]).e); box();
    function o1(o) { return COACH.rate(o.c, o.T); }
  }
  const cards = (L, s) => L.map(([f, n]) => `<div>${K(X().best[f], n)}<div class="nm">${s}${n}</div></div>`).join('');
  function inner() {
    let s = `<h2>🏅 ${t('boT')}</h2><p class="mu sm">${t('boP')}</p>`; if (!hasCol()) return s + `<p class="w sm">${t('boNo')}</p>`; const o = O && O.g === G ? O : null;
    if (o && o.err) s += `<p class="w sm">${t('noNet')}</p>`; if (o && !o.L && !o.err) return s + `<p class="sm">${t('boRun')}</p><div class="pb"><i style="width:${Math.min(100, o.i / o.n * 100)}%"></i></div><button data-a="boStop">${t('lbStop')}</button>`;
    if (o && o.L) s += o.L.length ? o.L.map((x, i) => { const n = x.minus.reduce((a, [, q]) => a + q, 0); return `<details class="bo" ${i ? '' : 'open'}><summary><b>${i + 1}. ${esc(dn(x.y))}</b> <span class="tag ${n ? '' : 'ok'}">${n ? t('boSw', n) : '✓ ' + t('canB')}</span><b style="margin-left:auto;padding-left:8px;flex:none">${pc(x.p)}%</b></summary>${n ? `<p class="sm" style="margin:6px 0">${t('boOut')}</p><div class="cg">${cards(x.minus, '−')}</div><p class="sm" style="margin:6px 0">${t('boIn')}</p><div class="cg">${cards(x.plus, '+')}</div>` : ''}<div class="bar"><button class="pri" data-a="boUse" data-v="${i}">🧩 ${t('useD')}</button><a class="btn" href="#${G}/deck/${encodeURIComponent(x.y[0])}">${t('showD')}</a></div></details>`; }).join('') + `<p class="mu sm">${t('boN', o.e)}</p>` : `<p class="w sm">${t('boZero')}</p>`;
    return s + `<button class="${o && o.L ? '' : 'pri'}" data-a="boGo">🏅 ${t(o && o.L ? 'boAgain' : 'boGo')}</button>`;
  }
  /* ---------- shopping list: which few cards help most ---------- */
  let Y = null, yr = 0; const miss = o => o.minus.reduce((a, [, n]) => a + n, 0), LIM = {real: [4, 8, 14], pocket: [2, 4, 7]};
  async function shop() {
    const g = G, r = ++yr, on = () => r === yr, end = LIM[g][2]; or++; if (O && !O.L) { O = null; box(); } Y = {g, i: 0, n: 1}; ybox(); try { await PLAY.load(g); } catch (e) { if (on()) { Y = {g, err: 1}; ybox(); } return; } if (!on()) return; const E = PLAY.engine(g), real = g === 'real', D1 = X().m.d;
    const A0 = D1.map(y => fill(y, E)), all = f => [...f.me].flatMap(([k, n]) => Array(n).fill(k)), ver = async (o, y) => { const c = await COACH.setup(g, E, all(o)); return {o, y, c, T: c.foes.map(() => [0, 0])}; }, rate = v => { v.p = COACH.rate(v.c, v.T).p; return v; };
    const run = async (S, k) => { await Promise.all(S.flatMap(v => Array.from({length: k}, () => PLAY.ask({g, vs: v.c.foes.map(q => q.k), me: v.c.me, n: 100, ms: 900}).then(R => { if (!on()) return; if (R) R.forEach((q, j) => { v.T[j][0] += q[0]; v.T[j][1] += q[1]; }); Y.i++; ybox(); })))); S.forEach(rate); return on(); };
    // the decks that are nearly complete or that you can already play in part; what is missing = what to buy
    const N1 = D1.map((y, i) => ({y, o: A0[i], m: lack(y[8]).mis.map(([, n, f]) => [f, n]).filter(([f]) => !basicE(X().f[f]))})).map(x => ({...x, k: x.m.reduce((a, [, n]) => a + n, 0)})), near1 = N1.filter(x => x.k && x.k <= end).sort((a, b) => adj(b.y) - b.k * .004 - adj(a.y) + a.k * .004).slice(0, 7), base = A0.filter(o => o.ok && miss(o) <= RULE[g].size * .4).sort((a, b) => adj(b.y) - miss(b) / RULE[g].size * .5 - adj(a.y) + miss(a) / RULE[g].size * .5).slice(0, 6);
    if (!near1.length) { Y = {g, L: [], none: N1.filter(x => x.k).sort((a, b) => a.k - b.k)[0]?.k || 0}; ybox(); return; } const J = real ? 7 : 5; Y.n = (base.length + near1.length) * J + 3 * 8 * J;
    const B0 = await Promise.all(base.map(o => ver(o, o.y))), F1 = await Promise.all(near1.map(async x => ({...await ver(fill(x.y, E, new Map(x.m)), x.y), buy: x.m, k: x.k}))); if (!on() || !await run([...B0, ...F1], J)) return; const b0 = B0.sort((a, b) => b.p - a.p)[0] || null;
    // for the three best: which of the cards matter most alone, then the first few of them together
    const top = F1.slice().sort((a, b) => b.p - a.p).slice(0, 3), Q = []; for (const f of top) { if (f.k <= LIM[g][0]) continue; const S = await Promise.all(f.buy.slice().sort((a, b) => use(f.y, b[0]) - use(f.y, a[0])).slice(0, 6).map(async b => ({...await ver(fill(f.y, E, new Map([b])), f.y), b}))); f.S = S.filter(v => v.o.ok); Q.push(...f.S); }
    Y.n = Y.i + Q.length * J + 2 * 4 * J; if (!await run(Q, J)) return; const W1 = [];
    for (const f of top) if (f.S && f.S.length) { const L = f.S.sort((a, b) => b.p - a.p).map(v => v.b); for (const q of LIM[g].slice(0, 2)) { if (q >= f.k) continue; const m = new Map(); let c = 0; for (const [a, n] of L) if (c + n <= q) { m.set(a, n); c += n; } if (c) { const o = fill(f.y, E, m); if (o.ok) W1.push({...await ver(o, f.y), buy: [...m], k: c}); } } }
    Y.n = Y.i + W1.length * J + 4 * J; if (!on() || !await run(W1, J)) return;
    // more cards only count when they also win more
    let C = [...F1, ...W1].sort((a, b) => a.k - b.k || b.p - a.p), hi = b0 ? b0.p + .01 : 0; const pick = L => { const R1 = []; let h = hi; for (const v of L) if (v.p > h) { if (R1.length && R1[R1.length - 1].k === v.k) R1.pop(); R1.push(v); h = v.p + .01; } return R1; }; C = pick(C); if (!await run([...C.slice(-4), ...(b0 ? [b0] : [])], J)) return; hi = b0 ? b0.p + .01 : 0; C = pick(C);
    Y = {g, b: b0 ? {y: b0.y, p: b0.p, n: miss(b0.o)} : null, L: C.map(v => ({y: v.y, p: v.p, k: v.k, me: v.o.me, buy: v.buy.slice().sort((a, b) => use(v.y, b[0]) - use(v.y, a[0]))})), e: Math.round(COACH.rate(F1[0].c, F1[0].T).e)}; ybox();
    function use(y, f) { return X().f[f][1] === 0 ? 1000 + X().f[f][3] : (y[9].find(([k]) => X().c[idx(k)][2] === f) || [0, 0])[1]; }
  }
  function yin() {
    let s = `<h2>🛍️ ${t('shT')}</h2><p class="mu sm">${t('shP')}</p>`; if (!hasCol()) return s + `<p class="w sm">${t('boNo')}</p>`; const o = Y && Y.g === G ? Y : null; if (o && o.err) s += `<p class="w sm">${t('noNet')}</p>`;
    if (o && !o.L && !o.err) return s + `<p class="sm">${t('shRun')}</p><div class="pb"><i style="width:${Math.min(100, o.i / o.n * 100)}%"></i></div><button data-a="shStop">${t('lbStop')}</button>`;
    if (o && o.L) { if (o.b) s += `<p class="sm">${t('shNow', esc(dn(o.b.y)), pc(o.b.p))}</p>`; s += o.L.length ? o.L.map((x, i) => `<details class="bo" ${i ? '' : 'open'}><summary><b>+${x.k} 🎴 ${esc(dn(x.y))}</b><b style="margin-left:auto;padding-left:8px;flex:none">${pc(x.p)}%${o.b ? ` <span class="tag ok">+${pc(x.p - o.b.p) || '<1'}</span>` : ''}</b></summary><div class="cg">${cards(x.buy, '+')}</div><div class="bar"><button data-a="shCopy" data-v="${i}">📋 ${t('copy')}</button><button class="pri" data-a="shUse" data-v="${i}">🧩 ${t('useD')}</button></div></details>`).join('') + `<p class="mu sm">${t('shN', o.e)}</p>` : `<p class="w g sm">${o.none !== undefined && !o.b ? t('shFar', o.none) : t('shZero')}</p>`; }
    return s + `<button class="${o && o.L ? '' : 'pri'}" data-a="shGo">🛍️ ${t(o && o.L ? 'boAgain' : 'shGo')}</button>`;
  }
  const ybox = () => { const e = $('#sh'); if (e) e.innerHTML = yin(); };
  const box = () => { const e = $('#bo'); if (e) e.innerHTML = inner(); };
  /* ---------- your battles ---------- */
  // one line per battle: [deck, its name, other deck, result 0 won 1 lost 2 draw, strong computer?, day, with ⭐⭐?]
  const day0 = () => new Date().toISOString().slice(0, 10), log = (g, x) => { const L = LS.g(Z(g, 'bl'), []); L.push([...x.slice(0, 5), day0(), x[5]]); LS.s(Z(g, 'bl'), L.slice(-300)); };
  // what kind of mistake: your move a, the better one b
  const kind = (a, b) => a.t === 'end' ? 'End' : a.t === 'atk' && b.t === 'atk' ? 'Atk' : a.t === 'atk' ? 'Early' : b.t === 'atk' ? 'Late' : a.t === 'ene' || b.t === 'ene' ? 'Ene' : ['ret', 'go'].includes(a.t) || ['ret', 'go'].includes(b.t) ? 'Ret' : ['bench', 'evo', 'candy', 'hab', 'set'].includes(a.t) || ['bench', 'evo', 'candy', 'hab', 'set'].includes(b.t) ? 'Ben' : ['tr', 'stad', 'tool'].includes(a.t) || ['tr', 'stad', 'tool'].includes(b.t) ? 'Tr' : 'Pick';
  function mist(g, L) { const M = LS.g(Z(g, 'mis'), {n: 0, l: []}); M.n++; M.l.push(...L.map(x => [M.n, kind(x.a, x.b), Math.max(1, x.wb - x.wa)])); M.l = M.l.slice(-240); LS.s(Z(g, 'mis'), M); }
  const nameOf = (id, n) => { if (id.startsWith('top/')) { const d = X().m.d.find(x => x[0] === id.slice(4)); if (d) return dn(d); } const m = DK.find(x => 'my/' + x.id === id); return m ? '🧩 ' + m.n : n || '🧩 ?'; };
  const row = (n, w, l, x = '') => { const p = w + l ? pct(w, l) : 0; return `<div class="o"><span>${esc(n)}${x}</span><b>${p}% <span class="mu sm">${w}–${l}</span></b></div>`; };
  P.stats = () => {
    const L = LS.g(Z(G, 'bl'), []), REC = LS.g(Z(G, 'rec'), {}), M = LS.g(Z(G, 'mis'), {n: 0, l: []}), B3 = LS.g(Z(G, 'mt'), [0, 0]), all = Object.entries(REC), W = all.reduce((a, [, x]) => a + x[0], 0), Q = all.reduce((a, [, x]) => a + x[1], 0), nN = {}; L.forEach(x => { nN[x[0]] = x[1]; });
    if (!W && !Q) return `<h1>📈 ${t('stT')}</h1><p>${t('stNo')}</p><a class="btn pri" href="#${G}/play">⚔️ ${t('plTab')}</a>`;
    const V = {}; L.forEach(x => { const o = V[x[2]] = V[x[2]] || [0, 0]; if (x[3] < 2) o[x[3]]++; }); const vs = Object.entries(V).filter(([, o]) => o[0] + o[1]).sort(([, a], [, b]) => (a[0] + 2) / (a[0] + a[1] + 4) - (b[0] + 2) / (b[0] + b[1] + 4)), S1 = [0, 0]; L.forEach(x => { if (x[4] && x[3] < 2) S1[x[3]]++; }); const last = L.filter(x => x[3] < 2).slice(-20).map(x => x[3] ? '🔴' : '🟢').join(''), au = L.filter(x => x[6]).length;
    // mistakes of the last 20 checked battles, weighed by what they cost
    const C = {}, rec = M.l.filter(x => x[0] > M.n - 20); rec.forEach(([b, k, c]) => { const o = C[k] = C[k] || {b: new Set(), c: 0}; o.b.add(b); o.c += c; }); const top = Object.entries(C).sort(([, a], [, b]) => b.b.size - a.b.size || b.c - a.c).slice(0, 4), nb = Math.min(20, M.n);
    return `<h1>📈 ${t('stT')}</h1><p class="mu sm">${t('stP')}</p><div class="c"><p style="margin:0"><span class="big">${pct(W, Q)}%</span> ${t('plRecA', W, Q)}</p>${S1[0] + S1[1] ? `<p class="mu sm">🧠 ${t('plHard')}: ${pct(S1[0], S1[1])}% (${S1[0]}–${S1[1]})</p>` : ''}${last ? `<p style="margin:0;letter-spacing:1px" aria-label="${esc(t('stLast'))}">${last}</p>` : ''}${B3[0] + B3[1] ? `<p class="sm">🏅 ${t('stBo', B3[0], B3[1])}</p>` : ''}${au ? `<p class="mu sm">${t('stAu', au)}</p>` : ''}</div>
<div class="c"><h2>🧩 ${t('stDk')}</h2>${all.filter(([, x]) => x[0] + x[1]).sort(([, a], [, b]) => b[0] + b[1] - a[0] - a[1]).map(([k, x]) => row(nameOf(k, nN[k]), x[0], x[1])).join('')}</div>
${vs.length ? `<div class="c"><h2>⚔️ ${t('stVs')}</h2>${vs.slice(0, 8).map(([k, o]) => row(nameOf(k), o[0], o[1])).join('')}${vs.length > 8 ? `<details><summary>${t('allMu')}</summary>${vs.slice(8).map(([k, o]) => row(nameOf(k), o[0], o[1])).join('')}</details>` : ''}</div>` : ''}
<div class="c"><h2>🔍 ${t('stMi')}</h2>${top.length ? `<p class="mu sm">${t('stMiP', nb)}</p>${top.map(([k, o], i) => `<div class="w ${i ? '' : 'r'}"><b>${t('mi' + k)}</b> <span class="mu sm">· ${t('stIn', o.b.size, nb)}</span><br><span class="sm">${t('mi' + k + 'P')}</span></div>`).join('')}` : `<p class="sm">${t(M.n ? 'stMi0' : 'stMiN')}</p>`}</div><button data-a="stDel">🗑 ${t('stDel')}</button>`;
  };
  const useIt = x => newDeck(dn(x.y).slice(0, 60), Object.fromEntries([...x.me].map(([f, n]) => { const k = x.y[8].find(([q]) => X().c[idx(q)][2] === f); return [k ? k[0] : X().key[X().best[f]], n]; })));
  Object.assign(A, {
    shGo() { shop(); }, shStop() { yr++; PLAY.drop(); Y = null; ybox(); }, shCopy(e) { copy(text(Y.L[+e.dataset.v].buy.map(([f, n]) => [X().key[X().best[f]], n]))); }, shUse(e) { useIt(Y.L[+e.dataset.v]); },
    boGo() { yr++; if (Y && !Y.L) { Y = null; ybox(); } best(); }, boStop() { or++; PLAY.drop(); O = null; box(); }, boUse(e) { useIt(O.L[+e.dataset.v]); },
    stDel() { if (confirm(t('stDelQ'))) { for (const [k, v] of [['bl', []], ['rec', {}], ['mt', [0, 0]], ['mis', {n: 0, l: []}]]) LS.s(Z(G, k), v); draw(); } }
  });
  addEventListener('hashchange', () => { if (O && !O.L && !/\/col/.test(location.hash)) { or++; O = null; PLAY.drop(); } if (Y && !Y.L && !/\/col/.test(location.hash)) { yr++; Y = null; PLAY.drop(); } });
  return {fall, tag, log, mist, kind, fill, best: () => `<div class="c" id="bo">${inner()}</div>`, shop: () => `<div class="c" id="sh">${yin()}</div>`, shopS: () => Y, state: () => O};
})();
