/* From which point in the story a found thing (TM, item) can be had: the stage of its place, moved back by what its note asks for. Rather late than early. */
const fs = require('fs'), path = require('path');
const load = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')); } catch (e) { return {}; } };
const TM = load('finds-tm.json'), IT = load('finds-it.json');
const LE = require('./legends.js');
const nz = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\bs\.?s\.? /, 'ss ').replace(/^mount /, 'mt ').replace(/[^a-z0-9]/g, '');
/* which leader's badge lets a move be used outside of battle */
const K = {Flash: 'Brock', Cut: 'Misty', Fly: 'Lt. Surge', Strength: 'Erika', Surf: 'Koga', 'Rock Smash': 'Sabrina', Waterfall: 'Blaine'};
const J = {Flash: 'Falkner', Cut: 'Bugsy', Strength: 'Whitney', Surf: 'Morty', Fly: 'Chuck', Whirlpool: 'Pryce', Waterfall: 'Clair', 'Rock Climb': 'Blue', 'Rock Smash': 'Falkner', Headbutt: 'Falkner'};
const H = {Cut: 'Roxanne', Flash: 'Brawly', 'Rock Smash': 'Wattson', Strength: 'Flannery', Surf: 'Norman', Fly: 'Winona', Dive: 'Tate & Liza', Waterfall: 'Wallace', Bicycle: 'Brawly'};
const S = {'Rock Smash': 'Roark', Cut: 'Gardenia', Bicycle: 'Gardenia', Fly: 'Maylene', Defog: 'Crasher Wake', Surf: 'Fantina', Strength: 'Byron', 'Rock Climb': 'Candice', Waterfall: 'Volkner'};
const FIELD = {rb: K, yellow: K, frlg: K, gs: J, crystal: J, hgss: J, rs: H, emerald: Object.assign({}, H, {Waterfall: 'Juan'}), oras: H, dp: S, platinum: Object.assign({}, S, {Surf: 'Crasher Wake'}), bdsp: S,
  bw: {Cut: 'Cilan / Chili / Cress', Strength: 'Elesa', Surf: 'Skyla', Fly: 'Clay', Waterfall: 'Drayden', Dive: 'Ghetsis'}, b2w2: {Cut: 'Roxie', Strength: 'Clay', Fly: 'Clay', Surf: 'Skyla', Waterfall: 'Marlon', Dive: 'Iris'},
  xy: {Cut: 'Viola', Strength: 'Grant', 'Rock Smash': 'Viola', Surf: 'Korrina', Fly: 'Ramos', Waterfall: 'Wulfric'}};
/* Poké Ride: where each Pokémon is handed out (Sun/Moon, Ultra Sun/Ultra Moon) */
const RIDE = {'Tauros Charge': 'Iki Town', 'Stoutland Search': 'Paniola Ranch', 'Lapras Paddle': 'Brooklet Hill', 'Mudsdale Gallop': 'Route 12', 'Sharpedo Jet': 'Route 15', 'Machamp Shove': 'Ancient Poni Path'};
/* only with points or coins from battle places, by luck or with other players: not before the end of the story */
const LATE = /^(Battle (Frontier|Park|Subway|Maison|Tree|Tower|Resort|Factory|Institute|Revolution)|Gear Station|PWT|Pokemon World Tournament|Trainer (Hill|Tower)|Black City|White Forest|Join Avenue|Pokeathlon Dome|Entree Forest|Cram-o-Matic|Item Printer|Max Raid.*|Grand Underground Vendor|Poké Pelago|Festival Plaza|Super Training.*|Pal Park|Ramanas Park)$/;

