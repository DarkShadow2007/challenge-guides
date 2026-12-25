/* Pokémon GO: finds teams of three for a league. L = rows of the league file (see tools/go/convert.js): [Pokémon*2+Shadow, score, [fast, charged…], role scores, wins, losses, usage of moves] */
'use strict';
const GOTEAM = (() => {
  const G = typeof GOSIM !== 'undefined' ? GOSIM : require('./sim.js'), A = typeof GOAI !== 'undefined' ? GOAI : require('./ai.js');
  const rng = seed => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const setOf = r => ({i:r[0] >> 1, sh:r[0] & 1, f:r[2][0], c:r[2].slice(1)});
  const isMega = i => !!G.D.mons[i][10].mg || /^Primal /.test(G.D.mons[i][1]);
  /* how often to expect a Pokémon: the best ones more often */
  const weight = n => 1 / (1 + n / 14);
  const pickW = (n, R) => { let s = 0; for (let i = 0; i < n; i++) s += weight(i); let x = R() * s; for (let i = 0; i < n; i++) if ((x -= weight(i)) <= 0) return i; return n - 1; };
  /* a team as another player could bring it: a lead that is good at leading, the others by strength, no Pokémon twice, not three times the same type, at most one Mega */
  function foe(L, R, have = [], top = 60) {
    const T = have.slice(), N = Math.min(top, L.length), D = G.D.mons; let guard = 0;
    while (T.length < 3 && guard++ < 400) { const k = pickW(N, R), r = L[k], i = r[0] >> 1; if (T.some(x => D[x[0] >> 1][2] === D[i][2])) continue; if (isMega(i) && T.some(x => isMega(x[0] >> 1))) continue; if (!T.length && r[3][0] < 72 && guard < 200) continue; if (guard < 200 && T.length === 2 && D[i][3].some(t => T.every(x => D[x[0] >> 1][3].includes(t)))) continue; T.push(r); }
    return T;
  }
  const duels = (a, b) => .5 * A.duel(a, b, 1) + .3 * A.duel(a, b, 0) + .2 * A.duel(a, b, 2);
  const wait = () => new Promise(r => setTimeout(r));
  /* win share of a team against a list of teams, both start at the same time, rules of thumb on both sides */
  const tables = new Map(), pair = (a, b) => { let m = tables.get(a); if (!m) tables.set(a, m = new Map()); let v = m.get(b); if (v === undefined) m.set(b, v = (A.duel(a, b, 1) + A.duel(a, b, 0)) / 2); return v; };
  const tableOf = (X, Y) => { const M = [X.map(() => []), Y.map(() => [])]; X.forEach((a, i) => Y.forEach((b, j) => { const v = pair(a, b); M[0][i][j] = v; M[1][j][i] = 1 - v; })); return M; };
  function test(T, F, n = 2, seed = 11) { let w = 0; F.forEach((f, k) => { const P = [T, f], M = tableOf(T, f); for (let z = 0; z < n; z++) { const S = G.start(P, (seed + k * 97 + z * 7919) >>> 0); A.out(P, S, M); w += S[3] === 1 ? 1 : S[3] === 3 ? .5 : 0; } }); return w / (F.length * n); }
  /* the number that is shown: always the same opponents, others than the ones the search picked its teams with, so that a team gets the same value everywhere */
  function share(S, L, cap) { const R = rng(99), mk = new Map(), g = r => mk.get(r[0]) || (mk.set(r[0], G.make(setOf(r), cap)), mk.get(r[0])); return test(S, Array.from({length:240}, () => foe(L, R).map(g)), 2, 5); }
  /* o = {L, cap, pool: [{i, sh, iv?, f, c}] candidates, fix: sets that must be in (0-2), mega: Megas allowed, tick(share 0..1)}. Returns [{T: sets in order (lead first), w: win share}] best first */
  async function build(o) {
    const {L, cap, tick} = o, R = rng(4711), N = Math.min(48, L.length), D = G.D.mons, meta = L.slice(0, N).map(r => G.make(setOf(r), cap)), W = meta.map((_, i) => weight(i)), ws = W.reduce((a, b) => a + b); tables.clear();
    const key = x => x.i * 2 + (x.sh ? 1 : 0), fix = (o.fix || []).slice(0, 3), C = [...fix, ...o.pool.filter(x => !fix.some(f => D[f.i][2] === D[x.i][2]))], S = C.map(x => G.make(x, cap)), V = [];
    let t = Date.now(); for (let i = 0; i < C.length; i++) { V.push(meta.map(m => duels(S[i], m))); if (Date.now() - t > 30) { if (tick) tick(.5 * i / C.length); await wait(); t = Date.now(); } }
    const avg = V.map(v => v.reduce((a, x, j) => a + x * W[j], 0) / ws), order = C.map((_, i) => i).filter(i => i >= fix.length).sort((a, b) => avg[b] - avg[a]).slice(0, 70), F = fix.map((_, i) => i), all = [];
    const add = (a, b, c) => { const T = [a, b, c], d = T.map(i => D[C[i].i][2]); if (d[0] === d[1] || d[1] === d[2] || d[0] === d[2]) return; if (T.filter(i => isMega(C[i].i)).length > 1) return; let s = 0; for (let j = 0; j < N; j++) { let x = V[a][j], y = V[b][j], z = V[c][j], q; if (x < y) { q = x; x = y; y = q; } if (y < z) { q = y; y = z; z = q; } if (x < y) { q = x; x = y; y = q; } s += W[j] * (.55 * x + .33 * y + .12 * z); } all.push([s / ws, T]); };
    if (F.length === 3) add(...F); else if (F.length === 2) order.forEach(c => add(F[0], F[1], c)); else if (F.length === 1) order.forEach((b, x) => order.slice(x + 1).forEach(c => add(F[0], b, c))); else order.forEach((a, x) => order.slice(x + 1).forEach((b, y) => order.slice(x + y + 2).forEach(c => add(a, b, c))));
    all.sort((a, b) => b[0] - a[0]); const use = {}, top = []; for (const x of all) { if (top.length >= 60) break; if (x[1].some(i => i >= fix.length && (use[i] || 0) >= 12)) continue; x[1].forEach(i => use[i] = (use[i] || 0) + 1); top.push(x); }
    const mk = r => { const k = r[0]; if (!mk.m.has(k)) mk.m.set(k, G.make(setOf(r), cap)); return mk.m.get(k); }; mk.m = new Map(); const foes = Array.from({length:150}, () => foe(L, R).map(mk)), out = [];
    for (let q = 0; q < top.length; q++) { const T = top[q][1]; for (let z = 0; z < 3; z++) { const Q = [T[z], ...T.filter((_, i) => i !== z)]; out.push({T:Q, w:test(Q.map(i => S[i]), foes.slice(0, 24), 1)}); if (Date.now() - t > 30) { if (tick) tick(.5 + .2 * q / top.length); await wait(); t = Date.now(); } } }
    out.sort((a, b) => b.w - a.w); const fin = out.slice(0, 40); let q = 0; for (const x of fin) { q++; x.w = test(x.T.map(i => S[i]), foes, 2, 5); if (Date.now() - t > 30) { if (tick) tick(.7 + .3 * q / fin.length); await wait(); t = Date.now(); } } fin.sort((a, b) => b.w - a.w);
    // three different teams: not the same three Pokémon in another order, at most two in common
    const res = []; for (const x of fin.concat(out)) { if (res.length >= 3) break; if (res.some(y => y.T.filter(i => x.T.includes(i)).length > 2)) continue; if (!fin.includes(x)) x.w = test(x.T.map(i => S[i]), foes, 2, 5); res.push(x); }
    return res.map(x => ({T:x.T.map(i => C[i]), w:share(x.T.map(i => S[i]), L, cap)})).sort((a, b) => b.w - a.w);
  }
  /* what is hard for a team: the strongest Pokémon that no member beats, and the win share */
  function check(T, L, cap) { const S = T.map(x => G.make(x, cap)), bad = [], good = []; tables.clear(); L.slice(0, 50).forEach((r, n) => { const m = G.make(setOf(r), cap), v = S.map(s => duels(s, m)), b = Math.max(...v); (b < .5 ? bad : good).push([r, b, v.indexOf(b), n]); }); return {w:T.length === 3 ? share(S, L, cap) : null, bad:bad.sort((a, b) => a[1] - b[1] || a[3] - b[3]), good}; }
  return {build, check, share, foe, rng, setOf, weight, test, isMega, duels};
})();
if (typeof module !== 'undefined') module.exports = GOTEAM;
