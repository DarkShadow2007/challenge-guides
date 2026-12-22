// bias.js [seconds] [url]: which Pokemon does the simulator overrate? Tournament teams play each other; every Pokemon's win rate there minus its real tournament
// win rate (both against the average, small samples pulled towards 0) goes into sets.json as usage.d.eb (percentage points). "Fix my weak spot" takes it off.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), F = path.join(__dirname, '../../public/champions/sets.json'), secs = +process.argv[2] || 75, URL = process.argv[3] || 'http://localhost:8765/champions/';
(async () => {
  const R = await Promise.all([0, 1, 2, 3].map(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.route(/raw\.githubusercontent/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
    await p.addInitScript(() => localStorage.setItem('ch:tour', '1')); await p.goto(URL); await p.waitForFunction(() => window.SIMX && window.CHAMPX, null, {timeout:20000}); const r = await p.evaluate(s => CHAMPX.engRate(s), secs); await b.close(); return r; }));
  const o = {}; for (const r of R) for (const k in r) { const x = o[k] = o[k] || [0, 0]; x[0] += r[k][0]; x[1] += r[k][1]; }
  const J = JSON.parse(fs.readFileSync(F)), U = J.usage.d, eb = {}; for (const k in o) { const w = U.wr.m[k]; if (!w || o[k][1] < 60) continue; eb[k] = Math.round(((o[k][0] / o[k][1] * 100 - 50) - (w[0] - U.wr.avg)) * o[k][1] / (o[k][1] + 300) * 10) / 10; }
  if (Object.keys(eb).length < 30) { console.error('too few'); process.exit(1); } U.eb = eb; fs.writeFileSync(F, JSON.stringify(J)); const S = Object.entries(eb).sort((a, b) => b[1] - a[1]);
  console.log(Object.keys(eb).length, 'Pokemon, most overrated', S.slice(0, 5).join(' '), 'most underrated', S.slice(-5).join(' '));
})();
