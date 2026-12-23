// calib.js <d|s> <seconds> [battles per match-up]: how sure the engine is of a match-up (it plays both sides, the fours of the real battle) against how often that side really won. Prints the slope for
// real chance = 1 / (1 + ((1 - p) / p) ^ slope), used by "How to beat this team" (BTK in champ.js). Needs d.jsonl / s.jsonl in $DL
const {open} = require('./page.js'), fs = require('fs'), path = require('path'); const [,, F, secs, N = 16] = process.argv, DL = process.env.DL || '.';
(async () => {
  const G = fs.readFileSync(path.join(DL, F + '.jsonl'), 'utf8').trim().split('\n').filter(l => !/"bot":1/.test(l.slice(0, 40))), P = []; let q = 0; G.sort(() => Math.random() - .5);
  await Promise.all(Array.from({length:4}, async () => { const {b, p} = await open(), end = Date.now() + secs * 1000;
    while (Date.now() < end && q < G.length) { const part = G.slice(q, q += 20).map(l => JSON.parse(l)).map(g => ({S:g.S, w:g.w, f:g.f})); P.push(...await p.evaluate(([part, F, N]) => { window.__P = part; return SDBG(`(async () => { const out = []; for (const g of window.__P) { const v = g.S.map(s => s.map(m => HX.set(m, ${JSON.stringify(F)}, s))); if (g.w !== 0 && g.w !== 1 || v.flat().some(x => !x || !x.mv.length) || v.some(s => s.length < ${F === 'd' ? 4 : 3})) continue; let w = 0; AIV = [3839, 3839]; for (let i = 0; i < ${N}; i++) { HX.battle(v[0], v[1], ${JSON.stringify(F)}); let t = 0; while (!B.over && t++ < 100) await doTurn(chooseAI(0)); if (B.win) w++; } out.push([w / ${N}, g.w === 0 ? 1 : 0]); } return out; })()`); }, [part, F, +N])); }
    await b.close(); }));
  const L = P.map(([p, y]) => [Math.log((p * N + .5) / (N - p * N + .5)), y]); let k = .5; for (let i = 0; i < 2000; i++) k += .05 * L.reduce((s, [z, y]) => s + (y - 1 / (1 + Math.exp(-k * z))) * z, 0) / L.length;
  const bin = Array.from({length:5}, () => [0, 0]); for (const [p, y] of P) { const b = bin[Math.min(4, p * 5 | 0)]; b[0] += y; b[1]++; } console.log(F, P.length, 'match-ups, slope', k.toFixed(3), 'engine says -> really won:', bin.map((b, i) => `${i * 20}-${i * 20 + 20}%: ${(b[0] / b[1] * 100).toFixed(0)}% (${b[1]})`).join('  '));
})();
