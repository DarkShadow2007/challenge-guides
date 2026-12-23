// How often each Pokémon was used since Champions came out (Reg M-A) until today, for the usage chart and the "rising" list.
// node tools/champions/history.js <dl dir> [all]    writes public/champions/history.json
//  d (doubles): play.limitlesstcg.com tournaments, one point per half month and regulation: the 10 biggest events (24-1200 players), every team counted once
//  s (singles): Smogon's monthly Showdown statistics (www.smogon.com/stats, 1630 cutoff), one point per month and regulation
// Finished points are kept from the file, only the last 20 days are counted again ("all": everything from the start).
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), [DL, ALL] = process.argv.slice(2), OUT = path.join(__dirname, '../../public/champions');
const LIM = DL + '/limh'; fs.mkdirSync(LIM, {recursive:true});
const API = 'https://play.limitlesstcg.com/api/tournaments', norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), wait = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const raw = u => { wait(500); return execFileSync('curl', ['-s', '--retry', '3', '--max-time', '90', u], {maxBuffer:1e9}).toString(); };
const D = JSON.parse(fs.readFileSync(OUT + '/data.json')), keyOf = JSON.parse(fs.readFileSync(__dirname + '/keyof.json')), RG = JSON.parse(fs.readFileSync(__dirname + '/reg.json')), NEW = new Set(RG.new);
const MON = {}; for (const m of D.mons) MON[m[0]] = m;
const BYST = {}; for (const [k, s] of Object.entries(D.megastones)) (BYST[norm(s)] = BYST[norm(s)] || []).push(k);
const F = OUT + '/history.json', old = !ALL && fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {d:{p:[], m:{}}, s:{p:[], m:{}}}, today = new Date().toISOString().slice(0, 10), redo = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10);
const START = '2026-04-08', SKIP = /mono|draft|theme|banlist|underdog|off.?meta|random|little|single(?! elim)|bss|roster|1v1/i;
const pts = o => o.p.map((p, i) => ({p, u:Object.fromEntries(Object.entries(o.m).map(([k, v]) => [k, v[i]]))}));
const save = L => { const m = {}; L.forEach((x, i) => { for (const [k, v] of Object.entries(x.u)) if (v) (m[k] = m[k] || L.map(() => 0))[i] = Math.round(v * 10) / 10; }); for (const k in m) if (Math.max(...m[k]) < .5) delete m[k]; return {p:L.map(x => x.p), m}; };
// ---- doubles
const half = d => d.slice(0, 7) + (+d.slice(8) < 16 ? 'a' : 'b'), keepD = pts(old.d).filter(x => half(x.p[0]) < half(redo)), fromH = keepD.length ? half(redo) : half(START); // whole half months only
let T = []; for (let p = 1; p < 40; p++) { const L = JSON.parse(raw(`${API}?game=VGC&limit=200&page=${p}`)); T.push(...L); if (!L.length || half(L[L.length - 1].date.slice(0, 10)) < fromH) break; }
T = [...new Map(T.map(t => [t.id, t])).values()].filter(t => { const d = t.date.slice(0, 10); return half(d) >= fromH && d >= START && t.players >= 24 && t.players <= 1200 && !SKIP.test(t.name); });
const B = {};
for (const t of T) { const d = t.date.slice(0, 10), m = /^M-([A-Z])$/.exec(t.format || ''), n = [...t.name.matchAll(/\bM-?([A-Z])\b/g)].map(x => x[1]), r = m ? 'Reg M-' + m[1] : n.length === 1 && d >= RG.from && 'Reg M-' + n[0] === RG.reg ? RG.reg : !n.length && d >= RG.from ? '?' : ''; if (!r) continue; const reg = r === '?' ? RG.reg : r; (B[half(d) + reg] = B[half(d) + reg] || {reg, T:[]}).T.push(t); }
const LD = [];
for (const k of Object.keys(B).sort()) {
  const b = B[k], u = {}; let n = 0, ev = 0, a = '9', z = '';
  for (const t of b.T.sort((x, y) => y.players - x.players)) {
    if (ev >= 10) break; const f = `${LIM}/${t.id}.json`; let J; try { if (!fs.existsSync(f)) fs.writeFileSync(f, raw(`${API}/${t.id}/standings`)); J = JSON.parse(fs.readFileSync(f)); } catch (e) { fs.rmSync(f, {force:true}); continue; }
    const L = (Array.isArray(J) ? J : []).filter(x => (x.decklist || []).length === 6); if (L.length < 12) continue;
    const nw = L.filter(x => x.decklist.some(m => NEW.has(norm(m.id)))).length / L.length; if (b.reg === RG.reg ? nw < .2 : nw > .2) continue;
    let c = 0; for (const x of L) { const K = x.decklist.map(m => { let q = keyOf[norm(m.id)] || (norm(m.id) === 'floette' ? keyOf.floetteeternal : null); if (!q) return null; const g = (BYST[norm(m.item || '')] || []).filter(y => MON[y][2] === MON[q][2]); return g.length ? g.find(y => ((D.base || {})[y] || y.replace(/-.*/, '-0')) === q) || g[0] : q; }); if (K.some(q => !q)) continue; c++; for (const q of new Set(K)) u[q] = (u[q] || 0) + 1; }
    if (!c) continue; ev++; n += c; const d = t.date.slice(0, 10); if (d < a) a = d; if (d > z) z = d;
  }
  if (ev < 3 || n < 100) { console.log('left out', k, ev, n); continue; }
  for (const q in u) u[q] = u[q] / n * 100; LD.push({p:[a, z, b.reg, n], u}); console.log(k, ev, 'events', n, 'teams');
}
// ---- singles
const keepS = pts(old.s), have = new Set(keepS.map(x => x.p[0].slice(0, 7) + x.p[2])), LS = [];
const now = today.slice(0, 7); for (let y = 2026, m = 4; ;) { const mo = `${y}-${String(m).padStart(2, '0')}`; if (mo >= now) break; m++; if (m > 12) { m = 1; y++; }
  if (keepS.some(x => x.p[0].slice(0, 7) === mo)) continue; const regs = [...new Set([...raw(`https://www.smogon.com/stats/${mo}/`).matchAll(/gen9championsbssregm([a-z])-1630\.txt/g)].map(x => x[1]))].sort();
  for (const r of regs) { const reg = 'Reg M-' + r.toUpperCase(); if (have.has(mo + reg)) continue; const t = raw(`https://www.smogon.com/stats/${mo}/gen9championsbssregm${r}-1630.txt`), n = +(/Total battles: (\d+)/.exec(t) || [])[1] || 0; if (n < 2000) { console.log('left out', mo, reg, n); continue; }
    const u = {}; let miss = []; for (const l of t.matchAll(/^\s*\| \d+\s*\| (.+?)\s*\|\s*([\d.]+)%/gm)) { const q = keyOf[norm(l[1])]; if (q) u[q] = (u[q] || 0) + +l[2]; else if (+l[2] > .5) miss.push(l[1]); }
    if (Object.keys(u).length < 100) throw new Error('could not read the singles numbers of ' + mo + ' ' + reg); LS.push({p:[mo + '-01', new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5), 0)).toISOString().slice(0, 10), reg, n], u}); console.log('singles', mo, reg, n, 'battles', miss.length ? 'unknown: ' + miss.join() : ''); } }
const R = {date:today, d:save([...keepD, ...LD].sort((a, b) => a.p[1] < b.p[1] ? -1 : 1)), s:save([...keepS, ...LS].sort((a, b) => a.p[0] + a.p[2] < b.p[0] + b.p[2] ? -1 : 1))};
fs.writeFileSync(F, JSON.stringify(R)); console.log(R.d.p.length, 'points doubles,', R.s.p.length, 'points singles,', Object.keys(R.d.m).length, '/', Object.keys(R.s.m).length, 'Pokémon,', fs.statSync(F).size, 'bytes');
