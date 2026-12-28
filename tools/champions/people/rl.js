// rl.js <d|s> <seconds> <start net.json> <out.json> <battles.jsonl> [pull] [lr] [old share]: the network plays itself and learns from what worked. battles.jsonl = "bb2": against the bosses of Boundless Black 2 instead. VAL = value networks {d, s} that judge the positions
const {open} = require('./page.js'), fs = require('fs'); const [,, F, secs, start, out, data, pull = '.05', lr0 = '1e-3', old = '.25'] = process.argv;
(async () => {
  const J = JSON.parse(fs.readFileSync(start)), N = J.w ? J : J[F], w = N.w.map(a => Float64Array.from(a)), human = JSON.parse(fs.readFileSync(process.env.HUMAN || start)), wh = (human.w ? human : human[F]).w, M = w.map(a => new Float64Array(a.length)), V = w.map(a => new Float64Array(a.length)), avg = w.map(a => Float64Array.from(a));
  const FX = process.env.FX || '', BB = data === 'bb2', G = BB ? [] : fs.readFileSync(data, 'utf8').split('\n').filter(Boolean).map(l => { const g = JSON.parse(l); return {S:g.S}; });
  const P = await Promise.all([0, 1, 2, 3].map(async i => { const o = await open(BB ? 'bb2' : 'champions'); await o.p.evaluate(async ([G, wh, BB, F, VL, FX]) => { window.RG = BB ? await HX.bossList(F) : G; if (FX) { if (!BB) RG.forEach(g => { g._v = g.S.map(s => s.map(m => HX.set(m, F, s))); }); RG = RG.filter(g => BB ? HX.plan(g.sets.slice(0, 3), FX) : !g._v.flat().some(v => !v || !v.mv.length) && g._v.some(v => HX.plan(v, FX))); console.log(RG.length, 'match-ups with such a team'); } window.WH = wh; SIMX._test.poolOff(); if (VL) SIMX._test.setVal(VL); SIMX._test.setPLN({vn:1}); }, [G.filter((g, j) => j % 4 === i), wh, BB, F, process.env.VAL ? JSON.parse(fs.readFileSync(process.env.VAL)) : null, FX]); return o; }));
  let k = 1, step = 0, t0 = Date.now(), ac = {nb:0, wb:0}; const save = () => fs.writeFileSync(out, JSON.stringify({d:N.d, h:N.h, w:avg.map(a => Array.from(a, v => Math.round(v * 1000) / 1000)), it:step}));
  while (Date.now() - t0 < secs * 1000) {
    const R = await Promise.all(P.map(({p}) => p.evaluate(([w, F, k, pull, old, n, bb2, fx, alt]) => HX.rl(w, WH, Array.from({length:n}, () => RG[Math.random() * RG.length | 0]), {F, k, pull, old, bb2, fx, alt}), [w.map(a => Array.from(a)), F, k, +pull, +old, BB ? (F === 'd' ? 50 : 80) : F === 'd' ? 100 : 200, BB, FX, +process.env.ALT || 0])));
    const st = {}; for (const r of R) for (const x in r.st) st[x] = (st[x] || 0) + r.st[x]; step++; const lr = +lr0 * Math.max(.15, 1 - (Date.now() - t0) / secs / 1000);
    w.forEach((a, l) => { for (let i = 0; i < a.length; i++) { let g = 0; for (const r of R) g += r.g[l][i]; g /= st.dec; M[l][i] = .9 * M[l][i] + .1 * g; V[l][i] = .99 * V[l][i] + .01 * g * g; a[i] += lr * (M[l][i] / (1 - .9 ** step)) / (Math.sqrt(V[l][i] / (1 - .99 ** step)) + 1e-8); avg[l][i] = .9 * avg[l][i] + .1 * a[i]; } });
    if (st.kn) k = Math.max(.1, k + .5 * st.k / st.kn); ac.nb += st.nb; ac.wb += st.wb;
    if (step % 20 === 0) { console.log(step, Math.round((Date.now() - t0) / 1000) + 's', 'vs old AI', (ac.wb / ac.nb * 100).toFixed(1) + '% of', ac.nb, 'k', k.toFixed(2), 'value loss', (st.vl / st.kn).toFixed(3)); ac = {nb:0, wb:0}; save(); }
  }
  save(); await Promise.all(P.map(x => x.b.close()));
})();
