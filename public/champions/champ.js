/* Pokémon Champions guide: team builder, Pokédex with recommended sets, damage calc and the shared battle simulator (../bb2/sim.js).
   Runs entirely in the page: no server, no Claude. */
(() => {
'use strict';
const G = window.GAME, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const LS = {g(k, d) { try { const v = localStorage.getItem(G.storage + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, s(k, v) { try { localStorage.setItem(G.storage + k, JSON.stringify(v)); } catch (e) {} }};
/* for search boxes: like norm, but keeps Japanese letters (hiragana finds katakana) */
const snorm = s => String(s).normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[^a-z0-9\u30a1-\u30fa\u30fc\u4e00-\u9fff\uac00-\ud7a3]/g, '');
const NMC = new Map(), norm = s => { let r = NMC.get(s); if (r === undefined) { r = String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''); if (NMC.size > 20000) NMC.clear(); NMC.set(s, r); } return r; };
/* the home menu can open a page directly (#go=calc) and remembers where you were last */
const GO = (m => { if (!m) return ''; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} return m[1]; })(/^#go=(start|team|dex|battle|calc|news|mono)$/.exec(location.hash));
/* a reload stays where you were, a fresh visit begins on the start page */
const KEEP = (() => { try { return performance.getEntriesByType('navigation')[0].type !== 'navigate'; } catch (e) { return false; } })();
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', ...LX.keys];
const navL = () => { if (LX.nav) return LX.nav; const n = (navigator.language || 'en'); return LANGS.includes(n) ? n : LANGS.find(l => l === n.slice(0, 2)) || 'en'; };
let LANG = LS.g('lang', null) || navL(); if (!LANGS.includes(LANG)) LANG = 'en';
const I18 = window.I18N || {en:{}};
const tr = (k, ...a) => { let s = (I18[LANG] && I18[LANG][k]) ?? (LANG === 'pt-PT' && I18.pt ? I18.pt[k] : undefined) ?? (I18.en && I18.en[k]) ?? k; if (a.length) { s = String(s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? ''); if (LANG === 'ko') s = LX.ko(s); } return s; };
let NMS = {};
/* the name files spell some moves and abilities the old way (SolarBeam, Lightningrod, Hi Jump Kick): compare without spaces and case */
const nk = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^highjumpkick$/, 'hijumpkick');
const nm = (k, x) => { const T = NMS[k]; if (!T || !x) return x; if (T[x]) return T[x]; if (k !== 'm' && k !== 'a' && k !== 'ad') return x; let N = NMS['~' + k]; if (!N || N.T !== T) { N = NMS['~' + k] = {T, m:new Map(Object.entries(T).map(([a, b]) => [nk(a), b]))}; } return N.m.get(nk(x)) || x; };
const SNW = [['no granizo', 'na neve'], ['O granizo', 'A neve'], ['Cria granizo', 'Faz nevar'], ['hail', 'snow']]; /* Champions has snow, not hail */
const LAdd = a => { let x = nm('ad', a.n); if (x === a.n) return a.d; if (/^(pt|fil)/.test(LANG)) for (const [b, c] of SNW) x = x.replace(b, c); return x; }; /* an ability's description */
/* stat and nature names in the reader's language (text exports stay English) */
const LS6 = i => { const T = I18[LANG]; return T && LANG !== 'en' && T['n' + i] || STN[i]; }, LN = n => nm('n', n);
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
let TY = [], TC = [], TI = {}, EF = [], MV = {}, MVN = {}, AB = {}, ABN = {}, MONS = [], MS = {}, ITEMS = {}, SETS = {}, ARCH = {d:[], s:[]}, USE = {d:{n:0, top:[]}, s:{n:0, top:[]}}, USRC = {};
const BYK = new Map();
const dm = (a, ts, ab) => { const k = norm(ab || ''); if (IMM[k] === TY[a]) return 0; let x = ts.reduce((p, t) => p * EF[a][t], 1); if (HALF[k] && HALF[k].includes(TY[a])) x /= 2; return x; };
const tb = ts => ts.map(t => `<span class="ty" style="background:${TC[t]};color:${TW.has(TY[t]) ? '#fff' : '#1b1b1f'}">${E(LT(t))}</span>`).join('');
const pid = k => { const m = BYK.get(k); return m && m.pid; };
/* pictures: the game's own (every Pokémon); in battle Showdown's moving 3D models, yours from behind. pics.json says which file is which (tools/champions/pics.js).
   If one can't be loaded, the next one in the list is tried: game picture, then the old small sprite */
let PICS = null;
/* "Use without internet" (../icons.js) */
window.offSet = {g:'ch', mb:G.offline.mb, tr:(k, ...a) => E(tr(k, ...a)), num:n => n.toLocaleString(LOC()), files:() => ['../', G.files.data, G.files.fx, G.files.sets, 'pics.json', ...G.offline.files, ...(LANG === 'en' ? [] : [G.files.names + LANG + '.json']), ...LX.files(LANG)], pics:async () => { if (!PICS) throw 0; return [...Object.keys(PICS.p).map(gpic), ...Object.keys(PICS.t).flatMap(k => [g2d(k)[0], g2d(k, 0, 1)[0]])]; }};
/* 2D instead of 3D (the switch is in ../icons.js). Who has no 2D sprite, mostly the newest Megas, keeps the game's picture */
const g2d = (k, sh, bk, mv) => { const t = PICS && PICS.t && PICS.t[k]; return t ? pic2D(PICS.v, t[0] || PICS.p[k], t[1], t[1] ? pid(k) : 0, sh, bk, mv) : []; }, g2 = (...a) => LS.g('pst', '3') === '2' ? g2d(...a) : [];
window.twoD = {on:() => !!(PICS && PICS.t), get:() => LS.g('pst', '3') === '2' ? '2' : '3', set:v => { LS.s('pst', v); document.querySelectorAll('img[data-pq]').forEach(i => { i.outerHTML = spr(i.dataset.pq, 0, i.dataset.pc, i.alt); }); bigR(); homeP(); if (TAB === 'start') $('#p-start').innerHTML = startH(); if (SIMX && SIMX.redraw) SIMX.redraw(); }};
const gpic = k => PICS && PICS.p[k] ? G.pics(PICS.v) + 'champions/s' + PICS.p[k] + '.png' : '', gmdl = (k, bk) => { const m = PICS && PICS.m[k]; return m && (!bk || m[1] === 2) ? G.pics(PICS.v) + 'models/s' + (m[0] || PICS.p[k]) + (bk ? '-b' : '') + '.gif' : ''; };
const picC = u => (is2D(u) ? ' gm tw2' : (u.includes('/PokeAPI/') ? '' : ' gp') + (u.endsWith('.gif') ? ' gm' : '')) + (isBack(u) ? ' bksp' : '');
const picI = (L, cls, alt, at) => { L = L.filter(Boolean); return L.length ? `<img class="${((cls || '') + picC(L[0])).trim()}"${/bgi|bsp/.test(cls) ? '' : ' crossorigin="anonymous"'} src="${L[0]}" data-f="${L.slice(1).join(' ')}" alt="${E(alt || '')}" ${at || ''} width="96" height="96" onerror="picErr(this)">` : ''; };
window.picErr = i => { const L = (i.dataset.f || '').split(' ').filter(Boolean), u = L.shift(); i.classList.remove('gp', 'gm', 'bksp', 'tw2'); if (!u) { i.onerror = null; if (!bigGone(i)) i.style.visibility = 'hidden'; return; } i.dataset.f = L.join(' '); picC(u).split(' ').filter(Boolean).forEach(c => i.classList.add(c)); i.src = u; };
const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {};
const spr = (k, sh, cls, alt) => { const id = pid(k); return id ? picI([...g2(k), gpic(k), G.sprite(id)], cls, alt, `loading="lazy" data-pq="${E(k)}" data-pc="${cls || ''}"`) : ''; };
const bspr = (k, sh, alt, me, move, ko) => { const id = pid(k); if (!id) return ''; const mv = move && !calm.matches, two = g2(k, 0, me, mv); return picI([...two, mv && twoD.get() === '3' ? gmdl(k, me) : '', gpic(k), me ? G.spriteBack(id) : '', G.sprite(id)], 'bsp' + (ko ? ' ko' : ''), alt); };
/* the big one on a Pokémon card (icons.js: bigMon), with shiny and back view */
const mov = () => !!LS.g('smove', 1) && !calm.matches;
window.bigBack = k => twoD.get() === '2' ? !!g2(k).length : mov() && !!gmdl(k, 1);
window.bigPic = (k, sh, bk) => { const m = BYK.get(k), sf = (u, x) => u && x ? u.replace(/\.(gif|png)$/, '-s.$1') : u, g = mov() && twoD.get() === '3' ? gmdl(k, bk) : '', p = gpic(k), alt = (m ? LP(m.n) : '') + (sh ? ' · ' + tr('shS') : ''); return (g && p ? `<img class="bmw" src="${sf(p, sh)}" alt="" onerror="this.remove()">` : '') + picI([...g2(k, sh, bk, mov()), sf(g, sh), sf(p, sh), sh ? g : '', p, G.sprite(pid(k))], 'bgi', alt); };
const bigH = m => pid(m.k) ? bigMon(m.k, {a:TC[m.t[0]], b:TC[m.t[1] ?? m.t[0]], n:LP(m.n)}, {sh:E(tr('shS')), bk:E(tr('bmBk')), cr:E(tr('cryA', LP(m.n)))}) : '';
/* cries (../cries.js) */
window.cryKey = k => [+k.split('-')[0], PICS && PICS.p[k]];
const abOf = m => m.a.map(i => AB[i]).filter(Boolean);
const learn = m => m.L || (m.L = m.raw.map(i => MV[i]).filter(Boolean).sort((a, b) => LM(a.n).localeCompare(LM(b.n), LOC())));
const baseOf = m => m.tag ? BYK.get(m.hb) || MONS.find(x => x.d === m.d && !x.tag && x.k.endsWith('-0')) || m : m;

/* ---------- your team (saved in the browser) ---------- */
let FMT = LS.g('fmt', 'd'), TEAM = LS.g('team', []), BRING = LS.g('bring', {s:[], d:[]}), OPPS = LS.g('opps', []), SAVED = LS.g('saved', []), OPP = 0, TAB = GO || (KEEP && LS.g('tab', '')) || 'start', TSUB = LS.g('tsub', 'my'), TOTOP = 0, EDIT = -1, DEX = null, CALC = {a:0, d:''}, SIMX = null;
const N = () => G.bring[FMT];
// your team as pictures (icons.js): on the start page and on the "Continue" bar of the home menu
const teamT = () => TEAM.map(x => { const m = BYK.get(x.k), b = BYK.get(m.d + '-0') || m; return {u:[...g2(x.k), gpic(x.k), pid(x.k) ? G.sprite(pid(x.k)) : ''], n:LP(b.n), a:TC[m.t[0]], b:TC[m.t[1] ?? m.t[0]]}; });
const homeP = () => { if (PICS) teamKeep('ch', teamT()); };
const save = () => { homeP(); LS.s('team', TEAM); LS.s('bring', BRING); LS.s('fmt', FMT); LS.s('opps', OPPS); LS.s('saved', SAVED); };
const clone = x => JSON.parse(JSON.stringify(x));
const sameTeam = (a, b) => JSON.stringify(a.map(t => [t.k, t.mv, t.it, t.ab, t.nat, t.sp])) === JSON.stringify(b.map(t => [t.k, t.mv, t.it, t.ab, t.nat, t.sp]));
/* keeps the team you have now in My teams (unless it's empty or already there), before another team replaces it */
function keepTeam() { if (!TEAM.length || SAVED.some(o => sameTeam(o.t, TEAM))) return 0; SAVED.unshift({n:tr('chAutoN', new Date().toLocaleString(LOC(), {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})), t:clone(TEAM)}); SAVED = SAVED.slice(0, 30); return 1; }
const tsub = k => { TSUB = k; LS.s('tsub', k); };
function loadTeam(L) { if (TSUB === 'best') { tsub('my'); TOTOP = 1; } const kept = keepTeam(); TEAM = clone(L).filter(t => BYK.has(t.k)).slice(0, 6).map(t => Object.assign({r:''}, t)); TEAM.forEach(t => { delete t.u; }); BRING = {s:[], d:[]}; EDIT = -1; save(); return kept; }
/* forms that only appear during a battle (weather Castform, Blade Aegislash): they can't be on a team, their sets are the normal form's */
const battleForm = m => /^(Sunny|Rainy|Snowy) Castform$|^Blade Aegislash$/.test(m.n), teamK = k => { const m = BYK.get(k); return m && battleForm(m) ? k.replace(/-\d+$/, '-0') : k; };
const setOf = (k, fmt, j) => { const S = SETS[k]; if (!S) return null; const L = S[fmt] || S[fmt === 'd' ? 's' : 'd'] || []; return L[j || 0] || L[0] || null; };
/* mono-type teams (mono.js): MNY = the type the team builder keeps to, -1 = every type. A Mega needs the type before and after */
let MNY = LS.g('mono', -1); let MNX = null; const mnF = m => MNY < 0 || (m.t.includes(MNY) && baseOf(m).t.includes(MNY));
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
/* a team's short name: its first Pokémon and its Mega (or its first two) */
const core = L => { const mg = L.find(t => BYK.get(t.k).tag), P = mg && mg !== L[0] ? [L[0], mg] : L.slice(0, 2); return P.map(t => LP(BYK.get(t.k).n)).join(' + '); };
/* XO: an opponent that isn't in the list (the tournament teams test); the simulator gets it under the number XI */
let XO = null;
const XI = 9000, oppAt = i => +i === XI ? XO : oppList()[+i];
const oppList = () => ARCH[FMT].map(t => ({id:t.id, g:t.g || 'a', n:t.g === 'u' ? tr('chMetaU', core(t.mons)) : t.g === 'x' ? (t.n || core(t.mons)) : tr('chA_' + t.id), a:t.a, tag:t.tag, t:t.t, mons:t.mons})).concat(OPPS.filter(o => o.f === FMT).map(o => ({id:'own', g:'own', n:o.n, mons:o.mons, own:1, w:o.w, a:o.a, t:o.t, mc:o.mc}))).concat(LAD && LAD.hard && LAD.f === FMT && LAD.cx ? LAD.cx.map((m, j) => ({id:'hc' + j, g:'hc', n:tr('chHcN', j + 1, core(m)), mons:m})) : []).concat(RPL ? [{id:'rpl', g:'rpl', n:'📺 ' + RPL.n, mons:RPL.fo, own:1, rpl:1}] : []);
/* where a format's usage data comes from: {src, reg, ...}; reg is the regulation it was played in */
const srcOf = f => USRC[f] || {}, dayL = d => new Date(d + 'T12:00').toLocaleDateString(LOC(), {day:'numeric', month:'short'});
const grpL = (l, f) => l === 'chGrpU' ? tr(l, srcOf(f).reg || '') : l === 'chGrpX' && srcOf(f).src === 'lim' ? tr('chGrpXT', srcOf(f).reg) : tr(l);
/* usage data from before the current regulation: say so (its new Pokémon can't be in there) */
const oldReg = f => srcOf(f).reg && srcOf(f).reg !== G.version ? `<p class="warnb sm">⚠️ ${E(tr('chOldReg', srcOf(f).reg, G.version))}</p>` : '';
const oppDesc = o => o.mc && !o.t ? tr('mnOpp', LT(o.mc - 1)) : o.own && !o.t ? tr('chOwnT') : o.g === 'u' ? srcOf(FMT).src === 'lim' ? tr('chMetaUL', nf(srcOf(FMT).teams), srcOf(FMT).tours, srcOf(FMT).reg) : tr('chMetaUD', nf(USE[FMT].n), srcOf(FMT).reg || '') : o.g === 'x' || o.t ? o.t ? !o.t[0] ? tr('mnBy', o.a, o.t[4], o.t[3]) : tr('chMetaXT', o.a, o.t[3], o.t[0], o.t[1], dayL(o.t[2]), o.t[4]) : (o.a ? tr('chMetaXDa', o.a, o.tag) : tr('chMetaXD', o.tag)) : tr('chAD_' + o.id);
const oppSel = (L, id, cur) => { const G2 = [['u', 'chGrpU'], ['x', 'chGrpX'], ['a', 'chGrpA'], ['own', 'chGrpOwn'], ['hc', 'chLadHard'], ['rpl', 'chRpT']]; return `<select id="${id}">${G2.map(([g, l]) => { const o = L.map((x, i) => [x, i]).filter(([x]) => x.g === g); return o.length ? `<optgroup label="${E(grpL(l, FMT))}">${o.map(([x, i]) => `<option value="${i}"${i === cur ? ' selected' : ''}>${x.own ? '📋 ' : ''}${rateOf(i) != null ? rateIc(rateOf(i)) + ' ' : ''}${E(x.n)}${rateOf(i) != null ? ' · ' + rateOf(i) + '%' : ''}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>`; };
const MULTI_N = {s:1, d:2};
/* team preview: each side brings its best N against the other side's six (by the simulator's one-on-one matchup score); one Mega at most */
/* doubles: how good a bring (four of six) and a lead (two of those) are. A 1-on-1 matchup says nothing about Tailwind, Fake Out or weather
   partners, so those count on their own; PKW = weights learned from test battles between tournament teams with random picks (tools/champions/README.md) */
const WXG = {s:{a:['drought', 'orichalcumpulse'], m:['sunnyday'], t:'Fire', u:['solarbeam', 'solarblade', 'growth', 'morningsun', 'synthesis'], b:['chlorophyll', 'solarpower', 'protosynthesis']}, r:{a:['drizzle'], m:['raindance'], t:'Water', u:['thunder', 'hurricane', 'electroshot', 'bleakwindstorm'], b:['swiftswim', 'raindish', 'dryskin', 'hydration']}, a:{a:['sandstream'], m:['sandstorm'], u:['shoreup'], b:['sandrush', 'sandforce', 'sandveil']}, h:{a:['snowwarning'], m:['snowscape', 'chillyreception'], u:['blizzard', 'auroraveil'], b:['slushrush', 'snowcloak', 'icebody']}};
const TRG = {g:{a:['grassysurge'], u:['grassyglide'], t:'Grass', i:'grassyseed'}, p:{a:['psychicsurge'], u:['expandingforce'], t:'Psychic', i:'psychicseed'}, e:{a:['electricsurge', 'hadronengine'], u:['risingvoltage'], t:'Electric', i:'electricseed'}, m:{a:['mistysurge'], u:['mistyexplosion'], i:'mistyseed'}};
const pkInfo = t => {
  const m = BYK.get(t.k), mv = t.mv.filter(Boolean).map(norm), ab = [norm(t.ab), m.tag ? norm((abOf(m)[0] || {n:t.ab}).n) : ''], it = norm(t.it), has = (...L) => L.some(x => mv.includes(x)) ? 1 : 0, V = mv.map(x => MV[MVN[x]]).filter(v => v && v.p > 0), dmg = V.map(v => v.t);
  const use = g => (g.t && dmg.includes(g.t)) || g.u.some(x => mv.includes(x)) || (g.b || []).some(x => ab.includes(x)) || g.i === it ? 1 : 0;
  return {tw:has('tailwind'), tr:has('trickroom'), fo:has('fakeout'), im:ab.includes('intimidate') ? 1 : 0, rd:has('followme', 'ragepowder'), sc:has('auroraveil', 'lightscreen', 'reflect'), pv:has('protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark'), hh:has('helpinghand'), dis:has('encore', 'taunt', 'willowisp', 'thunderwave', 'spore', 'sleeppowder', 'yawn', 'snarl', 'partingshot'), slow:has('icywind', 'electroweb', 'rocktomb', 'bulldoze'),
    sp:V.some(v => SPREAD.has(v.tg)) ? 1 : 0, sash:it === 'focussash' ? 1 : 0, choice:/^choice/.test(it) ? 1 : 0, mg:m.tag ? 1 : 0, spd:stats(m, G.level, t.nat, t.sp)[5] / 150,
    ws:Object.keys(WXG).filter(g => WXG[g].a.some(x => ab.includes(x)) || WXG[g].m.some(x => mv.includes(x))), wu:Object.keys(WXG).filter(g => use(WXG[g])), ts:Object.keys(TRG).filter(g => TRG[g].a.some(x => ab.includes(x))), tu:Object.keys(TRG).filter(g => use(TRG[g]))};
};
function pkFeat(I, M, S, L) {
  const nf = M[0].length, c = x => Math.max(-150, Math.min(190, x)) / 100, sum = (A, f) => A.reduce((s, i) => s + f(i), 0), avg = i => M[i].reduce((s, v) => s + c(v), 0) / nf, any = (A, k) => A.some(i => I[i][k]) ? 1 : 0;
  let cov = 0, cov2 = 0; for (let j = 0; j < nf; j++) { const v = S.map(i => c(M[i][j])).sort((a, b) => b - a); cov += v[0] / nf; cov2 += (v[1] || 0) / nf; }
  const syn = (A, s, u) => sum(A, i => I[i][s].length ? S.filter(j => j !== i && I[j][u].some(g => I[i][s].includes(g))).length : 0), spd = sum(S, i => I[i].spd) / S.length;
  return [sum(S, avg) / S.length, cov, cov2, sum(L, avg) / L.length, any(S, 'tw'), any(L, 'tw'), any(S, 'tr') * (1 - spd), any(L, 'tr') * (1 - spd), any(S, 'tr'), sum(S, i => I[i].fo), sum(L, i => I[i].fo), sum(S, i => I[i].im), sum(L, i => I[i].im), any(S, 'rd'), any(L, 'rd'), any(S, 'sc'), any(L, 'sc'), sum(S, i => I[i].dis), sum(L, i => I[i].dis), any(S, 'slow'), any(L, 'slow'), sum(S, i => I[i].sp), sum(L, i => I[i].sp), sum(S, i => I[i].sash), sum(L, i => I[i].sash), sum(L, i => I[i].choice), any(S, 'mg'), any(L, 'mg'), spd, sum(L, i => I[i].spd) / L.length, syn(S, 'ws', 'wu'), syn(L, 'ws', 'wu'), syn(S, 'ts', 'tu'), syn(L, 'ts', 'tu'), any(S, 'hh')];
}
const PKW = [0.24,0.94,0.36,0.21,-0.18,0.19,0.18,1.17,-0.18,0.05,-0.04,-0.02,-0.06,-0.07,0.02,0.08,0.11,-0.15,0.16,-0.03,0.1,0.04,-0.03,0.13,-0.05,-0.12,0.27,0.05,0.01,0.39,0.0,0.21,-0.06,0.19,-0.03];
const pkVal = (I, M, S, L) => pkFeat(I, M, S, L).reduce((s, x, i) => s + x * PKW[i], 0);
/* the best lead pair out of the picked S; M = matchups of every own Pokémon against every enemy one */
const pkLead = (I, M, S) => { let b = null; for (const P of pairs(S.length)) { const L = P.map(x => S[x]), v = pkVal(I, M, S, L); if (!b || v > b.v) b = {v, L}; } return b; };
const pkMx = (mine, theirs) => mine.map(t => theirs.map(f => mu1(t, f)));
/* every way to bring four of up to six with one Mega at most */
function bringAll(I) {
  const n = I.length, k = Math.min(N(), n), all = [];
  for (let b = 0; b < 1 << n; b++) { const S = I.map((x, i) => i).filter(i => b >> i & 1); if (S.length === k) all.push(S); }
  const one = all.filter(S => S.filter(i => I[i].mg).length <= 1); return one.length ? one : all;
}
/* the best of them against this team: the likeliest lead first, then whoever would lead next */
function bringN(mine, theirs) {
  const n = mine.length, I = mine.map(pkInfo), M = pkMx(mine, theirs); if (n < 2) return mine.map((x, i) => i);
  let best = null;
  for (const S of bringAll(I)) { const q = pkLead(I, M, S); if (!best || q.v > best.v) best = {v:q.v, S, L:q.L}; }
  const rest = best.S.filter(i => !best.L.includes(i)), ld = i => Math.max(...best.L.map(j => pkVal(I, M, best.S, [i, j])));
  return best.L.concat(rest.sort((a, b) => ld(b) - ld(a)));
}
/* singles: the sum of the 1-on-1 matchups picks practically as well there */
function bringBest(mine, theirs, asFoe, plain) {
  if (asFoe && !plain && PPL && PPL[FMT] && mine.length > 3 && theirs.length) return bringHuman(mine, theirs);
  if (FMT === 'd') return bringN(mine, theirs);
  const sc = mine.map((t, i) => ({i, mega:!!BYK.get(t.k).tag, s:theirs.reduce((a, u) => a + (asFoe ? -SIMX.matchup(simSet(u), foeOf(t)) : SIMX.matchup(simSet(t), foeOf(u))), 0)})).sort((a, b) => b.s - a.s);
  const out = []; let mg = 0;
  for (const x of sc) { if (out.length >= N()) break; if (x.mega && mg) continue; if (x.mega) mg = 1; out.push(x.i); }
  for (const x of sc) if (out.length < N() && !out.includes(x.i)) out.push(x.i);
  return out;
}
/* what real players bring and lead with: learned from public Showdown battles of this regulation (tools/champions/people, people.json).
   w = weights for the same matchup numbers as above plus how often each Pokémon (and pair) leads or comes; R = the plain numbers per Pokémon */
let PPL = null;
const pvK = k => { const m = BYK.get(k); return m && m.tag ? baseOf(m).k : k; };  // as the preview shows it: a Mega counts with its normal form
const pplOf = (k, f) => PPL && PPL[f] && PPL[f].R[pvK(k)] || null;
function humanLead(L, theirs) {
  const H = PPL[FMT], I = L.map(pkInfo), M = pkMx(L, theirs), ks = L.map(t => pvK(t.k)), r = ks.map(k => H.L[k] || [0, 0]), c = x => Math.max(-150, Math.min(190, x)) / 100, n = theirs.length, has = (t, A) => t.mv.some(x => A.includes(x)) ? 1 : 0;
  const C = FMT === 'd' ? pairs(L.length) : L.map((t, i) => [i]);
  const z = C.map(P => { let f; if (FMT === 'd') { const [a, b] = P, q = [ks[a], ks[b]].sort().join('|'); f = [...pkFeat(I, M, P, P), r[a][0] + r[b][0], r[a][1] + r[b][1], H.P[q] || 0]; }
    else { const i = P[0], v = M[i].map(c).sort((a, b) => b - a), x = j => v[Math.min(j, n - 1)]; f = [v.reduce((a, b) => a + b, 0) / n, x(0), x(1), x(4), x(5), I[i].mg, I[i].spd, I[i].im, I[i].sash, I[i].dis, I[i].choice, has(L[i], ['Stealth Rock', 'Spikes', 'Sticky Web', 'Toxic Spikes']), has(L[i], ['U-turn', 'Volt Switch', 'Flip Turn', 'Parting Shot']), r[i][0], r[i][1]]; }
    return f.reduce((t, y, i) => t + y * H.w[i], 0); }), mx = Math.max(...z), e = z.map(v => Math.exp(v - mx)), t = e.reduce((a, b) => a + b, 0);
  const m = L.map(() => 0); C.forEach((P, i) => P.forEach(j => { m[j] += e[i] / t; })); return m; // how likely each one leads
}
/* the opponent's picks in order: whoever real players lead with most in this matchup first, then the best picks for the rest; one Mega at most
   (how often a Pokémon comes along was worse at guessing the rest than the matchups: 73% against 76%) */
function bringHuman(L, theirs) {
  const m = humanLead(L, theirs), best = bringBest(L, theirs, 1, 1), out = []; let mg = 0;
  const add = (v, k) => L.map((x, i) => i).sort((a, b) => v[b] - v[a]).forEach(i => { if (out.length >= k || out.includes(i)) return; if (BYK.get(L[i].k).tag) { if (mg) return; mg = 1; } out.push(i); });
  add(m, FMT === 'd' ? 3 : 1); add(m.map((x, i) => x + (best.includes(i) ? 1 : 0)), N()); L.forEach((x, i) => { if (out.length < N() && !out.includes(i)) out.push(i); }); return out;
}
let PREV = {key:'', foe:[], best:[]};
const PVC = new Map();  // the last few previews: test runs switch back and forth between two opponents
function preview() {
  const o = oppAt(OPP); if (!o || !SIMX || !TEAM.length) return PREV;
  const key = FMT + '|' + OPP + '|' + JSON.stringify(TEAM) + '|' + JSON.stringify(o.mons);
  if (PREV.key === key) return PREV;
  if (PVC.has(key)) return (PREV = PVC.get(key));
  let foe = [], best = [];
  try { foe = bringBest(o.mons, TEAM, 1); best = bringBest(TEAM, o.mons, 0); } catch (e) { console.warn(e); foe = o.mons.map((x, i) => i).slice(0, N()); }
  PREV = {key, foe, best, leads:null}; PVC.set(key, PREV); if (PVC.size > 6) PVC.delete(PVC.keys().next().value); return PREV;
}
/* the opponent's likely leads (the ones the battles use) and your best lead from your picks against each */
function leadsOf() {
  const p = preview(), o = oppList()[OPP]; if (!o || !p.foe.length || !TEAM.length) return [];
  const ix = bringIx(), key = ix.join();
  if (p.leads && p.leads.key === key) return p.leads.L;
  const mu = {}, M = (i, j) => mu[i + ':' + j] ?? (mu[i + ':' + j] = SIMX.matchup(simSet(TEAM[i]), foeOf(o.mons[j])));
  const theirs = (FMT === 'd' ? [[0, 1], [0, 2], [1, 2]] : [[0], [1]]).filter(L => L.every(i => i < p.foe.length)).map(L => L.map(i => p.foe[i]));
  const mine = FMT === 'd' ? ix.flatMap((a, x) => ix.slice(x + 1).map(b => [a, b])) : ix.map(a => [a]);
  if (FMT === 'd' && ix.length > 2) { const T = ix.map(i => TEAM[i]), I = T.map(pkInfo), L = theirs.map(t => ({t, m:pkLead(I, ix.map(i => t.map(j => M(i, j))), T.map((x, i) => i)).L.map(i => ix[i])})); p.leads = {key, L}; return L; }
  if (!mine.length) return [];
  const L = theirs.map(t => { let bv = -1e9, bm = mine[0]; for (const m of mine) { const v = m.reduce((s, i) => s + t.reduce((q, j) => q + M(i, j), 0), 0); if (v > bv) { bv = v; bm = m; } } return {t, m:bm}; });
  p.leads = {key, L}; return L;
}
const bringIx = () => { const b = (BRING[FMT] || []).filter(i => i < TEAM.length); if (b.length) return b.slice(0, N()); const p = SIMX && TEAM.length > N() ? preview().best : []; return p.length ? p.slice(0, N()) : TEAM.map((t, i) => i).slice(0, N()); };
function pushTeam() {
  if (!SIMX) return;
  const ix = bringIx(), sets = ix.map(i => simSet(TEAM[i]));
  SIMX.setFmt(FMT); SIMX.setTeam(sets, G.level, OPP, 0); SIMX.setFmt(FMT);
}
const X = {
  spr, bspr, picBtn, tb, tr, E, LP, LM, LI, LA, LT, nf, norm, stats, evs, dm, LS,
  get TI() { return TI; }, get TY() { return TY; }, get TC() { return TC; }, get MV() { return MV; }, get MVN() { return MVN; }, get MS() { return MS; }, get BYK() { return BYK; }, get AB() { return AB; },
  BOSS:new Proxy({}, {get:(t, p) => { const o = oppAt(p); return o ? {title:o.n, bc:'', bn:o.n, tag:FMT === 'd' ? 'Double battle' : '', v:[['', []]], st:0} : undefined; }}),
  CI:9999, BV:{}, LTN:n => n, multiOf:() => null, fmtOf:t => /^Double/.test(t || '') ? 'd' : '', FMT:t => t, vLab:() => '', LV:x => x, BT:b => b ? (b.title || b.bn || '') : '',
  /* the opponent's lead changes from battle to battle (one of its three likeliest), so a tested lead can't just exploit one fixed lead */
  foeLead(foes, n) { const L = FMT === 'd' ? [[0, 1], [0, 2], [1, 2]] : [[0], [1]]; if (foes.length < (FMT === 'd' ? 3 : 2)) return foes; const p = L[(n >>> 0) % L.length]; return [...p.map(i => foes[i]), ...foes.filter((f, i) => !p.includes(i))]; },
  bossFoes(bi) { const o = oppAt(bi); if (!o) return []; const p = o.rpl ? {foe:o.mons.map((x, i) => i)} : preview(); let mg = 0; return (p.foe.length ? p.foe : o.mons.map((x, i) => i).slice(0, N())).map(i => { const t = o.mons[i], m = BYK.get(t.k); if (m.tag) { if (mg) return foeOf(Object.assign({}, t, {k:baseOf(m).k})); mg = 1; } return foeOf(t); }); },
  real:() => [], hasMine:() => false, boxN:() => 0, defBoss:() => 0, capFor:() => G.level, pool:() => [], availPool:() => [], ttReady() {}, avWarn:() => '', loadTM() {}, ldWhy:() => '',
  styCh() { if (TAB === 'team') rerender(); }, aniSpeed() {}, cry:(k, r) => cryPlay(k, r), cryOn:() => true, aniOn:() => PICS && !calm.matches ? 2 : 0,
  oppH, pickH,
  /* battles against another person: the whole team, both see it and pick 4 (doubles) or 3 (singles) */
  pv:{g:'champ', lv:G.level, name:() => 'Pokémon Champions', f:() => FMT, fm:() => ['d', 's'], n:f => f === 'd' ? 4 : 3, team:() => TEAM.map(simSet), no:'chNoTeam', mono:{types:() => TY.map((n, i) => i), has:(v, y) => v.m.t.includes(y) && baseOf(v.m).t.includes(y), async team(y) { for (let i = 0; i < 60 && !MNX.D; i++) { MNX.load(); await new Promise(r => setTimeout(r, 150)); } const t = MNX.D && MNX.teams(y)[0]; return t ? t.mons.map(simSet) : null; }}, get go() { return `<button class="on" data-c="go:team:my">${E(tr('chGoTeam'))}</button>`; }},
  onEnd(e) { const o = oppList()[e.opp], p = preview(); if (o && !o.rpl) LASTB = {opp:e.opp, me:bringIx().map(i => TEAM[i]), fo:(p.foe.length ? p.foe : o.mons.map((x, i) => i).slice(0, N())).map(i => o.mons[i])}; ladEnd(e); dailyEnd(e); wkEnd(e); if (MNX) MNX.end(e, o); logEnd(e); }, endH(opp, win) { return endH(opp, win); }
};

/* ---------- battle tab: the simulator's setup with Champions' opponent choice and team preview ---------- */
function oppH() {
  const L = oppList(), o = L[OPP] || L[0];
  const p = preview(), foeShow = o ? o.mons.map((t, i) => `<span class="pk${p.foe.includes(i) ? ' br' : ''}" title="${E(LP(BYK.get(t.k).n))}">${spr(t.k, 0, 'ps', LP(BYK.get(t.k).n))}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('') : '';
  return `${rplInH()}<p class="mu sm"><b>${E(tr('fmtL'))}</b></p><div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="${FMT === f ? 'on' : ''}" aria-pressed="${FMT === f}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div>
<label for="cop"><b>${E(tr('chOpp'))}</b></label>${oppSel(L, 'cop', OPP)}
${rateSum()}${o ? `${rateOf(OPP) != null ? `<p class="sm"><b>${rateIc(rateOf(OPP))} ${E(rateTx(rateOf(OPP)))}</b>${rateOf(OPP) < 60 && troubleTx(OPP) ? ` <span class="mu">· ${E(troubleTx(OPP))}</span>` : ''}</p>` : ''}<p class="mu sm">${E(oppDesc(o))}</p><div class="pkr">${foeShow}</div>${TEAM.length ? `<p class="mu sm">${E(tr('chFoeBring', N()))}</p>` : ''}<div class="bar"><button data-c="useopp" class="sm">📥 ${E(tr('chUseTeam'))}</button></div>${ctrH(OPP, 1)}<p class="mu sm" id="cum" role="status"></p>${leadsH(o)}` : ''}${dailyH()}${wkH()}${mtH()}${ladH()}${statsH()}${achH()}
<details class="cpaste"><summary>📋 ${E(tr('chPaste'))}</summary><p class="mu sm">${E(tr('chPasteP'))}</p><input id="cpn" type="text" placeholder="${E(tr('chPasteN'))}"><textarea id="cpt" rows="6" spellcheck="false"></textarea><div class="bar"><button data-c="padd">${E(tr('chPasteAdd'))}</button>${o && o.own ? `<button data-c="pdel">${E(tr('chPasteDel'))}</button>` : ''}</div><p class="mu sm" id="cpm" role="status"></p></details>`;
}
function leadsH(o) {
  const L = TEAM.length ? leadsOf() : []; if (!L.length) return '';
  const nm2 = (A, src) => A.map(i => LP(BYK.get(src[i].k).n)).join(' + ');
  return `<details class="lds"><summary><b>👀 ${E(tr('chLeadsT'))}</b></summary><p class="mu sm">${E(tr('chLeadsP'))}</p><ul class="cl">${L.map(x => `<li>${E(tr('chLeadAns', nm2(x.t, o.mons), nm2(x.m, TEAM)))}</li>`).join('')}</ul></details>`;
}
function pickH() {
  if (!TEAM.length) return `<p>${E(tr('chNoTeam'))}</p><div class="bar"><button class="on" data-c="go:team:my">${E(tr('chGoTeam'))}</button></div>`;
  const ix = bringIx(), p = preview(), same = p.best.length && p.best.slice().sort().join() === ix.slice().sort().join();
  return `<p class="mu sm"><b>${E(tr('chBring', N(), TEAM.length))}</b></p><div class="tb ldm">${TEAM.map((t, i) => { const m = BYK.get(t.k), on = ix.includes(i); return `<button data-c="br:${i}" class="${on ? 'on' : ''}" aria-pressed="${on}">${p.best.includes(i) ? '⭐ ' : ''}${E(LP(m.n))}</button>`; }).join('')}</div>
${p.best.length && !same ? `<p class="adv cb">⭐ ${E(tr('chBest', p.best.map(i => LP(BYK.get(TEAM[i].k).n)).join(', ')))}</p><div class="bar"><button data-c="brbest">${E(tr('chUseBest'))}</button></div>` : ''}`;
}


/* share link: the team packed into the page address (#t=format.data), opened on another phone */
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const NATL = Object.keys(NATS);
const shareUrl = () => location.origin + location.pathname + '#t=' + FMT + '.' + b64e(JSON.stringify(TEAM.map(t => [t.k, t.mv.map(n => MVN[norm(n)] || n), t.it, (ABN[norm(t.ab)] || {}).id || t.ab, NATL.indexOf(t.nat), t.sp.join('.')])));
let SHARED = null, SHMSG = '';
function readShare() {
  const h = location.hash.match(/^#t=([ds])\.([A-Za-z0-9_-]+)$/); if (!h) return;
  try { const L = JSON.parse(b64d(h[2])).filter(x => Array.isArray(x) && BYK.has(x[0])).slice(0, 6).map(([k, mv, it, ab, nat, sp]) => ({k, mv:(Array.isArray(mv) ? mv : []).slice(0, 4).map(x => typeof x === 'number' ? (MV[x] || {n:''}).n : String(x)), it:String(it || ''), ab:typeof ab === 'number' ? (AB[ab] || {n:''}).n : String(ab || ''), nat:NATL[nat] || 'Hardy', sp:(typeof sp === 'string' ? sp.split('.') : Array.isArray(sp) ? sp : []).slice(0, 6).map(v => Math.max(0, Math.min(G.sp.max, +v || 0))).concat([0,0,0,0,0,0]).slice(0, 6), r:''}));
    if (L.length) { SHARED = {f:h[1], t:L}; TAB = 'team'; TSUB = 'my'; } } catch (e) { console.warn(e); }
}
const clearHash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} };
function sharedH() {
  if (!SHARED) return '';
  return `<section class="c shr"><h2>📨 ${E(tr('chShT'))}</h2><p class="sm">${E(tr(SHARED.f === 'd' ? 'chFmtD' : 'chFmtS'))}</p><div class="pkr sm2">${SHARED.t.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div><div class="bar"><button data-c="shload" class="on">📥 ${E(tr('chShLoad'))}</button><button data-c="shno" class="sm">✖ ${E(tr('chShNo'))}</button></div></section>`;
}
/* ---------- Showdown text import / export ---------- */
function toText(L) {
  return L.map(t => { const m = BYK.get(t.k), sp = t.sp.map((v, i) => v ? v + ' ' + STN[i] : '').filter(Boolean).join(' / ');
    return `${m.n.replace(/^Mega /, '').replace(/ [XYZ]$/, '')}${t.it ? ' @ ' + t.it : ''}\nAbility: ${t.ab}\nLevel: 50\n${sp ? 'EVs: ' + sp + '\n' : ''}${t.nat} Nature\n${t.mv.filter(Boolean).map(x => '- ' + x).join('\n')}`; }).join('\n\n');
}
const SDN = new Map();
function findMon(name, item) {
  const n = norm(name.replace(/\(.*?\)/g, '').replace(/[-–]Mega([-–]?[XYZ])?$/i, '').replace(/^Eternal Flower /i, 'Eternal ')); /* Limitless calls it Eternal Flower Floette */
  let base = SDN.get(n) || MONS.find(m => norm(m.n) === n || norm(LP(m.n)) === n || norm(m.sd) === n);
  if (!base) return null;
  const mega = item && MONS.find(m => m.tag && MS[m.k] === item && m.d === base.d);
  return mega || base;
}
/* a team sheet shows no Stat Points (tournament sheets never do): take them from the known set with the same nature and the most moves in common, else what the nature is for */
function fillSp(t) {
  const m = BYK.get(t.k), ks = [t.k, ...MONS.filter(x => x.d === m.d && x.k !== t.k).map(x => x.k)], inn = (x, y) => (y || []).filter(n => x.some(z => norm(z) === norm(n))).length;
  const L = ks.flatMap((k, j) => ['d', 's'].flatMap(f => ((SETS[k] || {})[f] || []).filter(x => x.nat === t.nat).map(x => ({x, v:inn(t.mv, x.mv) * 4 + (x.it === t.it ? 2 : 0) + (f === FMT ? 1 : 0) - (j ? 1 : 0)})))).sort((a, b) => b.v - a.v);
  if (L.length) return L[0].x.sp.slice();
  const n = NATS[t.nat], ph = t.mv.filter(x => (MV[MVN[norm(x)]] || {}).c === 1).length, sc = t.mv.filter(x => (MV[MVN[norm(x)]] || {}).c === 2).length, atk = ph > sc ? 1 : 3, sp = [0, 0, 0, 0, 0, 0];
  if (n && (n[0] === 2 || n[0] === 4)) { sp[0] = G.sp.max; sp[n[0]] = G.sp.max; } else { sp[atk] = G.sp.max; sp[n && n[1] === 5 ? 0 : 5] = G.sp.max; }
  sp[sp[0] ? (sp[2] ? 4 : 2) : 0] += G.sp.total - 2 * G.sp.max; return sp;
}
/* item, ability or move as written (any case, any apostrophe, or in the page's language) -> the guide's own name, '' if there is none */
let RNM = {};
function realN(w, x) {
  if (RNM.l !== NMS || RNM.d !== ITEMS) { RNM = {l:NMS, d:ITEMS}; for (const [k, L, f] of [['i', Object.keys(ITEMS), LI], ['a', Object.values(AB).map(a => a.n), LA], ['m', Object.values(MV).map(m => m.n), LM]]) { const o = RNM[k] = new Map(); for (const n of L) o.set(snorm(f(n)), n); for (const n of L) o.set(norm(n), n); } }
  return RNM[w].get(norm(x)) || RNM[w].get(snorm(x)) || '';
}
function parseText(txt) {
  const out = [], bad = [];
  for (const blk of String(txt).replace(/\r/g, '').split(/\n\s*\n/)) {
    const L = blk.split('\n').map(x => x.trim()).filter(Boolean); if (!L.length) continue;
    const h = /^(?:.*\(([^()]+)\)|([^@(]+?))(?:\s*\((?:M|F)\))?\s*(?:@\s*(.+))?$/.exec(L[0]); if (!h) continue;
    const name = (h[1] && !/^(M|F)$/.test(h[1]) ? h[1] : (h[2] || L[0].split('@')[0])).trim(), item = h[3] ? realN('i', h[3]) : '';
    const m = findMon(name, item); if (!m) { bad.push(name); continue; }
    const t = fromSet(m.k, setOf(m.k, FMT)); t.it = item || (h[3] ? '' : t.it); t.mv = []; t.sp = [0,0,0,0,0,0]; t.r = ''; let pts = 0;
    for (const l of L.slice(1)) {
      let x;
      if ((x = /^Ability:\s*(.+)$/i.exec(l))) { const a = realN('a', x[1]); if ([m, ...MONS.filter(z => m.tag && z.d === m.d && !z.tag)].some(z => abOf(z).some(q => q.n === a))) t.ab = a; } /* a typo on the sheet: keep the usual one */
      else if ((x = /^(\w+)\s+Nature$/i.exec(l)) && NATS[x[1][0].toUpperCase() + x[1].slice(1).toLowerCase()] !== undefined) t.nat = x[1][0].toUpperCase() + x[1].slice(1).toLowerCase();
      else if ((x = /^(?:EVs|SPs|Stat Points):\s*(.+)$/i.exec(l))) { pts = 1; const e = evs(x[1]); const big = Math.max(...e) > G.sp.max; t.sp = e.map(v => big ? Math.min(G.sp.max, Math.round(v / 8)) : Math.min(G.sp.max, v)); }
      else if ((x = /^[-–]\s*(.+)$/.exec(l))) { const n = x[1].replace(/\s*\[.*\]$/, '').trim(), mv = MV[MVN[norm(realN('m', n))]]; if (!mv || !m.raw.includes(mv.id)) bad.push(LP(m.n) + ': ' + n); else if (t.mv.length < 4) t.mv.push(mv.n); }
    }
    if (!t.mv.length) t.mv = fromSet(m.k, setOf(m.k, FMT)).mv;
    if (!pts) t.sp = fillSp(t);
    out.push(t);
  }
  return {out, bad};
}

/* ---------- Team tab ---------- */
const spLine = sp => sp.map((v, i) => v ? `${v} ${LS6(i)}` : '').filter(Boolean).join(' / ') || '—';
/* team cards are folded: which ones are open; the popular picks on an empty team */
const OPEN = new Set(); let TMO = false;
const quickPk = () => { const o = [], T = new Set(); for (const [k] of USE[FMT].top) { const m = BYK.get(k); if (o.length > 5) break; if (!m || m.tag || !SETS[k] || !mnF(m) || (MNY < 0 && T.has(m.t[0]))) continue; T.add(m.t[0]); o.push(k); } return o; };
function teamH() {
  const dup = new Set(), seen = new Set(); TEAM.forEach(t => { if (t.it && seen.has(t.it)) dup.add(t.it); seen.add(t.it); });
  const megas = TEAM.filter(t => BYK.get(t.k).tag).length;
  const THRV = threats();
  const cards = TEAM.map((t, i) => {
    const m = BYK.get(t.k), S = (SETS[t.k] || {})[FMT] || [];
    const chips = S.length > 1 ? `<div class="tb">${S.map((s, j) => `<button data-c="set:${i}:${j}" class="sm${t.r === s.r ? ' on' : ''}">${E(tr('chSetN', j + 1))} · ${E(roleL(s.r))}</button>`).join('')}</div>` : '';
    const on = OPEN.has(t.k) || EDIT === i, over = spSum(t.sp) > G.sp.total, mvs = t.mv.map(n => { const v = MV[MVN[norm(n)]]; return [n, v]; });
    return `<div class="c tm tcard${on ? ' open' : ''}"><div class="hd">${spr(t.k, 0, 'csp', LP(m.n))}<div><h3>${E(LP(m.n))}</h3><div>${tb(m.t)}</div></div></div>
<button type="button" class="tcd" data-c="tcd:${t.k}" aria-expanded="${on}" aria-label="${E(tr('hwDt', LP(m.n)))}"><b>${t.it ? E(LI(t.it)) : '—'}${dup.has(t.it) ? ` <span class="warn">⚠ ${E(tr('chDupIt'))}</span>` : ''}${over ? ` <span class="warn">⚠ ${E(tr('chSpOver', spSum(t.sp), G.sp.total))}</span>` : ''}</b><span>${mvs.map(([n, v]) => `<i${v ? ` style="--tc:${TC[v.t]}"` : ''}>${E(LM(n))}</i>`).join('')}</span></button>${on ? `
<p class="sm">${E(LA(t.ab))} · ${E(LN(t.nat))} · ${E(spLine(t.sp))}</p>
<ul class="mvl">${mvs.map(([n, v]) => `<li>${v ? `<span class="cdot" style="background:${TC[v.t]}"></span>` : ''}${E(LM(n))}</li>`).join('')}</ul>${t.r ? `<p class="mu sm">${E(tr('chRole', roleL(t.r)))}</p>` : ''}${THRV ? ctrLine(THRV.per[i] || []) + fallH(t, i) : ''}${chips}
<div class="bar"><button data-c="edit:${i}" class="sm">✏️ ${E(tr('chEdit'))}</button>${i ? `<button data-c="up:${i}" class="sm">⬆️</button>` : ''}<button data-c="del:${i}" class="sm">✖ ${E(tr('chRemove'))}</button></div>${EDIT === i ? editH(i) : ''}` : ''}</div>`;
  }).join('');
  const part = (k, h) => `<div${TSUB === k ? '' : ' hidden'}>${h}</div>`;
  const L = TEAM.length, msg = TOPMSG ? `<p class="adv" role="status">✅ ${E(TOPMSG)}</p>` : '';
  const build = L < 6 ? `<section class="c"><h2 class="tbh">${E(tr(L ? 'chAdd' : 'lkBossT', L + 1))}</h2>${L ? '' : `<p class="mu sm tbp">${E(tr('hwTbP'))}</p>`}
<div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="sm${FMT === f ? ' on' : ''}" aria-pressed="${FMT === f}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div>
<input id="cadd" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}" aria-label="${E(tr('chAdd', L + 1))}"><div id="caddr" class="res"></div>
${L ? '' : `<div id="qpk"><p class="mu sm">${E(tr('hwQu'))}</p><div class="tb">${quickPk().map(k => `<button data-c="add:${k}:q">${spr(k, 0, 'ps', '')}${E(LP(BYK.get(k).n))}</button>`).join('')}</div></div>`}
<button data-c="mk" class="on tbgo">✨ ${E(tr(L ? 'hwMk' : 'hwMk0'))}</button></section>` : '';
  const top = L ? `<section class="c"><h2>${E(tr('chTeamT'))}</h2>${msg}<p class="mu sm">${E(tr('hwRd'))}</p><div class="bar"><button data-c="tfight" class="on">⚔️ ${E(tr('lkBat'))}</button><button data-c="share" class="sm">🔗 ${E(tr('chShare'))}</button></div><p class="mu sm" id="cshm" role="status">${E(SHMSG)}</p>${megas > 1 ? `<p class="mu sm">🧬 ${E(tr('chMegaOne'))}</p>` : ''}</section>` : msg;
  return part('my', `${sharedH()}${MNX ? MNX.bar() : ''}${L ? top + upH() + cards + build : msg + build}${myH()}
<details class="tmo"${TMO ? ' open' : ''} id="ctmo"><summary><b>${E(tr('hwOpt'))}</b></summary><p class="mu sm">${E(tr('chTeamP', G.level, G.sp.total, G.sp.max))}</p><details class="c"><summary><b>📤 ${E(tr('chIO'))}</b></summary><p class="mu sm">${E(tr('chIOP'))}</p><textarea id="cio" rows="10" spellcheck="false">${E(toText(TEAM))}</textarea><div class="bar"><button data-c="imp">${E(tr('chImport'))}</button><button data-c="copy">${E(tr('chCopy'))}</button></div><p class="mu sm" id="ciom" role="status"></p></details>${L ? `<div class="bar"><button data-c="clear">${E(tr('chClear'))}</button></div>` : ''}</details>`) + part('best', totmH() + winH() + metaH() + (window.VIDC ? window.VIDC.html() : '')) + part('chk', TEAM.length > 3 ? `<h1 class="lkh">${E(tr('lkChk'))}</h1><p class="mu">${E(tr('lkChkP'))}</p>${ttH()}${tpH()}${swH()}${repH()}` : `<h1 class="lkh">${E(tr('lkChk'))}</h1><p>${E(tr('lkChkNo'))}</p><button data-c="go:team:my" class="on">🧩 ${E(tr('lkMy'))}</button>`);
}
/* two of my teams side by side: 80 battles against each other (each plays the first half as "me"), then both against the same most used teams. CMT: {a, b, run, p, h, L} · a / b: 'cur' (the team in the builder) or the place in SAVED */
let CMT = null, CTS = ['cur', '0'];
const ctOf = v => v === 'cur' ? TEAM.length ? {n:tr('ctCur'), t:TEAM} : null : SAVED[+v] || null, ctOk = v => { const o = ctOf(v); return o && o.t.length && o.t.every(x => BYK.has(x.k)); };
const ctSel = () => { const V = [...(TEAM.length && !SAVED.some(o => sameTeam(o.t, TEAM)) ? ['cur'] : []), ...SAVED.map((o, i) => '' + i)].filter(ctOk); if (!V.includes(CTS[0])) CTS[0] = V[0]; if (!V.includes(CTS[1]) || CTS[1] === CTS[0]) CTS[1] = V.find(v => v !== CTS[0]); return V; };
async function ctGo() {
  if (JOB || !SIMX || SIMX.live || SIMX.busy) return; ctSel(); const A = ctOf(CTS[0]), D = ctOf(CTS[1]); if (!A || !D || A === D) return; JOB = 1; const me = CMT = {run:1, p:0, f:FMT, a:{n:A.n, t:clone(A.t)}, b:{n:D.n, t:clone(D.t)}}, off = () => CMT !== me || !me.run; ctDraw();
  try {
    while (SIMX._test.B) { await sleep(30); if (off()) return; }
    const O = oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x').slice(0, 12), jobs = [], H = [0, 0], L = O.map(([o]) => ({n:o.n, m:o.mons.map(x => x.k), a:0, b:0, k:0})); let done = 0;
    for (let g = 0; g < 40; g += 2) jobs.push([0, g], [1, g]); O.forEach(([o], j) => { for (let g = 0; g < 20; g += 5) jobs.push([2, g, j], [3, g, j]); });
    await each(jobs, async ([k, g, j]) => { if (k < 2) { const q = await vsOne(k ? me.b.t : me.a.t, {mons:k ? me.a.t : me.b.t}, 2, g); H[0] += k ? q.n - q.w : q.w; H[1] += q.n; } else { const q = await vsOne(k === 2 ? me.a.t : me.b.t, O[j][0], 5, g); L[j][k === 2 ? 'a' : 'b'] += q.w / 20; } me.p = ++done / jobs.length; const e = document.getElementById('ctp'); if (e) e.textContent = Math.round(me.p * 100) + ' %'; }, off);
    if (off()) return; me.h = H; me.L = L;
  } catch (e) { console.warn(e); } finally { me.run = 0; if (CMT === me && !me.L) CMT = null; JOB = 0; pushTeam(); rerender(); }
}
const ctDraw = () => { const e = document.getElementById('cct'); if (e) e.innerHTML = ctIn(); };
function ctIn() {
  const V = ctSel(); if (V.length < 2) return `<p class="mu sm">${E(tr('ctNo'))}</p>`; const T = CMT && CMT.f === FMT ? CMT : null;
  if (T && T.run) return `<p class="sm" role="status">⏳ ${E(T.a.n)} ⚖️ ${E(T.b.n)} · <span id="ctp">${Math.round(T.p * 100)} %</span></p><button data-c="ctstop" class="sm">⏹ ${E(tr('chMtStop'))}</button>`;
  const sel = n => `<select data-ct="${n}" aria-label="${E(tr('ctPick', n + 1))}">${V.map(v => `<option value="${v}"${CTS[n] === v ? ' selected' : ''}>${E(ctOf(v).n)}</option>`).join('')}</select>`; let h = `<div class="sg">${sel(0)}${sel(1)}</div><button data-c="ctgo" class="${T ? 'sm' : 'on'}"${JOB ? ' disabled' : ''}>⚖️ ${E(tr('cmpH'))}</button>`;
  if (T && T.L) {
    const m = k => T.L.reduce((s, r) => s + r[k], 0) / T.L.length, a = m('a'), b = m('b'), n = T.L.length * 20, se = Math.sqrt((a * (1 - a) + b * (1 - b)) / n), W = a > b ? T.a : T.b, Lo = a > b ? T.b : T.a, pc = x => Math.round(x * 100) + '%', ha = T.h[0], hb = T.h[1] - ha, D = T.L.slice().sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b)), row = r => `<tr><th>${r.m.slice(0, 2).map(k => spr(k, 0, 'ps', '')).join('')}<small>${E(r.n)}</small></th><td class="${r.a > r.b + .05 ? 'cw' : ''}">${pc(r.a)}</td><td class="${r.b > r.a + .05 ? 'cw' : ''}">${pc(r.b)}</td></tr>`, hd = `<thead><tr><th></th><th>${E(T.a.n)}</th><th>${E(T.b.n)}</th></tr></thead>`;
    h += `<div class="ctr"><p><b>👑 ${E(Math.abs(a - b) > 1.6 * se ? tr('ctWin', W.n, pc(Math.max(a, b)), Lo.n, pc(Math.min(a, b))) : tr('ctEven', pc(a), pc(b)))}</b></p><p class="sm">⚔️ ${E(Math.abs(ha - hb) < 15 ? tr('ctHE', ha, hb) : tr('ctH', ha > hb ? T.a.n : T.b.n, Math.max(ha, hb), T.h[1]))}</p><table class="cmpt ctt sm">${hd}<tbody>${D.slice(0, 5).map(row).join('')}</tbody></table>${D.length > 5 ? `<details><summary>${E(tr('ctAll', D.length))}</summary><table class="cmpt ctt sm">${hd}<tbody>${D.slice(5).map(row).join('')}</tbody></table></details>` : ''}<p class="mu sm">${E(tr('ctP'))}</p></div>`;
  }
  return h;
}
document.addEventListener('change', e => { const n = e.target.dataset && e.target.dataset.ct; if (n == null) return; const o = CTS.slice(); CTS[+n] = e.target.value; if (CTS[0] === CTS[1]) CTS[1 - n] = o[+n]; ctDraw(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-c="ctgo"],[data-c="ctstop"]'); if (!b) return; if (b.dataset.c === 'ctgo') ctGo(); else if (CMT) CMT.run = 0; });
/* My teams: teams saved in this browser */
let MYMSG = '', TOPMSG = '';
function myH() {
  return `<details class="c"${SAVED.length || MYMSG ? ' open' : ''}><summary><b>💾 ${E(tr('chMyT'))} (${SAVED.length})</b></summary><p class="mu sm">${E(tr('chMyP'))}</p>
<div class="sg"><input id="csn" type="text" maxlength="40" placeholder="${E(tr('chSaveN'))}"><button data-c="tsave" class="sm"${TEAM.length ? '' : ' disabled'}>${E(tr('chSaveAs'))}</button></div>${MYMSG ? `<p class="mu sm" role="status">${E(MYMSG)}</p>` : ''}
${SAVED.length ? (MR ? `<p class="sm" role="status">📊 ${E(tr('chMrProg', MR.p + 1 > MR.n ? MR.n : MR.p + 1, MR.n))}</p><span class="pbar"><i style="width:${Math.round(MR.p / MR.n * 100)}%"></i></span><div class="bar"><button data-c="mrstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>` : `<div class="bar"><button data-c="mrate" class="sm"${JOB ? ' disabled' : ''}>📊 ${E(tr('chMrGo', MRN))}</button></div>`) : ''}<ul class="cl">${SAVED.map((o, i) => `<li><b>${E(o.n)}</b>${scOf(o) != null ? ` <span class="rtl">${rateIc(scOf(o))} ${E(tr('chMrSc', scOf(o) + '%'))}${scOf(o) === Math.max(...SAVED.map(scOf).filter(x => x != null)) && SAVED.filter(x => scOf(x) != null).length > 1 ? ' 🏆' : ''}</span>` : ''} <small class="mu">${E(o.t.map(t => LP((BYK.get(t.k) || {n:'?'}).n)).join(', '))}</small><div class="bar"><button data-c="tload:${i}" class="sm">📂 ${E(tr('chLoad'))}</button><button data-c="tdel:${i}" class="sm">✖ ${E(tr('chRemove'))}</button></div></li>`).join('')}</ul></details>${SAVED.length ? `<details class="c"${CMT ? ' open' : ''}><summary><b>⚖️ ${E(tr('ctT'))}</b></summary><div id="cct">${ctIn()}</div></details>` : ''}`;
}
/* Meta teams: the most used teams, teams shared on Smogon and the team styles, ready to load and test */
function metaListH() {
  const L = oppList().filter(o => !o.own);
  return `<div id="metal">${TEAM.length ? rateSum().replace(/data-c="mopp:/g, 'data-c="tvs:') : ''}${[['u', 'chGrpU'], ['x', 'chGrpX'], ['a', 'chGrpA']].map(([g, l]) => { const T = L.map((o, i) => [o, i]).filter(([o]) => o.g === g); return T.length ? `<h3>${E(grpL(l, FMT))}</h3>${g === 'u' ? oldReg(FMT) : ''}<ul class="cl">${T.map(([o, i]) => `<li><b>${E(o.n)}</b>${rateOf(i) != null ? ` <small class="rtl">${rateIc(rateOf(i))} ${E(rateTx(rateOf(i)))}</small>${rateOf(i) < 40 && troubleTx(i) ? `<br><small class="mu">${E(troubleTx(i))}</small>` : ''}` : ''}<div class="pkr sm2">${o.mons.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div><div class="bar"><button data-c="tmeta:${i}" class="sm">📥 ${E(tr('chUseTeam'))}</button><button data-c="tvs:${i}" class="sm">⚔️ ${E(tr('chFight'))}</button></div>${ctrH(i)}</li>`).join('')}</ul>` : ''; }).join('')}</div>`;
}
/* top tournament teams (winners.json: every top 4 of the bigger events, words by number), searchable by Pokémon; loaded when opened */
let WIN = null, WNF = [], WNN = 8, WNQ = '', WNO = 0, WNV = 0, FAVS = LS.g('favs', []);
/* favourites are saved whole in this browser: they stay when a team drops out of the list. A row's id is its place in the list, or "f" + its place in the favourites */
const favKey = t => [t.date, t.tour, t.by].join('|'), favIx = t => FAVS.findIndex(x => favKey(x) === favKey(t));
const favOk = () => FAVS.filter(t => t && t.mons && t.mons.every(m => BYK.has(m.k)));
const winGet = v => v[0] === 'f' ? FAVS[+v.slice(1)] : v[0] === 'm' ? MAJ && MAJ.T && MAJ.T[+v.slice(1)] : WIN && WIN.T && WIN.T[+v];
let WINP = null;
function winLoad() {
  if (WIN && !WIN.err) return WINP; WIN = {load:1};
  return WINP = fetch('winners.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { const w = j.words; WIN = {T:j.teams.map(([pl, n, date, tour, rec, by, M]) => ({pl, n, date, tour, rec, by, mons:M.map(([k, it, ab, nat, mv, sp]) => ({k, it:w[it], ab:w[ab], nat:w[nat], mv:mv.map(x => w[x]), sp, r:''})).filter(t => BYK.has(t.k))})).filter(t => t.mons.length === 6)}; }).catch(() => { WIN = {err:1}; }).then(() => { winDraw(); ttDraw(); tpDraw(); });
}
/* the big official tournaments (majors.json, tools/champions/majors.js): the best teams of every Regional, International and Worlds since the game came out */
let MAJ = null, MJE = '';
function majLoad() {
  if (MAJ && !MAJ.err) return; MAJ = {load:1};
  fetch('majors.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { const w = j.words; MAJ = {ev:j.ev, use:j.use, T:j.teams.map(([e, pl, by, M, rt]) => ({ev:e, pl, n:j.ev[e][4], date:j.ev[e][1], tour:j.ev[e][0], reg:j.ev[e][3], rec:'', by, rt, mons:M.map(([k, it, ab, nat, mv]) => ({k, it:w[it], ab:w[ab], nat:w[nat], mv:mv.map(x => w[x]), sp:null, r:''})).filter(t => BYK.has(t.k))})).filter(t => t.mons.length === 6)};
    for (const t of MAJ.T) for (const m of t.mons) { let v = null; Object.defineProperty(m, 'sp', {enumerable:true, configurable:true, get() { if (!v) { const g = FMT; FMT = 'd'; try { v = fillSp(m); } finally { FMT = g; } } return v; }, set(x) { v = x; }}); } }).catch(() => { MAJ = {err:1}; }).then(winDraw);
}
const winHas = (t, k) => t.mons.some(m => m.k === k || baseOf(BYK.get(m.k)).k === k);
const winHits = () => (WNV === 2 ? (MAJ && MAJ.T || []).filter(t => MJE === '' || t.ev === +MJE) : WNV ? favOk() : WIN && WIN.T || []).filter(t => WNF.every(k => winHas(t, k)));
const winRow = (t, i) => `<li><b>${t.pl === 1 ? '🥇' : t.pl === 2 ? '🥈' : t.pl < 5 ? '🥉' : '🏅'} ${t.pl}/${t.n} · ${E(t.tour)}</b> <small class="mu">${E([t.by, t.rec, dayL(t.date), t.reg].filter(Boolean).join(' · '))}</small>${t.rt != null ? ` <small class="rtl">${t.rt >= 55 ? '👍' : t.rt >= 45 ? '⚖️' : '⚠️'} ${E(tr('chMjRt', t.rt + '%'))}</small>` : ''} <button data-c="wnfav:${i}" class="sm fav" aria-pressed="${favIx(t) >= 0}" aria-label="${E(tr('chWnSt'))}">${favIx(t) >= 0 ? '⭐' : '☆'}</button><div class="pkr sm2">${t.mons.map(m => `<span class="pk br${WNF.some(k => m.k === k || baseOf(BYK.get(m.k)).k === k) ? ' hl' : ''}">${spr(m.k, 0, 'ps', '')}<small>${E(LP(BYK.get(m.k).n))}</small></span>`).join('')}</div><div class="bar"><button data-c="wnuse:${i}" class="sm">📥 ${E(tr('chUseTeam'))}</button><button data-c="wnvs:${i}" class="sm">⚔️ ${E(tr('chFight'))}</button>${btH(t, i)}</li>`;
function winRes() {
  const v = snorm(WNQ), hit = winHits(); if (!v || WNF.length >= 3) return '';
  const R = MONS.filter(m => !WNF.includes(m.k) && (norm(m.n).includes(v) || snorm(LP(m.n)).includes(v) || NAMES.hit(m.n, v))).map(m => [m, hit.filter(t => winHas(t, m.k)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return R.map(([m, c]) => `<button data-c="wnf:${m.k}" class="rr">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)} <small class="mu">${c}</small></button>`).join('') || `<p class="mu sm">${E(tr('chNone'))}</p>`;
}
/* the event picker and which Pokémon got far, per set of rules, next to how common they are today */
function majTop() {
  const u = Object.entries(MAJ.use), now = new Map(USE.d.top), pc = v => v == null ? '–' : Math.round(v) + '%';
  return `<p class="mu sm">${E(tr('chMjP'))}</p><label class="sm">${E(tr('chMjE'))} <select id="cmje"><option value="">${E(tr('chAll'))}</option>${MAJ.ev.map((e, i) => `<option value="${i}"${MJE === String(i) ? ' selected' : ''}>${E(e[0])} · ${E(dayL(e[1]))} · ${E(e[3])}</option>`).join('')}</select></label>
<details class="mjs"><summary><b>📈 ${E(tr('chMjU'))}</b></summary><p class="mu sm">${E(tr('chMjUP'))}</p>${u.map(([r, z]) => `<p class="sm"><b>${E(r)}</b> <small class="mu">${E(tr('chMjN', nf(z.n)))}</small></p><table class="tbl sm"><tr><th></th><th>${E(tr('chMjA'))}</th><th>${E(tr('chMjB'))}</th><th>${E(tr('chMjC'))}</th></tr>${Object.entries(z.a).filter(([k]) => BYK.has(k)).slice(0, 12).map(([k, a]) => `<tr><td><span class="mjn">${spr(k, 0, 'ps', '')} ${E(LP(BYK.get(k).n))}</span></td><td>${pc(a)}</td><td>${pc(z.b[k] || 0)}${(z.b[k] || 0) > a * 1.2 ? ' ⬆️' : (z.b[k] || 0) < a * .8 ? ' ⬇️' : ''}</td><td>${pc(majNow(now, k))}</td></tr>`).join('')}</table>`).join('')}</details>${majSty()}`;
}
/* how the top teams play: weather, terrain, Trick Room, Tailwind, screens; per set of rules: share of the teams here, of the top 16, and tournaments won */
const STY = [['Sunny Day', i => i.ws.includes('s')], ['Rain Dance', i => i.ws.includes('r')], ['Sandstorm', i => i.ws.includes('a')], ['Snowscape', i => i.ws.includes('h')], ['Grassy Terrain', i => i.ts.includes('g')], ['Psychic Terrain', i => i.ts.includes('p')], ['Trick Room', i => i.tr], ['Tailwind', i => i.tw], ['Aurora Veil', (i, t) => t.mv.includes('Aurora Veil')]];
function majSty() {
  if (!MAJ.sty) { MAJ.sty = {}; for (const t of MAJ.T) { const z = MAJ.sty[t.reg] = MAJ.sty[t.reg] || {n:0, t:0, w:0, v:STY.map(() => [0, 0, 0])}, I = t.mons.map(m => [pkInfo(m), m]); z.n++; if (t.pl <= 16) z.t++; if (t.pl === 1) z.w++; STY.forEach(([, f], j) => { if (I.some(([i, m]) => f(i, m))) { z.v[j][0]++; if (t.pl <= 16) z.v[j][1]++; if (t.pl === 1) z.v[j][2]++; } }); } }
  const pc = (a, b) => Math.round(a / b * 100) + '%';
  return `<details class="mjs"><summary><b>🌦️ ${E(tr('chMjS'))}</b></summary><p class="mu sm">${E(tr('chMjSP'))}</p>${Object.entries(MAJ.sty).map(([r, z]) => `<p class="sm"><b>${E(r)}</b> <small class="mu">${E(tr('chMjN', nf(z.n)))}</small></p><table class="tbl sm"><tr><th></th><th>${E(tr('chMjA'))}</th><th>${E(tr('chMjB'))}</th><th>${E(tr('chMjW'))}</th></tr>${STY.map(([n], j) => [n, z.v[j]]).filter(x => x[1][0]).sort((a, b) => b[1][2] - a[1][2] || b[1][1] - a[1][1]).map(([n, v]) => `<tr><td>${E(LM(n))}</td><td>${pc(v[0], z.n)}</td><td>${pc(v[1], z.t)}</td><td>${v[2]}/${z.w}</td></tr>`).join('')}</table>`).join('')}</details>`;
}
const majNow = (now, k) => { let t = 0; for (const m of MONS) if (baseOf(m).k === k || m.k === k) t += now.get(m.k) || 0; return t || null; };
/* how to beat one tournament team: every known good team plays it, fewer and fewer with more and more battles; the last three (and your own) then play fresh battles,
   so a lucky team can't win by luck, and also a mixed bag of tournament teams, so that you see whether it is good at more than this */
const BTR = [[4, 90], [10, 30], [24, 10], [60, 3]], BTN = 200; let BT = null, BTO = {};
/* how much a match-up the engine is sure of was really worth between people (tools/champions/people/calib.js: 2,980 real battles) */
const BTK = .1, btReal = (p, n) => { const q = (p * n + .5) / (n + 1); return 1 / (1 + ((1 - q) / q) ** BTK); };
const btId = t => favKey(t);
async function btRun(i) {
  const o = winGet(i); if (!o || JOB || !SIMX || SIMX.live || SIMX.busy) return; JOB = 1; BT = {id:btId(o), p:0}; const off = () => BT.stop; FMT = 'd';
  try {
    winDraw(); await winLoad(); const T = WIN && WIN.T || []; if (!T.length) return; while (SIMX._test.B || SIMX.busy) await sleep(30);
    const ks = JSON.stringify(o.mons.map(m => m.k).sort()), seen = new Set([ks]); let C = [];
    const add = (t, n) => { const k = JSON.stringify(t.mons.map(m => m.k).sort()); if (seen.has(k)) return; seen.add(k); C.push({n, mons:t.mons, w:0, t:0}); };
    for (const t of T) add(t, t.by + ' · ' + t.tour); if (MAJ && MAJ.T) for (const t of MAJ.T) if (t.rt >= 50) add(t, t.by + ' · ' + t.tour);
    const me = TEAM.length >= 4 ? {me:1, mons:TEAM.slice()} : null, all = BTR.reduce((s, [n], r) => s + n * (r ? BTR[r - 1][1] : C.length), 0) + (me ? 4 : 3) * BTN * 2 + 3000; let done = 0;
    const tick = () => { if (++done % 20 === 0) { BT.p = Math.min(.99, done / all); btProg(); } };
    for (const [n, k] of BTR) { const J = []; for (let g = 0; g < n; g++) for (const c of C) J.push(c); await each(J, async c => { const g = c.g = (c.g || 0) + 1, q = await vsOne(c.mons, o, 1, g); c.w += q.w; c.t += q.n; tick(); }, off); if (off()) return; C.sort((a, b) => b.w / b.t - a.w / a.t); C = C.slice(0, k); }
    const best = C[0], plan = await ttPlan(foeVars(o, best.mons).foes, p => { BT.p = Math.min(.99, (done + p * 3000) / all); btProg(); return off(); }, best.mons, 1); if (plan === undefined) return; best.S = plan; done += 3000;
    if (me && (BRING.d || []).length === N()) me.S = BRING.d.slice();
    const F = me ? [...C, me] : C, J = []; for (const c of F) c.w = c.t = c.aw = c.at = 0; for (let g = 0; g < BTN; g++) { const r = T[Math.random() * T.length | 0]; for (const c of F) J.push([c, 0, g], [c, r]); }
    await each(J, async ([c, t, g]) => { if (!t) { const q = await vsOne(c.mons, o, 1, g, c.S); c.w += q.w; c.t += q.n; } else { const q = await playT({mons:c.mons, foe:t}, 1); c.aw += q.w; c.at += q.n; } tick(); }, off); if (off()) return;
    C.sort((a, b) => b.w / b.t - a.w / a.t);
    BTO[BT.id] = {L:C.map(c => ({n:c.n, mons:clone(c.mons), S:c.S || null, w:c.w / c.t, a:c.aw / c.at})), me:me ? me.w / me.t : null};
  } finally { XO = null; JOB = 0; BT = null; pushTeam(); winDraw(); }
}
const btPt = () => tr('chBtProg', Math.round(BT.p * 100) + '%');
function btProg() { const a = $('#cbtp'), b = $('#cbtb'); if (a) a.textContent = '⏳ ' + btPt(); if (b) b.style.width = Math.round(BT.p * 100) + '%'; }
/* the button (inside the row's button bar, which it closes) and the answer below it */
function btH(t, i) {
  const id = btId(t), r = BTO[id], pc = x => Math.round(x * 100) + '%';
  if (BT && BT.id === id) return `</div><p class="sm" role="status" id="cbtp">⏳ ${E(btPt())}</p><span class="pbar"><i id="cbtb" style="width:${Math.round(BT.p * 100)}%"></i></span><div class="bar"><button data-c="btstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`;
  const go = `<button data-c="btgo:${i}" class="sm"${JOB ? ' disabled' : ''}>🎯 ${E(tr(r ? 'chSwAgain' : 'chBtGo'))}</button></div>`; if (!r) return go;
  const nm = (c, j) => LP(BYK.get(c.mons[j].k).n);
  return `${go}<div class="ctr"><p class="sm"><b>🎯 ${E(tr('chBtT'))}</b></p>${r.L.map((c, j) => `<div class="adv"><p class="sm"><b>${['🥇', '🥈', '🥉'][j]} ${E(tr('chBtRes', pc(c.w)))}</b> <small class="mu">${E(tr('chBtAll', pc(c.a), '50%'))} · ${E(tr('chBtReal', pc(btReal(c.w, BTN))))}</small><br><small class="mu">${E(c.n)}</small></p><div class="pkr sm2">${c.mons.map(m => `<span class="pk br">${spr(m.k, 0, 'ps', '')}<small>${E(LP(BYK.get(m.k).n))}</small></span>`).join('')}</div>${c.S ? `<p class="sm">⭐ ${E(tr('chTtPlan', nm(c, c.S[0]) + ' + ' + nm(c, c.S[1]), c.S.slice(2).map(x => nm(c, x)).join(' + ')))}</p>` : ''}<div class="bar"><button data-c="btuse:${i}:${j}" class="sm${j ? '' : ' on'}">⚔️ ${E(tr('chCtrUse'))}</button></div></div>`).join('')}${r.me != null ? `<p class="sm">${r.me >= .5 ? '👍' : r.me >= .4 ? '⚖️' : '⚠️'} ${E(tr('chBtMe', pc(r.me)))}</p>` : ''}<p class="mu sm">${E(tr('chBtN', BTN))}</p></div>`;
}
function winB() {
  let tabs = `<div class="tb"><button data-c="wnv:0" class="sm${WNV ? '' : ' on'}">${E(tr('chAll'))}</button><button data-c="wnv:1" class="sm${WNV === 1 ? ' on' : ''}">⭐ ${E(tr('chWnFv', favOk().length))}</button><button data-c="wnv:2" class="sm${WNV === 2 ? ' on' : ''}">🏟️ ${E(tr('chMjT'))}</button></div>`;
  if (WNV === 2) { if (!MAJ || MAJ.load) return tabs + '<p class="mu sm">…</p>'; if (MAJ.err) return tabs + `<p class="sm">${E(tr('chWnE'))}</p>`; tabs += majTop(); }
  if (!WNV) tabs += `<p class="mu sm">${E(tr('chWnP', srcOf('d').reg))}</p>`;
  if (!WNV && (!WIN || WIN.load)) return tabs + '<p class="mu sm">…</p>';
  if (!WNV && WIN.err) return tabs + `<p class="sm">${E(tr('chWnE'))}</p>`;
  if (WNV === 1 && !favOk().length) return tabs + `<p class="mu sm">${E(tr('chWnNo'))}</p>`;
  const H = winHits();
  return `${tabs}${WNF.length ? `<div class="tb">${WNF.map(k => `<button data-c="wnf:${k}" class="sm on">${E(LP(BYK.get(k).n))} ✖</button>`).join('')}</div>` : ''}<p class="sm" role="status"><b>${E(tr('chWnC', H.length, H.filter(t => t.pl === 1).length))}</b></p><ul class="cl">${H.slice(0, WNN).map(t => winRow(t, WNV === 2 ? 'm' + MAJ.T.indexOf(t) : WNV ? 'f' + FAVS.indexOf(t) : WIN.T.indexOf(t))).join('')}</ul>${H.length > WNN ? `<div class="bar"><button data-c="wnmore" class="sm">${E(tr('chWnM'))}</button></div>` : ''}`;
}
function winDraw() { const a = $('#cwnb'), r = $('#cwnr'); if (a) a.innerHTML = winB(); if (r) r.innerHTML = winRes(); }
function winH() {
  if (srcOf('d').src !== 'lim') return '';
  return `<details class="c wnc" id="cwn"${WNO ? ' open' : ''}><summary><b>🏅 ${E(tr('chWnT'))}</b></summary><input id="cwnq" type="search" autocomplete="off" placeholder="${E(tr('chWnF'))}" aria-label="${E(tr('chWnF'))}" value="${E(WNQ)}"><div id="cwnr" class="res">${winRes()}</div><div id="cwnb">${winB()}</div></details>`;
}
document.addEventListener('toggle', e => { if (e.target.id === 'ctmo') TMO = e.target.open; if (e.target.id === 'cwn') { WNO = e.target.open ? 1 : 0; if (WNO) { if (WIN && WIN.err) WIN = null; winLoad(); } } }, true);
/* your team against every top tournament team. First it finds your game plan (which four, which lead) by playing: every way to bring four with every
   lead, fewer and fewer of them with more and more battles; "pick for each opponent" is one of the candidates. Then two fresh battles against each team */
const TTN = 2, TTRD = [[12, 30], [30, 10], [100, 3], [250, 1]]; let TT = LS.g('tt', null), TTR = null;
const ttKey = () => '2' + JSON.stringify(TEAM.map(t => [t.k, t.mv, t.it, t.ab, t.nat, t.sp])) + (USRC.date || '');
const ttMine = () => TT && FMT === 'd' && TT.key === ttKey() ? TT : null;
/* n battles against team t; S = the four you bring, lead first (null: the best pick for this opponent) */
const ttVs = (t, S, n, mons) => playT({foe:t, bring:S || [], mons}, n, FMT === 'd' ? S && S.length > 1 ? [0, 1] : undefined : S ? 0 : undefined);
/* wins first, then what the safe / risky switch asks for (HP left and leads that stay, or fewer turns): the simulator's own score. rAdd sums up test results */
const ldSc = (c, sty) => SIMX.teamSc({w:c.w / c.n, h:(c.h || 0) / c.n, ew:(c.ew || 0) / c.n, tw:(c.tw || 0) / c.n}, sty), rAdd = (c, q) => { for (const k of ['w', 'ef', 'ew', 'tw', 'h']) c[k] = (c[k] || 0) + (q[k] || 0); };
async function ttPlan(T, tick, mons, fix, TTR1 = TTRD) { /* fix: T are the ways one opponent can come, so no choosing after seeing them */
  const me = mons || TEAM; if (me.length < 3) return null;
  let C = fix ? [] : [{S:null, w:0, n:0}]; for (const S of bringAll(me.map(pkInfo))) for (const L of FMT === 'd' ? pairs(S.length) : S.map((x, i) => [i])) C.push({S:[...L.map(i => S[i]), ...S.filter((x, i) => !L.includes(i))], w:0, n:0});
  const all = TTR1.reduce((s, [n], r) => s + n * (r ? Math.min(C.length, TTR1[r - 1][1]) : C.length), 0); let done = 0, stop = 0;
  for (const [n, k] of TTR1) {
    const L = []; for (let g = 0; g < n; g++) { const t = T[Math.random() * T.length | 0]; for (const c of C) L.push([c, t]); }
    await each(L, async ([c, t]) => { const q = await ttVs(t, c.S, 1, mons); rAdd(c, q); c.n++; if (++done % 10 === 0 && tick(done / all)) stop = 1; }, () => stop);
    if (stop) return undefined;
    C.sort((a, b) => ldSc(b) - ldSc(a)); C = C.slice(0, k);
  }
  return C[0].S;
}
/* starting a real battle while test battles run: both use the same simulator, so the test stops first, then the battle starts */
addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-q="start"],[data-q="auto"]'); if (!b || !JOB || SIMX.live) return;
  e.stopPropagation(); e.preventDefault(); const q = b.dataset.q; b.disabled = true; b.textContent = '…';
  if (TTR) TTR.stop = 1; if (BT) BT.stop = 1; if (SWT) SWT.stop = 1; if (TPR) TPR.stop = 1; if (MXR) MXR.stop = 1; if (UPR) UPR.stop = 1; if (MT && MT.run) MT.stop = 1; if (window.VIDC) window.VIDC.stop();
  while (JOB) await sleep(40);
  await sleep(60); const x = [...document.querySelectorAll(`[data-q="${q}"]`)].find(y => y.offsetParent); if (x) { x.disabled = false; x.click(); }
}, true);
async function ttRun() {
  if (JOB || !SIMX || SIMX.live || !TEAM.length || FMT !== 'd') return; JOB = 1; TTR = {i:0, n:0};
  try {
    ttDraw(); await winLoad(); if (!WIN || !WIN.T) return;
    while (SIMX._test.B || SIMX.busy) await sleep(30);
    const key = ttKey(), old = ttMine(), R = {key, w:0, n:0, by:{}}, off = () => TTR.stop || ttKey() !== key;
    R.plan = old ? old.plan : await ttPlan(WIN.T, p => { TTR.p = p; ttProg(); return off(); }); if (R.plan === undefined) return;
    TTR.p = null; TTR.n = WIN.T.length;
    await each(WIN.T, async t => {
      const q = await ttVs(t, R.plan, TTN);
      R.w += q.w; R.n += q.n; for (const k of new Set(t.mons.map(m => m.k))) { const z = R.by[k] || (R.by[k] = [0, 0]); z[0] += q.w; z[1] += q.n; }
      TTR.i++; ttProg();
    }, off);
    if (TTR.i === TTR.n && R.n) { if (old) { R.w += old.w; R.n += old.n; for (const k in old.by) { const z = R.by[k] || (R.by[k] = [0, 0]); z[0] += old.by[k][0]; z[1] += old.by[k][1]; } } TT = R; LS.s('tt', TT); }
  } finally { XO = null; JOB = 0; TTR = null; pushTeam(); ttDraw(); }
}
const ttPt = () => TTR.p != null ? tr('chTtFind', Math.round(TTR.p * 100) + '%') : tr('chTtProg', TTR.i, TTR.n || '…'), ttPc = () => Math.round(TTR.p != null ? TTR.p * 100 : TTR.n ? TTR.i / TTR.n * 100 : 0);
function ttProg() { const a = $('#cttp'), b = $('#cttb'); if (a) a.textContent = '⏳ ' + ttPt(); if (b) b.style.width = ttPc() + '%'; }
function ttB() {
  if (TTR) return `<p class="sm" role="status" id="cttp">⏳ ${E(ttPt())}</p><span class="pbar"><i id="cttb" style="width:${ttPc()}%"></i></span><div class="bar"><button data-c="ttstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`;
  const r = ttMine(), av = USE.d.tt || 50; if (!r) return `<div class="bar"><button data-c="ttgo" class="on">▶ ${E(tr('chTtGo'))}</button></div>`;
  const p = r.w / r.n, pc = Math.round(p * 100), er = Math.max(1, Math.round(196 * Math.sqrt(p * (1 - p) / r.n)));
  const by = Object.entries(r.by).filter(([k, z]) => BYK.has(k) && z[1] >= 60).map(([k, [w, n]]) => [k, w / n, (w / n - p) / Math.sqrt(Math.max(.01, p * (1 - p)) / n)]);
  const ls = (t, L) => L.length ? `<p class="sm"><b>${t}</b></p><ul class="cl thr">${L.map(([k, v]) => `<li>${spr(k, 0, 'ps', '')}<b>${E(LP(BYK.get(k).n))}</b> <small class="mu">${Math.round(v * 100)}%</small></li>`).join('')}</ul>` : '';
  return `<p class="sm" role="status"><b>${pc >= av + 5 ? '👍' : pc >= av - 5 ? '⚖️' : '⚠️'} ${E(tr('chTtRes', pc + '%', nf(r.n), er))}</b></p>${ttPlanH(r.plan)}${ls('⚠️ ' + E(tr('chTtHard')), by.filter(x => x[2] <= -2).sort((a, b) => a[2] - b[2]).slice(0, 4))}${ls('👍 ' + E(tr('chTtEasy')), by.filter(x => x[2] >= 2).sort((a, b) => b[2] - a[2]).slice(0, 4))}<div class="bar"><button data-c="ttgo" class="sm">▶ ${E(tr('chTtMore'))}</button></div>`;
}
function ttPlanH(S) {
  if (!S) return `<p class="sm">⭐ ${E(tr('chTtAny'))}</p>`; if (S.some(i => !TEAM[i])) return '';
  const nm = i => LP(BYK.get(TEAM[i].k).n), on = (BRING.d || []).join() === S.join();
  return `<div class="adv"><p class="sm">⭐ <b>${E(tr('chTtPlan', nm(S[0]) + ' + ' + nm(S[1]), S.slice(2).map(nm).join(' + ')))}</b></p><div>${S.map(i => spr(TEAM[i].k, 0, 'ps', '')).join('')}</div>${S.length === N() && TEAM.length > N() ? `<div class="bar">${on ? `<span class="sm">✅ ${E(tr('chTtUsed'))}</span>` : `<button data-c="ttuse" class="sm">${E(tr('chTtUse'))}</button>`}</div>` : ''}</div>`;
}
function ttDraw() { const e = $('#cttx'); if (e) e.innerHTML = ttB(); }
function ttH() { return TEAM.length && FMT === 'd' && srcOf('d').src === 'lim' ? `<details class="c ttc"${TTR || ttMine() ? ' open' : ''}><summary><b>🎯 ${E(tr('chTtT'))}</b></summary><p class="mu sm">${E(tr('chTtP', (USE.d.tt || 50) + '%'))}</p><div id="cttx">${ttB()}</div></details>` : ''; }
/* ranked singles: the ten kinds of team met most (singles.json, tools/champions/people/singles_types.js: counted from real battles, no names) */
let SGL = null, SGP = null;
function sglLoad() {
  if (SGL && !SGL.err) return SGP; SGL = {load:1};
  return SGP = fetch('singles.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { SGL = {date:j.date, cov:j.cov, n:j.n, types:j.types.map(y => { const T = y.T.map(M => ({by:'', mons:M.map(([k, it, ab, nat, mv, sp]) => ({k, it, ab, nat, mv, sp, r:''})).filter(t => BYK.has(t.k))})).filter(t => t.mons.length === 6); return {n:y.n, T}; }).filter(y => y.T.length)}; }).catch(() => { SGL = {err:1}; }).then(tpDraw);
}
/* tournament prep: the ten kinds of team you meet most (doubles: the top tournament teams that share at least four Pokémon, singles: ranked battles, three), and
   for each of them the best team to bring, the best lead and how that goes in fresh battles. A kind = {id, t: a typical team, T: its teams, n: how common} */
const TPR1 = [[6, 20], [14, 6], [40, 2]], TPN = 240; let TP = LS.g('tprep2', {}), TPR = null, TPT = null;
const tpKey = () => FMT + ttKey() + (FMT === 's' && SGL && SGL.date || ''), tpLoad = () => FMT === 'd' ? winLoad() : sglLoad(), tpHas = () => !!(FMT === 'd' ? WIN && WIN.T : SGL && SGL.types);
const tpMine = () => TP[FMT] && TP[FMT].key === tpKey() ? TP[FMT] : null;
function tpTypes() {
  if (FMT === 's') return SGL.ty || (SGL.ty = SGL.types.map(y => ({id:'s' + y.T[0].mons.map(m => m.k).join() + y.n, t:y.T[0], T:y.T, n:y.n})));
  if (TPT && TPT.w === WIN) return TPT.L; const A = WIN.T.map(t => new Set(t.mons.map(m => BYK.get(m.k).d))), free = new Set(A.keys()), L = [];
  for (let r = 0; r < 10; r++) { let best = [], bi = -1; for (const i of free) { const M = []; for (const j of free) { let c = 0; for (const x of A[i]) if (A[j].has(x)) c++; if (c >= 4) M.push(j); } if (M.length > best.length) { best = M; bi = i; } }
    if (best.length < 4) break; best.forEach(j => free.delete(j)); const t = WIN.T[bi]; L.push({id:t.by + '|' + t.tour + '|' + best.length, t, T:best.map(j => WIN.T[j]), n:best.length}); }
  TPT = {w:WIN, L}; return L;
}
const tpAll = () => FMT === 'd' ? WIN.T.length : Math.round(SGL.types.reduce((a, y) => a + y.n, 0) / SGL.cov * 100);
/* any opponent, as common as in reality */
const tpPool = () => { if (FMT === 'd') return () => WIN.T[Math.random() * WIN.T.length | 0]; const Y = tpTypes(), n = Y.reduce((a, y) => a + y.n, 0); return () => { let r = Math.random() * n, i = 0; while (i < Y.length - 1 && (r -= Y[i].n) > 0) i++; return Y[i].T[Math.random() * Y[i].T.length | 0]; }; };
async function tpRun() {
  if (JOB || !SIMX || SIMX.live || TEAM.length < 4) return; JOB = 1; TPR = {p:0, i:0, n:0};
  try {
    tpDraw(); await tpLoad(); if (!tpHas()) return; while (SIMX._test.B || SIMX.busy) await sleep(30);
    const f = FMT, key = tpKey(), off = () => TPR.stop || tpKey() !== key, Y = tpTypes(), o = tpMine(), R = o && o.L.length < Y.length && o.L.every(x => Y.some(y => y.id === x.id)) ? o : {key, L:[]}; TPR.n = Y.length; /* stopped before: go on there */
    for (const [i, y] of Y.entries()) {
      if (R.L.some(x => x.id === y.id)) continue; TPR.i = i; const S = await ttPlan(y.T, p => { TPR.p = (i + p * .85) / Y.length; tpProg(); return off(); }, null, 1, TPR1); if (S === undefined) return;
      let w = 0, n = 0; await each(Array.from({length:TPN}, (_, a) => y.T[a % y.T.length]), async t => { const q = await ttVs(t, S, 1); w += q.w; n++; if (n % 20 === 0) { TPR.p = (i + .85 + .15 * n / TPN) / Y.length; tpProg(); } }, off); if (off()) return;
      R.L.push({id:y.id, S, w:w / n, n:y.n}); TP[f] = R; LS.s('tprep2', TP); tpDraw();
    }
  } finally { JOB = 0; TPR = null; pushTeam(); tpDraw(); }
}
const tpPt = () => tr('chTpProg', Math.min(TPR.n || 10, TPR.i + 1), TPR.n || 10);
function tpProg() { const a = $('#ctpp'), b = $('#ctpb'); if (a) a.textContent = '⏳ ' + tpPt(); if (b) b.style.width = Math.round(TPR.p * 100) + '%'; }
/* what to know about a kind of team: what it sets up, which of its Pokémon is the most dangerous for your four and who of yours answers it best */
const TPM = ['Trick Room', 'Tailwind', 'Rain Dance', 'Sunny Day', 'Sandstorm', 'Snowscape', 'Aurora Veil', 'Electric Terrain', 'Grassy Terrain', 'Misty Terrain', 'Psychic Terrain', 'Follow Me', 'Rage Powder', 'Fake Out', 'Wide Guard', 'Perish Song'], TPA = ['Drizzle', 'Drought', 'Sand Stream', 'Snow Warning', 'Electric Surge', 'Grassy Surge', 'Misty Surge', 'Psychic Surge', 'Intimidate', 'Commander'];
function tpNotes(y, S) {
  const T = y.T, cnt = new Map(), add = (z, n) => { const k = z + n; cnt.set(k, (cnt.get(k) || 0) + 1); };
  for (const t of T) { const m = new Set(t.mons.flatMap(x => x.mv).filter(x => TPM.includes(x))), a = new Set(t.mons.flatMap(x => [x.ab, ...(BYK.get(x.k).tag ? abOf(BYK.get(x.k)).map(q => q.n) : [])]).filter(x => TPA.includes(x))); m.forEach(x => add('m', x)); a.forEach(x => add('a', x)); }
  const set = [...cnt].filter(x => x[1] >= T.length * .5).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k[0] === 'm' ? LM(k.slice(1)) : LA(k.slice(1)));
  const F = y.t.mons, me = S.map(i => TEAM[i]).filter(Boolean), D = F.map(f => [f, me.reduce((s, t) => s + mu1(t, f), 0)]).sort((a, b) => a[1] - b[1]).map(([f]) => [f, me.slice().sort((a, b) => mu1(b, f) - mu1(a, f))[0]]).filter(([f, a]) => a && BYK.get(a.k).d !== BYK.get(f.k).d).slice(0, 2);
  return {set, D};
}
function tpB() {
  const run = TPR ? `<p class="sm" role="status" id="ctpp">⏳ ${E(tpPt())}</p><span class="pbar"><i id="ctpb" style="width:${Math.round(TPR.p * 100)}%"></i></span><div class="bar"><button data-c="tpstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>` : '';
  const r = tpMine(); if (!r) return run || `<div class="bar"><button data-c="tpgo" class="on">▶ ${E(tr('chTpGo'))}</button></div>`;
  if (!tpHas()) { if (!(FMT === 'd' ? WIN : SGL)) setTimeout(tpLoad, 0); return run; }
  const Y = tpTypes(), nm = i => LP(BYK.get(TEAM[i].k).n), av = USE.d.tt || 50, R = r.L.map((x, j) => ({x, j, y:Y.find(y => y.id === x.id)})).filter(z => z.y && z.x.S.every(i => TEAM[i])); if (!R.length) return run || `<div class="bar"><button data-c="tpgo" class="on">▶ ${E(tr('chTpGo'))}</button></div>`;
  const sum = R.reduce((s, z) => s + z.x.n, 0), all = R.reduce((s, z) => s + z.x.w * z.x.n, 0) / sum, ic = w => w * 100 >= av + 5 ? '👍' : w * 100 >= av - 5 ? '⚖️' : '⚠️';
  return `${run}${TPR ? '' : `<p class="sm" role="status"><b>${ic(all)} ${E(tr(FMT === 'd' ? 'chTpRes' : 'chTpResS', Math.round(all * 100) + '%', Math.round(sum / tpAll() * 100) + '%'))}</b></p>`}${R.map(({x, j, y}) => { const t = y.t, N = tpNotes(y, x.S);
    return `<details class="tpt" data-tp="${j}"><summary><span class="tpw">${ic(x.w)} <b>${Math.round(x.w * 100)}%</b><br><small class="mu">${E(tr('chTpN', y.n))}</small></span><span class="tps">${t.mons.map(m => spr(m.k, 0, 'ps', LP(BYK.get(m.k).n))).join('')}</span></summary>
<p class="sm">⭐ <b>${E(FMT === 'd' ? tr('chTtPlan', nm(x.S[0]) + ' + ' + nm(x.S[1]), x.S.slice(2).map(nm).join(' + ')) : tr('chTtPlan', nm(x.S[0]), x.S.slice(1).map(nm).join(' + ')))}</b></p>${N.D.map(([f, a]) => `<p class="sm">⚠️ ${E(tr('chTpD', LP(BYK.get(f.k).n), LP(BYK.get(a.k).n)))}</p>`).join('')}${N.set.length ? `<p class="sm">🌀 ${E(tr('chTpSet', N.set.join(' · ')))}</p>` : ''}
<div class="bar"><button data-c="tpvs:${j}" class="sm on">⚔️ ${E(tr('chTpVs'))}</button>${MXR ? '' : `<button data-c="mxgo:${j}" class="sm">🔧 ${E(tr('chMxGo'))}</button>`}</div>${mxB(x.id)}</details>`; }).join('')}${TPR ? '' : `<div class="bar"><button data-c="tpgo" class="${r.L.length < Y.length ? 'on' : 'sm'}">▶ ${E(r.L.length < Y.length ? tr('chTpMore', r.L.length, Y.length) : tr('chSwAgain'))}</button></div>`}`;
}
/* fix this matchup: every popular Pokémon in place of every one of yours against this one kind of team, by playing. The best two then play fresh battles
   against it and against everything else, and a swap that clearly costs you more elsewhere than it brings overall isn't shown */
const MXW = [[8, 100], [20, 26], [50, 8], [110, 2]], MXN = 500; let MXR = null, MXO = null;
const mxMine = id => MXO && MXO.key === tpKey() && MXO.id === id ? MXO : null;
/* C = swaps to try ({i, t, mons}), T = the teams to beat, any() = any opponent. Null when stopped or without swaps */
async function swRace(C, T, any, off, prog) {
  const base = {mons:TEAM.slice(), w:0, n:0}, p = (x, o) => Math.max(0, Math.min(1, x.w / x.n - (o ? 0 : x.b || 0)));
  if (!C.length) return {base:null, all:null, L:[]}; const all = MXW.reduce((s, [n], r) => s + n * (r ? Math.min(C.length, MXW[r - 1][1]) : C.length), 0) + 2 * (1 + Math.min(C.length, 2)) * MXN; let done = 0;
  const play = async (L, n, pick) => { const J = []; for (let g = 0; g < n; g++) { const t = pick(g); for (const c of L) J.push([c, t]); } await each(J, async ([c, t]) => { const q = await playT({mons:c.mons, foe:t}, 1); c.w += q.w; c.n += q.n; if (++done % 20 === 0) prog(done / all); }, off); };
  const his = g => T[g % T.length]; for (const [n, k] of MXW) { await play(C, n, his); if (off()) return null; C.sort((a, b) => p(b) - p(a)); C = C.slice(0, k); }
  const L = [base, ...C], one = {}, tot = {}; L.forEach(c => { c.w = c.n = 0; }); await play(L, MXN, his); if (off()) return null; L.forEach((c, i) => { one[i] = p(c); c.w = c.n = 0; }); await play(L, MXN, any); if (off()) return null; L.forEach((c, i) => { tot[i] = p(c); });
  const er = (a, b) => 1.96 * Math.sqrt((a * (1 - a) + b * (1 - b)) / MXN);
  return {base:one[0], all:tot[0], L:C.map((c, i) => ({i:c.i, t:c.t, w:one[i + 1], all:tot[i + 1], er:er(one[i + 1], one[0])})).filter(x => x.w - one[0] > x.er && x.all > tot[0] - .03).sort((a, b) => b.w + b.all - a.w - a.all).slice(0, 2)};
}
async function mxRun(j) {
  const r = tpMine(), z = r && r.L[j], y = z && tpHas() && tpTypes().find(y => y.id === z.id); if (!y || JOB || !SIMX || SIMX.live || TEAM.length < 4) return;
  JOB = 1; MXR = {id:y.id, p:0}; const key = tpKey(), off = () => MXR.stop || tpKey() !== key;
  try {
    tpDraw(); while (SIMX._test.B || SIMX.busy) await sleep(30); const r = await swRace(swCands(), y.T, tpPool(), off, q => { MXR.p = q; mxProg(); }); if (!r) return;
    MXO = {key, id:y.id, base:r.base, all:r.all, L:r.L};
  } finally { JOB = 0; MXR = null; pushTeam(); tpDraw(); }
}
const mxPt = () => tr('chSwProg', Math.round(MXR.p * 100) + '%');
function mxProg() { const a = $('#cmxp'), b = $('#cmxb'); if (a) a.textContent = '⏳ ' + mxPt(); if (b) b.style.width = Math.round(MXR.p * 100) + '%'; }
function mxB(id) {
  if (MXR && MXR.id === id) return `<p class="sm" role="status" id="cmxp">⏳ ${E(mxPt())}</p><span class="pbar"><i id="cmxb" style="width:${Math.round(MXR.p * 100)}%"></i></span><div class="bar"><button data-c="mxstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`;
  const r = mxMine(id), pc = x => Math.round(x * 100) + '%'; if (!r) return '';
  if (!r.L.length) return `<p class="sm" role="status">🤷 ${E(tr('chMxNone', pc(r.base)))}</p><p class="mu sm">${E(tr('chMxNote'))}</p>`;
  return r.L.map((x, j) => `<div class="adv"><p class="sm"><b>${j ? '🥈' : '🔧'} ${E(tr('chFixSwap', LP(BYK.get(TEAM[x.i].k).n), LP(BYK.get(x.t.k).n)))}</b></p><p class="sm">${spr(TEAM[x.i].k, 0, 'ps', '')} → ${spr(x.t.k, 0, 'ps', '')} <b>${E(tr('chMxRes', pc(r.base), pc(x.w), pc(r.all), pc(x.all)))}</b></p><p class="sm mu">${E(LI(x.t.it))} · ${E(LA(x.t.ab))} · ${E(LN(x.t.nat))} · ${x.t.mv.map(n => E(LM(n))).join(' · ')}</p><div class="bar"><button data-c="mxok:${j}" class="sm on">✅ ${E(tr('chFixOk'))}</button></div></div>`).join('') + `<p class="mu sm">${E(tr('chMxNote'))}</p>`;
}
/* "getting popular": a rising Pokémon your team has no answer to. Each of yours plays it one-on-one (your own sets against its most used one, UPN battles).
   Measured in December 2026 on 360 random teams of popular Pokémon: in singles a team with no good answer, or only one, wins about 21 points less against teams
   that have it than against others; in doubles having only one costs nothing, none at all about 6. So that is when the warning shows */
const UPN = 12; let UPW = LS.g('upw', null), UPH = LS.g('uph', {}), UPR = null, UPO = null, UPB = 0;
const upKey = () => FMT + '|' + (USRC.date || '') + '|' + TEAM.map(muK).join(';');
/* the rising ones: this week's risers first (doubles), then those that clearly grew in a month and aren't falling again */
function upList() {
  const w = USE[FMT].wk || {}, dn = new Set((w.dn || []).map(r => r[0])), L = (w.up || []).map(([k, a, b]) => ({k, a, b, wk:1}));
  rising().forEach(([k, a, b, c]) => { if (c && a > b && !dn.has(k) && !L.some(x => x.k === k)) L.push({k, a, b}); });
  return L.filter(x => BYK.has(x.k) && x.a >= 5 && setOf(x.k, FMT)).sort((x, y) => y.a - x.a).slice(0, 10);
}
async function upDuel(t, k) { const m = BYK.get(k); if (BYK.get(t.k).d === m.d) return .5; const q = await SIMX.duel(simSet(t), simSet(fromSet(k, setOf(k, FMT))), G.level, UPN); return q ? (q.a + q.d / 2) / q.n : 0; }
async function upRun() {
  if (UPB || !SIMX || TEAM.length < 4 || (UPW && UPW.key === upKey())) return; if (!HIS) { hisLoad(); return; } if (HIS.load) return;
  const free = () => !JOB && !SIMX.live && !SIMX.busy && !SIMX._test.B; if (!free()) return; UPB = 1; const key = upKey(), T = clone(TEAM), F = FMT, L = [];
  try {
    for (const x of upList()) { const w = []; for (const t of T) { if (!free() || upKey() !== key) return; w.push(await upDuel(t, x.k)); await sleep(0); }
      const mx = Math.max(...w), ok = w.map((v, i) => [v, i]).filter(z => z[0] >= .6), none = F === 'd' ? mx < .5 : !ok.length; if (none || (F === 's' && ok.length === 1)) L.push(Object.assign(x, {one:none ? null : T[ok[0][1]].k})); }
    /* no answer at all first, then the most common */
    L.sort((a, b) => (a.one ? 1 : 0) - (b.one ? 1 : 0) || b.a - a.a); UPW = {key, L:L.slice(0, 4)}; LS.s('upw', UPW);
    const e = document.activeElement; if ((TAB === 'start' || TAB === 'team') && !(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))) rerender();
  } catch (e) { console.warn(e); } finally { UPB = 0; if (upKey() !== key) setTimeout(upRun, 500); }
}
const upHid = x => UPH[FMT + x.k] === (USRC.date || ''), upNow = () => TEAM.length > 3 && UPW && UPW.key === upKey() ? UPW.L.find(x => BYK.has(x.k) && !upHid(x)) || null : null;
const upTx = x => x.one ? tr('chUpO', LP(BYK.get(x.one).n)) : tr('chUpN'), upPc = v => nf(Math.round(v * 10) / 10) + '%';
async function upFix(k) {
  if (JOB || !SIMX || SIMX.live || TEAM.length < 4) return; JOB = 1; UPR = {k, p:0}; UPO = null; const key = upKey(), off = () => UPR.stop || upKey() !== key, x = UPW && UPW.L.find(z => z.k === k), d = BYK.get(k).d;
  try {
    upDraw(); while (SIMX._test.B || SIMX.busy) await sleep(30); await tpLoad(); if (off()) return;
    const O = oppList().filter(o => o.g === 'u' || o.g === 'x'), all = tpHas() ? (FMT === 'd' ? WIN.T : tpTypes().flatMap(y => y.T)) : O, any = tpHas() ? tpPool() : () => O[Math.random() * O.length | 0];
    const T = [...new Set([...all, ...O])].filter(t => t.mons.some(m => m.k === k)); if (T.length < 4) T.push({mons:buildAround(k)});
    /* only swaps that bring an answer to it, and that keep the one you have */
    const C = [], W = new Map(); for (const c of swCands()) { if (x && x.one && TEAM[c.i].k === x.one) continue; const id = muK(c.t); if (!W.has(id)) { if (off()) return; W.set(id, BYK.get(c.t.k).d === d ? 0 : await upDuel(c.t, k)); await sleep(0); } if (W.get(id) >= .6) C.push(c); }
    const r = await swRace(C, T, any, off, q => { UPR.p = q; upProg(); }); if (r) UPO = Object.assign({key, k}, r);
  } finally { JOB = 0; UPR = null; pushTeam(); upDraw(); }
}
const upPt = () => tr('chSwProg', Math.round(UPR.p * 100) + '%');
function upProg() { const a = $('#cupp'), b = $('#cupi'); if (a) a.textContent = '⏳ ' + upPt(); if (b) b.style.width = Math.round(UPR.p * 100) + '%'; }
function upB() {
  const x = upNow(); if (!x) return ''; const nm = LP(BYK.get(x.k).n), pc = v => Math.round(v * 100) + '%', o = UPO && UPO.key === upKey() && UPO.k === x.k ? UPO : null;
  const go = UPR ? `<p class="sm" role="status" id="cupp">⏳ ${E(upPt())}</p><span class="pbar"><i id="cupi" style="width:${Math.round(UPR.p * 100)}%"></i></span><div class="bar"><button data-c="upstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`
    : !o ? `<div class="bar"><button data-c="upfix:${x.k}" class="on">🔧 ${E(tr('chUpF'))}</button><button data-c="upno:${x.k}" class="sm">${E(tr('chUpK'))}</button></div>`
    : !o.L.length ? `<p class="sm" role="status">🤷 ${E(tr('chUpX'))}</p><div class="bar"><button data-c="upno:${x.k}" class="sm">${E(tr('chUpK'))}</button></div>`
    : o.L.slice(0, 1).map(z => `<p><b>🔧 ${E(tr('chFixSwap', LP(BYK.get(TEAM[z.i].k).n), LP(BYK.get(z.t.k).n)))}</b> ${spr(TEAM[z.i].k, 0, 'ps', '')}→${spr(z.t.k, 0, 'ps', '')}</p><p class="sm">${E(tr('chUpR', nm, pc(o.base), pc(z.w), pc(o.all), pc(z.all)))}</p><div class="bar"><button data-c="upok:0" class="on">✅ ${E(tr('chFixOk'))}</button><button data-c="upno:${x.k}" class="sm">${E(tr('chUpK'))}</button></div>`).join('');
  return `<section class="c upw"><div class="upt">${spr(x.k, 0, 'csp', '')}<div><h3>⚠️ ${E(tr('chUpT', nm))}</h3><p class="mu sm">${E(tr(x.wk ? 'chUpW' : 'chUpM', upPc(x.b), upPc(x.a)))}</p></div></div><p>${E(upTx(x))}</p>${go}</section>`;
}
const upH = () => `<div id="cupb">${upB()}</div>`;
function upDraw() { const e = $('#cupb'); if (e) e.innerHTML = upB(); }
function tpDraw() { const e = $('#ctpx'); if (!e) return; const op = new Set([...e.querySelectorAll('.tpt[open]')].map(x => x.dataset.tp)); e.innerHTML = tpB(); op.forEach(i => { const d = e.querySelector(`.tpt[data-tp="${i}"]`); if (d) d.open = true; }); }
function tpH() { return TEAM.length > 3 && (FMT === 's' || srcOf('d').src === 'lim') ? `<details class="c tpc"${TPR || MXR || tpMine() ? ' open' : ''}><summary><b>🏟️ ${E(tr('chTpT'))}</b></summary><p class="mu sm">${E(tr(FMT === 'd' ? 'chTpP' : 'chTpPS'))}</p><div id="ctpx">${tpB()}</div></details>` : ''; }
/* fix my weak spot: every popular Pokémon in place of every one of yours, by playing: fewer and fewer swaps, more and more battles, all against the same
   opponents. The best two and your team as it is then play the same fresh battles, so a lucky swap can't win by luck alone */
const SWR = [[10, 100], [24, 30], [60, 8], [160, 2]], SWN = 800; let SWT = null, SWO = null;
const swKey = () => FMT + ttKey(), swMine = () => SWO && SWO.key === swKey() ? SWO : null;
function swCands() {
  const L = [], EB = USE[FMT].eb || (PPL && PPL[FMT] && PPL[FMT].eb);
  for (const [k] of USE[FMT].top.slice(0, 60)) {
    const m = BYK.get(k), S = (SETS[k] || {})[FMT] || []; if (!m || !mnF(m) || !S.length || (EB && EB[k] == null)) continue;
    for (let i = 0; i < TEAM.length; i++) {
      const rest = TEAM.filter((t, x) => x !== i), items = new Set(rest.map(t => t.it).filter(Boolean));
      if (TEAM[i].k === k || rest.some(t => BYK.get(t.k).d === m.d) || (m.tag && rest.filter(t => BYK.get(t.k).tag).length > 1)) continue;
      const st = S.find(z => !(z.it && items.has(z.it))); if (!st) continue;
      const t = fromSet(k, st); L.push({i, t, mons:TEAM.map((x, y) => y === i ? t : x), w:0, n:0, b:EB ? (Math.max(0, EB[k]) + Math.max(0, -(EB[TEAM[i].k] || 0))) / 100 : 0});
    }
  }
  return L;
}
async function swRun() {
  if (JOB || !SIMX || SIMX.live || TEAM.length < 4) return; JOB = 1; SWT = {p:0}; const key = swKey(), off = () => SWT.stop || swKey() !== key;
  try {
    swDraw(); await tpLoad(); const T = tpHas() ? [1] : oppList().filter(o => o.g === 'u' || o.g === 'x'), rnd = tpHas() ? tpPool() : () => T[Math.random() * T.length | 0];
    /* c.b: what the engine overrates in the new one or underrates in the old one, measured on real teams (tools/champions/bias.js, people/bias_s.js); only ever taken off */
    const base = {mons:TEAM.slice(), w:0, n:0}, p = x => Math.max(0, Math.min(1, x.w / x.n - (x.b || 0))), se = c => Math.sqrt((p(c) * (1 - p(c)) + p(base) * (1 - p(base))) / SWN);
    let C = swCands(); if (!C.length || !T.length) return;
    const all = SWR.reduce((s, [n], r) => s + n * (r ? Math.min(C.length, SWR[r - 1][1]) : C.length), 0) + 3 * SWN; let done = 0;
    const play = async (L, n) => { const J = []; for (let g = 0; g < n; g++) { const t = rnd(); for (const c of L) J.push([c, t]); }
      await each(J, async ([c, t]) => { const q = await playT({mons:c.mons, foe:t}, 1); c.w += q.w; c.n += q.n; if (++done % 20 === 0) { SWT.p = done / all; swProg(); } }, off); };
    for (const [n, k] of SWR) { await play(C, n); if (off()) return; C.sort((a, b) => p(b) - p(a)); C = C.slice(0, k); }
    C.forEach(c => { c.w = c.n = 0; }); await play([base, ...C], SWN); if (off()) return;
    SWO = {key, base:p(base), n:SWN, L:C.filter(c => p(c) - p(base) > 1.96 * se(c)).sort((a, b) => p(b) - p(a)).map(c => ({i:c.i, t:c.t, w:p(c), er:1.96 * se(c)}))};
  } finally { JOB = 0; SWT = null; pushTeam(); swDraw(); }
}
const swPt = () => tr('chSwProg', Math.round((SWT.p || 0) * 100) + '%');
function swProg() { const a = $('#cswp'), b = $('#cswb'); if (a) a.textContent = '⏳ ' + swPt(); if (b) b.style.width = Math.round((SWT.p || 0) * 100) + '%'; }
function swB() {
  if (SWT) return `<p class="sm" role="status" id="cswp">⏳ ${E(swPt())}</p><span class="pbar"><i id="cswb" style="width:${Math.round((SWT.p || 0) * 100)}%"></i></span><div class="bar"><button data-c="swstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`;
  const r = swMine(), pc = x => Math.round(x * 100) + '%', go = c => `<div class="bar"><button data-c="swgo" class="${c}"${JOB ? ' disabled' : ''}>▶ ${E(tr(r ? 'chSwAgain' : 'chSwGo'))}</button></div>`; if (!r) return go('on');
  if (!r.L.length) return `<p class="sm" role="status">👍 ${E(tr('chSwNone', pc(r.base), nf(r.n)))}</p>${go('sm')}`;
  return r.L.map((x, j) => `<div class="adv"><p class="sm"><b>${j ? '🥈' : '🔧'} ${E(tr('chFixSwap', LP(BYK.get(TEAM[x.i].k).n), LP(BYK.get(x.t.k).n)))}</b></p><p class="sm">${spr(TEAM[x.i].k, 0, 'ps', '')} → ${spr(x.t.k, 0, 'ps', '')} <b>${E(tr('chSwRes', pc(r.base), pc(x.w), nf(r.n), Math.max(1, Math.round(x.er * 100))))}</b></p>${wrL(x.t.k, FMT)}<p class="sm mu">${E(LI(x.t.it))} · ${E(LA(x.t.ab))} · ${E(LN(x.t.nat))} · ${x.t.mv.map(n => E(LM(n))).join(' · ')}</p><div class="bar"><button data-c="swok:${j}" class="sm on">✅ ${E(tr('chFixOk'))}</button></div></div>`).join('') + go('sm');
}
function swDraw() { const e = $('#cswx'); if (e) e.innerHTML = swB(); }
function swH() { return TEAM.length > 3 ? `<details class="c swc"${SWT || swMine() ? ' open' : ''}><summary><b>🔧 ${E(tr('chSwT'))}</b></summary><p class="mu sm">${E(tr('chSwP'))}</p><div id="cswx">${swB()}</div></details>` : ''; }
function metaH() {
  const L = oppList().filter(o => !o.own);
  return `<details class="c"><summary><b>🏆 ${E(tr('chMetaT'))}</b></summary><p class="mu sm">${E(tr('chMetaP'))}</p><div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="sm${FMT === f ? ' on' : ''}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div>
${metaListH()}</details>`;
}
const roleL = r => { const k = 'chR_' + norm(r); const s = tr(k); return s === k ? r : s; };
function editH(i) {
  const t = TEAM[i], m = BYK.get(t.k), L = learn(m), b = baseOf(m);
  const ab = abOf(b).map(a => `<option${a.n === t.ab ? ' selected' : ''} value="${E(a.n)}">${E(LA(a.n))}</option>`).join('');
  const items = Object.keys(ITEMS).filter(x => ITEMS[x][1] !== 1 || MS[t.k] === x || MONS.some(z => z.tag && MS[z.k] === x && z.d === m.d)).sort((a, b) => LI(a).localeCompare(LI(b), LOC()));
  const it = `<option value="">—</option>` + items.map(x => `<option${x === t.it ? ' selected' : ''} value="${E(x)}">${E(LI(x))}</option>`).join('');
  const nat = Object.keys(NATS).map(n => `<option value="${n}"${n === t.nat ? ' selected' : ''}>${E(LN(n))}</option>`).join('');
  const mv = j => `<select data-e="mv:${j}"><option value="">—</option>${L.map(x => `<option${x.n === t.mv[j] ? ' selected' : ''} value="${E(x.n)}">${E(LM(x.n))}</option>`).join('')}</select>`;
  const st = stats(m, G.level, t.nat, t.sp);
  return `<div class="ed"><div class="sg"><label>${E(tr('chAbility'))}<select data-e="ab">${ab}</select></label><label>${E(tr('chItem'))}<select data-e="it">${it}</select></label><label>${E(tr('chNature'))}<select data-e="nat">${nat}</select></label></div>
<p class="mu sm"><b>${E(tr('chMoves'))}</b></p><div class="sg">${[0,1,2,3].map(mv).join('')}</div>
<p class="mu sm"><b>${E(tr('chSP', spSum(t.sp), G.sp.total))}</b></p><div class="spg">${STN.map((s, j) => `<label>${E(LS6(j))}<input type="number" min="0" max="${G.sp.max}" inputmode="numeric" data-e="sp:${j}" value="${t.sp[j]}"><small>${st[j]}</small></label>`).join('')}</div>
<div class="bar"><button data-c="edit:-1" class="sm on">${E(tr('chDone'))}</button></div></div>`;
}
function addResults(q) {
  const v = snorm(q), el = $('#caddr'); if (!el) return;
  if (!v) { el.innerHTML = ''; return; }
  const R = MONS.filter(m => !battleForm(m) && mnF(m) && (norm(m.n).includes(v) || snorm(LP(m.n)).includes(v) || NAMES.hit(m.n, v))).slice(0, 10);
  el.innerHTML = R.map(m => `<button data-c="add:${m.k}" class="rr">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)}</button>`).join('') || `<p class="mu sm">${E(tr('chNone'))}</p>`;
}

/* ---------- Pokédex tab ---------- */
let CO = LS.g('copt', {spread:0, hh:0, int:0, wx:'', ter:''}), SPT = LS.g('spt', {tw:0, tr:0, b:0});
let DQ = '', DT = -1, DS = LS.g('dsort', 'u');
const useOf = (k, f) => (USE[f].top.find(x => x[0] === k) || null);
const useRank = (k, f) => { const i = USE[f].top.findIndex(x => x[0] === k); return i < 0 ? 999 : i; };
/* how common each Pokémon was since the game came out: history.json (tools/champions/history.js) = d/s: {p:[[from, to, rules, teams or battles]], m:{k:[% per point]}} */
let HIS = null;
function hisLoad() { if (HIS && !HIS.err) return; HIS = {load:1}; fetch('history.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { HIS = j; }).catch(() => { HIS = {err:1}; }).then(() => { if (TAB === 'dex') rerender(); else upRun(); }); }
const hisOf = (k, f) => HIS && HIS[f] && HIS[f].m[k] || null;
/* the last point and the one about a month before it */
const hisBack = f => { const P = HIS[f].p, n = P.length - 1, d = x => new Date(x[1]) - 0; let j = n - 1; while (j > 0 && d(P[n]) - d(P[j]) < 24 * 864e5) j--; return [j, n]; };
function rising() { /* [[k, now, before, clear]], biggest rise first; clear = more than the luck of who entered */
  if (!HIS || !HIS[FMT]) return []; const [j, n] = hisBack(FMT), P = HIS[FMT].p, N1 = Math.min(P[j][3], 3000), N2 = Math.min(P[n][3], 3000), S2 = FMT === 'd' ? 2 : 1;
  return Object.entries(HIS[FMT].m).filter(([k, v]) => BYK.has(k) && Math.max(v[j] || 0, v[n] || 0) >= 1).map(([k, v]) => { const a = v[n] || 0, b = v[j] || 0, p = (a + b) / 200, d = a - b; return [k, a, b, Math.abs(d) >= .5 && Math.abs(d) / 100 > 1.96 * Math.sqrt(S2 * p * (1 - p) * (1 / N1 + 1 / N2))]; }).sort((x, y) => (y[1] - y[2]) - (x[1] - x[2]));
}
/* the middle of a point's time; two sets of rules in one month stand next to each other */
const hMid = (P, i) => (new Date(P[i][0]) - 0 + (new Date(P[i][1]) - 0)) / 2 + (P[i + 1] && P[i + 1][0] === P[i][0] ? -7 : P[i - 1] && P[i - 1][0] === P[i][0] ? 7 : 0) * 864e5;
function hisGeo(k, f, W, H, L, T, B) { const P = HIS[f].p, v = hisOf(k, f), t0 = hMid(P, 0), t1 = hMid(P, P.length - 1), mx = Math.max(...v.map(x => x || 0)), top = [2, 5, 10, 20, 30, 40, 50, 60, 80, 100].find(x => x >= mx) || 100, X = P.map((x, i) => L + (hMid(P, i) - t0) / (t1 - t0) * (W - L - 8)), Y = v.map(x => H - B - (x || 0) / top * (H - B - T)); return {P, v, top, X, Y}; }
const hPath = (X, Y) => X.map((x, i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + Y[i].toFixed(1)).join('');
/* who beats the rising ones: played one-on-one beforehand (tools/champions/beat_rising.js), as long as it was made from the same usage points */
function riseB() {
  const c = HIS && HIS.cr && HIS.cr[FMT]; if (!c || !c.r.every(k => BYK.has(k))) return ''; const im = L => L.map(k => spr(k, 0, 'ps', LP(BYK.get(k).n))).join('');
  return `<details class="adv rbt"><summary><b>🛡️ ${E(tr('chRbT'))}</b></summary><p class="mu sm">${E(tr(FMT === 'd' ? 'chRbPD' : 'chRbP'))}</p>${c.L.filter(([k]) => BYK.has(k)).map(([k, v]) => { const W = c.r.filter((r, i) => v[i] !== null && v[i] >= 60), X = c.r.filter((r, i) => v[i] !== null && v[i] <= 40), n = v.filter(x => x !== null).length, has = TEAM.some(t => BYK.get(t.k).d === BYK.get(k).d);
    return `<div class="rbr">${spr(k, 0, 'ps', '')}<div><b>${E(LP(BYK.get(k).n))}</b> <small class="mu">${E(tr('chRbN', W.length, n))}</small><div class="rbi">✅ ${im(W)}</div>${X.length ? `<div class="rbi">⚠️ ${im(X)}</div>` : ''}${TEAM.length < 6 && !has ? `<button data-c="addset:${k}:${FMT}:0" class="sm">＋ ${E(tr('chRbAdd'))}</button>` : has ? `<small class="mu">✔️ ${E(tr('chRbHas'))}</small>` : ''}</div></div>`; }).join('')}</details>`;
}
const spark = (k, f) => { if (!hisOf(k, f)) return ''; const g = hisGeo(k, f, 64, 22, 3, 3, 3); return `<svg class="hsk" viewBox="0 0 64 22" width="64" height="22" aria-hidden="true"><path d="${hPath(g.X, g.Y)}"/><circle cx="${g.X[g.X.length - 1].toFixed(1)}" cy="${g.Y[g.Y.length - 1].toFixed(1)}" r="2.5"/></svg>`; };
function hisSvg(k, f) {
  if (!hisOf(k, f)) return ''; const W = 340, H = 128, L = 30, T = 18, B = 18, {P, v, top, X, Y} = hisGeo(k, f, W, H, L, T, B), n = P.length - 1, R = [];
  P.forEach((x, i) => { const r = R[R.length - 1]; if (r && r[0] === x[2]) r[2] = X[i]; else R.push([x[2], i ? (X[i] + X[i - 1]) / 2 : L, X[i]]); }); R.forEach((r, i) => { r[2] = R[i + 1] ? R[i + 1][1] : W - 2; });
  const yl = q => { const y = H - B - q * (H - B - T); return `<line class="hgr" x1="${L}" x2="${W - 2}" y1="${y}" y2="${y}"/><text x="${L - 4}" y="${y + 3.5}" text-anchor="end">${Math.round(top * q * 10) / 10}%</text>`; };
  const say = i => dayL(P[i][0]) + ' – ' + dayL(P[i][1]) + ' · ' + P[i][2] + ': ' + (v[i] || 0) + '%';
  return `<div class="hsb"><p class="sm"><b>${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</b> <span class="mu hsr" aria-live="polite">${E(say(n))}</span></p><svg class="hsg" data-hk="${k}" data-hf="${f}" tabindex="0" role="img" viewBox="0 0 ${W} ${H}" aria-label="${E(tr('chHsA', LP(BYK.get(k).n), v[0] || 0, v[n] || 0))}">${R.map((r, i) => `${i % 2 ? '' : `<rect class="hrg" x="${r[1]}" y="${T - 14}" width="${r[2] - r[1]}" height="${H - B - T + 14}"/>`}<text x="${(r[1] + r[2]) / 2}" y="${T - 4}" text-anchor="middle">${E(r[0].replace('Reg ', ''))}</text>`).join('')}${yl(0)}${yl(.5)}${yl(1)}<path d="${hPath(X, Y)}"/><line class="hcr" x1="0" x2="0" y1="${T}" y2="${H - B}" hidden/><circle class="hdt" cx="${X[n]}" cy="${Y[n]}" r="4"/><text x="${L}" y="${H - 4}">${E(dayL(P[0][0]))}</text><text x="${W - 2}" y="${H - 4}" text-anchor="end">${E(dayL(P[n][1]))}</text></svg></div>`;
}
function hisH(k) {
  if (!HIS) { setTimeout(hisLoad, 0); return ''; } const a = HIS.d && hisSvg(k, 'd'), b = HIS.s && hisSvg(k, 's'); if (!a && !b) return '';
  const tab = f => hisOf(k, f) ? `<table class="tbl sm"><tr><th>${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</th><th></th><th>%</th></tr>${HIS[f].p.map((x, i) => `<tr><td>${E(dayL(x[0]) + ' – ' + dayL(x[1]))}</td><td>${E(x[2])}</td><td>${hisOf(k, f)[i] || 0}</td></tr>`).reverse().join('')}</table>` : '';
  return `<h3>📈 ${E(tr('chHsT'))}</h3>${a || ''}${b || ''}<details class="hst"><summary class="sm">${E(tr('chHsN'))}</summary>${tab('d')}${tab('s')}</details>`;
}
/* touch or arrow keys on a chart: the values of that time */
function hisAt(g, i) { const k = g.dataset.hk, f = g.dataset.hf, q = hisGeo(k, f, 340, 128, 30, 18, 18); i = Math.max(0, Math.min(q.P.length - 1, i)); g.dataset.hi = i; const c = g.querySelector('.hdt'), l = g.querySelector('.hcr'); c.setAttribute('cx', q.X[i]); c.setAttribute('cy', q.Y[i]); l.removeAttribute('hidden'); l.setAttribute('x1', q.X[i]); l.setAttribute('x2', q.X[i]); const x = q.P[i], r = g.closest('.hsb').querySelector('.hsr'); r.textContent = dayL(x[0]) + ' – ' + dayL(x[1]) + ' · ' + x[2] + ': ' + (q.v[i] || 0) + '%'; }
for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, e => { const g = e.target.closest && e.target.closest('.hsg'); if (!g) return; const r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 340, q = hisGeo(g.dataset.hk, g.dataset.hf, 340, 128, 30, 18, 18); let b = 0; q.X.forEach((a, i) => { if (Math.abs(a - x) < Math.abs(q.X[b] - x)) b = i; }); hisAt(g, b); });
addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('.hsg'); if (!g || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); const n = HIS[g.dataset.hf].p.length - 1; hisAt(g, +(g.dataset.hi ?? n) + (e.key === 'ArrowLeft' ? -1 : 1)); });
function dexH() {
  const v = snorm(DQ), L = MONS.filter(m => (!v || norm(m.n).includes(v) || snorm(LP(m.n)).includes(v) || NAMES.hit(m.n, v)) && (DT < 0 || m.t.includes(DT)));
  if (DS === 'u') L.sort((a, b) => Math.min(useRank(a.k, 'd'), useRank(a.k, 's') + .5) - Math.min(useRank(b.k, 'd'), useRank(b.k, 's') + .5));
  if (DS === 'w') L.sort((a, b) => (wrOf(b.k, 'd') || [0])[0] - (wrOf(a.k, 'd') || [0])[0] || useRank(a.k, 'd') - useRank(b.k, 'd'));
  let RS = null, RP = ''; if (DS === 'r') { if (!HIS) setTimeout(hisLoad, 0); RS = new Map(); rising().forEach((x, i) => RS.set(x[0], [...x, i])); if (HIS && HIS[FMT]) { const [j, n] = hisBack(FMT), P = HIS[FMT].p; RP = tr('chRsP', dayL(P[n][0]) + ' – ' + dayL(P[n][1]), dayL(P[j][0]) + ' – ' + dayL(P[j][1])).replace('..', '.'); } for (let i = L.length; i--;) if (!RS.has(L[i].k)) L.splice(i, 1); L.sort((a, b) => RS.get(a.k)[4] - RS.get(b.k)[4]); }
  const rsS = k => { const [, a, b, c] = RS.get(k), d = a - b; return `<br><small class="mu">${b}% → ${a}%</small> <b class="sm ${c ? d > 0 ? 'cup' : 'cdn' : 'mu'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${Math.abs(d).toFixed(1)}</b>`; };
  const list = L.map(m => RS ? `<button data-c="dex:${m.k}" class="rr rsr${DEX === m.k ? ' on' : ''}">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}${rsS(m.k)}</span>${spark(m.k, FMT)}</button>${DEX === m.k ? dexCard(m) : ''}` : `<button data-c="dex:${m.k}" class="rr${DEX === m.k ? ' on' : ''}">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}${DS === 'w' && wrOf(m.k, 'd') ? `<br><small class="mu">📈 ${useOf(m.k, 'd') ? useOf(m.k, 'd')[1] + '%' : ''}</small>${wrS(m.k)}` : ''}</span> ${tb(m.t)}${DS === 'w' ? '' : ` <small class="mu">${m.bst}</small>`}</button>${DEX === m.k ? dexCard(m) : ''}`).join('');
  return `${chgH()}${pairH()}<section class="c"><h2>${E(tr('chDexT'))}</h2><p class="mu sm">${E(tr('chDexP', MONS.length, MONS.filter(m => m.tag).length))}</p>
<input id="cdq" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}" value="${E(DQ)}"><div class="tb">${['<button data-c="dt:-1" class="sm' + (DT < 0 ? ' on' : '') + '">' + E(tr('chAll')) + '</button>'].concat(TY.map((t, i) => `<button data-c="dt:${i}" class="sm${DT === i ? ' on' : ''}" style="border-color:${TC[i]}">${E(LT(i))}</button>`)).join('')}</div>
<div class="tb"><button data-c="dsort:u" class="sm${DS === 'u' ? ' on' : ''}">📈 ${E(tr('chSortU'))}</button><button data-c="dsort:r" class="sm${DS === 'r' ? ' on' : ''}">🚀 ${E(tr('chSortR'))}</button>${USE.d.wr ? `<button data-c="dsort:w" class="sm${DS === 'w' ? ' on' : ''}">🏅 ${E(tr('chSortW'))}</button>` : ''}<button data-c="dsort:n" class="sm${DS === 'n' ? ' on' : ''}">#️⃣ ${E(tr('chSortN'))}</button></div>${DS === 'r' ? `<div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="sm${FMT === f ? ' on' : ''}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div><p class="mu sm">${E(RP)}</p>${riseB()}` : ''}
<p class="mu sm">${E(tr('chCount', L.length))}</p>${DS === 'w' && USE.d.wr ? `<p class="mu sm">${E(tr('chSortWP') + ' ' + tr('chWrP', USE.d.wr.avg + '%'))}</p>` : ''}<div class="dexl">${list}</div></section>`;
}
/* rising and falling since the previous regulation: usage[f].ch = {reg, nw:[[k, now]], up/dn:[[k, now, before]]} (tools/champions/usage.js) */
let CHW = 0;
function chgH() {
  const old = $('.chg'), CHO = old && old.open; // stays open when the format is switched
  const wk = CHW && USE[FMT].wk, c = wk || USE[FMT].ch, row = ([k, a, b]) => BYK.has(k) ? `<button data-c="chg:${k}" class="rr chr">${spr(k, 0, 'ps', '')}<span>${E(LP(BYK.get(k).n))}<br><small class="mu">${b == null ? a + '%' : b + '% → ' + a + '%'}</small>${b == null ? '' : ` <b class="${a > b ? 'cup' : 'cdn'}">${a > b ? '▲' : '▼'} ${Math.abs(a - b).toFixed(1)}</b>`}${FMT === 'd' ? wrS(k) : ''}</span></button>` : '';
  const sec = (ic, t, L) => L.length ? `<h3>${ic} ${E(t)}</h3><div class="dexl">${L.map(row).join('')}</div>` : '';
  const from = (USE[FMT].ch || USE.d.ch || {}).reg; if (!from) return '';
  return `<details class="c chg"${CHO ? ' open' : ''}><summary><b>📊 ${E(tr('chChT2'))}</b></summary><div class="tb">${['d', 's'].map(f => `<button data-c="fmt:${f}" class="sm${FMT === f ? ' on' : ''}">${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</button>`).join('')}</div>
${USE[FMT].wk ? `<div class="tb"><button data-c="chw:0" class="sm${wk ? '' : ' on'}">${E(tr('chChS', from))}</button><button data-c="chw:1" class="sm${wk ? ' on' : ''}">${E(tr('chChW'))}</button></div>` : ''}${c ? `<p class="mu sm">${E(wk ? tr('chChWP', dayL(wk.from), dayL(wk.to)) : tr('chChP', c.reg, srcOf(FMT).reg))}${USE[FMT].wr ? ' ' + E(tr('chWrP', USE[FMT].wr.avg + '%')) : ''}</p>${wk && !wk.up.length && !wk.dn.length ? `<p class="sm">${E(tr('chChWN'))}</p>` : ''}${sec('🆕', tr('chChN', srcOf(FMT).reg), c.nw || [])}${sec('📈', tr('chChU'), c.up)}${sec('📉', tr('chChD'), c.dn)}` : oldReg(FMT)}</details>`;
}
/* win rate of the tournament teams with a Pokémon: usage[f].wr = {avg, m:{k:[%, 1/-1/0 = above/below the average beyond luck]}} */
const wrOf = (k, f) => { const w = USE[f || FMT].wr; return w && w.m[k] || null; };
const wrC = w => w[1] > 0 ? 'cup' : w[1] < 0 ? 'cdn' : 'mu', wrS = k => { const w = wrOf(k, 'd'); return w ? ` <small class="wrs ${wrC(w)}">🏅 ${w[0]}%</small>` : ''; };
/* what real players do with it */
const pplL = (k, f) => { const r = pplOf(k, f); return r ? `<p class="sm">👥 ${E(tr('chPp', r[0] + '%', r[1] + '%'))}${r[2] ? ' ' + E(tr('chPpW', r[2] + '%')) : ''}</p>` : ''; };
const wrL = (k, f) => { const w = wrOf(k, f); return w ? `<p class="sm">🏅 <span class="${wrC(w)}">${E(tr('chWr', w[0] + '%', USE[f].wr.avg + '%'))}</span></p>` : ''; };
/* what wins with a Pokémon: usage.d.wd[k] = {i, m, p:[[name or key, % of its teams, win rate, 1/-1/0 = clearly better/worse than its teams without it, teams]]} */
const wdRow = (nm, x) => `<li>${nm} <small class="mu">${x[1]}%</small> <small class="wrs ${wrC([0, x[3]])}">🏅 ${x[2]}%</small></li>`;
function wdH(k) {
  const w = (USE.d.wd || {})[k], o = wrOf(k, 'd'); if (!w || !o) return '';
  return `<details class="wd"><summary><b>🏅 ${E(tr('chWdT', LP(BYK.get(k).n)))}</b></summary><p class="mu sm">${E(tr('chWdP', o[0] + '%'))}</p>
${w.p.length ? `<h3>🤝 ${E(tr('chWdA'))}</h3><div class="dexl">${w.p.filter(x => BYK.has(x[0])).map(x => `<button data-c="wngo:${k}+${x[0]}" class="rr">${spr(x[0], 0, 'ps', '')}<span>${E(LP(BYK.get(x[0]).n))}<br><small class="mu">${E(tr('chWdN', nf(x[4])))}</small> <small class="wrs ${wrC([0, x[3]])}">🏅 ${x[2]}%</small></span></button>`).join('')}</div>` : ''}
${w.i.length ? `<h3>🎒 ${E(tr('chWdI'))}</h3><ul class="cl sm">${w.i.map(x => wdRow(E(LI(x[0])), x)).join('')}</ul>` : ''}${w.m.length ? `<h3>💥 ${E(tr('chMoves'))}</h3><ul class="cl sm">${w.m.map(x => wdRow(E(LM(x[0])), x)).join('')}</ul>` : ''}</details>`;
}
/* the pairs that win the most: usage.d.pr = [[k, k2, win rate, sign, teams]] */
function pairH() {
  const L = (USE.d.pr || []).filter(x => BYK.has(x[0]) && BYK.has(x[1])); if (!L.length || !USE.d.wr) return '';
  const old = $('.prs');
  return `<details class="c prs"${old && old.open ? ' open' : ''}><summary><b>🤝 ${E(tr('chPrT'))}</b></summary><p class="mu sm">${E(tr('chPrP', USE.d.wr.avg + '%'))}</p><div class="dexl">${L.map(([a, b, r, g, n]) => `<button data-c="wngo:${a}+${b}" class="rr">${spr(a, 0, 'ps', '')}${spr(b, 0, 'ps', '')}<span>${E(LP(BYK.get(a).n))} + ${E(LP(BYK.get(b).n))}<br><small class="mu">${E(tr('chWdN', nf(n)))}</small> <small class="wrs ${wrC([0, g])}">🏅 ${r}%</small></span></button>`).join('')}</div></details>`;
}
const chgL = (u, f) => { const c = USE[f].ch; if (!c || u[3] === undefined) return ''; const d = Math.round((u[1] - (u[3] || 0)) * 10) / 10; return u[3] === null ? ` · 🆕` : ` · ${c.reg}: ${u[3]}%${Math.abs(d) >= .1 ? ` <b class="${d > 0 ? 'cup' : 'cdn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}</b>` : ''}`; };
/* compare: two Pokémon side by side, one-on-one and against the most used ones. CC: the other one per card */
let CC = null, CCQ = '';
const ccSet = k => { const t = TEAM.find(x => x.k === k), s = t || (setOf(k, FMT) && fromSet(k, setOf(k, FMT))); return s ? simSet(s) : null; }, ccOk = k => !!BYK.get(k) && !!SETS[k];
const ccTop = () => [...BYK.keys()].filter(k => ccOk(k) && useOf(k, FMT)).sort((a, b) => useOf(b, FMT)[1] - useOf(a, FMT)[1]);
const ccSug = k0 => { const q = CCQ.trim().toLowerCase(), L = q ? [...BYK.values()].filter(m => ccOk(m.k) && (LP(m.n).toLowerCase().includes(q) || m.n.toLowerCase().includes(q) || NAMES.hit(m.n, q))).map(m => m.k) : [...TEAM.map(t => t.k), ...ccTop()]; return [...new Set(L)].filter(k => k !== k0).slice(0, 6).map(k => `<button data-c="ccp:${k}" class="sm">${spr(k, 0, 'ps', '')}${E(LP(BYK.get(k).n))}</button>`).join('') || `<span class="mu sm">${E(tr('noMatch'))}</span>`; };
function ccH(k0) {
  k0 = teamK(k0); if (!ccOk(k0) || !SIMX || !SIMX.duelVs) return '';
  if (!CC || CC.a !== k0) return `<h3>⚖️ ${E(tr('cmpH'))}</h3><input id="ccq" type="search" value="${E(CCQ)}" placeholder="${E(tr('cmpPh'))}" aria-label="${E(tr('cmpPh'))}" autocomplete="off"><div class="bar" id="ccl">${ccSug(k0)}</div>`;
  const A = BYK.get(k0), D = BYK.get(CC.b), cell = (v, o) => `<td class="${v > o ? 'cw' : v < o ? 'cl' : ''}">${v}</td>`, fast = A.s[5] === D.s[5] ? tr('cmpTie', A.s[5]) : tr('cmpFast', LP(A.s[5] > D.s[5] ? A.n : D.n), Math.max(A.s[5], D.s[5]), Math.min(A.s[5], D.s[5])), r = CC.r, w = r && (r.a > r.b ? A : r.b > r.a ? D : null), wn = r ? Math.max(r.a, r.b) : 0;
  return `<div class="cmp"><div class="cmph"><b>⚖️ ${E(tr('cmpH'))}</b><button data-c="ccx" aria-label="${E(tr('cmpClose'))}">✕</button></div><table class="cmpt"><thead><tr><th></th>${[A, D].map(m => `<th>${spr(m.k, 0, 'ps', '')}<div>${E(LP(m.n))}</div></th>`).join('')}</tr></thead><tbody>${A.s.map((v, i) => `<tr><th>${E(LS6(i))}</th>${cell(v, D.s[i])}${cell(D.s[i], v)}</tr>`).join('')}</tbody></table><p class="sm">⚡ ${E(fast)}</p>
${CC.R ? `<div class="cmpd">${SIMX.duelVsH(A, D, CC.R, tr('cvTop'), m => spr(m.k, 0, 'ps', ''))}</div>` : `<p class="mu sm" role="status">⏳ ${E(tr('cmpDuelRun'))}</p>`}${r ? `<div class="cmpd"><p class="sm"><b>⚔️ ${E(tr('cmpDuelH'))}</b><br>${w ? E(tr(wn >= r.n * .8 ? 'cmpDuelBig' : 'cmpDuelWin', LP(w.n), wn, r.n, Math.round((w === A ? r.hpA : r.hpB) / Math.max(1, wn) * 100))) : E(tr('cmpDuelEven'))}</p></div>` : ''}</div>`;
}
const ccDraw = () => { const e = document.getElementById('ccmp'); if (e && DEX) e.innerHTML = ccH(DEX); };
async function ccRun(b) {
  const a = teamK(DEX), me = CC = {a, b, r:null, R:null}, off = () => CC !== me; ccDraw(); const va = ccSet(a), vb = ccSet(b); if (!va || !vb) return;
  while (SIMX._test.B || SIMX.busy || JOB) { await sleep(60); if (off()) return; }
  const F = ccTop().filter(k => k !== a && k !== b).slice(0, 8).map(ccSet).filter(Boolean); me.r = await SIMX.duel(va, vb, G.level, 40); if (off()) return; const R = await SIMX.duelVs(va, vb, F, G.level, 0, off); if (off() || !R) return; me.R = R; ccDraw();
}
document.addEventListener('input', e => { if (e.target.id === 'ccq') { CCQ = e.target.value; const l = document.getElementById('ccl'); if (l) l.innerHTML = ccSug(teamK(DEX)); } });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-c^="ccp:"],[data-c="ccx"]'); if (!b) return; if (b.dataset.c === 'ccx') { CC = null; ccDraw(); } else { CCQ = ''; ccRun(b.dataset.c.slice(4)); } });
function dexCard(m) {
  const b = baseOf(m), bf = battleForm(m), S = SETS[teamK(m.k)] || {}, mx = 200;
  const bars = m.s.map((v, i) => `<div class="sb${LS6(4) === STN[4] ? '' : ' w'}"><span>${E(LS6(i))}</span><b>${v}</b><i style="width:${Math.min(100, v / mx * 100)}%"></i></div>`).join('');
  const abl = abOf(m.tag ? m : b).map(a => `<li><b>${E(LA(a.n))}</b> <span class="mu">${E(LAdd(a))}</span></li>`).join('');
  const setL = f => (S[f] || []).map((s, j) => `<div class="set"><p><b>${E(roleL(s.r))}${s.u ? ' · ' + s.u + '%' : ''}</b> <small class="mu">${E(LI(s.it))} · ${E(LA(s.ab))} · ${E(LN(s.nat))} · ${E(spLine(s.sp))}</small></p><p class="sm">${s.mv.map(n => E(LM(n))).join(' · ')}</p>${TEAM.length < 6 ? `<button data-c="addset:${m.k}:${f}:${j}" class="sm">➕ ${E(tr('chAddSet'))}</button>` : ''}</div>`).join('') || `<p class="mu sm">${E(tr('chNoSet'))}</p>`;
  return `<div class="c dexc">${bigH(m)}<div class="sbs">${bars}<p class="mu sm">${E(tr('chBst', m.bst))}${MS[m.k] ? ' · 🧬 ' + E(LI(MS[m.k])) : ''}</p></div>
${['d', 's'].map(f => { const u = useOf(m.k, f); return u ? `<p class="sm">📈 ${E(u[2] == null ? tr(f === 'd' ? 'chUseDn' : 'chUseSn', u[1] + '%', srcOf(f).reg) : tr(f === 'd' ? 'chUseD' : 'chUseS', u[1] + '%', u[2] + '%') + (srcOf(f).reg ? ' (' + srcOf(f).reg + ')' : ''))}${chgL(u, f)}</p>${wrL(m.k, f)}${pplL(m.k, f)}` : ''; }).join('')}${srcOf('d').src === 'lim' && useOf(m.k, 'd') ? `<div class="bar"><button data-c="wngo:${m.k}" class="sm">🏅 ${E(tr('chWnGo'))}</button></div>${wdH(m.k)}` : ''}${hisH(m.k)}
${bf ? `<p class="sm">ℹ️ ${E(tr('chBtlForm', LP(BYK.get(teamK(m.k)).n)))}</p>` : ''}${ctrLine(dexCtr(m.k))}<h3>${E(tr('chAbilities'))}</h3><ul class="abl">${abl}</ul>
<h3>${E(tr('chSetsD'))}</h3>${setL('d')}<h3>${E(tr('chSetsS'))}</h3>${setL('s')}
<div id="ccmp">${ccH(m.k)}</div><details><summary>${E(tr('chMovesL', learn(m).length))}</summary><p class="sm">${learn(m).map(x => `<span class="mvc"><span class="cdot" style="background:${TC[x.t]}"></span>${E(LM(x.n))}</span>`).join(' ')}</p></details></div>`;
}

/* ---------- damage calc tab ---------- */
function calcH() {
  if (!TEAM.length) return `<section class="c"><h2>${E(tr('chCalcT'))}</h2><p>${E(tr('chNoTeam'))}</p><div class="bar"><button class="on" data-c="go:team:my">${E(tr('chGoTeam'))}</button></div></section>`;
  const a = Math.min(CALC.a, TEAM.length - 1), d = CALC.d && BYK.get(CALC.d);
  let res = '';
  if (d && SIMX) {
    const SL = (SETS[d.k] || {})[FMT] || (SETS[d.k] || {})[FMT === 'd' ? 's' : 'd'] || [], j = Math.min(CALC.j || 0, Math.max(0, SL.length - 1)), st = SL[j] || null, t = st ? fromSet(d.k, st) : fromSet(d.k, null), r = SIMX.calcVs(simSet(TEAM[a]), foeOf(t), CO), pc = x => Math.round(x * 1000) / 10 + '%';
    const wi = wiTeam(a), r2 = wi ? SIMX.calcVs(simSet(wi), foeOf(t), CO) : null, alt = (L, x, i) => { const y = r2 && r2[L][i]; return y && !y.st && !x.st && (y.min !== x.min || y.max !== x.max) ? ` <span class="wi">→ ${pc(y.min)}–${pc(y.max)}${y.ko === 1 ? ' · ' + E(tr('chKO')) : ''}</span>` : ''; };
    const row = L => (x, i) => `<li>${x.t != null ? `<span class="cdot" style="background:${TC[x.t]}"></span>` : ''}<b>${E(LM(x.n))}</b> ${x.st ? `<span class="mu">${E(tr('sStatus'))}</span>` : `${pc(x.min)}–${pc(x.max)}${x.sp ? ' <small class="mu">(' + E(tr('chSpreadS')) + ')</small>' : ''}${x.ko === 1 ? ' · <b>' + E(tr('chKO')) + '</b>' : x.ko ? ' · ' + E(tr('chKOc')) : ''}`}${alt(L, x, i)}</li>`;
    res = `<p class="mu sm">${E(tr('chCalcSet', LP(d.n), st ? roleL(st.r) : '—', st ? LI(st.it) : '—'))}</p>${SL.length > 1 ? `<div class="tb">${SL.map((x, i) => `<button data-c="cj:${i}" class="sm${i === j ? ' on' : ''}">${E(roleL(x.r))}</button>`).join('')}</div>` : ''}
<h3>${E(tr('chCalcYou', LP(BYK.get(TEAM[a].k).n), LP(d.n)))}</h3><ul class="cl">${r.mine.map(row('mine')).join('')}</ul>
<h3>${E(tr('chCalcThem', LP(d.n), LP(BYK.get(TEAM[a].k).n)))}</h3><ul class="cl">${r.theirs.map(row('theirs')).join('')}</ul>
<p class="sm">${E(tr('chSpeed', LP(BYK.get(TEAM[a].k).n), r.sp[0], LP(d.n), r.sp[1]))}${r2 && r2.sp[0] !== r.sp[0] ? ` <span class="wi">→ ${r2.sp[0]}</span>` : ''}</p>${wiH(a)}`;
  }
  return `<section class="c"><h2>${E(tr('chCalcT'))}</h2><p class="mu sm">${E(tr('chCalcP'))}</p>
<div class="tb">${TEAM.map((t, i) => `<button data-c="ca:${i}" class="${i === a ? 'on' : ''}">${E(LP(BYK.get(t.k).n))}</button>`).join('')}</div>
<label for="cdd"><b>${E(tr('chCalcVs'))}</b></label><input id="cdd" type="search" autocomplete="off" placeholder="${E(tr('chSearch'))}" value="${d ? E(LP(d.n)) : ''}"><div id="cddr" class="res"></div>${d ? '' : `<div class="tb">${USE[FMT].top.slice(0, 12).map(x => `<button data-c="cd:${x[0]}" class="sm">${E(LP(BYK.get(x[0]).n))}</button>`).join('')}</div>`}${condH()}${res}</section>${speedH()}`;
}

/* what if: the calc with another item or nature on your Pokémon, shown next to the real numbers */
let WI = {a:-1, it:null, nat:null};
const wiTeam = a => WI.a === a && (WI.it != null || WI.nat) ? Object.assign(clone(TEAM[a]), WI.it != null ? {it:WI.it} : {}, WI.nat ? {nat:WI.nat} : {}) : null;
function wiH(a) {
  const t = TEAM[a], m = BYK.get(t.k), on = WI.a === a, cur = on && WI.it != null ? WI.it : t.it, curN = on && WI.nat ? WI.nat : t.nat;
  const items = Object.keys(ITEMS).filter(x => ITEMS[x][1] !== 1 || MS[t.k] === x).sort((p, q) => LI(p).localeCompare(LI(q), LOC()));
  const ch = wiTeam(a);
  return `<details class="wid"${ch ? ' open' : ''}><summary><b>🔁 ${E(tr('chWiT'))}</b></summary><p class="mu sm">${E(tr('chWiP'))}</p><div class="sg"><label>${E(tr('chItem'))}<select id="wit"><option value="">—</option>${items.map(x => `<option${x === cur ? ' selected' : ''} value="${E(x)}">${E(LI(x))}</option>`).join('')}</select></label><label>${E(tr('chNature'))}<select id="wnat">${Object.keys(NATS).map(n => `<option value="${n}"${n === curN ? ' selected' : ''}>${E(LN(n))}</option>`).join('')}</select></label></div>
${ch ? `<p class="sm">${E(tr('chWiNow', LP(m.n), [ch.it !== t.it ? LI(ch.it || '—') : '', ch.nat !== t.nat ? LN(ch.nat) : ''].filter(Boolean).join(', ') || '—'))}</p><div class="bar"><button data-c="wiok" class="sm on">✅ ${E(tr('chWiOk'))}</button><button data-c="wino" class="sm">↩ ${E(tr('chWiReset'))}</button></div>` : ''}</details>`;
}
/* battle conditions for the calc: weather, terrain, spread moves, Helping Hand, Intimidate */
function condH() {
  const ch = (k, v, l) => `<button data-c="co:${k}:${v}" class="sm${(k === 'hh' || k === 'int' ? CO[k] & v : CO[k] === v) ? ' on' : ''}">${l}</button>`;
  const wx = ['', 'sun', 'rain', 'sand', 'snow'], ter = ['', 'grassy', 'electric', 'psychic', 'misty'];
  const TN = {grassy:'Grassy Terrain', electric:'Electric Terrain', psychic:'Psychic Terrain', misty:'Misty Terrain'};
  return `<details class="cond"${CO.spread || CO.hh || CO.int || CO.wx || CO.ter ? ' open' : ''}><summary><b>⚙️ ${E(tr('chCondT'))}</b></summary>
<p class="mu sm">${E(tr('chWx'))}</p><div class="tb">${wx.map(w => ch('wx', w, E(w ? tr('w_' + w) : tr('chNo')))).join('')}</div>
<p class="mu sm">${E(tr('chTer'))}</p><div class="tb">${ter.map(w => ch('ter', w, E(w ? LM(TN[w]) : tr('chNo')))).join('')}</div>
<p class="mu sm">${E(tr('chDbl'))}</p><div class="tb">${ch('spread', 1, '↔️ ' + E(tr('chSpread')))}${ch('hh', 1, '🤝 ' + E(tr('chHHMe', LM('Helping Hand'))))}${ch('hh', 2, '🤝 ' + E(tr('chHHThem', LM('Helping Hand'))))}${ch('int', 1, '😠 ' + E(tr('chIntMe', LA('Intimidate'))))}${ch('int', 2, '😠 ' + E(tr('chIntThem', LA('Intimidate'))))}</div></details>`;
}
/* speed tiers: the most used Pokémon on their most common set, and your team */
function speedH() {
  if (!SIMX) return '';
  const rows = [], mine = new Set();
  const sp = (t, me) => { const m = BYK.get(t.k), st = stats(m, G.level, t.nat, t.sp); let v = st[5]; if (t.it === 'Choice Scarf') v = Math.floor(v * 1.5); if (me && SPT.b) v = Math.floor(v * 1.5); if (SPT.tw & (me ? 1 : 2)) v *= 2; return v; };
  TEAM.forEach((t, i) => { rows.push({k:t.k, v:sp(t, 1), me:1, sc:t.it === 'Choice Scarf'}); mine.add(t.k); });
  for (const [k] of USE[FMT].top.slice(0, 40)) { if (mine.has(k)) continue; const st = setOf(k, FMT); if (!st) continue; rows.push({k, v:sp(Object.assign({k}, st), 0), sc:st.it === 'Choice Scarf'}); }
  rows.sort((a, b) => SPT.tr ? a.v - b.v : b.v - a.v);
  const ch = (k, v, l) => `<button data-c="spt:${k}:${v}" class="sm${(k === 'tw' ? SPT.tw & v : SPT[k]) ? ' on' : ''}">${l}</button>`;
  return `<section class="c"><h2>⚡ ${E(tr('chSpdT'))}</h2><p class="mu sm">${E(tr('chSpdP'))}</p>
<div class="tb">${ch('tw', 1, '🌪️ ' + E(tr('chTwMe', LM('Tailwind'))))}${ch('tw', 2, '🌪️ ' + E(tr('chTwThem', LM('Tailwind'))))}${ch('tr', 1, '🔀 ' + E(LM('Trick Room')))}${ch('b', 1, '⬆️ ' + E(tr('chBoostMe')))}</div>
<ol class="spl">${rows.map(r => `<li class="${r.me ? 'me' : ''}"><b>${r.v}</b> ${spr(r.k, 0, 'ps', '')}<span>${r.me ? '⭐ ' : ''}${E(LP(BYK.get(r.k).n))}${r.sc ? ` <small class="mu">${E(LI('Choice Scarf'))}</small>` : ''}</span></li>`).join('')}</ol></section>`;
}
function calcResults(q) {
  const v = snorm(q), el = $('#cddr'); if (!el) return;
  if (!v) { el.innerHTML = ''; return; }
  el.innerHTML = MONS.filter(m => norm(m.n).includes(v) || snorm(LP(m.n)).includes(v) || NAMES.hit(m.n, v)).slice(0, 8).map(m => `<button data-c="cd:${m.k}" class="rr">${spr(m.k, 0, 'ps', '')}<span>${E(LP(m.n))}</span> ${tb(m.t)}</button>`).join('');
}

/* ---------- news ---------- */
/* the weekly data refresh writes no news text: when the data is newer than the newest entry, one entry is made from the data itself */
const newsI = (d, ic, t, p) => `<div class="nw"><p class="mu sm">${E(new Date(d).toLocaleDateString(LOC(), {day:'numeric', month:'long', year:'numeric'}))}</p><p><b>${ic} ${E(t)}</b></p><p>${E(p)}</p></div>`;
const wkNews = () => { const x = srcOf('d'), c = USE.d.ch, s = srcOf('s'), nm = L => L.slice(0, 3).filter(r => BYK.has(r[0])).map(r => LP(BYK.get(r[0]).n)).join(', '); return x.src === 'lim' && USRC.date > G.news[0][0] ? newsI(USRC.date, '🔄', tr('chNwWT'), tr('chNwWP', nf(x.teams), x.reg, dayL(x.from), dayL(x.to)).replace(/\.\.$/, '.') + (c && c.up.length ? ' ' + tr('chNwWU', c.reg, nm(c.up), nm(c.dn)) : '') + (USE.s.ch ? ' ' + tr('chNwWS', s.reg) : '')) : ''; };
const newsH = () => `<section class="c"><div class="bar"><button data-c="tour" class="sm">🧭 ${E(tr('chTourGo'))}</button></div><h2>${E(tr('chNewsT'))}</h2>${wkNews()}${G.news.map(([d, L]) => L.filter(x => LX.has(LANG, x[1] + 'T')).map(([ic, k]) => `<div class="nw"><p class="mu sm">${E(new Date(d).toLocaleDateString(LOC(), {day:'numeric', month:'long', year:'numeric'}))}</p><p><b>${ic} ${E(tr(k + 'T'))}</b></p><p>${E(tr(k + 'P'))}</p></div>`).join('')).join('')}
<p class="mu sm">${E(tr('chSrc', G.version))}</p>${USE.d.n ? `<p class="mu sm">${E(tr('chUseSrc2', nf(srcOf('d').teams || 0), srcOf('d').tours || 0, srcOf('d').reg || '', nf(USE.s.n), srcOf('s').reg || '', USRC.date || ''))}</p>` : ''}</section>`;

/* ---------- page ---------- */
const TABS = [['start', '⭐', 'lkTab'], ['battle', '⚔️', 'chTabBattle'], ['team', '🧩', 'lkTeams'], ['dex', '📖', 'chTabDex']], INTAB = {calc:'dex', news:'start', mono:'team'};
/* the pages inside a tab: [tab, part of the team page, icon, text] */
const SUBS = {team:[['team', 'my', '🧩', 'lkMy'], ['team', 'best', '🏆', 'lkBest'], ['team', 'chk', '🎯', 'lkChk'], ['mono', '', '🎨', 'mnTab']], dex:[['dex', '', '📖', 'chDexT'], ['calc', '', '🧮', 'chCalcT']]};
const subH = () => { const L = SUBS[INTAB[TAB] || TAB]; return L ? L.map(([k, z, ic, l]) => { const on = k === TAB && (!z || z === TSUB); return `<button data-c="go:${k}:${z}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}>${ic} ${E(tr(l))}</button>`; }).join('') : ''; };
/* ---------- start page: what do you want to do? ---------- */
function startH() {
  const T1 = TOTM && TOTM[FMT] && (TOTM[FMT].top3 || [TOTM[FMT].top])[0], o1 = T1 && (oppList().find(o => o.id === T1.id) || T1), up = risers().filter(k => BYK.has(k))[0], di = TEAM.length ? dailyOpp() : -1, d = DLY[dKey()], live = SIMX && SIMX.live, uw = upNow();
  const big = (g, e, a, b, c = '') => `<button class="lkb ${c}" data-c="go:${g}"><em aria-hidden="true">${e}</em><span><b>${E(tr(a))}</b><small>${E(b)}</small></span></button>`, sm = (g, e, a, b) => `<button class="lks" data-c="go:${g}"><em aria-hidden="true">${e}</em><span>${E(tr(a))}${b ? `<small>${E(b)}</small>` : ''}</span></button>`, row = (g, e, a, b) => `<button class="lkr" data-c="go:${g}"><em aria-hidden="true">${e}</em><span>${E(a)}<small>${E(b)}</small></span></button>`;
  return `<h1 class="lkh">${E(tr('lkQ'))}</h1>${window.ASK ? ASK.bar() : ''}${live ? `<button class="lkc" data-c="go:battle:"><span><b>⚔️ ${E(tr('lkCont'))}</b></span><i aria-hidden="true">▶</i></button>` : ''}<div class="lkg">${big('battle:', '⚔️', 'lkBat', tr('lkBatP'))}${big('team:best', '🏆', 'lkTeam', o1 && o1.n ? tr('lkTeamP', o1.n) : tr('lkTeamP2'), 'two')}</div>
${teamRow(teamT(), tr('lkMy'), tr('lkMyN', TEAM.length), 'data-c="go:team:my"')}
<div class="lkg">${TEAM.length ? '' : sm('team:my', '🧩', 'lkMy', '')}${sm('team:chk', '🎯', 'lkChk')}${sm('dex:', '📖', 'chDexT')}${sm('calc:', '🧮', 'chCalcT')}${TEAM.length ? sm('news:', '📰', 'lkNews', dayL(G.news[0][0])) : ''}${big('mono:', '🎨', 'mnTab', MNX && MNX.cupTx() || tr('mnTile'), 'two mnt')}</div>
<div class="lkt"><h2>${E(tr('lkToday'))}</h2>${uw ? row('team:my', '⚠️', tr('chUpT', LP(BYK.get(uw.k).n)), upTx(uw)) : ''}${TEAM.length ? '' : row('team:my', '🌱', tr('lkTry'), tr('lkTryP'))}${di >= 0 ? row('battle:', d && d.w ? '✅' : '📅', tr('chDayT'), d && d.w ? tr('lkDone') : tr('lkOpp', oppList()[di].n)) : ''}${up && !uw ? row('dex:' + up, '📈', tr('lkUp', LP(BYK.get(up).n)), tr('lkUpP')) : ''}${TEAM.length ? '' : row('news:', '📰', tr('lkNews'), dayL(G.news[0][0]))}</div>${picBtn() ? `<div class="lkpic"><span>🖼️ ${E(tr('picL'))}</span>${picBtn()}</div>` : ''}${offBox()}`;
}
/* ---------- meta threats: the 40 most used Pokémon on their most used set, 1-on-1 against yours (+ = good for you) ---------- */
const metaFoes = (f, n) => USE[f].top.slice(0, n || 40).map(x => { const st = setOf(x[0], f); return st && BYK.has(x[0]) ? fromSet(x[0], st) : null; }).filter(Boolean);
const MUC = new Map(), muK = t => t.k + '|' + t.it + '|' + t.ab + '|' + t.nat + '|' + t.mv + '|' + t.sp;  // matchups already worked out
const mu1 = (t, f) => { const k = muK(t) + '>' + muK(f); let v = MUC.get(k); if (v === undefined) { try { v = SIMX.matchup(simSet(t), foeOf(f)); } catch (e) { return 0; } if (MUC.size > 30000) MUC.clear(); MUC.set(k, v); } return v; };
let THR = {key:''}, DXC = {};
function threats() {
  if (!SIMX || !TEAM.length || !USE[FMT].top.length) return null;
  const key = FMT + JSON.stringify(TEAM); if (THR.key === key) return THR;
  const F = metaFoes(FMT), M = TEAM.map(t => F.map(f => mu1(t, f)));
  const foes = F.map((f, j) => { let bi = 0; M.forEach((r, i) => { if (r[j] > M[bi][j]) bi = i; }); return {k:f.k, best:bi, v:M[bi][j], lose:M.filter(r => r[j] < 0).length}; });
  const top = foes.slice().sort((a, b) => a.v - b.v || b.lose - a.lose).slice(0, 6);
  const per = M.map(r => r.map((v, j) => [F[j].k, v]).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]));
  return (THR = {key, top, per, M, F});
}
/* a Pokédex entry's counters: the popular Pokémon its first set loses to 1-on-1 */
function dexCtr(k) {
  if (!SIMX || !USE[FMT].top.length) return [];
  const id = FMT + k; if (DXC[id]) return DXC[id];
  const st = setOf(k, FMT); if (!st) return (DXC[id] = []);
  const t = fromSet(k, st), d = BYK.get(k).d;
  return (DXC[id] = metaFoes(FMT).filter(f => BYK.get(f.k).d !== d).map(f => [f.k, mu1(t, f)]).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 5).map(x => x[0]));
}
const ctrLine = L => L.length ? `<p class="sm">⚠ ${E(tr('chCtr', L.map(k => LP(BYK.get(k).n)).join(', ')))}</p>` : '';

/* ---------- team report: shared weaknesses, the tools the team has, its biggest threats ---------- */
const abNow = t => { const m = BYK.get(t.k); return m.tag ? (abOf(m)[0] || {n:t.ab}).n : t.ab; };
const TOOLS = {
  spd:{m:['tailwind', 'trickroom', 'icywind', 'electroweb', 'thunderwave', 'nuzzle', 'glare', 'scaryface', 'rocktomb', 'bulldoze', 'lowsweep', 'stickyweb']},
  fake:{m:['fakeout'], d:1}, intim:{a:['intimidate']},
  prot:{m:['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark', 'obstruct'], d:1},
  redir:{m:['followme', 'ragepowder'], a:['lightningrod', 'stormdrain'], d:1},
  wx:{m:['sunnyday', 'raindance', 'sandstorm', 'snowscape', 'chillyreception'], a:['drought', 'drizzle', 'sandstream', 'snowwarning', 'orichalcumpulse']},
  ter:{m:['electricterrain', 'psychicterrain', 'grassyterrain', 'mistyterrain'], a:['electricsurge', 'psychicsurge', 'grassysurge', 'mistysurge', 'hadronengine']},
  spread:{sp:1, d:1}, haz:{m:['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'], s:1}, rem:{m:['rapidspin', 'defog', 'mortalspin', 'tidyup', 'courtchange'], s:1}
};
const TOOLN = {spd:() => tr('chSpdC'), fake:() => LM('Fake Out'), intim:() => LA('Intimidate'), prot:() => LM('Protect'), redir:() => tr('chRedir'), wx:() => tr('chWxL'), ter:() => tr('chTerL'), spread:() => tr('chSpreadL'), haz:() => tr('chHaz'), rem:() => tr('chHazRem')};
const SPREAD = new Set(['allAdjacentFoes', 'allAdjacent']);

/* fix my team: the one swap (a popular Pokémon on its most used set for one of yours) that best covers the meta, weighted by usage */
let FIX = null;
function fixTeam(slot, keys) {
  const T = threats(); if (!T) return null;
  const {M, F} = T, W = F.map(f => (useOf(f.k, FMT) || [0, 1])[1]);
  const best = rows => F.map((f, j) => Math.max(...rows.map(r => r[j])));
  const score = rows => best(rows).reduce((s, v, j) => s + W[j] * Math.max(-60, Math.min(80, v)), 0);
  const base = score(M), cache = {};
  let top = null;
  for (const [k] of keys ? keys.map(k => [k]) : USE[FMT].top.slice(0, 60)) {
    const m = BYK.get(k), S = (SETS[k] || {})[FMT] || []; if (!m || !mnF(m) || !S.length || TEAM.some(t => BYK.get(t.k).d === m.d && t.k === k)) continue;
    for (let i = 0; i < TEAM.length; i++) {
      if (slot != null && i !== slot) continue;
      const rest = TEAM.filter((t, x) => x !== i);
      if (rest.some(t => BYK.get(t.k).d === m.d) || (m.tag && rest.some(t => BYK.get(t.k).tag))) continue;
      const items = new Set(rest.map(t => t.it).filter(Boolean)), wx = new Set(rest.map(t => WXA[norm(t.ab)]).filter(Boolean));
      const st = S.find(z => !(z.it && items.has(z.it)) && !(WXA[norm(z.ab)] && wx.size && !wx.has(WXA[norm(z.ab)]))); if (!st) continue;
      const id = k + '|' + st.it, t = fromSet(k, st), row = cache[id] || (cache[id] = F.map(f => BYK.get(f.k).d === m.d ? 0 : mu1(t, f)));
      const sc = score(M.filter((r, x) => x !== i).concat([row]));
      if (!top || sc > top.sc) top = {sc, i, t, row};
    }
  }
  if (!top || (slot != null ? top.sc <= base : top.sc <= base * 1.02 + 5)) return {none:1, key:T.key, i:slot};
  const b0 = best(M), b1 = best(M.filter((r, x) => x !== top.i).concat([top.row]));
  const gain = F.map((f, j) => [f.k, b1[j] - b0[j], b0[j], b1[j]]).filter(x => x[1] > 5 && x[2] < 20).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  return {key:T.key, i:top.i, t:top.t, gain};
}
function fixH() {
  const f = FIX && THR.key === FIX.key ? FIX : null;
  if (!f) return `<div class="bar"><button data-c="fix" class="sm">🔧 ${E(tr('chFixGo'))}</button></div>`;
  if (f.none) return `<p class="mu sm">${E(tr('chFixNone'))}</p>`;
  const out = LP(BYK.get(TEAM[f.i].k).n), inn = LP(BYK.get(f.t.k).n);
  return `<div class="adv"><p class="sm"><b>🔧 ${E(tr('chFixSwap', out, inn))}</b></p><p class="sm mu">${E(LI(f.t.it))} · ${E(LA(f.t.ab))} · ${E(LN(f.t.nat))} · ${f.t.mv.map(n => E(LM(n))).join(' · ')}</p>${f.gain.length ? `<p class="sm">${E(tr('chFixGain', f.gain.map(k => LP(BYK.get(k).n)).join(', ')))}</p>` : ''}<div class="bar"><button data-c="fixok" class="sm on">✅ ${E(tr('chFixOk'))}</button></div></div>`;
}
/* a Pokémon of yours that is falling: this week's change counts first (someone who lost a lot since the last regulation but climbs again isn't falling),
   and one that wins more than average (beyond luck) is no reason to swap. The replacement comes from the rising and new ones, tested against the meta like "fix my team" */
let RISE = null;
function fallOf(k) {
  const u = USE[FMT], inL = (L, k) => (L || []).find(r => r[0] === k), w = u.wk || {}, c = u.ch;
  const d = inL(w.dn, k); if (d) return {a:d[1], b:d[2], wk:1};
  const x = useOf(k, FMT); if (!c || inL(w.up, k) || !x || !x[3]) return null;
  return x[3] - x[1] >= 3 && x[1] <= x[3] * .75 ? {a:x[1], b:x[3], reg:c.reg} : null;
}
const risers = () => { const u = USE[FMT], w = u.wk || {}, c = u.ch || {}, dn = new Set((w.dn || []).map(r => r[0])); return [...new Set([...(w.up || []), ...(c.up || []), ...(c.nw || [])].map(r => r[0]))].filter(k => !dn.has(k) && !((wrOf(k) || [])[1] < 0)); };
function fallH(t, i) {
  const f = fallOf(t.k); if (!f) return '';
  const w = wrOf(t.k), av = (USE[FMT].wr || {}).avg, good = w && w[1] > 0, R = RISE && RISE.key === THR.key && RISE.i === i ? RISE : null, nm = LP(BYK.get(t.k).n);
  const head = `<p class="sm">📉 ${E(f.wk ? tr('chFaW', f.b + '%', f.a + '%') : tr('chFaL', f.b + '%', f.a + '%', f.reg))} ${good ? `<span class="cup">${E(tr('chFaOk', w[0] + '%'))}</span>` : w ? E(tr('chWr', w[0] + '%', av + '%')) + '.' : ''}</p>`;
  if (good) return head;
  if (!R) return head + `<div class="bar"><button data-c="rise:${i}" class="sm">📈 ${E(tr('chFaGo'))}</button></div>`;
  if (R.none) return head + `<p class="mu sm" role="status">${E(tr('chFaNo', nm))}</p>`;
  return head + `<div class="adv"><p class="sm"><b>📈 ${E(tr('chFixSwap', nm, LP(BYK.get(R.t.k).n)))}</b>${wrS(R.t.k)}</p><p class="sm mu">${E(LI(R.t.it))} · ${E(LA(R.t.ab))} · ${E(LN(R.t.nat))} · ${R.t.mv.map(n => E(LM(n))).join(' · ')}</p>${R.gain.length ? `<p class="sm">${E(tr('chFixGain', R.gain.map(k => LP(BYK.get(k).n)).join(', ')))}</p>` : ''}<div class="bar"><button data-c="riseok" class="sm on">✅ ${E(tr('chFixOk'))}</button></div></div>`;
}
function repH() {
  if (!TEAM.length) return '';
  const wk = TY.map((x, a) => { const c = [0, 0, 0]; TEAM.forEach(t => { const v = dm(a, BYK.get(t.k).t, abNow(t)); if (v > 1) c[0]++; else if (v === 0) c[2]++; else if (v < 1) c[1]++; }); return [a, c]; });
  const bad = wk.filter(([a, c]) => c[0] >= 3 || (c[0] >= 2 && c[0] > c[1] + c[2]));
  const rows = wk.map(([a, c]) => `<tr${bad.some(b => b[0] === a) ? ' class="bad"' : ''}><th>${tb([a])}</th><td>${c[0] || '·'}</td><td>${c[1] || '·'}</td><td>${c[2] || '·'}</td></tr>`).join('');
  const has = (t, o) => { const mv = t.mv.map(norm); if (o.sp) return t.mv.some(n => { const v = MV[MVN[norm(n)]]; return v && v.p > 0 && SPREAD.has(v.tg); }); return (o.m || []).some(k => mv.includes(k)) || (o.a || []).some(k => norm(abNow(t)) === k || norm(t.ab) === k); };
  const tools = Object.entries(TOOLS).filter(([k, o]) => FMT === 'd' ? !o.s : !o.d).map(([k, o]) => { const W = TEAM.filter(t => has(t, o)); return `<li><b>${E(TOOLN[k]())}</b>: ${W.length ? E(W.map(t => LP(BYK.get(t.k).n)).join(', ')) : `<span class="mu">${E(tr('chNoOne'))}</span>`}</li>`; }).join('');
  const T = threats();
  const thr = T ? `<h3>${E(tr('chThrT'))}</h3><p class="mu sm">${E(tr('chThrP'))}</p><ul class="cl thr">${T.top.map(x => `<li>${spr(x.k, 0, 'ps', '')}<b>${E(LP(BYK.get(x.k).n))}</b> <small class="mu">${E(x.v < 0 ? tr('chThrNo') : tr('chThrA', LP(BYK.get(TEAM[x.best].k).n)))}</small></li>`).join('')}</ul>${fixH()}` : '';
  return `<details class="c rep"${FIX && THR.key === FIX.key ? ' open' : ''}><summary><b>📊 ${E(tr('chRepT'))}</b></summary>
<h3>${E(tr('chRwT'))}</h3>${bad.length ? `<p class="sm">⚠ ${E(tr('chRwBad'))} ${tb(bad.map(b => b[0]))}</p>` : `<p class="mu sm">${E(tr('chWkOk'))}</p>`}
<details><summary class="sm">${E(tr('chWkAll'))}</summary><table class="mstt wkt"><thead><tr><th></th><th>${E(tr('chWk'))}</th><th>${E(tr('chRs'))}</th><th>${E(tr('chIm'))}</th></tr></thead><tbody>${rows}</tbody></table></details>
<h3>${E(tr('chToolsT'))}</h3><ul class="cl">${tools}</ul>${thr}</details>`;
}

/* ---------- build around a Pokémon: add whoever people pair it with most (usage teammates), one Mega, item clause, one weather ---------- */
const WXA = {drought:'s', drizzle:'r', sandstream:'a', snowwarning:'h', orichalcumpulse:'s'};
/* seed = Pokémon that are already on the team: they stay as they are */
function buildAround(k0, seed) {
  const f = FMT, TM = USE[f].tm || {}, team = seed ? clone(seed) : [], items = new Set(team.map(t => t.it).filter(Boolean));
  const tryAdd = k => {
    const m = BYK.get(k); if (!m || (seed && !mnF(m)) || team.some(t => BYK.get(t.k).d === m.d) || (m.tag && team.some(t => BYK.get(t.k).tag))) return false;
    const S = SETS[k] || {}, L = (S[f] || []).concat(S[f === 'd' ? 's' : 'd'] || [], seed && MNY >= 0 && MNX ? MNX.setsOf(k) : []); if (!L.length) return false;
    const wx = new Set(team.map(t => WXA[norm(t.ab)]).filter(Boolean));
    const st = L.find(s => !(s.it && items.has(s.it)) && !(WXA[norm(s.ab)] && wx.size && !wx.has(WXA[norm(s.ab)]))); if (!st) return false;
    team.push(fromSet(k, st)); if (st.it) items.add(st.it); return true;
  };
  if (!seed && !tryAdd(k0)) team.push(fromSet(k0, null));
  while (team.length < 6) {
    const sc = {}; team.forEach(t => (TM[t.k] || []).forEach(([c, v]) => { sc[c] = (sc[c] || 0) + v; }));
    const C = Object.entries(sc).sort((a, b) => b[1] - a[1]).map(x => x[0]).concat(seed && MNY >= 0 && MNX ? MNX.order() : [], USE[f].top.map(x => x[0]));
    if (!C.some(tryAdd)) break;
  }
  return team;
}
/* ---------- test against the whole meta: quick battles against every usage and shared team of this format ---------- */
const MTN = 50, MTL = 20;
let MTLD = LS.g('mtl', 0);
const pairs = n => { const o = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) o.push([a, b]); return o; };
let MT = null;
/* the lead for a quick test: the two (singles: one) of your picks with the best 1-on-1 matchups against the Pokémon the opponent brings */
function quickLead() {
  const o = oppAt(OPP), p = preview(), ix = bringIx(); if (!o || !p.foe.length) return undefined;
  if (FMT === 'd' && ix.length > 2) { const T = ix.map(i => TEAM[i]); return pkLead(T.map(pkInfo), pkMx(T, o.mons), T.map((x, i) => i)).L; }
  const v = ix.map(i => p.foe.reduce((s, j) => s + mu1(TEAM[i], o.mons[j]), 0));
  if (FMT !== 'd') return v.indexOf(Math.max(...v));
  let best = [0, 1], bv = -1e9; for (const [a, b] of pairs(ix.length)) if (v[a] + v[b] > bv) { bv = v[a] + v[b]; best = [a, b]; }
  return best;
}
async function metaTest() {
  const L = oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x'), keep = OPP;
  if (JOB) return; JOB = 1;
  MT = {run:1, i:0, n:L.length, res:[], f:FMT, cur:'', ld:MTLD, agg:{}};
  try {
    for (const [o, i] of L) {
      if (MT.stop) break;
      MT.cur = o.n; SIMX.render();
      const r = await playT({opp:i}, MTN), row = {i, n:o.n, w:Math.round(r.w / r.n * 100)};
      if (MT.ld) {
        const ix = bringIx(), P = FMT === 'd' ? pairs(ix.length) : ix.map((x, a) => [a]);
        await each(P, async L2 => {
          const q = await playT({opp:i}, MTL, FMT === 'd' ? L2 : L2[0]), w = Math.round(q.w / q.n * 100), ks = L2.map(a => TEAM[ix[a]].k), id = ks.slice().sort().join('+');
          const sc = ldSc(q); if (!row.lead || sc > row.lead.sc) row.lead = {w, ks, sc};
          const A = MT.agg[id] || (MT.agg[id] = {ks, w:0, n:0}); A.w += w; A.s = (A.s || 0) + sc; A.n++;
        }, () => MT.stop);
      }
      MT.res.push(row); MT.i++; { const k = teamKey(); if (RATE.key !== k) RATE = {key:k, r:{}}; RATE.r[i] = {w:Math.round(row.w * MTN / 100), n:MTN}; LS.s('rate', RATE); }
    }
  } finally { JOB = 0; OPP = keep; MT.run = 0; MT.res.sort((a, b) => a.w - b.w); pushTeam(); SIMX.render(); }
}
function mtH() {
  if (!TEAM.length) return '';
  const R = MT && MT.f === FMT ? MT : null;
  const avg = R && R.res.length ? Math.round(R.res.reduce((a, b) => a + b.w, 0) / R.res.length) : 0;
  return `<details class="c mtst"${R ? ' open' : ''}><summary><b>🧪 ${E(tr('chMtT'))}</b></summary><p class="mu sm">${E(tr('chMtP', MTN))}</p>
${R && R.run ? `<p class="sm" role="status">${E(tr('chMtProg', R.i + 1, R.n, R.cur))}</p><span class="pbar"><i style="width:${Math.round(R.i / R.n * 100)}%"></i></span><div class="bar"><button data-c="mstop" class="sm">⏹ ${E(tr('chMtStop'))}</button></div>`
  : `<label class="chk"><input type="checkbox" id="mtl"${MTLD ? ' checked' : ''}> ${E(tr('chMtLd'))}</label><div class="bar"><button data-c="mtest" class="on">▶ ${E(tr('chMtGo'))}</button></div>${R && R.res.length ? `${ldBest(R)}<p class="sm"><b>${E(tr('chMtRes', avg + '%'))}</b></p><ul class="cl">${R.res.map(x => `<li><b>${x.w}%</b> ${E(x.n)}${x.lead ? ` <small class="mu">${E(tr('chMtLead', ldN(x.lead.ks), x.lead.w + '%'))}</small>` : ''} <button data-c="mopp:${x.i}" class="sm">⚔️ ${E(tr('chFight'))}</button></li>`).join('')}</ul>` : ''}`}</details>`;
}
const ldN = ks => ks.map(k => LP(BYK.get(k).n)).join(' + ');
function ldBest(R) {
  const A = Object.values(R.agg || {}).filter(a => a.n >= Math.max(2, R.res.length / 3)).map(a => Object.assign({avg:Math.round(a.w / a.n)}, a)).sort((a, b) => b.s / b.n - a.s / a.n).slice(0, 3);
  return A.length ? `<p class="sm"><b>${E(tr('chMtBestL'))}</b></p><ul class="cl">${A.map(a => `<li>${E(ldN(a.ks))}: <b>${a.avg}%</b> <small class="mu">(${E(tr('chMtLdN', a.n))})</small></li>`).join('')}</ul>` : '';
}
/* ---------- matchup ratings: quick battles (in small steps, in the background) of your team against every opponent of this format ---------- */
const RTN = 16, RTC = 4, sleep = ms => new Promise(r => setTimeout(r, ms));
let RATE = LS.g('rate', {key:'', r:{}}), RATING = 0, JOB = 0;
const teamKey = () => '2' + FMT + '|' + JSON.stringify(TEAM.map(t => [t.k, t.mv, t.it, t.ab, t.nat, t.sp])) + '|' + JSON.stringify(BRING[FMT] || []) + '|' + (USRC.date || '');
const simFree = () => SIMX && !JOB && !RPL && !SIMX._test.B && !SIMX.busy;
/* one step: a few battles against opponent i, then the battle setup is put back exactly as it was */
const battlesVs = (i, n, lead) => playT({opp:i}, n, lead);
/* n test battles with this setup (o.mons = another team than yours, o.bring = who comes, o.opp / o.foe = the opponent). With several cores all battles are
   set up at once and your own setup is back before the first result is in, so nothing you tap meanwhile can get mixed up with a test */
async function playT(o, n, lead) {
  while (SIMX.bg || SIMX.live || SIMX._test.B) await sleep(30);
  const k = [TEAM, BRING, OPP, XO, PREV], par = SIMX.par(), none = {key:'', foe:[], best:[]};
  const back = () => { [TEAM, BRING, OPP, XO, PREV] = k; pushTeam(); };
  if (o.mons) { TEAM = o.mons; BRING = {s:[], d:[]}; PREV = none; } if (o.bring) BRING = {s:[], d:[], [FMT]:o.bring.slice()};
  if (o.foe) { XO = {id:'tt', g:'tt', n:o.foe.by || '', mons:o.foe.mons}; OPP = XI; } else OPP = o.opp;
  let p; try { pushTeam(); p = SIMX._test.autoRun(n, lead === undefined ? quickLead() : lead); } catch (e) { back(); throw e; }
  if (par) { back(); return p; }
  try { return await p; } finally { back(); }
}
/* fn for every item: several at a time with several cores, else one after another; stops early when off() says so */
async function each(L, fn, off) {
  const w = SIMX.par() ? 24 : 1; let i = 0;
  const go = async () => { while (i < L.length) { if (off && off()) return; const j = i++; await fn(L[j], j); if (w === 1 && j % 10 === 9) await sleep(0); } };
  await Promise.all(Array.from({length:Math.min(w, L.length)}, go));
}
/* many battles against one and the same team: it must not always bring the same four, or a team that only beats that one choice looks unbeatable.
   So it brings what real players would, or one of its best six choices against you; your own picks and lead only know its six, as in a real battle */
const FVC = new WeakMap();
function foeVars(o, mons) {
  let m = FVC.get(o.mons); if (!m) FVC.set(o.mons, m = new Map()); const id = FMT + JSON.stringify(mons.map(t => [t.k, t.it, t.mv, t.sp])); if (m.has(id)) return m.get(id);
  const six = o.mons, n = N(), out = [], add = S => out.push({by:o.by || o.n || '', mons:S.map(i => six[i])}); let mine;
  if (six.length <= n || mons.length <= 1) { add(six.map((x, i) => i)); mine = mons.map((x, i) => i).slice(0, n); }
  else {
    const I = six.map(pkInfo), M = pkMx(six, mons), H = bringBest(six, mons, 1); add(H); add(H);
    const v = FMT === 'd' ? bringAll(I).map(S => { const q = pkLead(I, M, S); return {v:q.v, S:q.L.concat(S.filter(i => !q.L.includes(i)))}; }) : bringAll(I).map(S => { const r = i => M[i].reduce((a, b) => a + b, 0), q = S.slice().sort((a, b) => r(b) - r(a)); return {v:q.reduce((t, i) => t + r(i), 0), S:q}; });
    v.sort((a, b) => b.v - a.v).slice(0, 6).forEach(x => add(x.S)); mine = mons.length > n ? bringBest(mons, six, 0) : mons.map((x, i) => i);
  }
  const r = {foes:out, mine}; if (m.size > 600) m.clear(); m.set(id, r); return r;
}
/* n such battles, from number g on; S = who comes, lead first (null: the engine's own pick) */
async function vsOne(mons, o, n, g, S) {
  const V = foeVars(o, mons), b = (S || V.mine).slice(), t = {w:0, n:0, ef:0}, L = FMT === 'd' && b.length > 1 ? [0, 1] : FMT === 'd' ? undefined : S ? 0 : undefined;
  for (let i = 0; i < n; i++) { const q = await playT({mons, bring:b, foe:V.foes[(g + i) % V.foes.length]}, 1, L); rAdd(t, q); t.n += q.n; } return t;
}
async function rateAll() {
  if (RATING || !SIMX || !TEAM.length) return; RATING = 1;
  try {
    for (;;) {
      const key = teamKey(); if (RATE.key !== key) RATE = {key, r:{}};
      const L = oppList(), todo = L.map((o, i) => i).filter(i => !(RATE.r[i] && RATE.r[i].n >= RTN));
      if (!todo.length || !TEAM.length) break;
      if (!simFree()) { await sleep(800); continue; }
      const i = todo[0], q = await battlesVs(i, RTC), r = RATE.r[i] || (RATE.r[i] = {w:0, n:0});
      if (RATE.key !== key) continue;
      r.w += q.w; r.n += q.n; r.ko = r.ko || {}; for (const [k, v] of Object.entries(q.ko || {})) r.ko[k] = (r.ko[k] || 0) + v;
      if (r.n >= RTN) { LS.s('rate', RATE); rateShow(); }
      await sleep(30);
    }
  } finally { RATING = 0; }
}
/* the labels: from the matchup ratings (and the longer test vs the whole meta when it ran for this team) */
const rateOf = i => { const r = RATE.key === teamKey() && RATE.r[i]; return r && r.n >= RTN ? Math.round(r.w / r.n * 100) : null; };
const rateIc = w => w == null ? '' : w >= 60 ? '👍' : w >= 40 ? '⚖️' : '⚠️';
const rateTx = w => w == null ? '' : tr(w >= 60 ? 'chRtGood' : w >= 40 ? 'chRtEven' : 'chRtHard', w + '%');
function rateSum() {
  if (!TEAM.length) return '';
  const L = oppList(), R = L.map((o, i) => [i, rateOf(i)]), done = R.filter(x => x[1] != null);
  if (done.length < L.length) return `<p class="mu sm rts" aria-live="polite">⏳ ${E(tr('chRtProg', done.length, L.length))}</p>`;
  const g = R.filter(x => x[1] >= 60).sort((a, b) => b[1] - a[1]).slice(0, 4), h = R.filter(x => x[1] < 40).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const bt = ([i, w]) => `<button data-c="mopp:${i}" class="sm">${rateIc(w)} ${E(L[i].n)} · ${w}%</button>`;
  return `<div class="rts"><p class="mu sm">${E(tr('chRtP', RTN))}</p>${g.length ? `<p class="sm"><b>👍 ${E(tr('chRtGoodL'))}</b></p><div class="tb">${g.map(bt).join('')}</div>` : ''}${h.length ? `<p class="sm"><b>⚠️ ${E(tr('chRtHardL'))}</b></p><div class="tb">${h.map(bt).join('')}</div>${h.map(([i]) => troubleTx(i) ? `<p class="mu sm">${E(L[i].n)}: ${E(troubleTx(i))}</p>` : '').join('')}` : ''}</div>`;
}
/* while ratings run only the progress line changes; the lists and labels redraw once, when all are done */
function rateShow() {
  const L = oppList(), done = L.filter((o, i) => rateOf(i) != null).length;
  if (done < L.length) { $$('.rts').forEach(el => { el.textContent = '⏳ ' + tr('chRtProg', done, L.length); }); return; }
  const f = document.activeElement, typing = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && f.type !== 'checkbox';
  if (typing || JOB) { setTimeout(rateShow, 1500); return; }
  if (TAB === 'battle' && SIMX && !SIMX.live && !SIMX.busy) SIMX.render();
  else if (TAB === 'team') { const el = $('#metal'); if (el) { const y = window.scrollY; el.outerHTML = metaListH(); window.scrollTo(0, y); } }
}

/* ---------- counter team: the team (from the meta teams, plus two built to beat it) that wins most against one opponent ---------- */
const CTN = 8, CTN2 = 24;
let CTR = LS.g('ctr', {}), CT = null;
const ctrId = (i, sty) => { const o = oppList()[i]; return o ? ((sty || (SIMX && SIMX.sty())) === 'fast' ? 'f|' : '') + FMT + '|' + (USRC.date || '') + '|' + JSON.stringify(o.mons.map(t => t.k)) : ''; };
function counterBuild(o, ban) {
  const F = o.mons, team = [], items = new Set(), cur = F.map(() => -100), mus = {};
  const cand = USE[FMT].top.slice(0, 80).map(x => x[0]).filter(k => BYK.has(k) && ((SETS[k] || {})[FMT] || []).length && !(ban && ban.has(k)));
  const rowOf = t => mus[t.k + t.it] || (mus[t.k + t.it] = F.map(f => mu1(t, f)));
  while (team.length < 6) {
    let best = null;
    for (const k of cand) {
      const m = BYK.get(k); if (team.some(t => BYK.get(t.k).d === m.d) || (m.tag && team.some(t => BYK.get(t.k).tag))) continue;
      const wx = new Set(team.map(t => WXA[norm(t.ab)]).filter(Boolean)), st = SETS[k][FMT].find(z => !(z.it && items.has(z.it)) && !(WXA[norm(z.ab)] && wx.size && !wx.has(WXA[norm(z.ab)]))); if (!st) continue;
      const t = fromSet(k, st), row = rowOf(t), sc = row.reduce((s, v, j) => s + Math.min(80, Math.max(cur[j], v)) - Math.min(80, cur[j]), 0) + row.reduce((a, b) => a + b, 0) * .05;
      if (!best || sc > best.sc) best = {sc, t, row};
    }
    if (!best) break;
    team.push(best.t); if (best.t.it) items.add(best.t.it); best.row.forEach((v, j) => { cur[j] = Math.max(cur[j], v); });
  }
  return team;
}
async function findCounter(i) {
  const o = oppList()[i]; if (!o || JOB || !SIMX || SIMX.live) return;
  /* a lead test may still run: show the progress line at once and start when it is done */
  JOB = 1; CT = {i, id:ctrId(i), p:0, n:1}; ctShow(); while (SIMX._test.B || SIMX.busy) { await sleep(30); if (SIMX.live) { JOB = 0; CT = null; return; } }
  const id = ctrId(i, 'safe'), keepT = TEAM, keepB = BRING, keepO = OPP;
  const C = oppList().map((x, j) => ({n:x.n, mons:x.mons, j})).filter(x => x.j !== i && JSON.stringify(x.mons.map(t => t.k)) !== JSON.stringify(o.mons.map(t => t.k)));
  const g1 = counterBuild(o), top = g1[0] ? g1[0].k : null;
  if (g1.length === 6) C.push({n:tr('chCtrTeam', core(g1)), mons:g1, gen:1});
  if (top) { const g2 = buildAround(top); if (g2.length === 6) C.push({n:tr('chCtrTeam', core(g2)), mons:g2, gen:1}); }
  CT = {i, id, p:0, n:C.length + 6}; ctShow();
  const test = async (c, n) => { const q = await vsOne(c.mons, o, n, c.t || 0); rAdd(c, q); c.t = (c.t || 0) + q.n; }, sc = (c, y) => ldSc(Object.assign({}, c, {n:c.t}), y), top3 = (L, y) => L.slice().sort((a, b) => sc(b, y) - sc(a, y)).slice(0, 3);
  try {
    await each(C, async c => { await test(c, CTN); CT.p++; ctShow(); });
    /* safe and risky share all test battles, so the safe team never wins less, and the switch answers at once */
    const best3 = [...new Set([...top3(C, 'safe'), ...top3(C, 'fast')])];
    await each(best3, async c => { for (let k = 0; k < CTN2 / 8; k++) { await test(c, 8); await sleep(5); } CT.p++; ctShow(); });
    for (const y of ['safe', 'fast']) {
      const b = top3(best3, y)[0]; if (!b) continue;
      const br = bringBest(b.mons, o.mons, 0), P = FMT === 'd' ? pairs(br.length) : br.map((x, a) => [a]); let ld = null;
      await each(P, async L2 => { const q = await vsOne(b.mons, o, 24, 0, [...L2, ...br.map((x, a) => a).filter(a => !L2.includes(a))].map(a => br[a])), s = ldSc(q, y); if (!ld || s > ld.sc) ld = {w:q.w, sc:s, ix:L2.map(a => br[a])}; });
      CTR[ctrId(i, y)] = {n:b.n, mons:clone(b.mons), w:Math.round(b.w / b.t * 100), tn:b.w ? b.tw / b.w : 0, h:b.w ? b.h / b.w : 0, gen:b.gen || 0, br, ld:ld ? ld.ix : null}; CT.p++; ctShow();
    }
    const [c1, c2] = ['safe', 'fast'].map(y => CTR[ctrId(i, y)]); if (c1 && c2 && JSON.stringify(c1.mons) === JSON.stringify(c2.mons)) c1.same = c2.same = 1;
    const ks = Object.keys(CTR); if (ks.length > 80) for (const k of ks.slice(0, ks.length - 80)) delete CTR[k]; LS.s('ctr', CTR);
  } finally { TEAM = keepT; BRING = keepB; OPP = keepO; PREV = {key:'', foe:[], best:[]}; CT = null; JOB = 0; pushTeam(); ctShow(1); }
}
function ctShow(fin) { if (TAB === 'team') rerender(); else if (TAB === 'battle' && SIMX && !SIMX.live) SIMX.render(); }
/* sw: with the safe / risky switch (not in lists) */
function ctrH(i, sw) {
  const c = CTR[ctrId(i)];
  if (CT && CT.i === i) return `<p class="sm" role="status">🛡️ ${E(tr('chCtrProg', Math.round(CT.p / CT.n * 100) + '%'))}</p><span class="pbar"><i style="width:${Math.round(CT.p / CT.n * 100)}%"></i></span>`;
  const st = SIMX && sw ? SIMX.styH() : ''; const go = `<button data-c="ctr:${i}" class="sm"${JOB ? ' disabled' : ''}>🛡️ ${E(tr('chCtrGo'))}</button>`; if (!c) return sw ? `<div class="ctr">${st}${go}</div>` : go;
  return `<div class="ctr">${st}<p class="sm">🛡️ <b>${E(tr('chCtrIs', c.n, c.w + '%'))}</b>${SIMX ? SIMX.styRes(c) : ''}</p><div class="pkr sm2">${c.mons.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div>${c.br ? `<p class="sm">${E(tr('chCtrBring', c.br.map(j => LP(BYK.get(c.mons[j].k).n)).join(', ')))}${c.ld ? ' · ' + E(tr('chCtrLead', c.ld.map(j => LP(BYK.get(c.mons[j].k).n)).join(' + '))) : ''}</p>` : ''}<div class="bar"><button data-c="ctgo:${i}" class="sm on">⚔️ ${E(tr('chCtrUse'))}</button></div></div>`;
}
/* why a matchup is hard: the opponent's Pokémon that got the most KOs in the rating battles */
const trouble = i => { const r = RATE.key === teamKey() && RATE.r[i]; if (!r || !r.ko) return []; return Object.entries(r.ko).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(x => x[1] >= 2).map(x => x[0]); };
const troubleTx = i => { const T = trouble(i); return T.length ? tr('chTrouble', T.map(n => LP(n)).join(', ')) : ''; };

/* ---------- rate my teams: each saved team in quick battles against the most used and shared teams of this format ---------- */
const MRN = 8;
let MR = null;
async function rateMine() {
  if (JOB || !SIMX || SIMX.live || SIMX.busy || !SAVED.length) return;
  JOB = 1; while (SIMX._test.B) { await sleep(30); if (SIMX.live) { JOB = 0; return; } }
  const opps = oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x').map(x => x[1]), list = SAVED.slice();
  MR = {p:0, n:list.length, stop:0}; rerender();
  try {
    for (const o of list) {
      if (MR.stop) break;
      let w = 0, n = 0;
      await each(opps, async i => { const q = await playT({mons:o.t, opp:i}, MRN); w += q.w; n += q.n; });
      o.sc = o.sc || {}; o.sc[FMT] = {w:Math.round(w / n * 100), d:USRC.date || ''}; MR.p++; save(); rerender();
    }
  } finally { MR = null; JOB = 0; pushTeam(); rerender(); }
}
const scOf = o => o.sc && o.sc[FMT] && o.sc[FMT].d === (USRC.date || '') ? o.sc[FMT].w : null;

/* ---------- ladder: the most used and shared teams one after another, your record kept ---------- */
let LAD = LS.g('lad', null);
const ladOn = () => LAD && LAD.f === FMT && LAD.i < LAD.order.length;
/* ladder entries are opponent ids (older saved ladders: list positions); a hard ladder adds teams built against yours (ids hc0…) */
const ladIx = x => typeof x === 'number' ? x : oppList().findIndex(o => o.id === x);
const ladCur = () => LAD ? ladIx(LAD.order[LAD.i]) : -1;
const ladName = j => (oppList()[ladIx(LAD.order[j])] || {}).n || '?';
function ladStart(hard) {
  const M = oppList().filter(o => o.g === 'u' || o.g === 'x');
  if (!hard) { const L = M.map(o => o.id); for (let a = L.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [L[a], L[b]] = [L[b], L[a]]; } LAD = {f:FMT, order:L, i:0, w:0, l:0, st:0, best:0}; }
  else {
    const all = oppList(), rk = M.map(o => [o, rateOf(all.indexOf(o))]).sort((a, b) => (a[1] ?? 50) - (b[1] ?? 50) || Math.random() - .5).slice(0, 5).map(x => x[0].id);
    const cx = [], ban = new Set(); for (let j = 0; j < 5; j++) { const t = counterBuild({mons:TEAM}, ban); if (t.length < 6) break; cx.push(t); t.slice(0, 2).forEach(x => ban.add(x.k)); }
    const L = []; for (let j = 0; j < 5; j++) { if (rk[j]) L.push(rk[j]); if (cx[j]) L.push('hc' + j); }
    LAD = {f:FMT, order:L, i:0, w:0, l:0, st:0, best:0, hard:1, cx};
  }
  LS.s('lad', LAD); OPP = Math.max(0, ladCur());
}
function ladEnd(e) {
  if (!LAD || LAD.f !== FMT || e.auto || LAD.i >= LAD.order.length || e.opp !== ladCur()) return;
  if (e.win) { LAD.w++; LAD.st = Math.max(0, LAD.st) + 1; LAD.best = Math.max(LAD.best, LAD.st); } else { LAD.l++; LAD.st = Math.min(0, LAD.st) - 1; }
  rankAdd(e.win, LAD.st, LAD.hard);
  LAD.i++; LS.s('lad', LAD);
}
const ladRec = () => tr('chLadRec', LAD.w, LAD.l, LAD.i ? Math.round(LAD.w / LAD.i * 100) + '%' : '—');
const ladDone = () => `<p class="sm"><b>🏁 ${E(tr('chLadDone', LAD.w, LAD.l, Math.round(LAD.w / LAD.order.length * 100) + '%', LAD.best))}</b></p>`;
function ladH() {
  if (!TEAM.length) return '';
  const on = ladOn(), done = LAD && LAD.f === FMT && LAD.i >= LAD.order.length;
  const starts = `<button data-c="lnew" class="${on ? 'sm' : 'on'}">${on ? '↺ ' + E(tr('chLadNew')) : '▶ ' + E(tr('chLadStart'))}</button><button data-c="lnew:1" class="sm">💀 ${E(tr('chLadHard'))}</button>`;
  return `<details class="c lad"${on || done ? ' open' : ''}><summary><b>🪜 ${E(tr('chLadT'))}</b> ${rankOf(LADR.pts)[1]}</summary><p class="mu sm">${E(tr('chLadP'))} ${E(tr('chLadHardP'))}</p>${rankH()}
${on ? `${LAD.hard ? `<p class="sm">💀 <b>${E(tr('chLadHard'))}</b></p>` : ''}<p class="sm"><b>${E(ladRec())}</b>${LAD.st > 1 ? ' · 🔥 ' + E(tr('chLadStreak', LAD.st)) : ''}</p><p class="sm">${E(tr('chLadNext', LAD.i + 1, LAD.order.length, ladName(LAD.i)))}</p><div class="bar"><button data-c="lgo" class="on">⚔️ ${E(tr('chLadGo'))}</button>${starts}</div>`
  : `${done ? ladDone() : ''}<div class="bar">${starts}</div>`}</details>`;
}
/* on the battle's result screen: the ladder record and the next opponent */
function ladEndH(opp) {
  if (!LAD || LAD.f !== FMT || !LAD.i || ladIx(LAD.order[LAD.i - 1]) !== opp) return '';
  const on = LAD.i < LAD.order.length;
  return `<div class="adv">${rankH()}<p class="sm">🪜 <b>${E(ladRec())}</b>${LAD.st > 1 ? ' · 🔥 ' + E(tr('chLadStreak', LAD.st)) : ''}</p>${on ? `<p class="sm">${E(tr('chLadNext', LAD.i + 1, LAD.order.length, ladName(LAD.i)))}</p><div class="bar"><button data-c="lgo" class="on">⚔️ ${E(tr('chLadGo'))}</button></div>` : ladDone()}</div>`;
}
/* ---------- ladder ranks: points kept across ladders (win +20, +5 more from 3 wins in a row; loss −10) ---------- */
const RANKS = [[0, '⚪', 'chRk1'], [100, '🔵', 'chRk2'], [250, '🟡', 'chRk3'], [500, '🟣', 'chRk4']];
let LADR = LS.g('ladr', {pts:0, up:''});
const rankOf = pts => { let r = RANKS[0]; for (const x of RANKS) if (pts >= x[0]) r = x; return r; };
function rankH() {
  const r = rankOf(LADR.pts), nx = RANKS.find(x => x[0] > LADR.pts);
  return `<p class="sm">${r[1]} <b>${E(tr(r[2]))}</b> · ${E(tr('chRkPts', LADR.pts))}${nx ? ` <span class="mu">· ${E(tr('chRkNext', nx[0] - LADR.pts, tr(nx[2])))}</span>` : ''}</p>${LADR.up ? `<p class="sm"><b>🎉 ${E(tr('chRkUp', tr(LADR.up)))}</b></p>` : ''}`;
}
function rankAdd(win, st, hard) { const before = rankOf(LADR.pts); LADR.pts = Math.max(0, LADR.pts + (win ? (hard ? 30 : 20) + (st >= 3 ? 5 : 0) : -10)); const after = rankOf(LADR.pts); LADR.up = after[0] > before[0] ? after[2] : ''; LS.s('ladr', LADR); }

/* ---------- daily challenge: one opponent a day (the same for everyone), your tries, wins and best win kept ---------- */
let DLY = LS.g('daily', {});
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const hashS = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function dailyOpp() { const L = oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x'); return L.length ? L[hashS(today() + FMT) % L.length][1] : -1; }
const dKey = () => today() + FMT;
function dailyEnd(e) {
  if (e.auto || e.opp !== dailyOpp()) return;
  const k = dKey(), d = DLY[k] || (DLY[k] = {n:0, w:0, best:null});
  d.n++; if (e.win) { d.w++; const sc = {t:e.turn, k:e.left}; if (!d.best || sc.k > d.best.k || (sc.k === d.best.k && sc.t < d.best.t)) d.best = sc; }
  const ks = Object.keys(DLY).sort(); while (ks.length > 60) delete DLY[ks.shift()]; LS.s('daily', DLY);
}
function dayStreak() { let n = 0; const d = new Date(); for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + FMT; if (DLY[k] && DLY[k].w) { n++; d.setDate(d.getDate() - 1); } else if (n === 0 && k === dKey()) d.setDate(d.getDate() - 1); else break; if (n > 400) break; } return n; }
const dailyTx = d => d && d.best ? tr('chDayBest', d.best.t, d.best.k) : '';
function dailyH() {
  if (!TEAM.length) return '';
  const i = dailyOpp(); if (i < 0) return '';
  const o = oppList()[i], d = DLY[dKey()], st = dayStreak();
  return `<details class="c day"${d ? ' open' : ''}><summary><b>📅 ${E(tr('chDayT'))}</b></summary><p class="mu sm">${E(tr('chDayP'))}</p><p class="sm"><b>${E(o.n)}</b>${rateOf(i) != null ? ` <small class="rtl">${rateIc(rateOf(i))} ${rateOf(i)}%</small>` : ''}</p><div class="pkr sm2">${o.mons.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div>
${d ? `<p class="sm">${E(tr('chDayRec', d.w, d.n))}${d.best ? ' · 🏆 ' + E(dailyTx(d)) : ''}</p>` : ''}${st > 1 ? `<p class="sm">🔥 ${E(tr('chDayStreak', st))}</p>` : ''}
<div class="bar"><button data-c="dgo" class="on">⚔️ ${E(tr('chDayGo'))}</button>${d && d.best ? `<button data-c="dshare" class="sm">🔗 ${E(tr('chDayShare'))}</button>` : ''}</div><p class="mu sm" id="cdm" role="status"></p></details>`;
}

/* ---------- weekly challenge: one opponent and one team rule a week (the same for everyone) ---------- */
let WKC = LS.g('weekly', {}), WKON = 0;
const wkId = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y = d.getFullYear(), w1 = new Date(y, 0, 4); return y + '-W' + String(1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); };
const topDex = () => new Set(USE[FMT].top.slice(0, 10).map(x => BYK.has(x[0]) ? BYK.get(x[0]).d : null));
const WRULES = [
  ['nomega', t => !BYK.get(t.k).tag],
  ['nochoice', t => !/^Choice /.test(t.it || '')],
  ['notop', t => !topDex().has(BYK.get(t.k).d)],
  ['bst', t => BYK.get(t.k).bst <= 540]
];
const wkRule = () => WRULES[hashS(wkId() + 'rule') % WRULES.length];
function wkOpp() { const L = oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x'); if (!L.length) return -1; let j = hashS(wkId() + FMT) % L.length; if (L[j][1] === dailyOpp() && L.length > 1) j = (j + 1) % L.length; return L[j][1]; }
const wkBad = () => { const r = wkRule()[1]; return TEAM.filter(t => BYK.has(t.k) && !r(t)); };
const wKey = () => wkId() + FMT;
function wkEnd(e) {
  const on = WKON; WKON = 0;
  if (!on || e.auto || e.opp !== wkOpp() || wkBad().length) return;
  const k = wKey(), d = WKC[k] || (WKC[k] = {n:0, w:0, best:null});
  d.n++; if (e.win) { d.w++; const sc = {t:e.turn, k:e.left}; if (!d.best || sc.k > d.best.k || (sc.k === d.best.k && sc.t < d.best.t)) d.best = sc; }
  const ks = Object.keys(WKC).sort(); while (ks.length > 30) delete WKC[ks.shift()]; LS.s('weekly', WKC);
}
function wkH() {
  if (!TEAM.length) return '';
  const i = wkOpp(); if (i < 0) return '';
  const o = oppList()[i], d = WKC[wKey()], bad = wkBad(), rid = wkRule()[0];
  return `<details class="c wkc"${d ? ' open' : ''}><summary><b>🗓️ ${E(tr('chWkT'))}</b></summary><p class="mu sm">${E(tr('chWkP'))}</p><p class="sm">📏 <b>${E(tr('chWkR_' + rid))}</b></p><p class="sm"><b>${E(o.n)}</b>${rateOf(i) != null ? ` <small class="rtl">${rateIc(rateOf(i))} ${rateOf(i)}%</small>` : ''}</p><div class="pkr sm2">${o.mons.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div>
${d ? `<p class="sm">${E(tr('chDayRec', d.w, d.n))}${d.best ? ' · 🏆 ' + E(dailyTx(d)) : ''}</p>` : ''}${bad.length ? `<p class="sm svw">⚠️ ${E(tr('chWkBad', bad.map(t => LP(BYK.get(t.k).n)).join(', ')))}</p>` : ''}
<div class="bar"><button data-c="wgo" class="on"${bad.length ? ' disabled' : ''}>⚔️ ${E(tr('chTmVs'))}</button></div></details>`;
}

/* ---------- team of the month: the meta team that did best in a round robin of test battles (totm.json, made by tools/champions/totm.js) ---------- */
let TOTM = null;
/* the battles (part p of q: every q-th team as the player's side, so several pages can share the work), then the ranking from all parts added up */
const rrTeams = () => oppList().map((o, i) => [o, i]).filter(([o]) => o.g === 'u' || o.g === 'x');
async function rrRun(n, onp, p, q0) {
  const T = rrTeams(), R = {};
  for (const [o] of T) R[o.id] = {w:0, n:0, vs:{}, ko:{}, dm:{}, sm:{}, ld:{}, n0:0};
  const kOf = (o, nm) => (o.mons.find(t => BYK.get(t.k).n === nm || baseOf(BYK.get(t.k)).n === nm) || {}).k;
  let done = 0;
  for (const [ai, [a]] of T.entries()) {
    if (ai % (q0 || 1) !== (p || 0)) continue;
    for (const [b, bi] of T) {
      if (a === b) continue;
      const q = await playT({mons:a.mons, opp:bi}, n);
      const A = R[a.id], B = R[b.id];
      A.w += q.w; A.n += q.n; B.n += q.n; B.w += q.n - q.w;
      A.vs[b.id] = (A.vs[b.id] || 0) + q.w; B.vs[a.id] = (B.vs[a.id] || 0) + q.n - q.w;
      for (const [nm, v] of Object.entries(q.ko || {})) { const k = kOf(b, nm); if (k) B.ko[k] = (B.ko[k] || 0) + v; }
      A.n0 += q.n;
      for (const [x, v] of Object.entries(q.dm || {})) { const [nm, m] = x.split('|'), k = kOf(a, nm); if (k) A.dm[k + '|' + m] = (A.dm[k + '|' + m] || 0) + v; }
      for (const [x, v] of Object.entries(q.sm || {})) { const [nm, m] = x.split('|'), k = kOf(a, nm); if (k) A.sm[k + '|' + m] = (A.sm[k + '|' + m] || 0) + v; }
      for (const [x, v] of Object.entries(q.ld || {})) { const ks = x.split('+').map(nm => kOf(a, nm)); if (ks.every(Boolean)) { const lk = ks.join('+'), z = A.ld[lk] || (A.ld[lk] = [0, 0]); z[0] += v[0]; z[1] += v[1]; } }
      if (onp) onp(++done, T.length * (T.length - 1));
    }
  }
  return R;
}
function rrMeta(n, R) {
  const T = rrTeams(), per = 2 * n; let L = T.map(([o]) => { const r = R[o.id], vs = Object.entries(r.vs).sort((x, y) => y[1] - x[1]), mv = Object.entries(r.ko).sort((x, y) => y[1] - x[1])[0];
    return {id:o.id, n:o.n, mons:o.mons.map(t => t.k), w:Math.round(r.w / r.n * 100), g:r.n, best:vs.slice(0, 2).map(x => [x[0], Math.round(x[1] / per * 100)]), worst:vs.slice(-2).reverse().map(x => [x[0], Math.round(x[1] / per * 100)]), mvp:mv ? [mv[0], mv[1], r.n / 2] : null}; }).sort((x, y) => y.w - x.w);
  /* how it played (as the player's side): the lead it used most, the moves that did the most damage, a support move it used in many battles */
  const NOSUP = new Set(['Protect', 'Detect', 'Spiky Shield', "King's Shield", 'Baneful Bunker', 'Silk Trap', 'Burning Bulwark', 'Obstruct', 'Endure', 'Max Guard']);
  for (const x of L) { const r = R[x.id], ld = Object.entries(r.ld).sort((p, q) => q[1][1] - p[1][1])[0];
    x.how = {ld:ld ? [ld[0].split('+'), Math.round(ld[1][0] / ld[1][1] * 100), Math.round(ld[1][1] / r.n0 * 100)] : null,
      dm:Object.entries(r.dm).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([k, v]) => [...k.split('|'), Math.round(v / r.n0)]),
      sp:Object.entries(r.sm).filter(([k]) => !NOSUP.has(k.split('|')[1])).sort((p, q) => q[1] - p[1]).slice(0, 1).map(([k, v]) => [...k.split('|'), Math.round(v / r.n0 * 100)]).filter(z => z[2] >= 25)}; }
  /* ties: win rates closer than the luck of the test battles (95%) are a tie; the head-to-head between the tied teams then decides the order
     (a clear head-to-head win: more than half of their battles, beyond luck); still equal = shared rank */
  const pr = x => R[x.id].w / R[x.id].n, se = x => pr(x) * (1 - pr(x)) / R[x.id].n, sig = (a, b) => pr(a) - pr(b) > 1.96 * Math.sqrt(se(a) + se(b));
  const hw = (a, b) => (R[a.id].vs[b.id] || 0) / per > .5 + 1.96 * Math.sqrt(.25 / per);
  const G = L.filter(x => !sig(L[0], x)); G.forEach(x => { x.cp = G.filter(y => y !== x && hw(x, y)).length; });
  G.sort((a, b) => b.cp - a.cp || pr(b) - pr(a)); L = G.concat(L.filter(x => !G.includes(x)));
  const T3 = L.slice(0, 3);
  T3.forEach((x, i) => { const p = T3[i - 1], inG = G.length > 1 && G.includes(x); x.hh = inG ? 1 : 0; x.wr = Math.round(pr(x) * 1000) / 10;
    x.rk = !i ? 1 : inG ? (G.includes(p) && p.cp === x.cp ? p.rk : i + 1) : (!G.includes(p) && !sig(p, x) ? p.rk : i + 1); });
  L.forEach(x => { delete x.cp; });
  const h2h = T3.map(a => T3.map(b => a === b ? null : Math.round((R[a.id].vs[b.id] || 0) / per * 100)));
  return {src:USRC.date || '', list:L.map(x => [x.id, x.w]), top:L[0], top3:T3, h2h, n:per};
}
/* what an average tournament team scores in that test (random ones against each other): refresh.js stores it as usage.d.tt */
async function ttCal(n) {
  FMT = 'd'; await winLoad(); const T = WIN.T, rnd = () => T[Math.random() * T.length | 0], o = [];
  for (let i = 0; i < n; i++) { const me = rnd().mons, S = await ttPlan(T, () => 0, me); let w = 0; await each(Array.from({length:200}, rnd), async t => { const q = await ttVs(t, S, 1, me); w += q.w; }); o.push(w / 200); }
  return o;
}
/* what the replay review (replay.js) and the video check (video.js) use of this page */
window.CHK = {pplOf, E, tr, LP, LM, LI, LA, LN, norm, snorm, nf, spr, abOf, fromSet, simSet, parseText, winLoad, loadTeam, wrOf, wrL, playT, each, rerender, vsOne, swRace, baseOf, battleForm, tb, LT, setOf, spLine, roleL, LS, keepTeam, tsub, show, nm6:core, dayL, dm, simReady:() => SIMX, set mono(o) { MNX = o; }, get mono() { return MNX; }, fillSp, fillTeam() { TEAM = buildAround(null, TEAM); BRING = {s:[], d:[]}; save(); }, get MNY() { return MNY; }, set MNY(v) { MNY = v; LS.s('mono', v); }, get EF() { return EF; }, get TY() { return TY; }, get TC() { return TC; }, get TW() { return TW; },
  learn, go(t) { TAB = t; LS.s('tab', t); show(); window.scrollTo(0, 0); }, setTeam(L) { TEAM = L; BRING = {s:[], d:[]}; EDIT = -1; save(); }, foe(o) { FMT = 'd'; OPPS = OPPS.filter(x => !x.w); OPPS.push(Object.assign({f:'d', w:1}, o)); OPP = oppList().findIndex(x => x.w); save(); }, dbl() { if (FMT !== 'd') { FMT = 'd'; OPP = 0; save(); } }, spread:mv => SPREAD.has(mv.tg), oppList,
  job(on) { if (on == null) return JOB; JOB = on; }, msg(t) { TOPMSG = t; save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); }, restore() { pushTeam(); },
  get BYK() { return BYK; }, get MONS() { return MONS; }, get MS() { return MS; }, get MV() { return MV; }, get MVN() { return MVN; }, get SETS() { return SETS; }, get USE() { return USE; }, get TEAM() { return TEAM; }, get FMT() { return FMT; }, get PPL() { return PPL; }, get WIN() { return WIN; }, get LANG() { return LANG; }};
/* what the chat (ask-champ.js) uses of this page */
window.CHASK = {G, E, tr, LP, LM, LI, LA, LN, LT, LS6, LAdd, nf, tb, dm, spr, abOf, baseOf, battleForm, teamK, setOf, fromSet, simSet, foeOf, useOf, wrL, pplL, srcOf, dexCtr, ccSet, ccOk, ccTop, threats, risers, oppList, metaFoes, spLine, learn,
  get TY() { return TY; }, get MONS() { return MONS; }, get BYK() { return BYK; }, get MV() { return MV; }, get AB() { return AB; }, get ITEMS() { return ITEMS; }, get MS() { return MS; }, get SETS() { return SETS; }, get USE() { return USE; }, get TEAM() { return TEAM; }, get FMT() { return FMT; }, get LANG() { return LANG; }, get TOTM() { return TOTM; }, get busy() { return SIMX && (SIMX.busy || SIMX.live || !!JOB); }};
window.CHAMPX = {ttCal, async engRate(secs) { FMT = 'd'; await winLoad(); SIMX._test.poolOff(); const L = WIN.T, o = {}, end = performance.now() + secs * 1000; while (performance.now() < end) { const a = L[Math.random() * L.length | 0], c = L[Math.random() * L.length | 0]; if (a === c) continue; const q = await playT({mons:a.mons, foe:c}, 1); for (const [t, w] of [[a, q.w], [c, 1 - q.w]]) for (const m of t.mons) { const x = o[m.k] = o[m.k] || [0, 0]; x[0] += w; x[1]++; } } return o; }, t:{oppList:() => oppList(), fmt:f => { FMT = f; pushTeam(); }, playT, battlesVs}, rrRun:async (f, n, p, q) => { FMT = f; pushTeam(); return rrRun(n, (a, b) => { if (a % 20 === 0) console.log('rr', f, p, a, Math.round(b / q)); }, p, q); }, rrMeta:(f, n, R) => { FMT = f; pushTeam(); return rrMeta(n, R); }};
/* "how to play it" from the test battles: the lead it used most, its hardest-hitting moves, a support move */
function how(x) {
  const h = x && x.how; if (!h) return '';
  const pn = k => BYK.has(k) ? LP(BYK.get(k).n) : '', mm = ([k, m]) => pn(k) && `${pn(k)}: ${LM(m)}`;
  const ld = h.ld && h.ld[0].every(k => BYK.has(k)) ? `<li>▶️ ${E(tr('chTmLead', h.ld[0].map(pn).join(' + '), h.ld[1]))}</li>` : '';
  const g = []; for (const [k, m] of h.dm || []) { if (!pn(k)) continue; const z = g.find(q => q[0] === k); if (z) z[1].push(LM(m)); else g.push([k, [LM(m)]]); }
  const dm = g.map(([k, ms]) => `${pn(k)}: ${ms.join(' / ')}`), sp = (h.sp || []).filter(z => pn(z[0]));
  return ld + (dm.length ? `<li>💥 ${E(tr('chTmKey', dm.join(', ')))}</li>` : '') + sp.map(z => `<li>🛡️ ${E(tr('chTmSup', mm(z), z[2]))}</li>`).join('');
}
function totmH() {
  if (!TOTM) return '';
  const one = f => {
    const T3 = TOTM[f] && (TOTM[f].top3 || [TOTM[f].top]), t = T3 && T3[0]; if (!t) return '';
    const keep = FMT; FMT = f; let L; try { L = oppList(); } finally { FMT = keep; }
    const ix = x => L.findIndex(o => o.id === x.id && o.mons.length === x.mons.length && o.mons.every((m, j) => m.k === x.mons[j]));
    const i = ix(t); if (i < 0) return '';
    const more = T3.slice(1).map((x, r) => { const j = ix(x); if (j < 0) return ''; const q = L[j];
      return `<div class="tmr"><p class="sm"><b>${x.rk && x.rk < r + 2 ? '=' + x.rk : r + 2}. ${E(q.n)}</b> <span class="mu">· ${E(tr('chTmW', x.w))}</span></p><div class="pkr sm2">${q.mons.map(m => `<span class="pk br">${spr(m.k, 0, 'ps', '')}<small>${E(LP(BYK.get(m.k).n))}</small></span>`).join('')}</div>${how(x) ? `<details class="sm"><summary>🎮 ${E(tr('chTmHow'))}</summary><ul class="cl">${how(x)}</ul></details>` : ''}<div class="bar"><button data-c="tmuse:${f}|${j}" class="sm">📥 ${E(tr('chTmUse'))}</button><button data-c="tmvs:${f}|${j}" class="sm">⚔️ ${E(tr('chTmVs'))}</button></div></div>`; }).join('');
    const H = TOTM[f].h2h, hh = H && T3.length > 1 ? `<details class="sm"><summary>🆚 ${E(tr('chTmH2h'))}</summary><table class="tmh"><tr><th></th>${T3.map((x, c) => `<th>${c + 1}</th>`).join('')}</tr>${T3.map((x, r) => { const q = L[ix(x)]; return `<tr><th>${r + 1}. ${E(q ? q.n : x.n)}</th>${T3.map((y, c) => { const v = H[r] && H[r][c]; return `<td${v == null ? '' : v >= 55 ? ' class="hg"' : v <= 45 ? ' class="hb"' : ''}>${v == null ? '–' : v + '%'}</td>`; }).join('')}</tr>`; }).join('')}</table><p class="mu">${E(tr('chTmH2hN', TOTM[f].n || ''))}</p></details>` : '';
    const o = L[i], nm = id => { const x = L.find(q => q.id === id); return x ? x.n : null; }, ls = a => a.map(([id, w]) => nm(id) && `${nm(id)} (${w}%)`).filter(Boolean).join(', ');
    const ctb = (x, i) => { const B = (x.worst || []).map(([id]) => [id, L.findIndex(q => q.id === id)]).filter(z => z[1] >= 0); return B.length ? `<div class="bar">${B.map(([id, j]) => `<button data-c="tmct:${f}|${i}|${j}" class="sm">⚔️ ${E(tr('chTmCt', L[j].n))}</button>`).join('')}</div>` : ''; };
    const mv = t.mvp && BYK.has(t.mvp[0]) ? t.mvp : null, tie = T3[1] && T3[1].rk === 1, tb = !tie && t.hh;
    return `<div class="tmf"><h3>${f === 'd' ? '👥' : '👤'} ${E(tr(f === 'd' ? 'chFmtD' : 'chFmtS'))}</h3>${oldReg(f)}<p class="sm"><b>${tie ? '🤝 =1.' : '🥇'} ${E(o.n)}</b></p><div class="pkr sm2">${o.mons.map(m => `<span class="pk br">${spr(m.k, 0, 'ps', '')}<small>${E(LP(BYK.get(m.k).n))}</small></span>`).join('')}</div>
<p class="sm">${E(tr('chTmP', t.w, nf(t.g)))}</p>${tie ? `<p class="sm mu">🤝 ${E(tr('chTmTie'))}</p>` : tb ? `<p class="sm mu">🆚 ${E(tr('chTmTb'))}</p>` : ''}<ul class="cl sm"><li>💪 ${E(tr('chTmBest', ls(t.best)))}</li><li>⚠️ ${E(tr('chTmWorst', ls(t.worst)))}${ctb(t, i)}</li>${mv ? `<li>⭐ ${E(tr('chTmMvp', LP(BYK.get(mv[0]).n), mv[1], mv[2]))}</li>` : ''}</ul>
${how(t) ? `<p class="sm"><b>🎮 ${E(tr('chTmHow'))}</b></p><ul class="cl sm">${how(t)}</ul>` : ''}<div class="bar"><button data-c="tmuse:${f}|${i}" class="on">📥 ${E(tr('chTmUse'))}</button><button data-c="tmvs:${f}|${i}">⚔️ ${E(tr('chTmVs'))}</button></div>${more}${hh}</div>`;
  };
  const h = [FMT, FMT === 'd' ? 's' : 'd'].map(one).join(''); if (!h) return '';
  const mo = TOTM.month ? new Date(TOTM.month + '-15').toLocaleDateString(LOC(), {month:'long', year:'numeric'}) : '';
  const nb = (TOTM.d && TOTM.d.n) || (TOTM.s && TOTM.s.n);
  return `<details class="c totm" open><summary><b>👑 ${E(tr('chTmT'))}</b>${mo ? ` <span class="mu sm">${E(mo)}</span>` : ''}</summary>${h}<p class="sm mu">🤖 ${E(tr('chTmAi', nb || '?'))}</p></details>`;
}

/* ---------- battle replays as links: both teams as they battled, the seed, your actions; the same seed plays the same battle ---------- */
const pk1 = t => [t.k, t.mv.map(n => MVN[norm(n)] || n), t.it, (ABN[norm(t.ab)] || {}).id || t.ab, NATL.indexOf(t.nat), t.sp.join('.')];
const up1 = ([k, mv, it, ab, nat, sp]) => ({k, mv:(Array.isArray(mv) ? mv : []).slice(0, 4).map(x => typeof x === 'number' ? (MV[x] || {n:''}).n : String(x)), it:String(it || ''), ab:typeof ab === 'number' ? (AB[ab] || {n:''}).n : String(ab || ''), nat:NATL[nat] || 'Hardy', sp:(typeof sp === 'string' ? sp.split('.') : Array.isArray(sp) ? sp : []).slice(0, 6).map(v => Math.max(0, Math.min(G.sp.max, +v || 0))).concat([0,0,0,0,0,0]).slice(0, 6), r:''});
let RPL = null, RPLIN = null, LASTB = null;
function replayUrl(opp) {
  const d = SIMX.replayData(), o = oppList()[opp]; if (!d || !o || !LASTB || LASTB.opp !== opp) return '';
  return location.origin + location.pathname + '#r=' + b64e(JSON.stringify({f:FMT, n:o.n, me:LASTB.me.map(pk1), fo:LASTB.fo.map(pk1), s:d.s, a:d.a, p:d.p, fa:d.f, l:d.l}));
}
function readReplay() {
  const h = location.hash.match(/^#r=([A-Za-z0-9_-]+)$/); if (!h) return;
  try { const d = JSON.parse(b64d(h[1])); if (!/^[ds]$/.test(d.f) || !Array.isArray(d.me) || !Array.isArray(d.fo)) return;
    const me = d.me.map(up1).filter(t => BYK.has(t.k)), fo = d.fo.map(up1).filter(t => BYK.has(t.k)); if (!me.length || !fo.length) return;
    RPLIN = {f:d.f, n:String(d.n || '').slice(0, 80), me, fo, s:+d.s >>> 0, a:Array.isArray(d.a) ? d.a : [], p:Array.isArray(d.p) ? d.p : [], l:d.l}; TAB = 'battle'; } catch (e) { console.warn(e); }
}
async function playRpl() {
  const d = RPLIN; if (!d || !SIMX || SIMX.live || JOB) return;
  FMT = d.f; RPL = {n:d.n, fo:d.fo}; OPP = oppList().length - 1; RPLIN = null; clearHash();
  SIMX.setFmt(FMT); SIMX.setTeam(d.me.map(simSet), G.level, OPP, 0); SIMX.setFmt(FMT);
  await SIMX.playReplay({s:d.s, a:d.a, p:d.p, f:d.fa, l:d.l});
}
function rplExit() { RPL = null; OPP = 0; pushTeam(); if (SIMX) SIMX.render(); }
function rplInH() {
  if (!RPLIN) return '';
  return `<section class="c shr"><h2>📺 ${E(tr('chRpT'))}</h2><p class="sm">${E(tr('chRpP', RPLIN.n, tr(RPLIN.f === 'd' ? 'chFmtD' : 'chFmtS')))}</p><div class="pkr sm2">${RPLIN.me.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div><p class="mu sm">vs</p><div class="pkr sm2">${RPLIN.fo.map(t => `<span class="pk br">${spr(t.k, 0, 'ps', '')}<small>${E(LP(BYK.get(t.k).n))}</small></span>`).join('')}</div><div class="bar"><button data-c="rpgo" class="on">▶ ${E(tr('chRpGo'))}</button><button data-c="rpno" class="sm">✖ ${E(tr('chShNo'))}</button></div></section>`;
}
/* the result screen: replay link, counter after a loss, ladder, daily challenge */
function endH(opp, win) {
  if (SIMX.rpl || RPL) return `<div class="adv"><p class="sm">📺 ${E(tr('chRpWatch'))}</p><div class="bar"><button data-c="rplx" class="on">✖ ${E(tr('chRpExit'))}</button></div></div>`;
  const dl = opp === dailyOpp() && DLY[dKey()] ? `<div class="adv"><p class="sm">📅 <b>${E(tr('chDayRec', DLY[dKey()].w, DLY[dKey()].n))}</b>${DLY[dKey()].best ? ' · 🏆 ' + E(dailyTx(DLY[dKey()])) : ''}</p></div>` : '';
  return `${newAchH()}${MNX ? MNX.endH(oppList()[opp], win) : ''}${ladEndH(opp)}${dl}${!win && oppList()[opp] && !oppList()[opp].own ? `<div class="adv"><p class="sm">${E(tr('chLostCtr'))}</p>${ctrH(opp, 1)}</div>` : ''}<div class="bar"><button data-c="rpshare" class="sm">🔗 ${E(tr('chRpShare'))}</button></div><p class="mu sm" id="crpm" role="status"></p>`;
}
/* ---------- your battles (live ones you played), for stats and achievements ---------- */
let BLOG = LS.g('blog', []), BEAT = LS.g('beat', {d:[], s:[]}), ACH = LS.g('ach', {}), NEWACH = [];
const nameKey = n => { for (const t of TEAM) { const m = BYK.get(t.k); if (m.n === n || baseOf(m).n === n) return t.k; } return null; };
function logEnd(e) {
  NEWACH = []; const o = oppList()[e.opp]; if (!o || e.auto || o.rpl) return;
  const ix = bringIx(), me = ix.map(i => TEAM[i].k), L = Array.isArray(e.lead) ? e.lead : [e.lead];
  const r = {d:Date.now(), f:FMT, w:e.win ? 1 : 0, t:e.turn, k:e.left, n:me.length, me, ld:L.map(i => me[i]).filter(Boolean), ko:(e.ko || []).map(([n, v]) => [nameKey(n), v]).filter(x => x[0]), o:o.n, hard:rateOf(e.opp) != null && rateOf(e.opp) < 40 ? 1 : 0};
  BLOG.unshift(r); BLOG = BLOG.slice(0, 400); LS.s('blog', BLOG);
  if (e.win && !o.own && (o.g === 'u' || o.g === 'x')) { const B = BEAT[FMT] || (BEAT[FMT] = []); if (!B.includes(o.n)) { B.push(o.n); LS.s('beat', BEAT); } }
  achCheck(r);
}

/* ---------- achievements ---------- */
const metaNames = g => ARCH[FMT].filter(t => t.g === g).map(t => g === 'u' ? tr('chMetaU', core(t.mons)) : (t.n || core(t.mons)));
const ACHS = [
  ['win1', '🎉', r => BLOG.some(x => x.w)],
  ['flaw', '💯', r => BLOG.some(x => x.w && x.k >= x.n)],
  ['fast', '⚡', r => BLOG.some(x => x.w && x.t <= 3)],
  ['hard', '🐉', r => BLOG.some(x => x.w && x.hard)],
  ['allu', '🗺️', () => { const N = metaNames('u'); return N.length && N.every(n => (BEAT[FMT] || []).includes(n)); }, () => [metaNames('u').filter(n => (BEAT[FMT] || []).includes(n)).length, metaNames('u').length]],
  ['allx', '🌍', () => { const N = metaNames('x'); return N.length && N.every(n => (BEAT[FMT] || []).includes(n)); }, () => [metaNames('x').filter(n => (BEAT[FMT] || []).includes(n)).length, metaNames('x').length]],
  ['rk2', '🔵', () => LADR.pts >= 100], ['rk3', '🟡', () => LADR.pts >= 250], ['rk4', '🟣', () => LADR.pts >= 500],
  ['st5', '🔥', () => LAD && LAD.best >= 5],
  ['lad', '🏁', () => LAD && LAD.i >= LAD.order.length && LAD.order.length > 0],
  ['ladh', '💀', () => LAD && LAD.hard && LAD.i >= LAD.order.length && LAD.w > LAD.l],
  ['day', '📅', () => Object.values(DLY).some(d => d.w)], ['day7', '📆', () => dayStreak() >= 7], ['wk', '🗓️', () => Object.values(WKC).some(d => d.w)],
  ['share', '🔗', () => !!ACH.share]
];
function achCheck() { for (const [id, , ok] of ACHS) if (!ACH[id] && ok()) { ACH[id] = today(); NEWACH.push(id); } LS.s('ach', ACH); }
const achGive = id => { if (!ACH[id]) { ACH[id] = today(); NEWACH.push(id); LS.s('ach', ACH); } };
function achH() {
  const n = ACHS.filter(([id]) => ACH[id]).length;
  return `<details class="c ach"><summary><b>🏅 ${E(tr('chAchT'))} (${n}/${ACHS.length})</b></summary><ul class="cl">${ACHS.map(([id, ic, , pr]) => { const on = !!ACH[id], p = !on && pr ? pr() : null; return `<li class="${on ? '' : 'mu'}">${on ? ic : '🔒'} <b>${E(tr('chAc_' + id))}</b><br><small>${E(tr('chAcD_' + id))}${p && p[1] ? ` · ${p[0]}/${p[1]}` : ''}</small></li>`; }).join('')}</ul><div class="bar"><button data-c="achimg" class="sm">📸 ${E(tr('chAchImg'))}</button></div><p class="mu sm" id="caim" role="status"></p></details>`;
}
const newAchH = () => { if (!NEWACH.length) return ''; const L = NEWACH; return `<div class="adv"><p class="sm">${L.map(id => `🏅 <b>${E(tr('chAchNew', tr('chAc_' + id)))}</b>`).join('<br>')}</p></div>`; };

/* a picture of your badges, rank and record to share */
async function achImg() {
  const W = 1080, rows = Math.ceil(ACHS.length / 2), H = 430 + rows * 106 + 110, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const dark = (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : '')) === 'dark', bg = dark ? '#16181d' : '#f6f4ee', card = dark ? '#22252c' : '#ffffff', tx = dark ? '#eceae4' : '#1d1f24', mu = dark ? '#9a9ca3' : '#6b6d72', ac = '#2b62d9';
  const F = (sz, b) => `${b ? '700 ' : ''}${sz}px system-ui, "Noto Color Emoji", sans-serif`, fit = (t, w) => { while (x.measureText(t).width > w && t.length > 4) t = t.slice(0, -2) + '…'; return t; };
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.fillStyle = ac; x.fillRect(0, 0, W, 14);
  x.fillStyle = tx; x.font = F(58, 1); x.fillText('🏅 ' + tr('chAchImgT'), 64, 120);
  const L = BLOG.filter(r => r.f === FMT), w = L.filter(r => r.w).length, rk = rankOf(LADR.pts), n = ACHS.filter(([id]) => ACH[id]).length;
  x.font = F(36); x.fillStyle = mu; x.fillText(fit(tr('chTitle'), W - 128), 64, 176);
  x.fillStyle = tx; x.font = F(40, 1);
  x.fillText(`${rk[1]} ${tr(rk[2])} · ${tr('chRkPts', LADR.pts)}`, 64, 260);
  if (L.length) x.fillText('⚔️ ' + tr('chStAll', w, L.length - w, Math.round(w / L.length * 100) + '%'), 64, 320);
  x.fillText(`🏅 ${n}/${ACHS.length}` + ' · ' + (FMT === 'd' ? tr('chFmtD') : tr('chFmtS')).split(/[(（]/)[0].trim(), 64, 380);
  const cols = 2, cw = (W - 64 * 2 - 24) / cols, chh = 92, y0 = 430;
  ACHS.forEach(([id, ic], j) => {
    const on = !!ACH[id], cx = 64 + (j % cols) * (cw + 24), cy = y0 + Math.floor(j / cols) * (chh + 14);
    x.globalAlpha = on ? 1 : 0.45; x.fillStyle = card; x.beginPath(); x.roundRect ? x.roundRect(cx, cy, cw, chh, 18) : x.rect(cx, cy, cw, chh); x.fill();
    x.font = F(42); x.fillStyle = tx; x.fillText(on ? ic : '🔒', cx + 20, cy + 62);
    x.font = F(32, on); x.fillText(fit(tr('chAc_' + id), cw - 110), cx + 90, cy + 58);
  });
  x.globalAlpha = 1; x.font = F(30); x.fillStyle = mu; x.fillText(location.host + location.pathname, 64, H - 48);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), m = $('#caim'); if (!blob) return;
  const file = new File([blob], 'champions-badges.png', {type:'image/png'});
  try { if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], title:tr('chAchImgT')}); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  if (m) m.textContent = tr('chAchSaved');
}

