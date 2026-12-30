// Builds one main game's data files: node convert.js <group id> [<group id> ...] | all
// Output: public/main/<group>/data.json (shared by its versions), <version>.json (wild Pokémon, bosses, places), fx.json (move effects)
const fs = require('fs'), path = require('path'), L = require('./lib.js'), {csv, table, text, norm, genOf, guideName, SKIPF, ENV} = L;
const GAMES = require('./games.js'), {finder} = require('./finds.js'), LE = require('./legends.js'), GIM = require('./gim.js');
const old = JSON.parse(fs.readFileSync(ENV.bb2 + 'data.json')), oldFx = JSON.parse(fs.readFileSync(ENV.bb2 + 'fx.json'));
const TYPES = old.types, TI = Object.fromEntries(TYPES.map((t, i) => [t, i]));
const by = (rows, k) => { const m = new Map(); for (const r of rows) { if (!m.has(r[k])) m.set(r[k], []); m.get(r[k]).push(r); } return m; };
const STI = {atk: 1, def: 2, spa: 3, spd: 4, spe: 5, accuracy: 6, evasion: 7}, STS = {par: 1, slp: 2, frz: 3, brn: 4, psn: 5, tox: 5};

/* ---------- move effects in the simulator's format (see fx in sim.js) ---------- */
const flagsOf = v => { const f = v.flags || {}; return (f.contact ? 1 : 0) | (f.charge ? 2 : 0) | (f.recharge ? 4 : 0) | (f.punch ? 8 : 0) | (f.sound ? 16 : 0) | (f.powder ? 32 : 0) | (f.bite ? 64 : 0) | (f.pulse ? 128 : 0) | (f.protect ? 256 : 0); };
function mkFx(v) {
  const f = [v.priority || 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, [], 0, flagsOf(v), 0, 0];
  if (Array.isArray(v.multihit)) { f[1] = v.multihit[0]; f[2] = v.multihit[1]; } else if (v.multihit) f[1] = f[2] = v.multihit;
  if (v.drain) f[3] = Math.round(v.drain[0] / v.drain[1] * 100), f[13] = 8;
  if (v.recoil) f[3] = -Math.round(v.recoil[0] / v.recoil[1] * 100);
  if (v.heal) f[4] = Math.round(v.heal[0] / v.heal[1] * 100), f[13] = 3;
  f[5] = v.willCrit ? 6 : Math.max(0, (v.critRatio || 1) - 1);
  const bst = o => Object.entries(o).filter(([, n]) => n).map(([s, n]) => [STI[s], n]);
  if (v.category === 'Status') {
    if (v.status) f[6] = STS[v.status], f[13] = 1;
    if (v.volatileStatus === 'confusion') f[6] = 6, f[13] = 1;
    if (v.boosts) { f[10] = bst(v.boosts); f[11] = ['self', 'adjacentAllyOrSelf', 'allies'].includes(v.target) ? 1 : 0; f[13] = f[11] ? 2 : 6; f[9] = f[11] ? 0 : 100; }
    if (v.weather || v.terrain || v.pseudoWeather) f[13] = 10;
    if (v.sideCondition) f[13] = 11;
  } else {
    for (const s of [v.secondary, ...(v.secondaries || [])].filter(Boolean)) {
      if (s.status) f[6] = STS[s.status], f[7] = s.chance || 100, f[13] = 4;
      if (s.volatileStatus === 'flinch') f[8] = s.chance;
      if (s.volatileStatus === 'confusion') f[6] = 6, f[7] = s.chance, f[13] = 4;
      if (s.boosts) f[10] = bst(s.boosts), f[9] = s.chance || 100, f[13] = 6;
      if (s.self && s.self.boosts) f[10] = bst(s.self.boosts), f[9] = s.chance || 100, f[11] = 1, f[13] = 7;
    }
    if (v.self && v.self.boosts) f[10] = bst(v.self.boosts), f[9] = 100, f[11] = 1, f[13] = 7;
    if (v.ohko) f[13] = 9;
  }
  return f;
}
/* BB2's table knows the special cases (Leech Seed, Wrap, Protect...); everything this generation does differently from today, and what the hack changed, comes from Showdown */
function fxOf(k, v, v9) {
  const n = mkFx(v), o = oldFx[k]; if (!o) return n;
  const f = JSON.parse(JSON.stringify(o)), c = v9 ? mkFx(v9) : n, J = JSON.stringify;
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) if (J(n[i]) !== J(c[i])) f[i] = n[i];
  if (J(n) !== J(c) && n[13]) f[13] = n[13];
  for (const i of [0, 1, 2, 3, 5, 8]) f[i] = n[i];
  if (v.category !== 'Status') { if (n[7] || (f[6] >= 1 && f[6] <= 6)) { f[6] = n[6]; f[7] = n[7]; } f[9] = n[9]; f[10] = n[10]; f[11] = n[11]; }
  else { if (J(n[10]) !== J(f[10]) && n[10].length) { f[10] = n[10]; f[11] = n[11]; } }
  f[12] = (f[12] & ~0x1f9) | (n[12] & 0x1f9);
  if (k === 'freezedry') f[6] = f[7] = 0;
  return f;
}

/* ---------- evolutions ---------- */
const ITN = {'Thunder Stone': 'Thunderstone', 'Deep Sea Tooth': 'DeepSeaTooth', 'Deep Sea Scale': 'DeepSeaScale'};
const inm = n => ITN[n] || n;
/* where "level up at a special place" evolutions happen, per game */
const SPOT = {magnet: {dp: 'Mt. Coronet', pt: 'Mt. Coronet', bw: 'Chargestone Cave', b2w2: 'Chargestone Cave', xy: 'Route 13', oras: 'New Mauville', sm: 'Vast Poni Canyon', usum: 'Vast Poni Canyon', bdsp: 'Mt. Coronet', pla: 'Coronet Highlands'},
  moss: {dp: 'Eterna Forest', pt: 'Eterna Forest', bw: 'Pinwheel Forest', b2w2: 'Pinwheel Forest', xy: 'Route 20', oras: 'Petalburg Woods', sm: 'Lush Jungle', usum: 'Lush Jungle', bdsp: 'Eterna Forest'},
  ice: {dp: 'Route 217', pt: 'Route 217', bw: 'Twist Mountain', b2w2: 'Twist Mountain', xy: 'Frost Cavern', oras: 'Shoal Cave', sm: 'Mount Lanakila', usum: 'Mount Lanakila', bdsp: 'Route 217'}};
