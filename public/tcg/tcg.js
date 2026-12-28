/* Pokémon cards guide: the real card game and TCG Pocket. Data: real.json / pocket.json (cards), meta-*.json (tournament decks), names-*.json; made by tools/tcg */
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS = {g(k, d) { try { const v = localStorage.getItem('tcg:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, s(k, v) { try { localStorage.setItem('tcg:' + k, JSON.stringify(v)); return true; } catch (e) { toast(t('full')); return false; } }};
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', ...LX.keys], LN = {en:'🇬🇧 English', de:'🇩🇪 Deutsch', fr:'🇫🇷 Français', es:'🇪🇸 Español', it:'🇮🇹 Italiano', pt:'🇧🇷 Português (BR)', 'pt-PT':'🇵🇹 Português (PT)', fil:'🇵🇭 Filipino', ja:'🇯🇵 日本語', ...LX.names};
let LANG = LS.g('lang', null); if (!LANG) { try { LANG = JSON.parse(localStorage.getItem('b2:lang') || 'null'); } catch (e) {} } if (!LANGS.includes(LANG)) { const n = LX.nav || navigator.language || 'en'; LANG = LANGS.includes(n) ? n : LANGS.find(l => l === n.split('-')[0]) || 'en'; }
const t = (k, ...a) => { const r = T[k]; let s = ((window.I18N || {})[LANG] || {})[k] || (r ? r[LANGS.indexOf(LANG)] || r[0] : k); a.forEach((x, i) => { s = s.split('{' + i + '}').join(x); }); return LANG === 'ko' ? LX.ko(s) : s; };
const RULE = {real: {size: 60, max: 4, hand: 7}, pocket: {size: 20, max: 2, hand: 5}}, GI = {G:'🌿', R:'🔥', W:'💧', L:'⚡', P:'👁', F:'✊', D:'🌙', M:'⚙', N:'🐉', C:'✳', Y:'🧚'};
const D = {}, NM = {}; let G = 'real', R = [], F = {}, B = {};  // G: game, R: route, F: card filters, B: what the page needs to keep between draws
/* ---------- data ---------- */
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
async function load(g) {
  const l = LANG === 'pt-PT' ? 'pt' : LANG;
  await Promise.all([D[g] ? 0 : Promise.all([get(g + '.json'), get('meta-' + g + '.json')]).then(([d, m]) => { D[g] = prep(g, d, m); }), NM[l] || l === 'en' || l === 'fil' ? 0 : get('names-' + l + '.json').then(n => { NM[l] = n; })]);
}
const RANK = {real: r => /^(Common|Uncommon|Rare|Double rare|ACE SPEC Rare|None)$/.test(r) ? 0 : r === 'Promo' ? 1 : 2, pocket: r => /◊/.test(r) ? 0 : r === 'Promo' ? 1 : 2};
function prep(g, d, m) {
  d.nc = d.c.length; d.ns = d.sets.length; d.nf = d.f.length; d.nr = d.r.length; d.ixo = {};  // old sets (pack opener only) are added behind these, see tcg-packs.js
  d.m = m; d.key = d.c.map(c => d.sets[c[0]][0] + '-' + c[1]); d.ix = {}; d.key.forEach((k, i) => { d.ix[k.toUpperCase()] = i; });
  d.pr = d.f.map(() => []); d.c.forEach((c, i) => d.pr[c[2]].push(i));
  d.best = d.pr.map(p => p.length ? p.reduce((a, b) => sc(b) >= sc(a) ? b : a) : -1); function sc(i) { const c = d.c[i]; return (c[4] === '-' ? -10 : 0) - RANK[g](d.r[c[3]] || '') * 3 + i / 1e5; }
  d.byName = {}; d.f.forEach((f, i) => { (d.byName[f[0].toLowerCase()] = d.byName[f[0].toLowerCase()] || []).push(i); });
  d.use = d.f.map(() => []); m.d.forEach((x, i) => x[9].forEach(([k, p, a]) => { const c = d.ix[k.toUpperCase()]; if (c != null) d.use[d.c[c][2]].push([i, p, a]); })); d.pop = d.use.map(u => u.reduce((s, [i, p]) => s + m.d[i][3] * p / 100, 0));
  d.mu = {}; m.m.forEach(([a, b, w, l]) => { (d.mu[a] = d.mu[a] || []).push([b, w, l]); });
  d.f.forEach((f, i) => { if (d.pop[i] && d.pr[i].length > 1) { const n = {}; m.d.forEach(x => x[8].concat(x[10].flatMap(b => b[4])).forEach(([k]) => { const c = d.ix[k.toUpperCase()]; if (c != null && d.c[c][2] === i && d.c[c][4] !== '-') n[c] = (n[c] || 0) + 1; })); const b = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; if (b != null) d.best[i] = +b; } });
  return d;
}
const X = () => D[G], idx = k => X().ix[String(k).toUpperCase()], idA = k => idx(k) ?? X().ixo[String(k).toUpperCase()], fOf = i => X().f[X().c[i][2]], nm = n => (NM[LANG === 'pt-PT' ? 'pt' : LANG] || {})[n] || (X() && X().an && X().an[LANG] || {})[n] || n, setN = s => s[5][LANG === 'pt-PT' ? 'pt' : LANG] || s[1];
const basicE = f => f[1] === 2 && /^Basic /.test(f[0]);
/* ---------- card pictures ---------- */
const PL = {de: 'de', fr: 'fr', es: 'es', it: 'it', pt: 'pt', 'pt-PT': 'pt'};
function url(i, big, en) {
  const d = X(), c = d.c[i], s = d.sets[c[0]]; if (c[4] === '-') return '';
  if (G === 'pocket') return d.img + (c[4] || s[3] + '/' + c[1] + '.webp');
  if (s[6] === 2) return PACKS.urlA(c, s, big, en);
  if (c[4][0] === '!') return 'https://images.pokemontcg.io/' + (big ? c[4].slice(1).replace('.png', '_hires.png') : c[4].slice(1));
  return `https://assets.tcgdex.net/${!en && B.pl !== 'en' && PL[LANG] && !(s[6] && !s[8].includes(PL[LANG])) ? PL[LANG] : 'en'}/${s[3]}/${c[4] || c[1]}/${big ? 'high' : 'low'}.webp`;
}
const noPic = i => { const f = fOf(i); return `<span class="nop">${esc(nm(f[0]))}<small>${f[3] ? f[3] + ' HP ' : ''}${en(f[2])}</small><small>${esc(X().key[i])}</small></span>`; };
// a card: opens the viewer; n = how many, mis = you don't own enough
function K(i, n, o = {}) {
  if (!X().c[i]) return '';  // a card of an old or Asian set whose list isn't loaded yet
  if (!o.own && X().c[i][4] === '-') i = X().best[X().c[i][2]];  // same card, a version that has a picture
  const u = url(i, o.big), a = `<img ${o.now ? '' : 'loading="lazy" '}decoding="async" src="${u}" alt="${esc(nm(fOf(i)[0]))}" data-i="${i}">`;
  const x = (u ? a : noPic(i)) + (n != null ? `<u>${n}</u>` : '');
  return o.flat ? `<span class="k ${o.mis ? 'mis' : ''}">${x}</span>` : `<button class="k ${o.mis ? 'mis' : ''}" data-a="card" data-k="${esc(X().key[i])}" aria-label="${esc(nm(fOf(i)[0]))}${n != null ? ' ×' + n : ''}">${x}</button>`;
}
document.addEventListener('error', e => { // no picture in this language: the English one; none at all: a plain card
  const m = e.target; if (m.tagName !== 'IMG' || m.dataset.i == null) return; const i = +m.dataset.i; if (!X() || !X().c[i]) return; /* the other game was opened meanwhile: this picture is about to go */ const en2 = url(i, /high|hires/.test(m.src), true);
  if (!m.dataset.f && en2 && en2 !== m.src) { m.dataset.f = 1; m.src = en2; } else m.outerHTML = noPic(i);
}, true);
const en = s => [...(s || '')].map(c => `<i class="en en-${c}" title="${esc(t('ty' + c))}">${GI[c] || c}</i>`).join(''), rich = s => esc(s).replace(/\{([GRWLPFDMNCY])\}|\[ ?([GRWLPFDMNCY]) ?\]/g, (_, a, b) => en(a || b));
/* ---------- your collection and decks ---------- */
/* COL = cards added by hand, PUL = cards pulled in the pack opener (count too unless switched off with 'pul'), OWN = both per card, OWNR = by hand only */
let COL = {}, PUL = {}, OWN = {}, OWNR = {}, DK = [];
const loadMine = () => { COL = LS.g('col-' + G, {}); DK = LS.g('decks-' + G, []); own(); }, pulOn = () => LS.g('pul', 1) !== 0, own = () => { PUL = pulOn() ? LS.g('packs-' + G, {}).c || {} : {}; OWN = {}; OWNR = {}; const add = (o, c) => { for (const k in c) { const i = idx(k); if (i != null && c[k] > 0) { const f = X().c[i][2]; o[f] = (o[f] || 0) + c[k]; } } }; add(OWNR, COL); add(OWN, COL); add(OWN, PUL); }, cnt = k => (COL[k] || 0) + (PUL[k] || 0);
const have = f => basicE(X().f[f]) ? 99 : OWN[f] || 0, hasCol = () => Object.keys(OWN).length > 0;
const norm = L => { const o = new Map(); for (const [k, n] of L) { const i = idx(k); if (i != null) { const f = X().c[i][2]; const q = o.get(f); if (q) q[1] += n; else o.set(f, [i, n]); } } return o; };  // list -> per different card: [print, copies]
const lack = L => { let a = 0, z = 0; const mis = []; for (const [f, [i, n]] of norm(L)) { z += n; const h = Math.min(n, have(f)); a += h; if (h < n) mis.push([i, n - h, f]); } return {a, z, mis}; };
const grid = (L, o = {}) => `<div class="cg">${L.map(([k, n]) => { const i = idx(k); if (i == null) return ''; const f = X().c[i][2]; return K(i, n, {mis: hasCol() && have(f) < n}); }).join('')}</div>`;
const pct = (a, b) => Math.round(a / Math.max(1, a + b) * 100), adj = x => (x[4] + 30) / (x[4] + x[5] + 60), dn = x => G === 'pocket' && x[2].length > 1 ? x[2].map(k => nm(fOf(idx(k))[0])).join(' + ') : (() => { const i = idx(x[2][0]), n = i == null ? '' : fOf(i)[0]; return n && (n === x[1] || n === x[1] + ' ex') ? nm(n) : x[1]; })();
const day = s => new Date(s + 'T12:00').toLocaleDateString(LANG, {day: 'numeric', month: 'short'}).replace(/\.$/, '');
/* ---------- draw chances ---------- */
// first hand of h cards always holds a Basic (you draw again until it does); chance to have seen at least one of K copies after n cards
const miss = (N, K, n) => { let p = 1; for (let i = 0; i < n; i++) p *= Math.max(0, N - K - i) / (N - i); return p; };
function chance(N, Bn, K, basic, h, n) { const pb = 1 - miss(N, Bn, h); if (pb <= 0) return 0; const none = miss(N, K, n), both = miss(N, basic ? Bn : Bn + K, h) * miss(N - h, K, n - h); return 1 - (none - both) / pb; }
function odds(L) {
  const M = [...norm(L)], N = M.reduce((s, [, [, n]]) => s + n, 0), Z = RULE[G], isB = f => X().f[f][1] === 0 && X().f[f][4] === 0, Bn = M.reduce((s, [f, [, n]]) => s + (isB(f) ? n : 0), 0); if (N < Z.size || !Bn) return '';
  const nmN = {}; M.forEach(([f, [, n]]) => { const a = X().f[f][0]; nmN[a] = (nmN[a] || 0) + n; });
  const row = ([f, [i, n]]) => `<tr><td>${K(i)}${esc(nm(X().f[f][0]))} <span class="mu">×${n}</span></td>${[Z.hand, Z.hand + 1, Z.hand + 3].map(c => `<td>${Math.round(chance(N, Bn, n, isB(f), Z.hand, c) * 100)}%</td>`).join('')}</tr>`;
  const rows = M.sort((a, b) => X().f[a[0]][1] - X().f[b[0]][1] || b[1][1] - a[1][1]), hd = `<tr><th>${t('card')}</th><th>${t('hand', Z.hand)}</th><th>${t('turn', 1)}</th><th>${t('turn', 3)}</th></tr>`;
  return `<div class="c"><h2>🎲 ${t('odds')}</h2><p class="mu sm">${t('oddsP')}</p><table>${hd}${rows.slice(0, 5).map(row).join('')}</table>${rows.length > 5 ? `<details><summary>${t('allCards')}</summary><table>${hd}${rows.slice(5).map(row).join('')}</table></details>` : ''}${G === 'real' ? `<p class="sm">${t('mull', Math.round(miss(N, Bn, 7) * 100))} ${t('prize')}</p>` : ''}</div>`;
}
/* ---------- pages ---------- */
const P = {};
P.decks = () => {
  const m = X().m, s = B.sort || 'use', q = (B.dq || '').toLowerCase(); let L = m.d.map((x, i) => [x, i]);
  if (q) L = L.filter(([x]) => dn(x).toLowerCase().includes(q) || x[1].toLowerCase().includes(q) || x[9].some(([k]) => { const n = fOf(idx(k))[0]; return n.toLowerCase().includes(q) || nm(n).toLowerCase().includes(q) || NAMES.hit(n, q); }));
  if (s === 'win') L.sort((a, b) => adj(b[0]) - adj(a[0])); if (s === 'rise') L.sort((a, b) => (trend(b[0])?.[1] || 0) - (trend(a[0])?.[1] || 0)); if (s === 'own') L.sort((a, b) => { const x = lack(a[0][8]), y = lack(b[0][8]); return (x.z - x.a) - (y.z - y.a); });
  const mx = m.d[0][3];
  return `<h1>${t('winT')}</h1><p class="mu sm">${t('winP', m.n.toLocaleString(LANG), m.tours, day(m.from), day(m.to))}</p><input type="search" id="dq" value="${esc(B.dq || '')}" placeholder="${esc(t('deckQ'))}" aria-label="${esc(t('deckQ'))}"><div class="bar">${[['use', t('sUse')], ['win', t('sWin')], ['rise', '📈 ' + t('sRise')], ...(hasCol() ? [['own', t('sOwn')]] : [])].map(([k, n]) => `<button data-a="sort" data-v="${k}" class="${s === k ? 'on' : ''}">${n}</button>`).join('')}</div>${s === 'rise' ? `<p class="mu sm">${t(m.d.some(trend) ? 'riseP' : 'riseNo')}</p>` : ''}<div id="dls">${dls(L, m, mx)}</div>${s === 'win' ? `<p class="mu sm">${t('winNote')}</p>` : s === 'own' ? `<a class="btn pri" href="#${G}/col">🏅 ${t('boT')}</a>` : ''}`;
};
// how a deck moves: last 7 days against before (up to 2 weeks); sure = more than chance
function trend(x) { const r = x[11]; if (!r || r[3] < 300 || r[1] < 300) return null; const a = r[0] / r[1], b = r[2] / r[3], p = (r[0] + r[2]) / (r[1] + r[3]), z = (a - b) / Math.sqrt(p * (1 - p) * (1 / r[1] + 1 / r[3]) || 1); return [z, (a - b) * 100, Math.abs(z) >= 2.2 && Math.abs(a - b) >= .003]; }
const num1 = v => v.toLocaleString(LANG, {maximumFractionDigits: 1}), trTag = x => { const r = trend(x); return r && r[2] ? `<span class="tag ${r[1] > 0 ? 'ok' : 'no'}">${r[1] > 0 ? '📈 +' : '📉 −'}${num1(Math.abs(r[1]))}</span>` : ''; };
const dls = (L, m, mx) => L.length ? `<div class="c">${L.map(([x]) => { const l = hasCol() ? lack(x[8]) : null; return `<a class="d" href="#${G}/deck/${encodeURIComponent(x[0])}"><h3>${esc(dn(x))}</h3><div class="fan">${x[2].map(k => K(idx(k), null, {flat: 1})).join('')}<div class="in"><div class="big">${pct(x[4], x[5])}%</div><span class="sm mu">${t('winsOf', (x[4] + x[5]).toLocaleString(LANG))}</span><div class="pb"><i style="width:${x[3] / mx * 100}%"></i></div><span class="sm mu">${t('play', (x[3] / m.n * 100).toLocaleString(LANG, {maximumFractionDigits: 1}))}</span> ${trTag(x)}${l ? `<br><span class="tag ${l.a === l.z ? 'ok' : ''}">${l.a === l.z ? '✓ ' + t('canB') : '📒 ' + l.a + '/' + l.z}</span>` : ''}</div></div></a>`; }).join('')}</div>` : `<p>${t('none')}</p>`;
P.deck = id => {
  const m = X().m, ix = m.d.findIndex(x => x[0] === id), x = m.d[ix]; if (!x) return `<p>${t('gone')}</p><a class="btn" href="#${G}/decks">${t('decks')}</a>`;
  const v = B.v && B.v[0] === id ? B.v[1] : 0, L = v ? x[10][v - 1][4] : x[8], l = lack(L), mu = (X().mu[ix] || []).filter(([, w, q]) => w + q >= 10).sort((a, b) => (b[1] + 10) / (b[1] + b[2] + 20) - (a[1] + 10) / (a[1] + a[2] + 20));
  const inL = new Set([...norm(x[8]).keys()]), flex = x[9].filter(([k]) => !inL.has(X().c[idx(k)][2])).slice(0, 12), key = encodeURIComponent(id);
  const mr = ([b, w, q]) => { const p = pct(w, q); return `<div class="o"><a href="#${G}/deck/${encodeURIComponent(m.d[b][0])}">${p >= 55 ? '👍' : p <= 45 ? '⚠️' : '⚖️'} ${esc(dn(m.d[b]))}</a><b>${p}% <span class="mu sm">${t('of', w + q)}</span></b></div>`; };
  return `<h1>${esc(dn(x))}</h1><p class="mu">${pct(x[4], x[5])}% ${t('winsOf', x[4] + x[5])} · ${t('play', (x[3] / m.n * 100).toLocaleString(LANG, {maximumFractionDigits: 1}))} ${trTag(x)}${x[12] ? `<br>${t('enTy')} ${en(x[12])}` : ''}</p>
<div class="c"><h2>${v ? '🏆 ' + t('place', x[10][v - 1][0], x[10][v - 1][1]) : t('usual', RULE[G].size)}</h2><p class="mu sm">${v ? esc(x[10][v - 1][3]) + ' · ' + day(x[10][v - 1][2]) : t('usualP', x[7])}</p>${x[10].length ? `<div class="bar"><button data-a="ver" data-v="0" class="${v ? '' : 'on'}">${t('usualB')}</button>${x[10].map((b, i) => `<button data-a="ver" data-v="${i + 1}" class="${v === i + 1 ? 'on' : ''}">🏆 ${b[0]}/${b[1]}</button>`).join('')}</div>` : ''}${grid(L)}${hasCol() ? `<p class="sm">${l.a === l.z ? '✓ ' + t('canB') : t('haveN', l.a, l.z)}</p>` : ''}<div class="bar"><button class="pri" data-a="use" data-k="${esc(id)}">🧩 ${t('useD')}</button><button data-a="copy" data-k="${esc(id)}">📋 ${t('copy')}</button><a class="btn" href="#${G}/hand/top/${key}">🃏 ${t('hTest')}</a><button data-a="plWith" data-k="top/${esc(id)}">⚔️ ${t('plTab')}</button><a class="btn" href="#${G}/add/${key}">📒 ${t('adOwn')}</a></div></div>
${need(l)}${offi(x)}${mu.length ? `<div class="c"><h2>⚔️ ${t('mu')}</h2>${mu.length > 8 ? mu.slice(0, 4).map(mr).join('') + mu.slice(-4).map(mr).join('') + `<details><summary>${t('allMu')}</summary>${mu.slice(4, -4).map(mr).join('')}</details>` : mu.map(mr).join('')}<p class="mu sm">${t('muP')}</p></div>` : ''}
${flex.length ? `<div class="c"><h2>🔁 ${t('flex')}</h2><p class="mu sm">${t('flexP')}</p><div class="cg">${flex.map(([k, p]) => `<div>${K(idx(k))}<div class="nm">${t('inN', p)}</div></div>`).join('')}</div></div>` : ''}${odds(L)}`;
};
// what is missing for a list, and (Pocket) which pack to open for it
function need(l) {
  if (!hasCol() || !l.mis.length) return ''; let s = '';
  if (G === 'pocket') {
    const pk = {}, cost = l.mis.reduce((a, [, n, f]) => { const c = X().pr[f].map(i => X().c[i]).filter(c => c[6]).sort((a, b) => a[6] - b[6])[0]; return a + (c ? c[6] * n : 0); }, 0);
    l.mis.forEach(([, , f]) => { const seen = new Set(); X().pr[f].forEach(i => { const c = X().c[i], q = c[5] ? X().p[c[5] - 1] : ''; if (!q || /^(P-|Sp)/.test(X().sets[c[0]][0])) return; q.split(' / ').forEach(z => { const k = X().sets[c[0]][0] + '|' + z, o = pk[k] = pk[k] || {n: 0, p: 0, s: c[0], z}; if (!seen.has(k)) { o.n++; seen.add(k); } o.p += c[7] / 100; }); }); });
    const L = Object.values(pk).filter(o => !/hared/.test(o.z)).sort((a, b) => (b.p || b.n * .05) - (a.p || a.n * .05)).slice(0, 4);
    s = `<p><a class="btn" href="#pocket/trade">🔁 ${t('trT')}</a></p><h2>📦 ${t('open')}</h2>${L.map(o => `<div class="o"><span>${esc(setN(X().sets[o.s]))}${X().sets[o.s][1].includes(o.z) ? '' : ' · ' + esc(nm(o.z))}</span><span class="r"><b>${t('nCards', o.n)}</b>${o.p > .002 ? `<br><span class="mu sm">${t('perPack', Math.max(1, Math.round(1 / (1 - Math.exp(-o.p)))))}</span>` : ''}</span></div>`).join('')}${cost ? `<p class="sm mu">${t('points', cost.toLocaleString(LANG))}</p>` : ''}`;
  }
  return `<div class="c"><h2>🛒 ${t('miss', l.z - l.a)}</h2><div class="cg">${l.mis.map(([i, n]) => K(i, n)).join('')}</div>${s}</div>`;
}
/* ---------- cards ---------- */
const TY = 'GRWLPFDMNC';
function find() {
  const d = X(), q = (F.q || '').trim().toLowerCase(), out = []; const w = q.split(/\s+/).filter(Boolean);
  const ok = f => { if (F.t && !(f[1] === 0 && f[2].includes(F.t))) return false; if (F.k != null && F.k !== '' && f[1] !== +F.k) return false; if (G === 'real' && F.std !== false && !f[10]) return false; if (F.hp && f[3] < +F.hp) return false;
    if (w.length) { const h = f.h || (f.h = (f[0] + ' ' + f[9] + ' ' + f[11].map(a => a.join(' ')).join(' ') + ' ' + f[12].map(a => a[0] + ' ' + a[3]).join(' ') + ' ' + f[13]).toLowerCase()), l = nm(f[0]).toLowerCase(); if (!w.every(x => h.includes(x) || l.includes(x)) && !(f[1] === 0 && NAMES.hit(f[0], q))) return false; } return true; };
  if (F.s || F.r) d.c.forEach((c, i) => { if (i < d.nc && (!F.s || d.sets[c[0]][0] === F.s) && (!F.r || d.r[c[3]] === F.r) && ok(d.f[c[2]])) out.push(i); }); else d.f.forEach((f, i) => { if (i < d.nf && ok(f) && d.best[i] >= 0) out.push(d.best[i]); });
  const o = F.o || (F.s ? 'nr' : 'pop'), fi = i => d.c[i][2], hit = i => w.length && (d.f[fi(i)][0].toLowerCase().includes(q) || nm(d.f[fi(i)][0]).toLowerCase().includes(q) || NAMES.hit(d.f[fi(i)][0], q)) ? 0 : 1;
  const S = {pop: (a, b) => hit(a) - hit(b) || d.pop[fi(b)] - d.pop[fi(a)] || b - a, new: (a, b) => b - a, nr: (a, b) => a - b, hp: (a, b) => d.f[fi(b)][3] - d.f[fi(a)][3] || b - a, az: (a, b) => nm(d.f[fi(a)][0]).localeCompare(nm(d.f[fi(b)][0]), LANG)}; return out.sort(S[o] || S.pop);
}
const opt = (v, n, c) => `<option value="${esc(v)}" ${String(c ?? '') === String(v) ? 'selected' : ''}>${esc(n)}</option>`, setOpts = c => X().sets.slice(0, X().ns).sort((a, b) => a[2] < b[2] ? 1 : -1).map(s => opt(s[0], setN(s) + ' (' + s[0] + ')', c)).join('');
P.cards = () => `<h1>${t('cards')}</h1><input type="search" id="q" value="${esc(F.q || '')}" placeholder="${esc(t('cardQ'))}" aria-label="${esc(t('cardQ'))}"><div class="bar ty">${[...TY].map(c => `<button data-a="ty" data-v="${c}" class="${F.t === c ? 'on' : ''}" aria-label="${esc(t('ty' + c))}" aria-pressed="${F.t === c}">${en(c)}</button>`).join('')}</div>
<details ${F.s || F.r || F.hp || F.k ? 'open' : ''}><summary>${t('more')}</summary><div class="bar"><select data-f="k" aria-label="${esc(t('kind'))}">${opt('', t('kind'), F.k)}${opt(0, 'Pokémon', F.k)}${opt(1, t('trainer'), F.k)}${G === 'real' ? opt(2, t('energy'), F.k) : ''}</select><select data-f="s" aria-label="${esc(t('set'))}">${opt('', t('set'), F.s)}${setOpts(F.s)}</select><select data-f="r" aria-label="${esc(t('rar'))}">${opt('', t('rar'), F.r)}${X().r.slice(0, X().nr).filter(r => r !== 'None' && r !== '???').map(r => opt(r, r, F.r)).join('')}</select><select data-f="hp" aria-label="HP">${opt('', 'HP', F.hp)}${[100, 150, 200, 250, 300].map(h => opt(h, h + '+ HP', F.hp)).join('')}</select><select data-f="o" aria-label="${esc(t('sort'))}">${opt('', t('sort'), F.o)}${opt('pop', t('sUse'), F.o)}${opt('new', t('sNew'), F.o)}${opt('hp', 'HP', F.o)}${opt('az', 'A–Z', F.o)}</select>${G === 'real' ? `<button data-a="std" class="${F.std !== false ? 'on' : ''}">${t('std')}</button>` : ''}</div></details><div id="res">${results()}</div>`;
function results() { const L = find(), n = B.n || 48; return `<p class="mu sm">${t('nFound', L.length.toLocaleString(LANG))}</p><div class="cg b">${L.slice(0, n).map(i => K(i)).join('')}</div>${L.length > n ? `<button data-a="moreC">${t('moreC')}</button>` : ''}`; }
/* ---------- one card ---------- */
function cardV(i) {
  if (i >= X().nc) return PACKS.oldV(i);
  const d = X(), c = d.c[i], f = d.f[c[2]], s = d.sets[c[0]], ow = cnt(d.key[i]), pu = PUL[d.key[i]] || 0, st = [t('basic'), t('st1'), t('st2')][f[4]], evo = d.f.filter(x => x[1] === 0 && x[5] === f[0]).map(x => x[0]).filter((x, j, a) => a.indexOf(x) === j).slice(0, 6), link = n => { const L = d.byName[n.toLowerCase()]; return L ? `<a href="#" data-a="card" data-k="${esc(d.key[d.best[L[L.length - 1]]])}">${esc(nm(n))}</a>` : esc(nm(n)); };
  const pr = d.pr[c[2]].filter(x => x !== i), use = d.use[c[2]].slice().sort((a, b) => b[1] * d.m.d[b[0]][3] - a[1] * d.m.d[a[0]][3]).slice(0, 8), ed = DK.find(x => x.id === LS.g('last-' + G, 0));
  return `<div class="dl"><div class="xb"><button class="x" data-a="close" aria-label="${esc(t('close'))}">✕</button></div><div class="bigk">${K(i, null, {flat: 1, big: 1, now: 1, own: 1})}</div><h1>${esc(nm(f[0]))}</h1><p class="mu sm">${esc(setN(s))} · ${esc(d.key[i])} · ${esc(d.r[c[3]] || '')}${s[2] ? ' · ' + new Date(s[2] + 'T12:00').toLocaleDateString(LANG, {month: 'short', year: 'numeric'}) : ''}</p>
<p>${f[1] === 0 ? `${en(f[2])} ${f[3]} HP · ${st}${f[5] ? ' · ' + t('from', link(f[5])) : ''}` : f[1] === 1 ? t('trainer') + (f[9] ? ' · ' + esc(f[9]) : '') : t('energy')}${G === 'real' ? ` <span class="tag ${f[10] ? 'ok' : 'no'}">${f[10] ? '✓ ' + t('std') : t('noStd')}</span>` : ''}${evo.length ? `<br>${t('into', evo.map(link).join(', '))}` : ''}</p>
${f[11].map(a => `<div class="at"><div class="th"><span>✨ ${esc(a[0])}</span></div>${rich(a[1])}</div>`).join('')}${f[12].map(a => `<div class="at"><div class="th"><span>${en(a[1])} ${esc(a[0])}</span><span>${esc(a[2])}</span></div>${rich(a[3])}</div>`).join('')}${f[13] ? `<div class="at">${rich(f[13])}</div>` : ''}
${f[1] === 0 ? `<p class="sm mu">${t('weak')} ${en(f[7]) || '–'}${G === 'real' && f[8] ? ` · ${t('resi')} ${en(f[8])}` : ''} · ${t('retr')} ${en('C'.repeat(f[6])) || '0'}${G === 'pocket' && f[14] > 1 ? ' · ' + t('koPts', f[14]) : ''}</p>` : ''}
${G === 'pocket' ? `<p class="sm mu">${c[5] && !/hared/.test(d.p[c[5] - 1]) ? '📦 ' + esc(d.p[c[5] - 1].split(' / ').map(nm).join(' / ')) : ''}${c[7] ? ' · ' + t('perPack', Math.max(1, Math.round(100 / c[7]))) : ''}${c[6] && c[7] ? ' · ' + t('pts', c[6].toLocaleString(LANG)) : ''}</p>` : ''}
<div class="c"><div class="o"><span>📒 ${t('iHave')}${pu ? ` <span class="mu sm">(📦 ${pu})</span>` : ''}</span><div class="pm"><button data-a="own" data-k="${esc(d.key[i])}" data-v="-1" ${ow > pu ? '' : 'disabled'} aria-label="−1">−</button><b>${ow}</b><button data-a="own" data-k="${esc(d.key[i])}" data-v="1" aria-label="+1">+</button></div></div>${ed ? `<button data-a="add" data-k="${esc(d.key[i])}">🧩 ${t('addTo', esc(ed.n))}</button>` : ''}</div>
${use.length ? `<div class="c"><h2>📊 ${t('usedIn')}</h2>${use.map(([j, p, a]) => `<div class="o"><a href="#${G}/deck/${encodeURIComponent(d.m.d[j][0])}">${esc(dn(d.m.d[j]))}</a><b>${p}% <span class="mu sm">· ×${a.toLocaleString(LANG)}</span></b></div>`).join('')}<p class="mu sm">${t('usedP')}</p></div>` : ''}
${PACKS.box(i)}
${pr.length ? `<h2>${t('prints')}</h2><div class="pr">${pr.map(x => `<div>${K(x, null, {own: 1})}<div class="sm mu">${esc(d.key[x])}</div></div>`).join('')}</div>` : ''}</div>`;
}
/* ---------- collection ---------- */
P.col = () => {
  const d = X(), lp = pulOn() && LS.g('packL-' + G, ''), cur = B.cs || lp && d.sets.some(s => s[0] === lp && s[4]) && d.c.some((c, i) => d.sets[c[0]][0] === lp && PUL[d.key[i]] && idx(d.key[i]) != null) && lp || d.sets.filter(s => s[4] >= 60 && s[2]).reduce((a, b) => b[2] >= a[2] ? b : a)[0], si = d.sets.findIndex(s => s[0] === cur), L = d.c.map((c, i) => i).filter(i => d.c[i][0] === si), got = L.filter(i => cnt(d.key[i])).length, all = d.key.slice(0, d.nc || 1e9).filter(cnt).length, n = B.cn || 60, V = B.co ? L.filter(i => !cnt(d.key[i]) === (B.co === 1)) : L;
  const bd = hasCol() ? d.m.d.map(x => [x, lack(x[8])]).sort((a, b) => (a[1].z - a[1].a) - (b[1].z - b[1].a) || adj(b[0]) - adj(a[0])).slice(0, 5) : [];
  return `<h1>${t('col')}</h1><p class="mu sm">${t('colP')}</p>${pulOn() || Object.keys(LS.g('packs-' + G, {}).c || {}).length ? `<div class="c"><div class="o"><span>📦 <b>${t('pmT')}</b></span><button data-a="pulT" role="switch" aria-checked="${pulOn()}" aria-label="${esc(t('pmT'))}" class="${pulOn() ? 'on' : ''}">${pulOn() ? '✓' : '✕'}</button></div><p class="mu sm">${t('pmP')}</p></div>` : ''}${G === 'pocket' ? `<p><a class="btn" href="#pocket/trade">🔁 ${t('trT')}</a></p>` : ''}${bd.length ? `<div class="c"><h2>🏗️ ${t('near')}</h2>${bd.map(([x, l]) => `<div class="o"><a href="#${G}/deck/${encodeURIComponent(x[0])}">${esc(dn(x))}</a><b class="${l.a === l.z ? 'tag ok' : ''}">${l.a === l.z ? '✓ ' + t('canB') : l.a + '/' + l.z}</b></div>`).join('')}</div>` : ''}<p><a class="btn pri" href="#${G}/add">⚡ ${t('adT')}</a></p>${MINE.best()}${MINE.shop()}
<div class="c"><select id="cs" style="width:100%" aria-label="${esc(t('set'))}">${setOpts(cur)}</select><div class="pb" style="margin-top:12px"><i style="width:${got / L.length * 100}%"></i></div><p class="sm mu"><span id="cgot">${t('gotN', got, L.length)}</span> · ${t('allN', all.toLocaleString(LANG))}</p><div class="bar"><button data-a="co" data-v="2" class="${B.co === 2 ? 'on' : ''}" aria-pressed="${B.co === 2}">${t('bxHave')}</button><button data-a="co" data-v="1" class="${B.co === 1 ? 'on' : ''}" aria-pressed="${B.co === 1}">${t('onlyM')}</button></div><div class="cg b">${V.slice(0, n).map(tile).join('')}</div>${V.length > n ? `<button data-a="moreO">${t('moreC')}</button>` : ''}</div>
<details class="c"><summary>${t('back')}</summary><p class="sm mu">${t('backP')}</p><div class="bar"><button data-a="bcopy">📋 ${t('bcopy')}</button></div><textarea id="bt" rows="3" placeholder="${esc(t('bpaste'))}" aria-label="${esc(t('bpaste'))}"></textarea><button data-a="bload">${t('bload')}</button></details>`;
};
const tile = i => { const k = X().key[i], n = cnt(k), p = PUL[k] || 0; return `<div data-t="${esc(k)}">${K(i, n || null, {own: 1}).replace('class="k ', `class="k ${n ? '' : 'mis '}`)}<div class="pm"><button data-a="own" data-k="${esc(k)}" data-v="-1" ${COL[k] ? '' : 'disabled'} aria-label="−1 ${esc(k)}">−</button><b>${n}</b><button data-a="own" data-k="${esc(k)}" data-v="1" aria-label="+1 ${esc(k)}">+</button></div>${p ? `<p class="mu sm" style="text-align:center;margin:2px 0 0">📦 ${p}</p>` : ''}</div>`; };
function setOwn(k, v) { const n = Math.max(0, Math.min(99, (COL[k] || 0) + v)); if (n) COL[k] = n; else delete COL[k]; LS.s('col-' + G, COL); own(); const e = document.querySelector(`[data-t="${CSS.escape(k)}"]`); if (e) { const fc = document.activeElement?.dataset?.v; e.outerHTML = tile(idx(k)); if (fc) document.querySelector(`[data-t="${CSS.escape(k)}"] [data-v="${fc}"]`)?.focus(); const s = X().c[idx(k)][0], L = X().key.filter((_, i) => X().c[i][0] === s); $('#cgot').textContent = t('gotN', L.filter(cnt).length, L.length); } }
/* ---------- deck builder ---------- */
const save = () => LS.s('decks-' + G, DK), size = c => Object.values(c).reduce((a, b) => a + b, 0), newDeck = (n, c) => { const x = {id: Date.now(), n, c}; DK.unshift(x); save(); LS.s('last-' + G, x.id); location.hash = `${G}/edit/${x.id}`; };
const sorted = c => Object.entries(c).filter(([k]) => idx(k) != null).sort(([a, x], [b, y]) => { const f = fOf(idx(a)), g = fOf(idx(b)); return f[1] - g[1] || (f[1] === 0 ? 0 : String(f[9]).localeCompare(g[9])) || y - x || f[0].localeCompare(g[0]); });
P.build = () => `<h1>${t('build')}</h1><p class="mu sm">${t('buildP')}</p><div class="bar"><button class="pri" data-a="new">＋ ${t('newD')}</button><a class="btn" href="#${G}/decks">📊 ${t('fromTop')}</a></div>${DK.length ? `<div class="c">${DK.map(x => { const s = sorted(x.c).filter(([k]) => fOf(idx(k))[1] === 0).sort((a, b) => fOf(idx(b[0]))[3] - fOf(idx(a[0]))[3]).slice(0, 2), n = size(x.c); return `<a class="d" href="#${G}/edit/${x.id}"><h3>${esc(x.n)}</h3><div class="fan">${s.map(([k]) => K(idx(k), null, {flat: 1})).join('')}<div class="in"><b class="${n === RULE[G].size ? '' : 'mu'}">${n}/${RULE[G].size}</b> ${MINE.tag(x)}</div></div></a>`; }).join('')}</div>` : ''}
<details class="c" ${DK.length ? '' : 'open'}><summary>📋 ${t('paste')}</summary><p class="mu sm">${t('pasteP')}</p><textarea id="pt" rows="5" placeholder="${G === 'real' ? '4 Dreepy TWM 128' : '2 Charmander C1 16'}" aria-label="${esc(t('paste'))}"></textarea><button data-a="paste">${t('read')}</button></details>`;
function checks(x) {
  const Z = RULE[G], n = size(x.c), M = [...norm(Object.entries(x.c))], W = [], names = {}; M.forEach(([f, [, c]]) => { const a = X().f[f]; if (!basicE(a)) names[a[0]] = (names[a[0]] || 0) + c; });
  if (n !== Z.size) W.push(n < Z.size ? t('wLess', Z.size - n) : t('wMore', n - Z.size)); for (const a in names) if (names[a] > Z.max) W.push(t('wMax', esc(nm(a)), Z.max));
  if (n && !M.some(([f]) => X().f[f][1] === 0 && X().f[f][4] === 0)) W.push(t('wBasic'));
  if (G === 'real') { const o = M.filter(([f]) => !X().f[f][10]).map(([f]) => esc(nm(X().f[f][0]))); if (o.length) W.push(t('wStd', o.join(', '))); if (M.reduce((s, [f, [, c]]) => s + (X().f[f][9] === 'ACE SPEC' ? c : 0), 0) > 1) W.push(t('wAce')); }
  const candy = names['Rare Candy']; for (const [f] of M) { const a = X().f[f]; if (a[1] === 0 && a[5] && !names[a[5]] && !(a[4] === 2 && candy)) W.push(t('wEvo', esc(nm(a[0])), esc(nm(a[5])))); }
  return [...new Set(W)];
}
function advice(x) {  // the tournament deck that is most like yours, and what most of its players have that you don't
  const mine = norm(Object.entries(x.c)); if (size(x.c) < RULE[G].size * .4) return ''; let best = null;
  X().m.d.forEach(y => { const L = norm(y[8]); let s = 0; for (const [f, [, n]] of L) s += Math.min(n, mine.get(f)?.[1] || 0); s /= RULE[G].size; if (!best || s > best[1]) best = [y, s]; });
  if (!best || best[1] < .4) return ''; const y = best[0], mis = y[9].filter(([k, p, a]) => p >= 60 && (mine.get(X().c[idx(k)][2])?.[1] || 0) < Math.round(a) - (G === 'real' ? 1 : 0)).slice(0, 8), U = new Set(y[9].map(([k]) => X().c[idx(k)][2])), odd = [...mine].filter(([f]) => !U.has(f) && !basicE(X().f[f])).slice(0, 8);
  return `<div class="c"><h2>💡 ${t('like', esc(dn(y)))}</h2><p class="sm mu">${t('likeP', Math.round(best[1] * 100))} <a href="#${G}/deck/${encodeURIComponent(y[0])}">${t('showD')}</a></p>${mis.length ? `<p>${t('mostH')}</p><div class="cg">${mis.map(([k, p, a]) => `<div>${K(idx(k), Math.round(a))}<div class="nm">${t('inN', p)}</div></div>`).join('')}</div>` : ''}${odd.length ? `<p>${t('fewH')}</p><div class="cg">${odd.map(([, [i, n]]) => K(i, n)).join('')}</div>` : ''}${!mis.length && !odd.length ? `<p class="w g">${t('allG')}</p>` : ''}</div>`;
}
P.edit = id => {
  const x = DK.find(d => d.id === +id); if (!x) return P.build(); LS.s('last-' + G, x.id); LS.s('cur-' + G, 'my/' + x.id); const n = size(x.c), W = n ? checks(x) : [], L = sorted(x.c);
  return `<input type="text" id="dn" value="${esc(x.n)}" maxlength="60" aria-label="${esc(t('dName'))}" style="font-weight:700;font-size:1.15rem"><div class="c"><h2>${n}/${RULE[G].size} ${t('cards2')} ${MINE.tag(x)}</h2><div class="pb"><i style="width:${Math.min(100, n / RULE[G].size * 100)}%"></i></div>${W.map(w => `<p class="w sm">${w}</p>`).join('')}${n && !W.length ? `<p class="w g sm">✓ ${t('ready')}</p>` : ''}<div class="cg">${L.map(([k, c]) => `<div>${K(idx(k), c, {mis: hasCol() && have(X().c[idx(k)][2]) < c})}<div class="pm"><button data-a="dec" data-k="${esc(k)}" aria-label="−1 ${esc(nm(fOf(idx(k))[0]))}">−</button><button data-a="inc" data-k="${esc(k)}" aria-label="+1 ${esc(nm(fOf(idx(k))[0]))}">+</button></div></div>`).join('')}</div></div>
<div class="c"><h2>＋ ${t('addC')}</h2><input type="search" id="aq" value="${esc(B.aq || '')}" placeholder="${esc(t('cardQ'))}" aria-label="${esc(t('addC'))}"><div id="ares">${ares()}</div></div>${MINE.fall(x)}${advice(x)}${n === RULE[G].size ? need(lack(Object.entries(x.c))) + odds(Object.entries(x.c)) : ''}
${n === RULE[G].size ? `<div class="bar"><a class="btn" href="#${G}/hand/my/${x.id}">🃏 ${t('hTest')}</a><button data-a="plWith" data-k="my/${x.id}">⚔️ ${t('plTab')}</button></div>${COACH.lab(x)}` : ''}<div class="bar"><button data-a="copyM">📋 ${t('copy')}</button><button data-a="dup">${t('dup')}</button><button data-a="del">🗑 ${t('del')}</button></div>`;
};
function ares() { const q = B.aq; if (!q) return ''; const s = F; F = {q, std: true, o: 'pop'}; const L = find().slice(0, 12); F = s; return L.length ? `<div class="cg">${L.map(i => `<div>${K(i)}<div class="pm"><button data-a="inc" data-k="${esc(X().key[i])}" aria-label="+1 ${esc(nm(fOf(i)[0]))}">+</button></div></div>`).join('')}</div>` : `<p class="mu sm">${t('none')}</p>`; }
const text = L => { const S = [['Pokémon', 0], ['Trainer', 1], ['Energy', 2]]; return S.map(([n, c]) => { const r = L.filter(([k]) => idx(k) != null && fOf(idx(k))[1] === c); return r.length ? `${n}: ${r.reduce((a, [, x]) => a + x, 0)}\n` + r.map(([k, x]) => { const j = k.lastIndexOf('-'); return `${x} ${fOf(idx(k))[0]} ${k.slice(0, j)} ${k.slice(j + 1)}`; }).join('\n') : ''; }).filter(Boolean).join('\n\n'); };
function parse(s) {
  const c = {}, bad = [], al = {'PR-SV': 'SVP', 'PR-ME': 'MEP', 'PROMO-A': 'P-A', 'PROMO-B': 'P-B', 'PROMO-C': 'P-C', PA: 'P-A', PB: 'P-B', PC: 'P-C'}, loc = {}; const names = NM[LANG === 'pt-PT' ? 'pt' : LANG] || {}; for (const e in names) loc[names[e].toLowerCase()] = e;
  for (let l of s.split(/\n/)) {
    l = l.trim().replace(/[’`]/g, "'").replace(/^[*•-]\s*/, ''); const m = l.match(/^(\d+)\s*[x×]?\s+(.+)$/i); if (!m || /^\d+\s*(cards?|total)$/i.test(l)) continue; const n = Math.min(60, +m[1]); let r = m[2].replace(/\s+(PH|RH|\(.*\))$/i, ''), k = null;
    const z = r.match(/^(.*?)\s*[([]?([A-Za-z0-9.-]{2,7})[ -]#?0*(\w+?)[)\]]?$/); if (z) { const i = idx((al[z[2].toUpperCase()] || z[2]) + '-' + z[3]); if (i != null) k = X().key[i]; if (k == null && /^[A-Z0-9-]{2,5}$/.test(z[2]) && /^\d+$/.test(z[3])) r = z[1]; }
    if (k == null) { let q = r.toLowerCase().replace(/\{(\w)\}/g, (_, a) => ({r:'fire', g:'grass', w:'water', l:'lightning', p:'psychic', f:'fighting', d:'darkness', m:'metal'}[a] || a)); if (/^(grass|fire|water|lightning|psychic|fighting|darkness|metal) energy$/.test(q)) q = 'basic ' + q; const L = X().byName[q] || X().byName[(loc[q] || '').toLowerCase()]; if (L) { const f = L.slice().sort((a, b) => X().pop[b] - X().pop[a] || b - a)[0]; k = X().key[X().best[f]]; } }
    if (k) c[k] = (c[k] || 0) + n; else bad.push(l);
  }
  return {c, bad};
}
/* ---------- news ---------- */
P.news = () => `<h1>${t('news')}</h1>${NEWS.filter(x => LX.has(LANG, x[1] + 't')).map(([d, k]) => `<div class="c"><p class="mu sm">${day(d)}</p><h2>${t(k + 't')}</h2><p>${t(k + 'p')}</p></div>`).join('')}<div class="c"><h2>${t('src')}</h2><p class="sm">${t('srcP')}</p><p class="mu sm">${t('upd', day(X().date), day(X().m.date))}</p></div>`;
/* ---------- drawing and events ---------- */
const TABS = [['start', '⭐', 'sTab'], ['play', '⚔️', 'sPlT'], ['decks', '📊', 'sDkT'], ['col', '📒', 'col2']]; let shown = '', tt;
function toast(s) { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 2600); }
async function copy(s) { try { await navigator.clipboard.writeText(s); } catch (e) { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast(t('copied')); }
function frame() {
  document.documentElement.lang = LANG; document.documentElement.classList.toggle('pk', G === 'pocket'); const tab = {deck: 'decks', edit: 'decks', build: 'decks', events: 'decks', event: 'decks', hand: 'decks', trade: 'col', packs: 'col', pick: 'col', extra: 'col', album: 'col', pdeck: 'col', cards: 'col', add: 'col', stats: 'play', puzzle: 'play', news: 'start'}[R[0]] || R[0];
  $('#hd').innerHTML = `<a class="hm" href="../" aria-label="${esc(t('home'))}">🏠</a><div class="sw"><a href="#real/${tab}" class="${G === 'real' ? 'on' : ''}">${gicon('real')} ${t('real')}</a><a href="#pocket/${tab}" class="${G === 'pocket' ? 'on' : ''}">${gicon('pocket')} TCG Pocket</a></div><label class="lg">${LN[LANG].split(' ')[0]}<select id="lang" aria-label="Language">${LANGS.map(l => `<option value="${l}" ${l === LANG ? 'selected' : ''}>${LN[l]}</option>`).join('')}</select></label>`;
  $('#nv').innerHTML = TABS.map(([k, e, n]) => `<a href="#${G}/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><b>${e}</b>${t(n)}</a>`).join(''); $('#ft').textContent = t('foot'); document.title = t('title');
}
/* the deck used last (edited or played) with its most important cards: "My deck" on the start page and the Continue bar of the home menu */
const curDeck = () => { const id = String(LS.g('cur-' + G, '')), top = id.startsWith('top/') && X().m.d.find(x => 'top/' + x[0] === id), my = !top && (DK.find(x => 'my/' + x.id === id) || DK[0]); if (!top && !my) return null;
  const L = (top ? top[8] : sorted(my.c)).filter(([k]) => idx(k) != null), mn = top ? top[2] : [], f = k => fOf(idx(k)), w = ([k, n]) => (f(k)[1] === 0 ? 1000 : f(k)[1] === 1 ? 100 : 0) + (mn.includes(k) ? 5000 : 0) + (f(k)[1] === 0 ? (f(k)[3] || 0) : n), seen = new Set();
  const C = L.slice().sort((a, b) => w(b) - w(a)).filter(([k]) => !seen.has(f(k)[0]) && seen.add(f(k)[0])).slice(0, 6).map(([k]) => { let i = idx(k); if (X().c[i][4] === '-') i = X().best[X().c[i][2]]; return {u: [url(i), url(i, false, true)].filter((u, j, A) => u && A.indexOf(u) === j), n: nm(f(k)[0]), a: '#5b6b8c', b: '#39465f'}; });
  return C.length ? {n: top ? dn(top) : my.n, C, h: top ? 'deck/' + encodeURIComponent(top[0]) : 'edit/' + my.id, my: !top, z: L.reduce((s, [, n]) => s + n, 0)} : null; };
const deckKeep = () => { try { const d = curDeck(); teamKeep(G, d ? d.C : [], d && d.n); } catch (e) { console.warn(e); } };
let GET = ''; // the page whose data is still on its way: nothing may draw it yet
function draw() { if (!D[G] || GET && GET === shown) return; deckKeep(); document.documentElement.classList.toggle('bt', R[0] === 'play' && !!(window.PLAY && PLAY.on())); $('#m').innerHTML = START.sub() + (P[R[0]] || P.start)(...R.slice(1)); }
async function route() {
  let h = location.hash.slice(1); const [a, card] = h.split('!'), p = a.split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } }), g = p[0] === 'pocket' || p[0] === 'real' ? p[0] : LS.g('game', 'real'); R = P[p[1]] ? p.slice(1) : ['start'];
  const was = G; G = g; LS.s('game', G); try { localStorage.setItem('home:last', JSON.stringify({g: G, p: R.join('/')})); } catch (e) {} const page = G + '/' + R.join('/') + '/' + LANG;
  if (page !== shown) { frame(); if (!D[G] || LANG !== 'en') { if (!D[G]) $('#m').innerHTML = `<p class="mu">${t('load')}</p>`; try { await load(G); } catch (e) { $('#m').innerHTML = `<p>${t('noNet')}</p><button data-a="retry">${t('again')}</button>`; shown = ''; return; } if (location.hash.slice(1) !== h) return route(); } if (was !== G) { F = {}; B = {}; } B.n = B.cn = 0; loadMine(); shown = page; frame(); if (P[R[0]].get) { $('#m').innerHTML = `<p class="mu">${t('load')}</p>`; GET = page; try { await P[R[0]].get(...R.slice(1)); } catch (e) { if (shown !== page) return; GET = ''; $('#m').innerHTML = `<p>${t('noNet')}</p><button data-a="retry">${t('again')}</button>`; shown = ''; return; } if (shown !== page) return; } GET = ''; draw(); if (!card) scrollTo(0, 0); }
  const dl = $('#dlg'), i = card ? idA(decodeURIComponent(card)) : null; if (i != null) { dl.innerHTML = cardV(i); if (!dl.open) dl.showModal(); dl.scrollTop = 0; } else if (dl.open) dl.close();
}
const pageH = () => location.hash.split('!')[0] || '#' + G + '/start', A = {
  card(e) { const o = location.hash.includes('!'); const h = pageH() + '!' + encodeURIComponent(e.dataset.k); if (o) { history.replaceState(null, '', h); route(); } else location.hash = h; },
  close() { history.back(); }, sort(e) { B.sort = e.dataset.v; draw(); }, ver(e) { B.v = [R[1], +e.dataset.v]; const y = scrollY; draw(); scrollTo(0, y); }, ty(e) { F.t = F.t === e.dataset.v ? '' : e.dataset.v; B.n = 0; draw(); }, std() { F.std = F.std === false; B.n = 0; draw(); },
  moreC() { B.n = (B.n || 48) + 48; $('#res').innerHTML = results(); }, moreO() { B.cn = (B.cn || 60) + 60; const y = scrollY; draw(); scrollTo(0, y); }, pulT() { LS.s('pul', pulOn() ? 0 : 1); own(); const y = scrollY; draw(); scrollTo(0, y); }, co(e) { B.co = B.co === +e.dataset.v ? 0 : +e.dataset.v; const y = scrollY; draw(); scrollTo(0, y); },
  own(e) { setOwn(e.dataset.k, +e.dataset.v); if ($('#dlg').contains(e) && idA(e.dataset.k) != null) { const y = $('#dlg').scrollTop; $('#dlg').innerHTML = cardV(idA(e.dataset.k)); $('#dlg').scrollTop = y; if (R[0] !== 'col') draw(); } },
  use(e) { const x = X().m.d.find(y => y[0] === e.dataset.k), v = B.v && B.v[0] === x[0] ? B.v[1] : 0; newDeck(dn(x), Object.fromEntries(v ? x[10][v - 1][4] : x[8])); }, copy(e) { const x = X().m.d.find(y => y[0] === e.dataset.k), v = B.v && B.v[0] === x[0] ? B.v[1] : 0; copy(text(v ? x[10][v - 1][4] : x[8])); },
  new() { newDeck(t('newD'), {}); }, cur() { return DK.find(d => d.id === +(R[0] === 'edit' ? R[1] : LS.g('last-' + G, 0))); }, inc(e, v = 1) { const x = A.cur(); if (!x) return; const k = e.dataset.k, n = Math.max(0, (x.c[k] || 0) + v); if (n) x.c[k] = n; else delete x.c[k]; save(); if (R[0] === 'edit') { const y = scrollY, h = document.body.scrollHeight, s = e.closest('#ares'); draw(); scrollTo(0, y + (s ? document.body.scrollHeight - h : 0)); } }, dec(e) { A.inc(e, -1); }, add(e) { A.inc(e); toast('🧩 ' + A.cur().n + ' · ' + size(A.cur().c) + '/' + RULE[G].size); },
  copyM() { copy(text(sorted(A.cur().c))); }, dup() { const x = A.cur(); newDeck(x.n + ' 2', {...x.c}); }, del() { if (confirm(t('delQ'))) { DK = DK.filter(d => d.id !== +R[1]); save(); location.hash = G + '/build'; } },
  paste() { const r = parse($('#pt').value); if (!size(r.c)) return toast(t('pasteNo')); newDeck(t('newD'), r.c); if (r.bad.length) toast(t('pasteBad', r.bad.length) + ' ' + r.bad[0]); },
  bcopy() { copy('TCG1 ' + G + ' ' + Object.entries(COL).map(([k, n]) => k + ':' + n).join(' ')); }, bload() { const s = $('#bt').value.trim().split(/\s+/); if (s[0] !== 'TCG1' || s[1] !== G) return toast(t('backNo')); let n = 0; s.slice(2).forEach(x => { const [k, v] = x.split(':'); if (idx(k) != null && +v > 0) { COL[X().key[idx(k)]] = Math.min(99, Math.round(+v)); n++; } }); LS.s('col-' + G, COL); own(); draw(); toast(t('backOk', n)); }, retry() { route(); }
};
document.addEventListener('click', e => { if (e.target.id === 'dlg') return A.close(); const a = e.target.closest('[data-a]'); if (a && A[a.dataset.a]) { e.preventDefault(); if (!D[G] && !/^(retry|close)/.test(a.dataset.a)) return; /* the other game is still loading */ A[a.dataset.a](a); } });
let it; document.addEventListener('input', e => { const x = e.target, go = f => { clearTimeout(it); it = setTimeout(() => x.isConnected && f(), 180); }; if (x.id === 'q') go(() => { F.q = x.value; B.n = 0; $('#res').innerHTML = results(); }); else if (x.id === 'aq') go(() => { B.aq = x.value; const r = $('#ares'); if (r) r.innerHTML = ares(); }); else if (x.id === 'dn') { const d = A.cur(); if (d) { d.n = x.value || t('newD'); save(); } } else if (x.id === 'dq') go(() => { B.dq = x.value; const s = document.createElement('div'); s.innerHTML = P.decks(); const r = $('#dls'); if (r) r.innerHTML = s.querySelector('#dls').innerHTML; }); });
document.addEventListener('change', e => { const x = e.target; if (x.id === 'lang') { LANG = x.value; LS.s('lang', LANG); LX.load(LANG).then(route); } else if (x.id === 'cs') { B.cs = x.value; B.cn = 0; draw(); } else if (x.dataset.f) { F[x.dataset.f] = x.value; B.n = 0; draw(); } });
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); A.close(); }); addEventListener('hashchange', route); addEventListener('DOMContentLoaded', route);  // the other files add their pages first
