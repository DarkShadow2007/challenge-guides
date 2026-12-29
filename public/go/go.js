/* Pokémon GO guide: page frame, start page, best Pokémon, Pokémon cards, IV check. Data: data.json, l/<league>.json, names-*.json, pics.json (tools/go/). Battles: sim.js, ai.js, go-battle.js · teams: team.js, go-team.js · raids: go-raid.js */
'use strict';
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const LS = {g(k, d) { try { const v = localStorage.getItem('go:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, s(k, v) { try { if (v === null) localStorage.removeItem('go:' + k); else localStorage.setItem('go:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }};
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', ...LX.keys], LN = {en:'🇬🇧 English', de:'🇩🇪 Deutsch', fr:'🇫🇷 Français', es:'🇪🇸 Español', it:'🇮🇹 Italiano', pt:'🇧🇷 Português (BR)', 'pt-PT':'🇵🇹 Português (PT)', fil:'🇵🇭 Filipino', ja:'🇯🇵 日本語', ...LX.names};
let LANG = LS.g('lang', null); if (!LANG) { try { LANG = JSON.parse(localStorage.getItem('b2:lang') || 'null'); } catch (e) {} } if (!LANGS.includes(LANG)) { const n = LX.nav || navigator.language || 'en'; LANG = LANGS.includes(n) ? n : LANGS.find(l => l === n.split('-')[0]) || 'en'; }
const LOC = () => LANG === 'pt' ? 'pt-BR' : LANG, num = (n, d = 0) => n.toLocaleString(LOC(), {maximumFractionDigits:d}), pct = x => num(Math.round(x * 100)) + (LANG === 'fr' || LANG === 'de' || LANG === 'es' ? '\u00a0%' : '%');
const t = (k, ...a) => { let s = (window.I18N[LANG] || {})[k] ?? window.I18N.en[k] ?? k; a.forEach((x, i) => { s = s.split('{' + i + '}').join(x); }); return LANG === 'ko' ? LX.ko(s) : s; };
/* what the shared picture part (../bb2/engine/webpics.js) needs from a guide */
const G = {id:'go', files:{pics:'pics.json'}, offline:{mb:0, files:[]}}, SPR = {on:false}, BOSS = [], SIMX = null, tab = '', BYK = new Map(), moveOn = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const webOn = k => webHas(k), stR = () => {}, stKeep = () => {}, rmR = () => {}, sprSet = () => {}, LP = n => n, tr = t, pic = m => tok(m), sprRefresh = () => { fill(true); bigR(); };
window.cryKey = k => [+k.split('-')[0], typeof WP === 'object' && WP.d && WP.d.p[k] ? WP.d.p[k][0] : ''];   /* cries (../cries.js) */
/* ---------- data ---------- */
let D, MONS, MV, NM = {}, R = [];
const LG = {}, T18 = ['#8a8a7c', '#b8382b', '#7f8fd6', '#96479a', '#b4893a', '#a18e3d', '#83931c', '#67548f', '#6f7f94', '#db6a26', '#3f7fd8', '#4d9a3b', '#c79c10', '#dd4d7d', '#4ba7ab', '#6143d8', '#5a4a40', '#cf6d9c'];
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
const nLang = l => l === 'en' || NM[l] ? 0 : get(`names-${l}.json`).then(n => { NM[l] = n; });
async function league(id) { if (!LG[id]) { const L = await get(`l/${id}.json`); LG[id] = {L, at:new Map(L.map((r, i) => [r[0], i]))}; } return LG[id]; }
const lg = () => { const id = LS.g('lg', 'great'); return D.L.find(x => x.id === id) || D.L[0]; };
/* names */
const lname = (l = lg()) => { const n = (NM[LANG] || {}).l || {}, B = {great:'Great League', ultra:'Ultra League', master:'Master League', little:'Little Cup', mmaster:'Master League: Mega Edition'}; if (l.t) return l.t; if (n[l.id] || LANG === 'en' && B[l.id]) return n[l.id] || B[l.id]; if (l.id === 'mgreat' || l.id === 'multra') return `${n[l.id.slice(1)] || B[l.id.slice(1)]} · ${t('mega')}`; return l.id === 'premier' ? `${n.master || B.master} · Premier` : B[l.id] || l.id; };
const lcp = l => l.cp >= 10000 ? t('noCap') : t('maxCp', num(l.cp));
const pn = i => { const n = MONS[i][1]; return ((NM[LANG] || {}).p || {})[n] || n; };
const nm = x => { const sh = typeof x === 'number' ? x & 1 : x.sh, i = typeof x === 'number' ? x >> 1 : x.i; return pn(i) + (sh ? ` (${t('shadow')})` : ''); };
const mn = x => ((NM[LANG] || {}).m || {})[x] || MV[x].n, tn = i => ((NM[LANG] || {}).t || {})[i] || D.T[i][0].toUpperCase() + D.T[i].slice(1);
const ty = i => `<i class="ty" style="--t:${T18[i]}">${E(tn(i))}</i>`, tys = L => L.map(ty).join('');
const tok = m => `<img src="${teamTok(m)}" alt="">`, tokOf = i => ({n:pn(i), a:T18[MONS[i][3][0]], b:T18[MONS[i][3][1] ?? MONS[i][3][0]]});
/* pictures: <img data-spr>, filled after drawing */
const im = (i, c = '') => urls(i).length ? `<img class="ms ${c}" crossorigin="anonymous" data-spr="${MONS[i][0]}" alt="" loading="lazy" width="48" height="48">` : `<img class="ms ${c}" src="${teamTok(tokOf(i))}" alt="" width="48" height="48">`;
const fill = again => document.querySelectorAll('img[data-spr]:not(.bsp)').forEach(i => { if (again || !i.getAttribute('src')) webSet(i); });
const shd = sh => sh ? `<i class="shd">${E(t('shadow'))}</i>` : '';
const urls = i => webURLs(MONS[i][0]);
/* ---------- a Pokémon the way it is used in a league: {i, sh, iv, f, c} ---------- */
const rowOf = (i, sh, l = lg()) => { const g = LG[l.id]; if (!g) return null; const n = g.at.get(i * 2 + (sh ? 1 : 0)); return n === undefined ? null : g.L[n]; };
const rank = (i, sh, l) => { const g = LG[(l || lg()).id], n = g && g.at.get(i * 2 + (sh ? 1 : 0)); return n === undefined ? 0 : n + 1; };
function setFor(i, sh, l = lg()) { const r = rowOf(i, sh, l); if (r) return GOTEAM.setOf(r); const m = MONS[i], st = x => MV[x].p * (m[3].includes(MV[x].t) ? 1.2 : 1), f = [...m[7]].sort((a, b) => (st(b) + MV[b].g * .9) / MV[b].d - (st(a) + MV[a].g * .9) / MV[a].d)[0], c = [...m[8]].sort((a, b) => st(b) / MV[b].e - st(a) / MV[a].e); return {i, sh:sh ? 1 : 0, f, c:[c[0], c.find(x => MV[x].t !== MV[c[0]].t) ?? c[1]].filter(x => x !== undefined)}; }
const allowed = (i, l = lg()) => { if (l.mg !== 1 && GOTEAM.isMega(i)) return false; const T = MONS[i][3]; if (l.ty && !T.some(x => l.ty.includes(x))) return false; if (l.nt && T.some(x => l.nt.includes(x))) return false; return !MONS[i][10].no && (LG[l.id] ? rank(i, 0, l) + rank(i, 1, l) > 0 || !/premier|little/.test(l.id) : true); };
const cpIv = (i, iv) => GOSIM.cpOf(MONS[i], GOSIM.cpmAt(iv[0]), iv[1], iv[2], iv[3]);
const elite = (i, x) => (MONS[i][10].el || []).includes(x) ? `<b class="el" title="${E(t('elite'))}">★</b>` : '';
/* one attack as a line */
const mvL = (i, x) => { const m = MV[x]; return `<span class="mvl"><i class="dot" style="--t:${T18[m.t]}"></i>${E(mn(x))}${elite(i, x)}</span>`; };
const mvs = (i, s) => `<span class="mvs">${[s.f, ...s.c].map(x => mvL(i, x)).join(' ')}</span>`;
/* ---------- frame ---------- */
const P = {}, A = {}, TABS = [['start', '🏠', 'lkTab'], ['play', '⚔️', 'battle'], ['team', '🧩', 'teamT'], ['rank', '📊', 'best'], ['raid', '👹', 'raids']];
const OF = {start:'start', news:'start', play:'play', team:'team', my:'team', box:'team', rank:'rank', iv:'rank', mon:'rank', cmp:'rank', up:'rank', raid:'raid', boss:'raid', rocket:'raid', rock:'raid'};
const SUB = {team:[['team', '✨', 'find'], ['my', '🧩', 'lkMy'], ['box', '📦', 'box']], rank:[['rank', '📊', 'best'], ['iv', '🔎', 'iv'], ['up', '💰', 'upS']], raid:[['raid', '👹', 'raids'], ['rocket', '🚀', 'rocket']]};
let toastT; const toast = s => { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2200); };
const lgSel = () => `<label class="lgs"><span>${E(lname())}<small>${E(lcp(lg()))}</small></span><i aria-hidden="true">▾</i><select data-lg aria-label="${E(t('league'))}"><optgroup label="${E(t('league'))}">${D.L.filter(l => !l.t).map(o1).join('')}</optgroup><optgroup label="${E(t('cups'))}">${D.L.filter(l => l.t).map(o1).join('')}</optgroup></select></label>`;
const o1 = l => `<option value="${l.id}"${l.id === lg().id ? ' selected' : ''}>${E(lname(l))}${l.cp < 10000 ? ' · ' + num(l.cp) : ''}</option>`;
let shown = '';
async function draw() {
  if (!D) return;
  const h = decodeURIComponent(location.hash.slice(1)).split('/'); R = h[0] && P[h[0]] ? h : ['start']; const key = location.hash;
  document.documentElement.lang = LANG; document.title = 'Pokémon GO · Challenge Guides';
  try { await Promise.all([nLang(LANG), league(lg().id)]); } catch (e) { if (!LG[lg().id]) { $('#m').innerHTML = `<p>${E(t('offline'))}</p>`; return; } }
  if (key !== location.hash || !LG[lg().id]) return; // another league was picked meanwhile: its own draw() follows
  $('#hd').innerHTML = `<a class="hm" href="../" aria-label="Challenge Guides">🏠</a><b class="ttl"><i data-gi="go"></i>Pokémon GO</b><label class="lg"><span aria-hidden="true">${LN[LANG].split(" ")[0]}</span><select data-lang aria-label="Language">${LANGS.map(l => `<option value="${l}"${l === LANG ? ' selected' : ''}>${LN[l]}</option>`).join('')}</select></label>`;
  $('#hd [data-gi]').innerHTML = gicon('go'); const tb = OF[R[0]] || 'start';
  $('#nv').innerHTML = TABS.map(([p, e, k]) => `<a href="#${p}" class="${tb === p ? 'on' : ''}"${tb === p ? ' aria-current="page"' : ''}><b aria-hidden="true">${e}</b>${E(t(k))}</a>`).join('');
  const sub = SUB[tb] && SUB[tb].some(x => x[0] === R[0]) ? `<div class="lkn">${SUB[tb].map(([p, e, k]) => `<a href="#${p}" class="${p === R[0] ? 'on' : ''}"${p === R[0] ? ' aria-current="page"' : ''}>${e} ${E(t(k))}</a>`).join('')}</div>` : '';
  const out = await P[R[0]](...R.slice(1)); if (key !== location.hash) return; if (typeof out === 'string') $('#m').innerHTML = sub + out;
  $('#ft').innerHTML = R[0] === 'start' ? `<p class="cred">${credH((k, ...a) => t(k, ...a), 0, 1)} ${t('credGo', '<a href="https://pvpoke.com/" target="_blank" rel="noopener">PvPoke</a>', '<a href="https://leekduck.com/" target="_blank" rel="noopener">Leek Duck</a>', '<a href="https://github.com/bigfoott/ScrapedDuck" target="_blank" rel="noopener">ScrapedDuck</a>', '<a href="https://github.com/PokeMiners" target="_blank" rel="noopener">PokeMiners</a>')} ${t('dataOf', new Date(D.v).toLocaleDateString(LOC()))}</p>` : '';
  try { localStorage.setItem('home:last', JSON.stringify({g:'go', p:R[0] === 'start' || R[1] === 'go' ? '' : R.join('/')})); } catch (e) {}
  const on = $('.lkn .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 60;
  fill(); if (shown !== key) { scrollTo(0, 0); shown = key; } if (P[R[0]].after) P[R[0]].after(...R.slice(1));
}
const re = () => { const y = scrollY; return draw().then(() => scrollTo(0, y)); };
/* ---------- my team per league, my Pokémon ---------- */
const team = (l = lg()) => LS.g('team-' + l.id, []).filter(x => MONS[x.i]), box = () => LS.g('box', []).filter(x => MONS[x.i]);
const saveTeam = (T, l = lg()) => { LS.s('team-' + l.id, T.slice(0, 3)); LS.s('lastT', l.id); keep(); };
const keep = () => { const l = D.L.find(x => x.id === LS.g('lastT', lg().id)) || lg(); teamKeep('go', team(l).map(x => ({...tokOf(x.i), u:urls(x.i)}))); };
const inBox = (i, sh) => box().some(x => x.i === i && !!x.sh === !!sh);
/* ---------- start ---------- */
P.start = () => {
  const l = lg(), T = team(), b = LS.g('bt', null), L = LG[l.id].L, big = (p, e, a, s, c = '') => `<a class="lkb ${c}" href="#${p}"><em aria-hidden="true">${e}</em><span><b>${E(t(a))}</b><small>${E(s)}</small></span></a>`, sm = (p, e, a, s) => `<a class="lks" href="#${p}"><em aria-hidden="true">${e}</em><span>${E(t(a))}${s ? `<small>${E(s)}</small>` : ''}</span></a>`;
  const row = (e, p, a, s) => `<a class="lkr" href="#${p}"><em aria-hidden="true">${e}</em><span>${E(a)}${s ? `<small>${E(s)}</small>` : ''}</span></a>`, top = L[0], N = NEWS[0], rb = RAID.now();
  const today = [...rb.slice(0, 2).map(x => row('👹', 'boss/' + x.i + (x.sh ? 's' : ''), t('todayR', nm(x)), t('todayRP'))), row('📈', 'mon/' + top[0], t('todayT', nm(top[0])), lname()), row('📰', 'news', t(N[1] + 'T'), t('lkNews') + ' · ' + new Date(N[0]).toLocaleDateString(LOC()))];
  return `<h1 class="lkh">${E(t('lkQ'))}</h1>${lgSel()}${window.ASK ? ASK.bar() : ''}${b && b.S ? `<a class="lkc" href="#play/go"><span><small>${E(t('lkCont'))}</small><b>⚔️ ${E(b.my.map(x => pn(x.i)).join(', '))}</b></span><i aria-hidden="true">▶</i></a>` : ''}<div class="lkg">${big('play', '⚔️', 'lkBat', t('lkBatP2'))}${big('team', '🧩', 'lkTeam', t('teamP'), 'two')}</div>${teamRow(T.map(x => ({...tokOf(x.i), u:urls(x.i)})), t('lkMy'), T.map(x => pn(x.i)).join(', '), 'data-go="my"', 3)}<div class="lkg">${sm('raid', '👹', 'raids', rb[0] ? nm(rb[0]) : '')}${sm('rocket', '🚀', 'rocket')}${sm('rank', '📊', 'best', nm(top[0]))}${sm('iv', '🔎', 'iv')}</div><div class="lkt"><h2>${E(t('lkToday'))}</h2>${today.join('')}</div>${offBox()}<div class="lkpic"><span>${E(t('picL'))}</span>${picBtn()}</div>`;
};
P.start.after = () => { if (!RAID.fresh) RAID.load().then(ok => { if (ok && R[0] === 'start') re(); }); };
const NEWS = [['2026-12-29', 'nw159'], ['2026-12-29', 'nw158'], ['2026-12-29', 'nw157'], ['2026-12-29', 'nw156'], ['2026-12-29', 'nw155'], ['2026-12-29', 'nw154'], ['2026-12-29', 'nw153'], ['2026-12-29', 'nw145'], ['2026-12-28', 'nw142'], ['2026-12-28', 'nw140'], ['2026-12-28', 'nw141'], ['2026-12-28', 'nw138'], ['2026-12-28', 'nw137'], ['2026-12-28', 'nw135'], ['2026-12-28', 'nw133'], ['2026-12-28', 'gw7'], ['2026-12-27', 'nw120'], ['2026-12-26', 'nw119'], ['2026-12-26', 'nw118'], ['2026-12-26', 'gw6'], ['2026-12-26', 'gw5'], ['2026-12-26', 'gw4'], ['2026-12-25', 'gw3'], ['2026-12-25', 'gw2'], ['2026-12-25', 'gw1']];
P.news = () => `<h1>${E(t('lkNews'))}</h1>${NEWS.filter(x => LX.has(LANG, x[1] + 'T')).map(([d, k]) => `<div class="c"><h2>${E(t(k + 'T'))}</h2><p class="mu sm">${new Date(d).toLocaleDateString(LOC())}</p><p>${E(t(k + 'P'))}</p></div>`).join('')}`;
/* ---------- best Pokémon of a league ---------- */
let q = '', qt = -1, qn = 40;
const hitQ = i => { const s = q.trim().toLowerCase(); return !s || pn(i).toLowerCase().includes(s) || MONS[i][1].toLowerCase().includes(s) || NAMES.hit(MONS[i][1], s); };
const rowH = (r, n, href) => { const i = r[0] >> 1, sh = r[0] & 1; return `<a class="rk" href="${href || '#mon/' + r[0]}"><b class="no">${n}</b>${im(i)}<span class="nmx"><b>${E(pn(i))}${shd(sh)}${inBox(i, sh) ? ' <i class="own" title="' + E(t('have')) + '">✔</i>' : ''}</b>${mvs(i, GOTEAM.setOf(r))}</span><span class="sc">${num(r[1], 0)}</span></a>`; };
const listH = () => { const L = LG[lg().id].L, F = L.map((r, n) => [r, n + 1]).filter(([r]) => hitQ(r[0] >> 1) && (qt < 0 || MONS[r[0] >> 1][3].includes(qt))); return F.slice(0, qn).map(([r, n]) => rowH(r, n)).join('') + (F.length > qn ? `<button class="wide" data-a="more">${E(t('more', num(F.length - qn)))}</button>` : F.length ? '' : `<p class="mu">${E(t('none'))}</p>`); };
P.rank = () => { qn = 40; return `<h1>${E(t('best'))}</h1>${lgSel()}<p class="mu sm">${E(t('rankP'))}</p><div class="find"><input type="search" id="q" value="${E(q)}" placeholder="${E(t('search'))}" autocomplete="off"><select id="qt" aria-label="${E(t('type'))}"><option value="-1">${E(t('allT'))}</option>${D.T.map((_, i) => `<option value="${i}"${i === qt ? ' selected' : ''}>${E(tn(i))}</option>`).join('')}</select></div><div id="rl">${listH()}</div>`; };
A.more = () => { qn += 60; $('#rl').innerHTML = listH(); fill(); };
/* ---------- a Pokémon's card: #mon/<number*2 + Shadow> ---------- */
const effs = T => { const U = {}; D.T.forEach((_, a) => { const e = GOSIM.ef(a, T); (U[e > 2 ? 'w2' : e > 1.1 ? 'w' : e < .3 ? 'r3' : e < .5 ? 'r2' : e < .9 ? 'r' : 'n'] = U[e > 2 ? 'w2' : e > 1.1 ? 'w' : e < .3 ? 'r3' : e < .5 ? 'r2' : e < .9 ? 'r' : 'n'] || []).push(a); }); return U; };
const mvRow = (i, x, best) => { const m = MV[x], st = MONS[i][3].includes(m.t) ? 1.2 : 1, B = b => b ? ['atk', 'def'].map((k, n) => b[n] ? `${b[n] > 0 ? '↑' : '↓'}${t(k)}` : '').filter(Boolean).join(' ') : '', fx = [m.bs ? t('fxMe', B(m.bs)) : '', m.bo ? t('fxFoe', B(m.bo)) : ''].filter(Boolean).join(' · '); return `<tr${best ? ' class="bst"' : ''}><td><i class="dot" style="--t:${T18[m.t]}"></i>${E(mn(x))}${elite(i, x)}${fx ? `<small>${E(fx)}${m.bc ? ` (${pct(m.bc)})` : ''}</small>` : ''}</td><td>${num(m.p * st, 1)}</td>${m.d !== undefined ? `<td>${m.g}</td><td>${num(m.d * .5, 1)} s</td>` : `<td>${m.e}</td><td>${num(m.p * st / m.e, 2)}</td>`}</tr>`; };
P.mon = async k => {
  k = +k; const i = k >> 1, sh = k & 1, m = MONS[i]; if (!m) return P.rank(); const l = lg(), r = rowOf(i, sh), s = setFor(i, sh), U = effs(m[3]), n = rank(i, sh), iv = GOSIM.ivDef(i, sh, l.cp), o = m[10], c3 = o.c3;
  const vs = (a, cls) => { let h = ''; for (let j = 0; j < a.length; j += 2) h += `<a class="vs ${cls}" href="#mon/${a[j]}">${im(a[j] >> 1)}<span>${E(nm(a[j]))}</span></a>`; return h; }, tg = [o.lg ? t('leg') : '', o.my ? t('myth') : '', o.mg ? t('mega') : ''].filter(Boolean).map(x => `<span class="tag">${E(x)}</span>`).join('');
  const rk = await Promise.all(D.L.filter(x => !x.t && ['great', 'ultra', 'master', 'little'].includes(x.id)).map(async x => { try { await league(x.id); } catch (e) { return ''; } const z = rank(i, sh, x); return `<button data-a="lgo:${x.id}" class="lgr${x.id === l.id ? ' on' : ''}"><small>${E(lname(x))}</small><b>${z ? '#' + num(z) : '–'}</b></button>`; }));
  BYK.set(m[0], {n:pn(i)});
  return `<h1>${E(pn(i))}${shd(sh)}</h1><p>${tys(m[3])}${tg}</p>${bigMon(m[0], tokOf(i), {sh:E(t('shiny')), bk:E(t('back')), cr:E(t('cry', pn(i)))}, '')}<div class="bar">${o.sh ? `<a class="btn" href="#mon/${k ^ 1}">${sh ? E(t('normal')) : '🟣 ' + E(t('shadow'))}</a>` : ''}<button data-a="own:${k}" class="${inBox(i, sh) ? 'on' : ''}">${inBox(i, sh) ? '✔ ' + E(t('have')) : '📦 ' + E(t('addBox'))}</button><button data-a="toTeam:${k}">➕ ${E(t('toTeam'))}</button><a class="btn" href="#cmp/${k}">⚖️ ${E(t('cmp'))}</a>${GOTEAM.isMega(i) ? '' : `<a class="btn" href="#up/${k}">💰 ${E(t('upT'))}</a>`}</div>
<div class="lgrs">${rk.join('')}</div>
<div class="c">${lgSel()}${r ? `<p class="mu sm">${E(t('scoreP', num(n), num(r[1], 1)))}</p>` : `<p class="mu sm">${E(allowed(i) ? t('notRanked') : t('notAll'))}</p>`}<p>${mvs(i, s)}</p><p>${E(t('ivBest', num(iv[0], 1), `${iv[1]}/${iv[2]}/${iv[3]}`, num(cpIv(i, iv))))}${iv[0] > 40 ? ` <span class="tag no">${E(t('xl'))}</span>` : ''}</p>${r && r[4].length ? `<h3>${E(t('good'))}</h3><div class="vsg">${vs(r[4], 'g')}</div>` : ''}${r && r[5].length ? `<h3>${E(t('badA'))}</h3><div class="vsg">${vs(r[5], 'b')}</div>` : ''}<a class="btn" href="#iv/${k}">🔎 ${E(t('iv'))}</a></div>
<div class="c"><h2>${E(t('weak'))}</h2>${U.w2 ? `<p><b>${E(t('very'))}</b> ${tys(U.w2)}</p>` : ''}${U.w ? `<p>${tys(U.w)}</p>` : ''}<h2>${E(t('resi'))}</h2><p>${tys([...(U.r3 || []), ...(U.r2 || []), ...(U.r || [])]) || '–'}</p></div>
<div class="c"><h2>${E(t('fastA'))}</h2><table><tr><th></th><th>${E(t('dmg'))}</th><th>${E(t('energy'))}</th><th>${E(t('time'))}</th></tr>${m[7].map(x => mvRow(i, x, x === s.f)).join('')}</table><h2>${E(t('chargeA'))}</h2><table><tr><th></th><th>${E(t('dmg'))}</th><th>${E(t('energy'))}</th><th>${E(t('perE'))}</th></tr>${m[8].concat(o.x || []).map(x => mvRow(i, x, s.c.includes(x))).join('')}</table>${o.el ? `<p class="mu sm">★ ${E(t('eliteP'))}</p>` : ''}${c3 ? `<p class="mu sm">${E(t('second', num(c3 * 1000), {10:25, 50:50, 75:75, 100:100}[c3] || '?'))}</p>` : ''}${sh ? `<p class="mu sm">${E(t('shadowP'))}</p>` : ''}</div>`;
};
A.lgo = id => { LS.s('lg', id); re(); };
A.own = k => { k = +k; const B = box(), n = B.findIndex(x => x.i === k >> 1 && !!x.sh === !!(k & 1)); if (n < 0) B.push({i:k >> 1, sh:k & 1}); else B.splice(n, 1); LS.s('box', B); toast(n < 0 ? t('added') : t('removed')); re(); };
A.toTeam = k => { k = +k; const T = team(), i = k >> 1; if (!allowed(i)) return toast(t('notAll')); if (T.some(x => MONS[x.i][2] === MONS[i][2])) return toast(t('twice')); const s = setFor(i, k & 1); if (T.length > 2) { location.hash = '#my/pick/' + k; return; } T.push(s); saveTeam(T); toast(t('added')); location.hash = '#my'; };
/* ---------- two Pokémon side by side: #cmp/<one>/<other> ---------- */
let cq = '';
const cmSug = k => cq.trim() ? pickH(cq, i => `#cmp/${k}/${i * 2}`, 8, i => i !== k >> 1) : [...new Set([...team().map(x => x.i * 2 + (x.sh ? 1 : 0)), ...box().map(x => x.i * 2 + (x.sh ? 1 : 0)), ...LG[lg().id].L.slice(0, 8).map(r => r[0])])].filter(x => x !== k).slice(0, 8).map(x => `<a class="rk" href="#cmp/${k}/${x}">${im(x >> 1)}<span class="nmx"><b>${E(nm(x))}</b></span></a>`).join('');
P.cmp = async (a, b) => {
  a = +a; if (!MONS[a >> 1]) return P.rank(); if (b === undefined || !MONS[+b >> 1] || +b === a) return `<h1>⚖️ ${E(t('cmp'))}</h1><p>${im(a >> 1)} <b>${E(nm(a))}</b></p><p class="mu sm">${E(t('cmpP'))}</p><input type="search" id="cq" value="${E(cq)}" placeholder="${E(t('search'))}" autocomplete="off"><div id="cl">${cmSug(a)}</div>`;
  b = +b; const l = lg(), K = [a, b], S = K.map(k => setFor(k >> 1, k & 1)), I = K.map(k => GOSIM.ivDef(k >> 1, k & 1, l.cp)), ok = K.every(k => allowed(k >> 1)), M = S.map(s => GOSIM.make(s, l.cp)), f = M.map(m => m.F[0]);
  const row = (h, v, s = v, up = 1) => `<tr><th>${E(h)}</th>${v.map((x, i) => `<td class="${x != null && (v[1 - i] == null || (x - v[1 - i]) * up > 0) ? 'cw' : ''}">${s[i]}</td>`).join('')}</tr>`, rk = await Promise.all(D.L.filter(x => !x.t && ['great', 'ultra', 'master'].includes(x.id)).map(async x => { try { await league(x.id); } catch (e) { return ''; } const v = K.map(k => rank(k >> 1, k & 1, x) || null); return row(lname(x), v, v.map(n => n ? '#' + num(n) : '–'), -1); }));
  const Y = RAID.types(), rd = K.map(k => { let q = null; Y.forEach((L, ty) => { const n = L.findIndex(r => r.i === k >> 1 && !!r.sh === !!(k & 1)) + 1; if (n && n <= 30 && (!q || n < q[1])) q = [ty, n]; }); return q; });
  const sh = [0, 1, 2].map(n => GOAI.duel(M[0], M[1], n)), w = v => v > .5 ? 0 : v < .5 ? 1 : -1, top = LG[l.id].L.map(r => r[0]).filter(k => !K.includes(k)).slice(0, 20), T = top.map(k => { const o = GOSIM.make(GOTEAM.setOf(rowOf(k >> 1, k & 1)), l.cp); return M.map(m => (GOAI.duel(m, o, 1) + GOAI.duel(m, o, 0)) / 2); }), n = [0, 1].map(i => T.filter(x => x[i] > .5).length), win = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1;
  return `<h1>⚖️ ${E(t('cmp'))}</h1>${lgSel()}<table class="cmg"><thead><tr><th></th>${K.map((k, i) => `<th><a href="#mon/${k}">${im(k >> 1, 'b')}<br>${E(pn(k >> 1))}${shd(k & 1)}</a><br>${tys(MONS[k >> 1][3])}<br><a class="btn sm" href="#cmp/${K[1 - i]}">${E(t('cmpC'))}</a></th>`).join('')}</tr></thead><tbody>
${row(t('atk'), f.map(x => x.a * (x.sh ? 1.2 : 1)), f.map(x => num(x.a * (x.sh ? 1.2 : 1))))}${row(t('def'), f.map(x => x.d * (x.sh ? .8333 : 1)), f.map(x => num(x.d * (x.sh ? .8333 : 1))))}${row(t('hp'), M.map(m => m.hp), M.map(m => num(m.hp)))}${rk.join('')}${row('👹 Raids', rd.map(x => x ? x[1] : null), rd.map(x => x ? `#${x[1]} ${tn(x[0])}` : '–'), -1)}</tbody></table>
${ok ? '' : `<p class="mu sm">${E(t('notAll'))}</p>`}<div class="c"><h2>⚔️ ${E(t('cmpD'))}</h2>${sh.map((v, n) => `<p>🛡️ ${n}: <b>${w(v) < 0 ? '=' : E(nm(K[w(v)]))}</b></p>`).join('')}</div>
<div class="c"><h2>👑 ${E(t('cmpT', lname(l)))}</h2><p>${E(win < 0 ? t('cmpE', num(n[0]), num(top.length)) : t('cmpW', nm(K[win]), num(n[win]), num(top.length), nm(K[1 - win]), num(n[1 - win])))}</p><details><summary>${E(t('cmpL'))}</summary><table class="cmg"><tbody>${top.map((k, j) => `<tr><th>${im(k >> 1)} ${E(nm(k))}</th>${T[j].map(x => `<td>${x > .5 ? '✅' : x > .4 ? '➖' : '❌'}</td>`).join('')}</tr>`).join('')}</tbody></table></details></div>`;
};
addEventListener('input', e => { if (e.target.id === 'cq') { cq = e.target.value; $('#cl').innerHTML = cmSug(+R[1]); fill(); } });
/* ---------- IV check ---------- */
let iq = '', iv3 = [15, 15, 15];
const RK = new Map(), ranksOf = (i, cp, top) => { const k = i + '/' + cp + '/' + top; if (!RK.has(k)) RK.set(k, GOSIM.ranks(i, cp, top)); return RK.get(k); };
const pickH = (s, href, n = 8, ok = () => true) => { const z = s.trim().toLowerCase(); if (!z) return ''; const X = MONS.map((m, i) => i).filter(i => !MONS[i][10].no && ok(i) && (pn(i).toLowerCase().includes(z) || MONS[i][1].toLowerCase().includes(z) || NAMES.hit(MONS[i][1], z))).sort((a, b) => (pn(b).toLowerCase().startsWith(z) - pn(a).toLowerCase().startsWith(z)) || a - b).slice(0, n); return X.map(i => `<a class="rk" href="${href(i)}">${im(i)}<span class="nmx"><b>${E(pn(i))}</b><span>${tys(MONS[i][3])}</span></span></a>`).join('') || `<p class="mu">${E(t('none'))}</p>`; };
const ivT = i => { const [a, d, h] = iv3, L = [['little', 500], ['great', 1500], ['ultra', 2500], ['master', 10000]]; return L.map(([id, cp]) => { const l = D.L.find(x => x.id === id), X = ranksOf(i, cp, 50), r = X.find(x => x[2] === a && x[3] === d && x[4] === h), n = 1 + X.filter(x => x[5] > r[5] + 1e-6).length, p = r[5] / X[0][5], g = n <= 50 ? 'ok' : n <= 500 ? '' : 'no', c = cpIv(i, [r[1], a, d, h]); return `<div class="ivr"><span><b>${E(lname(l))}</b><small>${E(t('ivLv', num(r[1], 1), num(c)))}${r[1] > 40 ? ' · ' + E(t('xl')) : ''}${cp < 10000 && c < cp * .85 ? ' · ⚠️ ' + E(t('small')) : ''}</small></span><span class="r"><b class="${g}">#${num(n)}</b><small>${pct(p)}</small></span></div>`; }).join(''); };
P.iv = k => { const i = k === undefined ? -1 : +k >> 1, m = MONS[i]; return `<h1>${E(t('iv'))}</h1><p class="mu sm">${E(t('ivP'))}</p><input type="search" id="iq" value="${E(iq)}" placeholder="${E(t('search'))}" autocomplete="off"><div id="il">${pickH(iq, i => '#iv/' + i * 2)}</div>${m ? `<div class="c"><div class="hdm">${im(i, 'b')}<span><h2>${E(pn(i))}</h2>${tys(m[3])}</span></div>${['atk', 'def', 'hp'].map((x, n) => `<label class="sl"><span>${E(t(x))}</span><input type="range" min="0" max="15" value="${iv3[n]}" data-iv="${n}"><b id="ivn${n}">${iv3[n]}</b></label>`).join('')}<div id="ivt">${ivT(i)}</div><p class="mu sm">${E(t('ivWhy'))}</p><button data-a="ivBox:${i}">📦 ${E(t('addBox'))}</button></div>` : ''}`; };
A.ivBox = i => { const B = box().filter(x => !(x.i === +i && !x.sh)); B.push({i:+i, sh:0, iv:iv3.slice()}); LS.s('box', B); toast(t('added')); };
/* ---------- events ---------- */
addEventListener('hashchange', () => { if (window.BATTLE && BATTLE.net) { if (location.hash !== '#play/go') BATTLE.back(); return; } if (window.BATTLE && BATTLE.open && location.hash !== '#play/go') BATTLE.hide(); draw(); });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { location.hash = '#' + g.dataset.go; return; } const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [f, ...a] = b.dataset.a.split(':'); if (A[f] && (LG[lg().id] || !/^(lend|build|fixT|fight|train)/.test(f))) A[f](...a, b); });
document.addEventListener('change', e => { const x = e.target; if (x.matches('[data-lang]')) { LANG = x.value; LS.s('lang', LANG); LX.load(LANG).then(re); } else if (x.matches('[data-lg]')) { LS.s('lg', x.value); re(); } else if (x.id === 'qt') { qt = +x.value; qn = 40; $('#rl').innerHTML = listH(); fill(); } });
document.addEventListener('input', e => { const x = e.target; if (x.id === 'q') { q = x.value; qn = 40; $('#rl').innerHTML = listH(); fill(); } else if (x.id === 'iq') { iq = x.value; $('#il').innerHTML = pickH(iq, i => '#iv/' + i * 2); fill(); } else if (x.dataset.iv) { iv3[+x.dataset.iv] = +x.value; $('#ivn' + x.dataset.iv).textContent = x.value; $('#ivt').innerHTML = ivT(+R[1] >> 1); } });
addEventListener('DOMContentLoaded', async () => {
  try { [D] = await Promise.all([get('data.json'), webBoot()]); } catch (e) { $('#m').innerHTML = `<p>${E(t('offline'))}</p>`; return; }
  GOSIM.init(D); MONS = D.mons; MV = D.mv; MONS.forEach((m, i) => BYK.set(m[0], {n:m[1], i}));
  window.offSet = {g:'go', get mb() { return picSrc() === '2' ? 5.5 : 15; }, tr:(k, ...a) => E(t(k, ...a)), num:n => num(n, 1), files:() => ['../', './', 'data.json', 'pics.json', ...D.L.map(l => `l/${l.id}.json`), ...(LANG === 'en' ? [] : [`names-${LANG}.json`]), ...LX.files(LANG)], pics:async () => { if (!WP.d) throw 0; const K = Object.keys(WP.d.p); return K.map(k => webURLs(k, 0, 0, 0, picSrc() === '2')[0]); }};
  keep(); draw();
});