function evoHow(v, G) {
  if (G.sb) { const x = LE.evo(G.id, v); if (x !== undefined) return x; }
  const g = G.gen, n = v.name, id = G.id, c = v.evoCondition || '', t = v.evoType, tod = /at night/.test(c) ? ', night' : /during the day/.test(c) ? ', day' : /evening/.test(c) ? ', evening' : '';
  const spot = {Magnezone: 'magnet', Probopass: 'magnet', Vikavolt: 'magnet', Leafeon: 'moss', Glaceon: 'ice', Crabominable: 'ice'}[n];
  if (spot && SPOT[spot][id]) return 'Level up: ' + SPOT[spot][id];
  if (spot && g < 8 && g > 3) return null;
  if (n === 'Milotic' && g < 5) return 'High Beauty';
  if (n === 'Milotic' && id === 'bdsp') return 'High Beauty';
  if ((n === 'Espeon' || n === 'Umbreon') && id === 'frlg') return null;
  if (n === 'Sylveon') return g < 8 ? 'High friendship, knowing a Fairy-type move' : 'High friendship, knowing a Fairy-type move';
  if (n === 'Mantine') return 'Level up with Remoraid in the party';
  if (n === 'Escavalier') return 'Trade for Shelmet'; if (n === 'Accelgor') return 'Trade for Karrablast';
  if (n === 'Goodra' || n === 'Goodra-Hisui') return `Lv ${v.evoLevel} in rain`;
  if (/^Hitmon/.test(n)) return 'Lv 20 ' + (n === 'Hitmonlee' ? 'Attack higher than Defense' : n === 'Hitmonchan' ? 'Defense higher than Attack' : 'Attack equal to Defense');
  if (n === 'Pangoro') return 'Lv 32 with a Dark type in the party'; if (n === 'Malamar') return 'Lv 30 holding the console upside down';
  if (t === 'trade') return 'Trade' + (v.evoItem ? ', holding ' + inm(v.evoItem) : '');
  if (t === 'useItem') return inm(v.evoItem) + (/Frosl|Gallade/.test(n) ? (n === 'Froslass' ? ', female' : ', male') : '');
  if (t === 'levelFriendship') return 'High friendship' + (g === 3 && id === 'frlg' ? '' : tod);
  if (t === 'levelMove') return 'Level up knowing ' + v.evoMove; if (t === 'levelHold') return 'Level up holding ' + inm(v.evoItem) + tod;
  if (n === 'Runerigus' && id === 'za') return 'Walk under the bridge between Wild Zones 11 and 17 after losing 49 HP';
  if (t === 'other') return EVX[n] && (g < 9 ? EVX[n] : EVX[n].replace(/ in (agile|strong) style$/, '')) || c.replace(/^./, x => x.toUpperCase());
  if (v.evoLevel) return 'Lv ' + v.evoLevel + (n === 'Wormadam' || n === 'Vespiquen' || n === 'Salazzle' ? ' female' : n === 'Mothim' ? ' male' : tod ? tod.slice(1) : '');
  return c ? c.replace(/^./, x => x.toUpperCase()) : null;
}
const EVX = {'Sirfetch’d': '3 critical hits in one battle', Runerigus: 'Walk under the stone bridge in Dusty Bowl after losing 49 HP', Alcremie: 'Strawberry Sweet', Urshifu: 'Darkness Scroll', 'Urshifu-Rapid-Strike': 'Scroll of Waters', Wyrdeer: 'Psyshield Bash 20 times in agile style', Basculegion: 'Lose 294 HP from recoil', 'Basculegion-F': 'Lose 294 HP from recoil', Overqwil: 'Barb Barrage 20 times in strong style',
  Pawmot: "Level up after 1,000 steps in Let's Go", Rabsca: "Level up after 1,000 steps in Let's Go", Brambleghast: "Level up after 1,000 steps in Let's Go", Annihilape: 'Rage Fist 20 times', Kingambit: 'Defeat 3 Bisharp holding a Leader’s Crest', Gholdengo: '999 Gimmighoul Coins'};

/* ---------- places and catching methods ---------- */
const locN = {}, locA = {}, areaP = {};
for (const r of csv('location_names')) if (r.local_language_id === '9') locN[r.location_id] = r.name;
for (const r of csv('location_areas')) locA[r.id] = r;
for (const r of csv('location_area_prose')) if (r.local_language_id === '9') areaP[r.location_area_id] = r.name;
const METHOD = {walk: 'Grass', surf: 'Surfing', 'old-rod': 'Old Rod', 'good-rod': 'Good Rod', 'super-rod': 'Super Rod', 'rock-smash': 'Rock Smash', headbutt: 'Headbutt', 'headbutt-low': 'Headbutt', 'headbutt-normal': 'Headbutt', 'headbutt-high': 'Headbutt', 'dark-grass': 'Dark grass', 'grass-spots': 'Rustling grass', 'cave-spots': 'Dust clouds', 'bridge-spots': 'Shadows', 'super-rod-spots': 'Fishing in rippling water', 'surf-spots': 'Rippling water',
  'yellow-flowers': 'Flowers', 'purple-flowers': 'Flowers', 'red-flowers': 'Flowers', 'rough-terrain': 'Rough terrain', gift: 'Gift', 'gift-egg': 'Egg gift', static: 'Fixed encounter', pokeflute: 'Poké Flute', 'squirt-bottle': 'Squirt Bottle', 'wailmer-pail': 'Wailmer Pail', seaweed: 'Diving', 'roaming-grass': 'Roaming', 'roaming-water': 'Roaming', 'devon-scope': 'Devon Scope', 'feebas-tile-fishing': 'Fishing on special tiles', 'island-scan': 'Island Scan', sos: 'SOS call', 'bubbling-spots': 'Bubbling spots', 'sos-from-bubbling-spot': 'SOS call', 'berry-trees': 'Berry tree', 'npc-trade': 'In-game trade',
  overworld: 'Overworld', 'overworld-water': 'Surfing', 'overworld-flying': 'Overworld', 'overworld-special': 'Overworld', 'overworld-flying-special': 'Overworld', 'overworld-water-special': 'Surfing', horde: 'Horde', 'hidden-grotto': 'Hidden Grotto', 'honey-tree': 'Honey tree', 'overworld-dirt': 'Overworld', wanderer: 'Overworld', 'wanderer-water': 'Surfing', 'chase-water': 'Surfing', 'dynamax-adventure': 'Dynamax Adventure', 'max-raid': 'Max Raid Battle', 'trash-can-ambush': 'Trash cans', 'rustling-bush-ambush': 'Rustling bushes', 'ceiling-ambush': 'Ambush', 'ground-ambush': 'Ambush', 'sky-ambush': 'Ambush'};
const MID = Object.fromEntries(csv('encounter_methods').map(r => [r.id, r.identifier])), CID = Object.fromEntries(csv('encounter_condition_values').map(r => [r.id, r.identifier]));
const SLOT = Object.fromEntries(csv('encounter_slots').map(r => [r.id, r])), COND = by(csv('encounter_condition_value_map'), 'encounter_id');
const PNAME = Object.fromEntries(csv('pokemon').map(r => [r.id, r]));
/* events of the time (tickets, distributions, other consoles): not something a player can still get in the game itself */
const EVENT = /^(—|Pokémon Dream|Navel Rock|Birth Island|Faraway Island|Newmoon Island|Flower Paradise|Hall of Origin|Sinjoh Ruins|Liberty Garden|Poké Pelago|Unknown|Pokémon (HOME|Bank)|Dynamax Adventure)/;
/* where forms change (www.serebii.net: itemdex/<item>.shtml, pokedex-…/<number>.shtml "changes form"); Platinum's Rotom needs an event item */
const FORMAT = [[/^Rotom-/, {bw: 'Route 9', b2w2: 'Route 9', xy: 'Lumiose City', usum: 'Route 1', bdsp: 'Eterna Galactic Building', sv: 'Porto Marinada'}], [/^Giratina-Origin$/, {platinum: 'Distortion World', oras: 'Route 130', usum: "Hau'oli City"}],
  [/^Kyurem-/, {b2w2: 'Giant Chasm', oras: 'Gnarled Den', usum: 'Aether Paradise', sv: 'Porto Marinada'}, n => /Black/.test(n) ? 'Zekrom' : 'Reshiram'], [/^Necrozma-D/, {usum: 'Mount Lanakila', sv: 'Porto Marinada'}, n => /Dusk/.test(n) ? 'Solgaleo' : 'Lunala'], [/^(Tornadus|Thundurus|Landorus)-Therian$/, {oras: 'Mauville City', usum: 'Heahea City'}], [/^Ogerpon-(Well|Hearth|Corner)/, {sv: 'Dreaded Den'}]];
