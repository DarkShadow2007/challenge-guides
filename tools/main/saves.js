// Number tables for reading save files of the main games (public/main/save/g<generation>.json), used by public/bb2/engine/save-gens.js.
//   sp: the game's own Pokémon number -> national number (Gen 1 and 3 count differently)   gr / xp: growth rate per Pokémon and experience per level (level 1 first)
//   it: item number -> name as the guide writes it ("TM05" for machines)                    ch: the letters of the trainer's name
// Sources: PokéAPI's CSV files (item numbers, growth) and the pret disassemblies (Pokémon numbers, letters). Run: PRET=/path/to/clones node tools/main/saves.js
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), L = require('./lib.js');
const PRET = process.env.PRET || '/home/user/pret/', OUT = path.join(__dirname, '../../public/main/save/'), norm = L.norm;
const show = (repo, f) => execFileSync('git', ['-C', PRET + repo, 'show', 'HEAD:' + f], {maxBuffer: 1e8}).toString();
/* ---------- growth ---------- */
const spec = L.csv('pokemon_species'), xpc = L.csv('experience'), xp = {}, MAX = {1: 151, 2: 251, 3: 386, 4: 493, 5: 649};
for (const r of xpc) (xp[r.growth_rate_id] = xp[r.growth_rate_id] || [])[+r.level - 1] = +r.experience;
/* ---------- item names: as in Showdown's list, which the guide's own data uses; names the guide writes differently win ---------- */
const items = L.csv('items'), byId = new Map(items.map(r => [r.id, r.identifier])), en = new Map(L.csv('item_names').filter(r => r.local_language_id === '9').map(r => [r.item_id, r.name]));
const SD = new Map(Object.values(L.ts('items.ts')).filter(x => x && x.name).map(x => [norm(x.name), x.name]));
const GRP = {1: ['rb', 'yellow'], 2: ['gs', 'crystal'], 3: ['rs', 'emerald', 'frlg'], 4: ['dp', 'platinum', 'hgss'], 5: ['bw', 'b2w2']};
const own = g => { const o = new Map(); for (const d of GRP[g]) for (const f of fs.readdirSync(L.ENV.out + d)) if (/\.json$/.test(f) && !/^(data|fx|pics|world-)/.test(f)) for (const n of Object.keys(JSON.parse(fs.readFileSync(L.ENV.out + d + '/' + f)).items || {})) o.set(norm(n), n); return o; };
/* ---------- Pokémon numbers ---------- */
function sp1() { const dex = {}; let n = 0; for (const m of show('pokered', 'constants/pokedex_constants.asm').matchAll(/^\s*const (DEX_\w+)/gm)) dex[m[1]] = ++n;
  const a = [0]; for (const m of show('pokered', 'data/pokemon/dex_order.asm').matchAll(/^\s*db (DEX_\w+|0)\b/gm)) a.push(m[1] === '0' ? 0 : dex[m[1]] || 0); return a; }
function sp3() { const c = show('pokeemerald', 'include/constants/species.h'), S = {}; for (const m of c.matchAll(/#define SPECIES_(\w+)\s+(\d+)\s*$/gm)) S[m[1]] = +m[2];
  const e = show('pokeemerald', 'include/constants/pokedex.h'), N = {}; let n = -1; for (const m of e.slice(e.indexOf('NATIONAL_DEX_NONE')).matchAll(/NATIONAL_DEX_(\w+)\s*,/g)) if (!(m[1] in N)) N[m[1]] = ++n;
  const a = []; for (const [k, i] of Object.entries(S)) if (N[k] && N[k] < 387 && i < 412) a[i] = N[k]; return Array.from(a, x => x || 0); }
/* ---------- letters ---------- */
const ch3 = () => { const o = {}; for (const m of show('pokeemerald', 'charmap.txt').matchAll(/^'(.)'\s*=\s*([0-9A-F]{2})\s*(?:@.*)?$/gm)) { const c = parseInt(m[2], 16); if (!(c in o) && c < 0xF7 && !/[\u3000-\u9fff]/.test(m[1])) o[c] = m[1]; } return o; };
const abc = (A, a, d) => { const o = {}; for (let i = 0; i < 26; i++) { o[A + i] = String.fromCharCode(65 + i); o[a + i] = String.fromCharCode(97 + i); } for (let i = 0; i < 10; i++) o[d + i] = String(i); return o; };
fs.mkdirSync(OUT, {recursive: true});
for (const g of [1, 2, 3, 4, 5]) {
  const mine = own(g), it = {};
  for (const r of L.csv('item_game_indices')) if (+r.generation_id === g) { const s = byId.get(r.item_id) || '', e = en.get(r.item_id) || s, tm = /^(tm|hm)(\d+)$/.exec(s), k = norm(e); if (it[r.game_index] == null) it[r.game_index] = tm ? tm[1].toUpperCase() + tm[2].padStart(2, '0') : mine.get(k) || SD.get(k) || e; }
  const o = {gr: [0], xp, it}; for (const r of spec) if (+r.id <= MAX[g]) o.gr[+r.id] = +r.growth_rate_id;
  if (g === 1) o.sp = sp1(); if (g === 3) { o.sp = sp3(); o.ch = ch3(); } if (g < 3) o.ch = Object.assign(abc(0x80, 0xA0, 0xF6), {0x7F: ' ', 0xE8: '.', 0xE3: '-'});
  if (g === 4) o.ch = Object.assign(abc(0x12B, 0x145, 0x121), {0x1DE: ' '});
  fs.writeFileSync(OUT + 'g' + g + '.json', JSON.stringify(o)); console.log('g' + g, Object.keys(it).length, 'items', (o.sp || []).filter(Boolean).length, 'numbers', Object.keys(o.ch || {}).length, 'letters');
}
