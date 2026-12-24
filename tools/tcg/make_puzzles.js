// make_puzzles.js <real|pocket> [seconds] [how many] : "win this turn" puzzles -> public/tcg/puzzles-<game>.json
// The quick AI plays top decks against each other. A turn becomes a puzzle when the quick AI misses the win, but the planner (sim-plan.js, goal) wins every time,
// whatever the hidden cards are (decks, Prize cards and the other hand are mixed again for each check). lv = 1-3 stars: how many right moves it takes and how rarely random play finds them.
const fs = require('fs'), path = require('path'), cp = require('child_process'), T = path.join(__dirname, '../../public/tcg/'), G = process.argv[2] === 'pocket' ? 'pocket' : 'real', real = G === 'real';
const J = f => JSON.parse(fs.readFileSync(T + f)), sec = +process.argv[3] || 60, want = +process.argv[4] || 40;
if (process.argv[5] === 'work') {
  const E = require(T + G + '-sim.js'), PLAN = require(T + 'sim-plan.js'), D = J(G + '.json'), M = J('meta-' + G + '.json'), ix = {}; E.init(D.f, J(real ? 'play.json' : 'play-pocket.json')); D.c.forEach(c => { ix[(D.sets[c[0]][0] + '-' + c[1]).toUpperCase()] = c[2]; });
  const DK = M.d.map(x => { const l = x[8].flatMap(([k, n]) => Array(n).fill(ix[k.toUpperCase()])); return real ? l : {l, e: x[12] || E.energy(l)}; }), R = n => Math.floor(Math.random() * n), end = Date.now() + sec * 1000, out = [];
  const near = S => real ? S.P[0].prz.length <= 4 : S.P[0].pts >= 1;
  // plays the rest of this turn; f chooses my moves. -> won?, number of real decisions
  const turn = (S, f) => { const T1 = E.hide(S, 0), t = S.t; let k = 0, n = 0; while (T1.win == null && T1.t === t && k++ < 300) { const L = E.legal(T1); let A = L[0]; if (L.length > 1) { if (E.who(T1)) A = E.pick(T1); else { A = f(T1, L); n++; } } E.play(T1, A); } return [T1.win === 0, n]; };
  const rate = (S, n, f) => { let w = 0; for (let i = 0; i < n; i++) w += turn(S, f)[0]; return w / n; }, plan = max => T1 => PLAN(E, T1, 1e9, {goal: 1, max})[0].A;
  while (Date.now() < end) {
    const a = R(DK.length), b = R(DK.length); if (a === b) continue; const S = E.start(DK[a], DK[b], {sim: 1}); let q = 0, seen = -1, got = 0;
    while (S.win == null && q++ < 3000 && Date.now() < end) {
      if (!got && S.ph === 'main' && !S.pend.length && E.who(S) === 0 && S.t !== seen) { seen = S.t; if (near(S) && E.legal(S).length > 4) {
        if (rate(S, 8, T1 => E.pick(T1, 3)) < .3) { const r = PLAN(E, S, 1e9, {goal: 1, max: 500})[0]; if (r.w > .3) { let ok = 1, n = 0, m = 99; for (let i = 0; i < 14 && ok; i++) { const [w, k] = turn(S, plan(i < 4 ? 250 : 450)); ok = w; n += k / 14; m = Math.min(m, k); }
          if (ok && m >= 2) { const s = E.clone(S); s.log = []; s.P.forEach(P => { P.wt = null; }); const al = rate(S, 60, T1 => { const L = E.legal(T1).filter(A => A.t !== 'end'); return L[R(L.length)] || {t: 'end'}; }); out.push({S: s, me: M.d[a][0], foe: M.d[b][0], n, al}); got = 1; } } } } }
      E.play(S, E.pick(S, 3));
    }
  }
  process.send(out, () => process.exit());
} else (async () => {
  const L = (await Promise.all([1, 2, 3, 4].map(() => new Promise(ok => cp.fork(__filename, [G, sec, want, 'work']).on('message', ok))))).flat(), D = J(G + '.json'), f = D.f;
  L.forEach(x => { x.v = x.n * .12 - x.al * 6; }); L.sort((a, b) => a.v - b.v); const n0 = {}, use = []; // not more than 4 with the same deck, spread over all difficulties
  const pool = L.filter(x => { n0[x.me] = (n0[x.me] || 0) + 1; return n0[x.me] <= 4; }); for (let i = 0; i < Math.min(want, pool.length); i++) use.push(pool[Math.floor(i * pool.length / Math.min(want, pool.length))]);
  const o = use.map((x, i) => { const S = x.S, I = [...new Set(S.P.flatMap(P => [...P.hand, ...P.deck, ...P.disc, ...(P.prz || []), ...P.m.filter(Boolean).map(m => m.f)]))]; return {id: 'w' + S.t + '-' + (S.P[0].hand.reduce((a, c) => (a * 31 + c) % 1e9, 7)).toString(36) + S.P[1].disc.length, lv: 1 + Math.floor(i * 3 / use.length), me: x.me, foe: x.foe, S, n: Object.fromEntries(I.map(c => [c, f[c][0]]))}; });
  fs.writeFileSync(T + 'puzzles-' + G + '.json', JSON.stringify(o)); console.log(G, 'found', L.length, 'kept', o.length, 'moves', use.map(x => x.n.toFixed(0)).join(' '), 'random', use.map(x => (x.al * 100).toFixed(0)).join(' '), (fs.statSync(T + 'puzzles-' + G + '.json').size / 1024).toFixed(0) + ' KB');
})();