function finder(G, V, stageOf, POST) {
  const id = V.finds || V.id, F = FIELD[G.id] || {}, L = (V.leaders || G.leaders).map(nz), lead = n => { const a = nz(n); if (!a) return -1; const i = L.findIndex(x => x === a || x.includes(a) || a.includes(x)); return i >= 0 ? i : a.split(/(?:lizatate|tateliza)/).length > 1 ? L.findIndex(x => /tate/.test(x)) : -1; };
  const P = {}; for (const [k, v] of Object.entries(stageOf)) if (P[nz(k)] == null) P[nz(k)] = [v, k];
  for (const [k, v] of Object.entries(EXTRA[G.id] || {})) if (P[nz(k)] == null) P[nz(k)] = typeof v === 'string' ? P[nz(v)] || [POST, v] : [v, k];
  const at = p => P[nz(p)] || P[nz(String(p).replace(/ \(.*\)$/, ''))] || P[nz(String(p).split(/[:,]/)[0])];
  const field = m => { if (/^(sm|usum)$/.test(G.id)) { const r = RIDE[m], q = r && at(r); return q ? q[0] + (m === 'Tauros Charge' ? 1 : 0) : r ? POST : null; } const l = F[m]; if (!l) return null; const i = lead(l); return i < 0 ? POST : i + 1; };
  const miss = new Map();
  /* [stage, place as in the guide] or null = not in this version */
  const stage = (p, n, shop) => {
    n = n || ''; if (/^(Pickup|PickUp)|Pickup (ability|item)|TM Machine|Dream World|PokéWalker|\+ Steps|Wi-?Fi|Mystery Gift|Generation 1/i.test(n) || (!p && !/Watt Trader/.test(n))) return null;
    if (/D\/P only/.test(n) && id === 'platinum') return null; if (/^From /.test(p) || LATE.test(String(p).normalize('NFD').replace(/[̀-ͯ]/g, '')) || LATE.test(p)) return [POST, p, 1]; if (/^DLC/.test(n)) return [POST, p, 1];
    if (/Watt Trader/.test(n)) return [+(/(\d+)W/.exec(n) || [])[1] >= 5000 ? 4 : 2, 'Wild Area'];
    if (G.id === 'za') { const x = LE.side(p); if (x) return [Math.min(POST, x[1]), x[0]]; if (/^floating/.test(p)) return [POST, 'Hyperspace Lumiose', 1]; }
    const q = at(p); let m, s = q ? q[0] : null, name = q ? q[1] : p;
    if ((m = /defeat(?:ing)? (?:gym leader )?([A-Z][\w.&\/' ]*?)(?:$|,| in | on | at )/i.exec(n)) && !/Kahuna|Totem|Team|Trainer|students|kids|Coach|Swimmer|Battle Girl|Collector/.test(m[1])) { let i = -1; for (const x of m[1].replace(/^gym leader /i, '').split('/')) if ((i = lead(x)) >= 0) break; if (i >= 0) return [i + 1, name, 0, 'Gym']; }
    if (s == null) { miss.set(p, (miss.get(p) || 0) + 1); return [POST, p, 1]; }
    if (/Elite Four|Champion|Hall of Fame|National|BP\b|post-?game|Lottery|after beating the game|Red Gyarados never/i.test(n)) s = Math.max(s, POST);
    if (/after defeating Team Rocket/.test(n) && /^(gs|crystal|hgss)$/.test(G.id)) s = Math.max(s, 7); if (/ Shard/.test(n) && G.gen === 3) s = Math.max(s, field('Dive')); if (/5th puzzle/.test(n)) s = Math.max(s, 5); if (/shutting down (the )?generator/i.test(n)) s = Math.max(s, field('Surf') || 5); if (/Kahuna Hala/.test(n)) s = Math.max(s, lead('Hala') + 1);
    if (/requires?|Surf to|top of waterfall|above waterfall|With Surf|Need/i.test(n)) { const t = Object.keys(/^(sm|usum)$/.test(G.id) ? RIDE : F).filter(x => new RegExp('\\b' + x + '\\b', 'i').test(n)).map(field).filter(x => x != null); if (t.length) s = Math.max(s, / or |\//.test(n) && t.length > 1 ? Math.min(...t) : Math.max(...t)); }
    if (/Game Corner/.test(n)) s += 2; if (G.id === 'swsh' && /^(Route 2|Slumbering Weald)$/.test(p)) s = Math.max(s, p === 'Route 2' ? 6 : 8); if (G.gen === 7 && /^Royal Avenue$/.test(p) && shop) s = Math.max(s, 5);
    if (p === 'Porto Marinada') s = Math.max(s, 6); /* auctions: by luck and dear */
    s = Math.max(s, (DEEP[G.id] || {})[String(name).split(/[:(]/)[0].trim()] || 0);
    return [Math.min(s, POST), name, 0, /Department Store/.test(n) ? 'Department Store' : /Game Corner/.test(n) ? 'Game Corner' : ''];
  };
  const best = L => { let b = null; for (const [p, n, shop] of L) { const s = stage(p, n, shop); if (s && (!b || s[0] < b[0])) b = s; } return b; };
  const show = b => b[1] + (b[3] ? ': ' + b[3] : '');
  return {
    tms(names) { if (G.id === 'za') return LE.tms(names, p => (at(p) || [])[0]); const o = {}, T = TM[G.id] || {}; for (const [k0, [, L]] of Object.entries(T)) { const k = names[k0] ? k0 : k0.replace(/^(TM|TR)0/, '$1'); if (!names[k]) continue; const b = best(L); if (b) o[k] = [names[k], show(b), b[0]]; }
      for (const [k, mv] of Object.entries(names)) { const h = /^HM/.test(k) && (HMS[G.id] || {})[mv]; if (h) { const q = at(h[0]); o[k] = [mv, h[0], Math.min(POST, Math.max(h[1] ?? 0, h[1] != null && !q ? 0 : q ? q[0] : POST))]; } } return o; },
    /* {name: [where, stage, 1 = only one of it at that point]}; stones: {Mega Pokémon: its stone} */
    items(stones) {
      const o = {}, MG = (IT._mega || {})[G.id], ring = MEGA[G.id];
      for (const [n0, by] of Object.entries(IT)) { if (n0[0] === '_') continue; const n = SPELL[n0] || n0, L = []; for (const [v, l] of Object.entries(by)) if (v.split(',').includes(id)) L.push(...l); const b = L.length && best(L); if (!b) continue; if (G.id === 'sv' && SVP[n0] && b[1] === 'Mesagoza') { const o = best(L.filter(x => x[0] !== 'Mesagoza')); if (o && o[0] <= SVP[n0]) b.splice(0, 4, ...o); else b[0] = Math.max(b[0], SVP[n0]); }
        const many = L.some(x => x[2]) || L.map(x => stage(...x)).filter(x => x && x[0] <= b[0]).length > 1; o[n] = many ? [show(b), b[0]] : [show(b), b[0], 1]; }
      for (const [m, st] of Object.entries(stones || {})) { if (!ring) { delete o[st]; continue; } const t = MG && MG[m.replace(/^Mega /, '')]; if (/^Primal/.test(m)) { o[st] = [(o[st] || ['Mt. Pyre'])[0], Math.min(POST, 7), 1]; continue; } let b = o[st] || [ring[0], ring[1]];
        let s = Math.max(b[1], ring[1]); if (t) { if (/Event/.test(t) || /\b([XY]) Only/.test(t) && RegExp.$1.toLowerCase() !== id) { delete o[st]; continue; } if (/Postgame|Delta Episode|Unknown Dungeon|rematch|traded Ralts|Master Rank|Platinum Rank/.test(t)) s = POST; else if (/After Primal/.test(t)) s = Math.max(s, 7); } else if (MG) { delete o[st]; continue; } o[st] = [b[0], Math.min(s, POST), 1]; }
      if (G.id === 'lgpe') for (const [n, w] of Object.entries(o)) { if (Object.values(stones).includes(n)) { const st = /^(Venusaur|Charizard|Blastois)/.test(n); o[n] = /^Mewtwo/.test(n) ? ['Cerulean Cave', POST, 1] : st ? ['Pallet Town', 7, 1] : ['Indigo Plateau', POST]; } }
      if (G.id === 'pla') { for (const n in o) if (/Berry$/.test(n)) delete o[n]; o['Black Augurite'] = ['Crimson Mirelands: Bolderoll Slope', 1]; }   // left behind by the Graveler that live there
      if (G.id === 'za') LE.stones(o, Object.values(stones));
      else if (ring) o['Key Stone'] = [ring[0], ring[1]]; return o; }, miss};
}
/* Scarlet/Violet: the shop Delibird Presents (Mesagoza) with its prices; the dear things count only once one can have earned that much */
const SVP = {}; for (const [p, l] of Object.entries({100: 'Pepper|Tomato', 110: 'Ketchup|Potato Salad', 120: 'Mayonnaise|Jam|Cheese|Red-Flag Pick|Blue-Flag Pick|Cherry Tomatoes', 130: 'Onion|Mustard|Cucumber|Apple', 140: 'Yogurt|Strawberry', 150: 'Chorizo|Bacon', 170: 'Ham', 180: 'Avocado|Kiwi', 200: 'Whipped Cream|Prosciutto', 220: 'Jalapeno', 230: 'Red Onion|Green Bell Pepper', 240: 'Red Bell Pepper|Yellow Bell Pepper', 250: 'Butter|Potato Tortilla|Pineapple', 260: 'Marmalade', 270: 'Watercress', 280: 'Cream Cheese|Basil|Noodles|Rice', 300: 'Red Nectar|Yellow Nectar|Pink Nectar|Purple Nectar|Heal Powder|Olive Oil|Peanut Butter|Vinegar', 320: 'Chili Sauce', 330: 'Smoked Fillet', 360: 'Fried Fillet', 380: 'Hamburger', 400: 'Gold Pick|Herbed Sausage', 480: 'Pika-Pika Pick|Vee-Vee Pick', 500: 'Energy Powder', 600: 'Magical Star Pick|Magical Heart Pick', 800: 'Parasol Pick|Barred Cup|Striped Cup|Flower Pattern Cup|Fire Pattern Cup', 1000: 'X Attack|X Sp. Atk|X Speed|X Accuracy|Dire Hit|Blue-Sky Flower Pick|Sunset Flower Pick|Sunrise Flower Pick|Lilac Tablecloth|Mint Tablecloth|Peach Tablecloth|Striped Bottle', 1200: 'Energy Root|Winking Pika Pick|Smiling Vee Pick', 1500: 'Guard Spec.|Striped Tablecloth|Steel Bottle (R)|Steel Bottle (Y)|Steel Bottle (B)', 1600: 'Party Sparkler Pick', 2000: 'X Defense|X Sp. Def|Heroic Sword Pick|Whimsical Tablecloth|Leafy Tablecloth|Monstrous Tablecloth', 2200: 'Sweet Apple|Tart Apple', 2800: 'Revival Herb', 3000: 'Miracle Seed|Charcoal|Mystic Water|Silk Scarf|Sharp Beak|Silver Powder|Fire Stone|Thunder Stone|Leaf Stone|Water Stone|Everstone', 5000: 'Soothe Bell', 8000: 'Muscle Band|Wise Glasses|Quick Claw', 10000: 'Focus Band|Grip Claw|King\'s Rock|Power Weight|Power Bracer|Power Belt|Power Lens|Power Band|Power Anklet|PP Up|HP Up|Protein|Iron|Calcium|Zinc|Carbos', 15000: 'Punching Glove|Razor Claw|Smoke Ball', 20000: 'Ability Shield|Throat Spray|Destiny Knot|Bottle Cap|Serious Mint|Lonely Mint|Adamant Mint|Naughty Mint|Brave Mint|Bold Mint|Impish Mint|Lax Mint|Relaxed Mint|Modest Mint|Mild Mint|Rash Mint|Quiet Mint|Calm Mint|Gentle Mint|Careful Mint|Sassy Mint|Timid Mint|Hasty Mint|Jolly Mint|Naive Mint', 30000: 'Expert Belt|Clear Amulet|Blunder Policy', 50000: 'Focus Sash|Life Orb|Rocky Helmet|Eviolite|Assault Vest|Weakness Policy', 100000: 'Choice Band|Choice Specs|Choice Scarf|Ability Capsule'})) for (const n of l.split('|')) SVP[n] = +p >= 100000 ? 6 : +p >= 30000 ? 4 : +p >= 15000 ? 3 : +p >= 8000 ? 2 : 1;
/* BB2's spellings; when Mega Evolution starts */
const SPELL = {'Thunder Stone': 'Thunderstone', 'Deep Sea Tooth': 'DeepSeaTooth', 'Deep Sea Scale': 'DeepSeaScale'}, MEGA = {lgpe: ['Pallet Town', 7], xy: ['Shalour City', 3], oras: ['Southern Island', 5], sm: ['Battle Tree', 12], usum: ['Battle Tree', 12], za: ['Quasartico Inc.', 4]};
/* places the route lists don't have: stage by hand, or the name of a place in the lists that counts for them */
const JO = {'Team Rocket HQ': 6, 'S.S. Aqua': 9, 'Saffron City': 9, 'Power Plant': 11, 'Underground Path 5-6': 10, 'Glitter Lighthouse': 4, 'Radio Tower': 'Goldenrod Radio Tower', 'Sinjoh Ruins': 18, 'Silph Co': 10, 'Vermillion City': 'Vermilion City'};
const HOE = {'S.S. Tidal': 9, 'Scorched Slab': 5, 'Fallarbor Town': 3, 'Verdanturf Town': 2, 'Littleroot Town': 0, 'Rustboro City': 0, 'Dewford Town': 1, 'Pacifidlog Town': 7, 'Sootopolis City': 7, 'Ever Grande City': 8, 'Route 124': 6, 'Route 127': 7, 'Route 128': 7, 'Route 129': 7, 'Route 130': 7, 'Route 132': 7, 'Route 133': 7, 'Route 134': 7, 'Team Magma/Aqua Hideout': 6, 'Magma Hideout': 6, 'Aqua Hideout': 6};
const SIN = {'Jubilife City': 0, 'Floaroma Town': 1, 'Veilstone City': 3, 'Galactic Warehouse': 7, 'Veilstone Galactic Building': 7, 'Amity Square': 2, 'Pokémon Mansion': 2, 'Ruin Maniac Tunnel': 3, 'Lost Tower': 2, 'Rocky Cave': 2, 'Grand Underground': 1, 'Survival Area': 9, 'Fight Area': 9, 'Grand Lake Hotel': 4, 'Eterna Galactic Building': 2};
const ALO = {'Hano Grand Resort': 6, 'Shady House': 8, 'Mahalo Trail': 1, 'Big Wave Beach': 2, 'Pikachu Valley': 8, 'Berry Fields': 2};
const EXTRA = {
  gs: JO, crystal: JO, hgss: JO, rs: HOE, emerald: HOE, oras: HOE, dp: SIN, platinum: SIN, bdsp: SIN, sm: ALO, usum: ALO, frlg: {'Two Island': 7},
  bw: {'Mistralton City': 5, 'Opelucid City': 7, 'Tubeline Bridge': 7, 'Skyarrow Bridge': 2}, b2w2: {'Mistralton City': 5, 'Lentimas Town': 6, 'Marine Tube': 7, 'PokeStar Studios': 2, 'Caselia Sewers': 'Castelia Sewers', 'Victory Road B2W2': 'Victory Road'},
  xy: {'Camphrier Town': 1, 'Dendemille Town': 6, 'Snowbelle City': 7, 'Lydsandre Labs': 7}, pla: {'Training Grounds': 3}, za: {'Lysandre Labs': 9}, sv: {'Uva Academy': 3, 'Naranja Academy': 3, 'The Pokémon League': 8}
};
/* big places one comes back to with more field moves: the lists rarely say in which part a thing lies, so it counts for the later visit */
const SD = {'Mt. Coronet': 7, 'Oreburgh Gate': 2, 'Old Chateau': 2, 'Wayward Cave': 5, 'Ravaged Path': 5, 'Route 209': 3}, JD = {'Dark Cave': 5, 'Mt. Mortar': 8, 'Union Cave': 4, 'Slowpoke Well': 4, 'Whirl Islands': 7, 'Tohjo Falls': 8, 'Ruins of Alph': 4}, HD = {'Meteor Falls': 8, 'Rusturf Tunnel': 3, 'Abandoned Ship': 6, 'Sea Mauville': 6, 'Fiery Path': 4, 'Petalburg Woods': 1, 'Granite Cave': 2, 'New Mauville': 5}, KD = {'Power Plant': 5, 'Seafoam Islands': 5, 'Route 2': 2, 'Cerulean Cave': 99};
const DEEP = {pla: {'Jubilife Village': 1}, za: {'Vert District': 1, 'South Boulevard': 1}, rb: KD, yellow: KD, frlg: KD, gs: JD, crystal: JD, hgss: JD, rs: HD, emerald: HD, oras: HD, dp: SD, platinum: SD, bdsp: SD, bw: {'Wellspring Cave': 6, 'Relic Castle': 4, Dreamyard: 1, 'Giant Chasm': 99, 'Mistralton Cave': 6}, b2w2: {'Wellspring Cave': 6, 'Relic Castle': 4, 'Mistralton Cave': 6}, xy: {'Connecting Cave': 3, 'Reflection Cave': 3}};
/* Hidden Machines: [place, stage if later than the place itself] */
const KA = {Cut: ['S.S. Anne'], Fly: ['Route 16', 3], Surf: ['Safari Zone'], Strength: ['Fuchsia City'], Flash: ['Route 2', 2]}, JH = {Cut: ['Ilex Forest'], Fly: ['Cianwood City', 5], Surf: ['Ecruteak City', 3], Strength: ['Olivine City'], Flash: ['Sprout Tower'], Whirlpool: ['Team Rocket HQ', 6], Waterfall: ['Ice Path']};
const HH = {Cut: ['Rustboro City', 0], Flash: ['Granite Cave'], 'Rock Smash': ['Mauville City'], Strength: ['Rusturf Tunnel', 3], Surf: ['Petalburg City', 5], Fly: ['Route 119'], Dive: ['Mossdeep City', 7], Waterfall: ['Sootopolis City', 7]};
const HMS = {rb: KA, yellow: KA, frlg: Object.assign({}, KA, {'Rock Smash': ['One Island', 7], Waterfall: ['Four Island', 9]}), gs: JH, crystal: JH,
  hgss: Object.assign({}, JH, {Strength: ['Route 42'], 'Rock Smash': ['Route 36'], 'Rock Climb': ['Pallet Town', 17]}), rs: HH, emerald: HH, oras: HH,
  dp: {Cut: ['Eterna City'], Fly: ['Veilstone City', 3], Surf: ['Celestic Town'], Strength: ['Lost Tower', 2], Defog: ['Great Marsh'], 'Rock Smash': ['Oreburgh Gate'], Waterfall: ['Sunyshore City', 8], 'Rock Climb': ['Route 217']},
  platinum: {Cut: ['Eterna City'], Fly: ['Veilstone City', 4], Surf: ['Celestic Town'], Strength: ['Iron Island'], Defog: ['Solaceon Ruins'], 'Rock Smash': ['Mt. Coronet'], Waterfall: ['Sunyshore City', 8], 'Rock Climb': ['Route 217']},
  bw: {Cut: ['Striaton City', 1], Fly: ['Driftveil City', 5], Surf: ['Twist Mountain'], Strength: ['Nimbasa City'], Waterfall: ['Route 18', 6], Dive: ['Undella Town', 9]},
  b2w2: {Cut: ['Virbank City', 2], Fly: ['Route 5'], Surf: ['Route 6', 5], Strength: ['Castelia Sewers'], Waterfall: ['Victory Road'], Dive: ['Undella Town', 9]},
  xy: {Cut: ['Parfum Palace'], Strength: ['Cyllage City', 2], Surf: ['Shalour City', 3], Fly: ['Coumarine City', 4], Waterfall: ['Route 19', 7]}};
module.exports = {finder, nz, EXTRA};
