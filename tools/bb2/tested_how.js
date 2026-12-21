// "How to play it" for every boss team in public/bb2/tested.json: plays each tested team against its boss in the page's own
// simulator and stores e.how = {dm:[[key, move], ...] main damage, sp:[[key, move, % of battles], ...] support moves, th:[key, KOs per battle] the boss's biggest threat, w: win share in these battles}.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/tested_how.js [battles per boss, default 60]
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const n = +process.argv[2] || 60, file = path.join(__dirname, '../../public/bb2/tested.json'), b = await chromium.launch(), p = await b.newPage();
  await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  await p.goto('http://localhost:8765/bb2/'); await p.waitForFunction(() => typeof SIMX !== 'undefined' && SIMX && typeof BYK !== 'undefined', null, {timeout:60000}); await p.waitForTimeout(1500);
  const how = await p.evaluate(async n => {
    const T = SIMX._test, tt = await (await fetch('tested.json')).json(), out = {};
    for (const key of Object.keys(tt.T)) {
      const e = tt.T[key], [bi, vi] = key.split(':').map(Number);
      const sets = e.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1}));
      if (sets.some(s => !s.m)) continue;
      T.setOpp(bi, vi); const dm = {}, sm = {}, ko = {}; let w = 0, N = 0;
      for (let i = 0; i < n; i++) {
        T.seed(7000 + i); await T.newBattle(1, 1, sets, e.lead); const B = T.B; if (!B) break;
        const k0 = nm => { const m = B.sides[0].mons.find(x => x.n === nm); return m && m.m ? m.m.k : null; }, k1 = nm => { const m = B.sides[1].mons.find(x => x.n === nm); return m && m.m ? m.m.k : null; };
        let t = 0; while (!B.over && t < 150) { await T.doTurn(T.chooseAI(0)); t++; }
        N++; if (B.win) w++;
        for (const [x, v] of Object.entries(B.dmv || {})) { const [a, mv] = x.split('|'), k = k0(a); if (k) dm[k + '|' + mv] = (dm[k + '|' + mv] || 0) + v; }
        for (const x in B.smv || {}) { const [a, mv] = x.split('|'), k = k0(a); if (k) sm[k + '|' + mv] = (sm[k + '|' + mv] || 0) + 1; }
        for (const [x, v] of Object.entries(B.koBy || {})) if (x[0] === '1') { const k = k1(x.slice(2)); if (k) ko[k] = (ko[k] || 0) + v; }
      }
      if (!N) continue;
      const th = Object.entries(ko).sort((a, b) => b[1] - a[1])[0];
      out[key] = {dm:Object.entries(dm).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k.split('|')),
        sp:Object.entries(sm).sort((a, b) => b[1] - a[1]).map(([k, v]) => [...k.split('|'), Math.round(v / N * 100)]).filter(z => z[2] >= 25).slice(0, 2),
        th:th && th[1] / N >= .3 ? [th[0], Math.round(th[1] / N * 10) / 10] : null, w:Math.round(w / N * 100) / 100};
    }
    return out;
  }, n);
  const d = JSON.parse(fs.readFileSync(file, 'utf8')); let c = 0;
  for (const [k, h] of Object.entries(how)) if (d.T[k]) { const {w, ...rest} = h; d.T[k].how = rest; c++; if (Math.abs(w - d.T[k].wr) > .1) console.log('note', k, d.T[k].bn, 'tested', d.T[k].wr, 'now', w); }
  fs.writeFileSync(file, JSON.stringify(d)); console.log('how for', c, 'of', Object.keys(d.T).length);
  await b.close();
})();
