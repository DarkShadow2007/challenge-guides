/* Pokémon GO: the computer player and the ⭐ hint. play() = quick rules of thumb (also used to play battles to the end), think() = tries every choice many times. */
'use strict';
const GOAI = (() => {
  const G = typeof GOSIM !== 'undefined' ? GOSIM : require('./sim.js'), {B, at, fm, hits, can, canSw, left, rnd} = G;
  const sum = b => b ? b[0] + b[1] : 0;
  /* the numbers in the rules of thumb: switch (0-5), shield (6-16), charged attack (17-21), next Pokémon (22), saving up (23), shields left (24, 25). Found by tools/go/tune.js */
  const KN = [0.53, 0, 1.33, 0.87, 0.72, 74, 0.28, 0.99, 0.95, 0.94, 0.14, 0.59, 0.98, 0.62, 0.53, 0.55, 0.27, 0.21, 0.88, 0.45, 0.92, 0.23, 0.73, 1, -0.03, 0.08], KO = [.42, .12, 1.2, .15, .55, 30, .2, .85, .4, .65, .18, .45, .9, .3, .55, .2, .2, .16, .8, .45, .6, .3, .6, 1, 0, 0];
  let K = KN; /* KN = what wins most, KO = a more careful player who shields and switches less. People are somewhere in between, so the hint expects both */
  /* rating 0..1 of a fight one against one, both with the same shields, no switching (.5 = even) */
  function duel(a, b, sh = 1, en = [0, 0], hp) {
    const P = [[a], [b]], S = G.start(P, 77, Array.isArray(sh) ? sh : [sh, sh]); S[at(S, 0) + 1] = en[0]; S[at(S, 1) + 1] = en[1]; if (hp) { S[at(S, 0)] = Math.max(1, hp[0]); S[at(S, 1)] = Math.max(1, hp[1]); }
    let n = 0; while (!S[3] && n++ < 900) { G.begin(S); G.act(P, S, [play(P, S, 0, null), play(P, S, 1, null)], yes); }
    const p = S[at(S, 0)] / a.hp, q = S[at(S, 1)] / b.hp; return S[3] === 3 ? .5 : .5 * p + .5 * (1 - q);
  }
  const yes = () => true;
  /* M[s][my][foe] = how good my Pokémon is against theirs (0..1) */
  const table = P => { const M = [P[0].map(() => []), P[1].map(() => [])]; P[0].forEach((a, i) => P[1].forEach((b, j) => { const v = (duel(a, b, 1) + duel(a, b, 0)) / 2; M[0][i][j] = v; M[1][j][i] = 1 - v; })); return M; };
  /* how much a charged attack is worth per energy, with its effects */
  const worth = (m, x) => { let w = x / m.e; if (m.bs) w *= 1 + K[17] * m.bc * sum(m.bs); if (m.bo) w *= 1 - K[17] * m.bc * sum(m.bo); return w; };
  /* rules of thumb: 1 fast attack, 2+n charged attack, 10+j switch, 0 nothing */
  function play(P, S, s, M) {
    if (!can(S, s)) return 0; const o = 1 - s, b = B[s], c = B[o], a = at(S, s), d = at(S, o), A = fm(P, S, s), H = fm(P, S, o), hp = S[a], en = S[a + 1], fh = S[d], sh = S[c + 1];
    if (M && S[b + 2] === 0 && S[0] > 1) { const w = sw(P, S, s, M); if (w >= 0) return 10 + w; }
    if (S[1]) return 0; const nc = A.c.length; let min = 101; for (let i = 0; i < nc; i++) if (A.c[i].e < min) min = A.c[i].e; if (en < min) return 1;
    const mf = hits(P, S, s, A.f), ff = hits(P, S, o, H.f), my = A.f.d, fd = H.f.d;
    // what the other side can do until my next choice
    const t0 = S[c + 4], lands = t0 ? fd - 1 - (S[0] - t0) : S[c + 3] + fd - 1; let hurt = 0; for (let t = lands; t < my; t += fd) hurt += ff;
    let big = 0; const fe = S[d + 1] + (lands < my ? H.f.g : 0); for (const m of H.c) if (fe >= m.e) { const x = hits(P, S, o, m); if (x > big) big = x; }
    const risk = hurt >= hp || (big && !S[b + 1] && hurt + big >= hp);
    let best = -1, bw = 0, kill = -1, any = -1, aw = 0, cheap = -1;
    for (let i = 0; i < nc; i++) { const m = A.c[i], x = hits(P, S, s, m), w = worth(m, x); if (w * (1 + (x > fh ? 0 : .0)) > bw) { bw = w; best = i; } if (en >= m.e) { if (x >= fh && (kill < 0 || m.e < A.c[kill].e)) kill = i; if (x > aw) { aw = x; any = i; } if (cheap < 0 || m.e < A.c[cheap].e || (m.e === A.c[cheap].e && w > worth(A.c[cheap], hits(P, S, s, A.c[cheap])))) cheap = i; } }
    if (mf >= fh && !(hurt >= hp)) return 1;                                            // the fast attack is enough
    if (kill >= 0 && !sh) { const need = Math.ceil(fh / mf) * my, quiet = !big && hurt === 0 && need <= 6 && H.c.every(m => S[d + 1] + H.f.g * Math.ceil(need / fd) < m.e); return quiet && hp > ff * Math.ceil(need / fd) ? 1 : 2 + kill; }
    if (risk) return 2 + (sh && kill < 0 ? cheap : any);
    const m = A.c[best];
    if (en < m.e && en + A.f.g <= 100) { if (!sh) return 1; const q = A.c[cheap]; if (!(worth(q, hits(P, S, s, q)) > bw * K[18])) return 1; }
    if (m.bs && sum(m.bs) < 0 && en < Math.min(100, 2 * m.e) && en + A.f.g <= 100 && S[a + 2] + S[a + 3] >= -1 && hp > P[s][S[b]].hp * K[21]) return 1;   // attacks that weaken the user: two in a row
    if (S[c + 3] > 1 && my <= S[c + 3] && en + A.f.g <= 100) return 1;                    // throw when the other side is just finishing its fast attack
    if (hp > P[s][S[b]].hp * K[23] && en + A.f.g <= 100 && !(big >= hp)) return 1;                      // healthy: save up
    let i = en >= m.e ? best : cheap; if (sh && cheap >= 0 && cheap !== i && worth(A.c[cheap], hits(P, S, s, A.c[cheap])) > bw * K[19] && !(A.c[cheap].bs && sum(A.c[cheap].bs) < 0) && rnd(S) < K[20]) i = cheap; return 2 + i;
  }
  /* switch? -1 = stay */
  function sw(P, S, s, M) {
    const o = 1 - s, b = B[s], i = S[b], j = S[B[o]], me = M[s][i][j], frac = S[at(S, s)] / P[s][i].hp; if (me > K[0] || left(S, s) < 2) return -1; const fresh = frac > K[4]; if (!fresh && S[at(S, s) + 1] > K[5]) return -1;
    let x = -1, w = 0; for (let k = 0; k < P[s].length; k++) if (canSw(S, s, k)) { const v = M[s][k][j] * (.5 + .5 * S[b + 8 + k * 6] / P[s][k].hp); if (v > w) { w = v; x = k; } } if (x < 0 || w <= me + K[1]) return -1;
    return rnd(S) < (K[0] - me) * K[2] + (S[B[o] + 2] > 20 ? K[3] : 0) ? x : -1;
  }
  /* shield? The attack isn't known, only what the other side has the energy for */
  function guard(P, S, d) {
    const o = 1 - d, q = at(S, d), hp = S[q], T = P[d][S[B[d]]], H = fm(P, S, o), en = S[at(S, o) + 1]; if (T.k === 3 && !S[q + 4]) return false; let hi = 0, lo = 1e9, n = 0; for (const m of H.c) if (en >= m.e) { const x = hits(P, S, o, m); n++; if (x > hi) hi = x; if (x < lo) lo = x; }
    const last = left(S, d) === 1, more = S[B[d] + 1] - S[B[o] + 1], f = hp / T.hp; if (lo >= hp) return last || f > K[6] || S[q + 1] >= 30; if (hi >= hp) return last || f > .3 - K[24] * more ? rnd(S) < K[7] : rnd(S) < K[8];
    const r = (hi * K[9] + lo * (1 - K[9])) / T.hp + K[25] * more; if (last) return r > K[10]; return r > K[11] ? rnd(S) < K[12] : r > K[13] ? rnd(S) < K[14] : r > K[15] ? rnd(S) < K[16] : false;
  }
  /* who comes in after a faint */
  function next(P, S, s, M) { const o = 1 - s, j = S[B[o]]; let x = -1, w = -1; for (let k = 0; k < P[s].length; k++) { const h = S[B[s] + 8 + k * 6]; if (h <= 0) continue; const alive = S[at(S, o)] > 0, r = h / P[s][k].hp, v = (alive ? M[s][k][j] : M[s][k].reduce((a, y, z) => a + (S[B[o] + 8 + z * 6] > 0 ? y : 0), 0) / Math.max(1, left(S, o))) * (K[22] + (1 - K[22]) * r); if (v > w) { w = v; x = k; } } return x; }
  /* battle to the end with rules of thumb on both sides. Value for side 0: 0..1 */
  const value = (P, S) => { let a = 0, b = 0; for (let k = 0; k < 3; k++) { if (P[0][k]) a += S[B[0] + 8 + k * 6] / P[0][k].hp; if (P[1][k]) b += S[B[1] + 8 + k * 6] / P[1][k].hp; } const w = S[3] === 1 ? 1 : S[3] === 2 ? 0 : .5; return .92 * w + .08 * (.5 + (a - b) / 6); };
  const fill = (P, S, M) => { for (let s = 0; s < 2; s++) if (S[B[s] + 5] && !S[3]) G.replace(P, S, s, next(P, S, s, M)); };
  function out(P, S, M, cap = 1200, V = [KN, KN]) { let n = 0; const by = (s, f) => { K = V[s]; const x = f(); K = KN; return x; };
    while (!S[3] && n++ < cap) { for (let s = 0; s < 2; s++) if (S[B[s] + 5] && !S[3]) G.replace(P, S, s, by(s, () => next(P, S, s, M))); G.begin(S); G.act(P, S, [by(0, () => play(P, S, 0, M)), by(1, () => play(P, S, 1, M))], (S, d) => by(d, () => guard(P, S, d))); } return value(P, S); }
  const style = (s, k) => { const V = [CF.me, CF.me]; V[1 - s] = CF.foe[(k >> 1) % CF.foe.length]; return V; }, CF = {me:KN, foe:[KN, KO]};
  /* all choices of side s right now */
  const moves = (P, S, s) => { const L = []; if (S[B[s] + 5]) { for (let k = 0; k < P[s].length; k++) if (S[B[s] + 8 + k * 6] > 0) L.push(10 + k); return L; } if (!S[1]) { L.push(1); fm(P, S, s).c.forEach((m, i) => { if (S[at(S, s) + 1] >= m.e) L.push(2 + i); }); } else L.push(0); for (let k = 0; k < P[s].length; k++) if (canSw(S, s, k)) L.push(10 + k); return L; };
  /* tries each choice n times. worlds: list of {P, M, fix(S)} = possible teams of the other side (what hasn't been seen is guessed; fix puts the guess into the copy). Returns [[choice, value 0..1], …] best first */
  function think(W, S0, s, n = 24, L = moves(W[0].P, S0, s)) {
    const R = L.map(() => 0); for (let k = 0; k < n; k++) { const {P, M, fix} = W[k % W.length], seed = (k * 2654435761 + 12345) >>> 0 || 1, V = style(s, k); L.forEach((x, i) => { const S = S0.slice(); S[2] = seed; if (fix) fix(S); let v;
      if (S[B[s] + 5]) { G.replace(P, S, s, x - 10); } else { const a = [0, 0]; a[s] = x; K = V[1 - s]; a[1 - s] = play(P, S, 1 - s, M); K = KN; G.act(P, S, a, (S, d) => { K = V[d]; const g = guard(P, S, d); K = KN; return g; }); }
      v = out(P, S, M, 1200, V); R[i] += s ? 1 - v : v; }); }
    return L.map((x, i) => [x, R[i] / n]).sort((a, b) => b[1] - a[1]);
  }
  /* use a shield? x = the choices of this turn (one of them is the charged attack that is coming) */
  function shieldQ(W, S0, d, x, n = 24) { const R = [0, 0], o = 1 - d, H = fm(W[0].P, S0, o), en = S0[at(S0, o) + 1], K = H.c.map((m, i) => i).filter(i => en >= H.c[i].e); for (let k = 0; k < n; k++) { const {P, M, fix} = W[k % W.length], seed = (k * 2654435761 + 999) >>> 0 || 1, V = style(d, k), c = K[k % K.length]; [0, 1].forEach(u => { const S = S0.slice(); S[2] = seed; if (fix) fix(S); const y = x.slice(); y[o] = 2 + c; let first = 1; G.act(P, S, y, (S, z) => z === d && first ? (first = 0, !!u) : guard(P, S, z)); const v = out(P, S, M, 1200, V); R[u] += d ? 1 - v : v; }); } return [R[0] / n, R[1] / n]; }
  return {K:KN, KO, CF, duel, table, play, guard, next, out, moves, think, shieldQ, value, fill, worth};
})();
if (typeof module !== 'undefined') module.exports = GOAI;
