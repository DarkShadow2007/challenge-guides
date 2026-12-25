/* Pokémon Legends: Arceus. Order and teams: Serebii's mission pages (pla.json), the moves of the noble Pokémon: its page "Noble Pokémon" */
const S = require('./lib.js');
const N = (id, n, lv, at, mv) => ({id, kind: 'noble', at, name: n, team: [{n: n + (n === 'Kleavor' ? '' : '-Hisui'), lv, stats: '', mv}]});
const t = (id, at, name, from) => ({id, kind: 'other', at, name, from});
const OF = 'Obsidian Fieldlands', CM = 'Crimson Mirelands', CC = 'Cobalt Coastlands', CH = 'Coronet Highlands', AI = 'Alabaster Icelands', J = 'Jubilife Village', TS = 'Temple of Sinnoh', PB = 'Prelude Beach', AR = 'Akari / Rei';
module.exports = S('pla', () => [
  PB, J, t('v1', J, 'Volo', 'volo#0'), OF, t('w1', OF, 'Mai', 'arequestfrommai#0'), t('ak1', J, AR, 'jubilife#6'), t('w2', OF, 'Lian', 'thefrenzyofthelordofthewoods#0'), t('i1', OF, 'Irida', 'thefrenzyofthelordofthewoods#1'), N('n1', 'Kleavor', 18, OF, ['Aerial Ace', 'Double Hit', 'Stealth Rock', 'Air Slash']),
  t('ak2', J, AR, 'jubilife#1'), CM, t('v2', CM, 'Volo', 'volo#1'), t('m1', CM, 'Coin', "arezu'spredicament#0"), N('n2', 'Lilligant', 30, CM, ['Stun Spore', 'Poison Powder', 'Energy Ball', 'Rock Smash']),
  t('i2', J, 'Irida', 'thelordlessisland#0'), CC, t('m2', CC, 'Charm, Clover & Coin', ['thelordlessisland#1', 'thelordlessisland#2', 'thelordlessisland#3']), N('n3', 'Arcanine', 36, CC, ['Fire Fang', 'Rock Slide', 'Raging Fury', 'Crunch']),
  t('a1', J, 'Adaman', 'scalingperilousheights#0'), CH, t('w3', CH, 'Ingo', 'scalingperilousheights#1'), t('w4', CH, 'Melli', 'scalingperilousheights#2'), N('n4', 'Electrode', 46, CH, ['Thunder Wave', 'Energy Ball', 'Thunderbolt', 'Thunder']),
  t('ak3', J, AR, 'jubilife#4'), AI, t('w5', AI, 'Gaeric', 'theslumberinglordofthetundra#0'), t('w6', AI, 'Sabi', 'theslumberinglordofthetundra#1'), N('n5', 'Avalugg', 56, AI, ['Earth Power', 'Mountain Gale', 'Blizzard', 'Double-Edge']),
  TS, t('k1', TS, 'Kamado', 'atopmountcoronet#0'), t('m3', CH, 'Charm', 'thecounterpart#0'),
  {id: 'dp', kind: 'legend', at: TS, name: 'Dialga & Palkia', team: [{n: 'Dialga', lv: 65, stats: '', mv: ['Earth Power', 'Iron Tail', 'Flash Cannon', 'Roar of Time']}, {n: 'Palkia', lv: 65, stats: '', mv: ['Earth Power', 'Aqua Tail', 'Hydro Pump', 'Spacial Rend']}]},
  t('s1', J, 'Bren', 'jubilife#10'), t('s2', J, 'Wenton', 'jubilife#9'), t('s3', J, 'Zisu', 'jubilife#11'), t('ak4', J, AR, 'jubilife#12'), t('b1', J, 'Beni', 'jubilife#15'), t('k2', PB, 'Kamado', 'theplateofpreludebeach#0'), t('w7', J, 'Ingo', 'jubilife#16'), t('w8', J, 'Ingo', 'jubilife#17'),
  t('v3', TS, 'Volo', 'seekingtheremainingplates#0'), {id: 'gi', kind: 'legend', at: TS, name: 'Giratina', from: 'seekingtheremainingplates#1'}, {id: 'ar', kind: 'legend', at: TS, name: 'Arceus', team: [{n: 'Arceus', lv: 75, stats: '', mv: ['Judgment']}]}]);
