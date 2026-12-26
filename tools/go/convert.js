// Data for the Pokémon GO guide (public/go/). Run from the repo root, see tools/go/README.md:
//   node tools/go/convert.js <pvpoke clone> <PokeMiners game_masters clone> <folder with the game's text files i18n_*.json as english.json, german.json …>
// Writes public/go/data.json, public/go/l/<league>.json and public/go/names-*.json. Battle data and rankings: PvPoke (MIT). Raid values: the game master. Names: the game's own texts.
const fs = require('fs'), path = require('path'), [, , PV, GMD, TXT] = process.argv, OUT = 'public/go/';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), g = J(PV + '/src/data/gamemaster.min.json'), master = J(GMD + '/latest/latest.json').map(x => x.data);
const T = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'], ti = t => T.indexOf(t);
const byId = new Map(g.pokemon.map(p => [p.speciesId, p])), bbNames = new Set(Object.keys(J('public/bb2/names-de.json').p));
/* ---- type chart: straight from the game master (attack -> defence) ---- */
const eff = T.map(t => { const s = master.find(x => x.templateId === 'POKEMON_TYPE_' + t.toUpperCase()).typeEffective.attackScalar; return s.map(v => v > 1.5 ? '2' : v > .9 ? '1' : v > .5 ? '5' : '0').join(''); });
/* ---- moves ---- */
const pve = new Map(), num = new Map(); for (const x of master) { const m = /^V(\d+)_MOVE_(.+)$/.exec(x.templateId); if (m && x.moveSettings) { pve.set(m[2].replace(/_FAST$/, ''), x.moveSettings); num.set(m[2].replace(/_FAST$/, ''), m[1]); } }
const mvAll = new Map(g.moves.map(m => [m.moveId, m])), used = new Set(), moves = {};
const GM = {FUTURE_SIGHT:'FUTURESIGHT', TECHNO_BLAST_DOUSE:'TECHNO_BLAST_WATER'}, gm = id => GM[id] || (/^HIDDEN_POWER_/.test(id) ? 'HIDDEN_POWER' : id), pv = id => pve.get(gm(id));
const mv = id => { if (!mvAll.has(id)) { if (id && id !== 'none') console.log('! unknown move', id); return null; } used.add(id); return id; };
function moveRow(id) {
  const m = mvAll.get(id), s = pv(id), o = {n:m.name, t:ti(m.type), p:m.power};
  if (m.energyGain > 0 || (!m.energy && m.turns && !m.damageMethod)) { o.g = m.energyGain; o.d = m.turns; } else o.e = m.energy;
  if (m.buffs) { const ch = +m.buffApplyChance; if (m.buffTarget === 'both') { o.bs = m.buffsSelf; o.bo = m.buffsOpponent; } else o[m.buffTarget === 'self' ? 'bs' : 'bo'] = m.buffs; if (ch < 1) o.bc = ch; }
  if (m.damageMethod) o.pct = 1; if (m.isMegaMove) o.plus = 1;
  if (s && s.durationMs && !m.isMegaMove) o.v = [s.power || 0, s.durationMs, Math.abs(s.energyDelta || 0), s.damageWindowStartMs || 0];
  return o;
}
/* ---- Pokémon: names in the way the other guides write them, so that pictures and translations fit ---- */
const REG = {Alolan:1, Galarian:1, Hisuian:1, Paldean:1};
const FIX = {'Mime (Jr)':'Mime Jr.', 'Tauros (Aqua)':'Paldean Tauros (Aqua Breed)', 'Tauros (Blaze)':'Paldean Tauros (Blaze Breed)', 'Tauros (Combat)':'Paldean Tauros (Combat Breed)', 'Hoopa (Unbound)':'Hoopa Unbound', 'Zygarde (10% Forme)':'10% Zygarde', 'Zygarde (50% Forme)':'Zygarde', 'Nidoran Female':'Nidoran♀', 'Nidoran Male':'Nidoran♂', 'Zygarde (Complete Forme)':'Complete Zygarde', 'Necrozma (Dawn Wings)':'Dawn Necrozma', 'Necrozma (Dusk Mane)':'Dusk Necrozma', 'Zacian (Crowned Sword)':'Crowned Zacian', 'Zamazenta (Crowned Shield)':'Crowned Zamazenta', 'Pikachu (Libre)':'Pikachu Libre', 'Pikachu (Pop Star)':'Pikachu Pop Star', 'Pikachu (Rock Star)':'Pikachu Rock Star', "Oricorio (Pa'u)":'Pa’u Oricorio', 'Oricorio (Pom-Pom)':'Pom-pom Oricorio', 'Darmanitan (Galarian) (Standard)':'Standard Galarian Darmanitan', 'Darmanitan (Galarian)':'Standard Galarian Darmanitan', 'Gourgeist (Super)':'Super Size Gourgeist', 'Aegislash (Shield)':'Aegislash', 'Aegislash (Blade)':'Blade Aegislash', 'Minior (Meteor)':'Minior', 'Farfetchd':'Farfetch’d', 'Sirfetchd':'Sirfetch’d', "Farfetch'd":'Farfetch’d', "Sirfetch'd":'Sirfetch’d', "Farfetch'd (Galarian)":'Galarian Farfetch’d'};
const PLAIN = new Set(['Altered', 'Land', 'Standard', 'Incarnate', 'Average', 'Shield', 'Hero', 'Ordinary', 'Aria', 'Plant', 'Overcast', 'Baile', 'Midday', 'Single Strike', 'Full Belly', 'Curly', 'Male', 'Core', 'Confined']);
const nameOf = p => { let n = p.speciesName.replace(' (Shadow)', ''); if (FIX[n]) return FIX[n];
  let m = /^(.+?) \((Mega)( [A-Z])?\)$/.exec(n); if (m) { const mg = `Mega ${m[1]}${m[3] || ''}`; return mg; } m = /^(.+?) \(Primal\)$/.exec(n); if (m) return 'Primal ' + m[1];
  m = /^(.+?) \((Alolan|Galarian|Hisuian|Paldean)\)$/.exec(n); if (m) return `${m[2]} ${m[1]}`;
  m = /^(.+?) \((.+)\)$/.exec(n); if (!m) return n; for (const t of [`${m[2]} ${m[1]}`, `${m[2]} Form ${m[1]}`, `${m[1]} (${m[2]})`]) if (bbNames.has(t)) return t; if (PLAIN.has(m[2])) return m[1]; return `${m[2]} ${m[1]}`; };
