/* Measures every sound of public/bsnd.js: is it there, not too quiet, not too loud (above 1 it would crackle), does it end?
   node tools/robot/snd.js      about 10 seconds, last line OK or PROBLEMS. It can't say whether a sound is nice: for that somebody has to listen. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank'); await p.evaluate(() => { window.SFXT = 1; window.BFX = {snd: 1}; });
  await p.addScriptTag({content: fs.readFileSync(path.join(__dirname, '../../public/bsnd.js'), 'utf8')});
  const R = await p.evaluate(async () => {
    const O = [], L = [], one = (n, len, f, loop) => O.push([n, len, f, loop]);
    for (let t = 0; t < 18; t++) { one('type ' + t, 2.5, () => BSND.use('', t, 1)); one('status move ' + t, 2.5, () => BSND.use('', t, 0)); one('hit ' + t, 2, () => BSND.hit(t)); one('strong hit ' + t, 2, () => BSND.hit(t, 1)); }
    for (const h in BSND.HO) for (const t of [0, 4, 9, 12]) one(h + ' ' + t, 2.5, () => BSND.use(h, t, 1));
    for (const k of ['guard', 'dodge', 'heal', 'come', 'faint', 'glow']) one(k, 3, () => BSND[k]()); one('stat up', 2, () => BSND.stat(1)); one('stat down', 2, () => BSND.stat(0));
    for (const k of ['brn', 'psn', 'tox', 'par', 'frz', 'slp', 'conf']) one(k, 2.5, () => BSND.st(k)); for (const k of ['sr', 'sp', 'ts', 'web', 'tw', 'reflect']) one('side ' + k, 2.5, () => BSND.side(k));
    for (const k in BSND.AM) one('field ' + k, 6, () => BSND.amb([k]), 1);
    for (const [n, len, f, loop] of O) {
      const c = new OfflineAudioContext(1, len * 22050, 22050); BSND.into(c); f(); const d = (await c.startRendering()).getChannelData(0); if (loop) BSND.amb([]);
      let m = 0, e = 0, x = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; e += a * a; if (i > d.length - 2000 && a > x) x = a; }
      L.push([n, m, Math.sqrt(e / d.length), x, loop]);
    }
    return L;
  });
  await b.close(); const bad = R.filter(([, m, , x, loop]) => !(m > (loop ? .003 : .03)) || m > .98 || (loop ? !(x > 0) : x > .01));
  if (process.argv[2]) for (const r of R) console.log(r[0].padEnd(16), 'peak', r[1].toFixed(3), 'average', r[2].toFixed(4));
  for (const r of bad) console.log('!', r[0], 'peak', r[1].toFixed(3), 'end', r[3].toFixed(4));
  console.log(R.length + ' sounds, loudest ' + Math.max(...R.map(r => r[1])).toFixed(2)); console.log(bad.length ? 'PROBLEMS' : 'OK'); process.exit(bad.length ? 1 : 0);
})();
