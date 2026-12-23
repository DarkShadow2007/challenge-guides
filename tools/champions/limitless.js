// Doubles usage and winning teams of the current regulation, from the public tournament data on play.limitlesstcg.com.
// (Showdown's monthly stats only come out after the month: at the start of a regulation they still show the old one.)
// Run before usage.js: node limitless.js <guide data dir> <dl dir>   (regulation and dates: reg.json; the last 28 days of the current regulation)
// "node limitless.js <guide data dir> <dl dir> base" counts the previous regulation instead and saves its usage in baseline.json (once per regulation).
// Reads/writes <dl>/lim/*.json (downloads what is missing) and writes <dl>/lim_stats.json (same shape as pkmn/smogon's stats) + <dl>/lim_teams.json.
// Tournament lists have moves, item, ability and nature but no stat points: those are taken from the Pokémon's most used Showdown spread
// with that nature (<dl>/stats_gen9championsvgc2026.json), else from the nature itself.
const fs = require('fs'), {execFileSync} = require('child_process'), [OUT, DL, MODE] = process.argv.slice(2), BASE = MODE === 'base', LIM = DL + '/lim';
const RG = JSON.parse(fs.readFileSync(__dirname + '/reg.json')), day = d => new Date(d).toISOString().slice(0, 10);
const REG = BASE ? RG.prev : RG.reg, FROM = BASE ? RG.prevFrom : [RG.from, day(Date.now() - 28 * 864e5)].sort()[1], TO = BASE ? RG.prevTo : RG.to || '9999';
const API = 'https://play.limitlesstcg.com/api/tournaments', get = u => JSON.parse(execFileSync('curl', ['-s', '--max-time', '60', u], {maxBuffer:1e9}));
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), keyOf = JSON.parse(fs.readFileSync(__dirname + '/keyof.json')), PS = JSON.parse(fs.readFileSync(DL + '/stats_gen9championsvgc2026.json')).pokemon;
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), MON = {}; for (const m of D.mons) MON[m[0]] = m;
const NAMEOF = {}; for (const [n, k] of Object.entries(keyOf)) if (!NAMEOF[k] || n.length < NAMEOF[k].length) NAMEOF[k] = n;
const BYST = {}; for (const [k, s] of Object.entries(D.megastones)) (BYST[norm(s)] = BYST[norm(s)] || []).push(k);
const MV = {}; for (const v of Object.values(D.moves)) MV[norm(v[0])] = v;
fs.mkdirSync(LIM, {recursive:true});
// special rules, other regulations and in-person lists without teams are left out
const SKIP = /mono|draft|theme|banlist|underdog|off.?meta|random|little|single(?! elim)|bss|roster|1v1/i;
// a name that gives another regulation ("Reg M-C") is out; so is an event whose teams (almost) never have, or in base mode often have, a Pokémon new in the regulation
const LET = REG.slice(-1).toLowerCase(), otherReg = n => { const m = [...n.matchAll(/\breg(?:ulation)?s?\.? ?m-?([a-z])\b/gi)].map(x => x[1].toLowerCase()); return m.length && !m.includes(LET); };
const NEW = new Set(RG.new), hasNew = x => x.decklist.some(m => NEW.has(String(m.id).toLowerCase().replace(/[^a-z0-9]/g, '')));
let T = []; for (let p = 1; p < 30; p++) { const L = get(`${API}?game=VGC&limit=200&page=${p}`); T.push(...L); if (!L.length || L[L.length - 1].date < FROM) break; }
T = [...new Map(T.map(t => [t.id, t])).values()].filter(t => t.date >= FROM && t.date.slice(0, 10) <= TO && t.players >= 8 && !SKIP.test(t.name) && !otherReg(t.name));
const P = {}, wins = []; let odd = 0, W = 0, G = 0, teams = 0, tours = 0, games = 0, last = '';
const inc = (o, k, v) => { if (k) o[k] = (o[k] || 0) + (v || 1); };
// win counts per Pokémon, item, move and pair, kept per player: someone who enters ten events with one team is one source of luck and skill, not ten
const WC = {}, cnt = (key, pl, w, g) => { const c = WC[key] || (WC[key] = {n:0, p:new Map()}); c.n++; const v = c.p.get(pl) || [0, 0]; v[0] += w; v[1] += g; c.p.set(pl, v); };
// [win rate, standard error (clustered by player), teams, games]; minus = the same Pokémon's teams without the item/move/partner
const rate = (key, minus) => {
  const c = WC[key], m = minus && WC[minus]; let P2 = [...c.p.values()], n = c.n;
  if (m) { n = m.n - c.n; P2 = [...m.p].map(([pl, [w, g]]) => { const v = c.p.get(pl) || [0, 0]; return [w - v[0], g - v[1]]; }).filter(v => v[1] > 0); }
  const w = P2.reduce((s, v) => s + v[0], 0), g = P2.reduce((s, v) => s + v[1], 0); if (!g) return null;
  const r = w / g, k = P2.length; return [r, Math.sqrt(P2.reduce((s, v) => s + (v[0] - r * v[1]) ** 2, 0) * (k > 1 ? k / (k - 1) : 1)) / g, n, g];
};
const days = {}, isMega = k => !!MON[k][7];
const spread = (k, nat, mvs) => {
  for (const s of Object.keys(PS).filter(s => keyOf[norm(s)] === k)) { const x = Object.entries(PS[s].spreads || {}).filter(([q]) => q.startsWith(nat + ':')).sort((a, b) => b[1] - a[1])[0]; if (x) return x[0].split(':')[1]; }
  const [ph, sp] = [1, 2].map(c => mvs.filter(n => (MV[norm(n)] || [])[2] === c).length), off = sp > ph ? 3 : 1, s = MON[k][4];
  const up = {Lonely:1, Adamant:1, Naughty:1, Brave:1, Bold:2, Impish:2, Lax:2, Relaxed:2, Modest:3, Mild:3, Rash:3, Quiet:3, Calm:4, Gentle:4, Careful:4, Sassy:4, Timid:5, Hasty:5, Jolly:5, Naive:5}[nat];
  const slow = /Brave|Quiet|Relaxed|Sassy/.test(nat) || (up !== 5 && s[5] < 65), e = [0, 0, 0, 0, 0, 0];
  if (up === 2 || up === 4) { e[0] = 32; e[up] = 32; e[up === 2 ? 4 : 2] = 2; } else if (slow) { e[0] = 32; e[off] = 32; e[s[2] < s[4] ? 2 : 4] = 2; } else { e[0] = 2; e[off] = 32; e[5] = 32; }
  return e.join('/');
};
// download what is missing, four at a time; events of the last two days are read again (they may still have been running)
const need = T.filter(t => { const f = `${LIM}/${t.id}.json`; return !fs.existsSync(f) || fs.statSync(f).mtimeMs < new Date(t.date).getTime() + 2 * 864e5; });
for (let i = 0; i < need.length; i += 40) execFileSync('curl', ['-s', '-Z', '--parallel-max', '4', '--retry', '3', '--max-time', '60', ...need.slice(i, i + 40).flatMap(t => ['-o', `${LIM}/${t.id}.json`, `${API}/${t.id}/standings`])]);
let bad = 0; const out0 = [];
for (const t of T) {
  const f = `${LIM}/${t.id}.json`; let J; try { J = JSON.parse(fs.readFileSync(f)); } catch (e) { bad++; fs.rmSync(f, {force:true}); continue; }
  const L = (Array.isArray(J) ? J : []).filter(x => (x.decklist || []).length === 6); if (!L.length) continue;
  const nw = L.filter(hasNew).length / L.length; if (L.length >= 12 && (BASE ? nw > .2 : nw < .2)) { out0.push(t.name + ' ' + Math.round(nw * 100) + '%'); continue; }
  tours++; if (t.date > last) last = t.date;
  for (const x of L) {
    const mons = x.decklist.map(m => {
      let k = keyOf[norm(m.id)] || (norm(m.id) === 'floette' ? keyOf.floetteeternal : null); if (!k) return null;
      const g = (BYST[norm(m.item || '')] || []).filter(q => MON[q][2] === MON[k][2]); if (g.length) k = g.find(q => ((D.base || {})[q] || q.replace(/-.*/, '-0')) === k) || g[0];
      return {k, id:NAMEOF[k].replace(/mega([xyz]?)$/, (z, l) => isMega(k) ? '-Mega' + (l ? '-' + l : '') : z), m};
    });
    if (mons.some(m => !m) || new Set(mons.map(m => m.id)).size < 6) { odd++; continue; }
    teams++; const r = x.record || {}, wn = r.wins || 0, gm = wn + (r.losses || 0) + (r.ties || 0), dy = t.date.slice(0, 10); W += wn; G += gm; days[dy] = (days[dy] || 0) + 1; games += ((r.wins || 0) + (r.losses || 0) + (r.ties || 0)) / 2;
    const who = String(x.player || x.name).toLowerCase(); cnt('all', who, wn, gm);
    for (const {id, m} of mons) { cnt(id, who, wn, gm); if (m.item) cnt(id + '|i|' + m.item, who, wn, gm); for (const a of new Set(m.attacks || [])) cnt(id + '|m|' + a, who, wn, gm); for (const o of mons) if (o.id !== id) cnt(id + '|p|' + o.id, who, wn, gm); }
    for (const {k, id, m} of mons) {
      const p = P[id] = P[id] || {c:0, items:{}, abilities:{}, moves:{}, spreads:{}, teammates:{}, sets:{}, w:0, g:0, days:{}}; p.c++; inc(p.sets, [m.item || '', m.ability || '', m.nature || '', (m.attacks || []).slice().sort().join(',')].join('|')); p.w += wn; p.g += gm; inc(p.days, dy);
      inc(p.items, m.item); inc(p.abilities, m.ability); (m.attacks || []).forEach(a => inc(p.moves, a)); if (m.nature) inc(p.spreads, m.nature + ':' + spread(k, m.nature, m.attacks || []));
      for (const o of mons) if (o.id !== id) inc(p.teammates, o.id);
    }
    if (x.placing >= 1 && x.placing <= 4) wins.push({pl:x.placing, n:t.players, date:t.date.slice(0, 10), tour:t.name, by:x.name, rec:[r.wins || 0, r.losses || 0], ids:mons.map(m => m.k),
      data:mons.map(({k, m}) => ({species:NAMEOF[k], item:m.item, ability:m.ability, nature:m.nature, moves:m.attacks, evs:Object.fromEntries(spread(k, m.nature, m.attacks || []).split('/').map((v, i) => [['hp', 'atk', 'def', 'spa', 'spd', 'spe'][i], +v]))}))});
  }
}
const out = {}; for (const [id, p] of Object.entries(P)) { const sh = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v / p.c])); out[id] = {usage:{weighted:p.c / teams}, items:sh(p.items), abilities:sh(p.abilities), moves:sh(p.moves), spreads:sh(p.spreads), teammates:sh(p.teammates), sets:p.sets, win:rate(id)}; }
// what wins with a Pokémon: its items, moves and partners, each against its other teams (both sides at least 40 teams)
if (!BASE) for (const key of Object.keys(WC)) { const [id, t, x] = key.split('|'); if (!t || WC[key].n < 40 || WC[id].n < 100) continue; const a = rate(key), b = WC[id].n - WC[key].n >= 40 ? rate(key, id) : null; if (a) (out[id].wd = out[id].wd || {i:[], m:[], p:[]})[t].push([x, ...a, ...(b ? b.slice(0, 2) : [null, null])]); }
// the last 7 days against the 7 days before (counted from the newest tournament day), when the regulation is old enough
const d0 = n => day(new Date(last.slice(0, 10)).getTime() - n * 864e5), inW = (o, a, b) => Object.entries(o).reduce((s, [d, n]) => s + (d >= d0(a) && d <= d0(b) ? n : 0), 0);
const week = d0(13) >= FROM ? {from:d0(6), to:d0(0), n:[inW(days, 6, 0), inW(days, 13, 7)], u:Object.fromEntries(Object.entries(P).map(([id, p]) => [id, [inW(p.days, 6, 0), inW(p.days, 13, 7)]]))} : null;
if (!BASE) fs.writeFileSync(DL + '/lim_stats.json', JSON.stringify({battles:Math.round(games), teams, tours, from:FROM, to:last.slice(0, 10), reg:REG, win:[W, G], week, pokemon:out}));
if (bad > T.length * .1) { console.error(`too many failed downloads: ${bad} of ${T.length}`); process.exit(1); }
if (BASE) { // usage of the previous regulation, for the "rising and falling" list
  const f = __dirname + '/baseline.json', B = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
  B.d = {reg:REG, src:'lim', from:FROM, to:last.slice(0, 10), teams, tours, u:Object.fromEntries(Object.entries(P).map(([id, p]) => [keyOf[norm(id)], Math.round(p.c / teams * 1000) / 10]).filter(x => x[0] && x[1] >= .1).sort((a, b) => b[1] - a[1]))};
  fs.writeFileSync(f, JSON.stringify(B)); console.log('baseline', REG, tours, 'tournaments', teams, 'teams', odd, 'odd', FROM, last.slice(0, 10), 'left out:', out0.join(', ')); process.exit(0);
}
// winning teams: the biggest events first, no two teams with more than four Pokémon in common
wins.sort((a, b) => a.pl - b.pl || b.n - a.n); const pick = [];
const clean = s => s.replace(/\|.*$/, '').replace(/\[[^\]]*\]|\([^)]*\$[^)]*\)|[$€£]\s?\d.*$|\d+\s?[€$£].*$|\bPrize.*$/gi, '').replace(/[^\p{L}\p{N} #&'’:.\/\-+]/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^(.{0,40})(?:\s.*)?$/, '$1').replace(/[\s\-+:&]+$/, '').slice(0, 48);
for (const w of wins) { if (pick.length >= 14) break; if (w.pl > 2 || w.n < 64 || pick.some(o => o.ids.filter(k => w.ids.includes(k)).length > 4)) continue; pick.push(w); }
const bare = L => JSON.stringify(L.map(({ids, tour, ...o}) => Object.assign(o, {tour:clean(tour)})));
fs.writeFileSync(DL + '/lim_teams.json', bare(pick));
// every top 4 team of events with 32+ players and the winners of events with 16+, for the searchable list
fs.writeFileSync(DL + '/lim_top.json', bare(wins.filter(w => w.n >= 32 || (w.pl === 1 && w.n >= 16)).slice(0, 500)));
if (out0.length) console.log('left out (other rules):', out0.join(', '));
console.log(tours, 'tournaments', teams, 'teams', odd, 'odd', Math.round(games), 'games', FROM, last.slice(0, 10));
console.log(Object.entries(out).sort((a, b) => b[1].usage.weighted - a[1].usage.weighted).slice(0, 30).map(([k, p]) => k + ' ' + (p.usage.weighted * 100).toFixed(1)).join(', '));
for (const w of pick) console.log(w.pl, w.n, w.date, clean(w.tour), '|', w.by, w.rec.join('-'), '|', w.ids.map(k => MON[k][1]).join(', '));
