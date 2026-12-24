/* What the helpers in the background can do (also used directly where there are none). E: battle engine, m: the job */
'use strict';
/* The plan for the rest of the turn after the move m.A: step by step with the best move of each moment, until the turn is over or something new shows up
   (new cards, coins). To notice that, every step is also played with another possible deck order. -> {st: [{S, A}], end: 'turn' | 'win' | 'new' | 'coin' | 'more', Z, log} */
const LINE = (E, m) => {
  const me = E.who(m.S), key = x => JSON.stringify(x), hand = S => S.P[me].hand.slice().sort((a, b) => a - b).join(), T = E.hide(m.S, me), t0 = Date.now(), st = []; let U = E.hide(m.S, me), a = m.A, end = 'more', log = [];
  T.sim = U.sim = 0; T.log = []; U.log = [];
  while (st.length < 40) {
    st.push({S: E.clone(T), A: a}); if (a.t === 'atk') log = []; const same = E.legal(U).some(x => key(x) === key(a)); T.log = []; E.play(T, a); const L1 = T.log.slice(); log.push(...L1); T.log = [];
    if (T.win != null) { end = T.win === me ? 'win' : 'turn'; break; } if (T.t !== m.S.t || T.ph !== m.S.ph || E.who(T) !== me) { end = 'turn'; break; }
    if (L1.some(x => x[0] === 'coin')) { end = 'coin'; break; }
    if (same) { E.play(U, a); U.log = []; if (hand(U) !== hand(T)) { end = 'new'; break; } } else { U = E.hide(T, me); U.sim = 0; }
    const L = E.legal(T), K = new Set(E.legal(U).map(key)); if (T.pend.length && L.filter(x => K.has(key(x))).length < L.length * .6) { end = 'new'; break; }
    if (L.length === 1) a = L[0]; else { if (Date.now() - t0 > (m.ms || 1500)) break; a = PLAN(E, T, m.step || 200, {goal: m.goal})[0].A; }
  }
  return {st, end, Z: T, log};
};
const WORK = (E, m) => {
  if (m.plan) return LINE(E, m);
  if (!m.vs) return E.judge() ? PLAN(E, m.S, m.ms || 1e9, {max: m.max, only: m.only, goal: m.goal}) : E.think(m.S, m.ms || 1e9, {max: m.max, only: m.only});
  // one deck against others, played by the quick AI: how often it won against each. W: how often each opponent comes up
  const F = m.vs, W = m.W || F.map(() => 1), sum = W.reduce((a, b) => a + b, 0), R = F.map(() => [0, 0]), end = Date.now() + (m.ms || 1e9); let n = 0;
  while (n < m.n && Date.now() < end) { let j = n % F.length; if (m.W) { let r = Math.random() * sum; for (j = 0; j < F.length - 1 && (r -= W[j]) > 0; j++); } const w = E.finish(E.start(m.me, F[j], {sim: 1})); R[j][0] += w === 0 ? 1 : w === 1 ? 0 : .5; R[j][1]++; n++; }
  return R;
};
