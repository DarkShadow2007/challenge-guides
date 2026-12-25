/* Scarlet / Violet after the story: the AI professor and the DLC battles (teams from sv-dlc.json, made with teams_sx.py; the DLC teams are the ones people have once the story is done).
   Returns [{id, name, c: class, at: place, double, team}], in the order of their levels */
const fs = require('fs'), path = require('path');
module.exports = V => {
  const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'sv-dlc.json'), 'utf8')), L = [];
  /* these trainers terastallize their last Pokémon only */
  const team = (f, st) => { const [p, n] = f.split('#'), t = T[p][+n].team; return t.map((x, i) => ({n: x.n, lv: x.lv, stats: '', mv: x.mv, ab: x.ab, it: /^No Item/i.test(x.it || '') ? '' : x.it || '', st: st || '', tera: i === t.length - 1 ? x.tera || '' : ''})); };
  const add = (name, c, at, from, o = {}) => L.push(Object.assign({id: 'x' + L.length, name, c, at, team: typeof from === 'string' ? team(from) : Object.entries(from).flatMap(([st, f]) => team(f, st))}, o));
  const E = 'BB League Elite Four', P = 'Pokémon Trainer', k = 'kitakamimaskfestival#', m = 'mochimayhem#', b = 'blueberryelitefour#';
  if (V.id === 'scarlet') add('Sada', 'AI Professor', 'Zero Lab', 'thewayhome#0'); else add('Turo', 'AI Professor', 'Zero Lab', 'thewayhome#1');
  add('Carmine', P, 'Mossui Town', k + 1); add('Kieran', P, 'Mossui Town', k + 3); add('Kieran', P, 'Dreaded Den', k + 5); add('Carmine', P, 'Mossui Town', k + 7); add('Kieran', P, 'Paradise Barrens', k + 9); add('Kieran', P, 'Loyalty Plaza', k + 11); add('Kieran', P, 'Dreaded Den', k + 13); add('Carmine', P, 'Loyalty Plaza', k + 15);
  add('Crispin', E, 'Savanna Biome', b + 1, {double: 1}); add('Amarys', E, 'Canyon Biome', b + 0, {double: 1}); add('Lacey', E, 'Coastal Biome', b + 3, {double: 1}); add('Drayton', E, 'Polar Biome', b + 2, {double: 1}); add('Kieran', 'BB League Champion', 'Blueberry Academy', b + 4, {double: 1});
  add('Arven', P, 'Mossui Town', m + 4); add('Penny', P, 'Mossui Town', m + 5); add('Nemona', P, 'Loyalty Plaza', {grass: m + 8, fire: m + 6, water: m + 7});
  return L;
};
