// parse.js <folder of logs> <out.jsonl>: public Showdown battles -> one line each: teams, who came, every turn's position and what both sides chose.
// No player names or nicknames are kept.
const fs = require('fs'), path = require('path'), KEY = require('../../../public/champions/keyof.json');
const id = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const alias = {basculegionf:'basculegionf', tatsugiridroopy:'tatsugiri', tatsugiristretchy:'tatsugiri'};
const keyOf = d => { let k = id(d); if (KEY[k]) return KEY[k]; k = alias[k] || k; if (KEY[k]) return KEY[k]; for (let n = d; n.includes('-');) { n = n.slice(0, n.lastIndexOf('-')); if (KEY[id(n)]) return KEY[id(n)]; } return null; };
const ST = {atk:1, def:2, spa:3, spd:4, spe:5, accuracy:6, evasion:7}, WX = {SunnyDay:'sun', RainDance:'rain', Sandstorm:'sand', Snowscape:'hail', Snow:'hail', Hail:'hail', DesolateLand:'sun', PrimordialSea:'rain'};
const SKIP = new Set(['zoroark', 'zoroarkhisui', 'ditto', 'mew', 'zorua']);
function parse(txt) {
  const L = txt.split('\n'), h = L[0].slice(1).split(' '), g = {r:+h[0], bot:+h[2], f:'', w:-1, P:[[], []], S:[[], []], T:[]};
  const sides = [0, 1].map(() => ({by:{}, act:[null, null], tw:0, ref:0, ls:0, av:0, haz:{sr:0, sp:0, ts:0, web:0}}));
  const fd = {wx:'', ter:'', tr:0, wt:0, et:0}; let turn = 0, cur = null, up = 0, bad = 0;
  const ref = s => { const m = /^p([12])([ab])?: (.*)$/.exec(s || ''); return m ? [m[1] - 1, m[2] === 'b' ? 1 : 0, m[3]] : null; };
  const mon = r => r && g.S[r[0]][sides[r[0]].by[r[2]]];
  const setHp = (m, s) => { if (!m || !s) return; const x = /^(\d+)(?:\/(\d+))?(?: (\w+))?/.exec(s); if (!x) return; m.hp = x[3] === 'fnt' ? 0 : Math.round(x[1] / (x[2] || 100) * 100); m.st = x[3] && x[3] !== 'fnt' ? x[3] : ''; };
  const snap = () => ({t:turn, fd:Object.assign({}, fd), s:sides.map((sd, i) => ({a:sd.act.slice(0, g.f === 'd' ? 2 : 1), tw:sd.tw, ref:sd.ref, ls:sd.ls, av:sd.av, hz:Object.assign({}, sd.haz), m:g.S[i].map(m => [m.hp, m.st, m.b.join(''), m.mg, m.itg, m.pr, m.sub, m.lk, m.fr])})), c:[[null, null], [null, null]], n:[g.S[0].length, g.S[1].length]});
  for (let q = 1; q < L.length; q++) {
    const p = L[q].split('|'), k = p[1]; if (!k) continue;
    const from = L[q].includes('[from]'), r = ref(p[2]), m = mon(r);
    if (k === 'gametype') g.f = p[2] === 'doubles' ? 'd' : 's';
    else if (k === 'poke') { const d = p[3].split(',')[0].replace('-*', ''), kk = keyOf(d); if (!kk || SKIP.has(id(d))) bad = 1; g.P[p[2] === 'p1' ? 0 : 1].push(kk); }
    else if (k === 'switch' || k === 'drag') {
      const [s, sl, nm] = r, sd = sides[s], d = p[3].split(',')[0], kk = keyOf(d); let i = sd.by[nm];
      const old = sd.act[sl] != null ? g.S[s][sd.act[sl]] : null;
      if (cur && !up && k === 'switch' && !from && old && old.hp > 0 && !cur.c[s][sl]) cur.c[s][sl] = {w:nm};
      if (old) { old.b = [0, 0, 0, 0, 0, 0, 0, 0]; old.pr = 0; old.sub = 0; old.lk = ''; if (old.st === 'tox') old.tc = 0; }
      if (i == null) { i = sd.by[nm] = g.S[s].length; g.S[s].push({k:kk, hp:100, st:'', b:[0, 0, 0, 0, 0, 0, 0, 0], mg:0, itg:0, pr:0, sub:0, lk:'', fr:1, mv:{}, it:'', ab:'', mk:null}); }
      sd.act[sl] = i; setHp(g.S[s][i], p[4]); g.S[s][i].fr = 1;
      if (cur && cur.c[s][sl] && cur.c[s][sl].w === nm) cur.c[s][sl] = {w:i};
    }
    else if (k === 'replace' || k === '-transform') bad = 1;
    else if (k === 'turn') { if (cur) for (const s of [0, 1]) for (const i of sides[s].act) { const x = g.S[s][i]; if (x && !(cur.c[s].some((c, z) => c && c.pr && sides[s].act[z] === i))) x.pr = 0; } turn = +p[2]; up = 0; cur = snap(); g.T.push(cur); for (const s of [0, 1]) for (const x of g.S[s]) x.fr = 0; }
    else if (k === 'upkeep') { up = 1; for (const s of sides) for (const z of ['tw', 'ref', 'ls', 'av']) if (s[z]) s[z]--; for (const z of ['tr', 'wt', 'et']) if (fd[z]) fd[z]--; }
    else if (k === 'move' && m) {
      const mv = p[3], t = ref(p[4]); if (/\[from\]/.test(L[q]) && !/lockedmove/.test(L[q])) continue;
      if (id(mv) !== 'struggle') m.mv[mv] = 1; m.lk = id(mv);
      if (cur && !up && !cur.c[r[0]][r[1]]) cur.c[r[0]][r[1]] = {m:id(mv), t:t ? [t[0], (z => z != null ? z : sides[t[0]].by[t[2]])(cur.s[t[0]].a[t[1]])] : null}; /* who was chosen: whoever stood in that place when the turn began */
    }
    else if (k === '-mega' && m) { m.mg = 1; m.it = p[4]; if (cur && !up) (cur.mg = cur.mg || []).push(r[0]); }
    else if (k === 'detailschange' && m) { const kk = keyOf(p[3].split(',')[0]); if (/-Mega/.test(p[3])) m.mk = kk; }
    else if ((k === '-damage' || k === '-heal' || k === '-sethp') && m) { setHp(m, p[3]); const it = /\[from\] item: ([^|]+)/.exec(L[q]), o = /\[of\] (p[12][ab]?: [^|]*)/.exec(L[q]); if (it) { const w = k === '-damage' && o && /Rocky Helmet/.test(it[1]) ? mon(ref(o[1])) : m; if (w && !w.it) w.it = it[1]; } const a = /\[from\] ability: ([^|]+)/.exec(L[q]); if (a) { const w = o && k === '-damage' ? mon(ref(o[1])) : m; if (w && !w.ab && !w.mg) w.ab = a[1]; } }
    else if (k === 'faint' && m) { m.hp = 0; m.st = ''; }
    else if (k === '-status' && m) m.st = p[3]; else if (k === '-curestatus' && m) m.st = '';
    else if ((k === '-boost' || k === '-unboost') && m) { const i = ST[p[3]]; m.b[i] = Math.max(-6, Math.min(6, m.b[i] + (k === '-boost' ? 1 : -1) * p[4])); }
    else if (k === '-setboost' && m) m.b[ST[p[3]]] = +p[4];
    else if ((k === '-clearboost' || k === '-clearnegativeboost') && m) m.b = m.b.map(x => k === '-clearboost' ? 0 : Math.max(0, x)); else if (k === '-clearallboost') for (const s of g.S) for (const x of s) x.b = [0, 0, 0, 0, 0, 0, 0, 0];
    else if (k === '-singleturn' && m && /Protect|Detect|Shield|Bunker|Silk Trap|Bulwark|Obstruct|Endure/.test(p[3])) { m.pr = 1; if (cur && cur.c[r[0]][r[1]]) cur.c[r[0]][r[1]].pr = 1; }
    else if (k === '-start' && m && /Substitute/.test(p[3])) m.sub = 1; else if (k === '-end' && m && /Substitute/.test(p[3])) m.sub = 0;
    else if (k === '-enditem' && m) { if (!m.it) m.it = p[3]; m.itg = 1; } else if (k === '-item' && m) { if (!m.it && !m.itg) m.it = p[3]; }
    else if (k === '-ability' && m && !m.mg && !m.ab) m.ab = p[3];
    else if (k === '-weather') { fd.wx = WX[p[2]] || ''; if (!/\[upkeep\]/.test(L[q])) fd.wt = fd.wx ? 5 : 0; const a = /\[from\] ability: ([^|]+)/.exec(L[q]), o = /\[of\] (p[12][ab]?: [^|]*)/.exec(L[q]); if (a && o) { const w = mon(ref(o[1])); if (w && !w.ab && !w.mg) w.ab = a[1]; } }
    else if (k === '-fieldstart') { if (/Trick Room/.test(p[2])) fd.tr = 5; else { const t = /(Grassy|Electric|Psychic|Misty) Terrain/.exec(p[2]); if (t) { fd.ter = t[1].toLowerCase(); fd.et = 5; } } }
    else if (k === '-fieldend') { if (/Trick Room/.test(p[2])) fd.tr = 0; else if (/Terrain/.test(p[2])) fd.ter = ''; }
    else if (k === '-sidestart' || k === '-sideend') { const s = sides[p[2][1] - 1], on = k === '-sidestart', x = id(p[3].replace(/^move: /, '')); if (x === 'tailwind') s.tw = on ? 4 : 0; else if (x === 'reflect') s.ref = on ? 5 : 0; else if (x === 'lightscreen') s.ls = on ? 5 : 0; else if (x === 'auroraveil') s.av = on ? 5 : 0; else { const z = {stealthrock:'sr', spikes:'sp', toxicspikes:'ts', stickyweb:'web'}[x]; if (z) s.haz[z] = on ? s.haz[z] + 1 : 0; } }
    else if (k === 'win') g.w = p[2] === 'p1' ? 0 : p[2] === 'p2' ? 1 : -1;
  }
  if (bad || g.w < 0 || !g.T.length || g.P[0].length < 4 || g.P[1].length < 4 || g.S.flat().some(m => !m.k)) return null;
  g.S = g.S.map(s => s.map(m => ({k:m.k, mk:m.mk, it:m.it, ab:m.ab, mv:Object.keys(m.mv)}))); for (const t of g.T) for (const c of t.c.flat()) if (c && typeof c.w === 'string') return null;
  return g;
}
const [,, dir, out] = process.argv, o = fs.createWriteStream(out); let n = 0, ok = 0, tn = 0;
for (const f of fs.readdirSync(dir)) { n++; let g = null; try { g = parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { if (n < 5) console.log(e.message); } if (g) { ok++; tn += g.T.length; o.write(JSON.stringify(g) + '\n'); } }
o.end(); console.log(path.basename(dir), n, 'logs,', ok, 'usable,', tn, 'turns');
