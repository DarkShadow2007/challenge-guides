// A player's 👎 report back into the exact turn it came from: rebuilds the battle from the code in the report, checks it, then plays every
// option of that turn many times. Works for both guides (the code says which one).
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/replay_turn.js report.txt [play-outs per option, default 400]
const {chromium} = require('playwright'), fs = require('fs'), zlib = require('zlib');
(async () => {
  const txt = fs.readFileSync(process.argv[2], 'utf8'), n = +process.argv[3] || 400, W = 4, codes = [...txt.matchAll(/CG([01])\.([A-Za-z0-9_-]+)/g)];
  if (!codes.length) { console.log('no code (CG1.…) in this report'); process.exit(1); }
  const b = await chromium.launch();
  for (const m of codes) {
    const [, z, c] = m, head = txt.slice(0, m.index).split('\n----------\n').pop().trim().split('\n').filter(l => /^(problem|I would have|note|hint|danger|review):/.test(l)).join('\n');
    const u = Buffer.from(c, 'base64url'), d = JSON.parse((z === '1' ? zlib.inflateRawSync(u) : u).toString()), errs = [];
    if (!/^(bb2|champions)$/.test(d.g)) { console.log('unknown guide', d.g); continue; }
    const R = await Promise.all(Array.from({length:W}, async (x, i) => {
      const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(g => { try { localStorage.setItem(g === 'champions' ? 'ch:tour' : 'bb2tour', '1'); } catch (e) {} }, d.g);
      await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
      await p.goto(`http://localhost:8765/${d.g}/`); await p.waitForFunction(() => typeof SIMX !== 'undefined' && SIMX, null, {timeout:20000}); await p.waitForTimeout(1500);
      const r = await p.evaluate(async ([d, k, s]) => { const r = await SIMX.loadRep(d); return {r, txt:SIMX.repText(), T:await SIMX.repTest(k, s, d)}; }, [d, Math.ceil(n / W), 555 + i * 100003]); await p.close(); return r;
    }));
    const A = R[0], T = A.T.map((o, i) => Object.assign({}, o, {w:R.reduce((s, r) => s + r.T[i].w, 0), n:R.reduce((s, r) => s + r.T[i].n, 0)})).sort((x, y) => y.w / y.n - x.w / x.n);
    console.log(`\n=== ${d.g} · problem: ${d.k} · turn ${A.r.turn}${d.at ? ' (chosen after the battle: start of turn ' + d.at + ')' : ''}${A.r.need ? ' · choosing a replacement' : ''} · rebuilt ${A.r.ok ? 'exactly' : 'DIFFERENTLY (the rules changed since, or the code is damaged)'}`);
    console.log(head + '\n' + A.txt.split('\n').filter(l => !/^(hint|danger):/.test(l)).join('\n')); console.log('\noptions, played out (± is the 95% range; phone = the hint\'s own test):');
    for (const o of T) { const q = o.w / o.n; console.log(`  ${(q * 100).toFixed(1).padStart(5)}% ±${(196 * Math.sqrt(q * (1 - q) / o.n)).toFixed(1)}  ${o.t}${o.my ? '   <- player' : ''}${o.phone ? '   phone ' + o.phone : ''}`); }
    if (errs.length) console.log('ERR', errs.slice(0, 3));
  }
  await b.close();
})();
