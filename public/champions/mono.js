/* Mono-type: all six Pokémon share one type. A finished, tested team per type, the type's Pokémon with their move pools, weak spots and who covers them,
   a test and a swap search for your own team, and a knockout cup of 16 types. Data: mono.json (tools/champions/mono.js: tournaments on Limitless;
   mono_rate.js: the strongest team per type and how strong each type is, found by test battles). Loaded only when needed */
(() => {
'use strict';
const K = window.CHK, {E, tr, LP, LM, LI, LA, LN, LT, spr, tb, nf, LS} = K, $ = s => document.querySelector(s);
let D = null, LD = 0, Y = LS.g('monoy', -1), VAR = 0, OP = new Set(), MSG = '', Q = '', RUN = null, RES = null, IMP = null, ALL = 0, WK = 0, VO = 0;
let CUP = LS.g('mcup', null), B3 = LS.g('mcb3', 0);
const pc = x => Math.round(x * 100) + '%', nm = k => K.BYK.has(k) ? LP(K.BYK.get(k).n) : '', clone = x => JSON.parse(JSON.stringify(x)), sleep = ms => new Promise(r => setTimeout(r, ms));
const redo = () => K.rerender();
function load() {
  if (D || LD) return; LD = 1;
  fetch('mono.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { D = j; LD = 0; redo(); }).catch(() => { LD = 2; if ($('#p-mono') && !$('#p-mono').hidden) redo(); });
}
const w = i => D.words[i];
const fit = (m, y) => m.t.includes(y) && K.baseOf(m).t.includes(y);
const isMono = (T, y) => T.length > 0 && T.every(t => fit(K.BYK.get(t.k), y));
/* a set from the file; stat points are never on a team sheet, so they come from the sets people use */
const mk = ([k, i, a, n, m]) => { const x = {k, it:w(i), ab:w(a), nat:w(n), mv:m.map(w), r:''}; x.sp = K.fillSp(x).slice(); return x; };
const full = ([k, it, ab, nat, mv, sp]) => ({k, it, ab, nat, mv:mv.slice(), sp:sp.slice(), r:''});
/* the teams of a type: what the search found first, then the tournament teams */
function teams(y) {
  const o = D.best && D.best[y] ? D.best[y].map(([v, i, L]) => ({v, t:i >= 0 ? D.teams[i] : null, i, mons:L.filter(x => K.BYK.has(x[0])).map(full)})) : [], got = new Set(o.map(x => x.i));
  D.teams.forEach((t, i) => { if (t[0] === y && !got.has(i)) o.push({t, i, get mons() { return t[7].filter(x => K.BYK.has(x[0])).map(mk); }}); }); return o;
}
const str = y => D.sim ? D.sim[y][0] : 50, order = () => Array.from({length:18}, (x, i) => i).sort((a, b) => str(b) - str(a));
const setsOf = k => D && D.sets[k] ? D.sets[k].map(s => mk([k, ...s])) : [];
/* the type's Pokémon, the ones people bring most first */
const pool = y => { const u = new Map(D.use[y]); return K.MONS.filter(m => !K.battleForm(m) && fit(m, y)).map(m => [m, u.get(m.k) || 0]).sort((a, b) => b[1] - a[1] || b[0].bst - a[0].bst); };
const setFor = k => { const a = setsOf(k)[0]; if (a) return a; const s = K.setOf(k, 'd'); return K.fromSet(k, s); };

/* ---------- the page ---------- */
const typ = y => tb([y]);
const setL = t => `<p class="sm"><b>${t.it ? E(LI(t.it)) : '—'}</b> · ${E(LA(t.ab))} · ${E(LN(t.nat))}<br>${E(K.spLine(t.sp))}</p>`;
const mvL = (L, c) => `<p class="mnm">${L.map(n => { const v = K.MV[K.MVN[K.norm(n)]]; return `<i${v ? ` style="--tc:${K.TC[v.t]}"` : ''}>${E(LM(n))}${c && v && v.p ? ` <small>${v.p}</small>` : ''}</i>`; }).join('')}</p>`;
const monL = t => `<div class="mnr">${spr(t.k, 0, 'csp', '')}<div><b>${E(nm(t.k))}</b> ${tb(K.BYK.get(t.k).t)}${setL(t)}${mvL(t.mv)}</div></div>`;
const row6 = L => `<div class="pkr mn6">${L.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', nm(t.k))}<small>${E(nm(t.k))}</small></span>`).join('')}</div>`;
const back = () => `<button data-c="mny:-1" class="sm">‹ ${E(tr('mnAll'))}</button>`;
function html() {
  load(); if (!D) return `<h1 class="lkh">${E(tr('mnTab'))}</h1><p class="mu">${LD === 2 ? E(tr('mnErr')) : '⏳'}</p>`;
  if (Y < 0) return `<h1 class="lkh">🎨 ${E(tr('mnT'))}</h1><p class="mu">${E(tr('mnP'))}</p>${CUP ? cupH() : ''}
<h2>${E(tr('mnPick'))}</h2><p class="mnh"><button data-c="mnwh">🎡 ${E(tr('whB'))}</button> ${window.TUT ? TUT.btn('cup') : ''}</p><div class="mng">${order().map((y, i) => `<button data-c="mny:${y}" style="--tc:${K.TC[y]}"><b>${E(LT(y))}</b><span>${str(y)}%</span>${typeImg(y, 'mngl')}</button>`).join('')}</div><p class="mu sm">${E(tr('mnS'))}</p>
${CUP ? '' : cupH()}${vidH()}<p class="mu sm">${E(tr('mnSrc', D.ev.length, nf(D.ev.reduce((s, e) => s + (e[3] || 0), 0))))} <a href="https://limitlesstcg.com/" target="_blank" rel="noopener">Limitless</a></p>`;
  const y = Y, T = teams(y), t = T[VAR % T.length], [n, a, b] = D.w[y], S = D.sim && D.sim[y][1], O = S ? S.map((v, i) => [i, v]).filter(x => x[1] != null).sort((p, q) => q[1] - p[1]) : [], mine = isMono(K.TEAM, y);
  return `<div class="bar mnb">${back()}</div><h1 class="lkh">${typ(y)} ${E(tr(mine ? 'mnMine' : VAR % T.length ? 'mnNx' : 'mnTm', LT(y)))}</h1>${MSG ? `<p class="adv" role="status">✅ ${E(MSG)}</p>` : ''}
${mine ? mineH(y) + (t ? `<details class="c"${OP.has('best') ? ' open' : ''} data-mn="best"><summary><b>🏅 ${E(tr('mnTm', LT(y)))}</b></summary>` : '') : ''}${t ? `<section class="${mine ? '' : 'c'}">${row6(t.mons)}<p class="sm">${t.v ? `🏅 <b>${E(tr('mnTmW', t.v + '%'))}</b> ` : ''}${E(t.t ? tr('mnBy', t.t[6], t.t[5], w(t.t[4])) : tr('mnFnd'))}</p>
<div class="bar"><button data-c="mnuse" class="on">✨ ${E(tr('mnUse'))}</button>${T.length > 1 ? `<button data-c="mnnx" class="sm">🔄 ${E(tr('mnNx'))} ${VAR % T.length + 1}/${T.length}</button>` : ''}</div>
<details${OP.has('set') ? ' open' : ''} data-mn="set"><summary><b>${E(tr('mnSets'))}</b></summary>${t.mons.map(monL).join('')}</details></section>${mine ? '</details>' : ''}` : ''}
<section class="c"><p class="sm">🏟️ ${E(tr('mnReal', n, a + b ? pc(a / (a + b)) : '—'))}${n < 20 ? ' ' + E(tr('mnFew')) : ''}</p>${O.length ? `<div class="mngb"><p class="sm">👍 ${E(tr('mnGood'))}: ${O.slice(0, 4).map(([i, v]) => typ(i) + ' ' + v + '%').join(' ')}</p><p class="sm">⚠️ ${E(tr('mnBad'))}: ${O.slice(-4).reverse().map(([i, v]) => typ(i) + ' ' + v + '%').join(' ')}</p></div>` : ''}</section>
${window.NETT ? `<div class="bar"><button data-c="mnnet">👥 ${E(NET.t('moB'))}: ${E(NET.t('btn'))}</button></div>` : ''}${weakH(y)}${cupH(y)}${poolH(y)}`;
}
/* your own team, when it fits the type: test it, look for a better Pokémon */
function mineH(y) {
  const T = K.TEAM, key = JSON.stringify(T) + y, r = RES && RES.key === key ? RES : null, m = IMP && IMP.key === key ? IMP : null;
  const prog = RUN ? `<p class="sm" role="status" id="mnp">⏳ ${E(tr('chSwProg', pc(RUN.p)))}</p><span class="pbar"><i id="mnpb" style="width:${pc(RUN.p)}"></i></span><div class="bar"><button data-c="mnstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>` : '';
  return `<section class="c">${row6(T)}<details${OP.has('mset') ? ' open' : ''} data-mn="mset"><summary><b>${E(tr('mnSets'))}</b> <small class="mu">${T.length}/6</small></summary>${T.map(monL).join('')}</details><div class="bar">${T.length < 6 ? `<button data-c="mnfill" class="on">✨ ${E(tr('mnFill'))}</button>` : ''}<button data-c="go:team:my" class="sm">✏️ ${E(tr('mnEdit'))}</button></div>
${prog || (T.length > 3 ? `<div class="bar"><button data-c="mntest" class="${r ? 'sm' : 'on'}">🎯 ${E(tr('mnChk'))}</button>${T.length === 6 ? `<button data-c="mnimp" class="sm">🔧 ${E(tr('mnImp'))}</button>` : ''}</div>` : '')}
${r ? `<p class="sm" role="status"><b>${E(tr('mnChkR', pc(r.v)))}</b></p><p class="sm">👍 ${r.L.slice(0, 3).map(([i, v]) => typ(i) + ' ' + pc(v)).join(' ')}</p><p class="sm">⚠️ ${r.L.slice(-3).reverse().map(([i, v]) => typ(i) + ' ' + pc(v)).join(' ')}</p>` : ''}
${m ? m.L.length ? m.L.map((x, j) => `<div class="adv"><p class="sm"><b>🔧 ${E(tr('chFixSwap', nm(T[x.i].k), nm(x.t.k)))}</b></p><p class="sm">${spr(T[x.i].k, 0, 'ps', '')} → ${spr(x.t.k, 0, 'ps', '')} <b>${pc(m.base)} → ${pc(x.w)}</b></p>${setL(x.t)}${mvL(x.t.mv)}<div class="bar"><button data-c="mnok:${j}" class="sm on">✅ ${E(tr('chFixOk'))}</button></div></div>`).join('') : `<p class="sm" role="status">👍 ${E(tr('mnImpN'))}</p>` : ''}</section>`;
}
/* what beats the type, and who of the type takes it well or hits back */
function weakH(y) {
  const W = K.TY.map((n, a) => a).filter(a => K.EF[a][y] > 1); if (!W.length) return '';
  const P = pool(y).slice(0, 60);
  return `<details class="c"${OP.has('weak') ? ' open' : ''} data-mn="weak"><summary><b>🛡️ ${E(tr('mnWk'))}</b> ${W.map(typ).join(' ')}</summary>${W.map(a => {
    const s = P.map(([m, u]) => [m, Math.min(...K.abOf(m).map(b => K.dm(a, m.t, b.n)))]).filter(x => x[1] <= 1).sort((p, q) => p[1] - q[1]).slice(0, 5);
    const h = []; for (const [m, u] of P) { if (h.length > 3) break; const v = K.learn(m).filter(v => v.p >= 65 && v.c !== 2 && K.EF[v.t][a] > 1 && m.s[v.c ? 3 : 1] >= 80 && !/^(focuspunch|dreameater|lastresort|steelbeam|hyperbeam|gigaimpact|blastburn|frenzyplant|hydrocannon|futuresight|selfdestruct|explosion|mistyexplosion|solarbeam|solarblade|skyattack|meteorbeam|electroshot|fly|dig|dive|bounce|phantomforce|burnup|doubleshock)$/.test(v.k)).sort((p, q) => (m.t.includes(q.t) ? 1.5 : 1) * q.p - (m.t.includes(p.t) ? 1.5 : 1) * p.p)[0]; if (v) h.push([m, v]); }
    return `<div class="mnw"><p>${typ(a)}</p><p class="sm">🛡️ ${s.length ? s.map(([m, x]) => `${E(LP(m.n))} <small>×${x === .5 ? '½' : x === .25 ? '¼' : x}</small>`).join(', ') : E(tr('mnNo'))}</p><p class="sm">⚔️ ${h.length ? h.map(([m, v]) => `${E(LP(m.n))}: ${E(LM(v.n))}`).join(', ') : E(tr('mnNo'))}</p></div>`; }).join('')}<p class="mu sm">${E(tr('mnWkP'))}</p></details>`;
}
/* every Pokémon of the type: its set, and its whole move pool */
function poolH(y) {
  const q = K.snorm(Q), P = pool(y), F = q ? P.filter(([m]) => K.norm(m.n).includes(q) || K.snorm(LP(m.n)).includes(q) || window.NAMES.hit(m.n, q)) : P, L = ALL || q ? F : F.slice(0, 12), used = new Set(K.TEAM.map(t => t.k));
  return `<section class="c"><h2>🧩 ${E(tr('mnBld'))}</h2><p class="mu sm">${E(tr('mnBldP', P.length))}</p><input id="mnq" type="search" autocomplete="off" value="${E(Q)}" placeholder="${E(tr('chSearch'))}" aria-label="${E(tr('chSearch'))}"><div class="mnl">${L.map(([m, u]) => {
    const on = OP.has(m.k); return `<div class="mnp${on ? ' on' : ''}"><button data-c="mno:${m.k}" aria-expanded="${on}">${spr(m.k, 0, 'ps', '')}<span><b>${E(LP(m.n))}</b> ${tb(m.t)}</span>${u ? `<small>${u}%</small>` : ''}</button><button data-c="mnadd:${m.k}" class="mna"${used.has(m.k) ? ' disabled' : ''} aria-label="${E(tr('mnAdd') + ': ' + LP(m.n))}">${used.has(m.k) ? '✓' : '＋'}</button>${on ? moreH(m) : ''}</div>`; }).join('') || `<p class="mu sm">${E(tr('chNone'))}</p>`}</div>${!ALL && !q && F.length > 12 ? `<button data-c="mnall" class="sm">${E(tr('mnShow', F.length))}</button>` : ''}</section>`;
}
function moreH(m) {
  const t = setFor(m.k), ex = (D.mvs[m.k] || []).map(w).filter(n => !t.mv.includes(n)), L = K.learn(m), by = new Map(); L.forEach(v => { if (!by.has(v.t)) by.set(v.t, []); by.get(v.t).push(v); });
  const own = v => m.t.includes(v.t), G = [...by].sort((a, b) => (m.t.includes(b[0]) ? 1 : 0) - (m.t.includes(a[0]) ? 1 : 0) || b[1].length - a[1].length);
  return `<div class="mnd">${setL(t)}${mvL(t.mv)}${ex.length ? `<p class="mu sm">${E(tr('mnEx'))}</p>${mvL(ex)}` : ''}<details><summary><b>${E(tr('mnMore', L.length))}</b></summary>${G.map(([a, V]) => `<div class="mnt">${typ(a)}${mvL(V.sort((p, q) => (q.p || 0) - (p.p || 0)).map(v => v.n), 1)}</div>`).join('')}</details><button data-c="mnadd:${m.k}" class="sm on"${K.TEAM.some(x => x.k === m.k) ? ' disabled' : ''}>＋ ${E(tr('mnAdd'))}</button></div>`;
}
/* the tournament from the video */
function vidH() {
  const v = D.vid; if (!v) return ''; const G = [0, 1, 2, 3, 4].map(g => D.sheet.map((x, y) => [x, y]).filter(x => x[0] === g).map(x => x[1])), win = v.top[0];
  return `<details class="c"${OP.has('vid') ? ' open' : ''} data-mn="vid"><summary><b>📺 ${E(tr('mnVid'))}</b></summary><p class="sm">${E(tr('mnVidP', v.n, win[2], LT(win[1]), win[3]))}</p><ul class="spl">${v.top.map(([r, y, n, rec, L]) => `<li><b>${r}.</b><span>${typ(y)} ${E(n)} <small class="mu">${E(rec)}</small><br>${L.map(k => spr(k, 0, 'ps', nm(k))).join('')}</span></li>`).join('')}</ul><p class="sm">${E(tr('mnVidR'))}</p>${G.map((L, g) => L.length ? `<p class="sm"><b>${E(tr('mnSh' + g))}</b><br>${L.map(typ).join(' ')}</p>` : '').join('')}<p class="sm"><a href="https://play.limitlesstcg.com/tournament/6b204b200b0fde77631de125/standings" target="_blank" rel="noopener">Limitless ↗</a></p></details>`;
}

