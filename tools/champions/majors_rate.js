// majors_rate.js [seconds, default 240]: how every team in majors.json does against today's tournament teams (winners.json), played by the engine; saved as a whole % in the file.
// Run after majors.js, after a new regulation and after a change to the battle AI. public/ has to be served on port 8765
const fs = require('fs'), path = require('path'), {open} = require('./people/page.js'), secs = +process.argv[2] || 240, OUT = path.join(__dirname, '../../public/champions/majors.json');
(async () => {
  const J = JSON.parse(fs.readFileSync(OUT)), n = J.teams.length, w = Array(n).fill(0), g = Array(n).fill(0); let at = 0; const end = Date.now() + secs * 1000;
  await Promise.all(Array.from({length:4}, async () => { const {b, p} = await open(); await p.evaluate(async () => { const ev = DBG; await ev('winLoad()'); ev('majLoad()'); while (!ev('MAJ').T) await new Promise(r => setTimeout(r, 50)); ev("FMT = 'd'"); SIMX._test.poolOff(); });
    while (Date.now() < end) { const L = []; for (let i = 0; i < 40; i++) L.push(at++ % n); const r = await p.evaluate(async L => { const T = DBG('MAJ').T, W = DBG('WIN').T, play = DBG('playT'), o = []; for (const i of L) { const q = await play({mons:T[i].mons, foe:W[Math.random() * W.length | 0]}, 4); o.push([i, q.w, q.n]); } return o; }, L); for (const [i, a, c] of r) { w[i] += a; g[i] += c; } }
    await b.close(); }));
  const m = w.reduce((a, b) => a + b, 0) / g.reduce((a, b) => a + b, 0), sd = Math.sqrt(w.reduce((s, x, i) => s + (x / g[i] - m) ** 2, 0) / n), nz = Math.sqrt(m * (1 - m) / g[0]), keep = Math.max(0, 1 - nz * nz / sd / sd); // pulled towards the average as far as luck explains the spread
  J.teams.forEach((t, i) => { t[4] = Math.round((m + (w[i] / g[i] - m) * keep) * 100); }); fs.writeFileSync(OUT, JSON.stringify(J));
  console.log(n, 'teams', g[0], 'battles each, average', (m * 100).toFixed(1), 'spread', (sd * 100).toFixed(1), 'kept', keep.toFixed(2)); const by = {}; J.teams.forEach(t => { const r = J.ev[t[0]][3]; (by[r] = by[r] || []).push(t[4]); (by[r + ' top 16'] = by[r + ' top 16'] || []); if (t[1] <= 16) by[r + ' top 16'].push(t[4]); }); for (const r in by) console.log(r, (by[r].reduce((a, b) => a + b, 0) / by[r].length).toFixed(1));
})();
