// ab.js <d|s> <seconds> <net.json> '<[{"b":2,"sw":0}, ...]>': plays the network's version of the AI against the current one.
// Every match-up is played twice with the sides swapped. Prints the new version's wins (50% = no better). With "think":1 both plan ahead too.
const {open} = require('./page.js'), fs = require('fs'); const [,, F, secs, net, vars, base] = process.argv, V = JSON.parse(vars), NET = net === '-' ? null : JSON.parse(fs.readFileSync(net));
(async () => {
  const R = await Promise.all(Array.from({length:+process.env.PAGES || 3}, (_, i) => i).map(async w => { const {b, p} = await open(); const r = await p.evaluate(async ([F, secs, NET, V, base, w]) => {
    const ev = DBG, T = SIMX._test, out = V.map(() => [0, 0]); if (NET) T.setNet(NET); await ev('winLoad()'); ev("FMT = '" + F + "'"); T.poolOff();
    const L = F === 'd' ? ev('WIN').T : ev("oppList()").filter(o => o.g === 'u' || o.g === 'x'), play = ev('playT'), end = performance.now() + secs * 1000, OLD = base || 1791;
    let g = w * 1e6; while (performance.now() < end) { const a = L[Math.random() * L.length | 0], c = L[Math.random() * L.length | 0]; if (a === c) continue; g++;
      for (let i = 0; i < V.length; i++) { T.setPNP(Object.assign({b:.7, sw:0, k:1}, V[i])); if (V[i].net != null) T.setNet(NET[V[i].net]); for (const s of [0, 1]) { const bit = V[i].bits || 2048 | OLD; T.setAI(s ? OLD : bit, s ? bit : OLD); T.setPLN(Object.assign({all:V[i].think ? 1 : 0, mg:.03, t:2}, V[i].pln)); SDBG('FLN = ' + g); /* both battles of a pair meet the same enemy lead */ const q = await play({mons:a.mons, foe:c}, 1); out[i][0] += s ? 1 - q.w : q.w; out[i][1]++; } } }
    return out; }, [F, +secs, NET, V, +base || 0, w]); await b.close(); return r; }));
  V.forEach((v, i) => { const w = R.reduce((t, r) => t + r[i][0], 0), n = R.reduce((t, r) => t + r[i][1], 0), q = w / n; console.log(F, JSON.stringify(v), (q * 100).toFixed(1) + '%', '±' + (196 * Math.sqrt(q * (1 - q) / n)).toFixed(1), n, 'battles'); });
})();
