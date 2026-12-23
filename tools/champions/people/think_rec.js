// think_rec.js <d|s> <seconds> <out prefix> [net.json] [val.json]: both sides plan ahead in real match-ups; writes what they picked as rows for train_pol.py (the quick AI learns from the slow one). net / val = the networks planning uses, else the site's
const {open} = require('./page.js'), fs = require('fs'), path = require('path'); const [,, F, secs, out, net, val] = process.argv, DL = process.env.DL || '.';
(async () => {
  const G = fs.readFileSync(path.join(DL, F + '.jsonl'), 'utf8').trim().split('\n'), J = net && JSON.parse(fs.readFileSync(net)), N = J ? J.w ? J : J[F] : null; let n = 0, id = 1e6;
  await Promise.all(Array.from({length:+process.env.PAGES || 4}, async (_, i) => { const {b, p} = await open(), w = fs.createWriteStream(out + i + '.jsonl'), end = Date.now() + secs * 1000; if (val) await p.evaluate(v => SIMX._test.setVal(v), JSON.parse(fs.readFileSync(val)));
    while (Date.now() < end) { const part = Array.from({length:10}, () => ({id:id++, S:JSON.parse(G[Math.random() * G.length | 0]).S})), R = await p.evaluate(([part, F, N]) => HX.thinkRec(part, F, N), [part, F, N]); n += R.length; if (R.length) w.write(R.join('\n') + '\n'); }
    w.end(); await b.close(); })); console.log(F, n, 'choices');
})();
