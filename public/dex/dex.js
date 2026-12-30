/* Living Pokédex: tick all 1,025, see in which main game you get each one. Data: dex.json, n-<language>.json, pics.json (tools/dex/dex.js), texts: tools/dex/i18n.txt.
   Kept on the device only: dx:have (numbers), dx:shiny (the same for shinies), dx:sh (shiny list open), dx:games (ids), dx:fr (a friend's games), dx:frc (their code), dx:gen, dx:flt, dx:quick, dx:hunt (shiny counter, hunt.js) */
'use strict';
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const LS = {g(k, d) { try { const v = localStorage.getItem('dx:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, s(k, v) { try { localStorage.setItem('dx:' + k, JSON.stringify(v)); } catch (e) {} }};
const LN = {en: ['🇬🇧', 'English'], de: ['🇩🇪', 'Deutsch'], fr: ['🇫🇷', 'Français'], es: ['🇪🇸', 'Español'], it: ['🇮🇹', 'Italiano'], pt: ['🇧🇷', 'Português (Brasil)'], 'pt-PT': ['🇵🇹', 'Português (Portugal)'], fil: ['🇵🇭', 'Filipino'], ja: ['🇯🇵', '日本語'], ...LX.X};
const other = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
let LANG = LS.g('lang', null) || other('mg:lang') || other('b2:lang') || LX.nav || navigator.language || 'en'; if (!LN[LANG]) LANG = LN[LANG.split('-')[0]] ? LANG.split('-')[0] : 'en';
const t = (k, ...a) => { let s = (window.I18N[LANG] || {})[k] ?? window.I18N.en[k] ?? k; a.forEach((x, i) => { s = s.split('{' + i + '}').join(x); }); return LANG === 'ko' ? LX.ko(s) : s; };
const num = (n, d = 0) => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG, {maximumFractionDigits: d});
/* what the shared picture part (../bb2/engine/webpics.js) needs from a page */
const G = {id: 'dex', files: {pics: 'pics.json'}, offline: {mb: 0, files: []}}, SPR = {on: false}, BOSS = [], SIMX = null, tab = '', BYK = new Map(), moveOn = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const webOn = k => webHas(k), stR = () => {}, stKeep = () => {}, rmR = () => {}, sprSet = () => {}, LP = n => n, tr = t, pic = () => '', fill = again => document.querySelectorAll('img[data-spr]:not(.bsp)').forEach(i => { if (again || !i.getAttribute('src')) IO.observe(i); }), sprRefresh = () => { fill(true); bigR(); };
const IO = new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { IO.unobserve(x.target); webSet(x.target); } }, {rootMargin: '500px'});
window.cryKey = k => [+k.split('-')[0], WP.d && WP.d.p[k] ? WP.d.p[k][0] : ''];
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });

let D, NM = {}, N, GSET, Q = '', OPEN = new Set(), TT = 0;
const GEN = [151, 251, 386, 493, 649, 721, 809, 905, 1025], REG = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', {en: 'Unova', de: 'Einall', fr: 'Unys', es: 'Teselia', it: 'Unima', ja: 'イッシュ'}, 'Kalos', 'Alola', 'Galar', 'Paldea'], REGX = {ja: 'カントー ジョウト ホウエン シンオウ イッシュ カロス アローラ ガラル パルデア', ko: '관동 성도 호연 신오 하나 칼로스 알로라 가라르 팔데아', zh: '关都 城都 丰缘 神奥 合众 卡洛斯 阿罗拉 伽勒尔 帕底亚', 'zh-TW': '關都 城都 豐緣 神奧 合眾 卡洛斯 阿羅拉 伽勒爾 帕底亞'};
const reg = g => REGX[LANG] ? REGX[LANG].split(' ')[g] : typeof REG[g] === 'string' ? REG[g] : REG[g][LANG] || REG[g].en, genOf = n => GEN.findIndex(x => n <= x);
const NRM = new Set(LS.g('have', [])), SHI = new Set(LS.g('shiny', [])), MINE = new Set(LS.g('games', [])), FR = new Set(LS.g('fr', [])), S = {gen: LS.g('gen', 0), f: LS.g('flt', 'all'), quick: LS.g('quick', 0), sh: LS.g('sh', 0)};
let HAVE = S.sh ? SHI : NRM;   /* the list that is open: normal or shiny */
const nLang = l => NM[l] ? 0 : get(`n-${l}.json`).then(x => { NM[l] = x; });
const games = n => GSET[n] || (GSET[n] = new Set(D.w[n - 1].flatMap(x => x[0]).concat(D.s[n] ? D.s[n][1] : []))), mineI = () => D.g.map((g, i) => i).filter(i => MINE.has(D.g[i])), can = n => mineI().some(i => games(n).has(i));
const gN = i => mgName(D.g[i], LANG), save = () => { LS.s(S.sh ? 'shiny' : 'have', [...HAVE].sort((a, b) => a - b)); };
const toast = s => { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(TT); TT = setTimeout(() => { e.hidden = true; }, 2200); };
const all = () => D.n.map((_, i) => i + 1), inGen = n => !S.gen || genOf(n) === S.gen - 1;
const okF = n => S.f === 'mis' ? !HAVE.has(n) : S.f === 'has' ? HAVE.has(n) : S.f === 'can' ? !HAVE.has(n) && can(n) : true;
const qOk = n => { const q = Q.trim().toLowerCase(); return !q || String(n) === q.replace(/^#?0*/, '') || N.n[n - 1].toLowerCase().includes(q) || D.n[n - 1].toLowerCase().includes(q) || NAMES.hit(D.n[n - 1], Q); };

const cell = n => `<button type="button" class="dxc${HAVE.has(n) ? ' on' : ''}" data-n="${n}" aria-label="${E(N.n[n - 1])}, ${E(t(HAVE.has(n) ? 'dxHave' : 'dxNot'))}"><i>${n}</i><img crossorigin="anonymous" data-spr="${n}-0"${S.sh ? ' data-sh="1"' : ''} alt=""></button>`;
/* boxes of 30 like in the games; with a filter or a search one list */
function gridH() {
  if (S.f !== 'all' || Q.trim()) { const L = all().filter(n => inGen(n) && okF(n) && qOk(n)); return L.length ? `<section class="dxb" style="content-visibility:visible"><h2><span>${num(L.length)}</span></h2><div class="dxg">${L.map(cell).join('')}</div></section>` : `<p class="mu">${E(t(S.f === 'mis' && !Q.trim() ? 'dxDone' : 'dxGone'))}</p>`; }
  let h = ''; GEN.forEach((end, g) => { if (S.gen && S.gen !== g + 1) return; const a = g ? GEN[g - 1] + 1 : 1; for (let s = a, b = 1; s <= end; s += 30, b++) h += boxH(g, b, s, Math.min(s + 29, end)); }); return h;
}
const boxH = (g, b, s, e) => { const L = all().filter(n => n >= s && n <= +e), c = L.filter(n => HAVE.has(n)).length, on = c === L.length; return `<section class="dxb" data-box="${g},${b},${s},${e}"><h2><span>${E(reg(g))} · ${E(t('dxBox', b))} <small>${s}–${e} · ${c}/${L.length}</small></span><button type="button" data-a="box:${s}:${e}" aria-pressed="${on}" aria-label="${E(t('dxBoxT'))}" title="${E(t('dxBoxT'))}">✓</button></h2><div class="dxg">${L.map(cell).join('')}</div></section>`; };
const topH = () => { const L = all().filter(inGen), c = L.filter(n => HAVE.has(n)).length; return `<div class="dxp"><b>${E(t('dxN', num(c), num(L.length)))}</b><span class="mu">${num(Math.floor(c / L.length * 1000) / 10, 1)} %</span></div><div class="dxbar" aria-hidden="true"><i style="width:${c / L.length * 100}%"></i></div>`; };
const seg = (k, v, L) => L.map(([x, l]) => `<button type="button" data-a="${k}:${x}" aria-pressed="${v === x}">${E(l)}</button>`).join('');
const det = (id, ic, title, body) => `<details class="dxo" data-d="${id}"${OPEN.has(id) ? ' open' : ''}><summary>${ic} ${E(title)}</summary>${body}</details>`;
function gamesH() {
  const M = all().filter(n => !HAVE.has(n)), best = D.g.map((g, i) => [i, M.filter(n => games(n).has(i)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), own = best.filter(x => MINE.has(D.g[x[0]])), row = ([i, c]) => `<button type="button" class="dxt" data-a="only:${i}"><span>${E(gN(i))}</span><b>${num(c)}</b></button>`;
  const show = own.length ? own : best.slice(0, 5);
  return `<p class="mu">${E(t('dxMineP'))}</p><div class="dxm">${D.g.map((g, i) => `<button type="button" data-a="mine:${g}" aria-pressed="${MINE.has(g)}"><img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${MGL.find(x => x.id === g).ic}.png" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${E(gN(i))}</button>`).join('')}</div>${show.length ? `<h3>${E(t('dxBest'))}</h3>${show.map(row).join('')}` : ''}`;
}
const bakH = () => `<p class="mu">${E(t('dxBkP'))}</p><p><button type="button" data-a="copy">📋 ${E(t('dxCp'))}</button></p><div class="dxs"><input id="code" placeholder="${E(t('dxPs'))}" aria-label="${E(t('dxPs'))}" autocomplete="off"><button type="button" data-a="load">${E(t('dxLd'))}</button></div>`;
let GO = -1;   /* "only what is missing and in this game" */
/* ---------- trade helper ---------- */
/* games that trade with each other directly; Generation 1 and 2 meet in the Time Capsule (only the first 151) */
const RING = {red: 1, blue: 1, yellow: 1, gold: 2, silver: 2, crystal: 2, ruby: 3, sapphire: 3, emerald: 3, firered: 3, leafgreen: 3, diamond: 4, pearl: 4, platinum: 4, heartgold: 4, soulsilver: 4, black: 5, white: 5, black2: 5, white2: 5, x: 6, y: 6, 'omega-ruby': 6, 'alpha-sapphire': 6, sun: 7, moon: 7, 'ultra-sun': 7, 'ultra-moon': 7, 'lets-go-pikachu': 'lg', 'lets-go-eevee': 'lg', sword: 8, shield: 8, 'brilliant-diamond': 'bd', 'shining-pearl': 'bd', 'legends-arceus': 'la', scarlet: 9, violet: 9, 'legends-za': 'za'};
const HOMEG = new Set(['lg', 8, 'bd', 'la', 9, 'za']);
/* from game a to game b: 0 directly, 1 through Pokémon HOME, 2 only by moving it up through newer games */
const way = (a, b, n) => { const x = RING[a], y = RING[b]; if (x === y) return n > 802 && n < 808 && /^(sun|moon)$/.test(b) ? 2 : 0; if (x + y === 3 && n <= 151) return 0; return HOMEG.has(x) && HOMEG.has(y) ? 1 : 2; };
const ways = (from, to, n) => { let w = 9; for (const a of from) if (games(n).has(D.g.indexOf(a))) for (const b of to) w = Math.min(w, way(a, b, n)); return w; };
function decode0(s) { const m = /DEX1-([\w-]*)/.exec(s || ''); if (!m) return null; try { const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), L = new Set(); for (let i = 0; i < b.length * 8; i++) if (b.charCodeAt(i >> 3) >> (i & 7) & 1) L.add(i + 1); return L; } catch (e) { return null; } }
let FRC = decode0(LS.g('frc', ''));
function tradeH() {
  const chips = `<p class="mu">${E(t('dxTrP'))}</p><div class="dxm">${D.g.map((g, i) => `<button type="button" data-a="fr:${g}" aria-pressed="${FR.has(g)}">${E(gN(i))}</button>`).join('')}</div>${FR.size ? `<div class="dxs"><input id="frc" value="${E(LS.g('frc', ''))}" placeholder="${E(t('dxTrC'))}" aria-label="${E(t('dxTrC'))}" autocomplete="off"><button type="button" data-a="frc">OK</button></div>` : ''}`;
  if (!FR.size || !OPEN.has('tr')) return chips; if (!MINE.size) return chips + `<p>${E(t('dxTrM'))}</p>`;
  const F = [...FR], M = [...MINE], inn = (L, n) => L.some(g => games(n).has(D.g.indexOf(g)));
  const get = all().filter(n => !HAVE.has(n) && !inn(M, n) && inn(F, n)), give = all().filter(n => inn(M, n) && (FRC ? !FRC.has(n) : !inn(F, n)) && (!FRC || !inn(F, n)));
  const part = (id, ti, L, a, b) => { const by = [[], [], []]; for (const n of L) by[Math.min(2, ways(a, b, n))].push(n); return `<h3>${E(t(ti))} <span class="mu">${num(L.length)}</span></h3>` + (L.length ? by.map((l, w) => l.length ? det(id + w, ['🔁', '☁️', '⬆️'][w], `${t('dxW' + w)} (${num(l.length)})`, OPEN.has(id + w) ? `<div class="dxg">${l.map(cell).join('')}</div>` : '') : '').join('') : `<p class="mu">${E(t('dxTrN'))}</p>`); };
  return chips + part('tg', 'dxTrG', get, F, M) + part('tb', 'dxTrB', give, M, F);
}
function draw() {
  if (HUNT.on) return HUNT.draw();
  document.documentElement.lang = LANG; document.title = t('dxT') + ' · Challenge Guides';
  const gens = [[0, t('dxAll')], ...GEN.map((_, i) => [i + 1, reg(i)])], F = [['all', t('dxAll')], ['mis', t('dxMis')], ...(MINE.size ? [['can', t('dxCan')]] : []), ['has', t('dxHaveF')]]; if (S.f === 'can' && !MINE.size) S.f = 'all';
  $('#m').innerHTML = `<div class="dxh">${LOOK.menuB()}<h1>📕 ${E(t('dxT'))}</h1>${window.ASK ? LOOK.askB() : ''}<label class="ib"><span aria-hidden="true">${LN[LANG][0]}</span><select id="lang" aria-label="Language">${Object.entries(LN).map(([k, x]) => `<option value="${k}"${k === LANG ? ' selected' : ''}>${x[0]} ${x[1]}</option>`).join('')}</select></label></div><p class="mu" style="margin:2px 0">${E(t('dxS'))}</p><div class="dxr" role="group">${seg('sh', S.sh, [[0, t('dxNo')], [1, '✨ ' + N.sh]])}${window.TUT ? TUT.btn() : ''}</div>${S.sh ? `<p class="mu sm">${E(t('dxShN'))}</p>` : ''}<div id="top">${topH()}</div>
<button type="button" class="dxo dhgo" data-a="hunt">✨ ${E(t('dhT'))}${HUNT.n() ? ` (${HUNT.n()})` : ''}<span aria-hidden="true">›</span></button>
<div id="dt">${detH()}</div>
<div class="dxr" role="group">${seg('gen', S.gen, gens)}</div><div class="dxr" role="group">${seg('f', S.f, F)}</div><div class="dxs"><input type="search" id="q" value="${E(Q)}" placeholder="🔎 ${E(t('dxQ'))}" aria-label="${E(t('dxQ'))}"><button type="button" data-a="quick" aria-pressed="${!!S.quick}">✓ ${E(t('dxQt'))}</button></div><div id="gr">${gridH()}</div>`;
  foot(); fill();
}
function foot() {
  $('#ft').innerHTML = `${LOOK.credB()}<p>${E(t('dxFt'))}</p><p>${credH(t, 0, 1)}</p><p>${picBtn()}</p>${offBox()}<p>© Nintendo, Creatures, GAME FREAK · <a href="https://github.com/PokeAPI/pokeapi" target="_blank" rel="noopener">PokéAPI</a> · <a href="https://github.com/kwsch/PKHeX" target="_blank" rel="noopener">PKHeX</a> · <a href="https://pokemondb.net" target="_blank" rel="noopener">Pokémon Database</a> · <a href="https://www.serebii.net" target="_blank" rel="noopener">Serebii</a></p>`;
}
const detH = () => det('games', '🎮', t('dxMine') + (MINE.size ? ` (${MINE.size})` : ''), gamesH()) + (S.sh ? '' : det('tr', '🤝', t('dxTr') + (FR.size ? ` (${FR.size})` : ''), tradeH())) + det('bak', '💾', t('dxBk'), (S.sh ? '' : `<p class="mu">${E(t('dxImpP'))}</p><p><button type="button" data-a="imp">📥 ${E(t('dxImp'))}</button></p>`) + bakH());
const grid = () => { $('#gr').innerHTML = gridH(); fill(); }, tops = () => { $('#top').innerHTML = topH(); $('#dt').innerHTML = detH(); };
/* one Pokémon changed: only its box is drawn again, so the list doesn't jump */
function changed(L) { save(); tops(); for (const n of L) document.querySelectorAll(`.dxc[data-n="${n}"]`).forEach(b => { b.classList.toggle('on', HAVE.has(n)); b.setAttribute('aria-label', `${N.n[n - 1]}, ${t(HAVE.has(n) ? 'dxHave' : 'dxNot')}`); }); document.querySelectorAll('[data-box]').forEach(x => { const [, , s, e] = x.dataset.box.split(',').map(Number); if (!L.some(n => n >= s && n <= e)) return; const A = all().filter(n => n >= s && n <= +e), c = A.filter(n => HAVE.has(n)).length; x.querySelector('small').textContent = `${s}–${e} · ${c}/${A.length}`; x.querySelector('h2 button').setAttribute('aria-pressed', c === A.length); }); }
const tick = n => { HAVE.has(n) ? HAVE.delete(n) : HAVE.add(n); changed([n]); };

/* ---------- one Pokémon ---------- */
const wayH = w => { const [, k, a, b, c, f] = w, pk = n => `<button type="button" data-a="open:${n}">`, x = f && f.f ? ` <span class="mu">(${E(N.f[f.f] || f.f)})</span>` : '';
  if (k === 0) return `📍 ${E(N.p[a])}<br><span class="mu">${E(N.m[b])}${c ? ', ' + E(String(c).replace('.', num(1.5, 1)[1])) : ''}</span>${x}`;
  const nm = k === 1 && c ? N.f[c] || c : N.n[a - 1]; return `${pk(a)}${k === 1 ? '⬆️' : '🥚'} ${E(t(k === 1 ? 'dxEv' : 'dxBr', nm))}</button>${k === 1 ? ` <span class="mu">${E(N.e[b])}</span>` : ''}${x}`; };
function waysH(n, inn) { const L = [], sp = D.s[n]; if (sp) { const G2 = sp[1].filter(inn); if (G2.length) L.push(`<li><b>${G2.map(i => E(gN(i))).join(' · ')}</b>${E(t('dxN' + sp[0]))}</li>`); } for (const w of D.w[n - 1]) { const G2 = w[0].filter(inn); if (G2.length) L.push([G2[0], `<li><b>${G2.map(i => E(gN(i))).join(' · ')}</b>${wayH(w)}</li>`]); } return L.sort((a, b) => (Array.isArray(a) ? a[0] : -1) - (Array.isArray(b) ? b[0] : -1)).map(x => Array.isArray(x) ? x[1] : x).join(''); }
function openM(n, keep) {
  const d = $('#dlg'), k = n + '-0', my = MINE.size ? waysH(n, i => MINE.has(D.g[i])) : '', rest = waysH(n, i => !MINE.has(D.g[i])), sp = D.s[n], ev = sp && !sp[1].length ? `<p>${E(t('dxN' + sp[0]))}</p>` : '';
  d.dataset.n = n; d.innerHTML = `<div class="dxd"><button type="button" data-a="open:${n > 1 ? n - 1 : D.n.length}" aria-label="←">‹</button><h2>${E(N.n[n - 1])}<small>#${n} · ${E(reg(genOf(n)))}</small></h2><button type="button" data-a="open:${n < D.n.length ? n + 1 : 1}" aria-label="→">›</button><button type="button" data-a="close" aria-label="${E(t('dxCl'))}">✕</button></div>
<button type="button" class="dxy" data-a="tick:${n}" aria-pressed="${HAVE.has(n)}">${HAVE.has(n) ? '✓' : '☐'} ${E(t('dxHave'))}</button><button type="button" class="dhd" data-a="hOne:${n}">✨ ${E(t('dhOne'))}</button>${WP.d && WP.d.p[k] ? bigMon(k, {n: N.n[n - 1], a: '#b3312c', b: '#3a3f4b'}, {sh: E(N.sh), bk: E(t('bmBk')), cr: E(N.cr.replace('{0}', N.n[n - 1]))}, '') : ''}
${MINE.size ? `<h3>${E(t('dxMine'))}</h3>${my ? `<ul class="dxl">${my}</ul>` : ev || `<p class="mu">${E(t('dxNoM'))}</p>`}${rest ? `<details class="dxo" data-d="oth"${OPEN.has('oth') || !my ? ' open' : ''}><summary>${E(t('dxOth'))}</summary><ul class="dxl">${rest}</ul></details>` : ''}` : `<h3>${E(t('dxGms'))}</h3>${ev || `<ul class="dxl">${rest}</ul>`}`}`;
  if (!d.open) d.showModal(); d.scrollTop = 0; { const b = S.sh && d.querySelector('[data-bm="sh"]'); if (b) { b.setAttribute('aria-pressed', 'true'); b.classList.add('on'); } } bigR(d.querySelector('.bigm') || undefined); fill();
}
/* ---------- backup code, progress of the other guides ---------- */
const bits = H => { const B = new Uint8Array(Math.ceil(D.n.length / 8)); for (const n of H) B[n - 1 >> 3] |= 1 << (n - 1 & 7); let e = B.length; while (e && !B[e - 1]) e--; return btoa(String.fromCharCode(...B.slice(0, e))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const code = () => 'DEX1-' + bits(NRM) + (SHI.size ? '.S-' + bits(SHI) : '') + HUNT.code();
function fromGuides() { const o = new Set(), add = k => { const n = parseInt(k, 10); if (n >= 1 && n <= D.n.length) o.add(n); }, run = R => R && Array.isArray(R.c) && R.c.forEach(x => x && add(x.k)), box = B => Array.isArray(B) && B.forEach(add), J = x => { try { return typeof x === 'string' ? JSON.parse(x) : x; } catch (e) { return null; } };
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), m = /^(?:b2|mg-[\w-]+):(run|box|run@.+)$/.exec(k); if (!m) continue; const v = J(localStorage.getItem(k)); if (m[1] === 'run') run(v); else if (m[1] === 'box') box(v); else if (v) { run(J(v.run)); box(J(v.box)); } } return o; }
const A = {
  gen(x) { S.gen = +x; LS.s('gen', S.gen); draw(); }, f(x) { S.f = x; LS.s('flt', x); draw(); }, quick() { S.quick = S.quick ? 0 : 1; LS.s('quick', S.quick); $('[data-a=quick]').setAttribute('aria-pressed', !!S.quick); },
  box(s, e) { const L = all().filter(n => n >= s && n <= +e), on = L.every(n => HAVE.has(n)); L.forEach(n => on ? HAVE.delete(n) : HAVE.add(n)); changed(L); },
  mine(g) { MINE.has(g) ? MINE.delete(g) : MINE.add(g); LS.s('games', [...MINE]); const y = scrollY; draw(); scrollTo(0, y); },
  only(i) { const g = D.g[i]; if (!MINE.has(g)) { MINE.add(g); LS.s('games', [...MINE]); } S.f = 'can'; LS.s('flt', 'can'); draw(); $('#gr').scrollIntoView({block: 'start'}); },
  open(n) { openM(+n); }, close() { $('#dlg').close(); },
  tick(n) { tick(+n); const b = $('.dxy'); b.setAttribute('aria-pressed', HAVE.has(+n)); b.textContent = (HAVE.has(+n) ? '✓ ' : '☐ ') + t('dxHave'); },
  imp() { const L = [...fromGuides()].filter(n => !HAVE.has(n)); L.forEach(n => HAVE.add(n)); changed(L); if (S.f !== 'all') grid(); toast(t('dxImpN', num(L.length))); },
  async copy() { try { await navigator.clipboard.writeText(code()); toast(t('dxCpd')); } catch (e) { const i = $('#code'); i.value = code(); i.select(); document.execCommand('copy'); toast(t('dxCpd')); } },
  load() { const v = $('#code').value, L = decode0(v), m = /DEX1-[\w-]*\.S-([\w-]*)/.exec(v), H = m && decode0('DEX1-' + m[1]); if (!L) { toast(t('dxBad')); return; } const add = (T, k, L) => { for (const n of L || []) if (n <= D.n.length) T.add(n); LS.s(k, [...T].sort((a, b) => a - b)); }; add(NRM, 'have', L); add(SHI, 'shiny', H); HUNT.load(v); draw(); toast(t('dxN', num(NRM.size), num(D.n.length)) + (H ? ' · ✨ ' + num(SHI.size) : '')); },
  sh(x) { S.sh = +x; LS.s('sh', S.sh); HAVE = S.sh ? SHI : NRM; draw(); },
  fr(g) { FR.has(g) ? FR.delete(g) : FR.add(g); LS.s('fr', [...FR]); tops(); fill(); },
  frc() { const v = $('#frc').value.trim(), L = decode0(v); if (v && !L) { toast(t('dxBad')); return; } FRC = L; LS.s('frc', v); tops(); fill(); }
};
document.addEventListener('click', e => { const c = e.target.closest('.dxc'); if (c) { const n = +c.dataset.n; if (S.quick) tick(n); else openM(n); return; } const b = e.target.closest('[data-a]'); if (b) { const [k, ...a] = b.dataset.a.split(':'); A[k](...a); return; } if (e.target.id === 'dlg') e.target.close(); });
document.addEventListener('toggle', e => { const d = e.target.dataset && e.target.dataset.d; if (d) { const was = OPEN.has(d); e.target.open ? OPEN.add(d) : OPEN.delete(d); if (e.target.open && !was && /^t[rgb]/.test(d)) { tops(); fill(); } } }, true);
document.addEventListener('input', e => { if (e.target.id === 'q') { Q = e.target.value; grid(); } });
document.addEventListener('change', async e => { if (e.target.id !== 'lang') return; LANG = e.target.value; LS.s('lang', LANG); await Promise.all([LX.load(LANG), nLang(LANG)]); N = NM[LANG]; draw(); });
$('#dlg').addEventListener('close', () => { if (S.f !== 'all' && !HUNT.on) grid(); });
(async () => {
  try { [D] = await Promise.all([get('dex.json'), nLang(LANG), new Promise(r => addEventListener('DOMContentLoaded', r, {once: true})).then(() => webBoot())]); GSET = []; N = NM[LANG];
    window.offSet = {g: 'dex', get mb() { return picSrc() === '2' ? 5.5 : 12; }, tr: (k, ...a) => E(t(k, ...a)), num: n => num(n, 1), files: () => ['../', './', 'dex.json', 'pics.json', `n-${LANG}.json`, ...LX.files(LANG)], pics: async () => { if (!WP.d) throw 0; return Object.keys(WP.d.p).map(k => webURLs(k, 0, 0, 0, picSrc() === '2')[0]); }};
    addEventListener('hashchange', () => { const n = +location.hash.slice(1); if (n >= 1 && n <= D.n.length) return openM(n); const d = $('#dlg'); if (d.open && !HUNT.on) d.close(); HUNT.on ? HUNT.show() : draw(); scrollTo(0, 0); });
    HUNT.on ? HUNT.show() : draw(); const n = +location.hash.slice(1); if (n >= 1 && n <= D.n.length) openM(n);
  } catch (e) { $('#m').innerHTML = `<div class="dxh"><a href="../">🏠</a><h1>Living Pokédex</h1></div><p>⚠️ ${E(e.message)}</p>`; throw e; }
})();
