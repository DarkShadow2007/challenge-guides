/* The once-per-battle power-ups of the main games, as data for the battle engine (bb2/sim.js, "power-ups"):
   Z-Moves (Sun/Moon, Ultra Sun/Ultra Moon), Dynamax (Sword/Shield), Terastallization (Scarlet/Violet).
   Powers and effects: Pokémon Showdown's move and item data (sim/dex-moves.ts for the default powers). Who uses what: serebii.net (gyms, championcup, hop, marnie, bede, macrocosmos, mustard,
   klaraavery; victoryroad, pathoflegends, starfallstreet, kitakamimaskfestival, blueberryelitefour, mochimayhem). Where the Z-Crystals are: serebii.net/itemdex -> finds-it.json. */
const {ts, norm, csv} = require('./lib.js');
const KIND = {sm: 'z', usum: 'z', swsh: 'dmax', sv: 'tera'};
const TY = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
const ZN = {Poison: 'Acid Downpour', Fighting: 'All-Out Pummeling', Dark: 'Black Hole Eclipse', Grass: 'Bloom Doom', Normal: 'Breakneck Blitz', Rock: 'Continental Crush', Steel: 'Corkscrew Crash', Dragon: 'Devastating Drake', Electric: 'Gigavolt Havoc', Water: 'Hydro Vortex', Fire: 'Inferno Overdrive', Ghost: 'Never-Ending Nightmare', Bug: 'Savage Spin-Out', Psychic: 'Shattered Psyche', Ice: 'Subzero Slammer', Flying: 'Supersonic Skystrike', Ground: 'Tectonic Rage', Fairy: 'Twinkle Tackle'};
const XN = {Flying: 'Max Airstream', Dark: 'Max Darkness', Fire: 'Max Flare', Bug: 'Max Flutterby', Water: 'Max Geyser', Status: 'Max Guard', Ice: 'Max Hailstorm', Fighting: 'Max Knuckle', Electric: 'Max Lightning', Psychic: 'Max Mindstorm', Poison: 'Max Ooze', Grass: 'Max Overgrowth', Ghost: 'Max Phantasm', Ground: 'Max Quake', Rock: 'Max Rockfall', Fairy: 'Max Starfall', Steel: 'Max Steelspike', Normal: 'Max Strike', Dragon: 'Max Wyrmwind'};
/* default power of a Z-Move / Max Move from the power of the move (sim/dex-moves.ts) */
const zp = m => { if (m.zMove && m.zMove.basePower) return m.zMove.basePower; const p = m.basePower * (Array.isArray(m.multihit) ? 3 : 1); return !p ? 100 : p >= 140 ? 200 : p >= 130 ? 195 : p >= 120 ? 190 : p >= 110 ? 185 : p >= 100 ? 180 : p >= 90 ? 175 : p >= 80 ? 160 : p >= 70 ? 140 : p >= 60 ? 120 : 100; };
const xp = m => { if (m.maxMove && m.maxMove.basePower) return m.maxMove.basePower; const p = m.basePower, S = [150, 110, 75, 65, 55, 45], i = S.findIndex(x => p >= x); return !p ? 100 : (['Fighting', 'Poison'].includes(m.type) ? [100, 95, 90, 85, 80, 75, 70] : [150, 140, 130, 120, 110, 100, 90])[i < 0 ? 6 : i]; };
const BI = {atk: 1, def: 2, spa: 3, spd: 4, spe: 5, accuracy: 6, evasion: 7};
/* bosses that Dynamax (d) or Gigantamax (g): always the last Pokémon of the team. name|place */
const DM = {'Milo|Turffield Stadium': 'd', 'Nessa|Hulbury Stadium': 'd', 'Kabu|Motostoke Stadium': 'g', 'Bea|Stow-on-Side Stadium': 'g', 'Allister|Stow-on-Side Stadium': 'g', 'Opal|Ballonlea Stadium': 'g', 'Gordie|Circhester Stadium': 'g', 'Melony|Circhester Stadium': 'g', 'Raihan|Hammerlocke Stadium': 'g',
  'Marnie|Wyndon Stadium': 'g', 'Hop|Wyndon Stadium': 'd', 'Oleana|Rose Tower': 'g', 'Bede|Wyndon Stadium': 'g', 'Nessa|Wyndon Stadium': 'g', 'Bea|Wyndon Stadium': 'g', 'Allister|Wyndon Stadium': 'g', 'Raihan|Wyndon Stadium': 'g', 'Rose|Energy Plant': 'g', 'Leon|Wyndon Stadium': 'g',
  'Klara|Battle Court': 'd', 'Avery|Battle Court': 'd', 'Mustard|Battle Court': 'g'};
