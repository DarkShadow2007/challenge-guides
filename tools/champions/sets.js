// Recommended sets (singles + doubles) and archetype opponent teams for the Champions guide.
// Moves and abilities come from Showdown's Champions random-battle sets; item, nature and stat points are picked here by role.
// node sets.js <out dir>
const fs = require('fs'), OUT = process.argv[2], RB = (process.env.PS || '/tmp/ps') + '/data/random-battles/champions/';
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), keyOf = JSON.parse(fs.readFileSync('keyof.json'));
const S1 = JSON.parse(fs.readFileSync(RB + 'sets.json')), S2 = JSON.parse(fs.readFileSync(RB + 'doubles-sets.json'));
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const MV = {}; for (const v of Object.values(D.moves)) MV[norm(v[0])] = v;
const MON = {}; for (const m of D.mons) MON[m[0]] = m;
const AB = D.abilities;
const SUPPORT = new Set('protect detect spikyshield kingsshield banefulbunker silktrap burningbulwark obstruct fakeout tailwind trickroom followme ragepowder helpinghand wideguard quickguard icywind electroweb snarl willowisp thunderwave spore sleeppowder yawn partingshot encore taunt recover roost slackoff softboiled moonlight synthesis morningsun milkdrink strengthsap wish leechseed stealthrock spikes toxicspikes rapidspin defog uturn voltswitch flipturn haze clearsmog roar whirlwind substitute toxic glare nuzzle lightscreen reflect auroraveil allyswitch coaching lifedew pollenpuff'.split(' '));
const SETUP = new Set('swordsdance dragondance nastyplot calmmind quiverdance bulkup shellsmash irondefense agility rockpolish coil curse bellydrum victorydance shiftgear growth workup honeclaws noretreat clangoroussoul filletaway tidyup'.split(' '));
const NAT = {atk:{def:'Lonely', spa:'Adamant', spd:'Naughty', spe:'Brave'}, def:{atk:'Bold', spa:'Impish', spd:'Lax', spe:'Relaxed'}, spa:{atk:'Modest', def:'Mild', spd:'Rash', spe:'Quiet'}, spd:{atk:'Calm', def:'Gentle', spa:'Careful', spe:'Sassy'}, spe:{atk:'Timid', def:'Hasty', spa:'Jolly', spd:'Naive'}};
const ST = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const TYF = D.types.indexOf('Fire'), UTIL = new Set('bodypress foulplay fakeout firstimpression uturn voltswitch flipturn nuzzle rapidspin mortalspin knockoff seismictoss nightshade superfang naturesmadness ruination finalgambit endeavor counter mirrorcoat metalburst beatup icywind electroweb snarl rocktomb lowsweep bulldoze feint fling dragontail circlethrow futuresight'.split(' '));
function build(m, set, fmt) {
  const r = set.role, dbl = fmt === 'd', mons = MON[m];
  let pool = set.movepool.map(n => MV[norm(n)] ? n : null).filter(Boolean);
  const poolF = pool.filter(n => !(/Choice/.test(r) && MV[norm(n)][2] === 0 && !/^(trick|switcheroo|partingshot|transform)$/.test(norm(n))) && !(norm(n) === 'facade' && !/^(Guts|Toxic Boost|Poison Heal|Marvel Scale|Quick Feet)$/.test((set.abilities || [])[0] || ''))); const four = pool.length >= 4; if (poolF.length >= 3) pool = poolF;
  // four moves: protection and Fake Out first in doubles, one setup move, attacks by power with STAB, then support
  const sc = n => { const k = norm(n), v = MV[k]; if (!v) return -1; if (v[2] === 0) return (dbl && /^(protect|detect|spikyshield|kingsshield|banefulbunker|silktrap|burningbulwark)$/.test(k) && !/Choice/.test(r)) ? 1000 : SETUP.has(k) ? (/Setup/.test(r) ? 900 : 300) : SUPPORT.has(k) ? 500 : 200;
    if (k === 'fakeout') return dbl ? 950 : 400; const stab = mons[3].includes(v[1]) ? 1.5 : 1; return 300 + v[3] * (v[4] > 100 ? 1 : v[4] / 100) * stab; };
  let mv = pool.slice().sort((a, b) => sc(b) - sc(a));
  // the setup move boosts one attack stat: attacks of the other kind wait until the end
  const up1 = /Setup/.test(r) && mv.find(n => SETUP.has(norm(n))), kind = up1 ? /^(swordsdance|dragondance|bulkup|bellydrum|victorydance|shiftgear|honeclaws|curse|tidyup)$/.test(norm(up1)) ? 1 : /^(nastyplot|calmmind|quiverdance)$/.test(norm(up1)) ? 2 : 0 : 0;
  if (kind) { const off2 = n => MV[norm(n)][2] === 3 - kind && norm(n) !== 'bodypress'; mv = mv.filter(n => !off2(n)).concat(mv.filter(off2)); }
  const pick = [], types = new Set(); let setups = 0, sups = 0;
  for (const n of mv) { if (pick.length >= 4) break; const v = MV[norm(n)], k = norm(n);
    if (v[2] === 0 && SETUP.has(k)) { if (setups) continue; setups++; }
    else if (v[2] === 0) { if (sups >= (/Support/.test(r) ? 3 : 2) && !/protect|detect/.test(k)) continue; sups++; }
    else if (types.has(v[1]) && pool.length > 4 && pick.length < 3) continue;
    if (v[2]) types.add(v[1]); pick.push(n); }
  for (const n of mv) if (pick.length < 4 && !pick.includes(n)) pick.push(n);
  // a move that doesn't fit the item was left out: the best attack of a new type it can learn takes the slot
  if (four && pick.length < 4) { const cat = [1, 2].sort((a, b) => pick.filter(n => MV[norm(n)][2] === b).length - pick.filter(n => MV[norm(n)][2] === a).length)[0];
    const c = mons[8].map(i => D.moves[i]).filter(v => v[2] === cat && v[3] >= 60 && v[3] <= 120 && (v[4] >= 85 || !v[4] || v[4] > 100) && !types.has(v[1]) && !/Focus Punch|Dream Eater|Solar B|Sky Attack|Skull Bash|Razor Wind|Meteor Beam|Electro Shot|Fly|^Dig$|Dive|Bounce|Phantom Force|Shadow Force|Future Sight|Doom Desire|Last Resort|Burn Up|Belch|Synchronoise|Steel Beam|Mind Blown|Spit Up|Sucker Punch|Upper Hand|Fling|Facade|Thrash|Petal Dance|Outrage|Overheat|Leaf Storm|Draco Meteor/.test(v[0]))
      .sort((a, b) => b[3] * (mons[3].includes(b[1]) ? 1.5 : 1) - a[3] * (mons[3].includes(a[1]) ? 1.5 : 1)); while (pick.length < 4 && c.length) { const v = c.shift(); if (!types.has(v[1])) { types.add(v[1]); pick.push(v[0]); } } }
  // which attacks count: utility moves (Fake Out, U-turn, fixed damage ...) and Body Press (uses Defense) say nothing about the attack stat
  const ab = (set.abilities || [])[0] || (AB[mons[5][0]] || [''])[0], s = mons[4], pw = c => pick.reduce((t, n) => { const v = MV[norm(n)]; return v[2] === c && !UTIL.has(norm(n)) ? t + v[3] * (mons[3].includes(v[1]) ? 1.5 : 1) : t; }, 0);
  const has = (...L) => pick.some(n => L.includes(norm(n))), P = pw(1), Q = pw(2), any = pick.some(n => MV[norm(n)][2]), stt = pick.filter(n => MV[norm(n)][2] === 0).length, atks = pick.length - stt;
  const press = has('bodypress') && !/Choice|Fast|Wallbreaker/.test(r) && (Math.max(P, Q) < 160 || has('irondefense')), off = press ? 'def' : P + Q ? (P >= Q ? 'atk' : 'spa') : pick.filter(n => MV[norm(n)][2] === 1).length >= pick.filter(n => MV[norm(n)][2] === 2).length ? 'atk' : 'spa';
  const mixed = Math.min(P, Q) >= 90, noOff = press ? (P > Q ? 'spa' : 'atk') : off === 'atk' ? 'spa' : 'atk', soft = s[2] <= s[4] ? 'spd' : 'def'; // both attack stats used: the nature lowers something else
  const tr = has('trickroom') || (dbl && s[5] <= 50 && /Bulky|Wallbreaker/.test(r)), bulky = /Bulky|Support|AV/.test(r) || press && !/Choice/.test(r);
  const sp = [0, 0, 0, 0, 0, 0]; let nat;
  if (norm(pick[0]) === 'transform') { sp[0] = 32; sp[2] = 32; sp[4] = 2; nat = 'Bold'; } // Ditto copies everything but HP
  else if (press) { sp[0] = 32; sp[2] = 32; sp[P + Q ? ST.indexOf(P > Q ? 'atk' : 'spa') : 4] = 2; nat = tr || s[5] <= 50 ? 'Relaxed' : NAT.def[P + Q ? noOff : 'atk']; }
  else if (tr) { sp[0] = 32; sp[ST.indexOf(off)] = 32; sp[s[2] < s[4] ? 2 : 4] = 2; nat = NAT[off].spe; }
  // slow and strong, or speed only from Rock Polish / Agility: HP and the attack stat
  else if (bulky && (atks > 1 && s[5] <= 50 && s[ST.indexOf(off)] >= (/Support/.test(r) ? 120 : 100) || has('rockpolish', 'agility'))) { sp[0] = 32; sp[ST.indexOf(off)] = 32; sp[s[2] < s[4] ? 2 : 4] = 2; nat = NAT[off][mixed && s[5] < 70 ? 'spe' : noOff]; }
  else if (bulky) { sp[0] = 32; const d = s[2] <= s[4] ? 'def' : 'spd'; sp[ST.indexOf(d)] = 32; sp[any ? ST.indexOf(off) : 5] = 2; nat = any ? NAT[d][mixed && s[5] < 70 ? 'spe' : noOff] : NAT[d].atk; }
  else { sp[ST.indexOf(off)] = 32; sp[5] = 32; sp[0] = 2; const low = mixed ? soft : noOff; nat = s[5] >= 95 || /Fast/.test(r) ? NAT.spe[low] : NAT[off][low]; }
  let it;
  if (D.megastones[m]) it = D.megastones[m];
  else if (norm(pick[0]) === 'transform') it = 'Choice Scarf';
  else if (/^(Guts|Toxic Boost|Poison Heal|Marvel Scale|Quick Feet)$/.test(ab) && (has('facade') || /^(Guts|Toxic Boost|Poison Heal)$/.test(ab))) it = /Guts|Marvel/.test(ab) && !mons[3].includes(TYF) ? 'Flame Orb' : 'Toxic Orb';
  else if (/Choice/.test(r)) it = s[5] >= 80 && s[5] <= 110 ? 'Choice Scarf' : off === 'atk' ? 'Choice Band' : 'Choice Specs';
  else if (!stt && (/AV/.test(r) || bulky)) it = 'Assault Vest';
  else if (has('rest') && !has('sleeptalk') && !/Shed Skin|Hydration|Early Bird/.test(ab)) it = 'Chesto Berry';
  else if (/Fast Attacker|Wallbreaker/.test(r)) it = atks < 2 ? 'Focus Sash' : dbl ? 'Life Orb' : s[0] + s[2] + s[4] < 220 ? 'Focus Sash' : 'Life Orb';
  else if (/Setup/.test(r)) it = dbl ? 'Sitrus Berry' : 'Lum Berry';
  else it = dbl ? 'Sitrus Berry' : 'Leftovers';
  return {r, mv:pick, ab, it, nat, sp};
}
const sets = {};
for (const [sd, k] of Object.entries(keyOf)) {
  const o = {};
  for (const [fmt, src] of [['s', S1], ['d', S2]]) { const e = src[sd]; if (e) o[fmt] = e.sets.map(x => build(k, x, fmt)); }
  if (o.s || o.d) sets[k] = o;
}
/* forms Showdown has no sets for (Low Key Toxtricity, Tatsugiri's colours, ...) take those of a form with the same types that can use them; forms that only exist in battle (weather Castform, Blade Aegislash) stay empty */
const names = new Map(D.mons.map(m => [m[0], m])), ONLYBATTLE = /^(351-[123]|681-1)$/;
for (const m of D.mons) for (const f of ['s', 'd']) {
  if (ONLYBATTLE.test(m[0]) || (sets[m[0]] || {})[f]) continue;
  const mega = !!D.megastones[m[0]], okA = m[5].map(i => AB[i][0]), L = new Set([...m[8], ...((names.get((D.base || {})[m[0]]) || [])[8] || [])]);
  for (const o of D.mons.filter(x => x[2] === m[2] && x[0] !== m[0] && !!D.megastones[x[0]] === mega && x[3].join() === m[3].join() && (sets[x[0]] || {})[f])) {
    const out = sets[o[0]][f].map(x => Object.assign(JSON.parse(JSON.stringify(x)), {it:mega ? D.megastones[m[0]] : x.it, ab:mega || okA.includes(x.ab) ? x.ab : okA[0]})).filter(x => x.mv.every(n => L.has(+Object.keys(D.moves).find(id => D.moves[id][0] === n))));
    if (out.length) { (sets[m[0]] = sets[m[0]] || {})[f] = out; console.log(m[1], f, 'from', o[1]); break; }
  }
}
/* archetype teams: six Pokémon around a common plan (one Mega each); every set from the lists above, no item twice */
const ARCH = {
  d: [
    ['sun', ['charizardmegay', 'venusaur', 'incineroar', 'garchomp', 'whimsicott', 'sinistcha']],
    ['rain', ['pelipper', 'swampertmega', 'archaludon', 'basculegion', 'kingambit', 'rillaboom']],
    ['tr', ['hatterene', 'farigiraf', 'cameruptmega', 'conkeldurr', 'torkoal', 'reuniclus']],
    ['tailwind', ['talonflame', 'dragonite', 'garchomp', 'kingambit', 'gengarmega', 'sneasler']],
    ['psy', ['indeedeef', 'gardevoirmega', 'armarouge', 'hatterene', 'kingambit', 'rillaboom']],
    ['sand', ['tyranitarmega', 'excadrill', 'hippowdon', 'rotomwash', 'whimsicott', 'gholdengo']],
    ['snow', ['abomasnowmega', 'baxcalibur', 'froslass', 'kingambit', 'incineroar', 'garchomp']],
    ['intim', ['incineroar', 'gyaradosmega', 'rotomwash', 'meowscarada', 'gholdengo', 'sinistcha']],
  ],
  s: [
    ['bal', ['garchomp', 'gholdengo', 'toxapex', 'corviknight', 'scizormega', 'dragonite']],
    ['off', ['dragapult', 'kingambit', 'excadrill', 'volcarona', 'lucariomega', 'primarina']],
    ['stall', ['skarmory', 'toxapex', 'hippowdon', 'clefable', 'sableyemega', 'gholdengo']],
    ['hyper', ['metagrossmega', 'meowscarada', 'baxcalibur', 'garchomp', 'gengar', 'azumarill']],
    ['rain', ['pelipper', 'swampertmega', 'archaludon', 'basculegion', 'kingambit', 'rotomwash']],
    ['sun', ['charizardmegay', 'venusaur', 'torkoal', 'garchomp', 'gholdengo', 'dragapult']],
  ],
};
const ALT = ['Sitrus Berry', 'Leftovers', 'Lum Berry', 'Focus Sash', 'Life Orb', 'Choice Scarf', 'Assault Vest', 'Expert Belt', 'Shuca Berry', 'Occa Berry', 'Wacan Berry', 'Yache Berry', 'Rocky Helmet', 'Mental Herb', 'White Herb', 'Shell Bell', 'Quick Claw'];
const teams = {}, warn = [];
for (const [fmt, L] of Object.entries(ARCH)) {
  teams[fmt] = [];
  for (const [id, list] of L) {
    const used = new Set(), mem = [];
    for (const sd of list) {
      const k = keyOf[sd]; if (!k || !sets[k]) { warn.push(fmt + ':' + id + ':' + sd); continue; }
      const st = JSON.parse(JSON.stringify((sets[k][fmt] || sets[k].s || sets[k].d)[0]));
      if (used.has(st.it)) st.it = ALT.find(x => !used.has(x) && D.items[x]);
      used.add(st.it); mem.push(Object.assign({k}, st));
    }
    teams[fmt].push({id, mons:mem});
  }
}
fs.writeFileSync(OUT + '/sets.json', JSON.stringify({sets, teams}));
console.log('sets for', Object.keys(sets).length, 'Pokémon;', 'teams', teams.d.length, '+', teams.s.length, warn.length ? 'missing: ' + warn.join(' ') : '');
const sample = sets[keyOf.incineroar]; console.log(JSON.stringify(sample.d[0]), JSON.stringify((sets[keyOf.garchomp].s || [])[0]));
