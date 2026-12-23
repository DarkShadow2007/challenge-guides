// val_rec.js <d|s> <seconds> <out.jsonl> [bb2]: plays battles without planning and writes down positions and who won in the end (for train_val.py)
const {open} = require('./page.js'), fs = require('fs'), path = require('path'); const [,, F, secs, out, bb2] = process.argv, DL = process.env.DL || '.';
(async () => {
  const G = bb2 ? null : fs.readFileSync(path.join(DL, F + '.jsonl'), 'utf8').trim().split('\n').filter(l => !/"bot":1/.test(l.slice(0, 40))), w = fs.createWriteStream(out); let n = 0;
  await Promise.all(Array.from({length:+process.env.PAGES || 4}, async (_, i) => { const {b, p} = await open(bb2 ? 'bb2' : 'champions'); const end = Date.now() + secs * 1000;
    while (Date.now() < end) { const part = G && Array.from({length:120}, () => JSON.parse(G[Math.random() * G.length | 0])).map(g => ({f:g.f, S:g.S}));
      const r = await p.evaluate(([part, F, g0]) => HX.valRec(part, F, g0), [part, F, n + i * 1e7]); for (const x of r) { w.write(JSON.stringify(x) + '\n'); n++; } }
    await b.close(); })); w.end(); console.log(F, n, 'battles');
})();
