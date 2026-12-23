// Adds Showdown usage data to the Champions guide's sets.json (run after sets.js):
//  - a "Most used" set per Pokémon and format (top ability, item, spread and four moves),
//  - usage teams built from the most used Pokémon and their most common teammates,
//  - sample teams: winning tournament teams (doubles, from limitless.js) and teams shared on Smogon (singles),
//  - a usage list (share of teams, lead share) for the Pokédex and speed tiers.
// Source: github.com/pkmn/smogon data/stats + data/teams (Showdown usage stats).
// Doubles use <dl>/lim_stats.json + lim_teams.json (limitless.js) when they are there: real tournaments of the current regulation.
// Which regulation Showdown's monthly stats are from is read off the data: the current one (reg.json) once its new Pokémon are in there.
// "node usage.js <out dir> <dl dir> base" only saves the singles usage in baseline.json (the previous regulation, once per regulation).
// UDATE=YYYY-MM-DD node usage.js <out dir> <dl dir>
const fs = require('fs'), OUT = process.argv[2], DL = process.argv[3];
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), keyOf = JSON.parse(fs.readFileSync(__dirname + '/keyof.json'));
const SJ = JSON.parse(fs.readFileSync(OUT + '/sets.json'));
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const MVN = {}; for (const [id, v] of Object.entries(D.moves)) MVN[norm(v[0])] = [+id, v];
const MON = {}; for (const m of D.mons) MON[m[0]] = m;
const ABN = {}; for (const [id, v] of Object.entries(D.abilities)) ABN[norm(v[0])] = [+id, v[0]];
const ITN = {}; for (const n of Object.keys(D.items)) ITN[norm(n)] = n;
const STONE = D.megastones, BYSTONE = {}; for (const [k, s] of Object.entries(STONE)) BYSTONE[norm(s)] = k;
const baseKey = k => { const m = MON[k]; if (!m[7]) return k; if ((D.base || {})[k]) return D.base[k]; const b = D.mons.find(x => x[2] === m[2] && !x[7] && x[0].endsWith('-0')) || D.mons.find(x => x[2] === m[2] && !x[7]); return b ? b[0] : k; };
const learns = (k, mv) => { const L = new Set([...(MON[k][8] || []), ...(MON[baseKey(k)][8] || [])]); return L.has(mv); };
const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
const WX = {'Charizard-Mega-Y':'sun', Torkoal:'sun', Ninetales:'sun', Pelipper:'rain', Politoed:'rain', Tyranitar:'sand', 'Tyranitar-Mega':'sand', Hippowdon:'sand', 'Abomasnow-Mega':'snow', Abomasnow:'snow', 'Ninetales-Alola':'snow'};
const WXN = Object.fromEntries(Object.entries(WX).map(([k, v]) => [norm(k), v])), wxOf = c => WXN[norm(c)];
const LIMS = fs.existsSync(DL + '/lim_stats.json') ? JSON.parse(fs.readFileSync(DL + '/lim_stats.json')) : null;
const RG = JSON.parse(fs.readFileSync(__dirname + '/reg.json')), NEW = new Set(RG.new), BF = __dirname + '/baseline.json';
// a monthly file counts as the current regulation when its new Pokémon make up a real share of the teams
const regOf = P => Object.entries(P).reduce((s, [k, p]) => s + (NEW.has(norm(k)) ? p.usage.weighted : 0), 0) > .15 ? RG.reg : RG.prev;
const pct = v => Math.round(v * 1000) / 10;
if (process.argv[4] === 'base') {
  const J = JSON.parse(fs.readFileSync(DL + '/stats_gen9championsbattlestadiumsingles.json')), reg = regOf(J.pokemon), B = fs.existsSync(BF) ? JSON.parse(fs.readFileSync(BF)) : {};
  if (reg !== RG.prev) throw new Error('the singles stats are already from ' + reg + ', not ' + RG.prev);
  B.s = {reg, src:'ps', battles:J.battles, u:Object.fromEntries(Object.entries(J.pokemon).map(([k, p]) => [keyOf[norm(k)], pct(p.usage.weighted)]).filter(x => x[0] && MON[x[0]] && x[1] >= .1).sort((a, b) => b[1] - a[1]))};
  fs.writeFileSync(BF, JSON.stringify(B)); console.log('baseline singles', reg, J.battles, Object.keys(B.s.u).length); process.exit(0);
}
const SP = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

