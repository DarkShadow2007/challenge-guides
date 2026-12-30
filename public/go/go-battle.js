/* Pokémon GO guide: practice battles. The rules are in sim.js, the computer player and the numbers behind the ⭐ hint in ai.js.
   Two ways to play: "step by step" (fast attacks run by themselves, the battle stops whenever there is something to decide) and "like the game" (tap yourself, nothing waits). */
'use strict';
const BATTLE = window.BATTLE = (() => {
  const S0 = GOSIM, B = S0.B; let b = null, open = 0, timer = 0, menu = 0, cache = new Map();
  const cfg = Object.assign({lv:'normal', mode:'calm', sp:2, hint:1, snd:1, plc:1}, LS.g('bcfg', {})), save = () => LS.s('bcfg', cfg);
  const HN = () => cfg.hint && !(b && b.net), LV = () => !!(b && b.net) || cfg.mode === 'live';
  const L = () => LG[b.lg].L, cap = () => D.L.find(x => x.id === b.lg).cp;
  const spec = x => { const k = JSON.stringify([x.i, x.sh ? 1 : 0, x.iv || 0, x.f, x.c, cap()]); if (!cache.has(k)) cache.set(k, S0.make(x, cap())); return cache.get(k); };
  const pairs = new Map(), pv = (a, c) => { let m = pairs.get(a); if (!m) pairs.set(a, m = new Map()); if (!m.has(c)) m.set(c, (GOAI.duel(a, c, 1) + GOAI.duel(a, c, 0)) / 2); return m.get(c); };
  const table = P => { const M = [P[0].map(() => []), P[1].map(() => [])]; P[0].forEach((x, i) => P[1].forEach((y, j) => { const v = pv(x, y); M[0][i][j] = v; M[1][j][i] = 1 - v; })); return M; };
  const mon = (s, j) => s ? b.foe[j] : b.my[j], act = s => b.S[B[s]], hpOf = (s, j) => b.S[B[s] + 8 + j * 6], seen = (s, j) => b.S[B[s] + 13 + j * 6];
  /* what side s can't know about the other side is guessed: Pokémon that weren't shown yet, attacks that weren't used yet */
  function worlds(s, n) {
    const o = 1 - s, R = GOTEAM.rng(b.seed + b.S[0] * 13 + s), W = [], T = o ? b.foe : b.my, Q = b.P[s];
    for (let k = 0; k < n; k++) {
      const have = []; T.forEach((x, j) => { if (seen(o, j)) have.push([x.i * 2 + (x.sh ? 1 : 0), 0, [x.f, ...x.c], [99], [], [], [], []]); });
      const all = GOTEAM.foe(L(), R, have), extra = all.slice(have.length); let e = 0;
      const X = T.map((x, j) => { if (seen(o, j)) { if (!o) return b.P[0][j]; const u = b.used[j] || [], r = rowOf(x.i, x.sh, {id:b.lg}); if (!r || u.length >= x.c.length) return b.P[1][j]; const c = u.slice(), p = r[7]; let g = 0; while (c.length < Math.min(2, x.c.length) && g++ < 40) { let z = R() * 100, y = -1; for (let q = 0; q < p.length; q += 2) if ((z -= p[q + 1]) <= 0) { y = p[q]; break; } if (y < 0) y = r[2][1 + Math.floor(R() * (r[2].length - 1))]; if (y >= 0 && !c.includes(y)) c.push(y); } return spec({i:x.i, sh:x.sh, f:x.f, c, iv:x.iv}); } const r = extra[e++]; return r ? spec(GOTEAM.setOf(r)) : b.P[o][j]; });
      const P = s ? [X, Q] : [Q, X], hide = T.map((_, j) => j).filter(j => !seen(o, j)); W.push({P, M:table(P), fix:S => { for (const j of hide) { S[B[o] + 8 + j * 6] = X[j].hp; S[B[o] + 12 + j * 6] = 0; } }});
    } return W;
  }
  /* the place behind the battle: a new one for every battle (online the phone that opened the room picks it), or always the reader's own field */
  const scn = () => { if (!window.SCENE) return ''; if (cfg.plc && !b.plk && (!b.net || b.host)) b.plk = SCENE.any(); const k = cfg.plc && b.plk || LOOK.place(); if (k === 'gy' && !b.gc) b.gc = window.BFX && BFX.col(b.P[b.net && !b.host ? 0 : 1][0].F[0].ty[0]) || '#e2574c'; return SCENE.html('', {k, gc:k === 'gy' ? b.gc : ''}); };
  /* ---------- start / keep / go on ---------- */
  function start(foe, tr) {
    const l = lg(), T = team(); if (T.length < 3) return; cache.clear(); pairs.clear(); b = {lg:l.id, my:T, foe:null, seed:(Date.now() ^ Math.random() * 1e9) >>> 0 || 1, used:{}, rec:[], log:[], lv:cfg.lv, tr};
    const R = GOTEAM.rng(b.seed); b.foe = foe || GOTEAM.foe(L(), R).map(GOTEAM.setOf); build(); b.S = S0.start(b.P, b.seed); b.lead = 1; show();
  }
  const build = () => { b.P = [b.my.map(spec), b.foe.map(spec)]; b.M = table(b.P); };
  const keepB = () => b && b.net ? 0 : LS.s('bt', b && !b.S[3] ? {lg:b.lg, my:b.my, foe:b.foe, seed:b.seed, used:b.used, rec:b.rec.slice(-60), wl:(b.wl || []).slice(-120), hs:(b.hs || []).slice(-40), log:b.log.slice(-30), lv:b.lv, tr:b.tr, plk:b.plk, S:[...b.S]} : null);
  async function resume() { const x = LS.g('bt', null); if (!x || !x.S) return false; await league(x.lg); LS.s('lg', x.lg); cache.clear(); pairs.clear(); b = {...x, S:Float64Array.from(x.S)}; build(); show(); return true; }
  function show() { open = 1; b.ph = 'run'; b.q = null; b.ready = -1; b.fk = -1; b.next = 0; b.begun = 0; menu = 0; b.at0 = 0; frame(); if (b.S[B[0] + 5] || b.S[B[1] + 5]) afterKO(); loop(); }
  function hide() { open = 0; if (window.CAST) CAST.off(); clearInterval(timer); timer = 0; if (b) keepB(); $('#sbt').hidden = true; document.documentElement.classList.remove('bt'); }
  const loop = () => { clearInterval(timer); if (b && b.net) { timer = open && b.host ? setInterval(nTick, 500) : 0; return; } timer = open && !menu ? setInterval(tick, 500 / (cfg.mode === 'live' ? 1 : cfg.sp)) : 0; };
  /* ---------- one turn ---------- */
  const say = (h, c = '') => { const T = b.S[0]; b.log.push([T, h]); b.msg = b.msg && b.msg[0] === T ? [T, b.msg[1].slice(-1)] : [T, []]; b.msg[1].push(`<span class="${c}">${h}</span>`); const e = $('#bmsg'); if (e) e.innerHTML = b.msg[1].join(''); };
  const who = s => E(pn(mon(s, act(s)).i)), mName = m => E(mn(m.x));
  /* cries (../cries.js): lower when a Pokémon faints */
  const cry = (s, j, r) => { if (cfg.snd && open) cryPlay(D.mons[mon(s, j).i][0], r); };
  /* the commentator (../cast.js): only alone, never against another person */
  const cast = (k, a, r) => { if (window.CAST && b && !b.net && open) CAST.ev(k, a, r); }, plain = s => pn(mon(s, act(s)).i).replace(/<[^>]*>/g, '');
  function castL(k, s, x, z) {
    if (k === 'ko') { cast(s ? 'kFo' : 'kMo', [plain(s)], 4); } else if (k === 'in') { b.cl = b.cl || {}; if (b.koN && b.koN[s] === 2 && !b.cl[s]) { b.cl[s] = 1; cast(s ? 'kLf' : 'kLm', [pn(mon(s, x).i).replace(/<[^>]*>/g, '')], 3); } }
    else if (k === 'hit' && !z) { const e = S0.ef(x.t, S0.fm(b.P, b.S, 1 - s).ty); if (e > 1.1) cast(s ? 'kSf' : 'kSm', [], 1); }
    if (k === 'ko') { b.koN = b.koN || [0, 0]; b.koN[s]++; }
  }
  /* the effects (../bfx.js): charged attacks fly over and land, or meet the shield; fast attacks are one small shape. Two in one turn come one after the other */
  const mks = () => { if (window.BFX && BFX.marks && b) BFX.marks($('#sbt .scn'), b, b.mc || 0); }; // what big attacks left on the ground: fades with every charged attack that lands
  function fxL(k, s, x, y, z) {
    if (!window.BFX || !BFX.any || !open || $('#sbt').hidden) return; const f = cfg.mode === 'live' || b.net ? 1 : 1 / Math.sqrt(cfg.sp), el = i => $(i ? '#foM .bspw' : '#meM .bspw'), c = b, on = (g, d) => d ? setTimeout(() => { if (b === c && open) g(); }, d * f) : g(), d = b.anim ? 850 : 0;
    if (k === 'hit') { on(() => BFX.use({k:MV[x.x].id.toLowerCase().replace(/_plus$|_/g, ''), t:x.t, c:1, a:el(s), ts:[el(1 - s)], f}), d); on(() => z ? BFX.guard(el(1 - s), f) : BFX.hit(el(1 - s), x.t, S0.ef(x.t, S0.fm(b.P, b.S, 1 - s).ty) > 1.1, f), d + 620); if (!z && BFX.mark) on(() => { const m = MV[x.x]; b.mc = (b.mc || 0) + 1; mks(); BFX.mark(el(1 - s), {k:m.id.toLowerCase().replace(/_plus$|_/g, ''), t:x.t, c:1, p:m.p, d:y / b.P[1 - s][act(1 - s)].hp}); }, d + 760); }
    else if (k === 'fast') { if (x && x.t != null) BFX.jab(el(s), el(1 - s), x.t, f); } else if (k === 'stage') { const g = v => v && (v[0] || v[1]); if (g(x.bs)) on(() => BFX.stat(el(s), g(x.bs) > 0, f), 1100); if (g(x.bo)) on(() => BFX.stat(el(1 - s), g(x.bo) > 0, f), 1100); }
    else if (k === 'in') on(() => BFX.come(el(s), f), 30); else if (k === 'ko') BFX.faint(el(s), f); else if (k === 'form') BFX.glow(el(s), undefined, f);
  }
  function log(k, s, x, y, z) {
    castL(k, s, x, z); fxL(k, s, x, y, z);
    if (k === 'in') cry(s, x); else if (k === 'ko') cry(s, act(s), .78);
    const n = who(s), foe = who(1 - s);
    if (k === 'hit') { if (s) { const u = b.used[act(1)] = b.used[act(1)] || []; if (!u.includes(x.x)) u.push(x.x); } const G2 = b.P[1 - s][act(1 - s)], e = S0.ef(x.t, S0.fm(b.P, b.S, 1 - s).ty); say(z === 1 ? t('mShield', n, mName(x), foe) : z === 2 ? t('mDisg', n, mName(x), foe) : t('mHit', n, mName(x), pct(Math.min(1, y / G2.hp))) + (e > 1.1 ? ' ' + t('super') : e < .9 ? ' ' + t('notvery') : ''), s ? 'fo' : 'me'); b.anim = 1; }
    else if (k === 'stage') { const f = (q, v) => v ? [0, 1].filter(i => v[i]).map(i => t(v[i] > 0 ? 'up' : 'down', q, t(i ? 'def' : 'atk'))).join(' ') : ''; say([f(n, x.bs), f(foe, x.bo)].filter(Boolean).join(' '), 'st'); }
    else if (k === 'gulp') say(t('mGulp', n, foe)); else if (k === 'in') say(t(s ? 'mInF' : 'mIn', E(pn(mon(s, x).i))), s ? 'fo' : 'me'); else if (k === 'ko') say(t('mKo', n), s ? 'me' : 'fo'); else if (k === 'form') say(t('mForm', n));
    else if (k === 'fast' && open) { const e = $(s ? '#meM' : '#foM'); if (e) { e.classList.remove('hitA'); void e.offsetWidth; e.classList.add('hitA'); } }
  }
  function tick() {
    if (!open || menu || !b || b.ph !== 'run') return; const S = b.S, P = b.P; if (S[3]) return end();
    if (!b.begun) { S0.begin(S); b.begun = 1; if (S[0] < 2) cast('kSt', [], 2); } let x0 = 0; const me = S0.can(S, 0);
    if (me) {
      if (S[1]) x0 = b.q >= 10 && S0.canSw(S, 0, b.q - 10) ? b.q : 0;
      else if (b.q !== null && b.q !== undefined && legal(b.q)) x0 = b.q;
      else if (cfg.mode === 'live') { x0 = b.hold ? 1 : 0; tip(); }
      else { if (need()) return ask(); x0 = 1; }
      if (x0 && x0 !== 1) b.q = null; else if (x0 === 1) b.q = null;
    }
    if (b.x1 === undefined) b.x1 = S0.can(S, 1) ? foeMove() : 0;
    turn([x0, b.x1]);
  }
  const legal = x => x === 1 || (x >= 10 ? S0.canSw(b.S, 0, x - 10) : x > 1 && S0.fm(b.P, b.S, 0).c[x - 2] && b.S[S0.at(b.S, 0) + 1] >= S0.fm(b.P, b.S, 0).c[x - 2].e);
  /* the computer: easy = rules of thumb with mistakes, normal = rules of thumb, hard = tries every choice like the hint does */
  function foeMove() {
    const S = b.S, P = b.P; if (b.lv === 'hard') { const O = GOAI.moves(P, S, 1); if (O.length < 2) return O[0] || 0; if (O.every(x => x < 2 || x > 9) && S[0] % 5) return S[1] ? 0 : 1; return GOAI.think(worlds(1, 4), S, 1, 24, O)[0][0]; }
    const x = GOAI.play(P, S, 1, b.lv === 'easy' ? null : b.M); return b.lv === 'easy' && x > 1 && x < 5 && S0.rnd(S) < .45 && S[S0.at(S, 1) + 1] < 90 ? 1 : x;
  }
  function foeGuard(x) { const S = b.S; if (b.gk === S[0]) return b.gv; b.gk = S[0]; const T = S.slice(); return b.gv = b.lv === 'hard' ? (([n, y]) => y > n)(GOAI.shieldQ(worlds(1, 4), S, 1, x, 24)) : b.lv === 'easy' ? T[1] >= 0 && S0.rnd(T) < .5 : GOAI.guard(b.P, T, 1); }
  function turn(x) {
    const S = b.S, P = b.P, T = S.slice(); let asked = 0; if (S[B[0] + 1] > 0 && x[1] > 1 && x[1] < 5) { S0.act(P, T, x, (Z, d) => d ? foeGuard(x) : (asked = 1, false)); if (asked && b.sh === undefined) { b.x = x; b.ph = 'shield'; b.opt = null; if (cfg.mode === 'live') b.dl = Date.now() + 6000; controls(); return; } }
    b.anim = 0; S0.act(P, S, x, (Z, d) => d ? foeGuard(x) : !!b.sh, log); if (x[1] === 1 && !b.sawF) b.sawF = 1; b.sh = undefined; b.x1 = undefined; b.begun = 0; b.x = null;
    if (b.anim) { b.ph = 'anim'; upd(); controls(); const c = b; setTimeout(() => { if (b !== c || b.ph !== 'anim') return; b.ph = 'run'; settle(); }, cfg.mode === 'live' ? 1700 : 2400 / Math.sqrt(cfg.sp)); } else settle();
  }
  function settle() { upd(); if (b.S[3]) { const c = b; return setTimeout(() => end(c), 700); } if (b.S[B[0] + 5] || b.S[B[1] + 5]) return afterKO(); if (b.S[0] % 6 === 0) keepB(); controls(1); }
  function afterKO() {
    const S = b.S; b.q = null; b.ready = -1; if (S[B[1] + 5]) { const j = b.lv === 'hard' && !S[B[0] + 5] ? GOAI.think(worlds(1, 4), S, 1, 24)[0][0] - 10 : GOAI.next(b.P, S, 1, b.M); if (!S[B[0] + 5]) S0.replace(b.P, S, 1, j, log); else b.fj = j; }
    if (S[B[0] + 5]) { const O = GOAI.moves(b.P, S, 0); if (O.length === 1) return pick(O[0] - 10, 1); b.ph = 'pick'; b.opt = null; if (cfg.mode === 'live') b.dl = Date.now() + 12000; controls(); } else { b.ph = 'run'; upd(); controls(); }
  }
  function pick(j, only) { const S = b.S; if (!only) note('pick', 10 + j); S0.replace(b.P, S, 0, j, log); if (S[B[1] + 5]) { S0.replace(b.P, S, 1, b.fj, log); } b.ph = 'run'; b.fk = -1; keepB(); upd(); controls(); }
  /* ---------- hint ---------- */
  const N = 48;
  function think() { if (b.opt && b.ot === b.S[0] + b.ph) return b.opt; const W = worlds(0, 6); b.ot = b.S[0] + b.ph; if (b.ph === 'shield') { const [n, y] = GOAI.shieldQ(W, b.S, 0, b.x, N); b.opt = [[1, y], [0, n]].sort((p, q) => q[1] - p[1]); } else b.opt = GOAI.think(W, b.S, 0, N); b.win = b.opt[0][1]; const L = b.wl = b.wl || [], x = L[L.length - 1], y = [b.S[0], Math.round(b.win * 1000) / 1000, act(0), act(1)]; if (x && x[0] === y[0]) L[L.length - 1] = y; else L.push(y); if (L.length > 200) L.shift(); return b.opt; }
  /* step by step: is there something to decide right now? */
  function need() {
    const S = b.S, O = GOAI.moves(b.P, S, 0); if (O.length < 2) return false; const a = S0.at(S, 0), en = S[a + 1], F = S0.fm(b.P, S, 0), rd = F.c.filter(m => en >= m.e).length, fk = act(0) * 10 + act(1); let why = 0;
    if (fk !== b.fk) { b.fk = fk; b.ready = rd; b.next = 0; if (O.some(x => x >= 10)) why = 1; if (rd) why = 1; } else if (rd > b.ready) { b.ready = rd; why = 1; } else if (rd < b.ready) b.ready = rd;
    if (why) { b.opt = null; return true; } if (S[0] < b.next && en + F.f.g <= 100) return false; if (!rd && S[0] % 4) return false; b.opt = null; return think()[0][0] !== 1;   /* every turn, without a threshold: putting an attack off because waiting costs only a little lost most battles in tests */
  }
  /* like the game: a short tip beside the running battle, worked out again when an attack gets ready, a Pokémon changes or some seconds have passed */
  function tip() { if (!cfg.hint) { b.tip = null; return; } const S = b.S, en = S[S0.at(S, 0) + 1], rd = S0.fm(b.P, S, 0).c.filter(m => en >= m.e).length, k = act(0) * 100 + act(1) * 10 + rd; if (b.tk === k && S[0] < b.tn) return; b.tk = k; b.tn = S[0] + (rd ? 3 : 8); const O = GOAI.moves(b.P, S, 0); if (O.length < 2) { b.tip = null; return; } const o = think(); b.tip = [o[0][0], hintT(o)]; }
  const ask = () => { b.ph = 'ask'; think(); controls(); keepB(); };
  function note(kind, x) { const r = b.opt; if (!r || r.length < 2) return; (b.hs = b.hs || []).push({k:kind, x, S:[...b.S], bx:kind === 'shield' ? b.x : 0}); if (b.hs.length > 60) b.hs.shift(); const c = r.find(y => y[0] === x); if (c) b.rec.push([b.S[0], kind, x, r[0][0], Math.round(c[1] * 1000) / 1000, Math.round(r[0][1] * 1000) / 1000, act(0), act(1), Math.round(b.S[S0.at(b.S, 1)] / b.P[1][act(1)].hp * 100)]); }
  function choose(x) {
    if (b.net) return nChoose(x);
    if (b.ph === 'shield') { note('shield', x); b.sh = !!x; b.ph = 'run'; const y = b.x; return turn(y); }
    if (b.ph === 'pick') return pick(x - 10); if (cfg.mode === 'live') { if (x > 1 && b.ph === 'run') { if (b.q === x) b.q = null; else { if (cfg.hint) { think(); note('move', x); } b.q = x; } controls(); } return; }
    if (b.ph !== 'ask' && b.ph !== 'run') return; if (b.ph === 'ask') note('move', x); b.q = x; b.ph = 'run'; if (x === 1) b.next = b.opt && b.opt[0][0] !== 1 ? b.S[0] + S0.fm(b.P, b.S, 0).f.d * 2 : 0; controls(); tick();
  }
  const say1 = x => x === 1 ? t('kTap') : x >= 10 ? t('kSw', pn(b.my[x - 10].i)) : t('kThrow', mn(S0.fm(b.P, b.S, 0).c[x - 2].x));
  /* one sentence for the best choice, and the reasons behind "Why?" */
  function hintT(r) {
    const S = b.S, F = S0.fm(b.P, S, 0), en = S[S0.at(S, 0) + 1], x = r[0][0], foe = pn(b.foe[act(1)].i), fh = S[S0.at(S, 1)], sh = S[B[1] + 1];
    if (b.ph === 'shield') return x ? t('hSh') : t('hNoSh'); if (b.ph === 'pick') return t('hPick', pn(b.my[x - 10].i)); if (x >= 10) return t('hSw', pn(b.my[x - 10].i));
    if (x > 1) { const m = F.c[x - 2], h = S0.hits(b.P, S, 0, m); return h >= fh ? t(sh ? 'hKoS' : 'hKo', mn(m.x), foe) : sh ? t('hThrowS', mn(m.x)) : t('hThrow', mn(m.x)); }
    const c = F.c.map((m, i) => [Math.ceil((m.e - en) / F.f.g), m]).filter(q => q[0] > 0).sort((p, q) => p[0] - q[0])[0], mf = S0.hits(b.P, S, 0, F.f); if (mf * 3 >= fh) return t('hFarm', foe); return c ? t('hWait', mn(c[1].x), c[0], mn(F.f.x)) : t('hSave');
  }
  function whyT(r) {
    const S = b.S, L2 = r.map(([x, v]) => `<li><span>${E(b.ph === 'shield' ? t(x ? 'kSh' : 'kNoSh') : say1(x))}</span><b>${pct(v)}</b></li>`).join(''), foe = pn(b.foe[act(1)].i), F = S0.fm(b.P, S, 0), H = S0.fm(b.P, S, 1), out = [];
    if (b.ph !== 'pick') { const e = S0.ef(H.f.t, F.ty); if (e > 1.1) out.push(t('wFast', foe, mn(H.f.x))); const m = b.M[0][act(0)][act(1)]; out.push(t(m > .56 ? 'wGood' : m < .44 ? 'wBad' : 'wEven', pn(b.my[act(0)].i), foe)); if (S[B[1] + 2] > 0) out.push(t('wClock', num(S[B[1] + 2] / 2))); }
    return `<ul class="why">${L2}</ul><p class="mu sm">${E(t('whyP'))}</p>${out.map(x => `<p class="sm">${E(x)}</p>`).join('')}`;
  }
  /* ---------- 💬 questions about this moment (../ask.js opens the chat, window.ASKB answers). The battle stands still while it is open ---------- */
  const bcOn = () => !!(open && b && !b.net && !b.S[3] && window.ASK), bcL = x => b.ph === 'shield' ? t(x ? 'kSh' : 'kNoSh') : say1(x), bcFast = () => t('kTap') + ' (' + mn(S0.fm(b.P, b.S, 0).f.x) + ')';
  const bcN = x => x === 1 && b.ph !== 'shield' ? bcFast() : bcL(x);
  function bcFoe() {
    const S = b.S, H = S0.fm(b.P, S, 1), U = b.used[act(1)] || [], hp = S[S0.at(S, 0)], en1 = S[S0.at(S, 1) + 1], me = pn(b.my[act(0)].i), foe = pn(b.foe[act(1)].i), L = [H.f, ...H.c.filter(m => U.includes(m.x))], ko = L.some(m => S0.hits(b.P, S, 1, m) >= hp), m = b.M[0][act(0)][act(1)];
    return `<p><b>${E(ASK.t('bCan', foe, me))}</b></p><ul>${L.map((m, i) => { const h = S0.hits(b.P, S, 1, m); return `<li>${i ? '' : '⚡ '}${E(mn(m.x))}: <b>${pct(Math.min(1, h / hp))}</b>${h >= hp ? ' 💀' : ''}${i ? ` · ${en1 >= m.e ? E(t('rdy')) : num(Math.ceil((m.e - en1) / H.f.g)) + '×'}` : ''}</li>`; }).join('')}</ul>${L.length <= H.c.length ? `<p class="mu sm">${E(ASK.t('bUnk'))}</p>` : ''}<p>${E(t(m > .56 ? 'wGood' : m < .44 ? 'wBad' : 'wEven', me, foe))}</p>`;
  }
  async function bcAnswer(q) {
    const T0 = Date.now(); while (bcOn() && b.ph === 'anim' && Date.now() - T0 < 4000) await new Promise(r => setTimeout(r, 100)); if (!bcOn()) return null; if (!['ask', 'run', 'shield', 'pick'].includes(b.ph)) return `<p>${E(ASK.t('bWait'))}</p>`;
    const A = ASK, S = b.S, F = S0.fm(b.P, S, 0), H = S0.fm(b.P, S, 1), fp = MONS[b.foe[act(1)].i], G = q.k, mv = x => MV[x][0];
    const N = A.near(q.raw, [[[mv(F.f.x), mn(F.f.x)], {x:1, m:F.f, n:mn(F.f.x)}], ...F.c.map((m, i) => [[mv(m.x), mn(m.x)], {x:2 + i, m, n:mn(m.x)}]), ...b.my.map((y, j) => [[MONS[y.i][1], pn(y.i)], {x:10 + j, n:pn(y.i)}]), [[fp[1], pn(b.foe[act(1)].i)], {foe:1}]]), k = N.k;
    let o = N.L.find(y => y.m) || N.L.find(y => y.x >= 10 && y.x !== 10 + act(0)); const foe = N.L.some(y => y.foe);
    if (!k.why && (G.where || G.catch || G.evolve || G.raid || G.what && (o && o.m || !(k.sw || k.foe || k.act || k.shield || foe)))) return null;
    if (!o && !foe && !N.L.length && !(k.why && (!q.spans.length || q.prev)) && !k.sw && !k.foe && !k.act && !k.win && !k.shield) return k.why && q.spans.length ? `<p><b>${E(A.t('bNot', q.spans[0].hits[0].n))}</b></p>` : null;
    if (!o && (k.foe || foe && !k.act && !k.why && !G.beat)) return bcFoe();
    if (b.ph === 'run') b.opt = null; const R = think(), top = R[0], best = `<p>⭐ ${E(hintT(R))}</p>`, dn = m => pct(Math.min(1, S0.hits(b.P, S, 0, m) / S[S0.at(S, 1)])), foeN = pn(b.foe[act(1)].i);
    if (o && o.x >= 10 && b.ph !== 'pick' && !R.some(r => r[0] === o.x)) o = {...o, no:1};
    const list = me => R.length > 1 ? `<p class="mu sm">${E(A.t('bTest'))}</p>` + A.bars(R.slice(0, 5).map(([x, v]) => [E(bcN(x)), v, '']), R.slice(0, 5).findIndex(r => r[0] === me)) : '';
    if (b.ph === 'shield' && (k.shield || k.act || k.why || !o)) return `<p><b>${E(hintT(R))}</b></p>` + list(top[0]);
    if (o) {
      const r = R.find(y => y[0] === o.x), en = S[S0.at(S, 0) + 1]; let h;
      if (!r) h = `<p><b>⛔ ${E(A.t('bNot', o.n))}</b></p>${o.m && o.x > 1 && en < o.m.e ? `<p>${E(t('hWait', o.n, Math.ceil((o.m.e - en) / F.f.g), mn(F.f.x)))}</p>` : ''}${o.x >= 10 && S[B[0] + 2] > 0 && b.ph !== 'pick' ? `<p>🔁 ${num(Math.ceil(S[B[0] + 2] / 2))} s</p>` : ''}`; else h = A.verdict(bcN(o.x), bcN(top[0]), r === top, r[1], top[1]);
      const L = []; if (o.m && r !== top) { const y = top[0] < 10 && b.ph !== 'pick' ? top[0] === 1 ? F.f : F.c[top[0] - 2] : null; if (o.x > 1) L.push(y && top[0] > 1 && y !== o.m ? A.t('bDmg', o.n, dn(o.m), foeN, mn(y.x), dn(y)) : A.t('bDm1', o.n, dn(o.m), foeN)); if (S0.ef(o.m.t, H.ty) < .9) L.push(A.t('bWeak', o.n, foeN)); }
      if (o.x >= 10 && hpOf(0, o.x - 10) > 0) { const m = b.M[0][o.x - 10][act(1)]; L.push(t(m > .56 ? 'wGood' : m < .44 ? 'wBad' : 'wEven', o.n, foeN)); }
      return h + L.map(x => `<p>${E(x)}</p>`).join('') + best + list(o.x);
    }
    if (k.sw && b.ph !== 'pick') { const sw = R.find(r => r[0] >= 10), c = top[0] >= 10; if (!sw) return `<p><b>${E(S[B[0] + 2] > 0 ? A.t('bLock', num(Math.ceil(S[B[0] + 2] / 2))) : A.t('bStay'))}</b></p>${best}`; return `<p><b>${E(c ? A.t('bSwi', pn(b.my[top[0] - 10].i)) : top[1] - sw[1] <= .045 && top[1] > .015 ? A.t('bSame', bcN(sw[0]), bcN(top[0])) : A.t('bStay'))}</b></p>${best}${list(sw[0])}`; }
    return `<p><b>⭐ ${E(hintT(R))}</b></p>` + list(top[0]);
  }
  function bcChips() {
    const T = ASK.t; if (!bcOn()) return []; const S = b.S, F = S0.fm(b.P, S, 0), o = [], top = b.opt && b.ot === S[0] + b.ph ? b.opt[0][0] : 0; if (b.ph === 'shield') return [T('qShd'), T('qFoe')];
    F.c.map((m, i) => [m, i]).filter(([, i]) => top !== 2 + i).sort((p, q) => q[0].p - p[0].p).slice(0, 2).forEach(([m]) => o.push(T('qWhyN', mn(m.x)))); if (b.ph === 'pick') return b.my.filter((y, j) => hpOf(0, j) > 0 && top !== 10 + j).map(y => T('qWhyN', pn(y.i))).concat(T('qDo'));
    if (b.my.some((y, j) => j !== act(0) && hpOf(0, j) > 0)) o.push(T('qSw')); return o.concat(T('qFoe'), T('qDo'));
  }
  /* 💬 questions about the finished battle (window.ASKE): the win chance of every own choice, and "what if" played out again from the battle as it was then. No turns to count here: a moment is named by who stood there */
  const feBtn = () => window.ASK && ASK.btnE ? ASK.btnE() : '', feW = r => t('revAt', pn(b.my[r[6]].i), pn(b.foe[r[7]].i), num(r[8]) + '%');
  function feData() {
    const c = b, hs = c.net ? c.nh || [] : c.hs || [], live = () => b === c, wl = c.net ? c.rec.map(r => [r[0], r[4], r[6], r[7]]) : c.wl || [], w = c.S[3] === 3 ? null : c.S[3] === 1 ? 1 : 0, C = []; let l = null;
    for (const y of wl.slice().sort((p, q) => p[0] - q[0])) { if (l != null && y[0] - l < 6 && C.length > 1) { C[C.length - 1].p = y[1]; continue; } C.push({t:y[0], p:y[1], f:y[3]}); l = y[0]; } C.push({t:c.S[0], p:w == null ? .5 : w, f:act(1)}); C.forEach((x, i) => { if (i) x.d = C[i - 1].p - x.p; });
    const D = {won:w, T:0, C, wait:c.net && c.nh.length && !c.rvd ? 1 : 0}; C.forEach((x, i) => { const y = C[i - 1]; x.x = y ? pn(c.my[(wl.filter(z => z[0] <= y.t).pop() || wl[0] || [0, 0, 0])[2]].i) + ' – ' + pn(c.foe[y.f].i) : ''; });
    D.L = c.rec.map(r => [r, r[5] - r[4]]).filter(x => x[1] > .04).sort((p, q) => q[1] - p[1]).slice(0, 5).map(([r, d]) => ({t:r[0], h:`<span class="mu">${E(feW(r))}</span><br>${E(t('revYou', nam(r, r[2])))} <b>${E(t('revB', nam(r, r[3])))}</b> (−${pct(d)})`}));
    const F = j => c.P[0][j].F[0], mv = new Map(); c.my.forEach((y, j) => [F(j).f, ...F(j).c].forEach(m => mv.set(m.x, m))); D.nm = [...[...mv.keys()].map(x => [[MV[x][0], mn(x)], {mv:x, n:mn(x)}]), ...c.my.map((y, j) => [[MONS[y.i][1], pn(y.i)], {mon:j, n:pn(y.i)}]), [[t('kSh'), 'shield'], {sh:1, n:t('kSh')}]];
    const id = (h, v) => { const S = h.S, a = S[B[0]]; if (v.sh) return h.k === 'shield' ? 1 : null; if (h.k === 'shield') return null; if (v.mon != null) return v.mon === a && h.k !== 'pick' ? null : 10 + v.mon; if (h.k === 'pick') return null; const f = F(a); if (f.f.x === v.mv) return 1; const i = f.c.findIndex(m => m.x === v.mv); return i < 0 ? null : 2 + i; };
    const opt = (h, n) => { const W = [{P:c.P, M:c.M}], S = Float64Array.from(h.S); if (h.k === 'shield') { if (!(h.bx && h.bx[1] > 1)) return []; const [no, y] = GOAI.shieldQ(W, S, 0, h.bx, n); return [[1, y], [0, no]]; } return GOAI.think(W, S, 0, n); }, row = h => [h.S[0], h.k, 0, 0, 0, 0, h.S[B[0]], h.S[B[1]], Math.round(h.S[B[1] + 8 + h.S[B[1]] * 6] / c.P[1][h.S[B[1]]].hp * 100)], wt = () => new Promise(r => setTimeout(r, 10));
    D.what = async v => { let best = null, used = null, k = 0; const L = hs.map(h => [h, id(h, v)]).filter(x => x[1] != null), st = Math.max(1, Math.ceil(L.length / 14)); for (const [h, x] of L) { if (h.x === x) { used = used || h; continue; } if (k++ % st) continue; await wt(); if (!live()) return null; const O = opt(h, 32), p = O.find(o => o[0] === x), m = O.find(o => o[0] === h.x); if (p && m && (!best || p[1] - m[1] > best.d)) best = {d:p[1] - m[1], h, x}; }
      /* a moment the review named already: the same numbers */
      const rv = c.rec.filter(r => r[5] - r[4] > .08 && L.some(([h, x]) => h.S[0] === r[0] && h.k === r[1] && r[3] === x && r[2] !== x)).sort((p, q) => q[5] - q[4] - p[5] + p[4])[0]; if (rv) return {name:nam(rv, rv[3]), me:nam(rv, rv[2]), pn:rv[5], pm:rv[4], x:feW(rv)};
      const h = best ? best.h : used; if (!h) return null; await wt(); const O = opt(h, 160), r = row(h), m = O.find(o => o[0] === h.x), nm1 = x => nam(r, x); if (!m) return null; if (!best) { const y = O.slice().sort((p, q) => q[1] - p[1])[0]; return {used:1, own:{mon:feW(r), pick:nm1(h.x), pp:m[1], best:nm1(y[0]), bp:y[1], same:y === m, L:O.slice(0, 4).map(o => [nm1(o[0]), o[1]])}}; }
      const p = O.find(o => o[0] === best.x); return p ? {name:nm1(best.x), me:nm1(h.x), pn:p[1], pm:m[1], x:feW(r)} : null; };
    const by = {}; C.forEach((x, i) => { if (i && x.d > 0) by[C[i - 1].f] = (by[C[i - 1].f] || 0) + x.d; }); const fo = Object.entries(by).sort((p, q) => q[1] - p[1])[0]; if (fo && fo[1] >= .1) D.foe = E(ASK.t('eFoeC', pn(c.foe[fo[0]].i)));
    for (const [r] of c.rec.filter(r => r[1] !== 'shield').map(r => [r, r[5] - r[4]]).sort((p, q) => q[1] - p[1]).slice(0, 1)) { const x = r[3], m = x >= 10 ? pn(c.my[x - 10].i) : x === 1 ? mn(F(r[6]).f.x) : F(r[6]).c[x - 2] ? mn(F(r[6]).c[x - 2].x) : ''; if (m && r[2] !== x) D.ifq = [m, 0]; }
    if (!D.ifq) { const f = F(0).c[1] || F(0).c[0]; if (f && hs.length) D.ifq = [mn(f.x), 0]; } return D;
  }
  window.ASKE = {on:() => !!(open && b && b.S[3] && b.done), D:feData};
  window.ASKB = {on:bcOn, chips:bcChips, answer:bcAnswer, enter() { menu = 1; clearInterval(timer); }, leave() { if (!open || !b) return; menu = 0; if (!b.net && !b.S[3]) { ck = ''; controls(); loop(); } }};
  /* ---------- drawing: the frame once, then only what changes (so that the moving pictures don't start again) ---------- */
  const side = s => `<div class="gt ${s ? 'fo' : 'me'}" id="${s ? 'foT' : 'meT'}"></div><div class="fmon ${s ? 'fo' : ''}" id="${s ? 'foM' : 'meM'}"><div class="bspw"></div><div class="fmi"><div class="bn"></div><div class="ghp"><i></i></div><div class="gen"></div></div></div>`;
  function frame() {
    const e = $('#sbt'); e.hidden = false; document.documentElement.classList.add('bt'); const l = D.L.find(x => x.id === b.lg);
    e.innerHTML = `<div class="fsi"><div class="fh"><button type="button" data-b="hide" aria-label="${E(t('backB'))}">‹</button><div class="gwt"><b>${b.net ? '👤 ' + E(NET.foe()) : E(lname(l))}</b><div class="gwc" id="gwc"></div></div>${window.ASK && !b.net ? ASK.btn() : ''}<button type="button" data-b="menu" aria-label="${E(t('settings'))}">☰</button></div><div id="nb"></div><div class="ff">${scn()}<div>${side(1)}</div><div class="gmsg" id="bmsg" aria-live="polite">${b.log.length ? `<span>${b.log[b.log.length - 1][1]}</span>` : `<span>${E(t('mStart', pn(b.foe[0].i)))}</span>`}</div><div>${side(0).replace(/^(<div class="gt.*?<\/div>)(.*)$/, '$2$1')}</div></div><div class="fc" id="bc"></div></div><div id="bsh"></div>`;
    b.dk = {}; upd(); controls(); mks(); if (window.BFX) BFX.amb();
  }
  function upd() {
    if (!open) return; const S = b.S;
    for (const s of [0, 1]) {
      const j = act(s), x = mon(s, j), q = S0.at(S, s), p = b.P[s][j], box = $(s ? '#foM' : '#meM'), F = S0.fm(b.P, S, s), k = `${j}/${S[q + 4]}`, ko = S[q] <= 0;
      if (b.dk[s] !== k) { b.dk[s] = k; const key = MONS[F.i][0], w = webBattle(key, 0, pn(x.i), !s, moveOn()); box.querySelector('.bspw').innerHTML = w || `<img class="bsp" src="${teamTok(tokOf(x.i))}" alt="">`; }
      box.classList.toggle('ko', ko); const st = [[S[q + 2], 'atk'], [S[q + 3], 'def']].filter(y => y[0]).map(([v, n]) => `<i class="stg ${v > 0 ? 'up' : 'dn'}">${E(t(n))} ${v > 0 ? '+' : '−'}${Math.abs(v)}</i>`).join('');
      box.querySelector('.bn').innerHTML = `<b>${E(pn(x.i))}</b>${shd(x.sh)} ${tys(F.ty)}${st}`; const f = S[q] / p.hp, h = box.querySelector('.ghp i'); h.style.transitionDelay = b.ph === 'anim' && window.BFX && BFX.live() ? '.5s' : ''; h.style.width = Math.max(0, f * 100) + '%'; h.className = f > .5 ? '' : f > .2 ? 'mid' : 'low'; box.querySelector('.ghp').dataset.n = pct(f);
      box.querySelector('.gen').innerHTML = s ? `<span class="mu">${E(t('foeE', num(S[q + 1])))}</span>${F.c.filter((m, i) => (b.used[j] || []).includes(m.x)).map(m => `<i class="em${S[q + 1] >= m.e ? ' on' : ''}" style="--t:${T18[m.t]}">${E(mn(m.x))}</i>`).join('')}` : `<span class="mu">${E(t('myE', num(S[q + 1])))}</span>`;
      const T = s ? b.foe : b.my; $(s ? '#foT' : '#meT').innerHTML = `<span class="shs" aria-label="${E(t('shields', S[B[s] + 1]))}">${[0, 1].map(z => `<i class="${z < S[B[s] + 1] ? 'on' : ''}">🛡️</i>`).join('')}</span><span class="bls">${T.map((y, z) => { const u = seen(s, z) || !s; return `<i class="bl${hpOf(s, z) <= 0 ? ' x' : ''}${z === j ? ' on' : ''}">${u ? im(y.i) : '?'}</i>`; }).join('')}</span>${S[B[s] + 2] > 0 ? `<span class="clk">🔁 ${num(Math.ceil(S[B[s] + 2] / 2))} s</span>` : ''}`;
    }
    fill(); if (b.win !== undefined) $('#gwc').innerHTML = `<i style="width:${Math.round(b.win * 100)}%"></i><span>${E(t('winNow', pct(b.win)))}</span>`;
  }
  let ck = '';
  function controls(soft) {
    if (!open) return; const S = b.S, e = $('#bc'), live = LV(), F = S0.fm(b.P, S, 0), a = S0.at(S, 0), en = S[a + 1], q = b.q;
    const mvB = (m, i) => { const h = S0.hits(b.P, S, 0, m), fh = S[S0.at(S, 1)], ok = en >= m.e, ef = S0.ef(m.t, S0.fm(b.P, S, 1).ty); return `<button type="button" class="gmv${ok ? ' rdy' : ''}${q === 2 + i ? ' sel' : ''}${live && b.tip && b.tip[0] === 2 + i ? ' rec' : ''}" data-x="${2 + i}" style="--t:${T18[m.t]};--p:${Math.min(100, en / m.e * 100)}%"${ok && ['ask', 'run'].includes(b.ph) ? '' : ' disabled'}><b>${typeImg(m.t, 'tym')}${E(mn(m.x))}</b><small>${h >= fh ? '💥 ' : ''}${pct(Math.min(1, h / b.P[1][act(1)].hp))}${ef > 1.1 ? ' ▲' : ef < .9 ? ' ▼' : ''} · ${ok ? E(t('rdy')) : `${num(Math.ceil((m.e - en) / F.f.g))}×`}</small></button>`; };
    const swB = pk => `<div class="gsw">${b.my.map((x, j) => { if (j === act(0) && !pk) return ''; const f = hpOf(0, j) / b.P[0][j].hp, dis = f <= 0 || (!pk && (S[B[0] + 2] > 0 || !['ask', 'run'].includes(b.ph))), m = b.M[0][j][act(1)]; if (pk && f <= 0) return ''; return `<button type="button" data-x="${10 + j}"${dis ? ' disabled' : ''} class="${q === 10 + j ? 'sel' : ''}">${im(x.i)}<span><b>${E(pn(x.i))}</b><small>${f <= 0 ? E(t('out')) : [f < 1 ? pct(f) : '', S[S0.at(S, 1)] > 0 && !b.net ? E(t(m > .56 ? 'mGood' : m < .44 ? 'mBad' : 'mEven')) : ''].filter(Boolean).join(' · ') || pct(f)}</small></span></button>`; }).join('')}</div>`;
    const hint = r => { const x = r[0][0]; return `<div class="hw"><b>⭐ ${E(hintT(r))}</b><div class="hwb"><button type="button" class="on" data-x="${x}">${E(t('doIt'))}</button>${b.ph === 'ask' && x !== 1 ? `<button type="button" data-x="1">${E(t('kTap'))}</button>` : ''}<button type="button" data-b="why">${E(t('why'))}</button></div></div>`; };
    let h = '';
    if (b.ph === 'cd') { e.innerHTML = `<div class="ask" style="text-align:center"><b id="cdn" style="font-size:3rem">3</b></div>`; ck = ''; return; }
    if (b.ph === 'shield') { const H = S0.fm(b.P, S, 1), en1 = S[S0.at(S, 1) + 1], U = b.used[act(1)] || [], can = H.c.filter(m => U.includes(m.x) && en1 >= m.e), hide = H.c.length > U.length, r = HN() || !live ? think() : null; h = `<div class="ask"><b>🛡️ ${E(t('shQ', pn(b.foe[act(1)].i)))}</b>${live ? '<div class="pb"><i id="dl"></i></div>' : ''}<p class="sm">${can.map(m => `${E(mn(m.x))}: ${pct(Math.min(1, S0.hits(b.P, S, 1, m) / b.P[0][act(0)].hp))}`).join(' · ')}${hide ? (can.length ? ' · ' + E(t('unk')) : E(t('unk0'))) : ''} <span class="mu">(${E(t('youHave', pct(S[a] / b.P[0][act(0)].hp)))})</span></p></div>${HN() ? `<p class="hl">⭐ ${E(hintT(r))}</p>` : ''}<div class="two2"><button type="button" class="${HN() && r[0][0] ? 'pri' : ''}" data-x="1">🛡️ ${E(t('kSh'))}</button><button type="button" class="${HN() && !r[0][0] ? 'pri' : ''}" data-x="0">${E(t('kNoSh'))}</button></div>${HN() ? `<button type="button" class="lnk" data-b="why">${E(t('why'))}</button>` : ''}`; }
    else if (b.ph === 'pick') { const r = HN() ? think() : null; h = `<div class="ask"><b>${E(t('pickQ'))}</b>${live ? '<div class="pb"><i id="dl"></i></div>' : ''}</div>${r ? `<p class="hl">⭐ ${E(hintT(r))}</p>` : ''}${swB(1)}${r ? `<button type="button" class="lnk" data-b="why">${E(t('why'))}</button>` : ''}`; }
    else { const r = b.ph === 'ask' && HN() ? think() : null; h = (r ? hint(r) : b.ph === 'ask' ? `<div class="hw"><b>${E(t('yourTurn'))}</b><div class="hwb"><button type="button" class="on" data-x="1">${E(t('kTap'))}</button></div></div>` : live ? (b.net ? `<p class="hl tip mu">${b.ph === 'wait' ? '⏳ ' + E(NET.t('turn')) : ''}</p>` : HN() ? `<p class="hl tip">${b.tip ? '⭐ ' + E(b.tip[1]) : ''}</p>` : '') : `<div class="hw idle"><b>${b.ph === 'anim' ? '💥' : '⚡'} ${E(b.ph === 'anim' ? '…' : t('running', mn(F.f.x)))}</b><p class="mu sm">${E(t('runP'))}</p></div>`) + `<div class="gmvs n${F.c.length}">${F.c.map(mvB).join('')}</div>` + (live ? `<button type="button" class="gtap" data-tap><b>⚡ ${E(mn(F.f.x))}</b><small>${E(t('tapP'))}</small></button>` : '') + swB(0); }
    const key = h; if (soft && key === ck && e.innerHTML) return; ck = key; if (live && soft && b.hold) { const T = e.querySelector('.gmvs'), n = document.createElement('div'); n.innerHTML = h; if (T) { T.innerHTML = n.querySelector('.gmvs').innerHTML; for (const k of ['.gsw', '.tip']) { const w = e.querySelector(k), v = n.querySelector(k); if (w && v) w.innerHTML = v.innerHTML; } fill(); return; } } e.innerHTML = h; fill(); if (b.win !== undefined && $('#gwc')) $('#gwc').innerHTML = `<i style="width:${Math.round(b.win * 100)}%"></i><span>${E(t('winNow', pct(b.win)))}</span>`;
  }
  /* like the game: time runs out for shield and switch */
  setInterval(() => { if (menu && b && !b.net && b.dl) { b.dl += 200; return; } /* the clock stands still while the menu or the chat is open */ if (!open || !b || !LV() || !b.dl || b.net && (NET.st !== 'on' || b.ph === 'cd')) return; if (b.ph !== 'shield' && b.ph !== 'pick') { b.dl = 0; return; } const l = b.dl - Date.now(), e = $('#dl'); if (e) e.style.width = Math.max(0, l / (b.ph === 'shield' ? 6000 : 12000) * 100) + '%'; if (l <= 0) { b.dl = 0; choose(b.ph === 'shield' ? 0 : 10 + GOAI.next(b.P, b.S, 0, b.M)); } }, 200);
  /* ---------- battles against another person (../net.js): always like the game. The phone that opened the room runs the clock and works out every turn; the other one sends what was tapped
     and gets the numbers back turned round. Nothing runs while one of the two is away. No ⭐ hints. ---------- */
  let NP = null; const GB = 'gonb', swp = x => x === 1 ? 2 : x === 2 ? 1 : x, turnS = S => { const T = Array.from(S), a = T.slice(4, 36); for (let i = 0; i < 32; i++) { T[4 + i] = T[36 + i]; T[36 + i] = a[i]; } T[3] = swp(T[3]); return T; };
  const netOn = () => !!(window.NET && window.NETT), myT = () => team().map(x => ({i:x.i, sh:x.sh ? 1 : 0, iv:x.iv || null, f:x.f, c:x.c}));
  function okT(L2, l) { /* a team from the other phone: the right league, real attacks, no Pokémon twice */
    if (!Array.isArray(L2) || L2.length !== 3) return null; const seenN = new Set(), out = [];
    for (const x of L2) { const m = x && MONS[x.i], r = m && rowOf(x.i, x.sh, l); if (!m || !r || seenN.has(m[2])) return null; seenN.add(m[2]); const C = (Array.isArray(x.c) ? x.c : []).filter(c => m[8].includes(c) || r[2].includes(c)).slice(0, 3); if (!(m[7].includes(x.f) || r[2][0] === x.f) || !C.length) return null;
      let iv = null; if (x.iv) { iv = Array.isArray(x.iv) && x.iv.length === 4 && x.iv.every((v, k) => typeof v === 'number' && v >= (k ? 0 : 1) && v <= (k ? 15 : 55)) ? x.iv.slice() : null; if (!iv || S0.cpOf(m, S0.cpmAt(iv[0]), iv[1], iv[2], iv[3]) > l.cp) return null; } out.push({i:x.i, sh:x.sh ? 1 : 0, ...(iv ? {iv} : {}), f:x.f, c:C}); }
    return out;
  }
  function nOpen(room) {
    if (!netOn()) return; NP = {ph:'lobby', room:room || ''}; NET.on({state:nState, msg:nMsg, fast:null, left:null, busy:() => !!(NP && b && b.net && !b.S[3]), again() { if (!NP) return; if (b && b.net && b.host) nGo(); else { nHi(); if (NP.rd) NET.send({t:'rd', T:myT()}); } }});
    const s = NET.saved(); if (s && s.g === 'go' && (!room || room === s.c)) { let k = null; try { k = JSON.parse(sessionStorage.getItem(GB) || 'null'); } catch (e) {} if (k && k.c === s.c && k.S) { NP.k = k; } NET.join(s.g, s.c); }
  }
  const nHi = () => NET.send({t:'hi', dv:D.v, ...(NP.host ? {lg:lg().id} : {})}), nRe = () => { if (R[0] === 'play' && !open) { if (location.hash === '#play/go') history.replaceState(null, '', '#play'); re(); } };
  async function nState(st) {
    if (!NP) return; if (st === 'on') { NP.host = NET.seat === 0; if (!NP.met) { NP.met = 1; if (NP.host && NP.k) { const k = NP.k; NP.k = null; await league(k.lg); LS.s('lg', k.lg); nMake(k.my, k.foe, k); nGo(); } else nHi(); } }
    if (st === 'bad' && b && b.net && !b.S[3] && NET.why !== 'bye') { b.S[3] = 3; b.brk = 1; nEnd(); } if (open && b && b.net) { nBar(); if (b.S[3] && b.done) nEnd(); } else nRe();
  }
  const nBar = () => { const e = $('#nb'); if (e) e.innerHTML = NET.bar(); };
  async function nMsg(d) {
    if (!NP || !d) return; const run1 = b && b.net && !b.S[3];
    if (d.t === 'hi') { if (d.dv !== D.v) return NET.stop('ver'); if (run1) return; if (!NP.host && D.L.some(l => l.id === d.lg)) { LS.s('lg', d.lg); try { await league(d.lg); } catch (e) {} } NP.ph = 'rdy'; nRe(); }
    else if (d.t === 'rd') { NP.fT = d.T; nTry(); } else if (d.t === 'go' && !NP.host) { try { await league(d.lg); } catch (e) {} LS.s('lg', d.lg); nMake(d.B, d.A, {S:turnS(d.S), used:d.U, plk:/^[a-z]{2}$/.test(d.pl) ? d.pl : ''}); nApply(d); }
    else if (d.t === 's' && !NP.host && run1) nApply(d); else if (d.t === 'gu' && run1) { b.S[3] = 1; b.gu = 1; nEnd(); } else if (d.t === 'by') { if (run1) { b.S[3] = 1; b.gu = 1; nEnd(); } NET.stop('bye'); if (open) nEnd(); else nRe(); }
    else if (d.t === 're') { NP.fre = 1; if (NP.re) nAgain(); else if (open) nEnd(); }
    else if (run1 && b.host) { if (d.t === 'q') { b.i1.q = d.x; b.i1.n = d.n; } else if (d.t === 'h') b.i1.h = d.v ? 1 : 0; else if (d.t === 'sh' && b.ask1 === 'sh') { b.ask1 = ''; b.sa[1] = !!d.v; nTurn(); } else if (d.t === 'pk' && b.ask1 === 'pk' && canPk(1, d.j)) { b.ask1 = ''; b.pk[1] = d.j; nPk(); } }
  }
  const canPk = (s, j) => Number.isInteger(j) && j >= 0 && j < 3 && b.S[B[s]] !== j && hpOf(s, j) > 0;
  function nTry() { if (!NP.host || !NP.rd || !NP.fT) return; const l = lg(), T = okT(NP.fT, l), M = okT(NP.my, l); if (!T || !M) return NET.stop('ver'); const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1; nMake(M, T, {}); b.S = S0.start(b.P, seed); b.ph = 'cd'; b.dl = Date.now() + 3000; upd(); controls(); nGo(); }
  /* own choices with the battle as it was, looked at again after the battle (both teams are known then) */
  const NHK = 'gonh', nhGet = S => { try { const h = JSON.parse(sessionStorage.getItem(NHK) || 'null'); return S && S[0] > 0 && h && h.c === NET.code && h.L.every(x => x.S[0] <= S[0]) ? h.L : []; } catch (e) { return []; } };
  const nNote = (kind, x) => { b.nh.push({k:kind, x, S:[...b.S], bx:kind === 'shield' ? b.host ? b.x : [0, b.sx || 0] : 0}); if (b.nh.length > 60) b.nh.shift(); try { sessionStorage.setItem(NHK, JSON.stringify({c:NET.code, L:b.nh})); } catch (e) {} };
  async function nRev() {
    const c = b, W = [{P:c.P, M:c.M}]; c.rvi = 0; for (const h of c.nh) { await new Promise(r => setTimeout(r, 15)); if (b !== c) return; c.rvi++; const e = $('#nrv i'); if (e) e.style.width = c.rvi / c.nh.length * 100 + '%'; const S = Float64Array.from(h.S); if (h.k === 'shield' && !(h.bx[1] > 1)) continue;
      let O; try { if (h.k === 'shield') { const [n, y] = GOAI.shieldQ(W, S, 0, h.bx, 60); O = [[1, y], [0, n]].sort((p, q) => q[1] - p[1]); } else O = GOAI.think(W, S, 0, 60); } catch (e2) { console.warn('review', e2); continue; } const m = O.find(y => y[0] === h.x), a = [S[B[0]], S[B[1]]];
      if (m && O.length > 1) c.rec.push([S[0], h.k, h.x, O[0][0], m[1], O[0][1], a[0], a[1], Math.round(S[B[1] + 8 + a[1] * 6] / c.P[1][a[1]].hp * 100)]); }
    c.rvd = 1; const e = $('#nrv'); if (b === c && e) e.innerHTML = nRevH();
  }
  const nRevH = () => !b.nh.length ? '' : b.rvd ? revH() + (b.rec.length ? `<p class="mu sm">${E(NET.t('rvP'))}</p>` : '') : `<p class="mu sm" role="status">${E(NET.t('rvB'))}</p><div class="rvpb"><i style="width:${(b.rvi || 0) / b.nh.length * 100}%"></i></div>`;
  function nMake(my, foe, o) {
    cache.clear(); pairs.clear(); NP.ph = 'fight'; NP.rd = NP.re = NP.fre = 0; NP.fT = null; b = {net:1, host:NP.host, lg:lg().id, my, foe, seed:1, used:o.used || {}, u0:o.u0 || {}, rec:[], nh:nhGet(o.S), log:[], lv:'normal', i1:{q:null, h:0, n:0}, sa:{}, pk:{}, ev:[], qn:0, q:null, plk:o.plk || '', ph:o.S ? 'cd' : 'run', dl:Date.now() + 3000}; build(); b.S = o.S ? Float64Array.from(o.S) : S0.start(b.P, 1); if (!b.S[3]) NET.begin();
    history[location.hash === '#play/go' ? 'replaceState' : 'pushState'](null, '', '#play/go'); shown = '#play/go'; R = ['play', 'go']; open = 1; menu = 0; b.begun = 0; if (o.S && b.host && (b.S[B[0] + 5] || b.S[B[1] + 5])) setTimeout(() => nKO(), 50); frame(); nBar(); loop();
  }
  const phG = () => b.S[3] ? 'end' : ['cd', 'anim'].includes(b.ph) ? b.ph : b.ask1 === 'sh' ? 'shield' : b.ask1 === 'pk' ? 'pick' : b.ph === 'run' ? 'run' : 'wait', nSt = () => ({S:[...b.S], ph:phG(), q:b.i1.q, qn:b.i1.n, sx:b.x && phG() === 'shield' ? b.x[0] : 0});
  const nGo = () => { NET.send({t:'go', lg:b.lg, A:b.my, B:b.foe, U:b.u0, pl:b.plk || '', E:[], ...nSt()}); b.ev = []; nKeep(); }, nSync = () => { NET.send({t:'s', E:b.ev, ...nSt()}); b.ev = []; nKeep(); };
  const nKeep = () => { if (b.host) try { sessionStorage.setItem(GB, JSON.stringify({c:NET.code, lg:b.lg, my:b.my, foe:b.foe, used:b.used, u0:b.u0, plk:b.plk, S:b.S[3] ? null : [...b.S]})); } catch (e) {} };
  const nLog = (k, s, x, y, z) => { if (k === 'tap') return; if (k === 'hit' && !s) { const u = b.u0[act(0)] = b.u0[act(0)] || []; if (!u.includes(x.x)) u.push(x.x); } b.ev.push([k, 1 - s, k === 'hit' || k === 'stage' || k === 'fast' ? x.x : k === 'gulp' ? 0 : x, y && typeof y === 'object' ? 0 : y, z, act(1), act(0)]); log(k, s, x, y, z); };
  function nApply(d) { /* on the other phone */
    const S = Float64Array.from(turnS(d.S)); b.S = S; b.sx = d.sx || 0; const a = [S[B[0]], S[B[1]]], find = (s, x) => { for (const T of b.P[s]) for (const F of T.F) for (const m of [F.f, ...F.c]) if (m.x === x) return m; return null; };
    for (const [k, s, x, y, z, a0, a1] of d.E || []) { S[B[0]] = a0; S[B[1]] = a1; const mv1 = k === 'hit' || k === 'stage' || k === 'fast', m = mv1 ? find(s, x) : x; if (mv1 && !m) continue; try { log(k, s, m, y, z); } catch (e) { console.error(e); } } S[B[0]] = a[0]; S[B[1]] = a[1];
    const was = b.ph; if (d.qn === b.qn) b.q = d.q; b.ph = d.ph; if (d.ph !== was) b.dl = d.ph === 'shield' ? Date.now() + 6000 : d.ph === 'pick' ? Date.now() + 12000 : d.ph === 'cd' ? Date.now() + 3000 : 0; if (S[3]) { b.ph = 'end'; upd(); controls(); const c = b; setTimeout(() => { if (b === c) nEnd(); }, 700); return; } upd(); controls(d.ph === was);
  }
  const legS = (s, x) => x === 1 || (x >= 10 ? S0.canSw(b.S, s, x - 10) : x > 1 && x < 5 && S0.fm(b.P, b.S, s).c[x - 2] && b.S[S0.at(b.S, s) + 1] >= S0.fm(b.P, b.S, s).c[x - 2].e);
  function nTick() {
    if (!b.host || b.S[3] || NET.st !== 'on') return; if (b.ph !== 'run' || b.ask1) return; const S = b.S; if (!b.begun) { S0.begin(S); b.begun = 1; }
    const inp = [{q:b.q, h:b.hold}, b.i1], x = inp.map((o, s) => { if (!S0.can(S, s)) return 0; const q = o.q; if (S[1]) return q >= 10 && S0.canSw(S, s, q - 10) ? q : 0; return q != null && q > 1 && legS(s, q) ? q : o.h ? 1 : 0; }); x.forEach((v, s) => { if (v > 1) inp[s].q = null; }); b.q = inp[0].q; b.x = x; b.sa = {}; nTurn();
  }
  function nTurn() {
    const T = b.S.slice(); let unk = -1; S0.act(b.P, T, b.x, (Z, d) => { if (unk >= 0) return false; if (b.sa[d] === undefined) { unk = d; return false; } return b.sa[d]; });
    if (unk >= 0) { b.opt = null; if (unk) { b.ph = 'wait'; b.ask1 = 'sh'; b.dl1 = Date.now() + 7500; } else { b.ph = 'shield'; b.dl = Date.now() + 6000; } nSync(); upd(); controls(); return; }
    b.anim = 0; b.ph = 'run'; const h0 = b.S.slice(); S0.act(b.P, b.S, b.x, (Z, d) => !!b.sa[d], nLog); b.begun = 0; b.x = null; if (b.S[B[0]] !== h0[B[0]]) b.q = null; if (b.S[B[1]] !== h0[B[1]]) b.i1.q = null;
    if (b.anim) { b.ph = 'anim'; nSync(); upd(); controls(); const c = b; setTimeout(() => { if (b !== c || b.ph !== 'anim') return; b.ph = 'run'; nSettle(); }, 1700); } else nSettle();
  }
  function nSettle() { upd(); if (b.S[3]) { nSync(); b.ph = 'end'; controls(); const c = b; setTimeout(() => { if (b === c) nEnd(); }, 700); return; } if (b.S[B[0] + 5] || b.S[B[1] + 5]) return nKO(); nSync(); controls(1); }
  function nKO() { b.pk = {}; b.q = b.i1.q = null; for (const s of [0, 1]) if (b.S[B[s] + 5]) { const O = [0, 1, 2].filter(j => canPk(s, j)); if (O.length === 1) b.pk[s] = O[0]; } if (b.S[B[1] + 5] && b.pk[1] === undefined) { b.ask1 = 'pk'; b.dl1 = Date.now() + 13500; } if (b.S[B[0] + 5] && b.pk[0] === undefined) { b.ph = 'pick'; b.dl = Date.now() + 12000; } nPk(); }
  function nPk() { const wait = [0, 1].some(s => b.S[B[s] + 5] && b.pk[s] === undefined); if (!wait) { for (const s of [0, 1]) if (b.S[B[s] + 5]) S0.replace(b.P, b.S, s, b.pk[s], nLog); b.ph = 'run'; b.ask1 = ''; } else if (b.pk[0] !== undefined || !b.S[B[0] + 5]) b.ph = 'wait'; nSync(); upd(); controls(); }
  function nChoose(x) {
    if (b.ph === 'shield') { nNote('shield', x ? 1 : 0); if (b.host) { b.sa[0] = !!x; b.ph = 'run'; return nTurn(); } b.ph = 'wait'; NET.send({t:'sh', v:x ? 1 : 0}); return controls(); }
    if (b.ph === 'pick') { const j = x - 10; if (!canPk(0, j)) return; nNote('pick', x); if (b.host) { b.pk[0] = j; return nPk(); } b.ph = 'wait'; NET.send({t:'pk', j}); return controls(); }
    if (x > 1 && b.ph === 'run') { b.q = b.q === x ? null : x; if (b.q && legal(x)) nNote('move', x); if (!b.host) NET.send({t:'q', x:b.q, n:++b.qn}); controls(); }
  }
  /* the clocks: start, shield and switch. The other phone gets a little more time because of the way there and back */
  setInterval(() => {
    if (!open || !b || !b.net || b.S[3]) return; const now = Date.now(); if (NET.st !== 'on') { b.off = b.off || now; return; } if (b.off) { const d = now - b.off; b.off = 0; if (b.dl) b.dl += d; if (b.dl1) b.dl1 += d; }
    if (b.ph === 'cd') { const n = Math.max(1, Math.ceil((b.dl - now) / 1000)), e = $('#cdn'); if (e && e.textContent !== String(n)) e.textContent = n; if (now > b.dl && b.host) { b.ph = 'run'; nSync(); controls(); } }
    if (b.host && b.ask1 && now > b.dl1) { const k = b.ask1; b.ask1 = ''; if (k === 'sh') { b.sa[1] = false; nTurn(); } else { b.pk[1] = GOAI.next(b.P, b.S, 1, b.M); nPk(); } }
  }, 200);
  function nEnd() {
    if (!open || !b || !b.net) return; const T = NET.t, off = NET.st === 'off' || NET.st === 'bad', r = b.S[3]; b.ph = 'end'; b.ask1 = ''; try { sessionStorage.removeItem(GB); } catch (e) {} if (!b.done) { b.done = 1; clearInterval(timer); timer = 0; sheet(''); if (r < 3) NET.rec('go', r === 1 ? 1 : 0); if (b.nh.length) nRev(); } nBar(); upd();
    $('#bc').innerHTML = `<div class="hw endw"><b>${b.brk ? E(T('bnet')) : r === 1 ? '🏆 ' + E(t('won')) : r === 3 ? E(t('tie')) : '💔 ' + E(t('lost'))}</b>${b.gu ? `<p>${E(T('gu'))}</p>` : off && !b.brk ? `<p>${E(T('bbye'))}</p>` : ''}${NET.card('go')}</div><div id="nrv">${nRevH()}</div>${feBtn()}<div class="two2">${off ? '' : NP.re ? `<p class="mu" role="status">⏳ ${E(T('turn'))}</p>` : `<button type="button" class="pri" data-b="nre">🔁 ${E(NET.nextT())}${NP.fre ? ' ✓' : ''}</button>`}<button type="button" data-b="nlv">${E(T('leave'))}</button></div>`;
  }
  const shut = () => { b = null; open = menu = 0; clearInterval(timer); timer = 0; $('#sbt').hidden = true; $('#bsh').innerHTML = ''; document.documentElement.classList.remove('bt'); if (location.hash === '#play/go') history.replaceState(null, '', '#play'); };
  function nAgain() { NP.re = NP.fre = NP.rd = 0; NP.fT = null; NP.ph = 'rdy'; shut(); re(); }
  function nLeave() { if (!NP) return; if (NET.st === 'on') NET.send({t:'by'}); NP = null; try { sessionStorage.removeItem(GB); } catch (e) {} NET.leave(1); NET.clean(); if (b && b.net) shut(); re(); }
  const nGive = () => { NET.send({t:'gu'}); b.S[3] = 2; nEnd(); };
  function nPage() { /* '' = nothing to show here */
    if (!NP) { if (!netOn() || nPage.t) return ''; nPage.t = 1; const r = NET.inv(), s = NET.saved(); if (!r && !(s && s.g === 'go')) return ''; nOpen(r); } const T = NET.t, l = lg(), M = team(), need1 = `<div class="c"><p>${E(t('needT'))}</p><div class="bar"><button class="pri" data-a="lend">✨ ${E(t('lend'))}</button><button data-go="team">🧩 ${E(t('lkTeam'))}</button></div></div>`, row = M.length === 3 ? teamRow(M.map(x => ({...tokOf(x.i), u:urls(x.i)})), t('lkMy'), M.map(x => pn(x.i)).join(', '), 'data-go="my"', 3) : need1;
    if (NP.ph === 'rdy' && NET.st !== 'bad') return `${NET.bar()}<h1>👥 ${E(T('btn'))}</h1>${NET.serH()}<p><b>${E(lname(l))}</b></p>${row}${NP.rd ? `<p role="status">⏳ ${E(T('turn'))}</p>` : `<button class="pri wide go" data-a="nrd"${M.length === 3 ? '' : ' disabled'}>✓ ${E(T('ready'))}</button>`}<p class="mu sm">${E(T('fair'))}</p><button class="wide" data-a="nlv">${E(T('leave'))}</button>`;
    return `<h1>👥 ${E(T('btn'))}</h1>${NET.html({g:'go', q:'go_' + l.id, n:'Pokémon GO', room:NP.room, pri:'pri', hash:'play', can:1, opt:lgSel(), draw:re, off() { NP = null; re(); }})}`;
  }
  /* ---------- end and review ---------- */
  const nam = (r, x) => { if (r[1] === 'shield') return t(x ? 'kSh' : 'kNoSh'); if (x === 1) return t('kTap'); if (x >= 10) return t('kSw', pn(b.my[x - 10].i)); const m = b.P[0][r[6]].F[0].c[x - 2]; return m ? t('kThrow', mn(m.x)) : '…'; };
  function revH() {
    const bad = b.rec.map(r => [r, r[5] - r[4]]).filter(x => x[1] > .04).sort((p, q) => q[1] - p[1]).slice(0, 3);
    return b.rec.length ? `<div class="rev"><h3>${E(t(bad.length ? 'revT' : 'revOk'))}</h3>${bad.map(([r, d]) => `<div class="rv"><small class="mu">${E(t('revAt', pn(b.my[r[6]].i), pn(b.foe[r[7]].i), num(r[8]) + '%'))}</small><p>${E(t('revYou', nam(r, r[2])))}<br><b>${E(t('revB', nam(r, r[3])))}</b> <span class="tag no">−${pct(d)}</span></p></div>`).join('')}</div>` : '';
  }
  function end(c = b) {
    if (!open || b !== c || !b.S[3] || b.done) return; b.done = 1; clearInterval(timer); timer = 0; b.ph = 'end'; LS.s('bt', null); const w = b.S[3] === 1, st = LS.g('st', {}); if (b.S[3] < 3) cast(w ? 'kWi' : 'kLo', [], 9); const z = st[b.lg] = st[b.lg] || [0, 0]; z[w ? 0 : 1]++; LS.s('st', st); let tz = null; if (b.tr !== undefined) { const v = LS.g('trn', {}), y = v[b.lg] = v[b.lg] || {}; tz = y[b.tr] = y[b.tr] || [0, 0]; tz[w ? 0 : 1]++; LS.s('trn', v); }
    $('#bc').innerHTML = `<div class="hw endw"><b>${w ? '🏆 ' + E(t('won')) : b.S[3] === 3 ? E(t('tie')) : '💔 ' + E(t('lost'))}</b><p class="mu sm">${E(tz ? t('trnS', nm(b.tr), tz[0], tz[1]) : t('stat', z[0], z[1]))}</p></div>${revH()}<div class="two2"><button type="button" class="pri" data-b="new">⚔️ ${E(t(tz ? 'trnA' : 'newF'))}</button><button type="button" data-b="same">🔁 ${E(t('sameF'))}</button></div>${feBtn()}<button type="button" data-b="hide">${E(t('close'))}</button>`; b.win = w ? 1 : 0; upd();
  }
  /* ---------- menu ---------- */
  const seg = (k, L3) => `<div class="tb seg">${L3.map(([v, a]) => `<button type="button" data-c="${k}:${v}" class="${String(k === 'bfx' ? BFX.on : k === 'bsn' ? BFX.snd : k === 'amb' ? BFX.bg : k === 'lgt' ? SCENE.light : cfg[k]) === String(v) ? 'on' : ''}">${E(a)}</button>`).join('')}</div>`;
  const bfB = () => window.BFX ? `<b>✨ ${E(t('sBfx'))}</b>${seg('bfx', [[1, t('on')], [0, t('off')]])}<b>🎵 ${E(t('sBsn'))}</b>${seg('bsn', [[1, t('on')], [0, t('off')]])}<b>🍃 ${E(t('sAmb'))}</b>${seg('amb', [[1, t('on')], [0, t('off')]])}<b>🌗 ${E(t('sLgt'))}</b>${seg('lgt', [['c', t('sLgtC')], ['d', t('sLgtD')], ['n', t('sLgtN')]])}<b>🏞️ ${E(t('sPlc'))}</b>${seg('plc', [[1, t('sPlcR')], [0, t('sPlcM')]])}` : '';
  const setH = () => b && b.net ? `<b>🔊 ${E(t('cries'))}</b>${seg('snd', [[1, t('on')], [0, t('off')]])}${bfB()}` : `<b>${E(t('modeT'))}</b>${seg('mode', [['calm', t('calm')], ['live', t('live')]])}<p class="mu sm">${E(t(cfg.mode === 'live' ? 'liveP' : 'calmP'))}</p>${cfg.mode === 'calm' ? `<b>${E(t('speed'))}</b>${seg('sp', [[1, '1×'], [2, '2×'], [4, '4×']])}` : ''}<b>${E(t('hints'))}</b>${seg('hint', [[1, t('on')], [0, t('off')]])}<b>🔊 ${E(t('cries'))}</b>${seg('snd', [[1, t('on')], [0, t('off')]])}${bfB()}${window.CAST && CAST.lab() ? `<b>${CAST.lab()}</b><div class="tb seg">${CAST.btns('', E(t('off')), E(t('on')))}</div>` : ''}`;
  function sheet(h) { const e = $('#bsh'); if (!h) { e.innerHTML = ''; menu = 0; if (!(b && b.net)) loop(); return; } menu = 1; if (!(b && b.net)) clearInterval(timer); e.innerHTML = `<button type="button" class="shx" data-b="close" aria-label="${E(t('close'))}"></button><div class="sht" role="dialog">${h}<button type="button" class="wide" data-b="close">${E(t('close'))}</button></div>`; }
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-c]'); if (c) { const [k, v] = c.dataset.c.split(':'); if (k === 'bfx') BFX.on = +v; else if (k === 'bsn') BFX.snd = +v; else if (k === 'amb') BFX.bg = +v; else if (k === 'lgt' || k === 'plc') { if (k === 'lgt') SCENE.light = v; else cfg.plc = +v; const z = $('#sbt .scn'); if (z && b) z.outerHTML = scn(); mks(); if (window.BFX) BFX.amb(); } else cfg[k] = k === 'sp' || k === 'hint' || k === 'snd' ? +v : v; save(); if (menu && b && $('.sht .bset')) { $('.sht .bset').innerHTML = setH(); if (b.ph === 'ask' && cfg.mode === 'live') b.ph = 'run'; ck = ''; controls(); } else re(); return; }
    if (!open) return; const x = e.target.closest('#sbt [data-x]'); if (x && !x.disabled) return choose(+x.dataset.x); const m = e.target.closest('#sbt [data-b]'); if (!m) return; const f = m.dataset.b;
    if (b && b.net) { if (f === 'nre') { NP.re = 1; NET.send({t:'re'}); if (NP.fre) nAgain(); else nEnd(); } else if (f === 'nlv') nLeave(); else if (f === 'ngu') { sheet(''); nGive(); } else if (f === 'close') sheet(''); else if (f === 'hide' && b.S[3]) nLeave(); else if (f === 'hide' || f === 'menu') sheet(`<div class="bset">${setH()}</div><b>${E(t('picL'))}</b>${picBtn()}${b.S[3] ? '' : `<button type="button" class="wide" data-b="ngu">🏳️ ${E(NET.t('give'))}</button>`}`); return; }
    if (f === 'hide') { hide(); if (location.hash === '#play/go') location.hash = '#play'; else draw(); } else if (f === 'why') sheet(`<h3>${E(t('whyT'))}</h3>${whyT(think())}`); else if (f === 'close') sheet(''); else if (f === 'new') { if (b.tr !== undefined) trainGo(b.tr); else start(); } else if (f === 'same') start(b.foe, b.tr);
    else if (f === 'menu') sheet(`<div class="bset">${setH()}</div><b>${E(t('picL'))}</b>${picBtn()}<details class="mo"><summary>${E(t('logT'))}</summary>${b.log.slice(-25).reverse().map(l => `<p class="sm">${l[1]}</p>`).join('')}</details><button type="button" class="wide" data-b="quit">🏳️ ${E(t('quit'))}</button>`); else if (f === 'quit') { LS.s('bt', null); b = null; open = menu = 0; clearInterval(timer); $('#sbt').hidden = true; document.documentElement.classList.remove('bt'); if (location.hash === '#play/go') location.hash = '#play'; else draw(); }
  });
  const down = e => { if (open && e.target.closest('[data-tap]')) { if (b.net && !b.host && !b.hold) NET.send({t:'h', v:1}); b.hold = 1; e.preventDefault(); } }, up = () => { if (b) { if (b.net && !b.host && b.hold) NET.send({t:'h', v:0}); b.hold = 0; } };
  /* PC: the space bar held down = attacking */
  const tapEl = () => open && document.querySelector('[data-tap]'); addEventListener('keydown', e => { if (e.key !== ' ' || !tapEl()) return; e.preventDefault(); if (!e.repeat) down({target:tapEl(), preventDefault() {}}); }); addEventListener('keyup', e => { if (e.key === ' ' && open) up(); });
  document.addEventListener('pointerdown', down); ['pointerup', 'pointercancel', 'blur'].forEach(k => addEventListener(k, up)); document.addEventListener('contextmenu', e => { if (e.target.closest('[data-tap]')) e.preventDefault(); });
  addEventListener('visibilitychange', () => { if (document.hidden && open) keepB(); }); addEventListener('pagehide', () => { if (open) keepB(); });
  return {fast:() => !!(open && b && b.win === undefined && LV()), nOpen, nPage, nLeave, nReady() { if (team().length < 3) return; NP.my = myT(); NP.rd = 1; NET.send({t:'rd', T:NP.my}); nTry(); if (!open) re(); }, get net() { return !!(open && b && b.net); }, back() { history.pushState(null, '', '#play/go'); if (b.S[3]) nLeave(); else if (!$('.sht')) $('#sbt [data-b=menu]').click(); }, start, resume, hide, cfg, seg, setH, get open() { return !!open; }, get b() { return b; }, tick, choose, redraw() { if (open) { b.dk = {}; upd(); ck = ''; controls(); } }};
})();
P.play = async go => {
  if (BATTLE.net) return ''; const np = BATTLE.nPage(); if (np) { if (go === 'go') history.replaceState(null, '', shown = '#play'); return np; }
  if (go === 'go') { if (BATTLE.open) return ''; if (await BATTLE.resume()) return ''; location.replace('#play'); return ''; }
  const l = lg(), T = team(), c = BATTLE.cfg, b = LS.g('bt', null), st = (LS.g('st', {})[l.id] || [0, 0]);
  return `<h1>${E(t('lkBat'))}</h1>${lgSel()}${b && b.S ? `<a class="lkc" href="#play/go"><span><small>${E(t('lkCont'))}</small><b>⚔️ ${E(b.my.map(x => pn(x.i)).join(', '))}</b></span><i aria-hidden="true">▶</i></a>` : ''}${T.length === 3 ? teamRow(T.map(x => ({...tokOf(x.i), u:urls(x.i)})), t('lkMy'), T.map(x => pn(x.i)).join(', '), 'data-go="my"', 3) : `<div class="c"><p>${E(t('needT'))}</p><div class="bar"><button class="pri" data-a="lend">✨ ${E(t('lend'))}</button><button data-go="team">🧩 ${E(t('lkTeam'))}</button></div></div>`}<div class="c bset"><b>${E(t('foeLv'))}</b>${BATTLE.seg('lv', [['easy', t('easy')], ['normal', t('normalL')], ['hard', t('hard')]])}${BATTLE.setH()}</div><button class="pri wide go" data-a="fight"${T.length === 3 ? '' : ' disabled'}>⚔️ ${E(t('startB'))}</button>${window.NET ? `<button class="wide" data-a="nopen">👥 ${E(NET.t('btn'))}</button>` : ''}${T.length === 3 ? `<button class="wide" data-a="train:">🎯 ${E(t('trnB'))}</button><p class="mu sm">${E(t('trnP'))}</p>` : ''}${st[0] + st[1] ? `<p class="mu sm">${E(t('stat', st[0], st[1]))}</p>` : ''}`;
};
A.nopen = () => { BATTLE.nOpen(''); re().then(() => scrollTo(0, 0)); }; A.nrd = () => BATTLE.nReady(); A.nlv = () => BATTLE.nLeave();
A.fight = () => { history.pushState(null, '', '#play/go'); shown = '#play/go'; BATTLE.start(); };
/* training: the Pokémon that is hardest for your team leads, a second one that gives you trouble and a changing third one stand behind it */
const ckNow = () => { const l = lg(), k = ckKey(); if (!MY.chk.has(k)) MY.chk.set(k, GOTEAM.check(team(), LG[l.id].L, l.cp)); return MY.chk.get(k); }, hardL = c => c.bad.concat(c.good.slice().sort((a, b) => a[1] - b[1]));
const trainGo = k => { const l = lg(), L = LG[l.id].L, H = hardL(ckNow()), r0 = L.find(r => r[0] === k); if (!r0) return A.fight(); const R = GOTEAM.rng((Date.now() ^ Math.random() * 1e9) >>> 0 || 1), two = GOTEAM.foe(H.slice(0, 8).map(x => x[0]).filter(r => r[0] !== k), R, [r0]).slice(0, 2), F = GOTEAM.foe(L, R, two); if (location.hash !== '#play/go') { history.pushState(null, '', '#play/go'); shown = '#play/go'; } BATTLE.start(F.map(GOTEAM.setOf), k); };
A.train = async (k, btn) => { if (team().length < 3) return; if (k === undefined || k === '') { if (btn && btn.tagName) { btn.disabled = true; btn.textContent = t('checking'); } await new Promise(r => setTimeout(r, 40)); k = hardL(ckNow())[0][0][0]; } trainGo(+k); };
A.lend = async btn => { btn.disabled = true; btn.textContent = t('searching'); const l = lg(), r = await GOTEAM.build({L:LG[l.id].L, cap:l.cp, pool:LG[l.id].L.slice(0, 60).map(GOTEAM.setOf), fix:[]}); if (r.length) { saveTeam(r[0].T); toast(t('saved')); } re(); };
twoD.set = v => { LS.s('pst', v); picCls(); WP.ok.clear(); WP.bad.clear(); document.querySelectorAll('img[data-spr]:not(.bsp):not(.bgi)').forEach(i => { i.removeAttribute('src'); delete i.dataset.f; i.classList.remove('gm', 'tw2', 'sof'); }); fill(true); bigR(); keep(); BATTLE.redraw(); if (R[0] === 'start') re(); };
