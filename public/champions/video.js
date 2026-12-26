/* Video check: the player pastes the transcript of a video (or a team from its description). The page finds the Pokémon and the claims about them and holds
   them against tournament results and its own test battles. Plain word matching in the page: nothing is sent anywhere, no AI service. */
(() => {
'use strict';
const K = window.CHK, {E, tr, LP, norm, spr, nf} = K;
let TXT = '', V = null; /* V = {run, p, L: [{k, n}], C: claims, team, own, w, n} */
const flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const lev1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; } return x - i < 1 && y - i < 1; };
const BEAT = /\b(beats?|beating|counters?|checks?|walls?|destroys?|kills?|stops?|handles?|threatens?|crush(es)?|(one|1) ?shots?|knocks? out|schlagt|kontert|besiegt|stoppt|zerstort|killt|bat|contre|detruit|gana a|vence|derrota|batte|sconfigge|distrugge|ganha|talo)\b/;
const LOSE = /\b(los(es?|ing) to|weak (to|against)|struggles? (with|against)|scared of|afraid of|walled by|countered by|beaten by|checked by|verliert gegen|schwach gegen|angst vor|probleme (mit|gegen)|perd contre|faible (face a|contre)|pierde contra|debil (a|contra)|perde contro|debole (a|contro)|perde (para|contra)|fraco contra)\b/;
const NEG = /\b(not|never|cannot|can t|cant|doesn t|doesnt|don t|dont|won t|wont|nicht|nie|kein|ne|pas|no|non|nao)\b/;
const GOOD = /\b(best|broken|busted|strongest|overpowered|op|insane|amazing|dominant|beste[nrs]?|starkste[nrs]?|kaputt|unfair|meilleure?|cheate|mejor|rot[oa]|migliore|rott[oa]|melhor|quebrad[oa])\b/, POOR = /\b(worst|overrated|terrible|useless|garbage|trash|unviable|schlechteste[nrs]?|uberschatzt|nutzlos|surcote|inutile|peor|sobrevalorad[oa]|inutil|peggiore|sopravvalutat[oa]|pior|superestimad[oa])\b/;
let DICT = null, DL = '';
function dict() {
  if (DICT && DL === K.LANG) return DICT; DL = K.LANG; const ex = new Map(), top = [], kana = [], use = new Map(); for (const f of ['d', 's']) K.USE[f].top.forEach((x, i) => { if (!use.has(x[0])) use.set(x[0], i); });
  const w = s => flat(s).replace(/[^a-z0-9]/g, '');
  for (const m of K.MONS) { if (m.tag) continue; for (const n of new Set([m.n, LP(m.n)])) { const k = w(n); if (k.length > 2) { if (!ex.has(k) || (use.has(m.k) && !use.has(ex.get(k)))) ex.set(k, m.k); } if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(n)) kana.push([n, m.k]); } }
  /* a form or a Mega stands for its Pokémon too ("Raichu", "Rotom") */
  for (const m of K.MONS) { if (m.tag) continue; const r = Math.min(use.has(m.k) ? use.get(m.k) : 999, ...K.MONS.filter(x => x.tag && x.d === m.d && use.has(x.k)).map(x => use.get(x.k))); if (r < 90) for (const n of new Set([m.n, LP(m.n)])) { const k = w(n); if (k.length > 5) top.push([k, m.k]); } }
  return DICT = {ex, top, kana, w};
}
/* where which Pokémon is named. Captions split and misspell names ("incin roar", "rillaboom's"): up to three words are read together, one wrong letter is
   allowed in long names of popular Pokémon, and so are their usual short forms ("rilla", "incin") */