// can this item do its job with these moves? (no status moves with an Assault Vest, no Protect or setup when locked by a Choice item, ...)
const LOCKBAD = new Set('protect detect spikyshield kingsshield banefulbunker silktrap burningbulwark endure swordsdance dragondance nastyplot calmmind quiverdance bulkup shellsmash irondefense agility rockpolish coil curse bellydrum substitute rest'.split(' '));
function fits(it, mv, strict) { // strict: the moves were not seen together, only in separate lists
  const stt = mv.filter(n => MVN[norm(n)][1][2] === 0).map(norm), trick = stt.some(n => n === 'trick' || n === 'switcheroo');
  if (new Set(mv).size < mv.length) return false; // typo on the sheet
  if (it === 'Assault Vest') return !stt.length;
  if (/^Choice /.test(it)) return !stt.some(n => LOCKBAD.has(n)) && stt.length <= (strict ? stt.filter(n => /^(trick|switcheroo|partingshot)$/.test(n)).length : trick ? 2 : 1);
  if (strict && it === 'Focus Sash' && stt.some(n => /^(recover|roost|slackoff|softboiled|moonlight|synthesis|morningsun|milkdrink|strengthsap|wish|rest)$/.test(n))) return false;
  if (strict && stt.includes('rest') && !stt.includes('sleeptalk') && !/^(Lum|Chesto) Berry$/.test(it)) return false;
  if (it === 'Light Clay') return stt.some(n => n === 'reflect' || n === 'lightscreen' || n === 'auroraveil');
  return true;
}
// a spread that doesn't lower the attack stat most of its moves use
const LOWS = {Bold:1, Modest:1, Calm:1, Timid:1, Adamant:2, Impish:2, Careful:2, Jolly:2};
const natOk = (n, mv) => { const c = [0, 0, 0]; mv.forEach(x => { const v = MVN[norm(x)][1]; if (v[3] >= 40 && !['bodypress', 'foulplay', 'fakeout'].includes(norm(x))) c[v[2]]++; }); return !LOWS[n] || c[LOWS[n]] <= c[3 - LOWS[n]]; };
function usageSet(k, p, stats, used) {
  const bk = baseKey(k), mega = bk !== k;
  // ability: for a Mega, the base form's ability (it changes when it Mega Evolves)
  let ab;
  if (mega) { const bs = stats[Object.keys(stats).find(s => keyOf[norm(s)] === bk)] || stats[Object.keys(stats).find(s => keyOf[norm(s)] === bk.replace(/-.*/, '-0'))]; const okA = MON[bk][5].map(i => D.abilities[i][0]);
    ab = (bs && top(bs.abilities).map(x => x[0]).find(a => okA.includes(a))) || okA[0]; }
  else { const okA = MON[k][5].map(i => D.abilities[i][0]); ab = top(p.abilities).map(x => x[0]).find(a => okA.includes(a)) || okA[0]; }
  const its = top(p.items).map(x => ITN[norm(x[0])]).filter(Boolean);
  const all = top(p.moves).map(x => [MVN[norm(x[0])], x[1]]).filter(x => x[0] && learns(k, x[0][0])).map(x => [x[0][1][0], x[1]]), free = x => !(used && used.has(x)) && D.items[x][1] !== 1;
  let it = mega ? STONE[k] : (its.find(free) || its[0] || ''), mv = all.slice(0, 4).map(x => x[0]), nt = '';
  if (p.sets) { // whole sets as really played (tournaments): the one whose item, ability, nature and moves are all common
    const sh = (o, n) => Math.log((o[n] || 0) + 1e-4), best = Object.keys(p.sets).map(q => { const [i, a, n, m] = q.split('|'), M = m.split(','), item = ITN[norm(i)] || ''; if (M.length !== 4 || !item || (mega ? item !== STONE[k] : !free(item)) || (!mega && norm(a) !== norm(ab)) || M.some(x => !MVN[norm(x)] || !learns(k, MVN[norm(x)][0]))) return null; const mv = M.map(x => MVN[norm(x)][1][0]); return fits(item, mv) ? {item, n, mv:mv.sort((x, y) => all.findIndex(z => z[0] === x) - all.findIndex(z => z[0] === y)), v:sh(p.items, i) + (n ? sh(p.nat = p.nat || top(p.spreads).reduce((o, [s, v]) => { const q = s.split(':')[0]; o[q] = (o[q] || 0) + v; return o; }, {}), n) : -9) + M.reduce((t, x) => t + sh(p.moves, x), 0)} : null; }).filter(Boolean).sort((a, b) => b.v - a.v)[0];
    if (best) { it = best.item; mv = best.mv; nt = best.n; }
  } else if (!mega) { // only separate lists: the item and moves that go together and are used most
    let bv = -1e9; for (const x of its.filter(free).slice(0, 8)) { const m = []; for (const [n] of all) if (m.length < 4 && (x === 'Light Clay' || fits(x, [...m, n], true))) m.push(n); if (m.length < Math.min(4, all.length) || !fits(x, m, true)) continue; const v = Math.log(top(p.items).find(y => ITN[norm(y[0])] === x)[1]) + m.reduce((t, n) => t + Math.log(all.find(y => y[0] === n)[1]), 0); if (v > bv) { bv = v; it = x; mv = m; } }
  }
  const SPR = top(p.spreads), sp0 = (nt && SPR.find(x => x[0].split(':')[0] === nt)) || SPR.find(x => natOk(x[0].split(':')[0], mv)) || SPR[0]; let nat = 'Hardy', sp = [0, 0, 0, 0, 0, 0];
  if (sp0) { const [n, v] = sp0[0].split(':'); nat = n; sp = v.split('/').map(Number).map(x => Math.min(32, x)); }
  return {r:'usage', mv, ab, it, nat, sp, u:Math.round(p.usage.weighted * 1000) / 10};
}

