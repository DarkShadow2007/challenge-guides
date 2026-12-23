// ab_net.js <d|s> <seconds> <net.json> ['[{"b":0.7}]']: a new move-choice network against the one on the site, everything else the same, every match-up twice with sides swapped. THINK=1: both also plan ahead. 50% = no better
const {open} = require('./page.js'), fs = require('fs'); const [,, F, secs, net, vars = '[{}]'] = process.argv, J = JSON.parse(fs.readFileSync(net)), NET = J.w ? J : J[F], V = JSON.parse(vars);
(async () => {
  const R = await Promise.all(Array.from({length:+process.env.PAGES || 4}, async () => { const {b, p} = await open(); const r = await p.evaluate(async ([F, secs, NET, V, THINK]) => {
    const ev = DBG, T = SIMX._test, out = V.map(() => [0, 0]); await ev('winLoad()'); ev("FMT = '" + F + "'"); T.poolOff(); T.setAI(3839, 3839); if (THINK) T.setPLN({all:1}); const old = T.net()[F];
    const L = F === 'd' ? ev('WIN').T : ev("oppList()").filter(o => o.g === 'u' || o.g === 'x'), play = ev('playT'), end = performance.now() + secs * 1000;
    while (performance.now() < end) { const a = L[Math.random() * L.length | 0], c = L[Math.random() * L.length | 0]; if (a === c) continue; const g = Math.random() * 1e6 | 0; /* both battles of a pair meet the same enemy lead */ for (let i = 0; i < V.length; i++) { T.setPNP(V[i]); for (const s of [0, 1]) { T.setPNP({n:s ? [old, NET] : [NET, old]}); const q = await (SDBG('FLN = ' + g), play({mons:a.mons, foe:c}, 1)); out[i][0] += s ? 1 - q.w : q.w; out[i][1]++; } } }
    return out; }, [F, +secs, NET, V, process.env.THINK ? 1 : 0]); await b.close(); return r; }));
  V.forEach((v, i) => { const w = R.reduce((t, r) => t + r[i][0], 0), n = R.reduce((t, r) => t + r[i][1], 0), q = w / n; console.log(F, JSON.stringify(v), (q * 100).toFixed(1) + '%', '±' + (196 * Math.sqrt(q * (1 - q) / n)).toFixed(1), n, 'battles'); });
})();