/* ---------- the cup: 16 types, one knockout bracket ---------- */
const beat = (a, b) => .5 + ((D.sim && D.sim[a][1][b] != null ? D.sim[a][1][b] : 50) - 50) / 100 * .8;
const RN = r => tr('mnR' + r), rival = c => { const R = c.R[c.r], i = R.indexOf(c.y); return R[i ^ 1]; };
function draw(c) { const y = rival(c), T = D.teams.map((t, i) => [t, i]).filter(x => x[0][0] === y); c.o = {y, i:c.r < 2 && T.length ? T[Math.random() * T.length | 0][1] : -1}; c.w = c.l = 0; }
function cupNew(y) {
  const o = Array.from({length:18}, (x, i) => i).filter(i => i !== y); for (let a = o.length - 1; a > 0; a--) { const b = Math.random() * (a + 1) | 0; [o[a], o[b]] = [o[b], o[a]]; }
  const L = o.slice(0, 15); L.splice(Math.random() * 16 | 0, 0, y); CUP = {y, b3:B3, r:0, R:[L]}; draw(CUP); LS.s('mcup', CUP);
}
/* everybody else's battles of a round: the type that wins more test battles usually gets through */
function nextR(c, won) { const R = c.R[c.r], n = []; for (let i = 0; i < R.length; i += 2) { const a = R[i], b = R[i + 1]; n.push(a === c.y || b === c.y ? won === (a === c.y) ? a : b : Math.random() < beat(a, b) ? a : b); } c.R.push(n); c.r++; }
function end(e, o) {
  const c = CUP; if (!o || !o.mc || e.auto || !D || !c || c.done || c.o.y !== o.mc - 1) return;
  e.win ? c.w++ : c.l++; const need = c.b3 ? 2 : 1;
  if (c.w >= need) { nextR(c, true); if (c.R[c.r].length === 1) c.done = 1; else draw(c); c.last = 1; }
  else if (c.l >= need) { c.out = c.r; nextR(c, false); while (c.R[c.r].length > 1) nextR(c, false); c.done = 2; c.last = 0; } else c.last = 2;
  LS.s('mcup', CUP);
}
const cupMsg = c => c.done === 1 ? `🏆 ${tr('mnWon', LT(c.y))}` : c.done ? tr('mnLost', RN(c.out), LT(c.R[c.R.length - 1][0])) : `${RN(c.r)}: ${LT(c.y)} – ${LT(c.o.y)}${c.b3 ? ` · ${c.w}:${c.l}` : ''}`;
function cupBar(c) { return c.done ? `<button data-c="mncupn" class="on">↺ ${E(tr('mnNew'))}</button>` : isMono(K.TEAM, c.y) && K.TEAM.length === 6 ? `<button data-c="mncup" class="on">⚔️ ${E(tr('mnNext'))}</button><button data-c="mncupx" class="sm">${E(tr('mnQuit'))}</button>` : `<button data-c="mncupt" class="on">✨ ${E(tr('mnUse'))}: ${E(LT(c.y))}</button><button data-c="mncupx" class="sm">${E(tr('mnQuit'))}</button>`; }
function cupH(y) {
  const c = CUP;
  if (c && (y == null || c.y === y)) return `<section class="c mnc"><h2>🏆 ${E(tr('mnCup'))}</h2><p><b role="status">${E(cupMsg(c))}</b></p>${!c.done && !(isMono(K.TEAM, c.y) && K.TEAM.length === 6) ? `<p class="sm">⚠️ ${E(tr('mnNeed', LT(c.y)))}</p>` : ''}<div class="bar">${cupBar(c)}</div><details${OP.has('cup') ? ' open' : ''} data-mn="cup"><summary><b>${E(tr('mnBr'))}</b></summary>${c.R.map((R, r) => R.length === 1 ? `<p class="sm">🏆 ${typ(R[0])}</p>` : `<p class="mu sm"><b>${E(RN(r))}</b></p><div class="mnk">${R.filter((x, i) => !(i & 1)).map((a, j) => { const b = R[2 * j + 1], n = c.R[r + 1]; return `<span${a === c.y || b === c.y ? ' class="me"' : ''}>${[a, b].map(x => `<i${n && n[j] !== x ? ' class="off"' : ''}>${typ(x)}</i>`).join('')}</span>`; }).join('')}</div>`).reverse().join('')}</details></section>`;
  if (y == null) return `<section class="c"><h2>🏆 ${E(tr('mnCup'))}</h2><p class="sm">${E(tr('mnCupP'))}</p></section>`;
  return `<section class="c"><h2>🏆 ${E(tr('mnCup'))}</h2><p class="sm">${E(tr('mnCupP'))}</p><div class="tb">${[0, 1].map(v => `<button data-c="mnb3:${v}" class="sm${B3 === v ? ' on' : ''}" aria-pressed="${B3 === v}">${E(tr(v ? 'mnB3' : 'mnB1'))}</button>`).join('')}</div><div class="bar"><button data-c="mncupn" class="on">🏆 ${E(tr('mnGo', LT(y)))}</button></div></section>`;
}
function fight() {
  const c = CUP, sx = K.simReady(); if (!c || c.done || !sx || sx.live || sx.busy) return; const o = c.o, t = o.i >= 0 && D.teams[o.i], b = !t && teams(o.y)[0], tt = t || b.t;
  K.foe(Object.assign({n:`${tr('mnCup')} · ${RN(c.r)} · ${LT(o.y)}`, mc:o.y + 1, mons:clone(t ? t[7].filter(x => K.BYK.has(x[0])).map(mk) : b.mons)}, tt ? {a:tt[6], t:[tt[1], tt[2], tt[3], w(tt[4]), tt[5]]} : {})); K.go('battle');
}
/* on the result screen of a cup battle */
function endH(o, win) {
  const c = CUP; if (!o || !o.mc || !c || !D) return '';
  return `<div class="adv"><p><b>🏆 ${E(cupMsg(c))}</b></p><div class="bar">${c.done ? '' : `<button data-c="mncup" class="on">⚔️ ${E(tr('mnNext'))}</button>`}<button data-c="mny:${c.y}" class="sm">🏆 ${E(tr('mnBr'))}</button></div></div>`;
}

