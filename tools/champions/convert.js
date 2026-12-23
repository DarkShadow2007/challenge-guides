// Builds the Pokémon Champions guide's data files from Pokémon Showdown's data (mods/champions) and PokéAPI's sprite ids.
// node convert.js <out dir>
const fs = require('fs'), L = require('./load.js'), OUT = process.argv[2];
const BB2 = '/home/user/challenge-guides/public/bb2/';
const dex = L('pokedex.ts'), fd = L('mods/champions/formats-data.ts');
const bm = L('moves.ts'), mm = L('mods/champions/moves.ts'), ba = L('abilities.ts'), ma = L('mods/champions/abilities.ts');
const bi = L('items.ts'), mi = L('mods/champions/items.ts'), bl = L('learnsets.ts'), ml = L('mods/champions/learnsets.ts');
const tM = L('text/moves.ts'), tA = L('text/abilities.ts'), tI = L('text/items.ts');
const M = (b, m, k) => Object.assign({}, b[k] || {}, m[k] || {});
const old = JSON.parse(fs.readFileSync(BB2 + 'data.json')), oldFx = JSON.parse(fs.readFileSync(BB2 + 'fx.json'));
const TYPES = old.types, TI = Object.fromEntries(TYPES.map((t, i) => [t, i]));
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