const usage = {}, teams = {}, REGS = {};
const BASEL = fs.existsSync(BF) ? JSON.parse(fs.readFileSync(BF)) : {};
for (const [fmt, file] of [['d', 'stats_gen9championsvgc2026.json'], ['s', 'stats_gen9championsbattlestadiumsingles.json']]) {
  const J = fmt === 'd' && LIMS ? LIMS : JSON.parse(fs.readFileSync(DL + '/' + file)), P = J.pokemon;
  const list = Object.entries(P).filter(([s]) => keyOf[norm(s)] && MON[keyOf[norm(s)]]).sort((a, b) => b[1].usage.weighted - a[1].usage.weighted);
  usage[fmt] = {n:J.battles, top:list.slice(0, 100).map(([s, p]) => [keyOf[norm(s)], Math.round(p.usage.weighted * 1000) / 10, p.lead ? Math.round((p.lead.weighted || 0) * 1000) / 10 : null])};
  // rising and falling since the previous regulation (only when both sides were counted the same way)
  const src = J === LIMS ? 'lim' : 'ps', B = BASEL[fmt]; REGS[fmt] = src === 'lim' ? LIMS.reg : regOf(P);
  if (B && B.src === src && B.reg !== REGS[fmt]) {
    const now = Object.fromEntries(list.map(([s, p]) => [keyOf[norm(s)], pct(p.usage.weighted)])), isNew = k => NEW.has(norm(MON[k][1])) || (!(k in B.u) && [...NEW].some(n => keyOf[n] === k));
    const ks = [...new Set([...Object.keys(now), ...Object.keys(B.u)])].filter(k => MON[k]), row = k => [k, now[k] || 0, B.u[k] || 0], ch = ks.filter(k => !isNew(k)).map(row).filter(r => Math.abs(r[1] - r[2]) >= 1).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
    for (const r of usage[fmt].top) r.push(isNew(r[0]) ? null : B.u[r[0]] || 0); // the share before, for the Pokédex entry
    usage[fmt].ch = {reg:B.reg, nw:ks.filter(k => isNew(k) && now[k] >= 1).map(row).sort((a, b) => b[1] - a[1]).slice(0, 8).map(r => r.slice(0, 2)), up:ch.filter(r => r[1] > r[2]).slice(0, 8), dn:ch.filter(r => r[1] < r[2]).reverse().slice(0, 8)};
  }
  // win rate: won games of the teams with a Pokémon (at least 100 teams), 1/-1 when it is above/below the average beyond luck
  if (J.win) {
    const avg = J.win[0] / J.win[1]; usage[fmt].wr = {avg:pct(avg), m:{}};
    for (const [s, p] of list) if (p.win && p.win[2] >= 100) { const [r, se] = p.win; usage[fmt].wr.m[keyOf[norm(s)]] = [pct(r), Math.abs(r - avg) > 2 * se ? Math.sign(r - avg) : 0]; }
    // what wins with it: [name or key, % of its teams, win rate, 1/-1 when better/worse than its teams without it beyond luck, teams]
    // partners are ordered by win rate, pulled towards the Pokémon's own rate when there are few games
    const wd = usage[fmt].wd = {}, sg = x => x[5] == null ? 0 : Math.abs(x[1] - x[5]) > 2.5 * Math.hypot(x[2], x[6]) ? Math.sign(x[1] - x[5]) : 0;
    const shr = (r, g, to) => (r * g + to * 400) / (g + 400), best = [];
    for (const [s, p] of list) { if (!p.wd) continue; const k = keyOf[norm(s)], own = p.win[0], n = p.win[2], row = (nm, x) => [nm, Math.round(x[3] / n * 100), pct(x[1]), sg(x), x[3]];
      wd[k] = {i:p.wd.i.filter(x => ITN[norm(x[0])] && ITN[norm(x[0])] !== STONE[k]).sort((a, b) => b[3] - a[3]).slice(0, 6).map(x => row(ITN[norm(x[0])], x)),
        m:p.wd.m.filter(x => MVN[norm(x[0])] && x[5] != null).sort((a, b) => b[3] - a[3]).slice(0, 8).map(x => row(MVN[norm(x[0])][1][0], x)),
        p:p.wd.p.filter(x => MON[keyOf[norm(x[0])]]).sort((a, b) => shr(b[1], b[4], own) - shr(a[1], a[4], own)).slice(0, 6).map(x => row(keyOf[norm(x[0])], x))};
      for (const x of p.wd.p) { const k2 = keyOf[norm(x[0])]; if (MON[k2] && k < k2 && x[3] >= 80) best.push([k, k2, pct(x[1]), Math.abs(x[1] - avg) > 2.5 * x[2] ? Math.sign(x[1] - avg) : 0, x[3], shr(x[1], x[4], avg)]); }
    }
    usage[fmt].pr = best.sort((a, b) => b[5] - a[5]).slice(0, 12).map(x => x.slice(0, 5));
  }
  // the last week against the week before; changes that could be chance are left out
  if (J.week && Math.min(...J.week.n) >= 500) {
    const [n1, n0] = J.week.n, L = Object.entries(J.week.u).filter(([s]) => MON[keyOf[norm(s)]]).map(([s, [a, b]]) => [keyOf[norm(s)], a / n1, b / n0]).filter(([, a, b]) => { const q = (a * n1 + b * n0) / (n1 + n0); return Math.abs(a - b) >= Math.max(.01, 2.5 * Math.sqrt(q * (1 - q) * (1 / n1 + 1 / n0))); }).sort((x, y) => (y[1] - y[2]) - (x[1] - x[2])).map(([k, a, b]) => [k, pct(a), pct(b)]);
    usage[fmt].wk = {from:J.week.from, to:J.week.to, up:L.filter(r => r[1] > r[2]).slice(0, 8), dn:L.filter(r => r[1] < r[2]).reverse().slice(0, 8)};
  }
  // teammates (share of its teams that also have the other Pokémon) for the top 100
  const K = s => keyOf[norm(s)], ok = s => K(s) && MON[K(s)];
  usage[fmt].tm = {};
  for (const [s, p] of list.slice(0, 100)) {
    usage[fmt].tm[K(s)] = top(p.teammates).filter(([c]) => ok(c) && P[c]).slice(0, 12).map(([c, v]) => [K(c), Math.round(v * 1000) / 1000]);
  }
  // "Most used" set first in each Pokémon's list (for Pokémon on at least 0.5% of teams)
  for (const [s, p] of list) {
    if (p.usage.weighted < .005) continue;
    const k = keyOf[norm(s)], st = usageSet(k, p, P);
    if (st.mv.length < 4) continue;
    const o = SJ.sets[k] = SJ.sets[k] || {}; o[fmt] = [st].concat((o[fmt] || []).filter(x => x.r !== 'usage'));
  }
  // usage teams: start from a top Pokémon, add the teammate most often seen with the whole team so far
  const T = [], seeds = list.slice(0, 40).map(x => x[0]);
  for (const seed of seeds) {
    if (T.length >= (fmt === 'd' ? 8 : 6)) break;
    const team = [seed]; let mg = /-Mega/.test(seed) ? 1 : 0;
    while (team.length < 6) {
      const sc = {};
      for (const t of team) for (const [c, v] of Object.entries(P[t].teammates || {})) { if (!P[c] || team.includes(c)) continue; sc[c] = (sc[c] || 0) + v; }
      for (const c in sc) sc[c] *= Math.pow(.55, T.filter(o => o.src.includes(c)).length); // spread picks over the teams
      const cand = top(sc).map(x => x[0]).find(c => {
        const k = keyOf[norm(c)]; if (!k || !MON[k]) return false;
        if (/-Mega/.test(c) && mg) return false;
        if (wxOf(c) && team.some(t => wxOf(t) && wxOf(t) !== wxOf(c))) return false;
        const d = MON[k][2]; return !team.some(t => MON[keyOf[norm(t)]][2] === d);
      });
      if (!cand) break; if (/-Mega/.test(cand)) mg = 1; team.push(cand);
    }
    if (team.length < 6) continue;
    const key = team.slice().sort().join();
    // skip near-copies of an earlier team (5 of 6 the same)
    if (T.some(o => o.src.filter(x => team.includes(x)).length >= 4)) continue;
    const usedIt = new Set(), mons = team.map(s => { const k = keyOf[norm(s)], st = usageSet(k, P[s], P, usedIt); usedIt.add(st.it); delete st.u; return Object.assign({k}, st); });
    T.push({id:'u' + (T.length + 1), g:'u', src:team, mons});
  }
  teams[fmt] = T.map(({src, ...o}) => o);
}

