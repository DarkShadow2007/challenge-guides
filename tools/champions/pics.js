// Pictures for the Champions guide: which file of the public Showdown sprite collection (github.com/smogon/sprites) shows which Pokémon.
//   src/champions  the pictures from the game itself (128 x 128, front only)       src/models  moving 3D models, front and back (-b)
//   src/sprites/gen5  2D, DS style, front, back and shiny (gif = moves). Gen 6 on by the Smogon Sprite Project: credit with links needed, see tools/pics.js
// Writes public/champions/pics.json: {v: commit, p: {our key: file name without the s, "" where nothing fits}, m: {our key: [other name or 0, 1 front only | 2 front and back]}, t: {our key: [other name or 0, 1 = moves]}}
// Run from the repo root: node tools/champions/pics.js <folder of a clone: git clone --filter=blob:none --no-checkout --depth 1 https://github.com/smogon/sprites>
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), dir = process.argv[2];
const git = (...a) => execFileSync('git', ['-C', dir, ...a], {maxBuffer:1 << 28}).toString().trim(), v = git('rev-parse', 'HEAD');
const F = {c:new Set(), m:new Set(), t:new Set(), g:new Set()}; for (const f of git('ls-tree', '-r', '--name-only', 'HEAD', 'src/champions', 'src/models', 'src/sprites/gen5').split('\n')) { const n = path.basename(f).replace(/\.\w+$/, ''); (f.includes('/champions/') ? F.c : f.includes('/gen5/') ? F.t : F.m).add(n); if (f.includes('/gen5/') && f.endsWith('.gif')) F.g.add(n); }
const flat = x => x.toLowerCase().replace(/[^a-z0-9]/g, ''), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/champions/data.json'), 'utf8'));
/* the collection's names, flattened the way Showdown ids are: garchomp-omega -> garchompmega, meowstic-of_mega -> meowsticfmega; -f = female (basculegion-f) */
const ix = S => { const M = new Map(); for (const n of S) { const q = n.slice(1).split('-'); if (q.slice(1).some(x => !(x[0] === 'o' || x === 'f'))) continue; const id = q.map((x, i) => i && x[0] === 'o' ? x.slice(1) : x).map(flat).join(''); if (!M.has(id)) M.set(id, n.slice(1)); } return M; };
/* a form that looks like the normal one */
const SAME = {greninjabond:'greninja'};
const C = ix(F.c), M = ix(F.m), T = ix(F.t), out = {v, p:{}, m:{}, t:{}}, no = [], noM = [], noT = [];
for (const m of D.mons) { const k = m[0], id = m.find((x, i) => i > 10 && typeof x === 'string' && /^[a-z0-9]{3,}$/.test(x)), a = C.get(id), b = M.get(id);
  if (a) out.p[k] = a; else no.push(k + ' ' + m[1] + ' ' + id); if (b) out.m[k] = [b === a ? 0 : b, F.m.has('s' + b + '-b') ? 2 : 1]; else noM.push(m[1] + ' ' + id);
  const t = T.get(id) || T.get(SAME[id]); if (t) out.t[k] = [t === a ? 0 : t, F.g.has('s' + t) ? 1 : 0]; else noT.push(m[1]); }
console.log(D.mons.length, 'Pokémon | game picture', Object.keys(out.p).length, '| model', Object.keys(out.m).length, '| with back', Object.values(out.m).filter(x => x[1] === 2).length); console.log('no game picture:', no.join(', ')); console.log('no model:', noM.join(', ')); console.log('2D', Object.keys(out.t).length, '| moving', Object.values(out.t).filter(x => x[1]).length, '| none:', noT.join(', '));
const used = new Set(Object.values(out.p)); console.log('unused game pictures:', [...F.c].filter(x => !x.endsWith('-s') && !used.has(x.slice(1))).join(' '));
fs.writeFileSync(path.join(__dirname, '../../public/champions/pics.json'), JSON.stringify(out));
