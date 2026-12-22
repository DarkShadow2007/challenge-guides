// Doubles usage and winning teams of the current regulation, from the public tournament data on play.limitlesstcg.com.
// (Showdown's monthly stats only come out after the month: at the start of a regulation they still show the old one.)
// Run before usage.js: node limitless.js <guide data dir> <dl dir> <first day of the regulation, YYYY-MM-DD> <name, e.g. "Reg M-D">
// Reads/writes <dl>/lim/*.json (downloads what is missing) and writes <dl>/lim_stats.json (same shape as pkmn/smogon's stats) + <dl>/lim_teams.json.
// Tournament lists have moves, item, ability and nature but no stat points: those are taken from the Pokémon's most used Showdown spread
// with that nature (<dl>/stats_gen9championsvgc2026.json), else from the nature itself.
const fs = require('fs'), {execFileSync} = require('child_process'), [OUT, DL, FROM, REG] = process.argv.slice(2), LIM = DL + '/lim';
const API = 'https://play.limitlesstcg.com/api/tournaments', get = u => JSON.parse(execFileSync('curl', ['-s', '--max-time', '60', u], {maxBuffer:1e9}));
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), keyOf = JSON.parse(fs.readFileSync(__dirname + '/keyof.json')), PS = JSON.parse(fs.readFileSync(DL + '/stats_gen9championsvgc2026.json')).pokemon;
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), MON = {}; for (const m of D.mons) MON[m[0]] = m;
const NAMEOF = {}; for (const [n, k] of Object.entries(keyOf)) if (!NAMEOF[k] || n.length < NAMEOF[k].length) NAMEOF[k] = n;
const BYST = {}; for (const [k, s] of Object.entries(D.megastones)) (BYST[norm(s)] = BYST[norm(s)] || []).push(k);
const MV = {}; for (const v of Object.values(D.moves)) MV[norm(v[0])] = v;
fs.mkdirSync(LIM, {recursive:true});
// special rules, other regulations and in-person lists without teams are left out
const SKIP = /mono|draft|theme|banlist|underdog|random|little|single|bss|roster|reg\.? ?m-?[abc]\b|1v1/i;
let T = []; for (let p = 1; p < 20; p++) { const L = get(`${API}?game=VGC&limit=200&page=${p}`); T.push(...L); if (!L.length || L[L.length - 1].date < FROM) break; }
T = [...new Map(T.map(t => [t.id, t])).values()].filter(t => t.date >= FROM && t.players >= 8 && !SKIP.test(t.name));
const P = {}, wins = []; let teams = 0, tours = 0, games = 0, last = '';
const inc = (o, k, v) => { if (k) o[k] = (o[k] || 0) + (v || 1); };
const isMega = k => !!MON[k][7];
const spread = (k, nat, mvs) => {
  for (const s of Object.keys(PS).filter(s => keyOf[norm(s)] === k)) { const x = Object.entries(PS[s].spreads || {}).filter(([q]) => q.startsWith(nat + ':')).sort((a, b) => b[1] - a[1])[0]; if (x) return x[0].split(':')[1]; }
  const [ph, sp] = [1, 2].map(c => mvs.filter(n => (MV[norm(n)] || [])[2] === c).length), off = sp > ph ? 3 : 1, s = MON[k][4];
  const up = {Lonely:1, Adamant:1, Naughty:1, Brave:1, Bold:2, Impish:2, Lax:2, Relaxed:2, Modest:3, Mild:3, Rash:3, Quiet:3, Calm:4, Gentle:4, Careful:4, Sassy:4, Timid:5, Hasty:5, Jolly:5, Naive:5}[nat];
  const slow = /Brave|Quiet|Relaxed|Sassy/.test(nat) || (up !== 5 && s[5] < 65), e = [0, 0, 0, 0, 0, 0];
  if (up === 2 || up === 4) { e[0] = 32; e[up] = 32; e[up === 2 ? 4 : 2] = 2; } else if (slow) { e[0] = 32; e[off] = 32; e[s[2] < s[4] ? 2 : 4] = 2; } else { e[0] = 2; e[off] = 32; e[5] = 32; }
  return e.join('/');
};
for (const t of T) {
  const f = `${LIM}/${t.id}.json`; if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(get(`${API}/${t.id}/standings`)));
  const L = JSON.parse(fs.readFileSync(f)).filter(x => (x.decklist || []).length === 6); if (!L.length) continue;
  tours++; if (t.date > last) last = t.date;
  for (const x of L) {
    const mons = x.decklist.map(m => {
      let k = keyOf[norm(m.id)] || (norm(m.id) === 'floette' ? keyOf.floetteeternal : null); if (!k) return null;
      const g = (BYST[norm(m.item || '')] || []).filter(q => MON[q][2] === MON[k][2]); if (g.length) k = g.find(q => ((D.base || {})[q] || q.replace(/-.*/, '-0')) === k) || g[0];
      return {k, id:NAMEOF[k].replace(/mega([xyz]?)$/, (z, l) => isMega(k) ? '-Mega' + (l ? '-' + l : '') : z), m};
    });
    if (mons.some(m => !m) || new Set(mons.map(m => m.id)).size < 6) continue;
    teams++; const r = x.record || {}; games += ((r.wins || 0) + (r.losses || 0) + (r.ties || 0)) / 2;
    for (const {k, id, m} of mons) {
      const p = P[id] = P[id] || {c:0, items:{}, abilities:{}, moves:{}, spreads:{}, teammates:{}}; p.c++;
      inc(p.items, m.item); inc(p.abilities, m.ability); (m.attacks || []).forEach(a => inc(p.moves, a)); if (m.nature) inc(p.spreads, m.nature + ':' + spread(k, m.nature, m.attacks || []));
      for (const o of mons) if (o.id !== id) inc(p.teammates, o.id);
    }
    if (x.placing === 1 || x.placing === 2) wins.push({pl:x.placing, n:t.players, date:t.date.slice(0, 10), tour:t.name, by:x.name, rec:[r.wins || 0, r.losses || 0], ids:mons.map(m => m.k),
      data:mons.map(({k, m}) => ({species:NAMEOF[k], item:m.item, ability:m.ability, nature:m.nature, moves:m.attacks, evs:Object.fromEntries(spread(k, m.nature, m.attacks || []).split('/').map((v, i) => [['hp', 'atk', 'def', 'spa', 'spd', 'spe'][i], +v]))}))});
  }
}
const out = {}; for (const [id, p] of Object.entries(P)) { const sh = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v / p.c])); out[id] = {usage:{weighted:p.c / teams}, items:sh(p.items), abilities:sh(p.abilities), moves:sh(p.moves), spreads:sh(p.spreads), teammates:sh(p.teammates)}; }
fs.writeFileSync(DL + '/lim_stats.json', JSON.stringify({battles:Math.round(games), teams, tours, from:FROM, to:last.slice(0, 10), reg:REG, pokemon:out}));
// winning teams: the biggest events first, no two teams with more than four Pokémon in common
wins.sort((a, b) => a.pl - b.pl || b.n - a.n); const pick = [];
const clean = s => s.replace(/\|.*$/, '').replace(/\[[^\]]*\]|\([^)]*\$[^)]*\)|[$€£]\s?\d.*$|\d+\s?[€$£].*$|\bPrize.*$/gi, '').replace(/[^\p{L}\p{N} #&'’:.\/\-+]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
for (const w of wins) { if (pick.length >= 14) break; if (w.n < 64 || pick.some(o => o.ids.filter(k => w.ids.includes(k)).length > 4)) continue; pick.push(w); }
fs.writeFileSync(DL + '/lim_teams.json', JSON.stringify(pick.map(({ids, tour, ...o}) => Object.assign(o, {tour:clean(tour)}))));
console.log(tours, 'tournaments', teams, 'teams', Math.round(games), 'games', FROM, last.slice(0, 10));
console.log(Object.entries(out).sort((a, b) => b[1].usage.weighted - a[1].usage.weighted).slice(0, 30).map(([k, p]) => k + ' ' + (p.usage.weighted * 100).toFixed(1)).join(', '));
for (const w of pick) console.log(w.pl, w.n, w.date, clean(w.tour), '|', w.by, w.rec.join('-'), '|', w.ids.map(k => MON[k][1]).join(', '));
