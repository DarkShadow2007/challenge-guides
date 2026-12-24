// learn_play.js [minutes] [rounds] [on: keep learning from the last play.json] : teaches the quick AI of the real-card battles how to play each top deck -> public/tcg/play.json
// All top decks play each other. In every game each side gets small random changes to its habits (how much a card is wanted, which Pokémon gets Energy, who is
// Active, what is played); what wins more is kept, round after round. Needs no lists of rules for a deck. Afterwards: `node sim_bias.js`.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), T = path.join(__dirname, '../../public/tcg/');
const E = require(T + 'real-sim.js'), D = JSON.parse(fs.readFileSync(T + 'real.json')), M = JSON.parse(fs.readFileSync(T + 'meta-real.json')), ix = {}; E.init(D.f);
D.c.forEach(c => { ix[(D.sets[c[0]][0] + '-' + c[1]).toUpperCase()] = c[2]; }); const DK = M.d.map(x => x[8].flatMap(([k, n]) => Array(n).fill(ix[k.toUpperCase()])));
const R = n => Math.floor(Math.random() * n), STEP = 9;
const keys = DK.map(l => { const o = []; for (const n of new Set(l.map(f => D.f[f][0]))) { const c = E.card(l.find(f => D.f[f][0] === n)); o.push(['n', n]); if (!c.k) { o.push(['e', n], ['g', n]); if (c.act || !c.st) o.push(['p', n]); } else if (c.k === 1) o.push(['p', n]); } return o; });
const mk = (K, v) => { const w = {n: {}, e: {}, g: {}, p: {}}; K.forEach(([k, n], i) => { if (v[i]) w[k][n] = v[i]; }); return w; };
if (process.argv[2] === 'work') { process.on('message', ({V, ms}) => { const t0 = Date.now(), O = keys.map(K => ({n: 0, w: 0, a: K.map(() => 0), s: K.map(() => 0)})); let er = 0; while (Date.now() - t0 < ms) { const d = [R(DK.length), R(DK.length)], x = d.map(i => keys[i].map(() => R(2) ? 1 : -1)); try { const S = E.start(DK[d[0]], DK[d[1]], {sim: 1, wt: d.map((i, j) => mk(keys[i], V[i].map((v, q) => v + x[j][q] * STEP)))}), w = E.finish(S); d.forEach((i, j) => { const r = w === j ? 1 : w === 2 ? .5 : 0, o = O[i]; o.n++; o.w += r; x[j].forEach((s, q) => { o.a[q] += s * r; o.s[q] += s; }); }); } catch (e) { er++; } } process.send({O, er}); }); }
else (async () => {
  const min = +process.argv[2] || 40, rounds = +process.argv[3] || 10, out = T + 'play.json', nW = Math.min(4, os.cpus().length); let V = keys.map(K => K.map(() => 0));
  if (process.argv[4] === 'on' && fs.existsSync(out)) { const old = JSON.parse(fs.readFileSync(out)); V = keys.map((K, i) => { const o = old.find(y => y.id === M.d[i][0]); return K.map(([k, n]) => o && o.w[k][n] || 0); }); }
  const W = Array.from({length: nW}, () => cp.fork(__filename, ['work']));
  const save = () => fs.writeFileSync(out, JSON.stringify(DK.map((l, i) => { const c = {}; l.forEach(f => { c[D.f[f][0]] = (c[D.f[f][0]] || 0) + 1; }); return {id: M.d[i][0], L: Object.entries(c), w: mk(keys[i], V[i].map(v => Math.abs(v) < 2 ? 0 : Math.round(v)))}; })));
  for (let r = 0; r < rounds; r++) { const L = await Promise.all(W.map(w => new Promise(ok => { w.once('message', ok); w.send({V, ms: min * 60000 / rounds}); }))); let big = 0, er = 0, n = 0; L.forEach(l => { er += l.er; });
    V = V.map((v, i) => { const O = L.map(l => l.O[i]), N = O.reduce((a, o) => a + o.n, 0), m = O.reduce((a, o) => a + o.w, 0) / N; n += N; return v.map((x, q) => { const a = O.reduce((s, o) => s + o.a[q], 0), s = O.reduce((t, o) => t + o.s[q], 0), ef = 2 * (a - m * s) / N, se = 1 / Math.sqrt(N); if (Math.abs(ef) > 3 * se) big++; const sh = ef * ef / (ef * ef + se * se); return Math.max(-60, Math.min(60, x + 420 * ef * sh * (r < rounds * .6 && process.argv[4] !== 'on' ? 1 : .5))); }); });
    save(); console.log('round', r + 1, 'games', n / 2, 'clear effects', big, 'errors', er); }
  W.forEach(w => w.kill());
})();
