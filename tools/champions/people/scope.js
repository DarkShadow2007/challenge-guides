/* runs inside the simulator (page.js gives it a way in): a real battle's position rebuilt in our engine, and what the learning needs from it */
(() => {
const HX = window.HX = {}; let SLOWOFF = 0; HX.slowOff = v => { SLOWOFF = v; };
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
/* the set a Pokémon most likely had: what was seen in the battle, the rest from the common set that fits it best. T = its team: with a Trick Room user, a slow Pokémon without Speed points in mind */
HX.set = (m, f, T) => {
  if (m.sp) return {m:X.BYK.get(m.mk || m.k), mv:m.mv.map(n => ({n})), nat:m.nat, ev:m.sp.slice(), ab:{n:m.mk ? X.AB[X.BYK.get(m.mk).a[0]].n : m.ab}, i:m.mk ? X.MS[m.mk] : m.it, lv:50}; // whole set known (tournament team sheets)
  const S = HX.sets[m.mk || m.k] || HX.sets[m.k], L = S && (S[f] || S[f === 'd' ? 's' : 'd']) || []; if (!L.length) return null;
  const fit = (q, i) => (m.it && !m.mk && q.it === m.it ? 2 : 0) + m.mv.filter(n => q.mv.includes(n)).length * .7 + (m.ab && !m.mk && q.ab === m.ab ? .5 : 0) - i * .4, q = L.reduce((b, x, i) => fit(x, i) > fit(L[b], b) ? i : b, 0), z = L[q];
  const mm = X.BYK.get(m.mk || m.k), ab = m.mk ? X.AB[mm.a[0]].n : m.ab || z.ab; let nat = z.nat, ev = z.sp.slice();
  if (T && !SLOWOFF && T.some(x => x.mv.includes('Trick Room')) && mm.s[5] <= 70) { if (ev[5] > 2) { ev[0] = Math.min(32, ev[0] + ev[5]); ev[5] = 0; } nat = {Adamant:'Brave', Jolly:'Brave', Modest:'Quiet', Timid:'Quiet', Bold:'Relaxed', Impish:'Relaxed', Calm:'Sassy', Careful:'Sassy'}[nat] || nat; }
  return {m:mm, mv:[...new Set([...m.mv, ...z.mv])].slice(0, 4).map(n => ({n})), nat, ev, ab:{n:ab}, i:m.mk ? X.MS[m.mk] : m.it || z.it, lv:50};
};
HX.build = (g, t) => {
  const f = g.f, T = g.T[t]; if (!g._v) g._v = g.S.map(s => s.map(m => HX.set(m, f, s))); if (g._v.flat().some(v => !v || v.mv.length < 1)) return null;
  const sides = [0, 1].map(s => { const Q = T.s[s], ms = T.s[s].m.map((q, i) => { const v = g._v[s][i], m = mkP(v, 50); m.side = s; m.hp = q[0] <= 0 ? 0 : Math.max(1, Math.round(m.max * q[0] / 100)); m.s = q[1]; m.b = q[2].match(/-?\d/g).map(Number); m.protN = q[5] ? 1 : 0; if (q[6]) m.sub = Math.floor(m.max / 4); m.fresh = q[8] ? 1 : 0; if (q[4]) { m.it = ''; } if (q[7] && m.it.startsWith('Choice') && m.mv.some(x => x.k === q[7])) m.lock = q[7]; if (q[7]) m.lastMv = m.mv.find(x => x.k === q[7]) || null; return m; });
    /* those not seen yet: only as many as really came later (both players know how many, not who) */
    for (let i = ms.length; i < g.S[s].length; i++) { const m = mkP(g._v[s][i], 50); m.side = s; m.un = 1; ms.push(m); }
    const sd = side(ms); sd.act = Q.a.slice(0, f === 'd' ? 2 : 1).filter(i => i != null); sd.a = sd.act[0]; sd.tw = Q.tw; Object.assign(sd.haz, Q.hz); sd.scr = {reflect:Q.ref, lightscreen:Q.ls, auroraveil:Q.av}; if (g.S[s].some((m, i) => m.mk)) sd.mega = 1; return sd; });
  B = {sides, fmt:f, wx:T.fd.wx, wxT:T.fd.wx ? T.fd.wt || 1 : 0, ter:T.fd.ter, terT:T.fd.ter ? T.fd.et || 1 : 0, tr:T.fd.tr, turn:T.t, log:[], quiet:1, autoP:1, over:0, win:0, fb:{}, opp:0, rec:[], reps:[], luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, hazD:0, used:new Set(), actor:-1, pMiss:0, pFail:0, fUsed:null, lead:0, firsts:[], review:null, dmv:{}, smv:{}};
  fabSet(); return B;
};

/* all choices of the Pokémon in this slot, as the engine lists them, with the engine's own points */
HX.cands = (s, slot) => {
  const sd = B.sides[s], M = multi(), A = M ? sd.mons[sd.act[slot]] : act(s), L = [];
  if (M) { const all = []; masked(1 - s, () => chooseAIm(s, all)); for (const x of all[slot] || []) L.push({mv:x.mv, tg:x.tg, v:x.v}); }
  else { const D = act(1 - s); for (const mv of usable(A)) L.push({mv, tg:D, v:score(A, D, mv)}); }
  for (const i of benchV(s, M ? slot : null)) L.push({sw:i});
  return {A, L};
};
/* rows for the training: situation, choices, which one the player took */
HX.pol = (g, t) => {
  const out = []; if (!HX.build(g, t)) return out; const keep = RNG, RNG0 = Math.random; RNG = () => .5;
  try { for (const s of [0, 1]) { const first = RNG0() < .5 ? 0 : 1; g.T[t].c[s].forEach((c, k) => {
    if (!c) return; const sd = B.sides[s], A = sd.mons[sd.act[k]]; if (!A || A.hp <= 0) return; const {L} = HX.cands(s, k); if (L.length < 2) return; EMC = new Map(); const q = g.T[t].c[s][1 - k], pm = multi() && k !== first && sd.mons[sd.act[1 - k]], pv = q && pm && pm.hp > 0 && (q.w != null ? {m:pm, sw:q.w} : {m:pm, mv:pm.mv.find(x => x.k === q.m), tg:q.t ? B.sides[q.t[0]].mons[q.t[1]] : null}); PMATE = pv && (pv.sw != null || pv.mv) ? pv : null;
    const fo = B.sides[1 - s].mons; let j = L.findIndex(o => c.w != null ? o.sw === c.w : o.mv && o.mv.k === c.m && (!c.t || c.t[0] === s || !o.tg || spreadMv(o.mv) || !targetsFoe(o.mv) || fo.indexOf(o.tg) === c.t[1])); if (j < 0) return;
    const C = polCtx(s, A), best = Math.max(...L.filter(o => o.mv).map(o => o.v)), eng = L.findIndex(o => o.mv && o.v === best);
    out.push([j, eng, C.v, L.map(o => polCand(s, A, C, o, best).concat(polCtx2(s), polCand2(s, A, C, o), polCand3(o, C)))]); EMC = null; PMATE = null;
  }); } } finally { RNG = keep; EMC = null; PMATE = null; }
  return out;
};

/* ---- getting better by playing itself (rl.js): real match-ups from the battles, both sides choose by chance as the network rates them; choices that led
   to a better position than expected become likelier. A pull towards how people play keeps it human ---- */
HX.battle = (V0, V1, F) => { SFMT = F; LVL = 50; OPP = 0; X.foeLead = null; const f = v => ({m:v.m, n:v.m.n, lv:50, ab:v.ab.n, it:v.i, mv:v.mv.map(x => x.n), nat:v.nat, ev:v.ev, iv:null, t:v.m.t}); X.bossFoes = () => V1.map(f); newBattleS(1, 1, V0, F === 'd' ? [0, 1] : 0); };
/* Boundless Black 2: a boss battle with the guide's own tested team, cut to n Pokemon so that it is not won anyway */
HX.boss = async (g, F, n) => { const T = SIMX._test; T.setOpp(g.b, g.v); T.setFmt(F); await T.newBattle(1, 1, g.main ? g.sets.slice().sort(() => Math.random() - .5).slice(0, Math.max(n, g.sets.length - 1)) : g.sets.slice(0, F === 'd' ? Math.max(3, n) : n)); if (!B) throw new Error('no battle'); };
HX.bossList = async F => { const tt = await (await fetch('tested.json')).json(); return Object.keys(tt.T).filter(k => (tt.T[k].fmt || 's') === 's' || F === 'd').map(k => { const [b, v] = k.split(':').map(Number); return {b, v, sets:tt.T[k].sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1}))}; }); };
const sg = x => 1 / (1 + Math.exp(-x));
/* does a team (sets) have this plan? rain, sun, tr (Trick Room), sand, psychic; "a,b" = one of them */
HX.PL = {rain:[['drizzle'], ['raindance']], sun:[['drought', 'orichalcumpulse'], ['sunnyday']], sand:[['sandstream'], ['sandstorm']], psychic:[['psychicsurge'], ['psychicterrain']], tr:[[], ['trickroom']]};
/* all = every team; norm = the teams that play with the normal network (fldPlan in sim.js) */
HX.plan = (S, w) => w.split(',').some(k => { if (k === 'all') return S.length > 0; if (k === 'norm') { const q = z => HX.plan(S, z); return S.length > 0 && (q('rain,sun') ? q('tr') : !q('psychic,tr,sand')); } const [a, m] = HX.PL[k]; return S.some(x => { const M = x.m, ab = M && M.tag ? M.a.map(i => X.AB[i] && X.norm(X.AB[i].n)) : []; return a.includes(X.norm(x.ab.n)) || ab.some(q => a.includes(q)) || (x.mv || []).some(z => m.includes(X.norm(z.n))); }); });
/* main games: the team of one big battle against another one of about the same point in the story (its level) */
HX.mainList = () => { const D = X.BOSS.map ? Array.from({length:X.BOSS.length}, (_, i) => i).map(i => ({i, F:X.bossFoes(i, 0)})).filter(d => d.F.length > 1 && d.F.every(f => f.m && f.mv.length)) : [], o = [];
  D.forEach((a, x) => { for (let y = Math.max(0, x - 5); y <= x + 5; y++) { const f = D[y]; if (!f || y === x || Math.abs(a.F.length - f.F.length) > 1) continue; const lv = Math.max(...f.F.map(q => q.lv)); o.push({b:f.i, v:0, main:1, sets:a.F.map(v => ({m:v.m, mv:v.mv.map(m => ({n:(X.MV[m] || {}).n || m})), nat:'', ev:v.ev || null, ab:{n:v.ab || ''}, i:v.it || '', iv:v.iv, lv, r:[], role:'', tested:1}))}); } }); return o; };
