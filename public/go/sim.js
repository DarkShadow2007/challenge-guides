/* Pokémon GO trainer battles: 3 against 3, turns of half a second. Runs in the page, in a worker and in node (tools/go/).
   The rules follow PvPoke's simulator (MIT, github.com/pvpoke/pvpoke) and are checked against it with tools/go/check.js.
   A battle is one flat list of numbers, so that it can be copied quickly: the ⭐ hint plays every choice to the end many times. */
'use strict';
const GOSIM = (() => {
  let D, MV, EF = [];
  const BONUS = 1.2999999523162841796875, STAB = 1.2000000476837158203125, SE = 1.60000002384185791015625, SA = 1.2, SD = .83333331, MEGA = [1, 1, 1.2000000476837158203125, 1.2999999523162841796875];
  const BM = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(b => b > 0 ? (4 + b) / 4 : 4 / (4 - b));
  const init = data => { D = data; MV = D.mv; EF = D.eff.map(r => [...r].map(c => c === '2' ? SE : c === '1' ? 1 : c === '5' ? .625 : .390625)); FORMS(); return api; };
  const mi = id => MV.findIndex(m => m.id === id);
  /* ---- a Pokémon at a level with its values ---- */
  const cpmAt = l => D.cpm[Math.round((l - 1) * 2)];
  const cpOf = (m, c, a, d, h) => Math.floor((m[4] + a) * Math.sqrt(m[5] + d) * Math.sqrt(m[6] + h) * c * c / 10);
  const maxLv = (m, cap, a, d, h, top = 50) => { let l = top; if (cap >= 10000) return l; while (l > 1 && cpOf(m, cpmAt(l), a, d, h) > cap) l -= .5; return l; };
  const stat = (m, l, a, d, h) => { const c = cpmAt(l); return [c * (m[4] + a), c * (m[5] + d), Math.max(10, Math.floor(c * (m[6] + h)))]; };
  /* the usual values for a league: from the data, else the best possible */
  const ivDef = (i, sh, cap) => { const m = D.mons[i], k = {500:0, 1500:1, 2500:2}[cap]; if (k === undefined) return [50, 15, 15, 15]; const s = (sh && m[10].siv ? m[10].siv : m[9])[k]; return s ? s.split('/').map(Number) : [50, 15, 15, 15]; };
  /* all 4096 combinations, best first: [rank 1.., level, atk iv, def iv, hp iv, product] */
  const ranks = (i, cap, top = 50) => { const m = D.mons[i], R = []; for (let a = 0; a < 16; a++) for (let d = 0; d < 16; d++) for (let h = 0; h < 16; h++) { const l = maxLv(m, cap, a, d, h, top), s = stat(m, l, a, d, h); R.push([0, l, a, d, h, s[0] * s[1] * s[2], s[0]]); } R.sort((x, y) => y[5] - x[5] || y[6] - x[6]); R.forEach((r, n) => r[0] = n + 1); return R; };
  /* ---- battle version of a Pokémon. x = {i: number in the list, sh: Shadow, iv: [level, atk, def, hp], f: fast attack, c: [charged attacks]} ---- */
  let F = {};
  const FORMS = () => { const at = k => D.mons.findIndex(m => m[0] === D.forms[k]), me = k => D.mons.findIndex(m => m[0] === k); F = {shield:me(D.forms.aegislash_blade.replace(/\d+$/, '0')), blade:at('aegislash_blade'), core:me(D.forms.minior_meteor.replace(/\d+$/, '0')), meteor:at('minior_meteor'), mimi:me(D.forms.mimikyu_busted.replace(/\d+$/, '0')), cram:me(D.forms.cramorant_gulping.replace(/\d+$/, '0')), morp:me(D.forms.morpeko_hangry.replace(/\d+$/, '0'))}; };
  const form = (i, lv, iv, sh, f, c) => { const m = D.mons[i], s = stat(m, lv, iv[1], iv[2], iv[3]), ef = D.T.map((_, t) => m[3].reduce((x, d) => x * EF[t][d], 1)); return {i, ty:m[3], a:s[0], d:s[1], sh, ef, f:mv(f, m), c:c.map(x => mv(x, m)), ac:0}; };
  const mv = (x, m) => { const v = MV[x]; return {x, id:v.id, t:v.t, p:v.p, e:v.e || 0, g:v.g || 0, d:v.d || 1, fast:v.d !== undefined, st:m[3].includes(v.t) ? STAB : 1, mg:v.plus ? MEGA[m[10].mg === 2 ? 3 : 2] : 1, bs:v.bs, bo:v.bo, bc:v.bc || 1, pct:v.pct}; };
  /* another form keeps its values, but its level is cut until it fits the league (as in PvPoke) */
  const fit = (i, l, iv, cap, step) => { const m = D.mons[i]; l = Math.min(l, 55); while (l > 1 && cpOf(m, cpmAt(l), iv[1], iv[2], iv[3]) > cap) l -= step; return l; };
  const make = (x, cap = 1500) => {
    const iv = x.iv || ivDef(x.i, x.sh, cap), L = iv[0], c = x.c.filter(v => v !== null && v !== undefined && v >= 0), m = D.mons[x.i], o = {x, hp:stat(m, L, iv[1], iv[2], iv[3])[2], F:[form(x.i, L, iv, x.sh, x.f, c)], k:0, n:c.length};
    if (x.i === F.shield) { const l = cap === 1500 ? Math.ceil(L * .5) + 1 : cap === 2500 ? Math.ceil(L * .75) : L, b = {AEGISLASH_CHARGE_AIR_SLASH:'AIR_SLASH', AEGISLASH_CHARGE_PSYCHO_CUT:'PSYCHO_CUT'}[MV[x.f].id]; o.F.push(form(F.blade, fit(F.blade, l, iv, cap, 1), iv, x.sh, b ? mi(b) : x.f, c)); o.F[0].weak = 1; o.k = 1; }
    if (x.i === F.core && F.meteor >= 0) { const l = cap === 1500 ? Math.floor((47 * L / 25 + 1) * 2) / 2 : cap === 2500 ? Math.floor((73 * L / 50 + 26 / 25) * 2) / 2 : L; o.F.unshift(form(F.meteor, fit(F.meteor, l, iv, cap, .5), iv, x.sh, x.f, c)); o.k = 2; }
    if (x.i === F.mimi) { o.F.push(o.F[0]); o.k = 3; }
    if (x.i === F.cram) { o.F.push(o.F[0], o.F[0]); o.k = 4; o.gulp = [null, mv(mi('GULP_MISSILE_ARROKUDA'), m), mv(mi('GULP_MISSILE_PIKACHU'), m)]; }
    if (x.i === F.morp) { const el = mi('AURA_WHEEL_ELECTRIC'), dk = mi('AURA_WHEEL_DARK'), sw = c.map(v => v === el ? dk : v); o.F.push(form(x.i, L, iv, x.sh, x.f, sw)); o.k = 5; }
    return o;
  };
  /* ---- the battle: numbers in one list ----
     0 turn, 1 a charged attack was used last turn, 2 random seed, 3 result; side s from 4 + 32 s: 0 who is in, 1 shields, 2 switch clock (turns), 3 busy (turns), 4 turn its fast attack started, 5 must replace;
     Pokémon j of a side from +8 + 6 j: 0 HP, 1 energy, 2 attack stage, 3 defence stage, 4 form, 5 was seen */
  const SZ = 68, B = [4, 36], SW = 90, CHT = 20;
  const start = (P, seed = 1, sh = [2, 2]) => { const S = new Float64Array(SZ); S[2] = seed >>> 0 || 1; for (let s = 0; s < 2; s++) { const b = B[s]; S[b + 1] = sh[s]; P[s].forEach((m, j) => { const q = b + 8 + j * 6; S[q] = m.hp; }); for (let j = P[s].length; j < 3; j++) S[b + 8 + j * 6] = 0; S[b + 13] = 1; } return S; };
  const rnd = S => { let x = S[2] >>> 0; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; S[2] = x; return x / 4294967296; };
  const at = (S, s) => B[s] + 8 + S[B[s]] * 6;
  const left = (S, s) => (S[B[s] + 8] > 0) + (S[B[s] + 14] > 0) + (S[B[s] + 20] > 0);
  const fm = (P, S, s) => P[s][S[B[s]]].F[S[at(S, s) + 4]];
  /* damage of an attack in the current state */
  const dmg = (A, D2, m, ba, bd, maxHp) => { if (m.pct) return Math.floor(m.p / 100 * maxHp) + 1; let x = BM[ba + 4], y = BM[bd + 4]; if (A.sh) x *= SA; if (D2.sh) y *= SD; return Math.floor(m.p * m.st * (A.a * x / (D2.d * y)) * D2.ef[m.t] * m.mg * .5 * BONUS) + 1; };
  const hits = (P, S, s, m) => { const o = 1 - s, a = at(S, s), d = at(S, o), T = P[s][S[B[s]]], G = P[o][S[B[o]]]; let A = T.F[S[a + 4]]; if (A.weak) { if (m.fast) return 1; A = T.F[1]; } return dmg(A, G.F[S[d + 4]], m, S[a + 2], S[d + 3], G.hp); };
  const stage = (S, q, b) => { S[q + 2] = Math.max(-4, Math.min(4, S[q + 2] + b[0])); S[q + 3] = Math.max(-4, Math.min(4, S[q + 3] + b[1])); };
  /* a charged attack hits. sd = shield used. log(kind, side, …) only in the shown battle */
  function charged(P, S, s, n, sd, log) {
    const o = 1 - s, a = at(S, s), d = at(S, o), T = P[s][S[B[s]]], G = P[o][S[B[o]]]; let A = T.F[S[a + 4]];
    if (T.k === 1 && !S[a + 4]) { S[a + 4] = 1; A = T.F[1]; if (log) log('form', s, 1); }
    const m = A.c[n]; let x = hits(P, S, s, m), safe = 0; S[a + 1] -= m.e;
    if (sd && S[B[o] + 1] > 0) { S[B[o] + 1]--; safe = 1; x = 1; if (G.k === 1 && S[d + 4]) S[d + 4] = 0; } else if (G.k === 3 && !S[d + 4]) { x = 1; safe = 2; }
    S[d] = Math.max(0, S[d] - x); if (log) log('hit', s, m, x, safe);
    if ((m.bs || m.bo) && (m.bc === 1 || rnd(S) < m.bc)) { if (m.bs) stage(S, a, m.bs); if (m.bo) stage(S, d, m.bo); if (log) log('stage', s, m); }
    if (T.k === 4 && /^(DIVE|SURF)$/.test(m.id)) { if (!S[a + 4]) S[a + 4] = S[a] / T.hp > .5 ? 1 : 2; } else if (T.k === 5) S[a + 4] = 1 - S[a + 4];
    if (G.k === 4 && S[d + 4] && !safe) { const g = G.gulp[S[d + 4]], y = Math.floor(g.p / 100 * T.hp) + 1; S[a] = Math.max(0, S[a] - y); stage(S, a, g.bo); S[d + 4] = 0; if (log) log('gulp', o, g, y); }
    if (safe === 2) { S[d + 4] = 1; stage(S, d, [0, -1]); if (log) log('form', o, 3); }
    if (G.k === 2 && !S[d + 4] && S[d] > 0 && S[d] / G.hp < .5) { S[d + 4] = 1; if (log) log('form', o, 2); }
  }
  function fast(P, S, s, log) {
    const o = 1 - s, a = at(S, s), d = at(S, o), T = P[s][S[B[s]]], G = P[o][S[B[o]]], A = T.F[S[a + 4]], m = A.f, x = hits(P, S, s, m);
    S[a + 1] = Math.min(100, S[a + 1] + (A.weak ? 6 : m.g)); S[d] = Math.max(0, S[d] - x); if (log) log('fast', s, m, x);
    if ((m.bs || m.bo) && (m.bc === 1 || rnd(S) < m.bc)) { if (m.bs) stage(S, a, m.bs); if (m.bo) stage(S, d, m.bo); if (log) log('stage', s, m); }
    if (G.k === 2 && !S[d + 4] && S[d] > 0 && S[d] / G.hp < .5) { S[d + 4] = 1; for (const b of B) if (!S[b + 4]) S[b + 3] = 1; if (log) log('form', o, 2); }
  }
  const enter = (P, S, s, j, log) => { const b = B[s], q = at(S, s), T = P[s][S[b]]; S[q + 2] = S[q + 3] = 0; if (T.k === 1 || T.k === 4 || T.k === 5) S[q + 4] = 0; S[b] = j; S[b + 4] = 0; const n = at(S, s); S[n + 5] = 1; if (P[s][j].k === 3 && S[n + 4]) S[n + 3] = -1; if (log) log('in', s, j); };
  /* one turn = half a second. begin() lets the clocks run, then both sides choose (can() says if they may), then act().
     choices: 0 nothing, 1 fast attack, 2-4 charged attack 1-3, 10-12 switch to Pokémon 1-3. shield(S, side that is hit, attack, damage) -> true = use a shield */
  const begin = S => { S[0]++; for (let s = 0; s < 2; s++) { const b = B[s]; if (S[b + 3] > 0) S[b + 3]--; if (S[b + 2] > 0) S[b + 2]--; } };
  const can = (S, s) => S[B[s] + 3] === 0 && S[at(S, s)] > 0;          // free to act; right after a charged attack only a switch is possible
  const canSw = (S, s, j) => S[B[s] + 2] === 0 && S[B[s]] !== j && S[B[s] + 8 + j * 6] > 0;
  function act(P, S, x, shield, log) {
    const after = S[1], t = S[0]; let used = 0; const swap = s => { S[B[s] + 2] = SW; enter(P, S, s, x[s] - 10, log); };
    for (let s = 0; s < 2; s++) if (x[s] === 1 && !after) { S[B[s] + 4] = t; S[B[s] + 3] = fm(P, S, s).f.d; if (log) log('tap', s); } else if (x[s] > 1 && x[s] < 5 && !after) S[B[s] + 3] = 1;
    if (!after) for (let s = 0; s < 2; s++) if (x[s] >= 10) swap(s);
    const cs = [0, 1].filter(s => x[s] > 1 && x[s] < 5 && !after);
    if (cs.length === 2) { const a = fm(P, S, 0).a, b = fm(P, S, 1).a; if (b > a || (a === b && rnd(S) < .5)) cs.reverse(); }
    for (const s of cs) { const m = fm(P, S, s).c[x[s] - 2]; if (S[at(S, s)] <= 0 || !m || S[at(S, s) + 1] < m.e || S[at(S, 1 - s)] <= 0) continue; const o = 1 - s, sd = S[B[o] + 1] > 0 && shield(S, o, m, hits(P, S, s, m), x[s] - 2); charged(P, S, s, x[s] - 2, sd, log); used++; }
    // fast attacks land when their time is over, or right after a charged attack
    for (const s of S[2] & 1 ? [0, 1] : [1, 0]) { const b = B[s], t0 = S[b + 4]; if (!t0) continue; const m = fm(P, S, s).f; if (t - t0 >= m.d - 1 || (after && t0 < t)) { S[b + 4] = 0; const hp = S[at(S, s)]; if (S[at(S, 1 - s)] > 0 && (hp > 0 || !used)) fast(P, S, s, log); } }
    if (after) for (let s = 0; s < 2; s++) if (x[s] >= 10 && S[at(S, s)] > 0) swap(s);
    S[1] = used ? 1 : 0; if (used) { S[B[0] + 3] = S[B[1] + 3] = 1; for (const b of B) S[b + 2] = Math.max(0, S[b + 2] - CHT * used); }
    let ko = 0; for (let s = 0; s < 2; s++) if (S[at(S, s)] <= 0) { S[B[s] + 5] = 1; ko = 1; if (log) log('ko', s); }
    if (ko) { S[1] = 0; for (const b of B) S[b + 3] = S[b + 4] = 0; const l = left(S, 0), r = left(S, 1); if (!l || !r) S[3] = l ? 1 : r ? 2 : 3; }
    return used;
  }
  const replace = (P, S, s, j, log) => { S[B[s] + 5] = 0; enter(P, S, s, j, log); };
  const api = {init, get D() { return D; }, mi, cpOf, cpmAt, maxLv, stat, ivDef, ranks, make, start, begin, can, canSw, act, replace, left, at, fm, hits, dmg, rnd, B, SW, ef:(t, ty) => ty.reduce((x, d) => x * EF[t][d], 1)};
  return api;
})();
if (typeof module !== 'undefined') module.exports = GOSIM;
