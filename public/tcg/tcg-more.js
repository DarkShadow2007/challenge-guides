/* Pokémon cards guide, more pages: tournaments (majors-*.json, made by tools/tcg/majors.py), test hand, Pocket trade helper */
'use strict';
const EV = {};  // per game: the index, and per season the lists
const flag = c => /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt())) : '';
const dayY = s => new Date(s + 'T12:00').toLocaleDateString(LANG, {day: 'numeric', month: 'short', year: 'numeric'});
const evGet = async () => { const g = G; if (!EV[g]) EV[g] = Object.assign(await get(`majors-${g}.json`), {s: {}}); return EV[g]; };
// a card that may be older than our card file: x = {key: [name, picture]}
const KX = (k, n, x, flat) => { const i = idx(k); if (i != null) return K(i, n, {flat}); const c = x[k] || [k, '']; return `<span class="k">${c[1] ? `<img loading="lazy" src="https://images.pokemontcg.io/${esc(c[1].slice(1))}" alt="${esc(nm(c[0]))}">` : `<span class="nop">${esc(nm(c[0]))}<small>${esc(k)}</small></span>`}${n != null ? `<u>${n}</u>` : ''}</span>`; };
const evDeck = n => X().m.d.find(x => x[1] === n), evName = n => { const x = evDeck(n); return x ? dn(x) : n; };
/* ---------- tournaments ---------- */
const evKind = e => G === 'pocket' ? 'reg' : /World|\b(NAIC|EUIC|LAIC|OCIC)\b/.test(e[3]) ? 'int' : e[4] === 1 || e[4] === 2 || /Japan|Korea|Champions League|Indonesia|Philippines|Malaysia|Singapore|Thailand|Taiwan|Hong Kong/.test(e[3]) ? 'jp' : 'reg';
function evList() {
  const E = EV[G], q = (B.eq || '').trim().toLowerCase(), L = E.ev.filter(e => (!B.ek || evKind(e) === B.ek) && (!B.ey || e[6] === +B.ey) && (!q || [e[3], e[7], E.dk[e[8]], evName(E.dk[e[8]]), e[1]].some(x => String(x || '').toLowerCase().includes(q)))), n = B.en || 25;
  return L.length ? `<div class="c">${L.slice(0, n).map(e => `<a class="d" href="#${G}/event/${e[6]}/${e[0]}"><h3>${flag(e[2])} ${esc(e[3])}</h3><div class="fan">${(e[12] || []).slice(0, 2).map(k => KX(k, null, E.x, 1)).join('')}<div class="in"><span class="sm mu">${dayY(e[1])}${e[5] ? ' · ' + t('evPl', e[5].toLocaleString(LANG)) : ''}</span><br>🏆 <b>${esc(evName(E.dk[e[8]]) || '?')}</b>${e[7] ? `<br><span class="sm">${esc(e[7])}</span>` : ''}</div></div></a>`).join('')}</div>${L.length > n ? `<button data-a="evMore">${t('moreC')}</button>` : ''}` : `<p>${t('none')}</p>`;
}
P.events = () => {
  const E = EV[G], w = E.now, ys = [...new Set(E.ev.map(e => e[6]))], top = w ? w.d.slice(0, B.nw ? 30 : 8) : [];
  return `<h1>${t(G === 'pocket' ? 'evTP' : 'evT')}</h1><p class="mu sm">${G === 'pocket' ? t('evPP') : t('evP', E.ev.length)}</p>${w ? `<div class="c"><h2>📊 ${t('nowT')}</h2><p class="mu sm">${t('nowP', w.tours, dayY(w.from), w.n.toLocaleString(LANG))}</p><table><tr><th>${t('deck1')}</th><th>${t('cShare')}</th><th>${t('cTop8')}</th><th>${t('cWin')}</th></tr>${top.map(([d, c, a, b]) => { const n = E.dk[d], x = evDeck(n); return `<tr><td>${x ? `<a href="#${G}/deck/${encodeURIComponent(x[0])}">${esc(dn(x))}</a>` : esc(n)}</td><td>${num1(c / w.n * 100)}%</td><td>${a || '–'}</td><td>${b || '–'}</td></tr>`; }).join('')}</table>${B.nw ? '' : `<button data-a="evNow">${t('moreC')}</button>`}</div>` : ''}
<input type="search" id="eq" value="${esc(B.eq || '')}" placeholder="${esc(t(G === 'pocket' ? 'evQP' : 'evQ'))}" aria-label="${esc(t('evQ'))}"><div class="bar">${G === 'pocket' ? '' : [['', t('fAll')], ['int', t('fInt')], ['reg', t('fReg')], ['jp', t('fJp')]].map(([k, n]) => `<button data-a="evKind" data-v="${k}" class="${(B.ek || '') === k ? 'on' : ''}">${n}</button>`).join('')}<select id="ey" aria-label="${esc(t('season'))}">${opt('', t('season'), B.ey)}${ys.map(y => opt(y, `${y - 1}/${String(y).slice(2)}`, B.ey)).join('')}</select></div><div id="evs">${evList()}</div>`;
};
P.events.get = evGet;
const evCards = (s, l) => l.split(' ').map(x => { const [a, b] = x.split('.'); return [s.k[+a], +b]; });
P.event = (y, id) => {
  const E = EV[G], e = E.ev.find(x => x[0] === id), s = E.s[y], L = s && s.ev[id]; if (!e || !L) return `<p>${t('gone')}</p><a class="btn" href="#${G}/events">${t('evTab')}</a>`; const o = B.eo && B.eo[0] === id ? B.eo[1] : -1, mx = e[10][0] ? e[10][0][1] : 1;
  return `<h1>${flag(e[2])} ${esc(e[3])}</h1><p class="mu sm">${dayY(e[1])}${e[5] ? ' · ' + t('evPl', e[5].toLocaleString(LANG)) : ''}${e[9] ? ' · ' + esc(e[9]) : ''}</p>${e[4] === 1 ? `<p class="mu sm">${t('jpN')}</p>` : ''}
<div class="c"><h2>🏆 ${t('evBest')}</h2><p class="mu sm">${t('evTap')}</p>${L.map((r, i) => { const n = r[3] >= 0 ? E.dk[r[3]] : '?', c = o === i && r[4] ? evCards(s, r[4]) : null; return `<button class="ply" data-a="evOpen" data-v="${i}" aria-expanded="${o === i}" ${r[4] ? '' : 'disabled'}><b>${r[0]}.</b><span><b>${esc(evName(n))}</b>${r[1] ? `<br><span class="sm mu">${flag(r[2])} ${esc(r[1])}</span>` : ''}</span>${r[4] ? (o === i ? '▴' : '▾') : ''}</button>${c ? `<div class="cg">${c.map(([k, x]) => KX(k, x, s.x)).join('')}</div><div class="bar">${c.every(([k]) => idx(k) != null) ? `<button class="pri" data-a="evUse" data-v="${i}">🧩 ${t('useD')}</button>` : ''}${evDeck(n) ? `<a class="btn" href="#${G}/deck/${encodeURIComponent(evDeck(n)[0])}">📊 ${t('showD')}</a>` : ''}</div>` : ''}`; }).join('')}</div>
${e[10].length ? `<div class="c"><h2>📊 ${t('evDecks')}</h2><p class="mu sm">${t('evDecksP', e[11].toLocaleString(LANG))}</p>${e[10].map(([d, c]) => `<div class="o"><span>${esc(evName(E.dk[d]))}<div class="pb"><i style="width:${c / mx * 100}%"></i></div></span><b>${num1(c / e[11] * 100)}%</b></div>`).join('')}</div>` : ''}`;
};
P.event.get = async y => { const g = G, E = await evGet(); if (!E.s[y] && E.ev.some(e => e[6] === +y)) E.s[y] = await get(`majors-${g}-${+y}.json`); };
P.deck.get = () => evGet().catch(() => 0);  // the deck page also works without it
// how a deck did at the official tournaments
function offi(x) {
  const E = EV[G]; if (!E || !E.now) return ''; const d = E.dk.indexOf(x[1]), r = E.now.d.find(q => q[0] === d), T = d >= 0 && E.top[d]; if (!r && !T) return '';
  return `<div class="c"><h2>🏆 ${t('evT')}</h2>${r ? `<p>${t('offP', num1(r[1] / E.now.n * 100), r[2], r[3])}</p>` : ''}${(T || []).map(([id, p, w]) => { const e = E.ev.find(q => q[0] === id); return `<div class="o"><a href="#${G}/event/${e[6]}/${id}">${flag(e[2])} ${esc(e[3])}<br><span class="sm mu">${esc(w)} · ${dayY(e[1])}</span></a><b>${p}. <span class="mu sm">/ ${e[5].toLocaleString(LANG)}</span></b></div>`; }).join('')}</div>`;
}
Object.assign(A, {
  evMore() { B.en = (B.en || 25) + 25; $('#evs').innerHTML = evList(); }, evNow() { B.nw = 1; const y = scrollY; draw(); scrollTo(0, y); }, evKind(e) { B.ek = e.dataset.v; B.en = 0; const y = scrollY; draw(); scrollTo(0, y); },
  evOpen(e) { const i = +e.dataset.v; B.eo = [R[2], B.eo && B.eo[0] === R[2] && B.eo[1] === i ? -1 : i]; const y = e.getBoundingClientRect().top; draw(); const b = document.querySelector(`[data-a="evOpen"][data-v="${i}"]`); scrollBy(0, b.getBoundingClientRect().top - y); b.focus({preventScroll: true}); },
  evUse(e) { const s = EV[G].s[R[1]], r = s.ev[R[2]][+e.dataset.v]; newDeck(evName(EV[G].dk[r[3]] || '') || t('newD'), Object.fromEntries(evCards(s, r[4]).map(([k, n]) => [X().key[idx(k)], n]))); }
});
document.addEventListener('input', e => { if (e.target.id === 'eq') { clearTimeout(it); it = setTimeout(() => { B.eq = e.target.value; B.en = 0; const o = $('#evs'); if (o) o.innerHTML = evList(); }, 180); } });
document.addEventListener('change', e => { const x = e.target; if (x.id === 'ey') { B.ey = x.value; B.en = 0; $('#evs').innerHTML = evList(); } else if (x.id === 'trd') { LS.s('trd', x.value); draw(); } });
/* ---------- test hand ---------- */
const anyDeck = (kind, id) => { if (kind === 'my') { const x = DK.find(d => d.id === +id); return x && {n: x.n, l: sorted(x.c), e: ''}; } const x = X().m.d.find(d => d[0] === id); return x && {n: dn(x), l: x[8], e: x[12] || ''}; };
const cardsOf = l => l.flatMap(([k, n]) => { const i = idx(k); return i == null ? [] : Array(n).fill(i); }), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, isBas = i => { const f = fOf(i); return f[1] === 0 && f[4] === 0; };
function deal(C) { let m = 0, c; do { c = mix(C.slice()); m++; } while (!c.slice(0, RULE[G].hand).some(isBas) && m < 500); return {c, n: RULE[G].hand, m: G === 'real' ? m - 1 : 0}; }
function handStat(C) {  // the same questions answered by 4,000 shuffled hands
  const N = 4000, H = RULE[G].hand, sup = C.some(i => fOf(i)[9] === 'Supporter'), names = new Set(C.map(i => fOf(i)[0])), ev = C.some(i => fOf(i)[1] === 0 && fOf(i)[4] === 1 && names.has(fOf(i)[5])); let a = 0, b = 0, e = 0;
  for (let k = 0; k < N; k++) { const {c} = deal(C); if (c.slice(0, H).filter(isBas).length === 1) a++; const s = c.slice(0, H + 2); if (s.some(i => fOf(i)[9] === 'Supporter')) b++; if (ev) { const B0 = new Set(c.slice(0, H + 1).filter(isBas).map(i => fOf(i)[0])); if (s.some(i => fOf(i)[4] === 1 && B0.has(fOf(i)[5]))) e++; } }
  const p = x => Math.round(x / N * 100); return [[t('hs1'), p(a)], ...(sup ? [[t('hs2'), p(b)]] : []), ...(ev ? [[t('hs3'), p(e)]] : [])];
}
P.hand = (kind, id) => {
  const d = anyDeck(kind, id), C = d ? cardsOf(d.l) : []; if (C.length < RULE[G].size || !C.some(isBas)) return `<p>${t('gone')}</p><a class="btn" href="#${G}/build">${t('build2')}</a>`; const key = kind + id;
  if (!B.h || B.h.key !== key) B.h = {key, st: handStat(C), ...deal(C)}; const h = B.h, pz = G === 'real' ? 6 : 0, L = h.c.slice(0, h.n), rest = h.c.length - h.n - pz;
  return `<h1>🃏 ${t('hTest')}</h1><p class="mu"><a href="#${G}/${kind === 'my' ? 'edit' : 'deck'}/${encodeURIComponent(id)}">${esc(d.n)}</a></p><div class="c"><h2>${h.n === RULE[G].hand ? t('hStart') : t('hAfter', h.n - RULE[G].hand)}</h2>${h.m ? `<p class="mu sm">${t('hMull', h.m)}</p>` : ''}<div class="cg">${L.map((i, j) => `<div>${K(i, null, {now: 1})}${j >= RULE[G].hand ? `<div class="nm">+${j - RULE[G].hand + 1}</div>` : ''}</div>`).join('')}</div><div class="bar"><button class="pri" data-a="hDraw" ${rest > 0 ? '' : 'disabled'}>＋ ${t('hDraw')}</button><button data-a="hNew">🔀 ${t('hNew')}</button></div>${pz ? `<details ${B.hp ? 'open' : ''}><summary>🎁 ${t('hPrize')}</summary><div class="cg">${h.c.slice(-pz).map(i => K(i)).join('')}</div></details>` : ''}</div>
<div class="c"><h2>📈 ${t('hStat')}</h2>${h.st.map(([n, p]) => `<div class="o"><span>${n}</span><b>${p}%</b></div>`).join('')}</div>${odds(d.l)}`;
};
Object.assign(A, {hDraw() { B.h.n++; const y = scrollY; draw(); scrollTo(0, y); }, hNew() { const [, k, id] = R; Object.assign(B.h, deal(cardsOf(anyDeck(k, id).l))); const y = scrollY; draw(); scrollTo(0, y); }});
/* ---------- Pocket trade helper ---------- */
// rarity for trading: the shiny cards come after the ☆☆☆ cards of their set and are a rarity of their own
let TR = null; const trRar = i => { const d = X(); if (!TR) { TR = []; let s = -1, im = false; d.c.forEach((c, j) => { if (c[0] !== s) { s = c[0]; im = false; } const r = d.r[c[3]]; if (r === '☆☆☆') im = true; TR[j] = /^◊{1,4}$/.test(r) ? r : r === '☆' || r === '☆☆' ? (d.sets[s][0] === 'Sp1' ? '' : im ? '✨'.repeat(r.length) : r) : ''; }); } return TR[i]; };
const spares = () => { const d = X(), by = {}, o = {}; for (const k in COL) { const i = idx(k); if (i != null && COL[k]) (by[d.c[i][2]] = by[d.c[i][2]] || []).push([i, COL[k]]); } const V = r => '◊,◊◊,◊◊◊,◊◊◊◊,☆,✨,☆☆,✨✨'.split(',').indexOf(r);
  for (const f in by) { let keep = 2; for (const [i, n] of by[f].sort((a, b) => V(trRar(b[0])) - V(trRar(a[0])))) { const k = Math.min(keep, n); keep -= k; const r = trRar(i); if (n > k && r) (o[r] = o[r] || []).push([i, n - k]); } } for (const r in o) o[r].sort((a, b) => b[1] - a[1]); return o; };  // everything above 2 of the same card; the rarer pictures stay
