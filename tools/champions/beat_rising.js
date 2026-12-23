// beat_rising.js [n=16]: "Who beats the rising ones" in the Pokédex. Takes the rising Pokémon the site shows (rising() in champ.js) and lets the 80 most used Pokémon
// fight each of them one-on-one, n battles, both played by the AI with their usual sets. Writes public/champions/history.json: cr = {d|s: {r: [rising], L: [[k, [% won against each]]]}}
// Runs after history.js (refresh.js does it weekly). In doubles this leaves the partners out; the site says so.
const {open} = require('./people/page.js'), fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public/champions/history.json'), N = +process.argv[2] || 16, PG = +process.env.PAGES || 3;
(async () => {
  const H = JSON.parse(fs.readFileSync(P)); H.cr = {};
  const pg = []; for (let i = 0; i < PG; i++) pg.push(await open());
  await Promise.all(pg.map(async ({p}) => { await p.evaluate(() => { DBG('hisLoad()'); }); await p.waitForFunction(() => DBG('!!(HIS && HIS.d)'), null, {timeout:20000}); }));
  for (const f of ['d', 's']) {
    const R = await pg[0].p.evaluate(f => DBG(`(FMT='${f}',rising().filter(x=>x[3]&&x[1]>x[2]&&setOf(x[0],'${f}')).slice(0,8).map(x=>x[0]))`), f); if (R.length < 3) { console.log(f, 'too few rising'); continue; }
    const C = await pg[0].p.evaluate(f => DBG(`metaFoes('${f}',80).map(t=>t.k)`), f), out = {};
    await Promise.all(pg.map(({p}, i) => (async () => { for (let j = i; j < C.length; j += PG) out[C[j]] = await p.evaluate(async ([k, R, f, N]) => { const S = q => DBG(`simSet(fromSet('${q}',setOf('${q}','${f}')))`), a = S(k), o = []; for (const r of R) { const q = DBG(`BYK.get('${r}').d===BYK.get('${k}').d`) ? null : await SIMX.duel(a, S(r), 50, N); o.push(q ? Math.round((q.a + q.d / 2) / N * 100) : null); } return o; }, [C[j], R, f, N]); })()));
    const sc = v => { const w = v.filter(x => x !== null); return w.length < R.length - 2 ? -1 : w.reduce((a, x) => a + (x >= 60 ? 1 : 0) + x / 100, 0) / w.length; }, used = new Set(), dex = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(path.dirname(P), 'data.json'))).mons.map(m => [m[0], m[2]]));
    H.cr[f] = {r:R, L:Object.entries(out).sort((a, b) => sc(b[1]) - sc(a[1])).filter(([k]) => !used.has(dex[k]) && used.add(dex[k])).slice(0, 6)};
    console.log(f, R.join(), JSON.stringify(H.cr[f].L));
  }
  for (const {b} of pg) await b.close(); fs.writeFileSync(P, JSON.stringify(H));
})();