/* Z-Crystals handed over after a trial or a grand trial: not before that battle is won. true = only after the story */
const ZL = {'Normalium Z': 'Ilima', 'Fightinium Z': 'Hala', 'Waterium Z': 'Lana', 'Firium Z': 'Kiawe', 'Grassium Z': 'Mallow', 'Rockium Z': 'Olivia', 'Electrium Z': 'Sophocles', 'Steelium Z': 'Sophocles', 'Ghostium Z': 'Acerola', 'Darkinium Z': 'Nanu', 'Groundium Z': 'Hapu', 'Dragonium Z': {sm: 'Kommo-o', usum: 'Necrozma'}, 'Fairium Z': 'Hapu',
  'Decidium Z': 'Acerola', 'Incinium Z': 'Acerola', 'Primarium Z': 'Acerola'}, ZLATE = ['Eevium Z', 'Kommonium Z', 'Lunalium Z', 'Solganium Z', 'Lycanium Z', 'Marshadium Z', 'Mewnium Z', 'Mimikium Z', 'Pikanium Z', 'Pikashunium Z', 'Snorlium Z', 'Tapunium Z', 'Ultranecrozium Z', 'Aloraichium Z'];
/* where the starters' crystals are handed over (the other place in the list is for the other starters, after the story) */
const ZAT = {'Decidium Z': 'Malie Garden', 'Incinium Z': 'Malie Garden', 'Primarium Z': 'Malie Garden'};
function crystals(G, vit, leaders, POST) {
  if (KIND[G.id] !== 'z') return;
  for (const n of Object.keys(vit)) { if (!/ Z$/.test(n)) continue; let l = ZL[n]; if (l && typeof l === 'object') l = l[G.id]; if (ZLATE.includes(n)) vit[n][1] = POST; else if (l) vit[n][1] = leaders.indexOf(l) + 1; if (ZAT[n]) vit[n][0] = ZAT[n]; }
}
/* moves: {name key: Showdown move} of the game */
function gimData(G, keys) {
  const K = KIND[G.id]; if (!K) return null; const M = ts('moves.ts'), I = ts('items.ts'), o = {k: K};
  if (K === 'z') {
    o.n = ZN; o.p = {}; o.s = {}; o.i = {};
    for (const k of keys) { const m = M[k]; if (!m || k === 'struggle') continue;
      if (m.category !== 'Status') { const p = zp(m); if (p !== zp({basePower: m.basePower})) o.p[k] = p; }
      else if (m.zMove) { if (m.zMove.boost) o.s[k] = Object.entries(m.zMove.boost).map(([a, b]) => [BI[a], b]); else if (m.zMove.effect) o.s[k] = m.zMove.effect; } }
    for (const it of Object.values(I)) if (it.zMove && !it.isNonstandard || it.zMove && it.gen === 7) {
      if (it.zMove === true) { o.i[it.name] = {t: it.zMoveType}; continue; }
      const z = M[norm(it.zMove)]; o.i[it.name] = {n: it.zMove, f: norm(it.zMoveFrom), u: it.itemUser.filter(x => !/Totem|Busted/.test(x)), t: z.type, c: z.category === 'Physical' ? 1 : z.category === 'Special' ? 2 : 0, p: z.basePower}; }
  }
  if (K === 'dmax') {
    o.n = XN; o.p = {}; for (const k of keys) { const m = M[k]; if (!m || m.category === 'Status' || k === 'struggle') continue; const p = xp(m); if (p !== xp({basePower: m.basePower, type: m.type})) o.p[k] = p; }
    o.g = {}; const D = ts('pokedex.ts'); for (const s of Object.values(D)) if (s.canGigantamax) { const z = M[norm(s.canGigantamax)]; o.g[s.name] = [s.canGigantamax, z.type]; }
    for (const s of Object.values(D)) if (/-Gmax$/.test(s.name)) { const b = D[norm(s.baseSpecies)], z = M[norm(s.canGigantamax || b.canGigantamax || '')]; if (z) o.g[s.baseSpecies] = [z.name, z.type]; }
  }
  return o;
}
module.exports = {KIND, DM, ZN, XN, TY, ZL, crystals, gimData, names: G => { const K = KIND[G.id]; return K === 'z' ? [...Object.values(ZN), ...Object.values(ts('items.ts')).filter(i => typeof i.zMove === 'string').map(i => i.zMove)] : K === 'dmax' ? Object.values(XN) : []; }};
