/* Review of a battle played on Pokémon Showdown: the player pastes a replay link, picks their side, and every turn is played out again with the other
   choices they had. The replay is fetched straight from Showdown by the player's own browser; names, nicknames and chat are never read into the page or kept. */
(() => {
'use strict';
const K = window.CHK, {E, tr, LP, LM, norm, spr, BYK, MS, nf} = K;
let KEY = null, R = null, URLT = ''; /* R = {err} | {busy} | {g, me, rows, i, n, stop} */
const kOf = d => { let k = norm(d); if (KEY[k]) return KEY[k]; for (let n = d; n.includes('-');) { n = n.slice(0, n.lastIndexOf('-')); if (KEY[norm(n)]) return KEY[norm(n)]; } return null; };
const ST = {atk:1, def:2, spa:3, spd:4, spe:5, accuracy:6, evasion:7}, WX = {SunnyDay:'sun', RainDance:'rain', Sandstorm:'sand', Snowscape:'hail', Snow:'hail', Hail:'hail', DesolateLand:'sun', PrimordialSea:'rain'};
/* the battle log -> both teams, and for every turn the position and what each side chose (the same reader as tools/champions/people/parse.js) */
function parse(txt) {
  const L = txt.split('\n'), g = {f:'', w:-1, P:[[], []], S:[[], []], T:[], bad:'', gen:''};
  const sides = [0, 1].map(() => ({by:{}, act:[null, null], tw:0, ref:0, ls:0, av:0, haz:{sr:0, sp:0, ts:0, web:0}})), who = {}, fd = {wx:'', ter:'', tr:0, wt:0, et:0}; let turn = 0, cur = null, up = 0;
  const ref = s => { const m = /^p([12])([ab])?: (.*)$/.exec(s || ''); return m ? [m[1] - 1, m[2] === 'b' ? 1 : 0, m[3]] : null; }, mon = r => r && g.S[r[0]][sides[r[0]].by[r[2]]];
  const setHp = (m, s) => { if (!m || !s) return; const x = /^(\d+)(?:\/(\d+))?(?: (\w+))?/.exec(s); if (!x) return; m.hp = x[3] === 'fnt' ? 0 : Math.round(x[1] / (x[2] || 100) * 100); m.st = x[3] && x[3] !== 'fnt' ? x[3] : ''; };
  const snap = () => ({t:turn, fd:Object.assign({}, fd), s:sides.map((sd, i) => ({a:sd.act.slice(0, g.f === 'd' ? 2 : 1), tw:sd.tw, ref:sd.ref, ls:sd.ls, av:sd.av, hz:Object.assign({}, sd.haz), m:g.S[i].map(m => ({hp:m.hp, st:m.st, b:m.b.slice(), mg:m.mg, itg:m.itg, pr:m.pr, sub:m.sub, lk:m.lk, fr:m.fr, enc:m.enc, dis:m.dis, tnt:m.tnt, cf:m.cf, ps:m.ps, cm:m.cm}))})), c:[[null, null], [null, null]]});
  for (const l of L) {
    const p = l.split('|'), k = p[1]; if (!k) continue; const from = l.includes('[from]'), r = ref(p[2]), m = mon(r);
    if (k === 'player') { if (p[3]) who[p[3]] = p[2] === 'p1' ? 0 : 1; }
    else if (k === 'gametype') g.f = p[2] === 'doubles' ? 'd' : p[2] === 'singles' ? 's' : '';
    else if (k === 'tier') g.gen = p[2];
    else if (k === 'poke') { const d = p[3].split(',')[0].replace('-*', ''), kk = kOf(d); if (!kk) g.bad = g.bad || d; g.P[p[2] === 'p1' ? 0 : 1].push(kk); }
    else if (k === 'switch' || k === 'drag') {
      const [s, sl, nm] = r, sd = sides[s], d = p[3].split(',')[0], kk = kOf(d); let i = sd.by[nm]; if (!kk) g.bad = g.bad || d;
      const old = sd.act[sl] != null ? g.S[s][sd.act[sl]] : null;
      if (cur && !up && k === 'switch' && !from && old && old.hp > 0 && !cur.c[s][sl]) cur.c[s][sl] = {w:nm};
      if (old) { old.b = [0, 0, 0, 0, 0, 0, 0, 0]; old.pr = 0; old.sub = 0; old.lk = ''; old.enc = old.dis = old.tnt = old.cf = old.ps = old.cm = 0; }
      if (i == null) { i = sd.by[nm] = g.S[s].length; g.S[s].push({k:kk, hp:100, st:'', b:[0, 0, 0, 0, 0, 0, 0, 0], mg:0, itg:0, pr:0, sub:0, lk:'', fr:1, mv:{}, it:'', ab:'', mk:null}); }
      sd.act[sl] = i; setHp(g.S[s][i], p[4]); g.S[s][i].fr = 1; if (cur && cur.c[s][sl] && cur.c[s][sl].w === nm) cur.c[s][sl] = {w:i};
    }
    else if (k === 'swap' && r && g.f === 'd') { const a = sides[r[0]].act; [a[0], a[1]] = [a[1], a[0]]; }
    else if (k === 'replace' || k === '-transform') { g.cut = g.cut || turn; }
    else if (k === 'turn') { if (cur) for (const s of [0, 1]) for (const i of sides[s].act) { const x = g.S[s][i]; if (x && !cur.c[s].some((c, z) => c && c.pr && sides[s].act[z] === i)) x.pr = 0; } turn = +p[2]; up = 0; if (g.cut) break; cur = snap(); g.T.push(cur); for (const s of [0, 1]) for (const x of g.S[s]) x.fr = 0; }
    else if (k === 'upkeep') { up = 1; for (const s of sides) for (const z of ['tw', 'ref', 'ls', 'av']) if (s[z]) s[z]--; for (const z of ['tr', 'wt', 'et']) if (fd[z]) fd[z]--; }
    else if (k === 'move' && m) {
      const mv = p[3], t = ref(p[4]); if (/\[from\]/.test(l) && !/lockedmove/.test(l)) continue; if (norm(mv) === 'struggle') { if (cur && !up && !cur.c[r[0]][r[1]]) cur.c[r[0]][r[1]] = {no:1}; continue; } m.mv[mv] = 1; m.lk = norm(mv);
      if (cur && !up && !cur.c[r[0]][r[1]]) cur.c[r[0]][r[1]] = {m:norm(mv), t:t ? [t[0], (z => z != null ? z : sides[t[0]].by[t[2]])(cur.s[t[0]].a[t[1]])] : null}; /* who was chosen: whoever stood in that place when the turn began */
    }
    else if (k === '-mega' && m) { m.mg = 1; m.it = p[4]; }
    else if (k === 'detailschange' && m) { const kk = kOf(p[3].split(',')[0]); if (/-Mega/.test(p[3])) m.mk = kk; }
    else if ((k === '-damage' || k === '-heal' || k === '-sethp') && m) { setHp(m, p[3]); const it = /\[from\] item: ([^|]+)/.exec(l), o = /\[of\] (p[12][ab]?: [^|]*)/.exec(l); if (it) { const w = k === '-damage' && o && /Rocky Helmet/.test(it[1]) ? mon(ref(o[1])) : m; if (w && !w.it) w.it = it[1]; } const a = /\[from\] ability: ([^|]+)/.exec(l); if (a) { const w = o && k === '-damage' ? mon(ref(o[1])) : m; if (w && !w.ab && !w.mg) w.ab = a[1]; } }
    else if (k === 'faint' && m) { m.hp = 0; m.st = ''; }
    else if (k === '-status' && m) m.st = p[3]; else if (k === '-curestatus' && m) m.st = '';
    else if ((k === '-boost' || k === '-unboost') && m) { const i = ST[p[3]]; m.b[i] = Math.max(-6, Math.min(6, m.b[i] + (k === '-boost' ? 1 : -1) * p[4])); }
    else if (k === '-setboost' && m) m.b[ST[p[3]]] = +p[4];
    else if ((k === '-clearboost' || k === '-clearnegativeboost') && m) m.b = m.b.map(x => k === '-clearboost' ? 0 : Math.max(0, x)); else if (k === '-clearallboost') for (const s of g.S) for (const x of s) x.b = [0, 0, 0, 0, 0, 0, 0, 0];
    else if (k === '-singleturn' && m && /Protect|Detect|Shield|Bunker|Silk Trap|Bulwark|Obstruct|Endure/.test(p[3])) { m.pr = 1; if (cur && cur.c[r[0]][r[1]]) cur.c[r[0]][r[1]].pr = 1; }
    else if ((k === '-start' || k === '-end') && m) { const on = k === '-start' ? 1 : 0, x = norm((p[3] || '').replace(/^move: /, '')); if (x === 'substitute') m.sub = on; else if (x === 'encore') m.enc = on; else if (x === 'disable') m.dis = on && p[4] ? norm(p[4]) : 0; else if (x === 'taunt') m.tnt = on; else if (x === 'confusion') m.cf = on; else if (/^perish\d/.test(x)) m.ps = +x[6]; }
    else if (k === '-activate' && m && /Commander/.test(p[3])) m.cm = 1;
    else if (k === '-enditem' && m) { if (!m.it) m.it = p[3]; m.itg = 1; } else if (k === '-item' && m) { if (!m.it && !m.itg) m.it = p[3]; }
    else if (k === '-ability' && m && !m.mg && !m.ab) m.ab = p[3];
    else if (k === '-weather') { fd.wx = WX[p[2]] || ''; if (!/\[upkeep\]/.test(l)) fd.wt = fd.wx ? 5 : 0; const a = /\[from\] ability: ([^|]+)/.exec(l), o = /\[of\] (p[12][ab]?: [^|]*)/.exec(l); if (a && o) { const w = mon(ref(o[1])); if (w && !w.ab && !w.mg) w.ab = a[1]; } }
    else if (k === '-fieldstart') { if (/Trick Room/.test(p[2])) fd.tr = 5; else { const t = /(Grassy|Electric|Psychic|Misty) Terrain/.exec(p[2]); if (t) { fd.ter = t[1].toLowerCase(); fd.et = 5; } } }
    else if (k === '-fieldend') { if (/Trick Room/.test(p[2])) fd.tr = 0; else if (/Terrain/.test(p[2])) fd.ter = ''; }
    else if (k === '-sidestart' || k === '-sideend') { const s = sides[p[2][1] - 1], on = k === '-sidestart', x = norm(p[3].replace(/^move: /, '')); if (x === 'tailwind') s.tw = on ? 4 : 0; else if (x === 'reflect') s.ref = on ? 5 : 0; else if (x === 'lightscreen') s.ls = on ? 5 : 0; else if (x === 'auroraveil') s.av = on ? 5 : 0; else { const z = {stealthrock:'sr', spikes:'sp', toxicspikes:'ts', stickyweb:'web'}[x]; if (z) s.haz[z] = on ? s.haz[z] + 1 : 0; } }
    else if (k === 'win') g.w = p[2] in who ? who[p[2]] : p[2] === 'p1' ? 0 : p[2] === 'p2' ? 1 : -1;
  }
  g.S = g.S.map(s => s.map(m => ({k:m.k, mk:m.mk, it:m.it, ab:m.ab, mv:Object.keys(m.mv)}))); for (const t of g.T) for (const c of t.c) c.forEach((x, i) => { if (x && typeof x.w === 'string') c[i] = null; });
  /* everyone brings four (three in singles), also those who never came out: the likeliest ones left in the team preview */
  const N = g.f === 'd' ? 4 : 3, rate = k => { const p = K.pplOf && K.pplOf(k, g.f); return p ? p[0] : 0; };
  for (const s of [0, 1]) { const D = new Set(g.S[s].map(m => m.k && BYK.get(m.k).d)), L = g.P[s].filter(k => k && !D.has(BYK.get(k).d) && setsOf([k], g.f).length).sort((a, b) => rate(b) - rate(a)); while (g.S[s].length < Math.min(N, g.P[s].length) && L.length) g.S[s].push({k:L.shift(), mk:null, it:'', ab:'', mv:[], un:1}); }
  return g;
}
const setsOf = (ks, f) => { const g = L => L.map(k => K.SETS[k]).filter(Boolean).flatMap(S => S[f] && S[f].length ? S[f] : S[f === 'd' ? 's' : 'd'] || []), L = g(ks); return L.length ? L : g(K.MONS.filter(x => x.d === BYK.get(ks[0]).d).map(x => x.k)); };
/* the most likely set: everything seen in the battle, the rest from the common set that fits best; for your side your team in the guide, if it is the same Pokémon */
function setOf(m, f, own) {
  const d = BYK.get(m.k).d, t0 = own && K.TEAM.find(t => BYK.get(t.k).d === d && (!m.mk || BYK.get(t.k).k === m.mk) && m.mv.every(n => t.mv.some(x => norm(x) === norm(n))));
  const L = setsOf([m.mk || m.k, m.k], f), fit = s => m.mv.filter(n => s.mv.some(x => norm(x) === norm(n))).length + (m.it && s.it === m.it ? .5 : 0) + (m.ab && s.ab === m.ab ? .25 : 0);
  const s = t0 || L.slice().sort((a, b) => fit(b) - fit(a))[0]; if (!s) return null;
  const mg = m.mk || (t0 && BYK.get(t0.k).tag ? t0.k : null), base = BYK.get(m.k), it = mg ? MS[mg] : m.it || s.it, mm = mg && BYK.get(mg);
  const o = {mv:[...new Set([...m.mv, ...s.mv.filter(Boolean)])].slice(0, 4).map(n => ({n})), nat:s.nat, ev:s.sp.slice(), i:it, lv:50, own:t0 ? 1 : 0}, ab = m.ab || (mg && !t0 ? K.abOf(base)[0].n : s.ab);
  return {b:Object.assign({m:base, ab:{n:ab}}, o), g:mm ? Object.assign({m:mm, ab:{n:K.abOf(mm)[0].n}, _real:{ab:{n:ab}}}, o) : null};
}
/* the position before a turn, your side first */
function pos(g, t, me) {
  const T = g.T[t], sd = s => { const Q = T.s[s]; let mega = 0; const m = g.S[s].map((x, i) => { const v = g.V[s][i], q = Q.m[i]; if (q && q.mg) mega = 1; const use = v.g && (s !== me || (q && q.mg)) ? v.g : v.b; return Object.assign({v:use}, q || {hp:100, fr:1}); });
    return {a:Q.a.filter(i => i != null), tw:Q.tw, hz:Q.hz, scr:{reflect:Q.ref, lightscreen:Q.ls, auroraveil:Q.av}, mega:mega || s !== me, m}; };
  return {f:g.f, turn:T.t - 1, wx:T.fd.wx, wxT:T.fd.wt, ter:T.fd.ter, terT:T.fd.et, tr:T.fd.tr, s:[sd(me), sd(1 - me)]};
}
/* Encore left no choice of move, or it sits in Dondozo's mouth */
const forced = q => !!(q && (q.enc || q.cm));
const nm = k => LP(BYK.get(k).n), monN = (s, i) => { const m = R.g.S[s === 0 ? R.me : 1 - R.me][i]; return m ? nm(m.mk || m.k) : '?'; };
const actT = (a, i, T) => { const Q = T.s[R.me], who = Q.a[i]; if (who == null || !a) return ''; const mv = a.m && K.MV[K.MVN[a.m]]; return a.w != null ? `${monN(0, who)}: ${tr('simSw', monN(0, a.w))}` : `${monN(0, who)}: ${LM(mv ? mv.n : a.m)}${a.t && a.t[0] === 1 && T.s[1 - R.me].a.length > 1 && mv && !K.spread(mv) && (mv.c || SIMX.targetsFoe(mv)) ? ' → ' + monN(1, a.t[1]) : ''}`; };
const pc = x => Math.round(x * 100) + '%';
async function load(txt) {
  txt = String(txt || '').trim(); URLT = txt.length < 300 ? txt : ''; if (!txt) return; R = {busy:1}; draw();
  try {
    if (!KEY) KEY = await (await fetch('keyof.json')).json(); let log = txt;
    if (!/\|turn\|1\b/.test(txt)) {
      const m = /(?:replay\.pokemonshowdown\.com|psim\.us\/r)\/([a-z0-9][a-z0-9-]*)/i.exec(txt) || /^((?:gen\d+)?[a-z0-9]+-\d+(?:-[a-z0-9]+)?)$/i.exec(txt); if (!m) { R = {err:tr('rpBadL')}; return; }
      const r = await fetch('https://replay.pokemonshowdown.com/' + m[1].toLowerCase() + '.json').catch(() => null); if (!r) { R = {err:tr('rpNet')}; return; } if (!r.ok) { R = {err:tr('rpNone')}; return; } log = (await r.json()).log || '';
    }
    const g = parse(log); if (!g.f || !g.T.length) { R = {err:tr('rpNone')}; return; } if (g.bad || g.S.flat().some(m => !m.k)) { R = {err:tr('rpMon', g.bad || '?')}; return; }
    const has = s => g.P[s].filter(k => k && K.TEAM.some(t => BYK.get(t.k).d === BYK.get(k).d)).length; R = {g, me:null, hint:has(0) > 3 && has(0) > has(1) ? 0 : has(1) > 3 && has(1) > has(0) ? 1 : null};
  } catch (e) { console.warn('replay', e); R = {err:tr('rpNone')}; } finally { draw(); }
}
async function go(me) {
  const g = R && R.g; if (!g || R.run) return; R = {g, me, run:1, i:0, rows:[], n:0}; const my = R;
  g.V = g.S.map((L, s) => L.map(m => setOf(m, g.f, s === me))); if (g.V.flat().some(v => !v)) { R = {err:tr('rpMon', '?')}; draw(); return; }
  const J = []; g.T.forEach((T, t) => { const c = T.s[me].a.map((i, k) => { const x = T.c[me][k]; return i == null ? undefined : !x || x.no || forced(T.s[me].m[i]) ? null : x.w != null ? {w:x.w} : {m:x.m, t:x.t ? [x.t[0] === me ? 0 : 1, x.t[1]] : null}; }).filter(x => x !== undefined); if (T.s.every(q => q.a.some(i => i != null && q.m[i] && q.m[i].hp > 0))) J.push([t, c]); });
  my.n = J.length; draw(); const off = () => R !== my;
  const one = async ([t, c]) => { if (off()) return; let r = null; try { r = await SIMX.judge(pos(g, t, me), c, 4100 + t); } catch (e) { console.warn('turn', t + 1, e); } if (off()) return; my.i++; if (r) my.rows.push(Object.assign({t}, r)); prog(); };
  if (SIMX.par()) await Promise.all(J.map(one)); else for (const x of J) { await one(x); await new Promise(q => setTimeout(q, 0)); }
  if (off()) return; my.rows.sort((a, b) => a.t - b.t); my.run = 0; draw(); const e = document.getElementById('rpres'); if (e) e.scrollIntoView({block:'start', behavior:'smooth'});
}
/* checked on 6,800 turns of real battles: the win chance fits well, but a "better" move was worth only about a quarter of what the engine expected (sets and plans it can't see) */
const REAL = .25, bad = r => r.my && !r.same && r.best - r.me >= .1 && r.best - r.me > 2 * r.se, pts = r => Math.round((r.best - r.me) * REAL * 100);
function resH() {
  const g = R.g, W = R.rows, B = W.filter(bad), turns = W.slice(0, -1).map((r, i) => ({r, to:W[i + 1], d:r.v - W[i + 1].v})).filter(x => Math.abs(x.d) >= .12 && (g.w < 0 || (x.d > 0) === (g.w !== R.me))).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2).sort((a, b) => a.r.t - b.r.t), won = g.w === R.me, own = g.V[R.me].filter(v => v.b.own).length;
  const kept = W.filter(r => r.my).length, head = `<p class="res ${won ? 'w' : 'l'}"><b>${E(tr(won ? 'sWin' : g.w < 0 ? 'rpTie' : 'sLose'))}</b></p><p class="sm"><b>${E(B.length ? tr('rpSum', kept - B.length, kept) : tr('rpClean', kept))}</b></p>`;
  const row = r => { const T = g.T[r.t], b = bad(r), my = r.my ? r.my.map((a, i) => actT(T.c[R.me][i] && !T.c[R.me][i].no ? a : 0, i, T)).filter(Boolean).join(' · ') : '', be = b ? r.L[0].a.map((a, i) => actT(a, i, T)).filter(Boolean).join(' · ') : '';
    return `<div class="${b ? 'adv ' : ''}rpt"><p class="sm"><b>${E(tr('lgTurn', T.t))}</b> · ${E(tr('rpCh', pc(r.v)))}</p><span class="pbar"><i style="width:${Math.round(r.v * 100)}%"></i></span>${my ? `<p class="sm">${b ? '💡' : '✅'} ${E(my)}</p>` : `<p class="sm mu">${E(tr('rpNoAct'))}</p>`}${b ? `<p class="sm"><b>${E(tr('rpBet', be))}</b> <small class="mu">${E(tr('rpPts', pts(r)))}</small></p>` : ''}</div>`; };
  return `<div id="rpres">${head}${turns.length ? `<p class="sm">🔀 ${E(tr('rpBig', turns.map(x => tr('lgTurn', g.T[x.r.t].t) + ' (' + pc(x.r.v) + ' → ' + pc(x.to.v) + ')').join(', ')))}</p>` : ''}${W.map(row).join('')}${g.cut ? `<p class="mu sm">${E(tr('rpCut', g.cut))}</p>` : ''}<p class="mu sm">${E(tr('rpNote'))}${own ? ' ' + E(tr('rpOwn', own)) : ''}</p></div>`;
}
const progT = () => tr('rpProg', R.i, R.n || '…');
function prog() { const a = document.getElementById('rpp'), b = document.getElementById('rpb'); if (a) a.textContent = '⏳ ' + progT(); if (b) b.style.width = (R.n ? R.i / R.n * 100 : 0) + '%'; }
function body() {
  const inp = `<label for="rpu" class="sm"><b>${E(tr('rpIn'))}</b></label><textarea id="rpu" rows="2" spellcheck="false" placeholder="https://replay.pokemonshowdown.com/…">${E(URLT)}</textarea><div class="bar"><button data-c="rvgo"${R && (R.busy || R.run) ? ' disabled' : ''} class="${R && R.g ? 'sm' : 'on'}">🔗 ${E(tr('rpGo'))}</button></div>`;
  if (!R) return inp; if (R.busy) return inp + `<p class="sm" role="status">⏳</p>`; if (R.err) return inp + `<p class="sm warn" role="status">⚠ ${E(R.err)}</p>`;
  if (R.me == null) return inp + `<p class="sm"><b>${E(tr('rpWho'))}</b></p>${[0, 1].map(s => `<div class="adv"><div class="pkr sm2">${R.g.P[s].filter(Boolean).map(k => `<span class="pk br">${spr(k, 0, 'ps', '')}<small>${E(nm(k))}</small></span>`).join('')}</div><div class="bar"><button data-c="rvme:${s}" class="sm${R.hint === s || R.hint == null ? ' on' : ''}">${E(tr('rpMe'))}</button></div></div>`).join('')}`;
  if (R.run) return inp + `<p class="sm" role="status" id="rpp">⏳ ${E(progT())}</p><span class="pbar"><i id="rpb" style="width:${R.n ? R.i / R.n * 100 : 0}%"></i></span><div class="bar"><button data-c="rvstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`;
  return inp + resH();
}
function draw() { const e = document.getElementById('rpx'); if (e) e.innerHTML = body(); }
window.RPLV = {html:() => `<details class="c rpv"${R ? ' open' : ''}><summary><b>🔗 ${E(tr('rpT'))}</b></summary><p class="mu sm">${E(tr('rpP'))}</p><div id="rpx">${body()}</div></details>`,
  click(q, v) { if (q === 'rvgo') load((document.getElementById('rpu') || {}).value); else if (q === 'rvme') go(+v); else if (q === 'rvstop') { if (R && R.g) R = {g:R.g, me:null}; draw(); } else return false; return true; }, load, go, get R() { return R; }, parse, pos, key(k) { KEY = k; }, sets(g, me) { g.V = g.S.map((L, s) => L.map(m => setOf(m, g.f, s === me))); }};
})();
