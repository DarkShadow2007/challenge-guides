// "Which type should I pick?": how hard a mono-type run is, per type, for BB2 and every main game.
// node tools/bb2/mono_rank.js [bb2 | game ids, e.g. red,gold | all = default]: needs a server for public/ on port 8765 (all games: about 20 minutes).
// For every big battle before the credits the guide builds its own team of that type (what you can have by then, level cap) and plays 24 test battles.
// Writes public/bb2/mono-rank.json and public/main/mono-rank.json: {game id: {T: per type [average win %, lowest win %, battle it belongs to, battles below 60 %, all battles,
// stage of the first Pokémon, families], e:1 = no simulator for this game: only an estimate from the type chart, the first number is just for the order}}
const fs = require('fs'), path = require('path'), {open} = require('../champions/people/page.js');
const PUB = path.join(__dirname, '../../public'), W = process.argv[2] || 'all';
const main = require('vm').runInNewContext('window = {};' + fs.readFileSync(PUB + '/main/packs.js', 'utf8') + ';window', {}).PACKS.map(x => x.id), todo = W === 'all' ? ['bb2', ...main] : W.split(',');
/* games without practice battles have no simulator to open */
const plain = async g => { const b = await require('playwright').chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:8765/main/play/?g=' + g); await p.waitForFunction(() => { try { return BOSS.length > 0; } catch (e) { return false; } }, null, {timeout:20000}); await p.waitForTimeout(1500); return {b, p}; };
const run = async () => {
  const nap = ms => new Promise(r => setTimeout(r, ms)), clear = () => { for (const k in PTC) delete PTC[k]; MOG.clear(); MOC.clear(); };
  for (let i = 0; i < 40 && !(WORLDX && WORLDX.data); i++) await nap(250); Object.assign(RNS, {nev:0, nos:0, nz:0}); BOX.clear();
  const no = !!(G.no && G.no.sim), T = []; if (!no && SIMX._test.poolOff) SIMX._test.poolOff();
  const B = BOSS.map((b, i) => i).filter(i => BOSS[i].st < POST);
  for (let t = 0; t < TY.length; t++) {
    RNS.ty = TY[t]; clear(); let first = 0; while (first <= POST && !moFam(t, first).size) first++; const fam = moFam(t, POST).size; if (!fam || first >= POST) { T.push(null); continue; }
    let s = 0, n = 0, low = null, at = -1, hard = 0;
    for (const bi of B) {
      if (BOSS[bi].st < first) continue; let w;
      if (no) { const F = bossFoes(bi, 0).filter(f => f.m); if (!F.length) continue; w = F.reduce((a, f) => a + Math.log2(Math.max(.25, dm(t, f.m.t))) - .7 * Math.log2(Math.max(.25, ...foeAtk({mv:f.mv || [], t:f.m.t}).map(x => dm(x, [t])))), 0) / F.length; }
      else { const X = SDBG('X'), P = X.availPool(bi).filter(m => moOk(m.m || m)); if (!P.length) continue; const q = await SDBG('quick')(P, bi, 0, X.capFor(bi)); if (!q || !q.sets.length) continue; const r = await SDBG('faints')(bi, 0, q.sets, q.lead, 24, 8123, () => false); if (!r) continue; w = r.w / r.n * 100; }
      s += w; n++; if (low == null || w < low) { low = w; at = bi; } if (w < 60) hard++;
    }
    T.push(n ? [no ? Math.round(s / n * 100) : Math.round(s / n), no ? 0 : Math.round(low), at, no ? 0 : hard, n, first, fam] : null);
  }
  return no ? {T, e:1} : {T};
};
(async () => {
  const out = {}, L = todo.slice(), t0 = Date.now();
  await Promise.all([0, 1, 2, 3].map(async () => { while (L.length) { const g = L.shift(); try { const {b, p} = await (/^legends/.test(g) ? plain(g) : open(g === 'bb2' ? 'bb2' : 'main:' + g)); out[g] = await p.evaluate(`(${run})()`); await b.close(); console.log(g, Math.round((Date.now() - t0) / 1000) + 's', out[g].T.map((x, i) => i + ':' + (x ? x[0] + '/' + x[1] : '-')).join(' ')); } catch (e) { console.log(g, 'FAILED', String(e.message).slice(0, 200)); } } }));
  if (out.bb2) fs.writeFileSync(PUB + '/bb2/mono-rank.json', JSON.stringify({bb2:out.bb2})); const F = PUB + '/main/mono-rank.json', old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {}; delete out.bb2; if (Object.keys(out).length) fs.writeFileSync(F, JSON.stringify(Object.assign(old, out)));
  console.log('done', Math.round((Date.now() - t0) / 1000) + 's'); process.exit(0);
})();
