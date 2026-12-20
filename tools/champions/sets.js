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
function build(m, set, fmt) {
  const r = set.role, dbl = fmt === 'd', mons = MON[m];
  const pool = set.movepool.map(n => MV[norm(n)] ? n : null).filter(Boolean);
  // four moves: protection and Fake Out first in doubles, one setup move, attacks by power with STAB, then support
  const sc = n => { const k = norm(n), v = MV[k]; if (!v) return -1; if (v[2] === 0) return (dbl && /^(protect|detect|spikyshield|kingsshield|banefulbunker|silktrap|burningbulwark)$/.test(k) && !/Choice/.test(r)) ? 1000 : SETUP.has(k) ? (/Setup/.test(r) ? 900 : 300) : SUPPORT.has(k) ? 500 : 200;
    if (k === 'fakeout') return dbl ? 950 : 400; const stab = mons[3].includes(v[1]) ? 1.5 : 1; return 300 + v[3] * (v[4] > 100 ? 1 : v[4] / 100) * stab; };
  let mv = pool.slice().sort((a, b) => sc(b) - sc(a));
  const pick = [], types = new Set(); let setups = 0, sups = 0;
  for (const n of mv) { if (pick.length >= 4) break; const v = MV[norm(n)], k = norm(n);
    if (v[2] === 0 && SETUP.has(k)) { if (setups) continue; setups++; }
    else if (v[2] === 0) { if (sups >= (/Support/.test(r) ? 3 : 2) && !/protect|detect/.test(k)) continue; sups++; }
    else if (types.has(v[1]) && pool.length > 4 && pick.length < 3) continue;
    if (v[2]) types.add(v[1]); pick.push(n); }
  for (const n of mv) if (pick.length < 4 && !pick.includes(n)) pick.push(n);
  const phys = pick.filter(n => MV[norm(n)][2] === 1).length, spec = pick.filter(n => MV[norm(n)][2] === 2).length;
  const off = phys >= spec ? 'atk' : 'spa', noOff = off === 'atk' ? 'spa' : 'atk', s = mons[4];
  const tr = pick.some(n => norm(n) === 'trickroom') || (s[5] <= 50 && /Bulky|Wallbreaker/.test(r));
  const bulky = /Bulky|Support|AV/.test(r);
  const sp = [0, 0, 0, 0, 0, 0]; let nat;
  if (tr) { sp[0] = 32; sp[ST.indexOf(off)] = 32; sp[s[2] < s[4] ? 2 : 4] = 2; nat = NAT[off].spe; }
  else if (bulky) { sp[0] = 32; const d = s[2] <= s[4] ? 'def' : 'spd'; sp[ST.indexOf(d)] = 32; sp[phys + spec ? ST.indexOf(off) : 5] = 2; nat = phys + spec ? NAT[d][noOff] : NAT[d].atk; }
  else { sp[ST.indexOf(off)] = 32; sp[5] = 32; sp[0] = 2; nat = s[5] >= 95 || /Fast/.test(r) ? NAT.spe[noOff] : NAT[off][noOff]; }
  let it;
  if (D.megastones[m]) it = D.megastones[m];
  else if (/Choice/.test(r)) it = s[5] >= 80 && s[5] <= 110 ? 'Choice Scarf' : off === 'atk' ? 'Choice Band' : 'Choice Specs';
  else if (/AV/.test(r) || (bulky && !pick.some(n => MV[norm(n)][2] === 0))) it = 'Assault Vest';
  else if (/Fast Attacker|Wallbreaker/.test(r)) it = dbl ? 'Life Orb' : s[0] + s[2] + s[4] < 220 ? 'Focus Sash' : 'Life Orb';
  else if (/Setup/.test(r)) it = dbl ? 'Sitrus Berry' : 'Lum Berry';
  else it = dbl ? 'Sitrus Berry' : 'Leftovers';
  const ab = (set.abilities || [])[0] || (AB[mons[5][0]] || [''])[0];
  return {r, mv:pick, ab, it, nat, sp};
}
const sets = {};
for (const [sd, k] of Object.entries(keyOf)) {
  const o = {};
  for (const [fmt, src] of [['s', S1], ['d', S2]]) { const e = src[sd]; if (e) o[fmt] = e.sets.map(x => build(k, x, fmt)); }
  if (o.s || o.d) sets[k] = o;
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
