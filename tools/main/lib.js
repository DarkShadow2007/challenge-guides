// Shared helpers of the main-games converter: read PokéAPI's CSV files, Pokémon Showdown's data per generation, and the route / boss lists.
const fs = require('fs'), path = require('path'), vm = require('vm'), {stripTypeScriptTypes} = require('module');
const ENV = {
  papi: process.env.PAPI || '/home/user/pokeapi/pokeapi/data/v2/csv/',
  ps: (process.env.PS || '/home/user/smogon/pokemon-showdown') + '/data/',
  nuz: (process.env.NUZ || '/home/user/domtronn/nuzlocke.data') + '/',
  bb2: path.join(__dirname, '../../public/bb2/'), out: path.join(__dirname, '../../public/main/')
};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/* ---------- PokéAPI CSV ---------- */
const CSVC = {};
function csv(name) {
  if (CSVC[name]) return CSVC[name];
  const t = fs.readFileSync(ENV.papi + name + '.csv', 'utf8'), rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c; }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const h = rows.shift();
  return CSVC[name] = rows.filter(r => r.length > 1).map(r => { const o = {}; h.forEach((k, i) => o[k] = r[i]); return o; });
}

/* ---------- Pokémon Showdown ---------- */
const TSC = {};
function ts(f) {
  if (TSC[f]) return TSC[f];
  if (!fs.existsSync(ENV.ps + f)) return TSC[f] = {};
  const s = stripTypeScriptTypes(fs.readFileSync(ENV.ps + f, 'utf8'), {mode: 'transform'}).replace(/^import .*$/gm, '').replace(/export const (\w+)\s*=/, 'exports.$1 =').replace(/^export /gm, '');
  const ctx = {exports: {}}; vm.runInNewContext(s, ctx, {filename: f}); return TSC[f] = Object.values(ctx.exports)[0] || {};
}
const PARENT = {gen8: '', gen7: 'gen8', gen6: 'gen7', gen5: 'gen6', gen4: 'gen5', gen3: 'gen4', gen2: 'gen3', gen1: 'gen2', gen8bdsp: 'gen8', gen8legends: 'gen8', gen8dlc1: 'gen8', gen7letsgo: 'gen7', gen7sm: 'gen7', gen6xy: 'gen6', gen5bw1: 'gen5', gen4pt: 'gen4', gen3rs: 'gen3', gen3frlg: 'gen3', gen9legends: ''};
/* one table (moves, items, pokedex...) as it is in a generation: today's table with each older generation's changes on top */
const TBC = {};
function table(mod, file) {
  if (!mod) return ts(file + '.ts');
  const key = mod + '/' + file; if (TBC[key]) return TBC[key];
  const base = table(PARENT[mod], file), own = ts('mods/' + mod + '/' + file + '.ts'), r = Object.assign({}, base);
  for (const [k, v] of Object.entries(own)) { if (v.inherit) { const n = Object.assign({}, base[k] || {}); for (const [a, b] of Object.entries(v)) if (a !== 'inherit') n[a] = b; r[k] = n; } else r[k] = Object.assign({num: (base[k] || {}).num}, v); }
  return TBC[key] = r;
}
/* the text of a move or ability as it was in that generation */
function text(file, k, gen, short) { const t = (ts('text/' + file + '.ts')[k]) || {}; let r = null; for (let g = gen; g <= 8; g++) if (t['gen' + g] && (t['gen' + g].shortDesc || t['gen' + g].desc)) { r = t['gen' + g]; break; } r = r || t; return (short !== 0 ? r.shortDesc || r.desc : r.desc || r.shortDesc) || t.shortDesc || t.desc || ''; }
function genOf(s) {
  if (s.gen) return s.gen; const n = s.num, f = s.forme || '';
  if (n >= 906 || /Paldea/.test(f)) return 9; if (n >= 810 || /^(Gmax|Galar|Galar-Zen|Hisui)$/.test(f)) return 8; if (n >= 722 || /^Alola/.test(f) || f === 'Starter') return 7;
  if (n >= 650 || /^Mega/.test(f) || f === 'Primal') return 6; if (n >= 494) return 5; if (n >= 387) return 4; if (n >= 252) return 3; if (n >= 152) return 2; return n >= 1 ? 1 : 0;
}