/* ---------- actions ---------- */
function use(y, t) { const kept = K.loadTeam(t.mons); K.MNY = y; K.dbl(); return kept; }
async function job(fn) {
  const sx = K.simReady(); if (!sx || K.job() || sx.live) return; K.job(1); const me = RUN = {p:0}, off = () => me.stop; let d = 0; K.dbl();
  const prog = p => { me.p = p; const a = $('#mnp'), b = $('#mnpb'); if (a) a.textContent = '⏳ ' + tr('chSwProg', pc(p)); if (b) b.style.width = pc(p); };
  redo(); try { while (sx._test.B || sx.busy) await sleep(30); await fn(off, prog); } catch (e) { console.warn(e); } finally { RUN = null; K.job(0); K.restore(); redo(); }
}
const foes = y => Array.from({length:18}, (x, z) => z).filter(z => z !== y).map(z => ({z, L:teams(z).slice(0, 3).map(t => ({by:'', mons:t.mons}))}));
function test(y) { const T = clone(K.TEAM), key = JSON.stringify(K.TEAM) + y; job(async (off, prog) => { const F = foes(y), J = [], R = {}; let d = 0; for (let g = 0; g < 24; g += 4) for (const f of F) J.push([f, g]); await K.each(J, async ([f, g]) => { const q = await K.vsOne(T, f.L[g / 4 % f.L.length], 4, g), r = R[f.z] = R[f.z] || [0, 0]; r[0] += q.w; r[1] += q.n; prog(++d / J.length); }, off); if (off()) return; const L = Object.entries(R).map(([z, r]) => [+z, r[0] / r[1]]).sort((a, b) => b[1] - a[1]); RES = {key, L, v:L.reduce((s, x) => s + x[1], 0) / L.length}; }); }
function improve(y) {
  const T = K.TEAM, key = JSON.stringify(T) + y, C = [];
  for (const [m, u] of pool(y).slice(0, 26)) for (const t of [...setsOf(m.k), ...(setsOf(m.k).length ? [] : [setFor(m.k)])].slice(0, 2)) for (let i = 0; i < T.length; i++) { const rest = T.filter((x, j) => j !== i); if (rest.some(x => K.BYK.get(x.k).d === m.d || (x.it && x.it === t.it)) || (m.tag && rest.filter(x => K.BYK.get(x.k).tag).length > 1) || (T[i].k === t.k && T[i].it === t.it)) continue; C.push({i, t, mons:T.map((x, j) => j === i ? t : x), w:0, n:0, b:0}); }
  job(async (off, prog) => { const F = foes(y).flatMap(f => f.L), r = await K.swRace(C, F.filter((x, i) => i % 3 === 0), () => F[Math.random() * F.length | 0], off, prog); if (r) IMP = Object.assign({key}, r); });
}
function click(q, v) {
  if (q === 'mnstop') { if (RUN) RUN.stop = 1; return 1; } if (!D) { load(); return 1; }
  const sx = K.simReady(), live = sx && sx.live; MSG = '';
  if (q === 'mny') { Y = +v; LS.s('monoy', Y); VAR = 0; Q = ''; ALL = 0; OP.clear(); K.go('mono'); return 1; }
  if (q === 'mnwh') { typeWheel(Array.from({length:18}, (x, i) => ({v:i, n:LT(i), c:K.TC[i], y:i})), tr, y => click('mny', y)); return 1; }
  if (q === 'mnoff') { K.MNY = -1; redo(); return 1; }
  if (q === 'mnnx') { VAR++; redo(); return 1; }
  if (q === 'mnall') { ALL = 1; redo(); return 1; }
  if (q === 'mno') { OP.has(v) ? OP.delete(v) : OP.add(v); redo(); return 1; }
  if (q === 'mnb3') { B3 = +v; LS.s('mcb3', B3); redo(); return 1; }
  if (q === 'mntest') { test(Y); return 1; } if (q === 'mnimp') { improve(Y); return 1; }
  if (q === 'mncupx') { CUP = null; LS.s('mcup', null); redo(); return 1; }
  if (live || K.job()) return 1;
  if (q === 'mnuse') { const T = teams(Y), kept = use(Y, T[VAR % T.length]); MSG = tr('mnUsed') + (kept ? ' ' + tr('chKept') : ''); K.tsub('my'); OP.add('mset'); redo(); window.scrollTo(0, 0); return 1; }
  if (q === 'mnadd') { if (!isMono(K.TEAM, Y)) { K.keepTeam(); K.setTeam([]); } if (K.TEAM.length >= 6) { MSG = ''; const b = document.querySelector(`[data-c="mnadd:${v}"].mna`); if (b) b.textContent = '6/6'; return 1; } K.MNY = Y; K.dbl(); const t = clone(setFor(v)); if (K.TEAM.some(x => x.it && x.it === t.it)) { const o = setsOf(v).find(s => !K.TEAM.some(x => x.it === s.it)); if (o) Object.assign(t, clone(o)); } K.setTeam(K.TEAM.concat([t])); redo(); return 1; }
  if (q === 'mnfill') { K.MNY = Y; K.fillTeam(); redo(); return 1; }
  if (q === 'mnok') { const x = IMP && IMP.L[+v]; if (x) { const T = clone(K.TEAM); T[x.i] = clone(x.t); K.keepTeam(); K.setTeam(T); IMP = null; } redo(); return 1; }
  if (q === 'mncupn') { const y = Y >= 0 ? Y : CUP ? CUP.y : -1; if (y < 0) return 1; if (!(isMono(K.TEAM, y) && K.TEAM.length === 6)) use(y, teams(y)[0]); cupNew(y); redo(); return 1; }
  if (q === 'mncupt') { use(CUP.y, teams(CUP.y)[0]); redo(); return 1; }
  if (q === 'mncup') { fight(); return 1; }
  if (q === 'mnnet') { if (sx) { K.go('battle'); sx.pvp('', Y); window.scrollTo(0, 0); } return 1; }
  return 1;
}
document.addEventListener('input', e => { if (e.target.id === 'mnq') { Q = e.target.value; K.rerender(1); } });
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.mn; if (k) e.target.open ? OP.add(k) : OP.delete(k); }, true);
K.mono = {html, click, end, endH, setsOf, open(y) { Y = y; LS.s('monoy', Y); VAR = 0; Q = ''; ALL = 0; OP.clear(); K.go('mono'); }, order:() => D && K.MNY >= 0 ? pool(K.MNY).map(x => x[0].k) : [],
  best() { if (!D) { load(); return 0; } use(K.MNY, teams(K.MNY)[0]); return 1; },
  bar() { if (K.MNY < 0) return ''; load(); return `<p class="mnbar">${typ(K.MNY)} <span>${E(tr('mnOn', LT(K.MNY)))}</span><button data-c="mnoff" class="sm">✖ ${E(tr('mnOff'))}</button></p>`; },
  cupTx:() => CUP && !CUP.done ? `🏆 ${cupMsg(CUP)}` : '', get D() { return D; }, load, teams, str, order18:order, pool, setFor, isMono};
window.MONOX = K.mono;
})();
