// Mono-type tournaments (every Pokémon of a team shares one type) from the public tournament data on play.limitlesstcg.com -> mono.json:
// how often each type won, type against type, the most used Pokémon and the best teams per type. Reads/writes <dl>/mono/*.json (downloads what is missing).
//   node mono.js <guide data dir> <dl dir>        then: node mono_rate.js   (test battles between the teams; public/ served on port 8765)
// The event of 21 December 2026 (r/VGC, "weighted": the type decides how much of the team sheet the opponent sees) gives the rule in SHEET; hidden parts of its teams
// (written as X, REDACTED or any other word) are filled in from the most common choice for that Pokémon in the open mono-type teams, else from the guide's sets; such teams get h:1.
const fs = require('fs'), {execFileSync} = require('child_process'), [OUT, DL] = process.argv.slice(2), DIR = DL + '/mono';
const API = 'https://play.limitlesstcg.com/api/tournaments', get = u => JSON.parse(execFileSync('curl', ['-s', '--retry', '3', '--max-time', '60', u], {maxBuffer:1e9}));
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), SETS = JSON.parse(fs.readFileSync(OUT + '/sets.json')).sets, keyOf = JSON.parse(fs.readFileSync(__dirname + '/keyof.json')), TY = D.types;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''), MON = {}; for (const m of D.mons) MON[m[0]] = m;
const BYST = {}; for (const [k, s] of Object.entries(D.megastones)) (BYST[norm(s)] = BYST[norm(s)] || []).push(k);
const MV = {}; for (const [i, v] of Object.entries(D.moves)) MV[norm(v[0])] = [v[0], +i]; const AB = {}; for (const v of Object.values(D.abilities)) AB[norm(v[0])] = v[0]; const IT = {}; for (const k of Object.keys(D.items)) IT[norm(k)] = k;
const NAT = new Set(['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty', 'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax', 'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive', 'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash', 'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky']);
/* how much of the sheet a type had to show in the weighted event: 4 all, 3 abilities + 3 moves + items + natures, 2 abilities + 1 move + items, 1 abilities + 1 move, 0 only the six Pokémon */
const SHEET = Object.fromEntries([[4, 'Fairy Dragon Steel Water'], [3, 'Fire Psychic Ghost'], [2, 'Flying Ground Electric'], [1, 'Poison Fighting Rock Grass Dark Normal'], [0, 'Bug Ice']].flatMap(([n, s]) => s.split(' ').map(x => [TY.indexOf(x), n])));
const VID = '6b204b200b0fde77631de125', FROM = '2026-04-20', YES = /mono.?type|single type cup|monocup/i, NO = /dual|bst|s\/v|reg f/i;
fs.mkdirSync(DIR, {recursive:true}); let T = []; for (let p = 1; p < 30; p++) { const L = get(`${API}?game=VGC&limit=200&page=${p}`); T.push(...L); if (!L.length || L[L.length - 1].date < FROM) break; }
T = [...new Map(T.map(t => [t.id, t])).values()].filter(t => t.date >= FROM && t.date < new Date().toISOString() && t.players >= 8 && YES.test(t.name) && !NO.test(t.name));
for (const t of T) for (const k of ['standings', 'pairings']) { const f = `${DIR}/${t.id}-${k}.json`; if (!fs.existsSync(f) || fs.statSync(f).mtimeMs < new Date(t.date).getTime() + 2 * 864e5) execFileSync('curl', ['-s', '--retry', '3', '--max-time', '60', '-o', f, `${API}/${t.id}/${k}`]); }
const read = f => { try { const x = JSON.parse(fs.readFileSync(f)); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
const ev = [], W = TY.map(() => [0, 0, 0]), MU = TY.map(() => TY.map(() => 0)), USE = TY.map(() => ({})), ALL = [], CH = {}; let odd = 0;
const inc = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
for (const t of T) {
  const ty = {}; let n = 0, vt = TY.map(() => [0, 0, 0]);
  for (const x of read(`${DIR}/${t.id}-standings.json`)) {
    if ((x.decklist || []).length !== 6) continue;
    const M = x.decklist.map(m => { let k = keyOf[norm(m.id)] || keyOf[norm(m.name)] || (norm(m.id) === 'floette' ? keyOf.floetteeternal : null); if (!k || !MON[k]) return null; const b = k, g = (BYST[norm(m.item)] || []).filter(q => MON[q][2] === MON[k][2]); if (g.length) k = g.find(q => ((D.base || {})[q] || q.replace(/-.*/, '-0')) === k) || g[0]; return {k, b, m}; });
    if (M.some(m => !m)) { odd++; continue; }
    let S = TY.map((_, i) => i).filter(i => M.every(m => MON[m.b][3].includes(i) || MON[m.k][3].includes(i))); if (S.length > 1) S = S.filter(i => M.every(m => MON[m.b][3].includes(i))); if (S.length !== 1) { odd++; continue; }
    const y = S[0], r = x.record || {}; n++; ty[x.player] = y; for (const w of [W, vt]) { w[y][0]++; w[y][1] += r.wins || 0; w[y][2] += r.losses || 0; } for (const m of M) inc(USE[y], m.k);
    const L = M.map(({k, b, m}) => { const lm = new Set((MON[b][9] || MON[b][8]).concat(MON[k][9] || MON[k][8] || [])), mv = [...new Set((m.attacks || []).map(a => MV[norm(a)]).filter(a => a && lm.has(a[1])).map(a => a[0]))], it = IT[norm(m.item)] || '', ab = AB[norm(m.ability)] || '', nat = NAT.has(m.nature) ? m.nature : ''; const c = CH[k] = CH[k] || {it:{}, ab:{}, nat:{}, mv:{}}; if (mv.length === 4 && it) { inc(c.it, it); inc(c.ab, ab); inc(c.nat, nat); mv.forEach(a => inc(c.mv, a)); } return {k, b, it, ab, nat, mv}; });
    ALL.push({y, id:t.id, pl:x.placing, n:t.players, date:t.date.slice(0, 10), tour:t.name, by:x.name, w:r.wins || 0, l:r.losses || 0, L, strict:M.every(m => MON[m.b][3].includes(y) && MON[m.k][3].includes(y)), open:L.every(m => m.mv.length === 4 && m.it && m.nat)});
  }
  for (const p of read(`${DIR}/${t.id}-pairings.json`)) { const a = ty[p.player1], b = ty[p.player2]; if (a == null || b == null || a === b || p.winner !== p.player1 && p.winner !== p.player2) continue; if (p.winner === p.player1) MU[a][b]++; else MU[b][a]++; }
  if (n) ev.push([t.name.replace(/[🟊]/gu, '').trim(), t.date.slice(0, 10), t.players, n, t.id === VID ? vt : 0]);
}
/* fill what a sheet didn't show */
const top = (o, no) => (Object.entries(o || {}).filter(([k]) => !no || !no.has(k)).sort((a, b) => b[1] - a[1])[0] || [''])[0];
function fill(t) {
  const items = new Set(t.L.map(m => m.it).filter(Boolean)), out = [];
  for (const m of t.L) { let k = m.k; const c0 = CH[k] || {}, st = ((SETS[k] || {}).d || (SETS[k] || {}).s || [])[0]; let it = m.it || top(c0.it, items) || (st && !items.has(st.it) ? st.it : ''); items.add(it);
    const mv = m.mv.slice(); for (const a of Object.entries(c0.mv || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]).concat(st ? st.mv || [] : [])) if (mv.length < 4 && !mv.includes(a)) mv.push(a); if (mv.length < 3 || !it) return null;
    out.push({k, it, ab:m.ab || top(c0.ab) || (st && st.ab) || '', nat:m.nat || top(c0.nat) || (st && st.nat) || 'Serious', mv}); }
  return out;
}
const words = [], wi = new Map(), w = x => { if (!wi.has(x)) { wi.set(x, words.length); words.push(x); } return wi.get(x); }, teams = [];
TY.forEach((_, y) => { const L = ALL.filter(t => t.y === y && t.strict && t.w + t.l >= 3).map(t => { const g = t.w + t.l; return {...t, s:(t.w + 3) / (g + 6) + (t.pl <= 4 ? .05 : 0) + (t.date >= '2026-12-01' ? .06 : 0) + (t.id === VID ? .05 : 0) + (t.open ? .03 : 0)}; }).sort((a, b) => b.s - a.s), seen = [], who = new Set(); let c = 0;
  for (const t of L) { const key = t.L.map(m => m.k), same = seen.some(s => s.filter(k => key.includes(k)).length > 4); if (c >= 10 || same || who.has(t.by)) continue; const M = fill(t); if (!M) continue; seen.push(key); who.add(t.by); c++; teams.push([y, t.pl, t.n, t.date, w(t.tour.replace(/[🟊]/gu, '').trim()), t.w + '-' + t.l, t.by, M.map(m => [m.k, w(m.it), w(m.ab), w(m.nat), m.mv.map(w)]), t.open ? 0 : 1, null]); } });
/* the sets a Pokémon really had in open mono-type teams: its two most common kinds (same item), with the four moves used most among them */
const ST = {}; for (const t of ALL) for (const m of t.L) if (m.it && m.nat && m.mv.length === 4) ((ST[m.k] = ST[m.k] || {})[m.it] = ST[m.k][m.it] || []).push(m);
const sets = {}; for (const [k, o] of Object.entries(ST)) { const n = Object.values(o).reduce((a, x) => a + x.length, 0); if (n < 2) continue; sets[k] = Object.entries(o).sort((a, b) => b[1].length - a[1].length).slice(0, 2).filter((x, i) => !i || x[1].length >= 3).map(([it, L]) => { const c = {ab:{}, nat:{}, mv:{}}; L.forEach(m => { inc(c.ab, m.ab); inc(c.nat, m.nat); m.mv.forEach(a => inc(c.mv, a)); }); return [w(it), w(top(c.ab)), w(top(c.nat)), Object.entries(c.mv).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => w(x[0]))]; }); }
/* which moves people really give it in mono-type teams, most common first: the choice when a move is swapped */
const mvs = {}; for (const [k, o] of Object.entries(ST)) { const c = {}; Object.values(o).flat().forEach(m => m.mv.forEach(a => inc(c, a))); mvs[k] = Object.entries(c).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 1).slice(0, 9).map(x => w(x[0])); }
const use = USE.map((o, y) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, c]) => [k, Math.round(c / W[y][0] * 100)]));
/* the event of the video: the first eight */
const V = T.find(t => t.id === VID), vid = V ? {n:V.players, date:V.date.slice(0, 10), top:ALL.filter(t => t.id === VID && t.pl <= 8).sort((a, b) => a.pl - b.pl).map(t => [t.pl, t.y, t.by, t.w + '-' + t.l, t.L.map(m => m.k)])} : null;
let old = {}; try { old = JSON.parse(fs.readFileSync(OUT + '/mono.json')); } catch (e) {}
fs.writeFileSync(OUT + '/mono.json', JSON.stringify({date:new Date().toISOString().slice(0, 10), ev, w:W, mu:MU, use, sheet:TY.map((_, i) => SHEET[i]), vid, words, sets, mvs, teams, best:old.best || null, sim:old.sim || null}));
console.log(T.length, 'tournaments', ALL.length, 'teams', odd, 'left out', teams.length, 'kept;', TY.map((n, i) => n + ' ' + teams.filter(t => t[0] === i).length).join(', '));
