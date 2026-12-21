// "How to play it" for every boss team in public/bb2/tested.json: plays each tested team against its boss in the page's own
// simulator and stores e.how = {dm:[[key, move], ...] main damage, sp:[[key, move, % of battles], ...] support moves, th:[key, KOs per battle] the boss's biggest threat, w: win share in these battles}.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/tested_how.js [battles per boss, default 60]
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const n = +process.argv[2] || 60, file = path.join(__dirname, '../../public/bb2/tested.json'), b = await chromium.launch(), p = await b.newPage();
  await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  await p.goto('http://localhost:8765/bb2/'); await p.waitForFunction(() => typeof SIMX !== 'undefined' && SIMX && typeof BYK !== 'undefined', null, {timeout:60000}); await p.waitForTimeout(1500);
  const how = await p.evaluate(async n => {
    const tt = await (await fetch('tested.json')).json(), out = {};
    for (const key of Object.keys(tt.T)) {
      const e = tt.T[key], [bi, vi] = key.split(':').map(Number);
      const sets = e.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1}));
      if (sets.some(s => !s.m)) continue;
      const h = await SIMX.howFor(bi, vi, sets, e.lead, n); if (h) out[key] = h;
    }
    return out;
  }, n);
  const d = JSON.parse(fs.readFileSync(file, 'utf8')); let c = 0;
  for (const [k, h] of Object.entries(how)) if (d.T[k]) { const {w, ...rest} = h; d.T[k].how = rest; c++; if (Math.abs(w - d.T[k].wr) > .1) console.log('note', k, d.T[k].bn, 'tested', d.T[k].wr, 'now', w); }
  fs.writeFileSync(file, JSON.stringify(d)); console.log('how for', c, 'of', Object.keys(d.T).length);
  await b.close();
})();
