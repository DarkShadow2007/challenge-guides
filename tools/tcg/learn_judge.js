// learn_judge.js <real|pocket> [seconds] : the judge of the planner (sim-plan.js) -> key "judge" in public/tcg/play.json, play-pocket.json
// OUT=<file> = write only there (to test it first: ab_plan.js), H=<n> = size of the network
// The quick AI plays the top decks against each other; from what a position looks like (E.look) a small network learns who wins in the end. Prints how often it is right (tested on games it hasn't seen).
const {fork} = require('child_process'), fs = require('fs'), T = require('path').join(__dirname, '../../public/tcg/'), G = process.argv[2] === 'pocket' ? 'pocket' : 'real', OUT = process.env.OUT || T + (G === 'real' ? 'play.json' : 'play-pocket.json'), J = f => JSON.parse(fs.readFileSync(f)), sec = +process.argv[3] || (G === 'real' ? 50 : 15);
if (process.argv[4] === 'work') {
  const E = require(T + G + '-sim.js'), D = J(T + G + '.json'), M = J(T + 'meta-' + G + '.json'), ix = {}, X = [], Y = [], R = n => Math.floor(Math.random() * n), end = Date.now() + sec * 1000; E.init(D.f, J(T + (G === 'real' ? 'play.json' : 'play-pocket.json'))); D.c.forEach(c => { ix[(D.sets[c[0]][0] + '-' + c[1]).toUpperCase()] = c[2]; });
  const DK = M.d.map(x => { const l = x[8].flatMap(([k, n]) => Array(n).fill(ix[k.toUpperCase()])); return G === 'real' ? l : {l, e: x[12] || E.energy(l)}; });
  while (Date.now() < end) { const S = E.start(DK[R(DK.length)], DK[R(DK.length)], {sim: 1}), Q = []; let t = -1, k = 0; while (S.win == null && k++ < 3000) { if (S.ph === 'main' && S.t !== t) { t = S.t; if (Math.random() < .4) Q.push(E.look(S, 0, +process.env.OLD || 0)); } E.play(S, E.pick(S, 3)); } for (const q of Q) { X.push(q.map(v => +v.toFixed(3))); Y.push(S.win === 0 ? 1 : S.win === 1 ? 0 : .5); } }
  process.send({X, Y}, () => process.exit());
} else {
  let X = [], Y = [], c = 0; for (let i = 0; i < 4; i++) fork(__filename, [G, sec, 'work']).on('message', m => { X = X.concat(m.X); Y = Y.concat(m.Y); if (++c === 4) learn(); });
  function learn() {
    const n = X.length, d = X[0].length, H = +process.env.H || 16, mu = Array(d).fill(0), sd = Array(d).fill(0); X.forEach(x => x.forEach((v, i) => { mu[i] += v / n; })); X.forEach(x => x.forEach((v, i) => { sd[i] += (v - mu[i]) ** 2 / n; })); sd.forEach((v, i) => { sd[i] = Math.sqrt(v) || 1; });
    const N = X.map(x => Float64Array.from(x, (v, i) => (v - mu[i]) / sd[i])), te = Math.floor(n * .9), W = Array.from({length: H}, () => Float64Array.from({length: d + 1}, () => (Math.random() - .5) * .4)), o = new Float64Array(H + 1).map(() => (Math.random() - .5) * .1), h = new Float64Array(H);
    const f = x => { let s = o[H]; for (let j = 0; j < H; j++) { let a = W[j][d]; for (let i = 0; i < d; i++) a += W[j][i] * x[i]; h[j] = Math.tanh(a); s += o[j] * h[j]; } return 1 / (1 + Math.exp(-s)); };
    const ep = Math.max(3, Math.min(12, Math.round(3e6 / n))); for (let e = 0; e < ep; e++) { const lr = .02 * (1 - e / ep) + .001; for (let k = 0; k < te; k++) { const r = Math.floor(Math.random() * te), x = N[r], g = (Y[r] - f(x)) * lr; for (let j = 0; j < H; j++) { const q = g * o[j] * (1 - h[j] * h[j]), w = W[j]; for (let i = 0; i < d; i++) w[i] += q * x[i]; w[d] += q; o[j] += g * h[j]; } o[H] += g; } }
    let L = 0, ac = 0; for (let k = te; k < n; k++) { const v = f(N[k]); L -= Y[k] * Math.log(v + 1e-9) + (1 - Y[k]) * Math.log(1 - v + 1e-9); ac += (v > .5) === (Y[k] > .5); }
    const r = v => +v.toPrecision(4), out = fs.existsSync(OUT) ? J(OUT) : {d: []}; out.judge = {m: mu.map(r), s: sd.map(r), W: W.map(w => [...w].map(r)), o: [...o].map(r)}; fs.writeFileSync(OUT, JSON.stringify(out)); console.log(G, 'positions', n, 'right', (ac / (n - te) * 100).toFixed(1) + '%', 'loss', (L / (n - te)).toFixed(4));
  }
}