/* ---------- names the way the BB2 guide writes them (its translations are reused) ---------- */
const REG = {Alola: 'Alolan', Galar: 'Galarian', Hisui: 'Hisuian'};
const FORM = {'Deoxys-Attack': 'Attack Deoxys', 'Deoxys-Defense': 'Defense Deoxys', 'Deoxys-Speed': 'Speed Deoxys', 'Wormadam-Sandy': 'Sandy Wormadam', 'Wormadam-Trash': 'Trash Wormadam', 'Giratina-Origin': 'Origin Giratina', 'Dialga-Origin': 'Origin Dialga', 'Palkia-Origin': 'Origin Palkia', 'Shaymin-Sky': 'Sky Shaymin',
  'Basculin-Blue-Striped': 'Blue-Striped Basculin', 'Basculin-White-Striped': 'White-Striped Basculin', 'Tornadus-Therian': 'Therian Tornadus', 'Thundurus-Therian': 'Therian Thundurus', 'Landorus-Therian': 'Therian Landorus', 'Enamorus-Therian': 'Therian Enamorus', 'Kyurem-White': 'White Kyurem', 'Kyurem-Black': 'Black Kyurem',
  'Greninja-Bond': 'Battle Bond Greninja', 'Floette-Eternal': 'Eternal Floette', 'Meowstic-F': 'Female Meowstic', 'Zygarde-10%': '10% Zygarde', 'Hoopa-Unbound': 'Hoopa Unbound', 'Oricorio-Pom-Pom': 'Pom-pom Oricorio', "Oricorio-Pa'u": 'Pa’u Oricorio', 'Oricorio-Sensu': 'Sensu Oricorio', 'Lycanroc-Midnight': 'Midnight Lycanroc', 'Lycanroc-Dusk': 'Dusk Lycanroc',
  'Necrozma-Dusk-Mane': 'Dusk Necrozma', 'Necrozma-Dawn-Wings': 'Dawn Necrozma', 'Toxtricity-Low-Key': 'Low Key Toxtricity', 'Indeedee-F': 'Female Indeedee', 'Urshifu-Rapid-Strike': 'Rapid Strike Urshifu', 'Calyrex-Ice': 'Ice Calyrex', 'Calyrex-Shadow': 'Shadow Calyrex', 'Ursaluna-Bloodmoon': 'Bloodmoon Ursaluna', 'Basculegion-F': 'Female Basculegion',
  'Oinkologne-F': 'Female Oinkologne', 'Squawkabilly-Blue': 'Blue Plumage Squawkabilly', 'Squawkabilly-Yellow': 'Yellow Plumage Squawkabilly', 'Squawkabilly-White': 'White Plumage Squawkabilly', 'Tatsugiri-Droopy': 'Droopy Form Tatsugiri', 'Tatsugiri-Stretchy': 'Stretchy Form Tatsugiri', 'Ogerpon-Wellspring': 'Wellspring Mask Ogerpon', 'Ogerpon-Hearthflame': 'Hearthflame Mask Ogerpon', 'Ogerpon-Cornerstone': 'Cornerstone Mask Ogerpon',
  'Darmanitan-Galar': 'Standard Galarian Darmanitan', 'Tauros-Paldea-Combat': 'Paldean Tauros (Combat Breed)', 'Tauros-Paldea-Blaze': 'Paldean Tauros (Blaze Breed)', 'Tauros-Paldea-Aqua': 'Paldean Tauros (Aqua Breed)', 'Wooper-Paldea': 'Paldean Wooper',
  'Rotom-Heat': 'Heat Rotom', 'Rotom-Wash': 'Wash Rotom', 'Rotom-Frost': 'Frost Rotom', 'Rotom-Fan': 'Fan Rotom', 'Rotom-Mow': 'Mow Rotom', 'Aegislash-Blade': 'Blade Aegislash', 'Gourgeist-Small': 'Small Gourgeist', 'Gourgeist-Large': 'Large Gourgeist', 'Gourgeist-Super': 'Super Size Gourgeist', 'Pumpkaboo-Small': 'Small Pumpkaboo', 'Pumpkaboo-Large': 'Large Pumpkaboo', 'Pumpkaboo-Super': 'Super Size Pumpkaboo',
  'Castform-Sunny': 'Sunny Castform', 'Castform-Rainy': 'Rainy Castform', 'Castform-Snowy': 'Snowy Castform', 'Darmanitan-Zen': 'Zen Darmanitan', 'Pikachu-Starter': 'Partner Pikachu', 'Eevee-Starter': 'Partner Eevee', 'Wishiwashi-School': 'School Wishiwashi', 'Palafin-Hero': 'Hero Palafin', 'Necrozma-Ultra': 'Ultra Necrozma'};
