/* Legends: Arceus and Legends: Z-A. PokéAPI has their moves, but no places: those come from Serebii's pages, read with wild_sb.py, moves_sb.py and teams_sb.py
   (story/<id>-wild.json, -moves.json, <id>.json, za-tms.json, za-stones.json). Points in the story rather late than early. */
const fs = require('fs'), path = require('path'), {norm} = require('./lib.js');
const J = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'story', f + '.json'), 'utf8'));
/* the picture code behind the number says which form it is */
const SUF = {h: 'hisui', a: 'alola', g: 'galar'}, CODE = {'550-w': 'basculinwhitestriped', '487-o': 'giratinaorigin', '413-c': 'wormadamsandy', '413-t': 'wormadamtrash', '678-f': 'meowsticf', '876-f': 'indeedeef', '479-h': 'rotomheat', '479-w': 'rotomwash', '479-f': 'rotomfrost', '479-s': 'rotomfan', '479-m': 'rotommow', '849-l': 'toxtricitylowkey', '931-b': 'squawkabillyblue', '931-y': 'squawkabillyyellow', '931-w': 'squawkabillywhite', '978-d': 'tatsugiridroopy', '978-s': 'tatsugiristretchy', '666-g': 'vivillon'};
const key = (n, c) => { n = norm(String(n).replace(/[♀♂]/g, '').trim()); if (CODE[c]) return CODE[c]; const s = /-(\w)$/.exec(c); return s && SUF[s[1]] && !/^(201|412|422|423|669|670|671)/.test(c) ? n + SUF[s[1]] : n; };
const ME = {'Standard Spawn': 'Overworld', 'Standard Spawn - In Air': 'Overworld', Swimming: 'Overworld', Flying: 'Overworld', 'Wild Pokémon': 'Overworld', 'Alpha Spawn': 'Alpha', 'Space-time Distortion': 'Space-time distortion', 'Mass Outbreak': 'Mass outbreak', 'Shaking Ore Deposits': 'Shaking ore deposit', 'Shaking Tree': 'Shaking tree', 'Unown Spawn': 'Fixed encounter', 'Event Spawn': 'Fixed encounter', 'Interactable Pokémon': 'Fixed encounter'};
/* {k, place, me, lo, hi, r, t} of every line; the rare big (Alpha) one of a normal spawn is left out, the fixed ones stay */
function wild(id) {
  const out = [];
  for (const [place, L] of J(id + '-wild')) for (const [sec, n, code, alpha, lo, hi, rate, times] of L) {
    if (/shiny/.test(code) || (alpha && sec !== 'Alpha Spawn' && sec !== 'Wild Pokémon') || (id === 'pla' && sec === 'Event Spawn' && rate < 0 && !lo)) continue;
    const t = times.includes('All Day') || !times.length ? [] : times.map(x => x.toLowerCase());
    out.push({k: key(n, code), place, me: alpha && sec === 'Wild Pokémon' ? 'Alpha' : ME[sec] || 'Overworld', lo, hi, r: rate, t});
  }
  return out;
}
/* side missions of Lumiose City: they appear a few at a time; from 120 on they belong to the DLC */
const SM = n => n > 119 ? 99 : n <= 3 ? 1 : n <= 10 ? 2 : n <= 28 ? 4 : n <= 45 ? 5 : n <= 60 ? 6 : n <= 80 ? 7 : n <= 100 ? 8 : 9;
/* a reward of a side mission: [its number as the place, stage] by the name of the mission */
const SIDES = Object.fromEntries(Object.entries(J('za-sides')).map(([n, i]) => [norm(n), i])), side = n => { const i = SIDES[norm(n)]; return i ? ['Side Mission ' + i, SM(i)] : null; };
const sector = p => { p = p.replace(/ - /, ': '); const m = /^(.+?) \((.+?)\)/.exec(p); return m && !/Shop/.test(m[2]) ? m[1] + ': ' + m[2] : p.replace(/ \(.*$/, ''); };
/* gifts, trades and one-time Pokémon that are not on the place pages: [place, method, Pokémon, level, stage] */
const LAB = 'Pokémon Research Lab', RO = 'Rouge District', GIFTS = {
  pla: [...['turtwig', 'grotle'].map(k => ['Crimson Mirelands: Droning Meadow', 'Overworld', k, 0, 1]), ...['piplup', 'prinplup'].map(k => ['Cobalt Coastlands: Spring Path', 'Overworld', k, 0, 2]), ['Alabaster Icelands: Snowfields Camp', 'Gift', 'vulpixalola', 40, 4], ['Coronet Highlands: Temple of Sinnoh', 'Fixed encounter', 'palkia', 65, 6], ['Cobalt Coastlands', 'Fixed encounter', 'thundurus', 70, 6], ['Cobalt Coastlands: Turnback Cave', 'Fixed encounter', 'giratina', 70, 6]],
  za: [[RO + ': Académie Étoile', 'Side mission', 'chespin', 14, SM(7)], ['Magenta District: Magenta Sector 2', 'Side mission', 'fennekin', 14, SM(8)], ['Jaune District: Jaune Sector 8', 'Side mission', 'froakie', 14, SM(9)], ['Lumiose Museum', 'Side mission', 'spewpa', 9, SM(21)], ...['bulbasaur', 'charmander', 'squirtle'].map(k => [LAB, 'Side mission', k, 0, SM(22)]), ...['aerodactyl', 'tyrunt', 'amaura'].map(k => [LAB, 'Fossil', k, 0, SM(27)]), ['Vert District', 'Gift', 'absol', 0, 4], ['Hotel Z', 'Gift', 'lucario', 50, 10], ['Quasartico Inc.', 'Gift', 'floetteeternal', 72, 10],
    [RO, 'In-game trade', 'heracross', 12, SM(3)], [RO + ': Académie Étoile', 'In-game trade', 'riolu', 25, SM(24)], ['South Boulevard', 'In-game trade', 'slowpokegalar', 30, SM(39)], ['Wild Zone 11', 'Side mission', 'stunfiskgalar', 38, SM(72)], ['Quasartico Inc.', 'In-game trade', 'raichualola', 64, SM(108)],
    ['Wild Zone 11', 'Fixed encounter', 'xerneas', 75, 10], [RO + ': Rouge Sector 2', 'Fixed encounter', 'yveltal', 75, 10], ['Wild Zone 20', 'Fixed encounter', 'zygarde', 84, 10], ...['genesect', 'hoopa', 'magearna'].map(k => ['Hyperspace Lumiose', 'Fixed encounter', k, 0, 10]), ['Hyperspace Lumiose', 'Gift', 'melmetal', 80, 10], [RO + ': Rouge Sector 1', 'Fixed encounter', 'meltan', 0, 10], [LAB, 'Fixed encounter', 'volcanion', 0, 10], ['North Boulevard', 'Fixed encounter', 'marshadow', 0, 10]]};
/* evolutions that work differently in these games */
function evo(id, v) {
  const n = v.name, c = v.evoCondition || '', t = v.evoType, day = /day/.test(c) ? ', day' : /night/.test(c) ? ', night' : '';
  if (n === 'Ursaluna') return 'Peat Block, full moon';
  if (id !== 'pla') return undefined;
  if (n === 'Magnezone' || n === 'Probopass') return 'Thunderstone';
  if (t === 'trade') return v.evoItem || 'Linking Cord';
  if (t === 'levelHold') return v.evoItem + day;
}
/* Mega Stones of Legends: Z-A: a stone of a Rogue Mega Evolution after that battle, the shops by their price (Mega Shards or money) */
const ROGUE = {Absolite: 4, Slowbronite: 5, Cameruptite: 5, Victreebelite: 5, Beedrillite: 6, Hawluchanite: 6, Banettite: 6, Mawilite: 7, Barbaracite: 7, Ampharosite: 7, Froslassite: 8, Altarianite: 8, Venusaurite: 8, Dragoninite: 9, Tyranitarite: 9, Starminite: 9};
const DEAR = /^(Charizardite|Blastoisinite|Meganiumite|Emboarite|Feraligite|Garchompite|Steelixite|Kangaskhanite)/;
function stones(o, all) {
  const T = J('za-stones');
  for (const st of all) { const w = T[st]; delete o[st]; if (!w || /Ranked|Mystery Gift/.test(w.join())) continue; const at = w.find(x => x !== 'Shop' && !/^Side/.test(x)) || '';
    if (ROGUE[st]) o[st] = [sector(w[0]), ROGUE[st], 1]; else if (/Vernal/.test(w.join())) o[st] = ['Vernal Avenue: Stone Emporium', DEAR.test(st) ? 7 : 5, 1]; else if (w[0] === 'Shop') o[st] = ['Quasartico Inc.', 6, 1]; else if (/^(Hyperspace|Side|Quasartico|Centrico)/.test(w[0])) o[st] = [/^Side/.test(w[0]) ? w[0].replace(/:.*/, '') : at, 10, 1]; }
  o['Key Stone'] = ['Quasartico Inc.', 4];
}
/* TMs of Legends: Z-A; the research rewards by level (Mable's list), the levels as an estimate */
function tms(names, stageAt) {
  const T = J('za-tms'), F = JSON.parse(fs.readFileSync(path.join(__dirname, 'finds-tm.json'), 'utf8')).za, o = {};
  for (const [k0, [mv, p]] of Object.entries(T)) { const k = Object.keys(names).find(x => +x.slice(2) === +k0.slice(2)); if (!k) continue; const n = +k0.slice(2); let m, pl, s;
    if (/^Lumiose/.test(p)) { const l = +((/Level (\d+)/.exec(((F[k0] || [])[1] || []).join()) || [])[1] || 50); pl = LAB; s = Math.min(9, 1 + Math.floor(l / 5)); }
    else if ((m = /^Side Mission (\d+)/.exec(p))) { pl = p; s = SM(+m[1]); }
    else { pl = sector(p); s = Math.max(1, stageAt(pl.split(':')[0]) ?? 10); if (/Shard/.test(p)) { pl = 'Vert District: Vert Sector 7'; s = 6; } }
    if (n > 107) s = 99; o[k] = [names[k], pl, Math.min(10, s ?? 10)]; }
  return o;
}
/* other forms of a Pokémon one already has: [Pokémon, place, stage] */
const FORMS = {pla: [[/^Rotom-/, 'Jubilife Village', 4], [/-Therian$/, 'Jubilife Village', 6]], za: [[/^Rotom-/, 'Hyperspace Lumiose', 10], [/^(Hoopa-Unbound|Zygarde-10%)$/, 'Hyperspace Lumiose', 10], [/^(Pumpkaboo|Gourgeist)-/, '', 0]]};
module.exports = {FORMS, side, SM, wild, GIFTS, evo, stones, tms, moves: id => J(id + '-moves')};