HX.rl = async (w, wh, G, o) => {
  const F = o.F, N = {w}, H = {w:wh}, gr = w.map(a => new Float64Array(a.length)), st = {n:0, dec:0, w0:0, nb:0, wb:0, k:0, kn:0, vl:0}, m1 = w[1].length, m2 = w[3].length; if (!o.fx) NET = {[F]:N};
  const back = (x, c) => { const n = x.length, a = new Float64Array(m1), b = new Float64Array(m2); for (let j = 0; j < m1; j++) { let t = w[1][j]; for (let i = 0; i < n; i++) if (x[i]) t += x[i] * w[0][i * m1 + j]; a[j] = t > 0 ? t : 0; } for (let j = 0; j < m2; j++) { let t = w[3][j]; for (let i = 0; i < m1; i++) if (a[i]) t += a[i] * w[2][i * m2 + j]; b[j] = t > 0 ? t : 0; }
    gr[5][0] += c; const db = new Float64Array(m2), da = new Float64Array(m1); for (let j = 0; j < m2; j++) { gr[4][j] += c * b[j]; if (b[j] > 0) { db[j] = c * w[4][j]; gr[3][j] += db[j]; } }
    for (let i = 0; i < m1; i++) { let t = 0; for (let j = 0; j < m2; j++) if (db[j]) { t += db[j] * w[2][i * m2 + j]; gr[2][i * m2 + j] += db[j] * a[i]; } if (a[i] > 0) { da[i] = t; gr[1][i] += t; } } for (let i = 0; i < n; i++) if (x[i]) for (let j = 0; j < m1; j++) if (da[j]) gr[0][i * m1 + j] += da[j] * x[i]; };
  for (const g of G) {
    if (!o.bb2) { if (!g._v) g._v = g.S.map(s => s.map(m => HX.set(m, F, s))); if (g._v.flat().some(v => !v || !v.mv.length) || g.S.some(s => s.length < (F === 'd' ? 3 : 2))) continue; }
    const fs = o.fx && [0, 1].filter(s => HX.plan(o.bb2 ? s ? [] : g.sets : g._v[s], o.fx)); if (fs && !fs.length) continue; const vsOld = o.fx || o.bb2 || Math.random() < o.old, me = o.fx ? fs[Math.random() * fs.length | 0] : o.bb2 ? 0 : Math.random() < .5 ? 0 : 1, rec = [[], []], val = [[], []];
    const alt = o.fx && !o.bb2 && Math.random() < (o.alt || 0); /* some battles against an AI without networks, or it only learns to beat itself */
    if (o.fx) { /* the other side: the networks on the site, or (half the time, if it is such a team too) the one in training */ const ot = !alt && Math.random() < .5 && fs.length > 1 ? N : null; PNP.n = me ? [ot, N] : [N, ot]; PNP.rs = me; } AIV = o.bb2 ? [3839, 255] : alt ? (me ? [1791, 3839] : [3839, 1791]) : o.fx ? [3839, 3839] : vsOld ? (me ? [1791, 3839] : [3839, 1791]) : [3839, 3839];
    PNP.rec = (s, M, p) => { let r = Math.random(), i = 0; while (i < p.length - 1 && (r -= p[i]) > 0) i++; const V = val[s]; if (!V.length || V[V.length - 1][0] !== B.turn) V.push([B.turn, sg(o.k * (() => { const q = winVal(s); return q == null ? posVal(s) : Math.log(Math.max(.003, q) / Math.max(.003, 1 - q)); })())]); rec[s].push([V.length - 1, p, i]); return M[i]; };
    try { if (o.bb2) await HX.boss(g, F, 2 + (Math.random() * 5 | 0)); else HX.battle(g._v[0], g._v[1], F); let t = 0; while (!B.over && t++ < 100) await doTurn(chooseAI(0)); } catch (e) { console.log('rl', e.message); continue; }
    if (!B.over) continue; st.n++; st.w0 += B.win ? 1 : 0; if (vsOld) { st.nb++; st.wb += (B.win ? 0 : 1) === me ? 1 : 0; }
    for (const s of [0, 1]) { if (vsOld && s !== me) continue; const V = val[s].map(x => x[1]), R = (B.win ? 0 : 1) === s ? 1 : 0, adv = new Array(V.length); let q = 0; for (let i = V.length - 1; i >= 0; i--) { const nx = i + 1 < V.length ? V[i + 1] : R; q = nx - V[i] + .9 * q; adv[i] = q; st.vl -= Math.log(Math.max(1e-6, R ? V[i] : 1 - V[i])); st.kn++; const pv = Math.log(V[i] / (1 - V[i] + 1e-12)) / o.k; if (isFinite(pv)) st.k += (R - V[i]) * pv; }
      for (const [ti, p, i] of rec[s]) { const z = p.X.map(x => netRun(H, x)), mx = Math.max(...z), e = z.map(v => Math.exp(v - mx)), t = e.reduce((a, b) => a + b, 0); st.dec++; for (let c = 0; c < p.length; c++) { const co = adv[ti] * ((c === i ? 1 : 0) - p[c]) + o.pull * (e[c] / t - p[c]); if (Math.abs(co) > 1e-5) back(p.X[c], co); } } }
  }
  PNP.rec = null; PNP.rs = PNP.n = null; B = null; return {g:gr.map(a => Array.from(a)), st};
};
/* what planning ahead picks, as rows for the training of the move-choice network (think_rec.js): the quick AI learns to play like the slow one */
HX.thinkRec = async (G, F, w) => {
  const out = [], r3 = a => a.map(x => Math.round(x * 1000) / 1000); AIV = [3839, 3839]; PLN.all = 1; if (w) NET = Object.assign({}, NET, {[F]:w});
  const row = (s, k, a, ot, id) => { const sd = B.sides[s], A = multi() ? sd.mons[sd.act[k]] : act(s); if (!a || !A || A.hp <= 0 || A.rech || A.chg) return; const {L} = HX.cands(s, k); if (L.length < 2) return;
    const j = L.findIndex(o => a.type === 'switch' ? o.sw === a.to : o.mv === a.mv && (!multi() || !a.tg || !o.tg || spreadMv(o.mv) || !targetsFoe(o.mv) && !o.mv.c || o.tg === a.tg)); if (j < 0) return;
    EMC = new Map(); try { if (ot) { const m = sd.mons[sd.act[1 - k]]; PMATE = m && m.hp > 0 ? ot.type === 'switch' ? {m, sw:ot.to} : {m, mv:ot.mv, tg:ot.tg} : null; } const C = polCtx(s, A), best = Math.max(...L.filter(o => o.mv).map(o => o.v)), eng = L.findIndex(o => o.mv && o.v === best); out.push(JSON.stringify([id, 0, j, eng, r3(C.v), L.map(o => r3(polCand(s, A, C, o, best).concat(polCtx2(s), polCand2(s, A, C, o), polCand3(o, C))))])); } finally { EMC = null; PMATE = null; } };
  for (const g of G) { try { const V = g.S.map(s => s.map(m => HX.set(m, F, s))); if (V.flat().some(v => !v || !v.mv.length) || V.some(s => s.length < (F === 'd' ? 3 : 2))) continue; HX.battle(V[0], V[1], F); let t = 0;
    while (!B.over && t++ < 40) { const a = await think0(0), f = await think0(1), keep = RNG; RNG = () => .5; try { for (const [s, x] of [[0, a], [1, f]]) if (multi()) { const L = [].concat(x), one = Math.random() < .5 ? 0 : 1; L.forEach((y, k) => row(s, k, y, k === one && L.length > 1 ? L[1 - k] : null, g.id)); } else row(s, 0, [].concat(x)[0], null, g.id); } finally { RNG = keep; }
      /* now and then the quick choice is played instead, so that it also sees positions a plan would avoid */
      PFO = actIx(Math.random() < .15 ? chooseAI(1) : f); await doTurn(Math.random() < .15 ? chooseAI(0) : a); PFO = null; }
  } catch (e) { console.log('thinkRec', e.message); PFO = null; EMC = null; } }
  B = null; PLN.all = 0; return out;
};
/* positions of whole battles and who won, for the network that says who is ahead (val_rec.js). Small random changes of the choices, so that it sees more than its own habits */
HX.valRec = async (G, F) => {
  const out = [], T = SIMX._test; T.poolOff(); if (G === 'main') { const L = HX.ml = HX.ml || HX.mainList(); G = Array.from({length:120}, () => L[Math.random() * L.length | 0]); } if (!G) { const L = HX.bl = HX.bl || await HX.bossList(F); G = Array.from({length:120}, () => L[Math.random() * L.length | 0]); } T.setAI(3839, RU.foeDSW ? 3839 : 255);
  const r3 = v => v.map(a => Math.round(a * 1000) / 1000);
  for (const g of G) { try {
    if (g.S) { const V = g.S.map(s => s.map(m => HX.set(m, F, s))); if (V.flat().some(v => !v || !v.mv.length) || V.some(s => s.length < (F === 'd' ? 3 : 2))) continue; HX.battle(V[0], V[1], F); } else await HX.boss(g, F, 2 + (Math.random() * 5 | 0));
    const P = []; let t = 0; while (!B.over && t++ < 100) { if (t > 1 || Math.random() < .5) P.push([...valX().map(r3), Math.round(posVal(0) * 100) / 100]); const b = PNP.b; PNP.b = Math.random() < .25 ? .15 : .7; const a = chooseAI(0); PNP.b = b; await doTurn(a); }
    if (B.over) out.push([B.win ? 1 : 0, P]);
  } catch (e) { console.log('valRec', e.message); } }
  B = null; return out;
};
})();
