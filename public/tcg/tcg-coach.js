/* What the battle engine can tell you besides the battle itself: review of a finished battle, test of your deck against the top 10, better cards for your deck. All numbers come from battles the computer plays on this device. */
'use strict';
const COACH = window.COACH = (() => {
  const pc = x => Math.round(x * 100), se = (w, n) => Math.sqrt(Math.max(.02, w * (1 - w)) / Math.max(1, n));
  /* ---------- review of a battle: every own decision again, with fresh battles from that moment on ---------- */
  let V = null, vr = 0;
  const same = a => JSON.stringify(a);
  async function review(g, H) {
    const r = ++vr, n = H.length, E = PLAY.engine(g); V = {i: 0, n, g, L: null, C: [], ...PLAY.info()}; const ms = g === 'real' ? 450 : 250, D = [], live = () => r === vr && V;
    await Promise.all(H.map(async (h, i) => { const L = await PLAY.ask({g, S: h.S, ms}); if (!live()) return; V.i++; if (L && L.length > 1) { const m = L.find(x => same(x.A) === same(h.a)), b = L.filter(x => x.n >= Math.max(...L.map(y => y.n)) * .3).sort((x, y) => y.w - x.w)[0]; D.push({i, h, b, m, /* the planner looks at weak moves only a few times: their value counts less surely */ d: m ? b.w - m.w - .7 * se(m.w, m.n) : 0, w: b.w}); } if (V.i % 4 === 0 || V.i === n) box2(); }));
    if (!live()) return; const T = {}; D.sort((a, b) => a.i - b.i).forEach(x => { T[x.h.t] = T[x.h.t] ?? x.w; }); V.C = Object.entries(T).map(([a, w]) => [+a, PLAY.real(w)]);
    // the biggest differences once more with new battles, only your move against the better one: the first look overrates the best move
    const K1 = D.filter(x => x.m && x.d > .01 && same(x.b.A) !== same(x.h.a)).sort((a, b) => b.d - a.d).slice(0, 9), rep = PLAY.workers() * 2; V.i = 0; V.n = K1.length * rep;
    await Promise.all(K1.map(async x => { const R = await Promise.all(Array.from({length: rep}, () => PLAY.ask({g, S: x.h.S, ms: g === 'real' ? 900 : 450, only: [x.h.a, x.b.A]}).then(q => { if (live()) { V.i++; box2(); } return q; }))); const M = PLAY.merge(R.filter(Boolean)), a = M.find(y => same(y.A) === same(x.h.a)), b = M.find(y => same(y.A) === same(x.b.A)); if (!a || !b) return; x.a2 = a; x.b2 = b; x.d2 = b.w - a.w; x.s2 = Math.hypot(se(a.w, a.n), se(b.w, b.n)); }));
    if (!live()) return; const seen = new Set(); V.L = K1.filter(x => x.d2 > .05 && x.d2 > 2 * x.s2).sort((a, b) => b.d2 - a.d2).filter(x => !seen.has(x.h.t) && seen.add(x.h.t)).slice(0, 3).map(x => ({t: x.h.t, a: x.h.a, b: x.b.A, S: x.h.S, wa: PLAY.real(x.a2.w), wb: PLAY.real(x.b2.w)})).filter(x => x.wb - x.wa > 3 && PLAY.past(x.S, x.a) !== PLAY.past(x.S, x.b)).sort((a, b) => b.wb - b.wa - a.wb + a.wa); if (window.MINE) MINE.mist(g, V.L); if (window.PUZ && V.L.length) PUZ.keep(g, V.L, V.me, V.foe, V.lost); box2();
  }
  const box2 = () => { const e = document.querySelector('#rv'); if (e) e.innerHTML = inner(); };
  function curve(C) { if (C.length < 3) return ''; const x = i => 6 + i / (C.length - 1) * 288, y = w => 64 - w / 100 * 58; return `<svg viewBox="0 0 300 70" style="width:100%" role="img" aria-label="${esc(t('rvCur'))}: ${C.map(c => c[1] + '%').join(', ')}"><line x1="6" x2="294" y1="35" y2="35" stroke="currentColor" opacity=".25" stroke-dasharray="4 4"/><polyline fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round" points="${C.map((c, i) => x(i) + ',' + y(c[1])).join(' ')}"/>${C.map((c, i) => `<circle cx="${x(i)}" cy="${y(c[1])}" r="3.2" fill="var(--ac)"/>`).join('')}</svg><p class="mu sm" style="margin:0">${t('rvCur')}: ${C[0][1]}% → ${C[C.length - 1][1]}%</p>`; }
  function inner() {
    if (!V) return ''; const bar = `<div class="pb"><i style="width:${V.n ? V.i / V.n * 100 : 0}%"></i></div>`; let s = `<h2>🔍 ${t('rvT')}</h2>`;
    if (!V.L) return s + `<p class="mu sm" style="margin:0">${t(V.C.length ? 'rvChk' : 'rvRun')}</p>${bar}`;
    s += V.L.length ? V.L.map(x => `<div class="w"><b>${t('rvTurn', x.t)}</b> · <b>−${Math.max(1, x.wb - x.wa)}%</b><br><span class="sm">${t('rvYou')}: ${PLAY.past(x.S, x.a)}<br>${t('rvBet')}: <b>${PLAY.past(x.S, x.b)}</b></span><br><span class="mu sm">${t('rvW', x.wa, x.wb)}</span></div>`).join('') : `<p class="w g sm">${t('rvNo')}</p>`;
    return s + (V.L.some(x => x.wb - x.wa >= 7 && x.wb >= 12) && !PLAY.pz() ? `<a class="btn" href="#${G}/puzzle">🧩 ${t('puTry')}</a>` : '') + curve(V.C) + `<p class="mu sm" style="margin:0">${t('rvP')}</p>`;
  }
  /* ---------- your deck against the top 10 ---------- */
  let L = null, lr = 0, AI = null;
  const lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x)), listK = x => G + x.id + '|' + Object.entries(x.c).sort().join(';');
  const funcs = c => Object.entries(c).flatMap(([k, n]) => { const i = idx(k); return i == null ? [] : Array(n).fill(X().c[i][2]); }), count = l => { const n = new Map(); l.forEach(f => n.set(f, (n.get(f) || 0) + 1)); return n; };
  const deck = (E, l, e) => ({l, e: E.energy ? e || E.energy(l) : ''});
  async function begin(x, kind) {
    const g = G, r = ++lr; PLAY.drop(); L = {k: listK(x), kind, i: 0, n: 1, id: x.id}; lab(); await PLAY.load(g); if (r !== lr) return null; const E = PLAY.engine(g), l = funcs(x.c); if (!l.some(f => { const c = E.card(f); return !c.k && !c.st; })) { L = {k: L.k, err: 1}; lab(); return null; }
    return {r, ...await setup(g, E, l), on: () => r === lr};
  }
  // everything needed to test a list: the top 10, and the top deck it is closest to
  async function setup(g, E, l) {
    if (!AI) AI = await get('ai.json'); const m = X().m.d, F = m.map(d => ({d, l: d[8].flatMap(([k, n]) => { const i = idx(k); return i == null ? [] : Array(n).fill(X().c[i][2]); })})).filter(y => y.l.length === RULE[g].size), me = count(l); let near = null, ov = 0; F.forEach((y, j) => { let s = 0; for (const [f, n] of count(y.l)) s += Math.min(n, me.get(f) || 0); s /= RULE[g].size; if (s > ov) { ov = s; near = y; } });
    return {g, E, l, me: deck(E, l, ''), foes: F.slice(0, 10).map(y => ({...y, k: deck(E, y.l, y.d[12])})), near, ov, bad: [...new Set(l)].filter(f => { const w = E.card(f).why; return Array.isArray(w) ? w.length : w; })};
  }
  const add = (T, R) => { if (R) R.forEach((q, j) => { T[j][0] += q[0]; T[j][1] += q[1]; }); return T; };
  async function test(x) {
    const c = await begin(x, 'test'); if (!c) return; const {g, foes, on} = c, real = g === 'real', T = foes.map(() => [0, 0]), jobs = real ? 60 : 45; L.n = jobs; L.bad = c.bad;
    await Promise.all(Array.from({length: jobs}, () => PLAY.ask({g, vs: foes.map(y => y.k), me: c.me, n: real ? 100 : 200, ms: 800}).then(R => { if (!on()) return; add(T, R); L.i++; lab(); }))); if (!on()) return; const z = rate(c, T); Object.assign(L, z); L.games = T.reduce((a, q) => a + q[1], 0); L.near = c.near && c.ov >= .5 ? [c.near.d, c.ov] : null; L.done = 1; lab();
  }
  // the computer plays some decks better than others; ai.json knows how far off it is for the top decks
  function rate(c, T) {
    const g = c.g, foes = c.foes, A1 = AI[g], n0 = c.near && c.near.d[0], w = Math.max(0, Math.min(1, (c.ov - .35) / .35)), i0 = A1.ids.indexOf(n0);
    const rows = foes.map((y, j) => { const [a, n] = T[j], u = lg((a + 1) / (n + 2)), jj = A1.ids.indexOf(y.d[0]), bj = A1.b[jj] ?? 0; let v = .7 * u; /* a few changed cards: the difference to the usual list, less so the smaller and noisier it is */ if (i0 >= 0 && jj >= 0 && w) { const base = i0 === jj ? 0 : A1.l[i0][jj]; const pv = ((1 - c.ov) * 3) ** 2, z = pv / (pv + 4.2 / n + .02); v = w * (A1.k * base - (i0 === jj ? 0 : A1.b[i0] - bj) + (u - base) * z) + (1 - w) * v; } return {d: y.d, p: sg(v), n}; });
    const s = rows.reduce((a, y) => a + y.d[3], 0); return {rows, p: rows.reduce((a, y) => a + y.p * y.d[3], 0) / s, e: Math.round(A1.e)};
  }
  /* ---------- better cards: swap one card, play, keep what wins more ---------- */
  const okDeck = (E, m) => { for (const [f, n] of m) { const c = E.card(f); if (n && !c.k && c.st) { let h = 0; for (const [g, q] of m) if (q && E.card(g).n === c.from) h = 1; if (!h && !(c.st === 2 && [...m].some(([g, q]) => q && E.card(g).tr && E.card(g).tr.candy))) return false; } } return true; };
  async function better(x) {
    const c = await begin(x, 'better'); if (!c) return; const {g, E, on, foes} = c, real = g === 'real', F1 = X().f, me = count(c.l), byN = {}; for (const [f, n] of me) byN[F1[f][0]] = (byN[F1[f][0]] || 0) + n; const W = foes.map(y => y.d[3]), use = new Map(); L.bad = c.bad;
    // the computer plays some cards badly, so real lists have a say: what nearly every list of this deck plays stays in, and new cards must be played by at least some of them
    const lk = c.near && c.ov >= .35, U1 = new Map(); if (lk) c.near.d[9].forEach(([k, p, a]) => { const i = idx(k); if (i != null) { use.set(X().c[i][2], p / 100 * a); U1.set(X().c[i][2], [p, a]); } }); const keep = o => { const u = U1.get(o); return !!u && u[0] >= 85 && me.get(o) <= Math.round(u[1]); }, seenIn = f => { const u = U1.get(f); return !!u && u[0] >= 4 && (me.get(f) || 0) < Math.ceil(u[1] - .1); }; L.lk = lk ? c.near.d : null;
    const ace = [...me.keys()].some(f => F1[f][9] === 'ACE SPEC'), P1 = F1.map((_, f) => f).filter(f => F1[f][1] === 1).sort((a, b) => X().pop[b] - X().pop[a]).slice(0, 18), In = [...new Set([...use.keys(), ...(lk ? [] : P1), ...me.keys()])], lim = f => basicE(F1[f]) ? 60 : RULE[g].max;
    const okIn = f => { const y = E.card(f), w = y.why, n = byN[F1[f][0]] || 0; return !(Array.isArray(w) ? w.length : w) && (!lk || seenIn(f)) && n < lim(f) && (g !== 'real' || F1[f][10] || basicE(F1[f])) && !(F1[f][9] === 'ACE SPEC' && ace) && (!L.own || have(f) > (me.get(f) || 0)) && (y.k !== 2 || me.has(f) || use.has(f)); }; L.own = B.lo && hasCol();
    const C = []; for (const f of In) if (okIn(f)) for (const o of me.keys()) if (o !== f && !keep(o)) { const m = new Map(me); m.set(f, (m.get(f) || 0) + 1); m.set(o, m.get(o) - 1); if (!okDeck(E, m)) continue; const z = q => (use.get(q) || 0) - (me.get(q) || 0); C.push({f, o, s: Math.min(1.2, Math.max(-1, z(f))) - Math.min(1.2, Math.max(-1, z(o))) + Math.random() * .9}); }
    C.sort((a, b) => b.s - a.s); const N1 = {}, pool = C.filter(y => { const a = N1['i' + y.f] = (N1['i' + y.f] || 0) + 1, b = N1['o' + y.o] = (N1['o' + y.o] || 0) + 1; return a <= 4 && b <= 6; }).slice(0, 48); if (!pool.length) { L.tried = 0; L.done = 1; return lab(); }
    const list = S => { const m = new Map(me); S.forEach(({f, o}) => { m.set(f, (m.get(f) || 0) + 1); m.set(o, m.get(o) - 1); }); return [...m].flatMap(([f, n]) => n > 0 ? Array(n).fill(f) : []); }, sl = real ? 60 : 200;
    const mk = S => ({S, k: deck(E, list(S), ''), w: 0, n: 0}), play = async (V1, n) => { await Promise.all(V1.flatMap(v => Array.from({length: Math.ceil(n / sl)}, () => PLAY.ask({g, vs: foes.map(y => y.k), W, me: v.k, n: sl, ms: 4000}).then(R => { if (!on()) return; if (R) R.forEach(q => { v.w += q[0]; v.n += q[1]; }); L.i++; lab(); })))); return on(); };
    const q = real ? 1 : 3, r1 = 60 * q, r2 = 180 * q, r3 = 480 * q, r4 = 3000 * (real ? 1 : 2), jb = (a, b) => a * Math.ceil(b / sl); L.n = jb(pool.length, r1) + jb(Math.min(14, pool.length), r2) + jb(Math.min(6, pool.length), r3) + jb(2, r4); const top = V1 => V1.sort((a, b) => b.w / b.n - a.w / a.n);
    let Z = pool.map(y => mk([y])); if (!await play(Z, r1)) return; Z = top(Z).slice(0, 14); if (!await play(Z, r2)) return; Z = top(Z).slice(0, 4);
    // the best swaps also together, when they don't touch the same cards
    const two = Z.flatMap((a, i) => Z.slice(i + 1).map(b => [a.S[0], b.S[0]])).filter(([a, b]) => a.f !== b.f && a.o !== b.f && a.f !== b.o && (a.o !== b.o || me.get(a.o) > 1) && F1[a.f][0] !== F1[b.f][0] && !(F1[a.f][9] === 'ACE SPEC' && F1[b.f][9] === 'ACE SPEC')).slice(0, 2).map(mk).filter(v => okDeck(E, count(v.k.l)));
    Z.push(...two); if (!await play(Z, r3)) return; Z = top(Z); const b0 = mk([]), b1 = mk(Z[0].S); if (!await play([b0, b1], r4)) return;  // fresh battles for the winner: the ones before chose it, so they flatter it
    const a = b0.w / b0.n, b = b1.w / b1.n, sd = Math.hypot(se(a, b0.n), se(b, b1.n)); L.tried = pool.length; L.a = a; L.b = b; L.games = b1.n; L.S = b - a > 1.8 * sd && b - a > .01 ? b1.S : null; L.done = 1; lab();
  }
  const rowC = ({f, o}) => `<div class="o"><span style="display:flex;gap:8px;align-items:center"><b style="color:var(--no)">−1</b>${K(X().best[o])}${esc(nm(X().f[o][0]))}</span></div><div class="o" style="border:0"><span style="display:flex;gap:8px;align-items:center"><b style="color:var(--ok)">+1</b>${K(X().best[f])}${esc(nm(X().f[f][0]))}</span></div>`;
  function labIn(x) {
    const cur = L && L.k === listK(x) ? L : null, run = cur && !cur.done && !cur.err; const lkT = cur && cur.lk ? ' ' + t('lbKeep', esc(dn(cur.lk))) : ''; let s = `<h2>🧪 ${t('lbT')}</h2><p class="mu sm">${t('lbP')}</p>`; if (cur && cur.err) s += `<p class="w sm">${t('lbErr')}</p>`;
    if (run) return s + `<p class="sm">${t(cur.kind === 'test' ? 'lbRunT' : 'lbRunB')}</p><div class="pb"><i style="width:${Math.min(100, cur.i / cur.n * 100)}%"></i></div><button data-a="lbStop">${t('lbStop')}</button>`;
    if (cur && cur.bad && cur.bad.length) s += `<p class="w sm">${t('plBadR', cur.bad.map(f => esc(nm(X().f[f][0]))).join(', '))}</p>`;
    if (cur && cur.done && cur.kind === 'test') s += `<p><span class="big">${pc(cur.p)}%</span> ${t('lbAll')}</p>${cur.near ? `<p class="mu sm">${t('lbNear', esc(dn(cur.near[0])), pc(cur.near[1]))}</p>` : `<p class="w sm">${t('lbNew')}</p>`}${cur.rows.map(y => { const p = pc(y.p); return `<div class="o"><a href="#${G}/deck/${encodeURIComponent(y.d[0])}">${p >= 55 ? '👍' : p <= 45 ? '⚠️' : '⚖️'} ${esc(dn(y.d))}</a><b>${p}%</b></div>`; }).join('')}<p class="mu sm">${t('lbNote', cur.games.toLocaleString(LANG), cur.e)}</p>`;
    if (cur && cur.done && cur.kind === 'better') s += cur.S ? `<p class="w g">${t('lbYes', pc(cur.a), pc(cur.b))}</p>${cur.S.map(rowC).join('')}<p class="mu sm">${t('lbNote2', cur.tried, cur.games.toLocaleString(LANG))}${lkT}</p><button class="pri" data-a="lbUse">🧩 ${t('lbUse')}</button>` : `<p class="w g sm">${cur.tried ? t('lbNone', cur.tried) + lkT : t('lbZero')}</p>`;
    return s + `<div class="bar"><button ${cur && cur.kind === 'test' && cur.done ? '' : 'class="pri"'} data-a="lbTest">🏆 ${t('lbB1')}</button><button data-a="lbBet">🔧 ${t('lbB2')}</button></div>${hasCol() ? `<label class="sm"><input type="checkbox" id="lbo" ${B.lo ? 'checked' : ''}> ${t('lbOwn')}</label>` : ''}`;
  }
  const lab = () => { const e = document.querySelector('#lab'), x = A.cur(); if (e && x) e.innerHTML = labIn(x); };
  Object.assign(A, {
    lbTest() { const x = A.cur(); if (x) test(x); }, lbBet() { const x = A.cur(); if (x) better(x); }, lbStop() { lr++; PLAY.drop(); L = null; lab(); },
    lbUse() { const x = A.cur(); if (!x || !L || !L.S) return; const c = {...x.c}; L.S.forEach(({f, o}) => { const k = Object.keys(c).find(q => X().c[idx(q)][2] === o); if (k && !--c[k]) delete c[k]; const z = Object.keys(c).find(q => X().c[idx(q)][2] === f) || X().key[X().best[f]]; c[z] = (c[z] || 0) + 1; }); newDeck((x.n.replace(/ \+$/, '') + ' +').slice(0, 60), c); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'lbo') B.lo = e.target.checked; });
  addEventListener('hashchange', () => { if (L && !L.done && !/\/edit\//.test(location.hash)) { lr++; L = null; PLAY.drop(); } });
  return {setup, rate, review, clear() { vr++; V = null; }, box: () => V ? `<div id="rv" style="display:grid;gap:7px">${inner()}</div>` : '', lab: x => `<div class="c" id="lab">${labIn(x)}</div>`, state: () => ({V, L})};
})();
