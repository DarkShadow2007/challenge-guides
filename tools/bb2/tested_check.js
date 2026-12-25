// Recheck public/bb2/tested.json with the current simulator and data (run after any data or simulator change, e.g. a new hack version):
// - re-measures every tested team (wr) and the guide's own default team at the boss's progress with its best lead (base, dl), the same way the optimizer does
// - re-optimizes entries that got worse by more than 10 points or win less than 90%, with a wider pool (every role of every Pokémon you can have by then)
// - refreshes the "how to play it" tips of changed entries.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/tested_check.js [--dry]
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const dry = process.argv.includes('--dry'), file = path.join(__dirname, '../../public/bb2/tested.json');
  /* the bosses are independent (own seeds), so they are split over one browser per CPU core */
  const N = Math.max(1, Math.min(6, require('os').cpus().length)), pages = [], browsers = [];
  for (let w = 0; w < N; w++) {
  const b = await chromium.launch(), p = await b.newPage(); browsers.push(b); pages.push(p);
  p.on('console', m => { if (/^tc /.test(m.text())) console.log(m.text().slice(3)); });
  await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  await p.goto('http://localhost:8765/bb2/'); await p.waitForFunction(() => typeof SIMX !== 'undefined' && SIMX && typeof BYK !== 'undefined', null, {timeout:60000}); await p.waitForTimeout(1500);
  }
  const p = pages[0];
  const parts = await Promise.all(pages.map((pg, w) => pg.evaluate(async ([w, N]) => {
    const T = SIMX._test, tt = await (await fetch('tested.json')).json(), out = {};
    const toSets = e => e.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1}));
    const ser = v => { const o = {k:v.m.k, mv:v.mv.map(x => x.n), nat:v.nat, ev:v.ev, ab:v.ab && v.ab.n, i:v.i, lv:v.lv, r:v.r}; if (v.iv != null) o.iv = v.iv; if (v.role != null) o.role = v.role; return o; };
    for (const [i, key] of Object.keys(tt.T).entries()) {
      if (i % N !== w) continue;
      const e = tt.T[key], [bi, vi] = key.split(':').map(Number), sets0 = toSets(e); if (sets0.some(s => !s.m)) continue;
      /* an item that exists only once at this point can't be on two Pokémon */
      const sets = itUniq(sets0, Math.min(BOSS[bi].st, POST)), fixI = sets.some((v, j) => v !== sets0[j]);
      BV[bi] = vi; T.setOpp(bi, vi);
      /* a move the Pokémon (or an earlier stage of it) can't learn: say so, after a data update */
      for (const v of sets) { const all = new Set(); for (let m = v.m; m; m = BYK.get(PAR.get(m.k))) m.raw.forEach((x, j) => { if (j % 2 === 0) all.add(norm(MV[x].n)); }); for (const x of v.mv) if (!all.has(norm(x.n))) console.log('tc ' + key + ' ' + e.bn + ': ' + v.m.n + ' can\'t learn ' + x.n); }
      const wr = await T.evalTeam(sets, e.lead, 1000, 99991);
      setStage(Math.min(BOSS[bi].st, POST)); const s = document.querySelector('#tgt'); s.value = String(bi); s.dispatchEvent(new Event('change', {bubbles:true})); BV[bi] = vi; fillTeam(); await new Promise(r => setTimeout(r, 400)); while (SIMX.busy) await new Promise(r => setTimeout(r, 50));
      /* the guide's team with its best lead (each lead 100 battles, then the best one 1000) */
      const def = (LASTT && LASTT.bi === bi && LASTT.all) || []; let base = e.base, dl = null;
      if (def.length) { let bk = 0, bw = -1; for (let k = 0; k < def.length; k++) { T.setOpp(bi, vi); const w = (await T.evalTeam(def, k, 100, 99991, 2)).s; if (w > bw) { bw = w; bk = k; } } T.setOpp(bi, vi); base = await T.evalTeam(def, bk, 1000, 99991); dl = def[bk].m.k; }
      const o = {wr, base, def:def.map(v => v.m.k), dl}; if (fixI) { o.sets = sets.map(ser); o.lead = e.lead; }
      if (e.f) o.fw = await T.evalTeam(e.f.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1})), e.f.lead, 1000, 99991);
      if (e.wr - wr > .1 || wr < .9) {
        const st = Math.min(BOSS[bi].st, POST), cap = capFor(bi), foes = bossFoes(bi, vi).filter(f => f.m), pool = availPool(bi), extra = [];
        for (const v of pool) for (const ri of [0, 1, 2, 3]) { if (ri === v.r || ri === autoRole(v.m)) continue; try { const x = genSet(v.m, ri, {cap, egg:false, foes, s:st}); x.lv = cap; if (x.mv && x.mv.length) extra.push(x); } catch (er) {} }
        const P = pool.concat(extra); let best = null;
        for (let k = 0; k < 4; k++) { T.setOpp(bi, vi); T.seed(31 + k * 101); const q = await T.optimize(P, cap, () => {}, null, 12, null, {N:24, passes:3}); if (q && (!best || q.wr > best.wr)) best = q; }
        console.log('tc ' + key + ' ' + e.bn + ': re-optimized ' + Math.round(wr * 100) + '% -> ' + (best ? Math.round(best.wr * 100) : '-') + '% (pool ' + P.length + ')');
        if (best && best.wr > wr) { o.wr = best.wr; o.sets = best.sets.map(ser); o.lead = best.lead; }
      }
      out[key] = o;
    }
    return out;
  }, [w, N])));
  const res = Object.assign({}, ...parts);
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), changed = [];
  for (const [k, o] of Object.entries(res)) {
    const e = d.T[k], dw = Math.abs(o.wr - e.wr), db = Math.abs(o.base - e.base);
    if (dw > .05 || db > .05 || o.sets) { console.log(k, e.bn, 'tested', e.wr, '->', o.wr, '| guide team', e.base, '->', o.base, o.sets ? '| new team' : ''); changed.push(k); }
    if (e.f && o.fw != null) { if (o.fw < o.wr - .05) { delete e.f; console.log(k, e.bn, 'fast team dropped: wins', o.fw); } else e.f.wr = o.fw; }
    e.wr = o.wr; e.base = o.base; if (o.def.length) e.def = o.def; if (o.dl) e.dl = o.dl; if (o.sets) { e.sets = o.sets; e.lead = o.lead; }
  }
  console.log(changed.length, 'of', Object.keys(res).length, 'changed by more than 5 points');
  if (!dry) {
    fs.writeFileSync(file, JSON.stringify(d));
    if (changed.length) { const how = await p.evaluate(async keys => { const tt = await (await fetch('tested.json')).json(), out = {}; for (const key of keys) { const e = tt.T[key], [bi, vi] = key.split(':').map(Number); const sets = e.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1})); const h = await SIMX.howFor(bi, vi, sets, e.lead, 60); if (h) { delete h.w; out[key] = h; } } return out; }, changed);
      for (const [k, h] of Object.entries(how)) d.T[k].how = h; fs.writeFileSync(file, JSON.stringify(d)); }
  }
  for (const b of browsers) await b.close();
})();