/* Saved teams on the players' phones hold positions in the list (Pokémon and attacks). So everything that was in the last data.json keeps its place and key, new things are added at the end, and what is gone stays as "not in the game" */
const OLD = fs.existsSync(OUT + 'data.json') ? J(OUT + 'data.json') : null, was = new Map(); if (OLD) OLD.mons.forEach((m, i) => { const q = m[2] + '|' + m[1]; if (!was.has(q)) was.set(q, []); was.get(q).push([m[0], i]); });
const taken = new Map(), keyFor = (d, n) => { const a = was.get(d + '|' + n); if (a && a.length) return a.shift(); if (!taken.has(d)) taken.set(d, OLD ? Math.max(-1, ...OLD.mons.filter(m => m[2] === d).map(m => +m[0].split('-')[1])) + 1 : 0); const x = taken.get(d); taken.set(d, x + 1); return [d + '-' + x, 1e9]; }, place = new Map();
const isSh = p => /_shadow$/.test(p.speciesId), forms = ['aegislash_blade', 'minior_meteor', 'mimikyu_busted', 'cramorant_gulping', 'cramorant_gorging', 'morpeko_hangry'];
const list = g.pokemon.filter(p => !isSh(p) && (p.released || forms.includes(p.speciesId) || (byId.get(p.speciesId + '_shadow') || {}).released) && !(p.tags || []).some(t => /^duplicate/.test(t)));
const seen = new Map(), at = new Map(), rows = [], names = new Map(); list.sort((a, b) => a.dex - b.dex);
const base = p => { const n = nameOf(p); return n === 'Zygarde' || !/^(Mega|Primal|Alolan|Galarian|Hisuian|Paldean|Shadow) /.test(n) && !/\(/.test(p.speciesName) ? 0 : 1; };
for (const d of [...new Set(list.map(p => p.dex))]) {
  const A = list.filter(p => p.dex === d).sort((a, b) => (forms.includes(a.speciesId) - forms.includes(b.speciesId)) || (base(a) - base(b)) || (PLAIN.has((/\((.+)\)/.exec(b.speciesName) || [])[1]) - PLAIN.has((/\((.+)\)/.exec(a.speciesName) || [])[1])));
  A.forEach(p => {
    const s = byId.get(p.speciesId + '_shadow'), sh = s && s.released, n = nameOf(p), [k, pos] = keyFor(d, n), tg = p.tags || [], o = {}; if (names.has(n) && p.speciesId !== 'minior_meteor') console.log('! same name twice:', n, p.speciesId); names.set(n, names.get(n) || k);
    if (sh) { o.sh = 1; if (JSON.stringify(s.defaultIVs) !== JSON.stringify(p.defaultIVs)) o.siv = ['cp500', 'cp1500', 'cp2500'].map(c => (s.defaultIVs[c] || []).join('/')); }
    if (tg.includes('mega')) o.mg = tg.includes('supermega') ? 2 : 1; if (tg.includes('legendary') || tg.includes('wildlegendary') || tg.includes('ultrabeast')) o.lg = 1; if (tg.includes('mythical')) o.my = 1; if (!p.released) o.no = 1;
    if (p.thirdMoveCost) o.c3 = p.thirdMoveCost / 1000; if (p.family) o.fa = p.family.id.replace('FAMILY_', ''); if (p.buddyDistance) o.bd = p.buddyDistance;
    const ch = p.chargedMoves.filter(m => mvAll.has(m)), ex = (p.extraChargedMoves || []).filter(m => mvAll.has(m) && mvAll.get(m).isMegaMove); if (ex.length) o.x = ex.map(mv); const el = (p.eliteMoves || []).concat(p.legacyMoves || []); if (el.length) o.el = el; if (s && s.chargedMoves.includes('FRUSTRATION')) o.fr = 1;
    rows.push([k, n, d, p.types.filter(t => t && t !== 'none').map(ti), p.baseStats.atk, p.baseStats.def, p.baseStats.hp, p.fastMoves.filter(m => mvAll.has(m)).map(mv), ch.map(mv), ['cp500', 'cp1500', 'cp2500'].map(c => (p.defaultIVs[c] || []).join('/')), o]); at.set(p.speciesId, k); place.set(k, pos);
  });
}
const gone = OLD ? OLD.mons.filter(m => !place.has(m[0])) : []; for (const m of gone) { place.set(m[0], OLD.mons.indexOf(m)); names.set(m[1], names.get(m[1]) || m[0]); const id = a => a.map(i => OLD.mv[i].id), o = {...m[10], no:1}; if (o.x) o.x = id(o.x); if (o.el) o.el = id(o.el); rows.push([...m.slice(0, 7), id(m[7]), id(m[8]), m[9], o]); console.log('! not in the source any more:', m[1]); }
rows.sort((a, b) => place.get(a[0]) - place.get(b[0]));
['AIR_SLASH', 'PSYCHO_CUT', 'AURA_WHEEL_DARK', 'GULP_MISSILE_ARROKUDA', 'GULP_MISSILE_PIKACHU', 'RETURN', 'FRUSTRATION'].forEach(mv);
/* ---- leagues ---- */
const TX = l => { const d = J(TXT + '/' + l + '.json').data, m = new Map(); for (let i = 0; i < d.length; i += 2) m.set(d[i], d[i + 1]); return m; };
const cups = [['great', 'all', 1500], ['ultra', 'all', 2500], ['master', 'all', 10000], ['little', 'little', 500], ['mgreat', 'mega', 1500], ['multra', 'mega', 2500], ['mmaster', 'mega', 10000], ['premier', 'premier', 10000]].map(c => [...c, null]);
for (const f of g.formats) if (f.showFormat && f.cup !== 'custom' && !cups.some(c => c[1] === f.cup && c[2] === f.cp)) cups.push([f.cup.replace(/[^a-z0-9]/g, ''), f.cup, f.cp, f.title]);
const L = [], LF = [], keyOf = id => { const s = /_shadow$/.test(id), k = at.get(id.replace(/_shadow$/, '')); return k ? k + (s ? '*' : '') : null; };
for (const [id, cup, cp, title] of cups) {
  const f = `${PV}/src/data/rankings/${cup}/overall/rankings-${cp}.json`; if (!fs.existsSync(f)) { console.log('! no ranking', id); continue; }
  const R = J(f), out = []; let miss = 0;
  for (const r of R) { const k = keyOf(r.speciesId); if (!k) { miss++; continue; } const set = r.moveset.filter(mv);
    const wt = a => { const s = a.reduce((x, m) => x + m.uses, 0) || 1; return a.slice(0, 4).map(m => [m.moveId, Math.round(m.uses / s * 100)]).filter(x => x[1] > 4); };
    out.push([k, r.score, set, r.scores.slice(0, 5).map(Math.round), r.matchups.map(x => [keyOf(x.opponent), x.rating]).filter(x => x[0]), r.counters.map(x => [keyOf(x.opponent), x.rating]).filter(x => x[0]), wt(r.moves.fastMoves), wt(r.moves.chargedMoves)]); }
  const c = g.cups.find(x => x.name === cup) || {}, o = {id, cp, n:out.length}; if (title) o.t = title.replace(/^P!P /, 'Play! '); if (cup === 'mega' || !(c.exclude || []).some(x => x.filterType === 'tag' && x.values.includes('mega'))) o.mg = 1;
  const ty = (c.include || []).find(x => x.filterType === 'type'); if (ty) o.ty = ty.values.map(ti).filter(x => x >= 0); const noT = (c.exclude || []).find(x => x.filterType === 'type'); if (noT) o.nt = noT.values.map(ti).filter(x => x >= 0);
  L.push(o); LF.push([id, out]); if (miss) console.log(id, 'not in the list:', miss);
}
const oldMv = OLD ? OLD.mv.map(m => m.id) : []; for (const id of oldMv.concat([...used].filter(x => !oldMv.includes(x)).sort())) { if (mvAll.has(id)) moves[id] = moveRow(id); else { const {id:_, ...m} = OLD.mv.find(m => m.id === id); moves[id] = m; console.log('! attack not in the source any more:', id); } }
/* moves and Pokémon as numbers: index in data.mv, and index in data.mons times 2 (+1 = Shadow) */
const MI = new Map(Object.keys(moves).map((m, i) => [m, i])), mi = a => a.map(m => MI.get(m)), RI = new Map(rows.map((r, i) => [r[0], i])), ri = k => RI.get(k.replace('*', '')) * 2 + (k.endsWith('*') ? 1 : 0);
for (const [id, out] of LF) { const f = `${OUT}l/${id}.json`; fs.writeFileSync(f, JSON.stringify(out.map(([k, s, m, r, w, c, f, h]) => [ri(k), s, mi(m), r, w.flatMap(x => [ri(x[0]), x[1]]), c.flatMap(x => [ri(x[0]), x[1]]), f.flatMap(x => [MI.get(x[0]) ?? -1, x[1]]), h.flatMap(x => [MI.get(x[0]) ?? -1, x[1]])]))); console.log(id, out.length, Math.round(fs.statSync(f).size / 1024) + ' KB'); }
for (const r of rows) { r[7] = mi(r[7].filter(Boolean)); r[8] = mi(r[8].filter(Boolean)); const o = r[10]; if (o.x) o.x = mi(o.x.filter(Boolean)); if (o.el) { o.el = o.el.map(m => MI.get(m)).filter(x => x !== undefined); if (!o.el.length) delete o.el; } }
/* CP multipliers per half level */
const src = fs.readFileSync(PV + '/src/js/pokemon/Pokemon.js', 'utf8'), cpm = JSON.parse(/var cpms = (\[[^\]]+\])/.exec(src)[1]);
const we = Object.fromEntries(master.filter(x => /^WEATHER_AFFINITY_/.test(x.templateId)).map(x => [x.templateId.slice(17).toLowerCase(), x.weatherAffinities.pokemonType.map(t => ti(t.replace('POKEMON_TYPE_', '').toLowerCase()))]));
/* stardust to power up from level 20 to 30 and from 30 to 40 (one price per half level) */
const dust = master.map(x => x.pokemonUpgrades).filter(Boolean)[0].stardustCost, sd = [20, 30].map(l => dust.slice(l - 1, l + 9).reduce((a, x) => a + 2 * x, 0));
/* what a power-up costs: straight from the game master. d / c = Stardust / Candy per level (two power-ups each), x = Candy XL from level 40 on, m = factors [Shadow, Purified, Lucky (Stardust only)], s2 = second Charged Attack [Shadow, Purified], o = Pokémon with their own prices */
const upg = master.find(x => x.templateId === 'POKEMON_UPGRADE_SETTINGS').pokemonUpgrades, sm2 = master.find(x => x.templateId === 'SHARED_MOVE_SETTINGS').sharedMoveSettings, upO = {};
for (const x of master) { const m = /^POKEMON_UPGRADE_OVERRIDE_SETTINGS_V(\d+)_POKEMON_/.exec(x.templateId); if (m) upO[+m[1]] = {d:x.pokemonUpgrades.stardustCost, c:x.pokemonUpgrades.candyCost, x:x.pokemonUpgrades.xlCandyCost}; }
const up = {d:upg.stardustCost, c:upg.candyCost, x:upg.xlCandyCost, xl:upg.xlCandyMinPokemonLevel, m:[upg.shadowStardustMultiplier, upg.purifiedStardustMultiplier, master.find(x => x.luckyPokemonSettings).luckyPokemonSettings.powerUpStardustDiscountPercent], s2:[sm2.shadowThirdMoveUnlockStardustMultiplier, sm2.purifiedThirdMoveUnlockStardustMultiplier], o:upO};
if (upg.stardustCost.length !== 49 || upg.xlCandyCost.length !== 10 || upg.upgradesPerLevel !== 2 || upg.shadowCandyMultiplier !== up.m[0] || upg.purifiedCandyMultiplier !== up.m[1]) throw 'power-up prices look different, check go-up.js';
const data = {v:g.timestamp.slice(0, 10), T, eff, cpm, up, sd, mv:Object.entries(moves).map(([id, m]) => ({id, ...m})), L, we, forms:Object.fromEntries(forms.map(f => [f, at.get(f)])), mons:rows};
for (const f of fs.readdirSync(OUT + 'l')) if (!LF.some(x => x[0] + '.json' === f)) { fs.unlinkSync(OUT + 'l/' + f); console.log('cup is over:', f); }
fs.writeFileSync(OUT + 'data.json', JSON.stringify(data)); console.log('Pokémon', rows.length, 'moves', Object.keys(moves).length, 'without raid values:', Object.keys(moves).filter(m => !moves[m].v && !moves[m].plus).join(' '), Math.round(fs.statSync(OUT + 'data.json').size / 1024) + ' KB');
/* ---- names in the other languages: the game's own texts ---- */
const LG = {de:'german', fr:'french', es:'spanish', it:'italian', pt:'brazilianportuguese', 'pt-PT':'brazilianportuguese', ja:'japanese', fil:null, ko:'korean', 'zh-TW':'chinesetraditional', zh:null}, E = TX('english'), enP = [];
const FORM = {'Sunshine Cherrim':'cherrim_sunny', 'Large Pumpkaboo':'pumpkaboo_large', 'Small Pumpkaboo':'pumpkaboo_small', 'Super Pumpkaboo':'pumpkaboo_super', 'Sandy Burmy':'burmy_sandy', 'Trash Burmy':'burmy_trash', 'Resolute Keldeo':'resolute', 'Burn Genesect':'genesect_burn', 'Chill Genesect':'genesect_chill', 'Douse Genesect':'genesect_douse', 'Shock Genesect':'genesect_shock'};
const LK = {great:'combat_great_league', ultra:'combat_ultra_league', master:'combat_master_league', little:'little_cup_title', mmaster:'master_league_mega_title'};
const EL = Object.fromEntries(Object.entries(LK).map(([k, v]) => [k, E.get(v)])); let miss = new Set();
for (const [l, f] of Object.entries(LG)) {
  const X = f ? TX(f) : E, bb = J(`public/bb2/names-${l}.json`), o = {p:{}, m:{}, t:{}, l:{}}, get = (k, d) => { const v = X.get(k); return v && v.trim() || d; }, zh = l === 'zh';
  for (const [n, k] of names) { const v = (bb.p || {})[n]; if (v && v !== n) o.p[n] = v; else if (!v) { const d = +k.split('-')[0], sp = get('pokemon_name_' + String(d).padStart(4, '0')), en = E.get('pokemon_name_' + String(d).padStart(4, '0')); if (sp && en && n.includes(en) && sp !== en) { const w = n.replace(en, '').trim(); if (!w) o.p[n] = sp; else { const ft = FORM[n] && get('form_' + FORM[n]); if (!ft) miss.add(n); o.p[n] = `${sp} (${ft || w})`; } } } }
  for (const id in moves) { const N = num.get(gm(id.replace(/_PLUS$/, ''))), en = moves[id].n, hp = /^HIDDEN_POWER_(.+)$/.exec(id), pl = moves[id].n.replace(/\+$/, ''); let v = N && get('move_name_' + N); if (!v || v === en) v = (bb.m || {})[pl] || v; if (v && hp) v += ` (${get('pokemon_type_' + hp[1].toLowerCase())})`; if (/^GULP_MISSILE/.test(id)) v = (bb.a || {})['Gulp Missile'] || v; if (v && v !== en) o.m[id] = v + (moves[id].plus ? '+' : ''); }
  T.forEach((t, i) => { o.t[i] = zh ? bb.t[t[0].toUpperCase() + t.slice(1)] || t : get('pokemon_type_' + t, t); }); for (const k in LK) o.l[k] = zh ? {great:'超级联盟', ultra:'高级联盟', master:'大师联盟', little:'小小杯', mmaster:'大师联盟：超级进化版'}[k] : get(LK[k], EL[k]).replace(/\s+/g, ' ');
  o.m = Object.fromEntries(Object.entries(o.m).map(([k, v]) => [MI.get(k), v])); fs.writeFileSync(`${OUT}names-${l}.json`, JSON.stringify(o)); if (l === 'de') console.log('moves without a translation (de):', Object.keys(moves).filter(id => !o.m[MI.get(id)]).join(' '));
}
console.log('forms with an English addition:', [...miss].join(', ')); console.log('league names', JSON.stringify(EL));