/* win rate over time: the share of wins in your last 10 battles, after each battle (oldest left) */
function winChart(L) {
  const R = L.slice(0, 100).reverse(); if (R.length < 5) return '';
  const P = R.map((r, i) => { const a = R.slice(Math.max(0, i - 9), i + 1); return Math.round(a.filter(x => x.w).length / a.length * 100); });
  const W = 320, H = 130, l = 30, r = 8, t = 8, b = 20, X = i => l + (R.length < 2 ? 0 : i / (R.length - 1) * (W - l - r)), Y = v => t + (100 - v) / 100 * (H - t - b);
  const grid = [0, 50, 100].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" class="wcg${v === 50 ? ' m' : ''}"/><text x="${l - 4}" y="${Y(v) + 4}" class="wct" text-anchor="end">${v}%</text>`).join('');
  const d = P.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(''), last = P.length - 1;
  return `<h3>${E(tr('chStCh'))}</h3><div class="wch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(tr('chStChA', P[0], P[last], R.length))}" data-wc="${E(JSON.stringify(P))}">${grid}<text x="${l}" y="${H - 4}" class="wct">1</text><text x="${W - r}" y="${H - 4}" class="wct" text-anchor="end">${R.length}</text><path d="${d}" class="wcl"/><circle cx="${X(last)}" cy="${Y(P[last])}" r="4" class="wcd"/><g class="wcx" hidden><line y1="${t}" y2="${H - b}" class="wcg"/><circle r="4" class="wcd"/></g></svg><p class="sm wctip" aria-live="polite">${E(tr('chStTip', R.length, P[last] + '%'))}</p></div>
<details class="sm"><summary>${E(tr('chStTbl'))}</summary><table class="mstt"><thead><tr><th>#</th><th></th><th>${E(tr('chStW'))}</th></tr></thead><tbody>${P.map((v, i) => `<tr><th>${i + 1}</th><td>${R[i].w ? '✅' : '❌'}</td><td>${v}%</td></tr>`).reverse().join('')}</tbody></table></details>`;
}
function wcMove(e) {
  const sv = e.target.closest && e.target.closest('svg[data-wc]'); if (!sv) return;
  const P = JSON.parse(sv.dataset.wc), bx = sv.getBoundingClientRect(), W = 320, H = 130, l = 30, r = 8, t = 8, b = 20;
  const vx = (e.clientX - bx.left) / bx.width * W, i = Math.max(0, Math.min(P.length - 1, Math.round((vx - l) / (W - l - r) * (P.length - 1))));
  const cx = l + (P.length < 2 ? 0 : i / (P.length - 1) * (W - l - r)), cy = t + (100 - P[i]) / 100 * (H - t - b), g = sv.querySelector('.wcx');
  g.hidden = false; g.querySelector('line').setAttribute('x1', cx); g.querySelector('line').setAttribute('x2', cx); g.querySelector('circle').setAttribute('cx', cx); g.querySelector('circle').setAttribute('cy', cy);
  const tp = sv.parentNode.querySelector('.wctip'); if (tp) tp.textContent = tr('chStTip', i + 1, P[i] + '%');
}

