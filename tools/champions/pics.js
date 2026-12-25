// Pictures for the Champions guide: which file of the public Showdown sprite collection (github.com/smogon/sprites) shows which Pokémon.
//   src/champions  the pictures from the game itself (128 x 128, front only)       src/models  moving 3D models, front and back (-b)
// Writes public/champions/pics.json: {v: commit, p: {our key: file name without the s, "" where nothing fits}, m: {our key: 1 front only | 2 front and back}}
// Run from the repo root: node tools/champions/pics.js <folder of a clone: git clone --filter=blob:none --no-checkout --depth 1 https://github.com/smogon/sprites>
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), dir = process.argv[2];
const git = (...a) => execFileSync('git', ['-C', dir, ...a], {maxBuffer:1 << 28}).toString().trim(), v = git('rev-parse', 'HEAD');
const F = {c:new Set(), m:new Set()}; for (const f of git('ls-tree', '-r', '--name-only', 'HEAD', 'src/champions', 'src/models').split('\n')) { const n = path.basename(f).replace(/\.\w+$/, ''); (f.includes('/champions/') ? F.c : F.m).add(n); }
const flat = x => x.toLowerCase().replace(/[^a-z0-9]/g, ''), D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/champions/data.json'), 'utf8'));
/* the collection's names, flattened the way Showdown ids are: garchomp-omega -> garchompmega, meowstic-of_mega -> meowsticfmega; -f = female (basculegion-f) */
const ix = S => { const M = new Map(); for (const n of S) { const q = n.slice(1).split('-'); if (q.slice(1).some(x => !(x[0] === 'o' || x === 'f'))) continue; const id = q.map((x, i) => i && x[0] === 'o' ? x.slice(1) : x).map(flat).join(''); if (!M.has(id)) M.set(id, n.slice(1)); } return M; };
const C = ix(F.c), M = ix(F.m), out = {v, p:{}, m:{}}, no = [], noM = [];
for (const m of D.mons) { const k = m[0], id = m.find((x, i) => i > 10 && typeof x === 'string' && /^[a-z0-9]{3,}$/.test(x)), a = C.get(id), b = M.get(id);
  if (a) out.p[k] = a; else no.push(k + ' ' + m[1] + ' ' + id); if (b) out.m[k] = [b === a ? 0 : b, F.m.has('s' + b + '-b') ? 2 : 1]; else noM.push(m[1] + ' ' + id); }
console.log(D.mons.length, 'Pokémon | game picture', Object.keys(out.p).length, '| model', Object.keys(out.m).length, '| with back', Object.values(out.m).filter(x => x[1] === 2).length); console.log('no game picture:', no.join(', ')); console.log('no model:', noM.join(', '));
const used = new Set(Object.values(out.p)); console.log('unused game pictures:', [...F.c].filter(x => !x.endsWith('-s') && !used.has(x.slice(1))).join(' '));
fs.writeFileSync(path.join(__dirname, '../../public/champions/pics.json'), JSON.stringify(out));