/* ---------- moves ---------- */
const moveKeys = Object.keys(bm).filter(k => { const v = M(bm, mm, k); return !v.isNonstandard && v.name && !v.isZ && !v.isMax; }).sort((a, b) => M(bm, mm, a).num - M(bm, mm, b).num);
const moves = {}, MID = {};
moveKeys.forEach((k, i) => {
  const v = M(bm, mm, k), id = i + 1; MID[k] = id;
  const pp = v.noPPBoosts ? Math.min(v.pp, 20) : (Math.min(v.pp, 20) / 5 + 1) * 4;   // Champions: base PP capped at 20, then the usual PP Ups
  moves[id] = [v.name, TI[v.type], v.category === 'Status' ? 0 : v.category === 'Physical' ? 1 : 2, v.basePower || 0, v.accuracy === true ? 101 : v.accuracy, pp, v.target];
});
/* ---------- move effects (the engine's format, see sim.js fx): BB2's table, then Champions' changes, then new moves from Showdown's data ---------- */
const STI = {atk:1, def:2, spa:3, spd:4, spe:5, accuracy:6, evasion:7}, STS = {par:1, slp:2, frz:3, brn:4, psn:5, tox:5};
function flagsOf(v) { const f = v.flags || {}; return (f.contact ? 1 : 0) | (f.punch ? 8 : 0) | (f.sound ? 16 : 0) | (f.powder ? 32 : 0) | (f.bite ? 64 : 0) | (f.pulse ? 128 : 0) | (f.protect ? 256 : 0); }
function mkFx(k) {
  const v = M(bm, mm, k), f = [v.priority || 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, [], 0, flagsOf(v), 0, 0];
  if (Array.isArray(v.multihit)) { f[1] = v.multihit[0]; f[2] = v.multihit[1]; } else if (v.multihit) f[1] = f[2] = v.multihit;
  if (v.drain) f[3] = Math.round(v.drain[0] / v.drain[1] * 100), f[13] = 8;
  if (v.recoil) f[3] = -Math.round(v.recoil[0] / v.recoil[1] * 100);
  if (v.heal) f[4] = Math.round(v.heal[0] / v.heal[1] * 100), f[13] = 3;
  if (v.critRatio > 1) f[5] = v.critRatio - 1;
  if (v.category === 'Status') {
    if (v.status) f[6] = STS[v.status], f[13] = 1;
    if (v.volatileStatus === 'confusion') f[6] = 6, f[13] = 1;
    if (v.boosts) { f[10] = Object.entries(v.boosts).map(([s, n]) => [STI[s], n]); f[11] = v.target === 'self' || v.target === 'adjacentAllyOrSelf' || v.target === 'allies' ? 1 : 0; f[13] = f[11] ? 2 : 6; f[9] = f[11] ? 0 : 100; }
    if (v.weather || v.terrain || v.pseudoWeather) f[13] = 10;
    if (v.sideCondition) f[13] = 11;
  } else {
    const s = v.secondary || (v.secondaries && v.secondaries[0]);
    if (s) {
      if (s.status) f[6] = STS[s.status], f[7] = s.chance || 100, f[13] = 4;
      if (s.volatileStatus === 'flinch') f[8] = s.chance;
      if (s.volatileStatus === 'confusion') f[6] = 6, f[7] = s.chance, f[13] = 4;
      if (s.boosts) f[10] = Object.entries(s.boosts).map(([x, n]) => [STI[x], n]), f[9] = s.chance || 100, f[13] = 6;
      if (s.self && s.self.boosts) f[10] = Object.entries(s.self.boosts).map(([x, n]) => [STI[x], n]), f[9] = s.chance || 100, f[11] = 1, f[13] = 7;
    }
    if (v.self && v.self.boosts) f[10] = Object.entries(v.self.boosts).map(([x, n]) => [STI[x], n]), f[9] = 100, f[11] = 1, f[13] = 7;
    if (v.ohko) f[13] = 9;
  }
  return f;
}
const fx = {};
for (const k of moveKeys) {
  let f = oldFx[k] ? JSON.parse(JSON.stringify(oldFx[k])) : mkFx(k);
  const c = mm[k], v = M(bm, mm, k);
  if (oldFx[k] && c) {   // Champions changed this move: take the changed parts from Showdown's data
    const n = mkFx(k);
    if (c.secondary || c.self || c.boosts) { f[6] = n[6]; f[7] = n[7]; f[8] = n[8]; f[9] = n[9]; f[10] = n[10]; f[11] = n[11]; if (n[13]) f[13] = n[13]; }
    if (c.priority != null) f[0] = n[0];
  }
  f[12] = (f[12] & ~0x1f9) | flagsOf(v);
  if (k === 'direclaw') f[6] = 5, f[7] = 30, f[13] = 4;   // Showdown keeps this one in code: 30% poison, paralysis or sleep (sim.js picks which)
  if (k === 'howl') f[11] = 1;                             // boosts the user's side
  if (k === 'freezedry' || k === 'frostbreath') f[6] = f[7] = 0;
  f[5] = v.willCrit ? 6 : Math.max(0, (v.critRatio || 1) - 1);   // crit ratio as Showdown has it (Dire Claw, Stone Axe and Ceaseless Edge are normal here)
  fx[k] = f;
}
/* ---------- abilities ---------- */
const abKeys = Object.keys(Object.assign({}, ba, ma)).filter(k => { const v = M(ba, ma, k); return v.name && !v.isNonstandard && v.num > 0; }).sort((a, b) => M(ba, ma, a).num - M(ba, ma, b).num);
const abilities = {}, AID = {};
abKeys.forEach((k, i) => { const v = M(ba, ma, k); AID[k] = i + 1; abilities[i + 1] = [v.name, (tA[k] && (tA[k].shortDesc || tA[k].desc)) || '']; });
/* ---------- items (held items legal in Champions) ---------- */
const items = {}, megastones = {};
for (const k of Object.keys(Object.assign({}, bi, mi))) { const v = M(bi, mi, k); if (!v.name || v.isNonstandard) continue; items[v.name] = [(tI[k] && (tI[k].shortDesc || tI[k].desc)) || '', v.megaStone ? 1 : v.isBerry ? 2 : 0]; }
/* ---------- Pokémon ---------- */
const csv = fs.readFileSync('pokemon.csv', 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
const PAPI = new Map(csv.map(r => [r[1], +r[0]])), PBY = new Map(); for (const r of csv) { const s = +r[2]; if (!PBY.has(s)) PBY.set(s, []); PBY.get(s).push(r); }
const PFIX = {taurospaldeacombat:'tauros-paldea-combat-breed', taurospaldeablaze:'tauros-paldea-blaze-breed', taurospaldeaaqua:'tauros-paldea-aqua-breed', greninjabond:'greninja-battle-bond', meowstic:'meowstic-male', meowsticf:'meowstic-female', indeedee:'indeedee-male', indeedeef:'indeedee-female', basculegion:'basculegion-male', basculegionf:'basculegion-female', lycanroc:'lycanroc-midday', aegislash:'aegislash-shield', gourgeist:'gourgeist-average', gourgeistsmall:'gourgeist-small', gourgeistlarge:'gourgeist-large', gourgeistsuper:'gourgeist-super', toxtricity:'toxtricity-amped', toxtricitylowkey:'toxtricity-low-key', mimikyu:'mimikyu-disguised', squawkabilly:'squawkabilly-green-plumage', squawkabillyblue:'squawkabilly-blue-plumage', squawkabillyyellow:'squawkabilly-yellow-plumage', squawkabillywhite:'squawkabilly-white-plumage', tatsugiri:'tatsugiri-curly', maushold:'maushold-family-of-four', palafin:'palafin-zero', morpeko:'morpeko-full-belly', floetteeternal:'floette-eternal', pyroar:'pyroar', castformsunny:'castform-sunny', castformrainy:'castform-rainy', castformsnowy:'castform-snowy', meowsticmmega:'meowstic-male-mega', meowsticfmega:'meowstic-female-mega'};
function papiId(k, v) {
  if (PFIX[k] && PAPI.has(PFIX[k])) return PAPI.get(PFIX[k]);
  const id = v.name.toLowerCase().replace(/[’'.:]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '');
  if (PAPI.has(id)) return PAPI.get(id);
  const rows = PBY.get(v.num) || [];
  if (!v.forme) { const d = rows.find(r => r[7] === '1'); return d ? +d[0] : null; }
  const toks = id.split('-').slice(1), r = rows.find(r => toks.every(t => r[1].split('-').includes(t)));
  return r ? +r[0] : null;
}
/* names the way the BB2 guide writes them, so its translations (names-*.json) can be reused */
const REG = {Alola:'Alolan', Galar:'Galarian', Hisui:'Hisuian', Paldea:'Paldean'};
function guideName(v) {
  const FIX = {'Castform-Sunny':'Sunny Castform','Castform-Rainy':'Rainy Castform','Castform-Snowy':'Snowy Castform','Greninja-Bond':'Battle Bond Greninja','Floette-Eternal':'Eternal Floette','Meowstic-M-Mega':'Mega Meowstic (Male)','Meowstic-F-Mega':'Mega Meowstic (Female)','Aegislash-Blade':'Blade Aegislash','Toxtricity-Low-Key':'Low Key Toxtricity','Squawkabilly-Blue':'Blue Plumage Squawkabilly','Squawkabilly-Yellow':'Yellow Plumage Squawkabilly','Squawkabilly-White':'White Plumage Squawkabilly','Tatsugiri-Droopy':'Droopy Form Tatsugiri','Tatsugiri-Stretchy':'Stretchy Form Tatsugiri','Indeedee-F':'Female Indeedee','Basculegion-F':'Female Basculegion','Gourgeist-Small':'Small Gourgeist','Gourgeist-Large':'Large Gourgeist','Gourgeist-Super':'Super Size Gourgeist','Tatsugiri-Curly-Mega':'Mega Tatsugiri (Curly)','Tatsugiri-Droopy-Mega':'Mega Tatsugiri (Droopy)','Tatsugiri-Stretchy-Mega':'Mega Tatsugiri (Stretchy)'};
  if (FIX[v.name]) return FIX[v.name];
  if (v.name === 'Farfetch’d') return "Farfetch'd";
  const b = v.baseSpecies || v.name, f = v.forme || '';
  if (!f) return b;
  let m;
  if ((m = /^Mega(?:-([XYZ]))?$/.exec(f))) return 'Mega ' + b + (m[1] ? ' ' + m[1] : '');
  if (REG[f]) return REG[f] + ' ' + b;
  if ((m = /^Paldea-(\w+)$/.exec(f))) return `Paldean ${b} (${m[1]} Breed)`;
  if (b === 'Rotom' || b === 'Lycanroc') return f + ' ' + b;
  if (b === 'Castform') return {Sunny:'Sunny Form', Rainy:'Rainy Form', Snowy:'Snowy Form'}[f] ? b + ' (' + f + ' Form)' : v.name;
  if (f === 'F') return 'Female ' + b;
  if (/Mega/.test(f)) return 'Mega ' + b + ' (' + f.replace(/-?Mega-?/, '') + ')';
  return v.name;
}
/* legal like its other form, but without a row of its own in Showdown's list: the female Meowstic (own hidden ability and moves) */
const TWIN = {meowsticf:'meowstic'}; for (const [k, o] of Object.entries(TWIN)) if (!fd[k] && fd[o]) fd[k] = fd[o];
const holder = k => TWIN_OF[k] || (dex[k].battleOnly && norm([].concat(dex[k].battleOnly)[0])) || null, TWIN_OF = {meowsticfmega:'meowsticf'};
const legal = Object.keys(fd).filter(k => dex[k] && !fd[k].isNonstandard && fd[k].tier !== 'Illegal' && !(dex[k].tags || []).some(t => /Mythical|Restricted/.test(t)));
const byNum = new Map(); for (const k of legal) { const n = dex[k].num; if (!byNum.has(n)) byNum.set(n, []); byNum.get(n).push(k); }
const learnOf = k => { const s = dex[k], keys = [k, holder(k), s.changesFrom && norm(s.changesFrom), s.baseSpecies && norm(s.baseSpecies)].filter(Boolean);
  for (const x of keys) { const L2 = (ml[x] && ml[x].learnset) || null; if (L2) return L2; } for (const x of keys) if (bl[x] && bl[x].learnset) return bl[x].learnset; return {}; };
const mons = [], keyOf = {}, missingPic = [];
for (const [num, ks] of [...byNum.entries()].sort((a, b) => a[0] - b[0])) {
  ks.sort((a, b) => (TWIN[a] ? 1 : 0) - (TWIN[b] ? 1 : 0) || (dex[a].forme ? 1 : 0) - (dex[b].forme ? 1 : 0) || Object.keys(dex).indexOf(a) - Object.keys(dex).indexOf(b));
  ks.forEach((k, i) => {
    const v = dex[k], key = num + '-' + i; keyOf[k] = key;
    const ab = [...new Set(Object.values(v.abilities))].map(n => AID[norm(n)]).filter(Boolean);
    const lrn = Object.keys(learnOf(k)).map(x => MID[x]).filter(Boolean).sort((a, b) => a - b);
    const tag = /Mega/.test(v.forme || '') ? 'Mega' : '';
    const pid = papiId(k, v); if (!pid) missingPic.push(v.name);
    mons.push([key, guideName(v), num, v.types.map(t => TI[t]), ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(s => v.baseStats[s]), ab, 0, tag, lrn, 0, null, 0, 0, pid || 0, k, fd[k].doublesTier || '', fd[k].tier || '']);
    if (tag && v.requiredItem) megastones[key] = v.requiredItem;
  });
}
/* Megas learn what their base form learns */
for (const m of mons) if (m[7] === 'Mega' && !m[8].length) { const b = mons.find(x => x[2] === m[2] && x[0].endsWith('-0')); if (b) m[8] = b[8]; }
fx._w = Object.fromEntries(Object.entries(keyOf).map(([k, key]) => [key, dex[k].weightkg || (dex[k].baseSpecies && (dex[norm(dex[k].baseSpecies)] || {}).weightkg)]).filter(x => x[1]));   // weights in kg (Low Kick, Heavy Slam...)
/* a Mega whose normal form isn't the first one of its number: [Mega] -> the form that holds the stone */
const base = {}; for (const k in keyOf) { const h = /Mega/.test(dex[k].forme || '') && holder(k); if (h && keyOf[h] && !keyOf[h].endsWith('-0')) base[keyOf[k]] = keyOf[h]; }
const data = {base, types: TYPES, colours: old.colours, moves, abilities, items, mons, megastones, src: {ps: process.env.PSC || '', built: new Date().toISOString().slice(0, 10)}};
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(OUT + '/data.json', JSON.stringify(data));
fs.writeFileSync(OUT + '/fx.json', JSON.stringify(fx));
fs.writeFileSync('keyof.json', JSON.stringify(keyOf)); fs.writeFileSync(OUT + '/keyof.json', JSON.stringify(keyOf)); /* the page's copy is for reading Showdown replays */
console.log('mons', mons.length, 'megas', Object.keys(megastones).length, 'moves', moveKeys.length, 'abilities', abKeys.length, 'items', Object.keys(items).length, 'new fx', moveKeys.filter(k => !oldFx[k]).length);
console.log('no picture:', missingPic.join(', ') || 'none');
const nde = JSON.parse(fs.readFileSync(BB2 + 'names-de.json'));
console.log('names without translation:', mons.filter(m => !nde.p[m[1]]).map(m => m[1]).join(', '));