/* ---------- my stats: from the battles you played (this format) ---------- */
function statsH() {
  const L = BLOG.filter(r => r.f === FMT); if (!L.length) return '';
  const w = L.filter(r => r.w).length, pc = (a, b) => Math.round(a / b * 100) + '%';
  const P = {}, LD = {}; for (const r of L) { for (const k of r.me) { const x = P[k] || (P[k] = {n:0, w:0, ko:0}); x.n++; x.w += r.w; } for (const [k, v] of r.ko) if (P[k]) P[k].ko += v; if (r.ld.length) { const id = r.ld.slice().sort().join('+'), x = LD[id] || (LD[id] = {ks:r.ld, n:0, w:0}); x.n++; x.w += r.w; } }
  const pl = Object.entries(P).filter(([k]) => BYK.has(k)).sort((a, b) => b[1].n - a[1].n || b[1].w - a[1].w).slice(0, 12), ll = Object.values(LD).filter(x => x.ks.every(k => BYK.has(k))).sort((a, b) => b.n - a.n || b.w - a.w).slice(0, 8);
  const last = L.slice(0, 10).map(r => r.w ? '✅' : '❌').join('');
  return `<details class="c msts"><summary><b>📈 ${E(tr('chStT'))}</b></summary><p class="sm"><b>${E(tr('chStAll', w, L.length - w, pc(w, L.length)))}</b></p><p class="sm">${E(tr('chStLast'))} ${last}</p>${winChart(L)}
<h3>${E(tr('chStMon'))}</h3><table class="mstt"><thead><tr><th></th><th>${E(tr('chStN'))}</th><th>${E(tr('chStW'))}</th><th>KO</th></tr></thead><tbody>${pl.map(([k, x]) => `<tr><th>${E(LP(BYK.get(k).n))}</th><td>${x.n}</td><td>${pc(x.w, x.n)}</td><td>${x.ko}</td></tr>`).join('')}</tbody></table>
<h3>${E(tr('chStLead'))}</h3><table class="mstt"><thead><tr><th></th><th>${E(tr('chStN'))}</th><th>${E(tr('chStW'))}</th></tr></thead><tbody>${ll.map(x => `<tr><th>${E(x.ks.map(k => LP(BYK.get(k).n)).join(' + '))}</th><td>${x.n}</td><td>${pc(x.w, x.n)}</td></tr>`).join('')}</tbody></table>
<div class="bar"><button data-c="stclr" class="sm">✖ ${E(tr('chStClr'))}</button></div></details>`;
}