/* forms that only look different, or that a battle makes by itself */
const SKIPF = /^(Arceus|Silvally|Genesect|Unown|Burmy|Deerling|Sawsbuck|Vivillon|Flabébé|Florges|Furfrou|Minior|Alcremie|Pikachu(?!-Starter)|Sinistea|Polteageist|Zarude|Keldeo|Maushold|Dudunsparce|Gimmighoul|Koraidon|Miraidon|Poltchageist|Sinistcha|Xerneas|Cramorant|Morpeko|Eiscue|Cherrim|Meloetta|Mimikyu|Magearna|Rockruff|Terapagos|Zacian|Zamazenta|Eternatus|Gastrodon|Shellos|Basculegion-M|Dialga-M|Ogerpon-\w+-Tera|Ogerpon-Teal-Tera|Zygarde-(?!10%$))[^ ]*-|-Totem$|-Gmax$|-Antique$|-Busted|-Zen$|-School$|-Tera$|-Ultra$|-Eternamax$|-Hero$|-Blade$|-Sunny$|-Rainy$|-Snowy$|-Four$/;
function guideName(v) {
  if (FORM[v.name]) return FORM[v.name];
  if (v.name === 'Farfetch’d') return "Farfetch'd";
  const b = v.baseSpecies || v.name, f = v.forme || ''; let m;
  if (!f) return b;
  if ((m = /^Mega(?:-([XYZ]))?$/.exec(f))) return 'Mega ' + b + (m[1] ? ' ' + m[1] : '');
  if (f === 'Primal') return 'Primal ' + b;
  if (REG[f]) return REG[f] + ' ' + b;
  if (/Mega/.test(f)) return 'Mega ' + b + ' (' + f.replace(/-?Mega-?/, '').replace(/^M$/, 'Male').replace(/^F$/, 'Female') + ')';
  return v.name;
}

/* ---------- route order and boss teams (nuzlocke.data) ---------- */
function routes(f) { return fs.readFileSync(ENV.nuz + 'routes/' + f + '.txt', 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => { const b = l.startsWith('--'), p = l.replace(/^--/, '').split('|').map(x => x.trim()); return b ? {boss: p[1], place: p[0], kind: p[2], name: p[3]} : {area: p[0], mons: (p[1] || '').split(',').filter(Boolean)}; }); }
function league(f) {
  const R = {}; let cur = null;
  for (let l of fs.readFileSync(ENV.nuz + 'leagues/' + f + '.txt', 'utf8').split('\n')) { l = l.trim(); if (!l) { cur = null; continue; } if (l.startsWith('#')) continue;
    if (l.startsWith('--')) { const p = l.slice(2).split('|').map(x => x.trim()), pic = (p[3] || '').split('#'); cur = R[p[0]] = {id: p[0], name: (p[1] || '').split('#')[0].trim(), spec: p[2] || '', note: (pic.slice(1).join('#') || '').trim(), team: [], opt: {}}; continue; }
    if (l.startsWith('==')) { const m = /^==\s*(\w+)\s*:\s*(.*)$/.exec(l); if (m && cur) cur.opt[m[1]] = m[2]; continue; }
    if (!cur) continue; const p = l.split('|').map(x => x.trim()); if (p.length < 2) continue;
    const [lv, st] = (p[1] || '').split('@'); cur.team.push({n: p[0], lv: +lv, stats: st || '', mv: (p[2] || '').split(',').map(x => x.trim()).filter(Boolean), ab: p[3] || '', it: p[4] || '', st: p[5] || '', tera: p[6] || ''}); }
  return R;
}
module.exports = {ENV, norm, csv, ts, table, text, genOf, guideName, SKIPF, routes, league};
