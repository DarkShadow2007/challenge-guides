/* Pokémon Champions guide: team builder, Pokédex with recommended sets, damage calc and the shared battle simulator (../bb2/sim.js).
   Runs entirely in the page: no server, no Claude. */
(() => {
'use strict';
const G = window.GAME, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const LS = {g(k, d) { try { const v = localStorage.getItem(G.storage + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, s(k, v) { try { localStorage.setItem(G.storage + k, JSON.stringify(v)); } catch (e) {} }};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja'];
const navL = () => { const n = (navigator.language || 'en'); return LANGS.includes(n) ? n : LANGS.find(l => l === n.slice(0, 2)) || 'en'; };
let LANG = LS.g('lang', null) || navL(); if (!LANGS.includes(LANG)) LANG = 'en';
const I18 = window.I18N || {en:{}};
const tr = (k, ...a) => { let s = (I18[LANG] && I18[LANG][k]) ?? (LANG === 'pt-PT' && I18.pt ? I18.pt[k] : undefined) ?? (I18.en && I18.en[k]) ?? k; return a.length ? String(s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? '') : s; };
let NMS = {};
const nm = (k, x) => { const T = NMS[k]; return (T && T[x]) || x; };
const LP = n => nm('p', n), LM = n => nm('m', n), LA = n => nm('a', n), LI = n => nm('i', n), LT = i => nm('t', TY[i]);
const LOC = () => LANG === 'en' ? 'en-US' : LANG === 'pt' ? 'pt-BR' : LANG === 'ja' ? 'ja-JP' : LANG;
const nf = x => Number(x).toLocaleString(LOC());
async function loadNames() { if (LANG === 'en') { NMS = {}; return; } try { const r = await fetch(G.files.names + LANG + '.json'); NMS = r.ok ? await r.json() : {}; } catch (e) { NMS = {}; } }

/* ---------- battle tables: type chart (Gen 6+), immunities from abilities, natures ---------- */
const CHART = {Normal:[[],['Rock','Steel'],['Ghost']],Fighting:[['Normal','Rock','Steel','Ice','Dark'],['Flying','Poison','Bug','Psychic','Fairy'],['Ghost']],Flying:[['Fighting','Bug','Grass'],['Rock','Steel','Electric'],[]],Poison:[['Grass','Fairy'],['Poison','Ground','Rock','Ghost'],['Steel']],Ground:[['Poison','Rock','Steel','Fire','Electric'],['Bug','Grass'],['Flying']],Rock:[['Flying','Bug','Fire','Ice'],['Fighting','Ground','Steel'],[]],Bug:[['Grass','Psychic','Dark'],['Fighting','Flying','Poison','Ghost','Steel','Fire','Fairy'],[]],Ghost:[['Ghost','Psychic'],['Dark'],['Normal']],Steel:[['Rock','Ice','Fairy'],['Steel','Fire','Water','Electric'],[]],Fire:[['Bug','Steel','Grass','Ice'],['Rock','Fire','Water','Dragon'],[]],Water:[['Ground','Rock','Fire'],['Water','Grass','Dragon'],[]],Grass:[['Ground','Rock','Water'],['Flying','Poison','Bug','Steel','Fire','Grass','Dragon'],[]],Electric:[['Flying','Water'],['Grass','Electric','Dragon'],['Ground']],Psychic:[['Fighting','Poison'],['Steel','Psychic'],['Dark']],Ice:[['Flying','Ground','Grass','Dragon'],['Steel','Fire','Water','Ice'],[]],Dragon:[['Dragon'],['Steel'],['Fairy']],Dark:[['Ghost','Psychic'],['Fighting','Dark','Fairy'],[]],Fairy:[['Fighting','Dragon','Dark'],['Poison','Steel','Fire'],[]]};
const IMM = {levitate:'Ground', flashfire:'Fire', waterabsorb:'Water', voltabsorb:'Electric', sapsipper:'Grass', stormdrain:'Water', lightningrod:'Electric', motordrive:'Electric', dryskin:'Water', eartheater:'Ground', wellbakedbody:'Fire'};
const HALF = {thickfat:['Fire','Ice'], heatproof:['Fire'], waterbubble:['Fire'], purifyingsalt:['Ghost']};
const TW = new Set(['Fire','Poison','Ground','Ghost','Dragon','Dark']);
const NATS = {Hardy:null, Lonely:[1,2], Brave:[1,5], Adamant:[1,3], Naughty:[1,4], Bold:[2,1], Docile:null, Relaxed:[2,5], Impish:[2,3], Lax:[2,4], Timid:[5,1], Hasty:[5,2], Serious:null, Jolly:[5,3], Naive:[5,4], Modest:[3,1], Mild:[3,2], Quiet:[3,5], Bashful:null, Rash:[3,4], Calm:[4,1], Gentle:[4,2], Sassy:[4,5], Careful:[4,3], Quirky:null};
const STN = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
const natm = (n, i) => { const x = NATS[n]; return !x ? 1 : x[0] === i ? 1.1 : x[1] === i ? .9 : 1; };
/* Champions stats at level 50 with perfect IVs: HP = base + SP + 75, others = (base + SP + 20) × nature */
const stats = (m, lv, nat, sp) => m.s.map((b, i) => { const p = (sp && sp[i]) || 0; return i === 0 ? b + p + 75 : Math.floor((b + p + 20) * natm(nat, i)); });
const evs = x => Array.isArray(x) ? x : (() => { const e = [0,0,0,0,0,0]; String(x || '').split('/').forEach(q => { const m = q.trim().match(/^(\d+)\s*(HP|Atk|Def|SpA|SpD|Spe)$/i); if (m) e[STN.findIndex(s => s.toLowerCase() === m[2].toLowerCase())] = +m[1]; }); return e; })();
let TY = [], TC = [], TI = {}, EF = [], MV = {}, MVN = {}, AB = {}, ABN = {}, MONS = [], MS = {}, ITEMS = {}, SETS = {}, ARCH = {d:[], s:[]};
const BYK = new Map();
const dm = (a, ts, ab) => { const k = norm(ab || ''); if (IMM[k] === TY[a]) return 0; let x = ts.reduce((p, t) => p * EF[a][t], 1); if (HALF[k] && HALF[k].includes(TY[a])) x /= 2; return x; };
const tb = ts => ts.map(t => `<span class="ty" style="background:${TC[t]};color:${TW.has(TY[t]) ? '#fff' : '#1b1b1f'}">${E(LT(t))}</span>`).join('');
const pid = k => { const m = BYK.get(k); return m && m.pid; };
const spr = (k, sh, cls, alt) => { const id = pid(k); return id ? `<img${cls ? ` class="${cls}"` : ''} src="${G.sprite(id)}" alt="${E(alt || '')}" loading="lazy" width="96" height="96" onerror="this.style.visibility='hidden'">` : ''; };
const bspr = (k, sh, alt, me, move, ko) => { const id = pid(k); if (!id) return ''; const f = G.sprite(id); return `<img class="bsp${ko ? ' ko' : ''}" src="${me ? G.spriteBack(id) : f}" alt="${E(alt || '')}" width="96" height="96"${me ? ` onerror="this.onerror=null;this.src='${f}'"` : ''}>`; };
const abOf = m => m.a.map(i => AB[i]).filter(Boolean);
const learn = m => m.L || (m.L = m.raw.map(i => MV[i]).filter(Boolean).sort((a, b) => LM(a.n).localeCompare(LM(b.n), LOC())));
const baseOf = m => m.tag ? MONS.find(x => x.d === m.d && !x.tag && x.k.endsWith('-0')) || m : m;

/* ---------- your team (saved in the browser) ---------- */
let FMT = LS.g('fmt', 'd'), TEAM = LS.g('team', []), BRING = LS.g('bring', {s:[], d:[]}), OPPS = LS.g('opps', []), OPP = 0, TAB = LS.g('tab', 'team'), EDIT = -1, DEX = null, CALC = {a:0, d:''}, SIMX = null;
const N = () => G.bring[FMT];
const save = () => { LS.s('team', TEAM); LS.s('bring', BRING); LS.s('fmt', FMT); LS.s('opps', OPPS); };
const setOf = (k, fmt, j) => { const S = SETS[k]; if (!S) return null; const L = S[fmt] || S[fmt === 'd' ? 's' : 'd'] || []; return L[j || 0] || L[0] || null; };
function fromSet(k, st) {
  const m = BYK.get(k), sp = st ? st.sp.slice() : [0,0,0,0,0,0];
  return {k, mv:st ? st.mv.slice(0, 4) : learn(m).slice(0, 4).map(x => x.n), ab:st ? st.ab : (abOf(baseOf(m))[0] || {n:''}).n, it:st ? st.it : (MS[k] || ''), nat:st ? st.nat : 'Hardy', sp, r:st ? st.r : ''};
}
/* a team member as the simulator wants it: your Megas start in their normal form holding the stone */
/* a Mega holder is simulated in its Mega form with the Mega's ability; _real.ab is the base form's ability for the turns before it Mega Evolves */
const simSet = t => { const m = BYK.get(t.k); return {m, mv:t.mv.filter(Boolean).map(n => ({n})), nat:t.nat, ev:t.sp.slice(), ab:{n:m.tag ? (abOf(m)[0] || {n:t.ab}).n : t.ab}, i:t.it, lv:G.level, _real:{ab:{n:t.ab}}}; };
const foeOf = t => { const m = BYK.get(t.k); return {m, n:m.n, lv:G.level, ab:m.tag ? (abOf(m)[0] || {n:t.ab}).n : t.ab, it:t.it, mv:t.mv.slice(), nat:t.nat, ev:t.sp.slice(), iv:null, t:m.t}; };
const spSum = sp => sp.reduce((a, b) => a + (+b || 0), 0);

/* ---------- opponents: archetype teams for the format, plus teams you paste ---------- */
const oppList = () => ARCH[FMT].map(t => ({id:t.id, n:tr('chA_' + t.id), mons:t.mons})).concat(OPPS.filter(o => o.f === FMT).map(o => ({id:'own', n:o.n, mons:o.mons, own:1})));
const MULTI_N = {s:1, d:2};
/* team preview: each side brings its best N against the other side's six (by the simulator's one-on-one matchup score); one Mega at most */
function bringBest(mine, theirs, asFoe) {
  const sc = mine.map((t, i) => ({i, mega:!!BYK.get(t.k).tag, s:theirs.reduce((a, u) => a + (asFoe ? -SIMX.matchup(simSet(u), foeOf(t)) : SIMX.matchup(simSet(t), foeOf(u))), 0)})).sort((a, b) => b.s - a.s);
  const out = []; let mg = 0;
  for (const x of sc) { if (out.length >= N()) break; if (x.mega && mg) continue; if (x.mega) mg = 1; out.push(x.i); }
  for (const x of sc) if (out.length < N() && !out.includes(x.i)) out.push(x.i);
  return out;
}
let PREV = {key:'', foe:[], best:[]};
function preview() {
  const o = oppList()[OPP]; if (!o || !SIMX || !TEAM.length) return PREV;
  const key = FMT + '|' + OPP + '|' + JSON.stringify(TEAM) + '|' + JSON.stringify(o.mons);
  if (PREV.key === key) return PREV;
  let foe = [], best = [];
  try { foe = bringBest(o.mons, TEAM, 1); best = bringBest(TEAM, o.mons, 0); } catch (e) { console.warn(e); foe = o.mons.map((x, i) => i).slice(0, N()); }
  return (PREV = {key, foe, best});
}
const bringIx = () => { const b = (BRING[FMT] || []).filter(i => i < TEAM.length); if (b.length) return b.slice(0, N()); const p = SIMX && TEAM.length > N() ? preview().best : []; return p.length ? p.slice(0, N()) : TEAM.map((t, i) => i).slice(0, N()); };
function pushTeam() {
  if (!SIMX) return;
  const ix = bringIx(), sets = ix.map(i => simSet(TEAM[i]));
  SIMX.setFmt(FMT); SIMX.setTeam(sets, G.level, OPP, 0); SIMX.setFmt(FMT);
}
const X = {
  spr, bspr, tb, tr, E, LP, LM, LI, LA, LT, nf, norm, stats, evs, dm, LS,
  get TI() { return TI; }, get TY() { return TY; }, get TC() { return TC; }, get MV() { return MV; }, get MVN() { return MVN; }, get MS() { return MS; }, get BYK() { return BYK; }, get AB() { return AB; },
  BOSS:new Proxy({}, {get:(t, p) => { const o = oppList()[+p]; return o ? {title:o.n, bc:'', bn:o.n, tag:FMT === 'd' ? 'Double battle' : '', v:[['', []]], st:0} : undefined; }}),
  CI:9999, BV:{}, LTN:n => n, multiOf:() => null, fmtOf:t => /^Double/.test(t || '') ? 'd' : '', FMT:t => t, vLab:() => '', LV:x => x, BT:b => b ? (b.title || b.bn || '') : '',
  /* the opponent's lead changes from battle to battle (one of its three likeliest), so a tested lead can't just exploit one fixed lead */
  foeLead(foes, n) { const L = FMT === 'd' ? [[0, 1], [0, 2], [1, 2]] : [[0], [1]]; if (foes.length < (FMT === 'd' ? 3 : 2)) return foes; const p = L[(n >>> 0) % L.length]; return [...p.map(i => foes[i]), ...foes.filter((f, i) => !p.includes(i))]; },
  bossFoes(bi) { const o = oppList()[bi]; if (!o) return []; const p = preview(); return (p.foe.length ? p.foe : o.mons.map((x, i) => i).slice(0, N())).map(i => foeOf(o.mons[i])); },
  real:() => [], hasMine:() => false, boxN:() => 0, defBoss:() => 0, capFor:() => G.level, pool:() => [], availPool:() => [], ttReady() {}, avWarn:() => '', loadTM() {}, ldWhy:() => '',
  aniSpeed() {}, cry() {}, cryOn:() => false, aniOn:() => false,
  oppH, pickH
};

/* ---------- battle tab: the simulator's setup with Champions' opponent choice and team preview ---------- */
function oppH() {
  const L = oppList(), o = L[OPP] || L[0];
  const p = preview(), foeShow = o ? o.mons.map((t, i) => `<span class="pk${p.foe.includes(i) ? ' br' : ''}" title="${E(LP(BYK.get(t.k).n))}">${spr(t.k, 0, 'ps', LP(BYK.get(t.k).n))}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('') : '';
  return `<p class="mu sm"><b>${E(tr('fmtL'))}</b></p><div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="${FMT === f ? 'on' : ''}" aria-pressed="${FMT === f}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div>
<label for="cop"><b>${E(tr('chOpp'))}</b></label><select id="cop">${L.map((x, i) => `<option value="${i}"${i === OPP ? ' selected' : ''}>${x.own ? '📋 ' : ''}${E(x.n)}</option>`).join('')}</select>
${o ? `<p class="mu sm">${E(o.own ? tr('chOwnT') : tr('chAD_' + o.id))}</p><div class="pkr">${foeShow}</div>${TEAM.length ? `<p class="mu sm">${E(tr('chFoeBring', N()))}</p>` : ''}` : ''}
<details class="cpaste"><summary>📋 ${E(tr('chPaste'))}</summary><p class="mu sm">${E(tr('chPasteP'))}</p><input id="cpn" type="text" placeholder="${E(tr('chPasteN'))}"><textarea id="cpt" rows="6" spellcheck="false"></textarea><div class="bar"><button data-c="padd">${E(tr('chPasteAdd'))}</button>${o && o.own ? `<button data-c="pdel">${E(tr('chPasteDel'))}</button>` : ''}</div><p class="mu sm" id="cpm" role="status"></p></details>`;
}
function pickH() {
  if (!TEAM.length) return `<p>${E(tr('chNoTeam'))}</p><div class="bar"><button class="on" data-c="tab:team">${E(tr('chGoTeam'))}</button></div>`;
  const ix = bringIx(), p = preview(), same = p.best.length && p.best.slice().sort().join() === ix.slice().sort().join();
  return `<p class="mu sm"><b>${E(tr('chBring', N(), TEAM.length))}</b></p><div class="tb ldm">${TEAM.map((t, i) => { const m = BYK.get(t.k), on = ix.includes(i); return `<button data-c="br:${i}" class="${on ? 'on' : ''}" aria-pressed="${on}">${p.best.includes(i) ? '⭐ ' : ''}${E(LP(m.n))}</button>`; }).join('')}</div>
${p.best.length && !same ? `<p class="adv cb">⭐ ${E(tr('chBest', p.best.map(i => LP(BYK.get(TEAM[i].k).n)).join(', ')))}</p><div class="bar"><button data-c="brbest">${E(tr('chUseBest'))}</button></div>` : ''}`;
}

/* ---------- Showdown text import / export ---------- */
function toText(L) {
  return L.map(t => { const m = BYK.get(t.k), sp = t.sp.map((v, i) => v ? v + ' ' + STN[i] : '').filter(Boolean).join(' / ');
    return `${m.n.replace(/^Mega /, '').replace(/ [XYZ]$/, '')}${t.it ? ' @ ' + t.it : ''}\nAbility: ${t.ab}\nLevel: 50\n${sp ? 'EVs: ' + sp + '\n' : ''}${t.nat} Nature\n${t.mv.filter(Boolean).map(x => '- ' + x).join('\n')}`; }).join('\n\n');
}
const SDN = new Map();
function findMon(name, item) {
  const n = norm(name.replace(/\(.*?\)/g, '').replace(/[-–]Mega([-–]?[XYZ])?$/i, ''));
  let base = SDN.get(n) || MONS.find(m => norm(m.n) === n || norm(LP(m.n)) === n || norm(m.sd) === n);
  if (!base) return null;
  const mega = item && MONS.find(m => m.tag && MS[m.k] === item && m.d === base.d);
  return mega || base;
}
function parseText(txt) {
  const out = [], bad = [];
  for (const blk of String(txt).replace(/\r/g, '').split(/\n\s*\n/)) {
    const L = blk.split('\n').map(x => x.trim()).filter(Boolean); if (!L.length) continue;
    const h = /^(?:.*\(([^()]+)\)|([^@(]+?))(?:\s*\((?:M|F)\))?\s*(?:@\s*(.+))?$/.exec(L[0]); if (!h) continue;
    const name = (h[1] && !/^(M|F)$/.test(h[1]) ? h[1] : (h[2] || L[0].split('@')[0])).trim(), item = h[3] ? h[3].trim() : '';
    const m = findMon(name, item); if (!m) { bad.push(name); continue; }
    const t = fromSet(m.k, setOf(m.k, FMT)); t.it = item || t.it; t.mv = []; t.sp = [0,0,0,0,0,0]; t.r = '';
    for (const l of L.slice(1)) {
      let x;
      if ((x = /^Ability:\s*(.+)$/i.exec(l))) t.ab = x[1].trim();
      else if ((x = /^(\w+)\s+Nature$/i.exec(l)) && NATS[x[1][0].toUpperCase() + x[1].slice(1).toLowerCase()] !== undefined) t.nat = x[1][0].toUpperCase() + x[1].slice(1).toLowerCase();
      else if ((x = /^(?:EVs|SPs|Stat Points):\s*(.+)$/i.exec(l))) { const e = evs(x[1]); const big = Math.max(...e) > G.sp.max; t.sp = e.map(v => big ? Math.min(G.sp.max, Math.round(v / 8)) : Math.min(G.sp.max, v)); }
      else if ((x = /^[-–]\s*(.+)$/.exec(l))) { const n = x[1].replace(/\s*\[.*\]$/, '').trim(), mv = MV[MVN[norm(n)]]; if (mv && t.mv.length < 4) t.mv.push(mv.n); }
    }
    if (!t.mv.length) t.mv = fromSet(m.k, setOf(m.k, FMT)).mv;
    out.push(t);
  }
  return {out, bad};
}

/* ---------- Team tab ---------- */
const spLine = sp => sp.map((v, i) => v ? `${v} ${STN[i]}` : '').filter(Boolean).join(' / ') || '—';
function teamH() {
  const dup = new Set(), seen = new Set(); TEAM.forEach(t => { if (t.it && seen.has(t.it)) dup.add(t.it); seen.add(t.it); });
  const megas = TEAM.filter(t => BYK.get(t.k).tag).length;
  const cards = TEAM.map((t, i) => {
    const m = BYK.get(t.k), S = (SETS[t.k] || {})[FMT] || [];
    const chips = S.length > 1 ? `<div class="tb">${S.map((s, j) => `<button data-c="set:${i}:${j}" class="sm${t.r === s.r ? ' on' : ''}">${E(tr('chSetN', j + 1))} · ${E(roleL(s.r))}</button>`).join('')}</div>` : '';
    return `<div class="c tm"><div class="hd">${spr(t.k, 0, 'tsp', LP(m.n))}<div><h3>${E(LP(m.n))}</h3><div>${tb(m.t)}</div></div></div>
<p class="sm">${t.it ? `<b>${E(LI(t.it))}</b>${dup.has(t.it) ? ` <span class="warn">⚠ ${E(tr('chDupIt'))}</span>` : ''} · ` : ''}${E(LA(t.ab))} · ${E(t.nat)} · ${E(spLine(t.sp))}${spSum(t.sp) > G.sp.total ? ` <span class="warn">⚠ ${E(tr('chSpOver', spSum(t.sp), G.sp.total))}</span>` : ''}</p>
<ul class="mvl">${t.mv.map(n => { const v = MV[MVN[norm(n)]]; return `<li>${v ? `<span class="cdot" style="background:${TC[v.t]}"></span>` : ''}${E(LM(n))}</li>`; }).join('')}</ul>${t.r ? `<p class="mu sm">${E(tr('chRole', roleL(t.r)))}</p>` : ''}${chips}
<div class="bar"><button data-c="edit:${i}" class="sm">✏️ ${E(tr('chEdit'))}</button>${i ? `<button data-c="up:${i}" class="sm">⬆️</button>` : ''}<button data-c="del:${i}" class="sm">✖ ${E(tr('chRemove'))}</button></div>${EDIT === i ? editH(i) : ''}</div>`;
  }).join('');
  return `<section class="c"><h2>${E(tr('chTeamT'))}</h2><p class="mu sm">${E(tr('chTeamP', G.level, G.sp.total, G.sp.max))}</p>${megas > 1 ? `<p class="mu sm">🧬 ${E(tr('chMegaOne'))}</p>` : ''}</section>
${cards}${TEAM.length < 6 ? `<section class="c"><label for="cadd"><b>${E(tr('chAdd', TEAM.length + 1))}</b></label><input id="cadd" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}"><div id="caddr" class="res"></div></section>` : ''}
<details class="c"><summary><b>📤 ${E(tr('chIO'))}</b></summary><p class="mu sm">${E(tr('chIOP'))}</p><textarea id="cio" rows="10" spellcheck="false">${E(toText(TEAM))}</textarea><div class="bar"><button data-c="imp">${E(tr('chImport'))}</button><button data-c="copy">${E(tr('chCopy'))}</button>${TEAM.length ? `<button data-c="clear">${E(tr('chClear'))}</button>` : ''}</div><p class="mu sm" id="ciom" role="status"></p></details>`;
}
const roleL = r => { const k = 'chR_' + norm(r); const s = tr(k); return s === k ? r : s; };
function editH(i) {
  const t = TEAM[i], m = BYK.get(t.k), L = learn(m), b = baseOf(m);
  const ab = abOf(b).map(a => `<option${a.n === t.ab ? ' selected' : ''} value="${E(a.n)}">${E(LA(a.n))}</option>`).join('');
  const items = Object.keys(ITEMS).filter(x => ITEMS[x][1] !== 1 || MS[t.k] === x || MONS.some(z => z.tag && MS[z.k] === x && z.d === m.d)).sort((a, b) => LI(a).localeCompare(LI(b), LOC()));
  const it = `<option value="">—</option>` + items.map(x => `<option${x === t.it ? ' selected' : ''} value="${E(x)}">${E(LI(x))}</option>`).join('');
  const nat = Object.keys(NATS).map(n => `<option${n === t.nat ? ' selected' : ''}>${n}</option>`).join('');
  const mv = j => `<select data-e="mv:${j}"><option value="">—</option>${L.map(x => `<option${x.n === t.mv[j] ? ' selected' : ''} value="${E(x.n)}">${E(LM(x.n))}</option>`).join('')}</select>`;
  const st = stats(m, G.level, t.nat, t.sp);
  return `<div class="ed"><div class="sg"><label>${E(tr('chAbility'))}<select data-e="ab">${ab}</select></label><label>${E(tr('chItem'))}<select data-e="it">${it}</select></label><label>${E(tr('chNature'))}<select data-e="nat">${nat}</select></label></div>
<p class="mu sm"><b>${E(tr('chMoves'))}</b></p><div class="sg">${[0,1,2,3].map(mv).join('')}</div>
<p class="mu sm"><b>${E(tr('chSP', spSum(t.sp), G.sp.total))}</b></p><div class="spg">${STN.map((s, j) => `<label>${s}<input type="number" min="0" max="${G.sp.max}" inputmode="numeric" data-e="sp:${j}" value="${t.sp[j]}"><small>${st[j]}</small></label>`).join('')}</div>
<div class="bar"><button data-c="edit:-1" class="sm on">${E(tr('chDone'))}</button></div></div>`;
}
function addResults(q) {
  const v = norm(q), el = $('#caddr'); if (!el) return;
  if (!v) { el.innerHTML = ''; return; }
  const R = MONS.filter(m => norm(m.n).includes(v) || norm(LP(m.n)).includes(v)).slice(0, 10);
  el.innerHTML = R.map(m => `<button data-c="add:${m.k}" class="rr">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)}</button>`).join('') || `<p class="mu sm">${E(tr('chNone'))}</p>`;
}

/* ---------- Pokédex tab ---------- */
let DQ = '', DT = -1;
function dexH() {
  const v = norm(DQ), L = MONS.filter(m => (!v || norm(m.n).includes(v) || norm(LP(m.n)).includes(v)) && (DT < 0 || m.t.includes(DT)));
  const list = L.map(m => `<button data-c="dex:${m.k}" class="rr${DEX === m.k ? ' on' : ''}">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)} <small class="mu">${m.bst}</small></button>${DEX === m.k ? dexCard(m) : ''}`).join('');
  return `<section class="c"><h2>${E(tr('chDexT'))}</h2><p class="mu sm">${E(tr('chDexP', MONS.length, MONS.filter(m => m.tag).length))}</p>
<input id="cdq" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}" value="${E(DQ)}"><div class="tb">${['<button data-c="dt:-1" class="sm' + (DT < 0 ? ' on' : '') + '">' + E(tr('chAll')) + '</button>'].concat(TY.map((t, i) => `<button data-c="dt:${i}" class="sm${DT === i ? ' on' : ''}" style="border-color:${TC[i]}">${E(LT(i))}</button>`)).join('')}</div>
<p class="mu sm">${E(tr('chCount', L.length))}</p><div class="dexl">${list}</div></section>`;
}
function dexCard(m) {
  const b = baseOf(m), S = SETS[m.k] || {}, mx = 200;
  const bars = m.s.map((v, i) => `<div class="sb"><span>${STN[i]}</span><b>${v}</b><i style="width:${Math.min(100, v / mx * 100)}%"></i></div>`).join('');
  const abl = abOf(m.tag ? m : b).map(a => `<li><b>${E(LA(a.n))}</b> <span class="mu">${E(a.d)}</span></li>`).join('');
  const setL = f => (S[f] || []).map((s, j) => `<div class="set"><p><b>${E(roleL(s.r))}</b> <small class="mu">${E(LI(s.it))} · ${E(LA(s.ab))} · ${E(s.nat)} · ${E(spLine(s.sp))}</small></p><p class="sm">${s.mv.map(n => E(LM(n))).join(' · ')}</p>${TEAM.length < 6 ? `<button data-c="addset:${m.k}:${f}:${j}" class="sm">➕ ${E(tr('chAddSet'))}</button>` : ''}</div>`).join('') || `<p class="mu sm">${E(tr('chNoSet'))}</p>`;
  return `<div class="c dexc">${spr(m.k, 0, 'tsp', LP(m.n))}<div class="sbs">${bars}<p class="mu sm">${E(tr('chBst', m.bst))}${MS[m.k] ? ' · 🧬 ' + E(LI(MS[m.k])) : ''}</p></div>
<h3>${E(tr('chAbilities'))}</h3><ul class="abl">${abl}</ul>
<h3>${E(tr('chSetsD'))}</h3>${setL('d')}<h3>${E(tr('chSetsS'))}</h3>${setL('s')}
<details><summary>${E(tr('chMovesL', learn(m).length))}</summary><p class="sm">${learn(m).map(x => `<span class="mvc"><span class="cdot" style="background:${TC[x.t]}"></span>${E(LM(x.n))}</span>`).join(' ')}</p></details></div>`;
}

/* ---------- damage calc tab ---------- */
function calcH() {
  if (!TEAM.length) return `<section class="c"><h2>${E(tr('chCalcT'))}</h2><p>${E(tr('chNoTeam'))}</p><div class="bar"><button class="on" data-c="tab:team">${E(tr('chGoTeam'))}</button></div></section>`;
  const a = Math.min(CALC.a, TEAM.length - 1), d = CALC.d && BYK.get(CALC.d);
  let res = '';
  if (d && SIMX) {
    const st = setOf(d.k, FMT), t = st ? fromSet(d.k, st) : fromSet(d.k, null), r = SIMX.calcVs(simSet(TEAM[a]), foeOf(t)), pc = x => Math.round(x * 1000) / 10 + '%';
    const row = x => `<li>${x.t != null ? `<span class="cdot" style="background:${TC[x.t]}"></span>` : ''}<b>${E(LM(x.n))}</b> ${x.st ? `<span class="mu">${E(tr('sStatus'))}</span>` : `${pc(x.min)}–${pc(x.max)}${x.ko === 1 ? ' · <b>' + E(tr('chKO')) + '</b>' : x.ko ? ' · ' + E(tr('chKOc')) : ''}`}</li>`;
    res = `<p class="mu sm">${E(tr('chCalcSet', LP(d.n), st ? roleL(st.r) : '—', st ? LI(st.it) : '—'))}</p>
<h3>${E(tr('chCalcYou', LP(BYK.get(TEAM[a].k).n), LP(d.n)))}</h3><ul class="cl">${r.mine.map(row).join('')}</ul>
<h3>${E(tr('chCalcThem', LP(d.n), LP(BYK.get(TEAM[a].k).n)))}</h3><ul class="cl">${r.theirs.map(row).join('')}</ul>
<p class="sm">${E(tr('chSpeed', LP(BYK.get(TEAM[a].k).n), r.sp[0], LP(d.n), r.sp[1]))}</p>`;
  }
  return `<section class="c"><h2>${E(tr('chCalcT'))}</h2><p class="mu sm">${E(tr('chCalcP'))}</p>
<div class="tb">${TEAM.map((t, i) => `<button data-c="ca:${i}" class="${i === a ? 'on' : ''}">${E(LP(BYK.get(t.k).n))}</button>`).join('')}</div>
<label for="cdd"><b>${E(tr('chCalcVs'))}</b></label><input id="cdd" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}" value="${d ? E(LP(d.n)) : ''}"><div id="cddr" class="res"></div>${res}</section>`;
}
function calcResults(q) {
  const v = norm(q), el = $('#cddr'); if (!el) return;
  if (!v) { el.innerHTML = ''; return; }
  el.innerHTML = MONS.filter(m => norm(m.n).includes(v) || norm(LP(m.n)).includes(v)).slice(0, 8).map(m => `<button data-c="cd:${m.k}" class="rr">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)}</button>`).join('');
}

