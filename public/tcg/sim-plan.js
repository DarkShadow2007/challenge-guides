/* The planning ahead for the battles of both games. It builds a tree of moves: mine, the other player's answer, my next turn. Good lines are looked at more often.
   Unknown cards (decks, the other hand) are mixed again for every try. After a few turns the learned judge (play.json / play-pocket.json, "judge") says who is ahead. */
'use strict';
const PLAN = (E, S, ms, o = {}) => { // -> [{A, w (win chance), n}] best first, the same as E.think
  const J = o.J || E.judge(), me = E.who(S), L0 = o.only || E.legal(S); if (L0.length === 1) return [{A: L0[0], w: null, n: 0}];
  const t0 = Date.now(), max = o.max || 1e9, C = o.c || .5, goal = !!o.goal /* puzzle: only winning in this turn counts */, H = goal ? 1 : o.h || 4, OP = o.op || 1.5, root = {n: 0, c: new Map()}, only = o.only ? 1 : null, real = new Set(L0.map(A => JSON.stringify(A))); /* what is really possible now: with guessed cards a few other moves can look possible */
  const judge = T => { const x = E.look(T, me, J.m.length < 40); let s = J.o[J.W.length]; for (let j = 0; j < J.W.length; j++) { const w = J.W[j]; let a = w[x.length]; for (let i = 0; i < x.length; i++) a += w[i] * (x[i] - J.m[i]) / J.s[i]; s += J.o[j] * Math.tanh(a); } return 1 / (1 + Math.exp(-s)); };
  const val = T => T.win === me ? 1 : T.win === 2 || T.win == null ? .5 : 0;
  // which move of this moment to look at: all at the start, later on the quick AI's favourites first and more of them the more often we come here
  const choose = (T, N, L) => {
    const p = E.who(T), top = N === root, R = []; let b = null, bv = -1e9; if (top) { const Q = L.filter(A => real.has(JSON.stringify(A))); L = Q.length ? Q : L; }
    for (const A of L) { const k = JSON.stringify(A); let c = N.c.get(k); if (!c) N.c.set(k, c = {n: 0, s: 0, v: 0, A, q: null, seen: 0}); c.v = E.sc(T, p, A); c.seen++; R.push(c); }
    R.sort((x, y) => y.v - x.v); const open = top ? R.length : Math.max(1, Math.ceil(Math.pow(N.n / OP, .55))); if (top) { const u = R.find(c => c.n < 2); if (u) return u; }
    for (let i = 0; i < R.length && i < open; i++) { const c = R[i]; if (!c.n) return c; const w = c.s / c.n, v = (p === me ? w : 1 - w) + C * Math.sqrt(Math.log(c.seen + 1) / c.n) * .5 + (o.pr ?? .15) / (1 + i) / Math.sqrt(c.n); if (v > bv) { bv = v; b = c; } }
    return b;
  };
  // few tries say little: until there are enough, a move is also judged by its place in the quick AI's order (ending the turn is last), as if it had been tried M times more
  const M = only || goal ? 0 : o.M ?? 15, Q = new Map(), sure = (c, m) => M ? (c.s + M * (m + Q.get(c))) / (c.n + M) : (c.s + .5) / (c.n + 1);
  let n = 0;
  while (n < max && (n < L0.length * 2 || Date.now() - t0 < ms)) {
    const T = E.hide(S, me), P = [root]; let N = root, k = 0;
    while (T.win == null && k++ < 500 && (!goal || T.t === S.t)) { const L = N === root && only ? L0 : E.legal(T); if (L.length === 1) { E.play(T, L[0]); continue; } const c = choose(T, N, L); if (!c) break; E.play(T, c.A); P.push(c); if (!c.q) { c.q = {n: 0, c: new Map()}; } const fresh = !c.n; N = c.q; N.n++; if (fresh || o.flat) break; }
    const end = S.t + H; let g = 0; while (T.win == null && g++ < 3000 && !(T.t >= end && T.ph === 'main' && !T.pend.length)) E.play(T, E.pick(T, o.ns ?? 5));
    const v = goal ? +(T.win === me) : T.win == null ? judge(T) : val(T); root.n++; for (let i = 1; i < P.length; i++) { P[i].n++; P[i].s += v; } n++;
  }
  const Z = [...root.c.values()].filter(c => c.n && real.has(JSON.stringify(c.A))).sort((a, b) => (a.A.t === 'end') - (b.A.t === 'end') || b.v - a.v), mean = Z.reduce((a, c) => a + c.s, 0) / Math.max(1, root.n); Z.forEach((c, i) => Q.set(c, (o.D ?? .08) * (1 - 2 * i / Math.max(1, Z.length - 1))));
  const R = Z.map(c => ({A: c.A, w: sure(c, mean), n: c.n})); if (!R.length) return [{A: L0[0], w: null, n: 0}]; const top = Math.max(...R.map(x => x.n));
  return R.sort((a, b) => (b.n > top * .5) - (a.n > top * .5) || b.w - a.w);
};
if (typeof module !== 'undefined') module.exports = PLAN;