/* ---------- guided tour: a few steps over the tabs, once on the first visit, again from News ---------- */
let TOURI = -1;
const TSTEPS = [
  {k:'hi'}, {k:'team', tab:'team', sub:'my', el:() => $('#nav [data-c="tab:team"]')}, {k:'meta', tab:'team', sub:'best', el:() => $('#nsub [data-c="go:team:best"]')},
  {k:'dex', tab:'dex', el:() => $('#nav [data-c="tab:dex"]')}, {k:'bat', tab:'battle', el:() => $('#nav [data-c="tab:battle"]')}, {k:'calc', tab:'calc', el:() => $('#nsub [data-c="go:calc:"]')}, {k:'end'}
];
function tourGo(i) {
  if (i < 0 || i >= TSTEPS.length) return tourEnd();
  TOURI = i; const s = TSTEPS[i], root = $('#tour');
  if (s.sub) tsub(s.sub); if (s.tab && (TAB !== s.tab || s.sub)) { TAB = s.tab; LS.s('tab', TAB); show(); }
  root.hidden = false; root.classList.toggle('tw', !s.el);
  const bb = root.querySelector('.tbub'), last = i === TSTEPS.length - 1;
  bb.innerHTML = `<button type="button" class="tx" data-tu="x" aria-label="${E(tr('tuSkip'))}">✕</button><h2>${E(tr('chTu_' + s.k + 'T'))}</h2><p>${E(tr('chTu_' + s.k + 'P'))}</p><div class="tnav"><span class="tdots">${TSTEPS.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span><span class="sp"></span>${i ? `<button type="button" data-tu="b">${E(tr('tuBack'))}</button>` : `<button type="button" class="tsk" data-tu="x">${E(tr('tuSkip'))}</button>`}<button type="button" class="on" data-tu="n">${E(tr(last ? 'tuEnd' : i ? 'tuNext' : 'tuGo'))}</button></div>`;
  const t = s.el && s.el(); if (t && getComputedStyle(t).position !== 'fixed') t.scrollIntoView({block:'center'});
  requestAnimationFrame(tourPos);
}
function tourPos() {
  if (TOURI < 0) return; const s = TSTEPS[TOURI], root = $('#tour'), sp = root.querySelector('.tsp'), bb = root.querySelector('.tbub'), vw = document.documentElement.clientWidth, vh = innerHeight, m = 8, t = s.el && s.el();
  bb.style.maxHeight = (vh - 2 * m) + 'px'; const bw = bb.offsetWidth, bh = bb.offsetHeight;
  if (!t) { sp.style.display = 'none'; bb.style.left = Math.max(m, (vw - bw) / 2) + 'px'; bb.style.top = Math.max(m, (vh - bh) / 2) + 'px'; return; }
  const r = t.getBoundingClientRect(), p = 6, R = {l:Math.max(3, r.left - p), t:Math.max(3, r.top - p), r:Math.min(vw - 3, r.right + p), b:Math.min(vh - 3, r.bottom + p)};
  sp.style.display = ''; Object.assign(sp.style, {left:R.l + 'px', top:R.t + 'px', width:(R.r - R.l) + 'px', height:(R.b - R.t) + 'px'});
  const below = R.b + 12 + bh <= vh - m; bb.style.left = Math.min(Math.max(m, (R.l + R.r) / 2 - bw / 2), vw - bw - m) + 'px'; bb.style.top = (below ? R.b + 12 : Math.max(m, R.t - 12 - bh)) + 'px';
}
function tourEnd() { TOURI = -1; LS.s('tour', 1); const root = $('#tour'); if (root) root.hidden = true; }
function show() {
  try { localStorage.setItem('home:last', JSON.stringify({g: 'ch', p: TAB})); } catch (e) {} homeP();
  document.documentElement.lang = LANG;
  document.title = tr('chTitle'); $('#sub').textContent = G.version; $('#foot').innerHTML = credH(tr, 1, 1); $('#nsub').innerHTML = subH(); $('#nsub').hidden = !$('#nsub').innerHTML; { const x = $('#nsub .on'); if (x) $('#nsub').scrollLeft = Math.max(0, x.offsetLeft - 60); }
  $('#nav').innerHTML = TABS.map(([k, ic, l]) => `<button data-c="tab:${k}" class="${(INTAB[TAB] || TAB) === k ? 'on' : ''}" aria-current="${(INTAB[TAB] || TAB) === k ? 'page' : 'false'}"><i aria-hidden="true">${ic}</i><span>${E(tr(l))}</span></button>`).join('');
  $('#lang').value = LANG; $('#fl').textContent = $('#lang').selectedOptions[0].textContent.split(' ')[0];
  for (const k of ['start', 'team', 'dex', 'calc', 'news', 'mono']) { const el = $('#p-' + k); el.hidden = TAB !== k; }
  $('#sv').hidden = TAB !== 'battle'; $('#p-rv').hidden = TAB !== 'battle'; if (TAB === 'battle' && window.RPLV) $('#p-rv').innerHTML = window.RPLV.html();
  if (TAB === 'start') $('#p-start').innerHTML = startH();
  if (TAB === 'team') $('#p-team').innerHTML = teamH();
  if (TAB === 'dex') $('#p-dex').innerHTML = dexH();
  if (TAB === 'calc') $('#p-calc').innerHTML = calcH();
  if (TAB === 'news') $('#p-news').innerHTML = newsH();
  if (TAB === 'mono') $('#p-mono').innerHTML = MNX ? MNX.html() : '';
  if (TAB === 'battle' && SIMX && !SIMX.live) { pushTeam(); SIMX.render(); }
  if (SIMX && TEAM.length) setTimeout(rateAll, 300);
  if (SIMX && TEAM.length > 3 && (TAB === 'start' || TAB === 'team')) setTimeout(upRun, 600);
}
function rerender(keepFocus) {
  const y = window.scrollY, f = document.activeElement, id = f && f.id, pos = f && f.selectionStart;
  show(); window.scrollTo(0, TOTOP ? 0 : y); TOTOP = 0;
  if (keepFocus && id) { const el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
}
function addMon(k, st) { if (TEAM.length >= 6) return; k = teamK(k); TEAM.push(fromSet(k, st || setOf(k, FMT))); BRING[FMT] = []; save(); }
document.addEventListener('pointermove', wcMove); document.addEventListener('pointerdown', wcMove);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const [q, v, w, x] = b.dataset.c.split(':');
  if ((JOB || (MT && MT.run)) && ['fmt', 'br', 'brbest', 'padd', 'pdel', 'add', 'addset', 'set', 'up', 'del', 'clear', 'imp', 'tload', 'tmeta', 'useopp', 'tmuse', 'tmvs', 'tmct', 'ba', 'mtest', 'tvs', 'mopp', 'edit', 'fixok', 'wiok', 'shload', 'ctr', 'ctgo', 'fix', 'share', 'tsave', 'mrate', 'lnew', 'lgo', 'tload', 'tdel', 'dgo', 'rpgo', 'wgo', 'wnuse', 'wnvs', 'btgo', 'btuse', 'rise', 'riseok', 'ttgo', 'ttuse', 'tpgo', 'tpvs', 'mxgo', 'mxok', 'mk', 'upfix', 'upok'].includes(q)) return;
  if (q.startsWith('rv') && window.RPLV && window.RPLV.click(q, v)) return;
  if (q.startsWith('mn') && MNX && MNX.click(q, v, w)) return;
  if (q.startsWith('vc') && window.VIDC && window.VIDC.click(q, v, w)) return;
  if (q === 'fix') { b.disabled = true; b.textContent = '…'; setTimeout(() => { FIX = fixTeam(); rerender(); }, 30); return; }
  if (q === 'rise') { b.disabled = true; b.textContent = '…'; setTimeout(() => { RISE = fixTeam(+v, risers()); rerender(); }, 30); return; }
  if (q === 'riseok') { if (!RISE || RISE.none || THR.key !== RISE.key) return; FIX = RISE; RISE = null; }
  if (q === 'fixok' || q === 'riseok') { if (!FIX || FIX.none || THR.key !== FIX.key) return; keepTeam(); TEAM[FIX.i] = clone(FIX.t); BRING = {s:[], d:[]}; FIX = null; TOPMSG = tr('chFixDone'); save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
  if (q === 'wiok') { const a = WI.a, n = wiTeam(a); if (n) { TEAM[a] = Object.assign(n, {r:''}); WI = {a:-1, it:null, nat:null}; save(); rerender(); } return; }
  if (q === 'wino') { WI = {a:-1, it:null, nat:null}; rerender(); return; }
  if (q === 'share') { if (!TEAM.length) return; const u = shareUrl(); const done = m => { SHMSG = m; const el = $('#cshm'); if (el) el.textContent = m; setTimeout(() => { SHMSG = ''; }, 100); };
    if (navigator.share) navigator.share({title:tr('chTitle'), text:core(TEAM), url:u}).catch(() => {}); else { try { navigator.clipboard.writeText(u).then(() => done(tr('chShCopied')), () => done(u)); } catch (e) { done(u); } } return; }
  if (q === 'shload') { if (!SHARED) return; FMT = SHARED.f; const kept = loadTeam(SHARED.t); TOPMSG = tr('chShDone') + (kept ? ' ' + tr('chKept') : ''); SHARED = null; clearHash(); save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
  if (q === 'shno') { SHARED = null; clearHash(); rerender(); return; }
  if (q === 'ctr') { const B0 = SIMX._test.B; if (B0 && !B0.quiet && B0.over) { OPP = +v; pushTeam(); SIMX.render(); } findCounter(+v); return; }
  if (q === 'dgo') { const i = dailyOpp(); if (i < 0 || SIMX.live) return; OPP = i; pushTeam(); SIMX.render(); const st = document.querySelector('#sv [data-q="start"]'); if (st) st.click(); return; }
  if (q === 'dshare') { const d = DLY[dKey()], o = oppList()[dailyOpp()]; if (!d || !d.best || !o) return; const txt = tr('chDayTxt', today(), o.n, dailyTx(d), d.w, d.n) + ' ' + location.origin + location.pathname; if (navigator.share) navigator.share({text:txt}).catch(() => {}); else { const say = x => { const m = $('#cdm'); if (m) m.textContent = x; }; try { navigator.clipboard.writeText(txt).then(() => say(tr('chShCopied')), () => say(txt)); } catch (e) { say(txt); } } return; }
  if (q === 'rpshare') { const u = replayUrl(SIMX._test.B ? SIMX._test.B.opp : OPP); if (!u) return; achGive('share'); if (navigator.share) navigator.share({title:tr('chRpT'), url:u}).catch(() => {}); else { const say = x => { const m = $('#crpm'); if (m) m.textContent = x; }; try { navigator.clipboard.writeText(u).then(() => say(tr('chShCopied')), () => say(u)); } catch (e) { say(u); } } return; }
  if (q === 'wgo') { const i = wkOpp(); if (i < 0 || SIMX.live || wkBad().length) return; OPP = i; pushTeam(); SIMX.render(); const st = document.querySelector('#sv [data-q="start"]'); if (st) { WKON = 1; st.click(); } return; }
  if (q === 'achimg') { achImg(); return; }
  if (q === 'rpgo') { playRpl(); return; }
  if (q === 'rpno') { RPLIN = null; clearHash(); SIMX.render(); return; }
  if (q === 'rplx') { rplExit(); return; }
  if (q === 'stclr') { if (b.dataset.sure) { BLOG = BLOG.filter(r => r.f !== FMT); LS.s('blog', BLOG); SIMX.render(); } else { b.dataset.sure = 1; b.textContent = tr('chSure'); } return; }
  if (q === 'tour') { tourGo(0); return; }
  if (q === 'mrate') { rateMine(); return; }
  if (q === 'mrstop') { if (MR) MR.stop = 1; return; }
  if (q === 'lnew') { if (SIMX.live) return; if (v) { b.disabled = true; b.textContent = '…'; } setTimeout(() => { ladStart(!!v); pushTeam(); SIMX.render(); }, 20); return; }
  if (q === 'lgo') { if (!ladOn() || ladCur() < 0) return; OPP = ladCur(); pushTeam(); SIMX.render(); const st = document.querySelector('#sv [data-q="start"]'); if (st) st.click(); return; }
  if (q === 'ctgo') { const c = CTR[ctrId(+v)]; if (!c) return; const kept = loadTeam(c.mons); OPP = +v; MYMSG = tr('chCtrLoaded', c.n) + (kept ? ' ' + tr('chKept') : ''); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); const m = $('#cum'); if (m) m.textContent = MYMSG; return; }
  if (q === 'mtest') { if (SIMX && !SIMX.live && TEAM.length) metaTest(); return; }
  if (q === 'mstop') { if (MT) MT.stop = 1; return; }
  if (q === 'mopp') { OPP = +v; pushTeam(); SIMX.render(); window.scrollTo(0, 0); return; }
  if (q === 'go' || q === 'tab' && v === 'team' && TAB === 'team') { if (RPL && v !== 'battle') { RPL = null; OPP = 0; pushTeam(); } if (v === 'team') tsub(w || 'my'); if (v === 'dex' && w) { DEX = w; DQ = ''; DT = -1; } TAB = v; LS.s('tab', v); show(); window.scrollTo(0, 0); const el = v === 'dex' && w && $('.dexl [data-c="dex:' + w + '"]'); if (el) el.scrollIntoView({block:'center'}); return; }
  if (q === 'tab') { if (RPL && v !== 'battle') { RPL = null; OPP = 0; pushTeam(); } TAB = v; LS.s('tab', v); show(); window.scrollTo(0, 0); return; }
  if (q === 'fmt') { if (SIMX && SIMX.live) return; FMT = v; OPP = 0; save(); if (TAB === 'battle') { pushTeam(); SIMX.render(); } else rerender(); return; }
  if (q === 'br') { const i = +v, cur = bringIx(); const p = cur.indexOf(i); if (p >= 0) cur.splice(p, 1); else { if (cur.length >= N()) cur.shift(); cur.push(i); } BRING[FMT] = cur; save(); pushTeam(); SIMX.render(); return; }
  if (q === 'brbest') { BRING[FMT] = preview().best.slice(); save(); pushTeam(); SIMX.render(); return; }
  if (q === 'padd') { const r = parseText($('#cpt').value), msg = $('#cpm'); if (!r.out.length) { msg.textContent = tr('chPasteBad'); return; } OPPS.push({f:FMT, n:($('#cpn').value || '').trim() || tr('chPasteDef', OPPS.filter(o => o.f === FMT).length + 1), mons:r.out.slice(0, 6)}); OPP = oppList().length - 1; save(); pushTeam(); SIMX.render(); return; }
  if (q === 'pdel') { const o = oppList()[OPP]; if (o && o.own) { const own = OPPS.filter(z => z.f === FMT); OPPS.splice(OPPS.indexOf(own[OPP - ARCH[FMT].length]), 1); OPP = 0; save(); pushTeam(); SIMX.render(); } return; }
  if (q === 'add') { addMon(v); rerender(); const s = $('#cadd'); if (s && w !== 'q') s.focus(); return; }
  if (q === 'addset') { addMon(v, (SETS[v][w] || [])[+x]); rerender(); return; }
  if (q === 'set') { const t = TEAM[+v], st = (SETS[t.k][FMT] || [])[+w]; if (st) { TEAM[+v] = fromSet(t.k, st); save(); rerender(); } return; }
  if (q === 'tcd') { OPEN.has(v) ? OPEN.delete(v) : OPEN.add(v); if (!OPEN.has(v) && EDIT >= 0 && TEAM[EDIT] && TEAM[EDIT].k === v) EDIT = -1; rerender(); return; }
  if (q === 'mk' && MNY >= 0 && MNX && !TEAM.length && MNX.best()) { OPEN.clear(); rerender(); window.scrollTo(0, 0); return; }
  if (q === 'mk') { const had = TEAM.length; if (had) { TEAM = buildAround(null, TEAM); BRING = {s:[], d:[]}; save(); } else { const w = TOTM && TOTM[FMT] && (TOTM[FMT].top3 || [TOTM[FMT].top])[0], o = w && oppList().find(x => x.id === w.id); loadTeam(o ? o.mons : buildAround(USE[FMT].top[0][0])); }
    OPEN.clear(); rerender(); window.scrollTo(0, 0); return; }
  if (q === 'tfight') { TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
  if (q === 'edit') { EDIT = EDIT === +v ? -1 : +v; rerender(); return; }
  if (q === 'up') { const i = +v; [TEAM[i - 1], TEAM[i]] = [TEAM[i], TEAM[i - 1]]; BRING[FMT] = []; save(); rerender(); return; }
  if (q === 'del') { TEAM.splice(+v, 1); EDIT = -1; BRING = {s:[], d:[]}; save(); rerender(); return; }
  if (q === 'clear') { if (b.dataset.sure) { TEAM = []; BRING = {s:[], d:[]}; save(); rerender(); } else { b.dataset.sure = 1; b.textContent = tr('chSure'); } return; }
  if (q === 'imp') { const r = parseText($('#cio').value); if (r.out.length) { TEAM = r.out.slice(0, 6); BRING = {s:[], d:[]}; save(); rerender(); } const m = $('#ciom'); if (m) m.textContent = r.out.length ? tr('chImported', r.out.length) + (r.bad.length ? ' ' + tr('chNotFound', r.bad.join(', ')) : '') : tr('chPasteBad'); return; }
  if (q === 'copy') { const t = $('#cio'); const ok = () => { const m = $('#ciom'); if (m) m.textContent = tr('chCopied'); }, old = () => { t.select(); if (document.execCommand('copy')) ok(); }; t.select(); try { navigator.clipboard.writeText(t.value).then(ok, old); } catch (e) { old(); } return; }
  if (q === 'wnf') { WNF = WNF.includes(v) ? WNF.filter(k => k !== v) : WNF.concat(v).slice(0, 3); WNQ = ''; WNN = 8; const i = $('#cwnq'); if (i) i.value = ''; winDraw(); return; }
  if (q === 'wnv') { WNV = +v; WNN = 8; if (WNV === 2) majLoad(); winDraw(); return; }
  if (q === 'btgo') { btRun(v); return; }
  if (q === 'btstop') { if (BT) BT.stop = 1; return; }
  if (q === 'btuse') { const t = winGet(v), r = t && BTO[btId(t)]; if (!r || JOB || (SIMX && SIMX.live)) return; FMT = 'd'; const c = r.L[+w], kept = loadTeam(c.mons), n = t.by + ' · ' + t.tour; if (c.S) BRING.d = c.S.slice(); OPPS = OPPS.filter(o => !o.w); OPPS.push({f:'d', w:1, n, a:t.by, t:[t.pl, t.n, t.date, t.tour, t.rec], mons:clone(t.mons)}); OPP = oppList().findIndex(o => o.w); MYMSG = tr('chCtrLoaded', c.n) + (kept ? ' ' + tr('chKept') : ''); save(); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); const m = $('#cum'); if (m) m.textContent = MYMSG; return; }
  if (q === 'wnfav') { const t = winGet(v); if (!t) return; const i = favIx(t); if (i >= 0) FAVS.splice(i, 1); else FAVS = [clone(t)].concat(FAVS).slice(0, 60); LS.s('favs', FAVS); winDraw(); return; }
  if (q === 'ttgo') { ttRun(); return; }
  if (q === 'tpgo') { tpRun(); return; }
  if (q === 'tpstop') { if (TPR) TPR.stop = 1; return; }
  if (q === 'tpvs') { const r = tpMine(), z = r && r.L[+v], y = z && tpTypes().find(y => y.id === z.id); if (!y || (SIMX && SIMX.live)) return; const t = y.t, n = t.by ? t.by + ' · ' + t.tour : t.mons.slice(0, 2).map(m => LP(BYK.get(m.k).n)).join(' + '); BRING[FMT] = z.S.slice(); OPPS = OPPS.filter(o => !o.w); OPPS.push(Object.assign({f:FMT, w:1, n, mons:clone(t.mons)}, t.by ? {a:t.by, t:[t.pl, t.n, t.date, t.tour, t.rec]} : {})); OPP = oppList().findIndex(o => o.w); save(); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
  if (q === 'mxgo') { mxRun(+v); return; }
  if (q === 'upfix') { upFix(v); return; }
  if (q === 'upstop') { if (UPR) UPR.stop = 1; return; }
  if (q === 'upno') { UPH[FMT + v] = USRC.date || ''; LS.s('uph', UPH); rerender(); return; }
  if (q === 'upok') { const x = UPO && UPO.key === upKey() && UPO.L[+v]; if (!x || JOB) return; keepTeam(); TEAM[x.i] = clone(x.t); BRING = {s:[], d:[]}; UPO = null; TOPMSG = tr('chFixDone'); save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
  if (q === 'mxstop') { if (MXR) MXR.stop = 1; return; }
  if (q === 'mxok') { const x = MXO && MXO.key === tpKey() && MXO.L[+v]; if (!x || JOB) return; keepTeam(); TEAM[x.i] = clone(x.t); BRING = {s:[], d:[]}; MXO = null; TOPMSG = tr('chFixDone'); save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
  if (q === 'swgo') { swRun(); return; }
  if (q === 'swstop') { if (SWT) SWT.stop = 1; return; }
  if (q === 'swok') { const r = swMine(), x = r && r.L[+v]; if (!x) return; keepTeam(); TEAM[x.i] = clone(x.t); BRING = {s:[], d:[]}; SWO = null; TOPMSG = tr('chFixDone'); save(); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
  if (q === 'ttuse') { const r = ttMine(); if (!r || !r.plan) return; BRING.d = r.plan.slice(); save(); pushTeam(); SIMX.render(); ttDraw(); return; }
  if (q === 'ttstop') { if (TTR) TTR.stop = 1; return; }
  if (q === 'wnmore') { WNN += 12; winDraw(); return; }
  if (q === 'wngo') { WNF = v.split('+').filter(k => BYK.has(k)); WNV = 0; WNQ = ''; WNN = 8; WNO = 1; TAB = 'team'; tsub('best'); LS.s('tab', TAB); show(); winLoad(); const el = $('#cwn'); if (el) el.scrollIntoView({block:'start'}); return; }
  if (q === 'wnuse' || q === 'wnvs') { const t = winGet(v); if (!t || (SIMX && SIMX.live)) return; const n = t.by + ' · ' + t.tour; FMT = 'd';
    if (q === 'wnuse') { const kept = loadTeam(t.mons); OPP = 0; TOPMSG = tr('chLoaded', n) + (kept ? ' ' + tr('chKept') : ''); rerender(); TOPMSG = ''; window.scrollTo(0, 0); return; }
    OPPS = OPPS.filter(o => !o.w); OPPS.push({f:'d', w:1, n, a:t.by, t:[t.pl, t.n, t.date, t.tour, t.rec], mons:clone(t.mons)}); OPP = oppList().findIndex(o => o.w); save(); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
  if (q === 'chw') { CHW = +v; rerender(); return; }
  if (q === 'chg') { DEX = v; DQ = ''; DT = -1; rerender(); const el = $('.dexl [data-c="dex:' + v + '"]'); if (el) el.scrollIntoView({block:'start'}); return; }
  if (q === 'dex') { DEX = DEX === v ? null : v; rerender(); return; }
  if (q === 'dt') { DT = +v; rerender(); return; }
  if (q === 'ca') { CALC.a = +v; WI = {a:-1, it:null, nat:null}; rerender(); return; }
  if (q === 'cd') { CALC.d = v; CALC.j = 0; rerender(); return; }
  if (q === 'cj') { CALC.j = +v; rerender(); return; }
  if (q === 'co') { if (v === 'hh' || v === 'int') CO[v] ^= +w; else if (v === 'spread') CO.spread = CO.spread ? 0 : 1; else CO[v] = CO[v] === (w || '') ? '' : (w || ''); LS.s('copt', CO); rerender(); return; }
  if (q === 'spt') { if (v === 'tw') SPT.tw ^= +w; else SPT[v] = SPT[v] ? 0 : 1; LS.s('spt', SPT); rerender(); return; }
  if (q === 'dsort') { DS = v; LS.s('dsort', v); rerender(); return; }
  if (q === 'tsave') { if (!TEAM.length) return; const n = ($('#csn').value || '').trim() || core(TEAM); SAVED.unshift({n, t:clone(TEAM)}); SAVED = SAVED.slice(0, 30); MYMSG = tr('chSaved', n); save(); rerender(); return; }
  if (q === 'tload') { const o = SAVED[+v]; if (!o) return; const t = clone(o.t); const kept = loadTeam(t); MYMSG = tr('chLoaded', o.n) + (kept ? ' ' + tr('chKept') : ''); save(); rerender(); return; }
  if (q === 'tdel') { if (b.dataset.sure) { SAVED.splice(+v, 1); MYMSG = ''; save(); rerender(); } else { b.dataset.sure = 1; b.textContent = tr('chSure'); } return; }
  if (q === 'tmeta' || q === 'useopp') { const o = oppList()[q === 'useopp' ? OPP : +v]; if (!o) return; const kept = loadTeam(o.mons); MYMSG = tr('chLoaded', o.n) + (kept ? ' ' + tr('chKept') : ''); if (q === 'useopp') { pushTeam(); SIMX.render(); const m = $('#cum'); if (m) m.textContent = MYMSG; } else rerender(); return; }
  if (q === 'tmuse' || q === 'tmvs') { if (SIMX && SIMX.live) return; const [f, i] = v.split('|'); if (!/^[ds]$/.test(f)) return; FMT = f; OPP = 0; const o = oppList()[+i]; if (!o) { rerender(); return; }
    if (q === 'tmvs') { OPP = +i; save(); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
    const kept = loadTeam(o.mons); MYMSG = tr('chLoaded', o.n) + (kept ? ' ' + tr('chKept') : ''); save(); rerender(); window.scrollTo(0, 0); return; }
  if (q === 'tmct') { if (SIMX && SIMX.live) return; const [f, i, j] = v.split('|'); if (!/^[ds]$/.test(f)) return; FMT = f; const L = oppList(), o = L[+i]; if (!o || !L[+j]) { rerender(); return; }
    loadTeam(o.mons); OPP = +j; save(); TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
  if (q === 'tvs') { OPP = +v; TAB = 'battle'; LS.s('tab', TAB); show(); window.scrollTo(0, 0); return; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'cadd') addResults(t.value);
  else if (t.id === 'cdd') calcResults(t.value);
  else if (t.id === 'cwnq') { WNQ = t.value; const r = $('#cwnr'); if (r) r.innerHTML = winRes(); }
  else if (t.id === 'cdq') { DQ = t.value; rerender(1); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'cmje') { MJE = e.target.value; WNN = 8; winDraw(); return; }
  const t = e.target;
  if (t.id === 'lang') { LANG = t.value; LS.s('lang', LANG); LX.load(LANG).then(loadNames).then(() => { DEX = DEX; MONS.forEach(m => m.L = null); show(); }); return; }
  if ((JOB || (MT && MT.run)) && (t.id === 'cop' || t.dataset.e)) return;
  if (t.id === 'mtl') { MTLD = t.checked ? 1 : 0; LS.s('mtl', MTLD); return; }
  if (t.id === 'wit' || t.id === 'wnat') { const a = Math.min(CALC.a, TEAM.length - 1); if (WI.a !== a) WI = {a, it:null, nat:null}; if (t.id === 'wit') WI.it = t.value === TEAM[a].it ? null : t.value; else WI.nat = t.value === TEAM[a].nat ? null : t.value; rerender(); return; }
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
  $('#lang').innerHTML = LANGS.map(l => `<option value="${l}">${{en:'🇬🇧 English', de:'🇩🇪 Deutsch', fr:'🇫🇷 Français', es:'🇪🇸 Español', it:'🇮🇹 Italiano', pt:'🇧🇷 Português (Brasil)', 'pt-PT':'🇵🇹 Português (Portugal)', fil:'🇵🇭 Filipino', ja:'🇯🇵 日本語', ...LX.names}[l]}</option>`).join('');
  const [d, s] = await Promise.all([fetch(G.files.data).then(r => r.json()), fetch(G.files.sets).then(r => r.json()), fetch('people.json').then(r => r.ok ? r.json() : null).then(j => { PPL = j; }).catch(() => {}), fetch('pics.json').then(r => r.ok ? r.json() : null).then(j => { PICS = j; }).catch(() => {}), loadNames()]);
  TY = d.types; TC = d.colours; TY.forEach((x, i) => TI[x] = i); MS = d.megastones; ITEMS = d.items;
  EF = TY.map(a => TY.map(x => CHART[a][0].includes(x) ? 2 : CHART[a][1].includes(x) ? .5 : CHART[a][2].includes(x) ? 0 : 1));
  for (const [id, v] of Object.entries(d.moves)) { MV[id] = {id:+id, n:v[0], t:v[1], c:v[2], p:v[3], a:v[4], pp:v[5], tg:v[6], k:norm(v[0])}; MVN[norm(v[0])] = +id; }
  for (const [id, v] of Object.entries(d.abilities)) { AB[id] = {id:+id, n:v[0], d:v[1]}; ABN[norm(v[0])] = AB[id]; }
  for (const r of d.mons) { const m = {k:r[0], n:r[1], d:r[2], t:r[3], s:r[4], a:r[5], h:r[6], tag:r[7], raw:r[8], av:0, nfe:false, leg:false, pid:r[13], sd:r[14], hb:(d.base || {})[r[0]]}; m.bst = m.s.reduce((a, b) => a + b, 0); MONS.push(m); BYK.set(m.k, m); SDN.set(norm(m.sd), m); }
  SETS = s.sets; ARCH = s.teams; if (s.usage) USE = s.usage; USRC = s.usageSrc || {};
  fetch('totm.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.src === (USRC.date || '')) { TOTM = j; rerender(); } }).catch(() => {});
  TEAM = TEAM.filter(t => BYK.has(t.k)); readShare(); readReplay();
  /* nothing may use the simulator before the move effects are in: matchups would count multi-hit and similar moves wrong, and be kept */
  if (window.SIM) { const S = window.SIM(X); await S.load(); SIMX = window.SIMX = S; }
  const tro = $('#tour'); if (tro) { tro.addEventListener('click', e => { const b = e.target.closest('[data-tu]'); if (!b) return; const k = b.dataset.tu; if (k === 'x') tourEnd(); else if (k === 'n') tourGo(TOURI + 1); else if (k === 'b') tourGo(TOURI - 1); }); addEventListener('resize', () => requestAnimationFrame(tourPos)); addEventListener('scroll', () => requestAnimationFrame(tourPos), {passive:true}); }
  document.body.classList.add("ready"); const st = $("#st"); if (st) st.hidden = true;
  /* an invitation (?room=ABCDE), or the page was loaded again during a battle against another person */
  const sv = window.NET && NET.saved(), rm = window.NET && NET.inv(), pv = SIMX && (rm || sv && sv.g.split("_")[0] === "champ"); if (pv) TAB = "battle"; show(); if (pv) SIMX.pvp(rm);
}
boot().catch(e => { console.error(e); const el = $('#st'); if (el) el.textContent = 'Error: ' + e.message; });
})();
