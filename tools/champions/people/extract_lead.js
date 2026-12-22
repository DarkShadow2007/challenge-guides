// extract_lead.js <in.jsonl> <out.json>: team preview of real battles -> for every side: how each of the six matches up, what the pair features say, who really led and came
const {open} = require('./page.js'), fs = require('fs'); const [,, inp, out] = process.argv;
(async () => {
  const G = fs.readFileSync(inp, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(g => !g.bot && g.P[0].length === 6 && g.P[1].length === 6), F = G[0].f, N = 3, res = [];
  await Promise.all(Array.from({length:N}, async (_, w) => { const {b, p} = await open();
    for (let i = 0; i < G.length; i += 100) { if (i / 100 % N !== w) continue; const R = await p.evaluate(([L, F, i0]) => {
      const ev = DBG; ev("FMT = '" + F + "'"); const BYK = ev('BYK'), fromSet = ev('fromSet'), setOf = ev('setOf'), useOf = ev('useOf'), mu1 = ev('mu1'), pkInfo = ev('pkInfo'), pkFeat = ev('pkFeat'), pairs = ev('pairs');
      if (!window.FORM) { window.FORM = {}; for (const m of BYK.values()) { const u = (useOf(m.k, F) || [0, 0])[1]; if (u > ((FORM[m.d] || [0, 0])[1])) FORM[m.d] = [m.k, u]; } }
      const r2 = x => Math.round(x * 100) / 100, o = [];
      L.forEach((g, gi) => { const T = [0, 1].map(s => g.P[s].map(k => { /* only what the preview shows: the most used form, never what the battle revealed later */
          const m = BYK.get(k), kk = FORM[m.d] && BYK.get(FORM[m.d][0]).tag === 'Mega' ? FORM[m.d][0] : k, st = setOf(kk, F) || setOf(k, F); return st ? fromSet(kk, st) : null; }));
        if (T.flat().some(x => !x)) return; const M = T[0].map(t => T[1].map(f => mu1(t, f))), M2 = T[1].map(t => T[0].map(f => mu1(t, f)));
        [0, 1].forEach(s => { const I = T[s].map(pkInfo), mx = s ? M2 : M, ix = g.S[s].map(m => g.P[s].findIndex(k => BYK.get(k).d === BYK.get(m.k).d)); if (ix.includes(-1)) return; const n = F === 'd' ? 2 : 1;
          const c = x => Math.max(-150, Math.min(190, x)) / 100;
          const f = F === 'd' ? pairs(6).map(P => pkFeat(I, mx, P, P).map(r2)) : T[s].map((t, i) => { const v = mx[i].map(c).sort((a, b) => b - a); return [v.reduce((a, b) => a + b, 0) / 6, v[0], v[1], v[4], v[5], I[i].mg, I[i].spd, I[i].im, I[i].sash, I[i].dis, I[i].choice, t.mv.some(x => ['Stealth Rock', 'Spikes', 'Sticky Web', 'Toxic Spikes'].includes(x)) ? 1 : 0, t.mv.some(x => ['U-turn', 'Volt Switch', 'Flip Turn', 'Parting Shot'].includes(x)) ? 1 : 0].map(r2); });
          o.push({g:i0 + gi, r:g.r, w:g.w === s ? 1 : 0, k:g.P[s], /* as shown in the preview: a Mega counts with its normal form */ lead:ix.slice(0, n), came:ix, f, a:mx.map(v => r2(v.map(c).reduce((a, b) => a + b, 0) / 6))}); }); });
      return o; }, [G.slice(i, i + 100), F, i]); res.push(...R); } await b.close(); }));
  fs.writeFileSync(out, res.map(x => JSON.stringify(x)).join('\n')); console.log(F, G.length, 'battles', res.length, 'previews');
})();
