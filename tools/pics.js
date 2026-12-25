// Pictures without a ROM, for every ROM hack / main game guide built on the engine (public/bb2/engine/webpics.js shows them).
// Matches a guide's Pokémon (names from its data.json) with the public collection github.com/smogon/sprites:
//   still, one style: src/minisprites/pokemon/home, src/champions (the same style, newest Megas) · src/dex and src/previews/gen9 for the rest · moving 3D models, front and back: src/models · src/minisprites/items
//   2D: src/sprites/gen5 (DS style). From generation 6 on drawn by the Smogon Sprite Project: free for non-profit use as long as the project is credited with a link to its threads
//   (first posts of smogon.com/forums/threads/3647722, 3577711 and 3486712). So every guide that shows them keeps the credit line (credH in icons.js), has no ads, and this repo holds no copies.
// Writes <guide>/pics.json: {v: commit, p: {key: [file stem, bits, name of the home picture if it differs]}, i: [item icon names]}
//   bits: 1 home · 2 model · 4 model back · 8 champions · 16 dex · 32 preview · 128 2D · 256 the 2D one moves (gif) · 64 stands in for a missing form (picture of the normal form)
//   stem: "garchomp-omega"; "venusaur~g" / "pyroar~f" = Gigantamax / female, whose letter comes after the -b of a back view
// Run from the repo root with a clone (git clone --filter=blob:none --no-checkout --depth 1 https://github.com/smogon/sprites <folder>):
//   node tools/pics.js public/bb2 <folder>
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), [, , guide, S] = process.argv;
const git = (d, ...a) => execFileSync('git', ['-C', d, ...a], {maxBuffer:1 << 28}).toString().trim();
const ls = (d, ...p) => git(d, 'ls-tree', '-r', '--name-only', 'HEAD', ...p).split('\n');
const flat = x => String(x).toLowerCase().normalize('NFKD').replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/[^a-z0-9]/g, '');
/* one Map per picture kind: stem -> true, plus the forms known per species */
const K = {home:1, model:2, modelB:4, champ:8, dex:16, prev:32, two:128, twoG:256}, set = Object.fromEntries(Object.keys(K).map(k => [k, new Set()])), forms = new Map();
for (const f of ls(S, 'src/dex', 'src/models', 'src/champions', 'src/previews/gen9', 'src/minisprites/pokemon/home', 'src/sprites/gen5')) {
  const m = /^src\/(dex|models|champions|previews\/gen9|minisprites\/pokemon\/home|sprites\/gen5)\/s([^/]+)\.(png|gif)$/.exec(f); if (!m) continue;
  const q = m[2].split('-'), base = q[0], o = q.slice(1).filter(x => x[0] === 'o' && x.length > 1), v = q.slice(1).filter(x => !(x[0] === 'o' && x.length > 1)); if (v.some(x => !['b', 's', 'g', 'f'].includes(x)) || v.includes('s')) continue;
  const bk = v.includes('b'), stem = base + o.map(x => '-' + x).join('') + (v.includes('g') ? '~g' : v.includes('f') ? '~f' : ''), kind = m[1] === 'dex' ? 'dex' : m[1] === 'champions' ? 'champ' : m[1] === 'previews/gen9' ? 'prev' : m[1] === 'minisprites/pokemon/home' ? 'home' : 'model';
  if (m[1] === 'sprites/gen5') { if (!bk) { set.two.add(stem); if (m[3] === 'gif') set.twoG.add(stem); } continue; }  // adds to the forms known from the other kinds; each has a back and a shiny too
  if (bk && ['dex', 'champ', 'prev', 'home'].includes(kind)) continue; set[kind + (bk ? 'B' : '')].add(stem);
  const b = flat(base), fo = flat(o.map(x => x.slice(1)).join('')) + (v.includes('g') ? 'gmax' : v.includes('f') ? 'f' : ''); if (!forms.has(b)) forms.set(b, new Map()); if (!forms.get(b).has(fo)) forms.get(b).set(fo, stem);
}
/* two home pictures have each other's name in the collection (seen in commit f904579; look again after a refresh) */
const HOME = {'darmanitan-ozen':'darmanitan-ogalar', 'darmanitan-ogalar':'darmanitan-ozen'};
const D = JSON.parse(fs.readFileSync(path.join(guide, 'data.json'), 'utf8')), base = new Map(D.mons.filter(m => m[0].endsWith('-0')).map(m => [m[2], m[1]]));
/* the words of a form's name that are not the species: as the collections write them. '' = the normal look */
const W = {alolan:'alola', galarian:'galar', hisuian:'hisui', paldean:'paldea', gigantamax:'gmax', female:'f', male:'', standard:'', amped:'', form:'', breed:'', cap:'', plumage:'', mask:'', type:'', battle:'', bond:'', own:'', tempo:'', power:'', construct:'', '50':'', single:'', ashs:'ash', droopy:'droopy'};
const want = (n, b) => { let s = ' ' + n.replace(/[’']/g, '').replace(/[(),:%]/g, ' ') + ' '; s = s.replace(' ' + b.replace(/[’']/g, '') + ' ', '  '); let L = s.split(/\s+/).map(flat).filter(Boolean); if (/single strike/i.test(n)) L = L.filter(x => x !== 'strike'); return L.map(x => x in W ? W[x] : x).filter(Boolean); };
const perms = L => L.length < 2 ? [L] : L.flatMap((x, i) => perms(L.filter((_, j) => j !== i)).map(r => [x, ...r]));
function pick(F, L) { if (!F) return null; if (!L.length) return F.has('') ? ['', 1] : null; const P = perms(L.slice(0, 5)).map(x => x.join('')); for (const x of P) if (F.has(x)) return [x, 1]; for (const x of P) for (const f of F.keys()) if (f && f !== 'f' && (f.startsWith(x) || (x.startsWith(f) && f.length > 3))) return [f, 0]; return null; }
const out = {v:git(S, 'rev-parse', 'HEAD'), p:{}, i:[]}, loose = [], none = [], stand = [];
for (const m of D.mons) {
  const b = (base.get(m[2]) || m[1]).replace(/^(Alolan|Galarian|Hisuian|Paldean|White-Striped) /, ''), fb = flat(b), L = m[1] === b ? [] : want(m[1], b), F = forms.get(fb); let h = pick(F, L), sub = 0;
  if (h && !h[1]) loose.push(m[1] + ' -> ' + F.get(h[0])); if (!h && L.includes('gmax')) h = pick(F, ['gmax']); if (!h) { h = pick(F, []); sub = L.length ? 64 : 0; if (sub) stand.push(m[1]); }
  if (!h) { none.push(m[0] + ' ' + m[1]); continue; }
  const stem = F.get(h[0]); let bits = sub; for (const k in K) if (set[k].has(stem)) bits |= K[k]; out.p[m[0]] = HOME[stem] && bits & 1 ? [stem, bits, HOME[stem]] : [stem, bits];
}
out.i = ls(S, 'src/minisprites/items').map(f => path.basename(f, '.png').slice(1)).filter(x => /^[a-z0-9_]+$/.test(x));
fs.writeFileSync(path.join(guide, 'pics.json'), JSON.stringify(out));
const V = Object.values(out.p), c = b => V.filter(x => x[1] & b).length;
console.log(`${V.length} of ${D.mons.length} | still ${c(1)}, + Champions ${c(9)} | model ${c(2)}, back ${c(4)} | 2D ${c(128)}, moving ${c(256)} | items ${out.i.length} | ${(fs.statSync(path.join(guide, 'pics.json')).size / 1024).toFixed(0)} KB`);
console.log('no picture at all:', none.join(', ') || '-'); console.log('normal form stands in:', stand.join(', ') || '-'); console.log('matched by the start of the name, check:', loose.join(' · '));
const nm = f => D.mons.filter(m => f(out.p[m[0]] || ['', 0, 0])).map(m => m[1]).join(', ') || '-';
console.log('still picture in another style:', nm(x => !(x[1] & 9) && x[1] & 48)); console.log('no still picture:', nm(x => !(x[1] & 57))); console.log('no model:', nm(x => !(x[1] & 2))); console.log('no 2D picture:', nm(x => !(x[1] & 128)));
