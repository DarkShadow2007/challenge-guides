/* Pokémon GO: the computer player and the ⭐ hint. play() = quick rules of thumb (also used to play battles to the end), think() = tries every choice many times. */
'use strict';
const GOAI = (() => {
  const G = typeof GOSIM !== 'undefined' ? GOSIM : require('./sim.js'), {B, at, fm, hits, can, canSw, left, rnd} = G;
  const sum = b => b ? b[0] + b[1] : 0;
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
  const worth = (m, x) => { let w = x / m.e; if (m.bs) w *= 1 + .16 * m.bc * sum(m.bs); if (m.bo) w *= 1 - .16 * m.bc * sum(m.bo); return w; };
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
    if (en < m.e && en + A.f.g <= 100) { if (!sh) return 1; const q = A.c[cheap]; if (!(worth(q, hits(P, S, s, q)) > bw * .8)) return 1; }
    if (m.bs && sum(m.bs) < 0 && en < Math.min(100, 2 * m.e) && en + A.f.g <= 100 && S[a + 2] + S[a + 3] >= -1 && hp > P[s][S[b]].hp * .3) return 1;   // attacks that weaken the user: two in a row
    if (S[c + 3] > 1 && my <= S[c + 3] && en + A.f.g <= 100) return 1;                    // throw when the other side is just finishing its fast attack
    let i = en >= m.e ? best : cheap; if (sh && cheap >= 0 && cheap !== i && worth(A.c[cheap], hits(P, S, s, A.c[cheap])) > bw * .45 && !(A.c[cheap].bs && sum(A.c[cheap].bs) < 0) && rnd(S) < .6) i = cheap; return 2 + i;
  }
  /* switch? -1 = stay */
  function sw(P, S, s, M) {
    const o = 1 - s, b = B[s], i = S[b], j = S[B[o]], me = M[s][i][j], frac = S[at(S, s)] / P[s][i].hp; if (me > .42 || left(S, s) < 2) return -1; const fresh = frac > .55; if (!fresh && S[at(S, s) + 1] > 30) return -1;
    let x = -1, w = 0; for (let k = 0; k < P[s].length; k++) if (canSw(S, s, k)) { const v = M[s][k][j] * (.5 + .5 * S[b + 8 + k * 6] / P[s][k].hp); if (v > w) { w = v; x = k; } } if (x < 0 || w < me + .12) return -1;
    return rnd(S) < (.42 - me) * 1.2 + (S[B[o] + 2] > 20 ? .15 : 0) ? x : -1;
  }
  /* shield? The attack isn't known, only what the other side has the energy for */
  function guard(P, S, d) {
    const o = 1 - d, q = at(S, d), hp = S[q], T = P[d][S[B[d]]], H = fm(P, S, o), en = S[at(S, o) + 1]; if (T.k === 3 && !S[q + 4]) return false; let hi = 0, lo = 1e9, n = 0; for (const m of H.c) if (en >= m.e) { const x = hits(P, S, o, m); n++; if (x > hi) hi = x; if (x < lo) lo = x; }
    const last = left(S, d) === 1, f = hp / T.hp; if (lo >= hp) return last || f > .2 || S[q + 1] >= 30; if (hi >= hp) return last || f > .3 ? rnd(S) < .85 : rnd(S) < .4;
    const r = (hi * .65 + lo * .35) / T.hp; if (last) return r > .18; return r > .45 ? rnd(S) < .9 : r > .3 ? rnd(S) < .55 : r > .2 ? rnd(S) < .2 : false;
  }
  /* who comes in after a faint */
  function next(P, S, s, M) { const o = 1 - s, j = S[B[o]]; let x = -1, w = -1; for (let k = 0; k < P[s].length; k++) { const h = S[B[s] + 8 + k * 6]; if (h <= 0) continue; const alive = S[at(S, o)] > 0, r = h / P[s][k].hp, v = (alive ? M[s][k][j] : M[s][k].reduce((a, y, z) => a + (S[B[o] + 8 + z * 6] > 0 ? y : 0), 0) / Math.max(1, left(S, o))) * (.6 + .4 * r); if (v > w) { w = v; x = k; } } return x; }
  /* battle to the end with rules of thumb on both sides. Value for side 0: 0..1 */
  const value = (P, S) => { let a = 0, b = 0; for (let k = 0; k < 3; k++) { if (P[0][k]) a += S[B[0] + 8 + k * 6] / P[0][k].hp; if (P[1][k]) b += S[B[1] + 8 + k * 6] / P[1][k].hp; } const w = S[3] === 1 ? 1 : S[3] === 2 ? 0 : .5; return .92 * w + .08 * (.5 + (a - b) / 6); };
  const fill = (P, S, M) => { for (let s = 0; s < 2; s++) if (S[B[s] + 5] && !S[3]) G.replace(P, S, s, next(P, S, s, M)); };
  function out(P, S, M, cap = 1200) { let n = 0; while (!S[3] && n++ < cap) { fill(P, S, M); G.begin(S); G.act(P, S, [play(P, S, 0, M), play(P, S, 1, M)], (S, d) => guard(P, S, d)); } return value(P, S); }
  /* all choices of side s right now */
  const moves = (P, S, s) => { const L = []; if (S[B[s] + 5]) { for (let k = 0; k < P[s].length; k++) if (S[B[s] + 8 + k * 6] > 0) L.push(10 + k); return L; } if (!S[1]) { L.push(1); fm(P, S, s).c.forEach((m, i) => { if (S[at(S, s) + 1] >= m.e) L.push(2 + i); }); } else L.push(0); for (let k = 0; k < P[s].length; k++) if (canSw(S, s, k)) L.push(10 + k); return L; };
  /* tries each choice n times. worlds: list of {P, M, fix(S)} = possible teams of the other side (what hasn't been seen is guessed; fix puts the guess into the copy). Returns [[choice, value 0..1], …] best first */
  function think(W, S0, s, n = 24, L = moves(W[0].P, S0, s)) {
    const R = L.map(() => 0); for (let k = 0; k < n; k++) { const {P, M, fix} = W[k % W.length], seed = (k * 2654435761 + 12345) >>> 0 || 1; L.forEach((x, i) => { const S = S0.slice(); S[2] = seed; if (fix) fix(S); let v;
      if (S[B[s] + 5]) { G.replace(P, S, s, x - 10); } else { const a = [0, 0]; a[s] = x; a[1 - s] = play(P, S, 1 - s, M); G.act(P, S, a, (S, d) => guard(P, S, d)); }
      v = out(P, S, M); R[i] += s ? 1 - v : v; }); }
    return L.map((x, i) => [x, R[i] / n]).sort((a, b) => b[1] - a[1]);
  }
  /* use a shield? x = the choices of this turn (one of them is the charged attack that is coming) */
  function shieldQ(W, S0, d, x, n = 24) { const R = [0, 0], o = 1 - d, H = fm(W[0].P, S0, o), en = S0[at(S0, o) + 1], K = H.c.map((m, i) => i).filter(i => en >= H.c[i].e); for (let k = 0; k < n; k++) { const {P, M, fix} = W[k % W.length], seed = (k * 2654435761 + 999) >>> 0 || 1, c = K[k % K.length]; [0, 1].forEach(u => { const S = S0.slice(); S[2] = seed; if (fix) fix(S); const y = x.slice(); y[o] = 2 + c; let first = 1; G.act(P, S, y, (S, z) => z === d && first ? (first = 0, !!u) : guard(P, S, z)); const v = out(P, S, M); R[u] += d ? 1 - v : v; }); } return [R[0] / n, R[1] / n]; }
  return {duel, table, play, guard, next, out, moves, think, shieldQ, value, fill, worth};
})();
if (typeof module !== 'undefined') module.exports = GOAI;
