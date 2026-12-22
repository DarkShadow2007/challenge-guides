// Team of the month: a round robin of test battles between the meta teams (most used + shared),
// run in the real page with the guide's own simulator. Writes public/champions/totm.json.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/champions/totm.js [battles per pairing, default 100] [formats, default "ds"]
// A format that is left out keeps its old result (refresh.js does that when its teams didn't change).
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
const OUT = path.join(__dirname, '../../public/champions/totm.json');
(async () => {
  const n = +process.argv[2] || 100, F = [...(process.argv[3] || 'ds')], Q = 4;
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : {}, out = Object.assign(old, {month:new Date().toISOString().slice(0, 7)});
  const open = async () => {
    const b = await chromium.launch(), p = await b.newPage();
    p.on('console', m => { if (/^rr /.test(m.text())) console.log(m.text()); });
    await p.route(/raw\.githubusercontent/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
    await p.goto('http://localhost:8765/champions/'); await p.waitForFunction(() => window.CHAMPX && window.SIMX, null, {timeout:60000}); await p.waitForTimeout(1500);
    return [b, p];
  };
  /* each format's battles are split into four parts, one browser per processor core at a time */
  const jobs = F.flatMap(f => [...Array(Q).keys()].map(i => [f, i])), parts = {d:[], s:[]};
  const add = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' ? add(a[k] || (Array.isArray(b[k]) ? [] : {}), b[k]) : (a[k] || 0) + b[k]; return a; };
  await Promise.all(Array.from({length:Math.max(1, Math.min(4, os.cpus().length))}, async () => { for (let j; (j = jobs.shift());) { const [b, p] = await open(); parts[j[0]].push(await p.evaluate(([f, n, i, q]) => window.CHAMPX.rrRun(f, n, i, q), [j[0], n, j[1], Q])); await b.close(); } }));
  const [b, p] = await open();
  for (const f of F) { const r = await p.evaluate(([f, n, R]) => window.CHAMPX.rrMeta(f, n, R), [f, n, parts[f].reduce(add, {})]); console.log(f, r.top.n, r.top.w + '%'); out.src = r.src; out[f] = {list:r.list, top:r.top, top3:r.top3, h2h:r.h2h, n:r.n}; }
  await b.close();
  fs.writeFileSync(OUT, JSON.stringify(out));
})();