function trNeed(l) { const by = {}, no = []; for (const [i, n, f] of l.mis) { const P2 = X().pr[f].filter(j => trRar(j)), O = '◊,◊◊,◊◊◊,◊◊◊◊,☆,✨,☆☆,✨✨'.split(','); if (!P2.length) { no.push([i, n]); continue; } const j = P2.reduce((a, b) => O.indexOf(trRar(b)) < O.indexOf(trRar(a)) ? b : a); (by[trRar(j)] = by[trRar(j)] || []).push([j, n]); } return {by, no}; }
P.trade = () => {
  if (G !== 'pocket') return P.col(); if (!hasCol()) return `<h1>🔁 ${t('trT')}</h1><p>${t('trEmpty')}</p><a class="btn pri" href="#pocket/col">📒 ${t('col2')}</a>`;
  const O = [...DK.filter(x => size(x.c) > 9).map(x => ['my/' + x.id, x.n, sorted(x.c)]), ...X().m.d.map(x => ['top/' + x[0], dn(x), x[8]])].map(x => [...x, lack(x[2])]), miss1 = O.filter(x => x[3].mis.length), cur = O.find(x => x[0] === LS.g('trd', '')) || miss1.slice().sort((a, b) => (a[3].z - a[3].a) - (b[3].z - b[3].a))[0] || O[0], S = spares(), {by, no} = trNeed(cur[3]), T = [];
  const body = '◊,◊◊,◊◊◊,◊◊◊◊,☆,✨,☆☆,✨✨'.split(',').filter(r => by[r]).map(r => { const s = S[r] || []; T.push(`${r} ${t('trNeed')}: ${by[r].map(([i, n]) => `${n}× ${fOf(i)[0]} (${X().key[i]})`).join(', ')}` + (s.length ? `\n${r} ${t('trGive')}: ${s.slice(0, 15).map(([i, n]) => `${n}× ${fOf(i)[0]} (${X().key[i]})`).join(', ')}` : '')); return `<div class="c"><h2>${r} ${t('trNeed')}</h2><div class="cg">${by[r].map(([i, n]) => K(i, n, {own: 1})).join('')}</div><h2>${t('trGive')}</h2>${s.length ? `<div class="cg">${s.slice(0, 16).map(([i, n]) => K(i, n, {own: 1})).join('')}</div>` : `<p class="mu sm">${t('trNone')}</p>`}</div>`; }).join(''); B.tt = T.join('\n\n');
  return `<h1>🔁 ${t('trT')}</h1><p class="mu sm">${t('trP')}</p><select id="trd" style="width:100%" aria-label="${esc(t('deck1'))}">${O.map(([k, n, , l]) => opt(k, `${n} · ${l.a}/${l.z}`, cur[0])).join('')}</select>${cur[3].mis.length ? body : `<p class="w g">✓ ${t('canB')}</p>`}${no.length ? `<div class="c"><h2>🚫 ${t('trNo')}</h2><div class="cg">${no.map(([i, n]) => K(i, n)).join('')}</div></div>` : ''}${T.length ? `<div class="bar"><button data-a="trCopy">📋 ${t('trCopy')}</button></div>` : ''}<p class="mu sm">${t('trRule')}</p>`;
};
A.trCopy = () => copy(B.tt);
