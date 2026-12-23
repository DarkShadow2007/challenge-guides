// val_real.js <d|s> <out.jsonl>: positions of real battles and who won (same rows as val_rec.js), read the way the replay review reads them. Every 7th battle (check_val.js tests on those) is left out
const {open} = require('./page.js'), fs = require('fs'), path = require('path'); const [,, F, out] = process.argv, DL = process.env.DL || '.';
(async () => {
  const dir = path.join(DL, F === 'd' ? 'gen9championsvgc2026regmd' : 'gen9championsbssregmd'), L = fs.readdirSync(dir).filter((x, i) => i % 7 !== 3), w = fs.createWriteStream(out); let n = 0, q = 0;
  await Promise.all(Array.from({length:+process.env.PAGES || 2}, async () => { const {b, p} = await open(); await p.evaluate(async () => { RPLV.key(await (await fetch('keyof.json')).json()); });
    while (q < L.length) { const part = L.slice(q, q += 60).map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
      const R = await p.evaluate(P => P.map(t => { try { const g = RPLV.parse(t); if (g.bad || g.cut || !g.f || g.w < 0 || g.T.length < 3 || g.S.flat().some(m => !m.k)) return null; RPLV.sets(g, 0); if (g.V.flat().some(v => !v)) return null; const X = g.T.map((T, i) => { if (!T.s.every(q => q.a.some(i => i != null && q.m[i] && q.m[i].hp > 0))) return null; window.__D = RPLV.pos(g, i, 0); return SDBG('(() => { const k = B; try { fromPos(__D); return [...valX().map(v => v.map(a => Math.round(a * 1000) / 1000)), Math.round(posVal(0) * 100) / 100]; } finally { B = k; } })()'); }).filter(Boolean); return [g.w === 0 ? 1 : 0, X]; } catch (e) { return null; } }), part);
      for (const r of R) if (r && r[1].length) { w.write(JSON.stringify(r) + '\n'); n++; } }
    await b.close(); })); w.end(); console.log(F, n, 'of', L.length, 'battles');
})();
