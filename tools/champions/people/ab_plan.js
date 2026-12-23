// ab_plan.js <d|s> <seconds> <val.json|-> '<[{"vn":1}, ...]>': planning against planning. Each version's settings (PLN) against the site's own, every match-up twice with sides swapped.
// ms = thinking time per decision, new/old
const {open} = require('./page.js'), fs = require('fs'); const [,, F, secs, val, vars, base] = process.argv, V = JSON.parse(vars), VN = val === '-' ? null : JSON.parse(fs.readFileSync(val));
(async () => {
  const R = await Promise.all(Array.from({length:+process.env.PAGES || 4}, (_, i) => i).map(async w => { const {b, p} = await open(); const r = await p.evaluate(async ([F, secs, VN, V, BS, NQ]) => {
    const ev = DBG, T = SIMX._test, out = V.map(() => [0, 0]); if (VN) T.setVal(VN); if (NQ) for (const k of ['d', 's']) T.net()[k + 'q'] = {w:NQ[k].w.map(a => Float64Array.from(a))}; await ev('winLoad()'); ev("FMT = '" + F + "'"); T.poolOff();
    const L = F === 'd' ? ev('WIN').T : ev("oppList()").filter(o => o.g === 'u' || o.g === 'x'), play = ev('playT'), end = performance.now() + secs * 1000, tm = V.map(() => 0);
    while (performance.now() < end) { const a = L[Math.random() * L.length | 0], c = L[Math.random() * L.length | 0]; if (a === c) continue; const g = Math.random() * 1e6 | 0; /* both battles of a pair meet the same enemy lead */
      for (let i = 0; i < V.length; i++) for (const s of [0, 1]) { T.setPLN({all:1, by:s ? [BS, V[i]] : [V[i], BS]}); const t0 = performance.now(), q = await (SDBG('FLN = ' + g), play({mons:a.mons, foe:c}, 1)); tm[i] += performance.now() - t0; out[i][0] += s ? 1 - q.w : q.w; out[i][1]++; } }
    return out.map((x, i) => [...x, tm[i]]); }, [F, +secs, VN, V, JSON.parse(base || '{}'), process.env.NETQ ? JSON.parse(fs.readFileSync(process.env.NETQ)) : null]); await b.close(); return r; }));
  V.forEach((v, i) => { const s = k => R.reduce((t, r) => t + r[i][k], 0), n = s(1), q = s(0) / n; console.log(F, JSON.stringify(v), (q * 100).toFixed(1) + '%', '±' + (196 * Math.sqrt(q * (1 - q) / n)).toFixed(1), n, 'battles', (s(2) / n).toFixed(0) + ' ms/battle'); });
})();