function find(txt) {
  const D = dict(), T = flat(txt.replace(/\b\d{1,2}(:\d\d){1,2}\b/g, ' ')).replace(/[’']s\b/g, '').split(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]+/).filter(Boolean), out = [];
  const hit = s => { if (s.length < 3) return null; let k = D.ex.get(s) || (s.endsWith('s') && D.ex.get(s.slice(0, -1))); if (k || !/[a-z]/.test(s)) return k; if (s.length > 7) { const f = D.top.find(([n]) => n.length > 7 && lev1(n, s)); if (f) return f[1]; } return null; };
  const short = s => { if (s.length < 5) return null; const f = new Set(D.top.filter(([n]) => n.startsWith(s) && n.length > s.length + 1).map(x => x[1])); return f.size === 1 ? [...f][0] : null; };
  for (let i = 0; i < T.length;) {
    let k = null, n = 0; for (let l = 3; l > 0 && !k; l--) if (i + l <= T.length && (l === 1 || !T.slice(i, i + l).some(x => x === 'mega'))) { k = hit(T.slice(i, i + l).join('')); n = l; } if (!k && (k = short(T[i]))) n = 1;
    if (!k) { i++; continue; }
    if (T[i - 1] === 'mega') { const d = K.BYK.get(k).d, M = K.MONS.filter(x => x.tag && x.d === d), z = T[i + n], m = M.find(x => /^[xyz]$/.test(z || '') && x.n.toLowerCase().endsWith(' ' + z)) || M.sort((a, b) => rk(a.k) - rk(b.k))[0]; if (m) k = m.k; }
    out.push({k, a:i, b:i + n}); i += n;
  }
  if (!out.length) for (const [n, k] of D.kana) { let i = -1; while ((i = txt.indexOf(n, i + 1)) >= 0) out.push({k, a:i, b:i}); }
  return {T, H:out};
}
const rk = k => { const i = K.USE[K.FMT].top.findIndex(x => x[0] === k); return i < 0 ? 999 : i; };
/* a named normal form nobody plays stands for the Mega everybody plays */
const std = k => { if (rk(k) < 999) return k; const d = K.BYK.get(k).d, L = K.USE[K.FMT].top.map(x => x[0]).filter(x => K.BYK.has(x) && K.BYK.get(x).d === d); return L[0] || k; };
function claims(T, H) {
  const out = [], seen = new Set(), add = c => { const id = [c.t, c.a, c.b || ''].join(); if (!seen.has(id)) { seen.add(id); out.push(c); } };
  for (let i = 0; i < H.length; i++) { const h = H[i], n = H[i + 1];
    if (n && n.k !== h.k && n.a - h.b > 0 && n.a - h.b <= 8) { const s = T.slice(h.b, n.a).join(' '), l = LOSE.test(s), b = !l && BEAT.test(s), ng = NEG.test(s); if (l || b) add(l !== ng ? {t:'b', a:n.k, b:h.k} : {t:'b', a:h.k, b:n.k}); }
  }
  /* "best", "terrible": about the Pokémon named just before it, else the one named right after ("the best Pokémon is ...") */
  for (let j = 0; j < T.length; j++) { const g = GOOD.test(T[j]), p = !g && POOR.test(T[j]); if (!g && !p) continue; if (NEG.test(T.slice(Math.max(0, j - 4), j).join(' '))) continue;
    const pr = H.filter(h => h.b <= j && j - h.b < 6).pop(), nx = H.find(h => h.a > j && h.a - j < 5), h = pr || nx; if (h) add({t:g ? 'g' : 'p', a:h.k}); }
  return out;
}
const setFor = k => { const f = K.FMT, S = K.SETS[k], st = S && ((S[f] || [])[0] || (S.d || [])[0] || (S.s || [])[0]); return st ? K.fromSet(k, st) : null; };
let me = 0;
async function check() {
  if (K.job() || !SIMX || SIMX.live) return; TXT = (document.getElementById('vcx') || {}).value || ''; if (!TXT.trim()) return;
  const id = ++me, f = K.FMT, P = /^\s*(Ability|EVs|SPs|Stat Points):/mi.test(TXT) || / @ /.test(TXT) ? K.parseText(TXT).out.slice(0, 6) : [], {T, H} = find(P.length ? '' : TXT), cnt = new Map(); H.forEach(h => { h.k = std(h.k); cnt.set(h.k, (cnt.get(h.k) || 0) + 1); });
  const L = [...cnt].map(([k, n]) => ({k, n})).sort((a, b) => b.n - a.n), C = claims(T, H).filter(c => c.t !== 'b' || (setFor(c.a) && setFor(c.b))), all = L.length || P.length;
  if (!all) { V = {none:1}; draw(); return; }
  let team = P.length ? P : null; if (!team) { const D = new Set(); let mg = 0; team = []; for (const x of L) { const m = K.BYK.get(x.k), s = setFor(x.k); if (!s || D.has(m.d) || team.length > 5 || (m.tag && mg)) continue; D.add(m.d); if (m.tag) mg = 1; team.push(s); } }
  V = {f, L, C:C.filter(c => c.t === 'b').slice(0, 8).concat(C.filter(c => c.t !== 'b').slice(0, 8)), team, own:P.length ? 1 : 0, run:1, p:0}; const my = V, off = () => V !== my || my.stop; K.job(1); draw();
  try {
    while (SIMX.bg || SIMX._test.B) await new Promise(r => setTimeout(r, 50));
    const BL = my.C.filter(c => c.t === 'b'), tot = BL.length * 40 + (team.length >= 4 ? 400 : 0) || 1; let dn = 0;
    for (const c of BL) { if (off()) break; const r = await SIMX.duel(K.simSet(setFor(c.a)), K.simSet(setFor(c.b)), 50, 40); c.w = (r.a + r.d / 2) / r.n; dn += 40; my.p = dn / tot; prog(); await new Promise(r => setTimeout(r, 0)); }
    if (team.length >= 4 && !off()) { if (f === 'd') await K.winLoad(); const O = f === 'd' && K.WIN && K.WIN.T ? K.WIN.T : K.oppList().filter(o => o.g === 'u' || o.g === 'x'); let w = 0, n = 0; await K.each(Array.from({length:400}, () => O[Math.random() * O.length | 0]), async o => { const q = await K.playT({mons:team, foe:o}, 1); w += q.w; n += q.n; if (n % 10 === 0) { my.p = (dn + n) / tot; prog(); } }, off); if (!off() && n) { my.w = w / n; my.n = n; } }
  } catch (e) { console.warn('video', e); } finally { K.job(0); my.run = 0; K.restore(); if (V === my) draw(); }
}
const pc = x => Math.round(x * 100) + '%', nm = k => LP(K.BYK.get(k).n), use = k => { const x = K.USE[V.f].top.find(x => x[0] === k); return x ? x[1] : 0; };
function claimH(c) {
  if (c.t === 'b') { const w = c.w, v = w == null ? '⏳' : w >= .62 ? '✅' : w <= .38 ? '❌' : '⚖️'; return `<li>${v} <b>${E(tr('vcBeats', nm(c.a), nm(c.b)))}</b>${w == null ? '' : `<br><small class="mu">${E(tr(w >= .62 ? 'vcYes' : w <= .38 ? 'vcNo' : 'vcMid', pc(w)))}</small>`}</li>`; }
  const w = K.wrOf(c.a, V.f), s = w ? w[1] : null, g = c.t === 'g', v = s == null ? '❔' : !s ? '⚖️' : (s > 0) === g ? '✅' : '❌';
  return `<li>${v} <b>${E(tr(g ? 'vcGood' : 'vcPoor', nm(c.a)))}</b><br><small class="mu">${E(w ? tr('chWr', w[0] + '%', K.USE[V.f].wr.avg + '%') : tr('vcNoData'))}</small></li>`;
}
function body() {
  const run = V && V.run, h = `<label for="vcx" class="sm"><b>${E(tr('vcIn'))}</b></label><textarea id="vcx" rows="5" spellcheck="false">${E(TXT)}</textarea><div class="bar"><button data-c="vcgo" class="on"${run ? ' disabled' : ''}>🔎 ${E(tr('vcGo'))}</button></div><details class="sm"><summary>❓ ${E(tr('vcHowT'))}</summary><p class="sm">${E(tr('vcHow1'))}</p><p class="sm">${E(tr('vcHow2'))}</p></details>`;
  if (!V) return h; if (V.none) return h + `<p class="sm warn" role="status">${E(tr('vcNone'))}</p>`;
  const L = V.L.slice(0, 12).map(x => `<li>${spr(x.k, 0, 'ps', '')}<b>${E(nm(x.k))}</b> <small class="mu">×${x.n}${use(x.k) ? ' · ' + E(tr('vcUse', use(x.k) + '%')) : ''}</small>${K.wrL(x.k, V.f)}</li>`).join(''), av = V.f === 'd' ? (K.USE.d.tt || 50) : 50;
  return h + (run ? `<p class="sm" role="status" id="vcp">⏳ ${pc(V.p)}</p><span class="pbar"><i id="vcb" style="width:${pc(V.p)}"></i></span><div class="bar"><button data-c="vcstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>` : '')
    + (V.C.length ? `<p class="sm"><b>${E(tr('vcClaims'))}</b></p><ul class="cl">${V.C.map(claimH).join('')}</ul>` : V.own ? '' : `<p class="sm mu">${E(tr('vcNoCl'))}</p>`)
    + (V.team.length >= 3 ? `<div class="adv"><p class="sm"><b>${E(tr(V.own ? 'vcTeamO' : 'vcTeam'))}</b></p><div class="pkr sm2">${V.team.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(nm(t.k))}</small></span>`).join('')}</div>${V.w != null ? `<p class="sm"><b>${V.w * 100 >= av + 5 ? '👍' : V.w * 100 >= av - 5 ? '⚖️' : '⚠️'} ${E(tr('vcTeamR', pc(V.w), nf(V.n), av + '%'))}</b></p>` : ''}${V.own ? '' : `<p class="sm mu">${E(tr('vcTeamN'))}</p>`}<div class="bar"><button data-c="vcuse" class="sm on"${run ? ' disabled' : ''}>📥 ${E(tr('chTmUse'))}</button></div></div>` : '')
    + (L ? `<p class="sm"><b>${E(tr('vcSeen'))}</b></p><ul class="cl thr">${L}</ul>` : '') + `<p class="mu sm">${E(tr('vcNote'))}</p>`;
}
function prog() { const a = document.getElementById('vcp'), b = document.getElementById('vcb'); if (a) a.textContent = '⏳ ' + pc(V.p); if (b) b.style.width = pc(V.p); }
function draw() { const e = document.getElementById('vcbx'); if (e) e.innerHTML = body(); }
window.VIDC = {html:() => `<details class="c vcd"${V ? ' open' : ''}><summary><b>📺 ${E(tr('vcT'))}</b></summary><p class="mu sm">${E(tr('vcP'))}</p><div id="vcbx">${body()}</div></details>`, stop() { if (V && V.run) V.stop = 1; }, find, claims,
  click(q) { if (q === 'vcgo') check(); else if (q === 'vcstop') this.stop(); else if (q === 'vcuse') { if (V && V.team && !K.job()) { const kept = K.loadTeam(V.team.map(t => JSON.parse(JSON.stringify(t)))); K.msg(tr('chShDone') + (kept ? ' ' + tr('chKept') : '')); } } else return false; return true; }};
document.addEventListener('input', e => { if (e.target.id === 'vcx') TXT = e.target.value; });
})();
