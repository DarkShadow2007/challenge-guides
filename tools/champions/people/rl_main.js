// rl_main.js <seconds> <start net.json (key s)> <out.json> [pull] [lr]: the network for single battles learns in all main games at once: big battles' teams against each other, the foe plays by the games' simple rules
const {open} = require('./page.js'), fs = require('fs'); const [,, secs, start, out, pull = '.01', lr0 = '2e-3'] = process.argv;
const VL = process.env.VAL ? JSON.parse(fs.readFileSync(process.env.VAL)) : null; // VAL=file {ms:…}: who is ahead (train_val.py), a much better teacher than the formula
const GS = ['red', 'yellow', 'gold', 'crystal', 'ruby', 'emerald', 'firered', 'diamond', 'platinum', 'heartgold', 'black', 'black2', 'x', 'omega-ruby', 'sun', 'ultra-sun', 'lets-go-eevee', 'sword', 'shining-pearl', 'violet'];
(async () => {
  const J = JSON.parse(fs.readFileSync(start)), N = J.s || J, w = N.w.map(a => Float64Array.from(a)), wh = N.w, M = w.map(a => new Float64Array(a.length)), V = w.map(a => new Float64Array(a.length)), avg = w.map(a => Float64Array.from(a));
  const P = []; for (let i = 0; i < GS.length; i += 4) P.push(...await Promise.all(GS.slice(i, i + 4).map(async g => { const o = await open('main:' + g); o.g = g; o.n = await o.p.evaluate(([wh, VL]) => { window.RG = HX.mainList(); window.WH = wh; if (VL) { SIMX._test.setVal(VL); SDBG("PLN.vn = 1, PLN.vk = 'm'"); } SIMX._test.poolOff(); return RG.length; }, [wh, VL]); return o; }))); console.log(P.map(o => o.g + ' ' + o.n).join(', '));
  let k = 1, step = 0, t0 = Date.now(), ac = {}; const save = () => fs.writeFileSync(out, JSON.stringify({s: {d: N.d, h: N.h, w: avg.map(a => Array.from(a, v => Math.round(v * 1000) / 1000)), it: step}}));
  while (Date.now() - t0 < secs * 1000) {
    const Q = [0, 1, 2, 3].map(j => P[(step * 4 + j) % P.length]), R = await Promise.all(Q.map(({p}) => p.evaluate(([w, k, pull]) => HX.rl(w, WH, Array.from({length: 110}, () => RG[Math.random() * RG.length | 0]), {F: 's', k, pull, old: 1, bb2: 1}), [w.map(a => Array.from(a)), k, +pull])));
    const st = {}; for (const r of R) for (const x in r.st) st[x] = (st[x] || 0) + r.st[x]; step++; const lr = +lr0 * Math.max(.15, 1 - (Date.now() - t0) / secs / 1000);
    w.forEach((a, l) => { for (let i = 0; i < a.length; i++) { let g = 0; for (const r of R) g += r.g[l][i]; g /= st.dec; M[l][i] = .9 * M[l][i] + .1 * g; V[l][i] = .99 * V[l][i] + .01 * g * g; a[i] += lr * (M[l][i] / (1 - .9 ** step)) / (Math.sqrt(V[l][i] / (1 - .99 ** step)) + 1e-8); avg[l][i] = .95 * avg[l][i] + .05 * a[i]; } });
    if (st.kn) k = Math.max(.1, k + .5 * st.k / st.kn); ac.nb = (ac.nb || 0) + st.nb; ac.wb = (ac.wb || 0) + st.wb;
    if (step % 25 === 0) { console.log(step, Math.round((Date.now() - t0) / 1000) + 's', 'against the games\' rules', (ac.wb / ac.nb * 100).toFixed(1) + '% of', ac.nb, 'k', k.toFixed(2)); ac = {}; save(); }
  }
  save(); await Promise.all(P.map(x => x.b.close()));
})();
