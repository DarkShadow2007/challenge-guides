// The strongest mono-type team per type, found by test battles, and how strong each type is.
// node tools/champions/mono_rate.js [swaps tried per round = 30] [types, e.g. 5,9]: needs mono.json (mono.js) and a server for public/ on port 8765.
// Starts from the tournament teams of the type, then swaps Pokémon, sets and moves (only sets and moves people really use) and keeps what wins more
// against tournament teams of the 17 other types, in battles it hasn't seen yet (about 20 minutes). Writes into mono.json: best = per type [[win % in the last test, place of the tournament team or -1,
// [[k, item, ability, nature, moves, points]…]]…], sim = per type [win % against the best teams of all other types, [win % per type]]
const fs = require('fs'), path = require('path'), {open} = require('./people/page.js');
const F = path.join(__dirname, '../../public/champions/mono.json'), N = +process.argv[2] || 30, ONLY = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const boot = async () => {
  const j = await (await fetch('mono.json')).json(), W = j.words, ev = DBG; ev("FMT='d'"); SIMX._test.poolOff();
  const BY = ev('BYK'), SETS = ev('SETS'), MONS = ev('MONS'), base = ev('baseOf'), form = ev('battleForm'), norm = ev('norm'), fillSp = ev('fillSp'), fromSet = ev('fromSet'), vs = ev('vsOne'), clone = x => JSON.parse(JSON.stringify(x));
  const sp = x => { x.sp = fillSp(x).slice(); return x; }, mk = (k, i, a, n, m) => sp({k, it:W[i], ab:W[a], nat:W[n], mv:m.map(q => W[q]), r:''});
  const T = j.words && Array.from({length:18}, () => []); j.teams.forEach((t, i) => T[t[0]].push({i, mons:t[7].map(x => mk(...x))}));
  const fit = (m, y) => m.t.includes(y) && base(m).t.includes(y);
  const setsOf = k => { const o = (j.sets[k] || []).map(s => mk(k, ...s)), it = new Set(o.map(x => x.it)); ((SETS[k] || {}).d || []).slice(0, 3).forEach(s => { const x = fromSet(k, s); if (!it.has(x.it)) { it.add(x.it); o.push(x); } }); return o; };
  const POOL = Array.from({length:18}, (x, y) => MONS.filter(m => !form(m) && fit(m, y)).map(m => ({m, u:(j.use[y].find(q => q[0] === m.k) || [0, 0])[1], S:setsOf(m.k)})).filter(x => x.S.length));
  const ok = L => { const d = L.map(x => BY.get(x.k).d), it = L.map(x => x.it).filter(Boolean); return new Set(d).size === 6 && new Set(it).size === it.length && L.filter(x => BY.get(x.k).tag).length <= 2 && L.every(x => new Set(x.mv.map(norm)).size === x.mv.length); };
  const foe = (z, g) => T[z][g % T[z].length];
  /* n rounds: each round one battle against a tournament team of every other type */
  const test = async (L, y, g, n) => { let w = 0, c = 0; for (let r = g; r < g + n; r++) for (let z = 0; z < 18; z++) if (z !== y) { const q = await vs(L, foe(z, r), 1, r * 7 + z); w += q.w; c += q.n; } return w / c; };
  const pick = P => { let s = P.reduce((a, x) => a + x.u + 6, 0) * Math.random(); return P.find(x => (s -= x.u + 6) <= 0) || P[0]; };
  const mut = (L0, y) => { for (let t = 0; t < 60; t++) { const L = clone(L0), i = Math.random() * 6 | 0, r = Math.random();
    if (r < .6) { const p = pick(POOL[y]); L[i] = clone(p.S[Math.random() * p.S.length | 0]); } else if (r < .8) { const p = POOL[y].find(x => x.m.k === L[i].k); if (!p) continue; L[i] = clone(p.S[Math.random() * p.S.length | 0]); }
    else { const M = (j.mvs[L[i].k] || []).map(q => W[q]).filter(q => !L[i].mv.includes(q)); if (!M.length) continue; L[i].mv[Math.random() * 4 | 0] = M[Math.random() * Math.min(5, M.length) | 0]; }
    if (ok(L) && JSON.stringify(L) !== JSON.stringify(L0)) return L; } return null; };
  const key = L => L.map(x => x.k).sort().join();
  let G = 1000; const fresh = n => (G += n) - n; /* battle numbers never used before: a lucky swap can't win twice */
  /* one round: many swaps with few battles, the best ones with more, then the best two and the team as it was in the same new battles */
  const race = async (L0, y, n) => {
    const C = [], seen = new Set([JSON.stringify(L0)]); for (let t = 0; t < n * 5 && C.length < n; t++) { const L = mut(L0, y), id = JSON.stringify(L); if (L && !seen.has(id)) { seen.add(id); C.push({L}); } }
    let A = C; for (const [r, k] of [[4, 6], [12, 2]]) { const g = fresh(r); for (const c of A) c.v = (c.v || 0) / 4 + await test(c.L, y, g, r); A.sort((p, q) => q.v - p.v); A = A.slice(0, k); }
    const g = fresh(40), b = await test(L0, y, g, 40); let top = null; for (const c of A) { const v = await test(c.L, y, g, 40); if (v > b + .012 && (!top || v > top.v)) top = {L:c.L, v}; } return top;
  };
  window.MR = {T, test, find:async (y, n) => {
    let C = T[y].filter(t => ok(t.mons) || T[y].length < 3).map(t => ({L:t.mons, i:t.i})); if (!C.length) C = T[y].slice(0, 1).map(t => ({L:t.mons, i:t.i}));
    for (const [r, k] of [[6, 4], [20, 2]]) { const g = fresh(r); for (const c of C) c.v = await test(c.L, y, g, r); C.sort((a, b) => b.v - a.v); C = C.slice(0, k); }
    const out = []; for (const [j, s] of C.entries()) { let L = s.L, ch = 0; for (let r = 0; r < (j ? 2 : 5); r++) { const t = await race(L, y, n); if (t) { L = t.L; ch = 1; } } if (ch) out.push({L, i:-1}); out.push(s); }
    const fin = [], g = fresh(40); for (const o of out) fin.push({...o, f:await test(o.L, y, g, 40)}); fin.sort((a, b) => b.f - a.f);
    const seen = new Set(); return fin.filter(o => { const k = key(o.L); if (seen.has(k)) return 0; seen.add(k); return 1; }).slice(0, 3).map(o => [Math.round(o.f * 100), o.i, o.L.map(x => [x.k, x.it, x.ab, x.nat, x.mv, x.sp])]);
  }, duel:async (A, B, n) => { const t = L => L.map(x => ({k:x[0], it:x[1], ab:x[2], nat:x[3], mv:x[4], sp:x[5], r:''})), q = await vs(t(A), {mons:t(B)}, n, 0), p = await vs(t(B), {mons:t(A)}, n, 0); return (q.w + p.n - p.w) / (q.n + p.n); }};
};
(async () => {
  const P = await Promise.all([0, 1, 2, 3].map(() => open())); for (const {p} of P) await p.evaluate(`(${boot})()`);
  const j = JSON.parse(fs.readFileSync(F)), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/champions/data.json'))), NM = new Map(D.mons.map(m => [m[0], m[1]])), best = j.best || Array(18).fill(null), t0 = Date.now();
  const all = async (L, fn) => { let i = 0; await Promise.all(P.map(async ({p}) => { while (i < L.length) { const x = L[i++]; await fn(p, x); } })); };
  await all((ONLY || [...Array(18).keys()]), async (p, y) => { best[y] = await p.evaluate(([y, n]) => MR.find(y, n), [y, N]); fs.writeFileSync(F + '.part', JSON.stringify(best)); console.log(D.types[y], Math.round((Date.now() - t0) / 1000) + 's', best[y].map(b => b[0] + '% ' + (b[1] < 0 ? 'found' : 'tournament') + ' ' + b[2].map(x => NM.get(x[0])).join(', ')).join(' | ')); });
  const M = Array.from({length:18}, () => Array(18).fill(null)), jobs = []; for (let a = 0; a < 18; a++) for (let b = a + 1; b < 18; b++) if (best[a] && best[b]) jobs.push([a, b]);
  await all(jobs, async (p, [a, b]) => { const v = await p.evaluate(([A, B]) => MR.duel(A, B, 24), [best[a][0][2], best[b][0][2]]); M[a][b] = Math.round(v * 100); M[b][a] = 100 - M[a][b]; });
  const sim = M.map(r => { const L = r.filter(x => x != null); return [Math.round(L.reduce((s, x) => s + x, 0) / L.length), r]; });
  const now = JSON.parse(fs.readFileSync(F)); now.best = best; now.sim = sim; fs.writeFileSync(F, JSON.stringify(now)); fs.unlinkSync(F + '.part'); console.log(D.types.map((t, i) => [sim[i][0], t]).sort((a, b) => b[0] - a[0]).map(x => x[1] + ' ' + x[0]).join(', '), Math.round((Date.now() - t0) / 1000) + 's');
  for (const {b} of P) await b.close();
})();
