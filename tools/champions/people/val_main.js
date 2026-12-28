// val_main.js <seconds> <out.jsonl> [net.json]: positions from battles between the big battles' teams of all main games and who won (for train_val.py), like val_rec.js. One line more per battle: the game's generation in the last field
const {open} = require('./page.js'), fs = require('fs'); const [,, secs, out, net] = process.argv;
const GS = ['red', 'yellow', 'gold', 'crystal', 'ruby', 'emerald', 'firered', 'diamond', 'platinum', 'heartgold', 'black', 'black2', 'x', 'omega-ruby', 'sun', 'ultra-sun', 'lets-go-eevee', 'sword', 'shining-pearl', 'violet'];
(async () => { const w = fs.createWriteStream(out), Q = GS.slice(), N = net && JSON.parse(fs.readFileSync(net)); let n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (Q.length) { const g = Q.shift(), {b, p} = await open('main:' + g), gen = await p.evaluate(N => { if (N) SIMX._test.setNet(N); return GAME.gen; }, N); const end = Date.now() + secs * 1000 / (GS.length / 4);
    while (Date.now() < end) for (const x of await p.evaluate(() => HX.valRec('main', 's'))) { w.write(JSON.stringify([...x, gen]) + '\n'); n++; } await b.close(); } })); w.end(); console.log(n, 'battles'); })();