/* ---------- news ---------- */
const newsH = () => `<section class="c"><h2>${E(tr('chNewsT'))}</h2>${G.news.map(([d, L]) => L.map(([ic, k]) => `<div class="nw"><p class="mu sm">${E(new Date(d).toLocaleDateString(LOC(), {day:'numeric', month:'long', year:'numeric'}))}</p><p><b>${ic} ${E(tr(k + 'T'))}</b></p><p>${E(tr(k + 'P'))}</p></div>`).join('')).join('')}
<p class="mu sm">${E(tr('chSrc', G.version))}</p></section>`;

/* ---------- page ---------- */
const TABS = [['team', '🧩', 'chTabTeam'], ['dex', '📖', 'chTabDex'], ['battle', '⚔️', 'chTabBattle'], ['calc', '🧮', 'chTabCalc'], ['news', '📰', 'chTabNews']];
function show() {
  document.documentElement.lang = LANG;
  $('#ttl').textContent = tr('chTitle'); $('#sub').textContent = tr('chSub', G.version);
  $('#nav').innerHTML = TABS.map(([k, ic, l]) => `<button data-c="tab:${k}" class="${TAB === k ? 'on' : ''}" aria-current="${TAB === k ? 'page' : 'false'}"><i aria-hidden="true">${ic}</i><span>${E(tr(l))}</span></button>`).join('');
  $('#lang').value = LANG;
  for (const k of ['team', 'dex', 'calc', 'news']) { const el = $('#p-' + k); el.hidden = TAB !== k; }
  $('#sv').hidden = TAB !== 'battle';
  if (TAB === 'team') $('#p-team').innerHTML = teamH();
  if (TAB === 'dex') $('#p-dex').innerHTML = dexH();
  if (TAB === 'calc') $('#p-calc').innerHTML = calcH();
  if (TAB === 'news') $('#p-news').innerHTML = newsH();
  if (TAB === 'battle' && SIMX && !SIMX.live) { pushTeam(); SIMX.render(); }
}
function rerender(keepFocus) {
  const y = window.scrollY, f = document.activeElement, id = f && f.id, pos = f && f.selectionStart;
  show(); window.scrollTo(0, y);
  if (keepFocus && id) { const el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
}
function addMon(k, st) { if (TEAM.length >= 6) return; TEAM.push(fromSet(k, st || setOf(k, FMT))); BRING[FMT] = []; save(); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const [q, v, w, x] = b.dataset.c.split(':');
  if (q === 'tab') { TAB = v; LS.s('tab', v); show(); window.scrollTo(0, 0); return; }
  if (q === 'fmt') { if (SIMX && SIMX.live) return; FMT = v; OPP = 0; save(); pushTeam(); SIMX.render(); return; }
  if (q === 'br') { const i = +v, cur = bringIx(); const p = cur.indexOf(i); if (p >= 0) cur.splice(p, 1); else { if (cur.length >= N()) cur.shift(); cur.push(i); } BRING[FMT] = cur; save(); pushTeam(); SIMX.render(); return; }
  if (q === 'brbest') { BRING[FMT] = preview().best.slice(); save(); pushTeam(); SIMX.render(); return; }
  if (q === 'padd') { const r = parseText($('#cpt').value), msg = $('#cpm'); if (!r.out.length) { msg.textContent = tr('chPasteBad'); return; } OPPS.push({f:FMT, n:($('#cpn').value || '').trim() || tr('chPasteDef', OPPS.filter(o => o.f === FMT).length + 1), mons:r.out.slice(0, 6)}); OPP = oppList().length - 1; save(); pushTeam(); SIMX.render(); return; }
  if (q === 'pdel') { const o = oppList()[OPP]; if (o && o.own) { const own = OPPS.filter(z => z.f === FMT); OPPS.splice(OPPS.indexOf(own[OPP - ARCH[FMT].length]), 1); OPP = 0; save(); pushTeam(); SIMX.render(); } return; }
  if (q === 'add') { addMon(v); rerender(); const s = $('#cadd'); if (s) s.focus(); return; }
  if (q === 'addset') { addMon(v, (SETS[v][w] || [])[+x]); rerender(); return; }
  if (q === 'set') { const t = TEAM[+v], st = (SETS[t.k][FMT] || [])[+w]; if (st) { TEAM[+v] = fromSet(t.k, st); save(); rerender(); } return; }
  if (q === 'edit') { EDIT = EDIT === +v ? -1 : +v; rerender(); return; }
  if (q === 'up') { const i = +v; [TEAM[i - 1], TEAM[i]] = [TEAM[i], TEAM[i - 1]]; BRING[FMT] = []; save(); rerender(); return; }
  if (q === 'del') { TEAM.splice(+v, 1); EDIT = -1; BRING = {s:[], d:[]}; save(); rerender(); return; }
  if (q === 'clear') { if (b.dataset.sure) { TEAM = []; BRING = {s:[], d:[]}; save(); rerender(); } else { b.dataset.sure = 1; b.textContent = tr('chSure'); } return; }
  if (q === 'imp') { const r = parseText($('#cio').value); if (r.out.length) { TEAM = r.out.slice(0, 6); BRING = {s:[], d:[]}; save(); rerender(); } const m = $('#ciom'); if (m) m.textContent = r.out.length ? tr('chImported', r.out.length) + (r.bad.length ? ' ' + tr('chNotFound', r.bad.join(', ')) : '') : tr('chPasteBad'); return; }
  if (q === 'copy') { const t = $('#cio'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } $('#ciom').textContent = tr('chCopied'); return; }
  if (q === 'dex') { DEX = DEX === v ? null : v; rerender(); return; }
  if (q === 'dt') { DT = +v; rerender(); return; }
  if (q === 'ca') { CALC.a = +v; rerender(); return; }
  if (q === 'cd') { CALC.d = v; rerender(); return; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'cadd') addResults(t.value);
  else if (t.id === 'cdd') calcResults(t.value);
  else if (t.id === 'cdq') { DQ = t.value; rerender(1); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'lang') { LANG = t.value; LS.s('lang', LANG); loadNames().then(() => { DEX = DEX; MONS.forEach(m => m.L = null); show(); }); return; }
  if (t.id === 'cop') { OPP = +t.value; pushTeam(); SIMX.render(); return; }
  if (t.dataset.e && EDIT >= 0) {
    const T = TEAM[EDIT], [k, j] = t.dataset.e.split(':');
    if (k === 'ab') T.ab = t.value; else if (k === 'it') T.it = t.value; else if (k === 'nat') T.nat = t.value;
    else if (k === 'mv') T.mv[+j] = t.value;
    else if (k === 'sp') T.sp[+j] = Math.max(0, Math.min(G.sp.max, Math.round(+t.value || 0)));
    T.r = ''; T.mv = T.mv.filter((x, i) => x || i < 4); save(); rerender();
  }
});
async function boot() {
  $('#lang').innerHTML = LANGS.map(l => `<option value="${l}">${{en:'English', de:'Deutsch', fr:'Français', es:'Español', it:'Italiano', pt:'Português (Brasil)', 'pt-PT':'Português (Portugal)', fil:'Filipino', ja:'日本語'}[l]}</option>`).join('');
  const [d, s] = await Promise.all([fetch(G.files.data).then(r => r.json()), fetch(G.files.sets).then(r => r.json()), loadNames()]);
  TY = d.types; TC = d.colours; TY.forEach((x, i) => TI[x] = i); MS = d.megastones; ITEMS = d.items;
  EF = TY.map(a => TY.map(x => CHART[a][0].includes(x) ? 2 : CHART[a][1].includes(x) ? .5 : CHART[a][2].includes(x) ? 0 : 1));
  for (const [id, v] of Object.entries(d.moves)) { MV[id] = {id:+id, n:v[0], t:v[1], c:v[2], p:v[3], a:v[4], pp:v[5], tg:v[6], k:norm(v[0])}; MVN[norm(v[0])] = +id; }
  for (const [id, v] of Object.entries(d.abilities)) { AB[id] = {id:+id, n:v[0], d:v[1]}; ABN[norm(v[0])] = AB[id]; }
  for (const r of d.mons) { const m = {k:r[0], n:r[1], d:r[2], t:r[3], s:r[4], a:r[5], h:r[6], tag:r[7], raw:r[8], av:0, nfe:false, leg:false, pid:r[13], sd:r[14]}; m.bst = m.s.reduce((a, b) => a + b, 0); MONS.push(m); BYK.set(m.k, m); SDN.set(norm(m.sd), m); }
  SETS = s.sets; ARCH = s.teams;
  TEAM = TEAM.filter(t => BYK.has(t.k));
  if (window.SIM) { SIMX = window.SIM(X); window.SIMX = SIMX; await SIMX.load(); }
  document.body.classList.add("ready"); const st = $("#st"); if (st) st.hidden = true; show();
}
boot().catch(e => { console.error(e); const el = $('#st'); if (el) el.textContent = 'Error: ' + e.message; });
})();
