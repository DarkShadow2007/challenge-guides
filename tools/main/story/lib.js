/* Games without a list in nuzlocke.data: the order of the story by hand, the teams from <id>.json (teams_sb.py, saved Serebii pages).
   L = ['Place', …, {id, kind, at: place, from: 'page#n' or ['page#n', 'page#m' …] (several = one battle against all of them), name, double, note}] */
const fs = require('fs'), path = require('path');
module.exports = (id, L) => {
  const T = JSON.parse(fs.readFileSync(path.join(__dirname, id + '.json'), 'utf8'));
  const list = V => (typeof L === 'function' ? L(V) : L).flat();
  const team = f => { const [p, n] = f.split('#'), b = T[p] && T[p][+n]; if (!b) throw new Error(id + ': no battle ' + f); return b.team.map(p => ({n: p.n, lv: p.lv, stats: '', mv: (p.mv || []).filter(x => !/^(Location|Encounter|Let's Go,|Gym \d|Game Names|Pok.mon Trainer|Team )/.test(x)), ab: p.ab || '', it: /^No Item/i.test(p.it || '') ? '' : p.it || '', st: '', tera: p.tera || ''})); };
  return {routes: V => list(V).map(x => typeof x === 'string' ? {area: x, mons: []} : {boss: x.id, place: x.at, kind: x.kind || 'other', name: x.name}),
    league: V => Object.fromEntries(list(V).filter(x => typeof x !== 'string').map(x => [x.id, {id: x.id, name: x.name, spec: '', note: '', team: x.team || (x.st ? Object.entries(x.st).flatMap(([f, st]) => team(f).map(p => Object.assign(p, {st}))) : [].concat(x.from).flatMap(team)), opt: x.double ? {double: 1} : {}}])), T};
};
