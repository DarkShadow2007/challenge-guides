// Team of the month: a round robin of test battles between the meta teams (most used + shared),
// run in the real page with the guide's own simulator. Writes public/champions/totm.json.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/champions/totm.js [battles per pairing, default 100]
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const n = +process.argv[2] || 100;
  const out = {month:new Date().toISOString().slice(0, 7)};
  /* the two formats are independent: one browser each */
  const run = async f => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('console', m => { if (/^rr /.test(m.text())) process.stdout.write('\r' + m.text() + '   '); });
  await p.route(/raw\.githubusercontent/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  await p.goto('http://localhost:8765/champions/'); await p.waitForFunction(() => window.CHAMPX && window.SIMX, null, {timeout:60000}); await p.waitForTimeout(1500);
  const r = await p.evaluate(([f, n]) => window.CHAMPX.rrMeta(f, n), [f, n]); console.log('\n' + f, r.top.n, r.top.w + '%'); await b.close(); return r;
  };
  const R = await Promise.all(['d', 's'].map(run));
  ['d', 's'].forEach((f, i) => { const r = R[i]; out.src = r.src; out[f] = {list:r.list, top:r.top, top3:r.top3, h2h:r.h2h, n:r.n}; });
  fs.writeFileSync(path.join(__dirname, '../../public/champions/totm.json'), JSON.stringify(out));
})();
