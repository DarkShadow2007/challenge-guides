// Training data for the doubles picks (PKW in champ.js): random tournament teams, random four and lead on both sides, one battle each.
// node picks.js <seconds> <out.json>   (page served at localhost:8765; run a few side by side, then: python3 picks_fit.py out*.json)
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const [,, secs, out] = process.argv, SRC = path.join(__dirname, '../../public/champions/champ.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route(/raw\.githubusercontent/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  // the page's own functions are private: give this copy of the script a way in
  await p.route(/\/champ\.js/, r => { const t = fs.readFileSync(SRC, 'utf8'), i = t.indexOf('window.CHAMPX = {'); r.fulfill({contentType:'text/javascript', body:t.slice(0, i) + 'window.DBG = s => eval(s);\n' + t.slice(i)}); });
  await p.goto('http://localhost:8765/champions/'); await p.waitForFunction(() => window.SIMX); await p.waitForTimeout(1000);
  const rows = await p.evaluate(async secs => {
    const ev = window.DBG; await ev('winLoad()'); ev("FMT = 'd'");
    const T = ev('WIN').T, BYK = ev('BYK'), X = ev('X'), S = ev('SIMX'), mu = ev('mu1'), foeOf = ev('foeOf'), feat = ev('pkFeat'), info = new Map(), R = n => Math.random() * n | 0;
    const inf = t => { if (!info.has(t)) info.set(t, t.mons.map(ev('pkInfo'))); return info.get(t); };
    const pick = t => { for (;;) { const a = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5).slice(0, 4); if (a.filter(i => BYK.get(t.mons[i].k).tag).length <= 1) return a; } };
    let foes = []; X.bossFoes = () => foes; X.foeLead = f => f;
    const setX = ev('(o => { XO = o; })'), setT = ev("(t => { TEAM = t; BRING = {s:[], d:[]}; OPP = XI; PREV = {key:'', foe:[], best:[]}; })"), push = ev('pushTeam'), rows = [], end = performance.now() + secs * 1000;
    while (performance.now() < end) {
      // teams with an even and an odd number never meet: the fit is checked on the half it hasn't seen
      const half = R(2), P = T.filter((t, i) => i % 2 === half), A = P[R(P.length)], B = P[R(P.length)]; if (A === B) continue;
      const MA = A.mons.map(t => B.mons.map(f => mu(t, f))), MB = B.mons.map(t => A.mons.map(f => mu(t, f)));
      for (let g = 0; g < 4; g++) {
        const a = pick(A), c = pick(B); setX({id:'tt', g:'tt', n:'', mons:B.mons}); foes = c.map(i => foeOf(B.mons[i])); setT(a.map(i => A.mons[i])); push();
        const q = await S._test.autoRun(1, [0, 1]), r3 = L => L.map(x => +x.toFixed(3)); rows.push([half, q.w, r3(feat(inf(A), MA, a, a.slice(0, 2))), r3(feat(inf(B), MB, c, c.slice(0, 2)))]);
      }
    }
    return rows;
  }, +secs);
  fs.writeFileSync(out, JSON.stringify(rows)); console.log(rows.length, 'battles, first side won', rows.reduce((s, x) => s + x[1], 0) / rows.length); await b.close();
})();
