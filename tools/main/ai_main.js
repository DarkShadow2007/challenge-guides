// Battle AI in the main games: every big battle's team plays against the others of about the same point in the story, the AI on both sides.
// Win rate of side 0 (the guide's AI) for pairs of AI versions, same teams and dice for each pair. Site served on port 8765.
// A third entry in a pair: {"net":"file.json","b":0.7} = with this network for the choice of moves (see tools/champions/people), "pnp"/"dsw"/"k" = other numbers of the engine.
// node tools/main/ai_main.js emerald,sword [battles per pair of teams] ['[[3839,255],[7935,255]]'] ['{"mist":1}' = also count avoidable mistakes]
const {chromium} = require('playwright');
(async () => {
  const GS = (process.argv[2] || 'emerald').split(','), n = +process.argv[3] || 4, combos = JSON.parse(process.argv[4] || '[[3839,255],[255,255]]'), o = JSON.parse(process.argv[5] || '{}');
  const fs = require('fs'), NETS = Object.fromEntries(combos.map(c => c[2] && c[2].net).filter(Boolean).map(f => [f, JSON.parse(fs.readFileSync(f))]));
  const b = await chromium.launch(), tot = {};
  for (const G of GS) {
    const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await p.goto('http://localhost:8765/main/play/?g=' + G); await p.waitForFunction(() => typeof BOSS !== 'undefined' && BOSS.length && SIMX && SIMX._test, null, {timeout: 20000});
    const r = await p.evaluate(async ([n, combos, o, NETS]) => {
      const T = SIMX._test, out = {}, own = T.net(); T.poolOff(); const D = BOSS.map((x, i) => ({i, F: bossFoes(i, 0), lv: Math.max(...bossFoes(i, 0).map(f => f.lv))})).filter(d => d.F.length > 1 && d.F.every(f => f.m && f.mv.length && f.mv.some(m => (MV[m] || m).c !== 0)));
      const P = []; D.forEach((a, x) => { for (const y of [x - 3, x - 1, x + 1, x + 2, x + 4]) { const f = D[y]; if (f && Math.abs(a.F.length - f.F.length) <= 1) P.push([a, f]); } });
      for (const ab of combos) { const M = o.mist ? T.mist(1) : null, q = out[JSON.stringify(ab)] = {w: 0, n: 0, t: 0, e: []}; T.setAI(ab[0], ab[1]); const X2 = ab[2] || {}; T.setNet(X2.net ? NETS[X2.net] : own); T.setPNP(Object.assign({b: .7, sw: 0, k: 1}, X2.pnp)); T.setDSW(X2.dsw || {}); T.setK(X2.k || {}); if (X2.b != null) T.setPNP({b: X2.b});
        for (const [a, f] of P) { T.setOpp(f.i, 0); T.setFmt('s'); const sets = a.F.map(v => ({m: v.m, mv: v.mv.map(m => typeof m === 'object' ? m : ({n: (MV[m] || {}).n || m})), nat: '', ev: v.ev || null, ab: v.ab && v.ab.n ? v.ab : {n: v.ab || ''}, i: v.it && v.it.n || v.it || v.i || '', iv: v.iv, lv: f.lv, r: [], role: '', tested: 1})); let w = 0;
          for (let i = 0; i < n; i++) { T.seed(7000 + i + f.i * 100 + a.i); await T.newBattle(1, 1, sets, 0); const B = T.B; if (!B) break; let t = 0; while (!B.over && t < 120) { await T.doTurn(T.chooseAI(0)); t++; } w += B.win ? 1 : 0; q.n++; q.t += t; }
          q.w += w; q.e.push(w); }
        if (M) q.m = Object.entries(M.c).sort((x, y) => y[1] - x[1]).slice(0, 25), q.act = M.act; T.mist(0); }
      return out; }, [n, combos, o, NETS]);
    for (const [k, v] of Object.entries(r)) { const t = tot[k] = tot[k] || {w: 0, n: 0}; t.w += v.w; t.n += v.n; console.log(G.padEnd(10), k.replace(/[\w./-]*\//g, '').padEnd(12), (v.w / v.n * 100).toFixed(1) + '%', 'n', v.n, 'turns', (v.t / v.n).toFixed(1), v.m ? JSON.stringify(v.act) + ' ' + v.m.map(x => x.join(' ')).join(', ') : ''); }
    if (errs.length) console.log('errors', G, errs.slice(0, 3)); await p.close();
  }
  if (GS.length > 1) for (const [k, v] of Object.entries(tot)) console.log('all', k, (v.w / v.n * 100).toFixed(2) + '%', 'n', v.n); await b.close();
})();
