/* What the helpers in the background can do (also used directly where there are none). E: battle engine, m: the job */
'use strict';
const WORK = (E, m) => {
  if (!m.vs) return E.judge() ? PLAN(E, m.S, m.ms || 1e9, {max: m.max, only: m.only, goal: m.goal}) : E.think(m.S, m.ms || 1e9, {max: m.max, only: m.only});
  // one deck against others, played by the quick AI: how often it won against each. W: how often each opponent comes up
  const F = m.vs, W = m.W || F.map(() => 1), sum = W.reduce((a, b) => a + b, 0), R = F.map(() => [0, 0]), end = Date.now() + (m.ms || 1e9); let n = 0;
  while (n < m.n && Date.now() < end) { let j = n % F.length; if (m.W) { let r = Math.random() * sum; for (j = 0; j < F.length - 1 && (r -= W[j]) > 0; j++); } const w = E.finish(E.start(m.me, F[j], {sim: 1})); R[j][0] += w === 0 ? 1 : w === 1 ? 0 : .5; R[j][1]++; n++; }
  return R;
};