const BADC = /^(slot2-(?!none)|other-event|other-virtual-console|save-data|story-progress-national-dex-never|other-complete-mt|radio-|weekday-never)/;
const POSTC = /^(swarm-yes|radar-on|story-progress-(hall-of-fame|national-dex|beat-elite-four-round-two|beat-red|finished-looker|catch-all|catch-five|save-village)|other-snorlax-11|tv-option|johto-safari-blocks-(?!inactive)|other-(captured-all|level-100|raikou|groudon|dialga|tornadus|reshiram|uxie|scan-qr|find-50|regirock|castform))/;

/* the last ability of each generation: Showdown's Pokédex also lists second abilities that only came later (Breloom's Poison Heal in Emerald) */
const ABMAX = {3: 76, 4: 123, 5: 164, 6: 191, 7: 233, 8: 267, 9: 999};
function build(G) {
  const out = ENV.out + G.id + '/'; fs.mkdirSync(out, {recursive: true});
  const g = G.gen, mod = G.mod, dex = table(mod, 'pokedex'), moves = G.sb ? Object.assign({}, table(mod, 'moves')) : table(mod, 'moves'), moves9 = table('', 'moves'), abils = table(mod, 'abilities'), dexNow = table('', 'pokedex');
  const POST = G.leaders.length, warn = [], itG = table(mod, 'items'); noItem.clear();
  /* Legends games: type, class, PP (Z-A: seconds until it can be used again), power and accuracy of their own */
  if (G.sb) for (const [n, [ty, ca, pp, bp, ac]] of Object.entries(LE.moves(G.id))) { const k = norm(n), v = moves[k]; if (!v) { warn.push('move ' + n); continue; } moves[k] = Object.assign({}, v, {type: ty, category: ca, pp, basePower: bp, accuracy: ac > 100 ? true : ac}); }
  /* ---------- which Pokémon ---------- */
  const learnBy = by(csv('pokemon_moves').filter(r => +r.version_group_id === G.vg), 'pokemon_id');
  const PID = new Map(csv('pokemon').map(r => [norm(r.identifier), r.id])), DEF = new Map(csv('pokemon').filter(r => r.is_default === '1').map(r => [+r.species_id, r.id]));
  const PFX = {'Tauros-Paldea-Combat': 'tauros-paldea-combat-breed', 'Tauros-Paldea-Blaze': 'tauros-paldea-blaze-breed', 'Tauros-Paldea-Aqua': 'tauros-paldea-aqua-breed', 'Meowstic-F': 'meowstic-female', 'Indeedee-F': 'indeedee-female', 'Basculegion-F': 'basculegion-female', 'Oinkologne-F': 'oinkologne-female', 'Darmanitan-Galar': 'darmanitan-galar-standard', 'Necrozma-Dusk-Mane': 'necrozma-dusk', 'Necrozma-Dawn-Wings': 'necrozma-dawn', 'Zygarde-10%': 'zygarde-10', 'Pikachu-Starter': 'pikachu-starter', 'Eevee-Starter': 'eevee-starter', 'Squawkabilly-Blue': 'squawkabilly-blue-plumage', 'Squawkabilly-Yellow': 'squawkabilly-yellow-plumage', 'Squawkabilly-White': 'squawkabilly-white-plumage', 'Ogerpon-Wellspring': 'ogerpon-wellspring-mask', 'Ogerpon-Hearthflame': 'ogerpon-hearthflame-mask', 'Ogerpon-Cornerstone': 'ogerpon-cornerstone-mask', 'Greninja-Bond': 'greninja-battle-bond'};
  const pidOf = v => PID.get(norm(PFX[v.name] || v.name)) || (!v.forme ? DEF.get(v.num) : null);
  const all = Object.keys(dexNow).filter(k => { const v = dexNow[k]; return v.num > 0 && !/CAP|Custom/.test(v.isNonstandard || '') && !SKIPF.test(v.name) && v.name !== 'Pichu-Spiky-eared' && !/^(Greninja-Ash|Zygarde-Complete)$/.test(v.name); });
  const idx = {}, KEY = {}; all.sort((a, b) => dexNow[a].num - dexNow[b].num || (dexNow[a].forme ? 1 : 0) - (dexNow[b].forme ? 1 : 0)); for (const k of all) { const n = dexNow[k].num; idx[n] = (idx[n] ?? -1) + 1; KEY[k] = n + '-' + idx[n]; }
  const own = all.filter(k => { const v = dexNow[k]; if (genOf(v) > g) return false; if (G.noForm && G.noForm.test(v.name)) return false; if (G.only) return G.only(v, learnBy.has(pidOf(v)), k); return true; });
  const inG = new Set(own);
  /* ---------- moves ---------- */
  const MVID = Object.fromEntries(csv('moves').map(r => [r.id, norm(r.identifier)])), MFIX = {visegrip: 'visegrip', vicegrip: 'visegrip', feintattack: 'feintattack', faintattack: 'feintattack', smellingsalts: 'smellingsalts', highjumpkick: 'highjumpkick', hijumpkick: 'highjumpkick'};
  const mk = k => MFIX[k] || k, usedMv = new Set();
  /* "level 1" moves of an evolved Pokémon that its earlier forms can't learn: only from the Move Reminder (a place, REMIND), in Generation 1 and 2 not at all; from Sword/Shield on it is free */
  const RM = REMIND[G.id], TUT = (G.tutors || ['Move Tutor']).concat(RM ? [RM[0] + ': Move Reminder'] : []), RC = RM ? 300 + TUT.length - 1 : g < 3 ? 0 : 1, KN = {};
  const known = k => { if (KN[k]) return KN[k]; const v = dexNow[k], p = v.prevo && norm(v.prevo), P = p && inG.has(p) ? known(p) : null, s = new Set(P || []), R = learnBy.get(pidOf(v)) || []; for (const r of R) if (r.pokemon_move_method_id === '1' && (+r.level !== 1 || !P)) s.add(r.move_id); return KN[k] = s; };
  const learn = {}; let usedVG = 0;
  const TMN = {}; for (const r of csv('machines')) if (+r.version_group_id === G.vg) { const it = MITEM[r.item_id] || ''; const m = /^(tm|hm|tr)(\d+)$/.exec(it); if (m) TMN[r.move_id] = [m[1].toUpperCase(), +m[2]]; }
  const tcode = {TM: 1000, HM: 2000, TR: 3000}, tms = {};
  for (const [mid, [t, n]] of Object.entries(TMN)) { const v = moves[mk(MVID[mid])]; if (v) tms[t + String(n).padStart(2, '0')] = v.name; }
  for (const k of own) {
    const v = dexNow[k], rows = learnBy.get(pidOf(v)) || (v.baseSpecies && learnBy.get(pidOf(dexNow[norm(v.baseSpecies)]))) || [], out = [];
    for (const r of rows) { const mv = moves[mk(MVID[r.move_id])]; if (!mv) { continue; } const me = r.pokemon_move_method_id, id = mv.num; let c = 0;
      if (me === '1') { c = Math.max(1, +r.level); if (+r.level === 1 && RC !== 1 && v.prevo && inG.has(norm(v.prevo)) && !known(k).has(r.move_id)) { c = RC; if (!c) continue; } } else if (me === '4') { const t = TMN[r.move_id]; if (!t) continue; c = tcode[t[0]] + t[1]; } else if (me === '2') c = 400; else if (me === '3') { const w = G.tutorAt && G.tutorAt[mv.name]; c = 300 + (w ? Math.max(0, G.tutors.indexOf(w)) : 0); } else if (me === '10') c = 1; else continue;
      out.push([id, c]); usedMv.add(mk(MVID[r.move_id])); }
    out.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const s = new Set(); learn[k] = out.filter(([a, b]) => !s.has(a + '|' + b) && s.add(a + '|' + b)).flat(); if (learn[k].length) usedVG++;
  }
  /* ---------- bosses of each version ---------- */
  const SY = G.story && require('./story/' + G.id + '.js'), vers = G.versions.map(V => SY ? {V, rt: SY.routes(V), lg: SY.league(V)} : {V, rt: L.routes(V.route || G.route), lg: L.league(V.league || G.league)});
  for (const {V, lg} of vers) for (const b of [...Object.values(lg), ...(G.after ? require('./story/' + G.after + '.js')(V) : [])]) for (const p of b.team) for (const m of p.mv) if (moves[mk(norm(m))]) usedMv.add(mk(norm(m)));
  const mvOut = {}, fx = {};
  const tcat = v => v.category === 'Status' ? 0 : g < 4 ? (['Fire', 'Water', 'Grass', 'Ice', 'Electric', 'Dark', 'Psychic', 'Dragon'].includes(v.type) ? 2 : 1) : v.category === 'Physical' ? 1 : 2;
  for (const k of [...usedMv].sort((a, b) => moves[a].num - moves[b].num)) { const v = moves[k]; mvOut[v.num] = [v.name, TI[v.type] ?? 0, tcat(v), v.basePower || (v.category === 'Status' ? 0 : 1), v.accuracy === true ? 101 : v.accuracy, v.pp]; fx[norm(v.name)] = fxOf(k, v, moves9[k]); }
  if (G.fxPatch) G.fxPatch(fx, moves);
  /* ---------- abilities ---------- */
  const abUse = new Set(), aid = n => { const v = abils[norm(n)]; if (!v) { warn.push('ability ' + n); return 0; } abUse.add(norm(n)); return v.num; };
  /* ---------- Pokémon rows ---------- */
  const rows = {}, now = table('', 'pokedex'), stones = {};
  for (const k of own) {
    const v = dex[k] || now[k], t = v.types.map(x => TI[x]), bs = v.baseStats, a = v.abilities || {};
    const ab = g < 3 || (G.no || {}).ab ? [] : [a[0], a[1]].filter(n => n && (abils[norm(n)] || {}).num <= ABMAX[g]).map(aid), h = g >= 5 && !(G.no || {}).ab && a.H && !(G.noHidden) ? aid(a.H) : 0;
    const tag = /^Mega/.test(v.forme || '') || /-Mega/.test(v.name) ? 'Mega' : v.forme === 'Primal' ? 'Primal' : '';
    rows[k] = [KEY[k], guideName(now[k]), v.num, t, [bs.hp, bs.atk, bs.def, bs.spa, bs.spd, bs.spe], ab, h, tag, learn[k], 0, 0, (v.evos || now[k].evos || []).some(e => inG.has(norm(e))) ? 1 : 0, /Restricted|Mythical|Sub-Legendary|Paradox/.test((now[k].tags || []).join()) || /Restricted|Mythical|Sub-Legendary/.test(((now[norm(now[k].baseSpecies || '')] || {}).tags || []).join()) ? 1 : 0];
    if (tag && v.requiredItem) stones[KEY[k]] = v.requiredItem;
  }
  fx._w = Object.fromEntries(own.map(k => [KEY[k], (dex[k] || now[k]).weightkg]).filter(x => x[1]));
  { const o = GIM.gimData(G, Object.keys(fx)); if (o) fx._g = o; } /* Tera, Z-Moves, Dynamax */
  const abOut = {}; for (const k of abUse) abOut[abils[k].num] = [abils[k].name, text('abilities', k, g)];
  /* ---------- evolutions ---------- */
  const edges = [];
  for (const k of own) { const v = dexNow[k]; if (/^Mega|^Primal|-Mega/.test(v.forme || '')) { const h = KEY[norm(v.changesFrom || v.baseSpecies)] || KEY[norm(v.name.replace(/-Mega.*/, ''))] || KEY[norm(v.baseSpecies)]; edges.push([v.battleOnly ? KEY[norm([].concat(v.battleOnly)[0])] || h : h, KEY[k], v.requiredMove ? 'Knowing ' + v.requiredMove : 'Holding ' + v.requiredItem]); continue; }
    if (!v.prevo || !inG.has(norm(v.prevo)) || (genOf(v) > g)) continue; if (G.noEvo && G.noEvo.test(v.name)) continue; const how = evoHow(v, G); if (how) edges.push([KEY[norm(v.prevo)], KEY[k], how]); }
  /* ---------- each version: places, wild Pokémon, bosses ---------- */
  const nameKey = n => { n = String(n).split('>')[0].replace(/-totem(-.*)?$/, ''); const f = norm(n); const A = {nidoranf: 'nidoranf', nidoranfemale: 'nidoranf', nidoranm: 'nidoranm', nidoranmale: 'nidoranm'}; let k = A[f] || f; if (inG.has(k)) return k; if (G.sb && inG.has(k + 'hisui')) return k + 'hisui'; const v = dexNow[k]; if (v) { const b = norm(v.baseSpecies || v.name); if (inG.has(b)) return b; }
    const p = csv('pokemon').find(r => r.identifier === String(n).toLowerCase()); if (p) { const d = Object.keys(dexNow).find(q => dexNow[q].num === +p.species_id && !dexNow[q].forme); if (d && inG.has(d)) return d; } return null; };
  const pidKey = {}; for (const k of own) { const p = pidOf(dexNow[k]); if (p) pidKey[p] = k; }
  const defKey = {}; for (const k of own) if (!dexNow[k].forme) defKey[dexNow[k].num] = k;
  const vout = {};
  for (const {V, rt, lg} of vers) {
    const al = Object.assign({}, G.alias, V.alias), leaders = V.leaders || G.leaders, lead = Object.assign({}, G.leadId, V.leadId);
    /* walk through the route order: every gym (or other milestone) passed raises the stage */
    let st = 0; const stageOf = {}, order = [], bosses = [];
    const isLead = b => { if (lead[b.boss] === false) return null; if (lead[b.boss] != null) return lead[b.boss]; if (b.kind === 'gym-leader' && /^\d+$/.test(b.boss)) return +b.boss - 1; if (b.kind === 'champion') return -1; return null; };
    const nm = s => { const x = s in al ? al[s] : s; return Array.isArray(x) ? x : (x || '').replace(/’/g, "'"); };
    /* gyms the list has in another order than the badges */
    for (const [a, b] of V.move || G.move || []) { const i = rt.findIndex(r => r.boss === a), x = rt.splice(i, 1)[0]; rt.splice(rt.findIndex(r => r.boss === b), 0, x); }
    for (const r of rt) {
      if (r.area) { if (/^Starter/.test(r.area)) continue; for (const a of [].concat(nm(r.area) || []).filter(Boolean)) if (stageOf[a] == null) { stageOf[a] = st; order.push(a); } continue; }
      const b = lg[r.boss]; if (b && (G.fixTeam || {})[r.boss] && !b.fx) { b.fx = 1; G.fixTeam[r.boss](b.team); } if (!b) { warn.push(V.id + ': no team for ' + r.boss); continue; }
      const pl = ((V.boss || {})[r.boss] || (G.boss || {})[r.boss] || {}).p || nm(r.place); if (pl && stageOf[pl] == null) { stageOf[pl] = st; order.push(pl); }
      bosses.push(mkBoss(b, r, st, pl)); const li = isLead(r); if (li != null) st = li < 0 ? POST : Math.max(st, li + 1);
    }
    /* battles after the story that the list doesn't have */
    if (G.after) for (const x of require('./story/' + G.after + '.js')(V)) bosses.push(mkBoss({name: x.name, team: x.team, opt: x.double ? {double: 1} : {}}, {boss: x.id, name: x.name, kind: 'other', c: x.c}, POST, x.at));
    for (const [a, s] of Object.entries(Object.assign({}, G.areas, V.areas))) { stageOf[a] = s; if (!order.includes(a)) order.push(a); }
    function mkBoss(b, r, st, pl) {
      const o = Object.assign({}, (G.boss || {})[r.boss], (V.boss || {})[r.boss]), cl = o.c || r.c || CLS(r, b, G), n = o.n || (b.name || r.name).replace(/ \(Optional\)/, '').replace('Ghestsis', 'Ghetsis').replace(/ &james/i, ' & James').replace(/^(Team Skull |Captain |Island Kahuna |Executive )/, '');
      const post = st >= POST, tag = o.tag || (b.opt.double ? 'Double battle' : '');
      const mk = f => b.team.filter(f).map(p => { const k = nameKey(p.n), key = k && KEY[k]; if (!key) { warn.push(V.id + ' boss Pokémon ' + p.n); return null; } const m = rows[k];
        let ab = p.ab && abils[norm(p.ab)] ? abils[norm(p.ab)].name : g < 3 || (G.no || {}).ab ? '' : (m[5].map(i => (abOut[i] || [''])[0])[0] || ''); if (g < 3 || (G.no || {}).ab) ab = '';
        const it = p.it ? itemName(p.it) : ''; const ms = p.mv.map(x => moves[mk2(norm(x))]).filter(Boolean).map(v => v.num); if (p.mv.length !== ms.length) warn.push(V.id + ' move of ' + p.n + ': ' + p.mv.filter(x => !moves[mk2(norm(x))]).join());
        const row = [key, m[1], p.lv, ab, it, ms, '', 0, g < 3 ? 16 : g < 5 ? 24 : 31]; if (p.tera) row[11] = p.tera.replace(/^./, c => c.toUpperCase()); return row; }).filter(Boolean);
      const mk2 = x => MFIX[x] || x;
      const ss = [...new Set(b.team.map(p => p.st).filter(Boolean))]; let v;
      if (ss.length) { const O = {grass: 0, fire: 1, water: 2}; const lab = {}; v = ss.sort((a, b) => (O[a] ?? 9) - (O[b] ?? 9)).map(s => { const T = mk(p => !p.st || p.st === s), S = (G.sb ? T.slice().reverse() : T).find(x => (G.varMon ? [G.varMon] : [...G.starters.lines, ...(G.varLine || [])]).some(l => l.includes(+x[0].split('-')[0]))); return [S ? 'with ' + S[1] : 'Normal', T, null]; }); }
      else v = [['Normal', mk(() => 1), null]];
      if (GIM.KIND[G.id] === 'dmax') { const d = GIM.DM[n + '|' + pl]; if (d) for (const x of v) x[1][x[1].length - 1][11] = d; }
      return [cl, n, post ? 'Post-game' : 'Pre-' + leaders[st], tag, post ? 'post' : 'pre', v, pl || '', 0];
    }
    /* wild Pokémon */
    const enc = {}, best = {}, stat = [], seenA = new Set(), noSt = {};
    const cat = (V.meth || G.meth || {}), caps = capsOf(bosses, leaders);
    const lvst = lv => { const i = caps.findIndex(c => lv <= c); return i < 0 ? POST : i; };
    const agg = new Map(), FIXL = [...(V.fix || []), ...(G.fix || [])];
    for (const e of ENCV.get(String(V.papi)) || []) {
      const ar = locA[e.location_area_id], s = SLOT[e.encounter_slot_id], me = MID[s.encounter_method_id], loc = nm(locN[ar.location_id] || '');
      if (!loc || /^\d+$/.test(loc) || (EVENT.test(loc) && !(G.keep && G.keep.test(loc)))) continue;
      if (G.skyPost && /^overworld-flying/.test(MID[SLOT[e.encounter_slot_id].encounter_method_id]) && +e.max_level > 50) continue;
      const cs = (COND.get(e.id) || []).map(r => CID[r.encounter_condition_value_id]); if (cs.some(c => BADC.test(c))) continue;
      const pr = PNAME[e.pokemon_id], k = pidKey[e.pokemon_id] || defKey[+pr.species_id]; if (!k) continue;
      const tm = cs.filter(c => /^time-(morning|day|night)$/.test(c)).map(c => c.slice(5)), post = cs.some(c => POSTC.test(c)) ? 1 : 0, sw = cs.includes('swarm-yes') ? 1 : cs.includes('radar-on') ? 2 : 0, oth = cs.filter(c => !/^(time|swarm|radar|slot2|season)/.test(c)).join();
      const sub = areaP[ar.id] || '', m2 = /\(([^)]+)\)$/.exec(sub); let place = loc; const sp = partOf(m2 ? m2[1] : sub && sub !== loc && sub.startsWith(loc + ' ') ? sub.slice(loc.length + 1)  .replace(/^[-–,]\s*/, '') : ''); if (sp && !/unknown|^\(?(main|whole)|^Road \d/i.test(sp) && sp !== loc) place += ': ' + sp;
      const id = [KEY[k], place, METHOD[me] || me, post, sw].join('|'); let a = agg.get(id); if (!a) agg.set(id, a = {k, loc, place, me, post, sw, lo: 999, hi: 0, r: {}, t: new Set()});
      a.lo = Math.min(a.lo, +e.min_level); a.hi = Math.max(a.hi, +e.max_level); const ck = cs.filter(c => /^(time|season|swarm|radar)/.test(c)).join() + '|' + oth; a.r[ck] = G.noRate ? -1 : (a.r[ck] || 0) + (+s.rarity || 0); for (const t of tm.length ? tm : ['morning', 'day', 'night']) a.t.add(t);
    }
    /* the newest games: PKHeX's lists instead of PokéAPI (no rates there) */
    if (G.pk) { const PK = require('./pk.js'), byF = {}; for (const k of own) (byF[dexNow[k].num] = byF[dexNow[k].num] || []).push(k);
      const kOf = (sp, form) => { const L = byF[sp]; if (!L) return null; const b = dexNow[L[0]], fo = (dexNow[norm(b.baseSpecies || b.name)] || b).formeOrder; if (form && fo && fo[form]) { const q = norm(fo[form]); if (inG.has(q)) return q; } return L.find(k => !dexNow[k].forme) || L[0]; };
      const ex = G.exclusive ? G.exclusive(V) : null;
      for (const e of [...PK.slots(G.pk, V.pk), ...PK.fixed(G.pk, V.pk).map(f => Object.assign(f, {fix: 1}))]) { const k = kOf(e.sp, e.form); if (!k || (ex && ex.has(e.sp + '-' + e.form))) continue; const pl = nm(e.place || (e.me === 'In-game trade' ? (G.trades || {})[e.sp + '-' + e.form] || '' : '')); if (!pl || e.me === 'Honey tree' && G.noHoney || EVENT.test(pl)) continue; if (e.lo > 100) continue; const loc = pl.replace(/ \((?!Area ).*$/, '') in stageOf && !(pl in stageOf) ? pl.replace(/ \((?!Area ).*$/, '') : pl;
        const id = [KEY[k], pl, e.me, 0, 0].join('|'); let a = agg.get(id); if (!a) agg.set(id, a = {k, loc, place: pl, me: e.me, post: 0, sw: 0, lo: 999, hi: 0, r: {x: -1}, t: new Set()}); a.lo = Math.min(a.lo, e.lo); a.hi = Math.max(a.hi, e.hi); if (e.t) a.t.add(e.t); else for (const t of ['morning', 'day', 'night']) a.t.add(t); } }
    /* the Legends games: Serebii's place pages */
    if (G.sb) { const add = (k, place, me, lo, hi, r, t) => { if (!inG.has(k)) { const q = nameKey(k); if (!q) { warn.push(V.id + ' wild ' + k); return; } k = q; } const loc = place.split(': ')[0], id = [KEY[k], place, me, 0, 0].join('|'); let a = agg.get(id); if (!a) agg.set(id, a = {k, loc, place, me, post: 0, sw: 0, lo: 999, hi: 0, r: {x: -1}, t: new Set()}); a.lo = Math.min(a.lo, lo); a.hi = Math.max(a.hi, hi); a.r.x = Math.max(a.r.x, r < 0 ? -1 : Math.max(1, Math.round(r))); for (const z of t.length ? t : ['morning', 'day', 'evening', 'night']) a.t.add(z); };
      for (const e of LE.wild(G.id)) add(e.k, e.place, e.me, e.lo, e.hi, e.r, e.t); for (const [pl, me, k, lv, s] of LE.GIFTS[G.id]) { add(k, pl, me, lv, lv, -1, []); FIXL.push([pl.replace(/[()]/g, '\\$&') + '$', me + '$', '^' + rows[k][1].replace(/[()]/g, '\\$&') + '$', s]); } }
    for (const a of agg.values()) {
      const key = KEY[a.k]; let s = stageOf[a.loc]; if (s == null && G.dlc && G.dlc.test(a.loc)) s = POST; if (s == null) { noSt[a.loc] = (noSt[a.loc] || 0) + 1; continue; }
      const fx1 = FIXL.find(x => new RegExp('^(' + x[0] + ')').test(a.place) && (!x[1] || new RegExp('^(' + x[1] + ')').test(METHOD[a.me] || a.me)) && (!x[2] || new RegExp(x[2]).test(rows[a.k][1]))); if (fx1) { if (fx1[3] > 90) continue; s = Math.max(s, fx1[3]); }
      let m = METHOD[a.me] || a.me; if (cat[m] != null) s = Math.max(s, cat[m]); if (a.post) s = POST;
      const gift = /^(Gift|Egg gift|In-game trade|Side mission|Fossil)$/.test(m); if (!gift) s = Math.max(s, a.lo ? Math.min(lvst(/^(Fixed|Roaming)/.test(m) ? Math.max(1, a.lo - 8) : a.lo), POST) : 0); if (/^SOS/.test(m)) s = Math.max(s, 1);
      { const w = [...(a.t.size && a.t.size < (G.sb ? 4 : 3) && g !== 3 ? a.t : []), ...(a.sw ? [a.sw === 1 ? 'swarm' : 'Poké Radar'] : [])]; if (w.length) m += ' (' + w.join('/') + ')'; }
      const rate = Math.min(100, Math.max(...Object.values(a.r))), RT = rate < 0 ? '' : null; seenA.add(a.loc);
      (enc[key] = enc[key] || []).push([a.place, m, RT ?? (/^(Grass|Surf|Old|Good|Super|Rock|Head|Dark|Rust|Dust|Rippl|Fish|Shad|Flow|Rough|Horde|Hidden|Honey|Over|Div|Alpha|Space|Mass|Shaking)/.test(m) ? rate : 100) + '%', ...(m === 'In-game trade' && !G.sb || G.sb && !a.lo ? [0, 0] : [a.lo || 1, a.hi || a.lo || 1]), 0, s]);
      const q = [s, a.place, m, a.lo || 1, rate]; const o = best[key]; if (!o || q[0] < o[0] || (q[0] === o[0] && (q[4] > o[4]))) best[key] = q;
      if (/^Fixed|^Roaming/.test(m) && rows[a.k][12]) stat.push([key, a.place, s, a.lo, '']);
    }
    for (const l of Object.values(enc)) l.sort((a, b) => a[6] - b[6] || parseInt(b[2]) - parseInt(a[2]));
    /* availability: wild, gift, starter, then evolutions and eggs */
    const av = {};
    for (const [k, q] of Object.entries(best)) av[k] = [q[0], [q[1], q[2], q[3], /^(Gift|Egg|In-game|Fixed|Side|Fossil)/.test(q[2]) || q[4] < 0 ? 0 : q[4] + '%']];
    const stl = V.starters || G.starters.lines; for (const l of stl) { const k = V.starterForm ? KEY[norm(V.starterForm)] : l[0] + '-0'; av[k] = [0, [G.starters.where[0], 'Starter choice', G.starters.where[2]]]; }
    for (const [n, w] of Object.entries(Object.assign({}, G.extra, V.extra))) { const k = KEY[norm(n)]; if (k && (!av[k] || av[k][0] > w[0])) av[k] = [w[0], w.slice(1)]; }
    if (G.sb) for (const k of own) for (const [re, pl, s] of LE.FORMS[G.id]) { const b = av[KEY[norm(dexNow[k].baseSpecies || '')]]; if (b && !av[KEY[k]] && re.test(dexNow[k].name)) av[KEY[k]] = pl ? [Math.max(b[0], s), [pl, 'Form change', 0]] : b; }
    /* TMs and items: where and from when (finds.js) */
    const FI = finder(G, V, stageOf, POST), vtm = FI.tms(tms), vit = FI.items(Object.fromEntries(Object.entries(stones).map(([k, s]) => [rows[own.find(x => KEY[x] === k)][1], s])));
    GIM.crystals(G, vit, leaders, POST);
    for (const n of Object.keys(vit)) if (!ITALL.has(norm(n)) && n !== 'Key Stone') delete vit[n];
    if (FI.miss.size && !G.sb) warn.push(V.id + ' finds without a place: ' + [...FI.miss.keys()].join(', ').slice(0, 300));
    const itSt = n => { const x = (vit[n] || [])[1] ?? (G.itemStage || {})[n]; if (x != null) return x; const it = itG[norm(n)]; if (!it || it.gen > g || /Future/.test(it.isNonstandard || '')) return 99; noItem.add(n); return POST; };
    for (let pass = 0, ch = 1; ch && pass < 6; pass++) { ch = 0; for (const [a, b, how] of edges) { if (/^(Holding|Knowing D)/.test(how) || !av[a]) continue; let s = av[a][0], m;
      if ((m = /^Lv (\d+)/.exec(how))) s = Math.max(s, lvst(+m[1])); else if ((m = /^Level up: (.+)$/.exec(how))) s = Math.max(s, stageOf[m[1]] ?? POST); else { const it = (/holding (.+?)(,|$)/.exec(how) || [])[1] || (/^(Trade|High|Level|Rage|\d|Lose|Walk|Psy|Barb|Defeat)/.test(how) ? null : how.split(',')[0]); if (it) { const x = itSt(it); if (x === 99) { noItem.add(it + ' (never)'); continue; } s = Math.max(s, x); } else if (/^High friendship/.test(how)) s = Math.max(s, Math.min(POST, av[a][0] + 1)); else if (/^High Beauty/.test(how)) s = Math.max(s, G.beauty ?? POST); }
      /* an evolution by a move: not before the level that teaches it */
      if ((m = /knowing (?!a Fairy)(.+)$|^(Rage Fist|Psyshield Bash|Barb Barrage) /.exec(how))) { const w = norm(m[1] || m[2]); let lv = 101; for (let q = a; q; q = (edges.find(e => e[1] === q) || [])[0]) { const R = rows[own.find(x => KEY[x] === q)]; if (R) for (let i = 0; i < R[8].length; i += 2) if (norm((mvOut[R[8][i]] || [''])[0]) === w && R[8][i + 1] <= 100) lv = Math.min(lv, R[8][i + 1]); } s = lv > 100 ? POST : Math.max(s, lvst(lv)); }
      if (G.evoStage) { const x = G.evoStage(rowName(b), how); if (x != null) s = Math.max(s, x); }
      if (s > POST) continue; if (!av[b] || av[b][0] > s) { av[b] = [s, ['Evolve ' + rowName(a), how, 0]]; ch = 1; } }
      /* babies: breed the parent once the Day Care is open */
      if (G.dayCare != null) for (const [a, b, how] of edges) if (av[b] && !av[a] && !/^(Holding|Knowing D)/.test(how) && !legK(b)) { const s = Math.max(av[b][0], G.dayCare); av[a] = [Math.min(s, POST), ['Breed ' + rowName(b), 'Egg gift', 0]]; ch = 1; } }
    function rowName(key) { const k = own.find(x => KEY[x] === key); return rows[k][1]; }
    function legK(key) { const k = own.find(x => KEY[x] === key); return rows[k][12]; }
    /* other forms: from the place where the Pokémon changes or the item for it lies; the two dragons that fuse are both needed */
    if (!G.sb) for (const k of own) { const F = FORMAT.find(f => f[0].test(dexNow[k].name)), pl = F && F[1][G.id], b = pl && av[KEY[norm(dexNow[k].baseSpecies)]], w = F && F[2] && F[2](dexNow[k].name); if (!b || av[KEY[k]] || w && !av[KEY[norm(w)]]) continue; av[KEY[k]] = [Math.max(b[0], w ? av[KEY[norm(w)]][0] : 0, stageOf[pl] ?? POST), [pl, 'Form change', 0]]; }
    for (const m of own) if (rows[m][7]) { const b = av[(edges.find(e => e[1] === KEY[m]) || [])[0]]; if (b) av[KEY[m]] = [Math.max(b[0], G.mega ?? POST), ['Mega Evolve ' + rowName(edges.find(e => e[1] === KEY[m])[0]), rows[m][7], 0]]; }
    if (Object.keys(noSt).length) warn.push(V.id + ' places without a stage: ' + Object.keys(noSt).join(', '));
    /* ordinary trainers (route.js) */
    const FORMS2 = {a: 'alola', g: 'galar', h: 'hisui', p: 'paldea'}, RT = require('./route.js')({G, V, g, POST, caps, leaders, bosses, stageOf, order, rows, KEY, itemName: iName, keyOf: (d, form, nm) => { const b = defKey[d] || own.find(k => dexNow[k].num === d); if (!b) return null; const q = form && b + (FORMS2[form.slice(1)] || '?'); return q && inG.has(q) ? q : b; },
      moveId: n => { const v = moves[MFIX[norm(n)] || norm(n)]; return v && mvOut[v.num] ? v.num : null; }, abName: (a, m) => g < 3 || (G.no || {}).ab ? '' : a && abils[norm(a)] ? abils[norm(a)].name : (abOut[m[5][0]] || [''])[0] || '',
      lastMoves: (k, lv) => { const L = rows[k][8], o = []; for (let i = 0; i < L.length; i += 2) if (L[i + 1] <= lv) o.push([L[i + 1], i, L[i]]); return [...new Set(o.sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => x[2]))].slice(0, 4).reverse(); }});
    for (const a of Object.keys(RT.out)) seenA.add(a); if (RT.n || Object.keys(RT.miss).length) console.log(`  ${V.id}: ${RT.n} ordinary trainers in ${Object.keys(RT.out).length} places; places not found: ${Object.entries(RT.miss).map(x => x.join(' ')).join(', ') || 'none'}; ${Object.keys(RT.bad).join(', ')}`);
    vout[V.id] = {route: RT.out, caps, bosses, av, enc, stat, tms: vtm, items: vit, itl: Object.entries(vit).map(([n, w]) => [n, w[0], w[1], itCat(n)]), order: order.filter(a => seenA.has(a) || bosses.some(b => b[6] === a)).map(a => [a, (stageOf[a] ?? 0) >= POST ? 'post' : 'pre', stageOf[a] ?? 0])};
  }
  function capsOf(bosses, leaders) { const c = leaders.map(l => { const L2 = bosses.filter(x => x[1] === l && x[2] === 'Pre-' + l); return L2.length ? Math.max(...L2.flatMap(b => b[5].flatMap(v => v[1].map(p => p[2])))) : 0; }); for (let i = 0; i < c.length; i++) c[i] = Math.max(c[i], c[i - 1] || 0); c.push(100); return G.caps || c; }
  /* ---------- write ---------- */
  /* type chart: only what differs from today's (which the engine knows) */
  const CH = {}; if (g < 6) { CH['Ghost>Steel'] = CH['Dark>Steel'] = .5; } if (g === 1) Object.assign(CH, {'Ghost>Psychic': 0, 'Bug>Poison': 2, 'Poison>Bug': 2, 'Ice>Fire': 1});
  const data = {g: G.id, gen: g, types: TYPES, colours: old.colours, chart: CH, moves: mvOut, abilities: abOut, megastones: stones, places: TUT, items: {}, tms: {}, tmMoves: tms, mons: own.map(k => rows[k]), edges, same: []}; if (fx._g && fx._g.i) data.gim = {i: fx._g.i};
  fs.writeFileSync(out + 'data.json', JSON.stringify(data)); fs.writeFileSync(out + 'fx.json', JSON.stringify(fx));
  for (const [v, d] of Object.entries(vout)) { const w = worldOf(d), LV = vers.find(x => x.V.id === v).V.leaders || G.leaders, mp = require('./prize.js').fill(G.id, w, LV); if (mp.length) console.log('  no prize money for:', mp.join(', ')); fs.writeFileSync(out + 'world-' + v + '.json', JSON.stringify(w)); const e = Object.assign({}, d); delete e.stat; delete e.order; delete e.itl; delete e.route; fs.writeFileSync(out + v + '.json', JSON.stringify(e)); }
  for (const {V} of vers) PACKS[V.id] = pack(G, V, vout[V.id]);
  console.log(`${G.id}: ${own.length} Pokémon (${usedVG} with moves), ${usedMv.size} moves, ${abUse.size} abilities, ${Object.keys(tms).length} TMs/HMs`);
  for (const [v, d] of Object.entries(vout)) console.log(`  ${v}: caps ${d.caps.join(' ')}; ${d.bosses.length} bosses, ${Object.keys(d.enc).length} wild, obtainable ${Object.keys(d.av).length}, not: ${own.filter(k => !d.av[KEY[k]]).map(k => rows[k][1]).slice(0, 60).join(', ')}`);
  if (noItem.size) console.log('  evolution items without a place (after the story):', [...noItem].join(', '));
  for (const w of new Set(warn)) console.log('  !', w);
}
const KCL = {noble: 'Noble Pokémon', promo: 'Promotion Match', rogue: 'Rogue Mega Evolution', legend: 'Legendary Pokémon'};
/* where the Move Reminder is and from which point (Serebii's place pages) */
const REMIND = {rs: ['Fallarbor Town', 3], emerald: ['Fallarbor Town', 3], oras: ['Fallarbor Town', 3], frlg: ['Two Island', 7], dp: ['Pastoria City', 3], platinum: ['Pastoria City', 4], bdsp: ['Pastoria City', 3], hgss: ['Blackthorn City', 7], bw: ['Mistralton City', 5], b2w2: ['Pokémon World Tournament', 5], xy: ['Dendemille Town', 6], sm: ['Mount Lanakila', 11], usum: ['Mount Lanakila', 11], lgpe: ['Indigo Plateau', 8]};
const KEYN = {'Pikachu-Starter': '25-1', 'Eevee-Starter': '133-1'}, noItem = new Set(), PACKS = {};
const EVOIT = new Set(Object.values(table('', 'pokedex')).map(v => v.evoItem).filter(Boolean).concat(['Thunderstone', 'DeepSeaTooth', 'DeepSeaScale', 'Razor Claw', 'Razor Fang', 'Oval Stone']));
const itCat = n => /(ite|ite [XY])$/.test(n) && !/^(Eviolite|Bright)/.test(n) || n === 'Key Stone' ? 'Mega Stones' : EVOIT.has(n) ? 'Evolution Items' : 'Battle Items';
/* the World tab: places in story order with their big battles, and the one-time Pokémon */
function worldOf(d) {
  const B = {}; for (const b of d.bosses) (B[b[6]] = B[b[6]] || []).push({c: b[0], n: b[1], cap: b[2], tag: b[3], ph: b[4], v: b[5], p: null});
  const S = {}; for (const [k, pl, st, lv, tg] of d.stat) { const id = k + '|' + pl; if (!S[id] || S[id].need > st) S[id] = {k, lv, need: st, where: pl, trigger: tg || undefined}; }
  return {order: d.order.map(o => [o[0], o[1]]), areas: d.order.map(o => ({n: o[0], ph: o[1], st: o[2], tr: (B[o[0]] || []).concat(d.route[o[0]] || [])})), legends: Object.values(S), lnote: '', snote: '', secrets: [], venues: [], warp: [], word: d.order.map(o => o[0]), items: d.itl || []};
}
/* mb: size of all still pictures of the game, for "use without internet" */
const mbOf = G => { try { return Math.round(Object.keys(JSON.parse(fs.readFileSync(ENV.out + G.id + '/pics.json')).p).length * .0192 * 10) / 10; } catch (e) { return undefined; } };
/* the game gives only one of these during the story: the two fossils of a cave, the two Pokémon of the Fighting Dojo, the Kanto starters of Kalos */
const ONE = {rb: [[138, 140], [106, 107]], za: [[1, 4, 7]], yellow: [[138, 140], [106, 107]], frlg: [[138, 140], [106, 107]], rs: [[345, 347]], emerald: [[345, 347]], oras: [[345, 347]], bw: [[564, 566]], b2w2: [[564, 566]], xy: [[696, 698], [1, 4, 7]]};
const pack = (G, V, d) => ({one: ONE[G.id], no: G.no, tutors: Object.assign({}, G.tutorSt, REMIND[G.id] ? {[REMIND[G.id][0] + ': Move Reminder']: REMIND[G.id][1]} : {}), sform: V.starterForm ? KEYN[V.starterForm] : undefined, mb: mbOf(G), id: V.id, grp: G.id, gen: G.gen, name: V.name, year: V.year || G.year, region: G.region, leaders: V.leaders || G.leaders, gyms: G.gyms, stages: V.stages || G.stages, starters: V.starters ? {lines: V.starters, where: G.starters.where} : G.starters, tutors: G.tutorStage, rules: G.rules});
const ITALL = new Map(Object.values(table('', 'items')).map(i => [norm(i.name), i.name]).concat([['linkingcord', 'Linking Cord']]));
/* the part of a place in a few fixed words ("towards Pewter City", "B1F", "outside"), so it can be translated */
const partOf = s => { if (!s) return ''; let m; if (/^(North|South|East|West)( East| West)? of |^Max Den|^Max Dens|^Wilds|^Entrance$|^Near |^Deep$|Lower Cave|Upper Cave|^outer$|^inner$|^forest|^Crater$|Heatran|^Cavern$|Zygarde|^Magnet/i.test(s)) return ''; if (/^Hidden Grotto/.test(s)) return 'Hidden Grotto'; if (s === 'towards PWT') return ''; s = s.replace(/’/g, "'"); if (/Unown caught|pillar|^interior|^E$|^[A-I]$|leftmost|rightmost|private|dining|exit$|^area$|intervention|^middle$|item rooms/i.test(s)) return ''; if ((m = /towards (.+)$/.exec(s))) return 'towards ' + m[1]; if ((m = /^(B?\d+)f?\b/i.exec(s)) && /^B?\d+F/i.test(s)) return m[1].toUpperCase() + 'F';
  if (/mach bike/i.test(s)) return 'Mach Bike area'; if (/acro bike/i.test(s)) return 'Acro Bike area'; if ((m = /^Area (\d)/.exec(s))) return 'Area ' + m[1]; if (/^(outside|exterior|mountainside)/i.test(s)) return 'outside'; if (/^(inside|interior|cave$|back$)/i.test(s)) return 'inside'; if (/summit|^top$|apex|^roof$/i.test(s)) return 'top'; if (/waterfall/i.test(s)) return 'at the waterfall'; if (/^(NW|NE|SW|SE)$/.test(s)) return s; if (/small room/i.test(s)) return 'small room'; if (/^inside /.test(s)) return 'inside'; if (/poke mart/i.test(s)) return 'Poké Mart'; if (/pokemon center|pokémon center/i.test(s)) return 'Pokémon Center'; if ((m = /^expansion/.exec(s))) return 'new area'; if (/^Department Store/.test(s)) return 'Department Store'; if (/(house|condominiums)$/i.test(s) && !/'s house$/i.test(s)) return 'house'; if (/'s house$/i.test(s)) return s.replace(/House$/, 'house'); if (/ entrance$/.test(s)) return 'towards ' + s.replace(/ entrance$/, ''); if (/gate$/.test(s)) return 'gate'; if (/^room \d/.test(s)) return s; return s; };
const itemName = s0 => { const s = s0.replace(/-+held$/, ''); return iName(s); };
const iName = s => inm(ITALL.get(norm(s)) || s.split('-').filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join(' '));
const MITEM = Object.fromEntries(csv('items').map(r => [r.id, r.identifier]));
const ENCV = by(csv('encounters'), 'version_id');
const CLS = (r, b, G) => { const k = r.kind, n = b.name || r.name; if (KCL[k]) return KCL[k]; if (k === 'gym-leader') return 'Leader'; if (k === 'elite-four') return 'Elite Four'; if (k === 'champion') return 'Champion'; if (k === 'evil-team') return (G.team && (G.team[n] || G.team._)) || 'Pokémon Trainer'; return 'Pokémon Trainer'; };
module.exports = {build};
if (require.main === module) { const a = process.argv.slice(2); for (const G of GAMES) if (a[0] === 'all' || a.includes(G.id)) build(G);
  /* packs.js: the list of all games for the page and the home menu; games not converted this time keep their entry */
  const f = path.join(ENV.out, 'packs.js'), old = {}; try { const w = {}; new Function('window', fs.readFileSync(f, 'utf8'))(w); for (const p of w.PACKS) old[p.id] = p; } catch (e) {}
  const L = GAMES.flatMap(G => G.versions.map(V => PACKS[V.id] || old[V.id])).filter(Boolean);
  fs.writeFileSync(f, '/* All main games of the guide, written by tools/main/convert.js */\nwindow.PACKS = [\n' + L.map(p => JSON.stringify(p)).join(',\n') + '\n];\n'); }