// sample teams shared on Smogon (VGC: Reg M-C teams; singles: Smogon's Champions OU teams)
const conv = (L, tag) => {
  const out = [];
  L.forEach((t, i) => {
    const used = new Set(), mons = [], bad = [];
    for (const m of t.data) {
      const it0 = ITN[norm(m.item || '')] || '';
      let k = keyOf[norm(m.species)]; if (BYSTONE[norm(it0)] && MON[BYSTONE[norm(it0)]] && MON[BYSTONE[norm(it0)]][2] === (MON[k] || [])[2]) k = BYSTONE[norm(it0)];
      if (!k || !MON[k]) { bad.push(m.species); continue; }
      const bk = baseKey(k), okA = MON[bk][5].map(x => D.abilities[x][0]);
      const ab = okA.find(a => norm(a) === norm(m.ability || '')) || okA[0];
      const mv = (m.moves || []).map(n => MVN[norm(n)]).filter(x => x && learns(k, x[0])).map(x => x[1][0]);
      const ev = m.evs || {}, sp = SP.map(s => Math.min(32, ev[s] || 0));
      let it = it0 && !used.has(it0) ? it0 : ''; used.add(it);
      mons.push({k, r:'', mv, ab, it, nat:m.nature || 'Hardy', sp});
    }
    if (mons.length === 6 && !bad.length) out.push(Object.assign({id:'x' + (out.length + 1), g:'x', mons}, t.name ? {n:t.name} : {}, t.author ? {a:t.author} : {}, t.tour ? {a:t.by, t:[t.pl, t.n, t.date, t.tour, t.rec.join('-')]} : {tag}));
  });
  return out;
};
const rd = f => JSON.parse(fs.readFileSync(DL + '/' + f));
teams.d = teams.d.concat(LIMS ? conv(rd('lim_teams.json')) : conv(rd('teams_gen9championsvgc2026regmc.json'), 'Reg M-C'));
// the searchable list of top tournament teams: its own small file, loaded when it is opened. Words are kept once and referred to by number
if (LIMS) {
  const words = [], ix = {}, w = s => ix[s] ?? (ix[s] = words.push(s) - 1);
  const T = conv(rd('lim_top.json')).filter(t => t.mons.every(m => m.mv.length)).map(t => [...t.t, t.a, t.mons.map(m => [m.k, w(m.it), w(m.ab), w(m.nat), m.mv.map(w), m.sp])]);
  fs.writeFileSync(OUT + '/winners.json', JSON.stringify({date:process.env.UDATE || '', reg:LIMS.reg, words, teams:T})); console.log('top teams', T.length);
}
// singles: once the usage is from the current regulation, teams shared before it are left out (a list with a new Pokémon in it is a current one)
const ou = rd('teams_gen9championsou.json'), ouNew = ou.some(t => t.data.some(m => NEW.has(norm(m.species))));
if (REGS.s !== RG.reg || ouNew) teams.s = teams.s.concat(conv(ou, 'OU'));
// archetype styles stay after these
for (const f of ['d', 's']) SJ.teams[f] = teams[f].concat(SJ.teams[f].filter(t => !t.g || t.g === 'a').map(t => Object.assign(t, {g:'a'})));
SJ.usage = usage; const PSR = f => ({src:'ps', reg:REGS[f]});
SJ.usageSrc = {from:'play.limitlesstcg.com tournaments (doubles), Pokémon Showdown usage stats via pkmn/smogon', date:process.env.UDATE || '',
  d:LIMS ? {src:'lim', reg:LIMS.reg, teams:LIMS.teams, tours:LIMS.tours, from:LIMS.from, to:LIMS.to} : PSR('d'), s:PSR('s')};
fs.writeFileSync(OUT + '/sets.json', JSON.stringify(SJ));
for (const f of ['d', 's']) console.log(f, SJ.teams[f].map(t => t.id + ':' + t.mons.map(m => MON[m.k][1]).join('/')).join('\n'));
console.log('usage sets', Object.values(SJ.sets).filter(o => (o.d || [])[0]?.r === 'usage').length, Object.values(SJ.sets).filter(o => (o.s || [])[0]?.r === 'usage').length);
console.log(JSON.stringify(SJ.sets[keyOf.incineroar].d[0]), JSON.stringify(SJ.sets[keyOf.charizardmegay].d[0]));
