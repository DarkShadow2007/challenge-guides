/* Cards that are in no pack: event cards of the Wonder Pick (tcg-pick.js), missions and a shop with tickets (1 per opened pack). Everything is free here, also what costs real money in the game.
   packs.json x: {key: 'w' Wonder Pick | 'm' mission | 'p' Premium Pass (real money) | 's' shop | 'g' bundle for real money | 'c' campaign}; anything newer that is still unknown counts as an event ('e') and becomes a mission.
   SV().t = tickets already spent, SV().e = bonus tickets of the daily missions (tcg-daily.js). The shop also has sleeves and album backgrounds (tcg-look.js) */
'use strict';
const EXTRA = window.EXTRA = (() => {
  const num = n => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG), M = {}; let GOT = null;
  const list = () => { const n = PACKS.all().p.length; if (M[G] && M[G].n === n) return M[G].L; const S = new Set(); PACKS.all().p.forEach(p => Object.values(PACKS.pool(p)).forEach(L => L.forEach(i => S.add(i)))); const L = X().c.map((_, i) => i).filter(i => i < X().nc && !S.has(i)); M[G] = {n, L, S: new Set(L)}; return L; };
  const kind = i => { list(); return M[G].S.has(i) ? G === 'real' ? 's' : (PACKS.all().x || {})[X().key[i]] || 'e' : ''; }, of = k => list().filter(i => k.includes(kind(i)));
  const code = i => ({'☆☆☆': 'IM', '☆': 'AR', '☆☆': 'SR'})[X().r[X().c[i][3]]] || (G === 'real' ? 'EN' : 'P'), setOf = i => X().sets[X().c[i][0]];
  /* ---------- event cards of the Wonder Pick: always two together, like in the game ---------- */
  const pairs = () => { const o = {}; of('w').forEach(i => (o[setOf(i)[0]] = o[setOf(i)[0]] || []).push(i)); return Object.values(o).flatMap(L => { const r = []; for (let z = 0; z < L.length; z += 2) r.push(L.slice(z, z + 2)); return r; }); };
  /* ---------- missions: four of them are the ones of the real game, the others our own ---------- */
  const REAL = {'A1-283': ['ka', 'A1', 150], 'C1-183': ['ty', 'C1', 30, 'L'], 'C1-185': ['ty', 'C1', 70, 'P'], 'C1-152': ['ho', 'C1', 5, 'Combee|Vespiquen|Cutiefly|Ribombee|Sweet Honey']};
  function missions() {
    const S = X().sets.filter(s => PACKS.all().p.some(p => p.s === s[0] && !p.r)), z = [0, 0]; let k = 0;
    return of('mpe').map(i => { const key = X().key[i]; if (REAL[key]) return {i, m: REAL[key], real: 1}; const s = S[k % S.length], a = k++ % 4; return {i, m: a === 0 ? ['pk', s[0], 10] : a === 1 ? ['cd', s[0], Math.min(30, Math.floor(s[4] * .4))] : a === 2 ? ['wn', '', ++z[0]] : ['wp', '', ++z[1] * 3]}; }).sort((a, b) => (b.real || 0) - (a.real || 0));
  }
  function state() {
    const s = PACKS.SV(), own = {}; for (const k in s.c) if (s.c[k] > 0) { const i = idA(k); if (i != null) (own[setOf(i)[0]] = own[setOf(i)[0]] || []).push([i, s.c[k]]); }
    const pk = {}; PACKS.all().p.forEach(p => pk[p.s] = (pk[p.s] || 0) + (s.n[p.i] || 0)); const wins = Object.values(LS.g(G === 'real' ? 'rec-r' : 'rec', {})).reduce((a, x) => a + (x[0] || 0), 0);
    return {s, tk: Object.values(s.n).reduce((a, b) => a + b, 0) + (s.e || 0) - (s.t || 0), at: ([a, set, n, q]) => { const L = own[set] || [], sum = f => L.filter(([i]) => f(fOf(i))).reduce((a, x) => a + x[1], 0); return a === 'pk' ? pk[set] || 0 : a === 'cd' ? L.length : a === 'wn' ? wins : a === 'wp' ? s.w || 0 : a === 'ka' ? GOALS.kanto(L.map(([i]) => fOf(i)[0])) : a === 'ty' ? sum(f => f[1] === 0 && f[2].includes(q)) : sum(f => q.split('|').includes(f[0])); }};
  }
  const say = ([a, set, n, q]) => { const s = set && esc(setN(X().sets.find(x => x[0] === set))); return a === 'pk' ? t('exPk', n, s) : a === 'cd' ? t('exCd', n, s) : a === 'wn' ? t('exWn', n) : a === 'wp' ? t('exWp', n) : a === 'ka' ? t('exKa', n, s) : a === 'ty' ? t('exTy', n, en(q), s) : t('exHo', n, q.split('|').map(x => esc(nm(x))).join(', '), s); };
  const go = ([a, set]) => a === 'wn' ? `#${G}/play` : a === 'wp' ? `#${G}/pick` : `#${G}/packs/${encodeURIComponent(PACKS.all().p.find(p => p.s === set && !p.r).i)}`;
  /* prices: normal shop cards are cheap and can be bought again and again (in the game too), what was given away or sold for real money is expensive and there is only one */
  const SHOP = 'sgc', multi = i => kind(i) === 's', price = i => { const f = fOf(i), k = kind(i); return G === 'real' ? 3 : k === 'g' || / ex$/.test(f[0]) ? 250 : f[1] === 0 ? 100 : k === 'c' ? 40 : f[9] === 'Supporter' ? 15 : 10; };
  // how rare a card counts when duplicates are traded for it (0-5)
  const rank = i => { const f = fOf(i), k = kind(i); return G === 'real' ? 1 : Math.max(PACKS.lv(code(i)), 'gpmce'.includes(k) ? / ex$/.test(f[0]) ? 5 : f[1] === 0 ? 4 : 3 : 2); };
  const from = i => { const k = kind(i); return G === 'real' || k === 'e' ? '' : `<span class="mu sm">${t('exG')}: ${t({w: 'exGw', m: 'exGm', p: 'exGp', s: 'exGs', g: 'exGg', c: 'exGc'}[k])}</span>`; };
  // the part with the bar and the button, for the lists and for the big card
  function deal(i, Z) {
    const k = X().key[i], kd = kind(i), got = Z.s.c[k] > 0; if (kd === 'w') return `<a class="btn pri" href="#${G}/pick/${encodeURIComponent(k)}">🎴 ${t('wpT')}</a>`; const ok = `<b class="ok">✓ ${t('exOk')}${Z.s.c[k] > 1 ? ' ×' + num(Z.s.c[k]) : ''}</b>`; if (got && !multi(i)) return ok;
    if (SHOP.includes(kd)) { const c = price(i); return `${got ? `<p>${ok}</p>` : ''}<button class="${Z.tk >= c && !got ? 'pri' : ''}" data-a="exGet" data-k="${esc(k)}" ${Z.tk >= c ? '' : 'disabled'}>🎟️ ${num(c)}${got ? ' · ' + t('exMo') : ''}</button>${multi(i) ? '' : ` <span class="mu sm">${t('exOn')}</span>`}`; }
    const x = missions().find(x => x.i === i), n = x.m[2], v = Math.min(n, Z.at(x.m)); return `<p class="sm">${x.real ? '⭐ ' : ''}${say(x.m)}</p><div class="pb"><i style="width:${v / n * 100}%"></i></div><div class="o"><b>${num(v)}/${num(n)}</b>${v >= n ? `<button class="pri" data-a="exGet" data-k="${esc(k)}">🎁 ${t('exC')}</button>` : `<a class="btn" href="${go(x.m)}">${t('exGo')} ›</a>`}</div>`;
  }
  const ready = () => { const Z = state(); return missions().filter(x => !Z.s.c[X().key[x.i]] && Z.at(x.m) >= x.m[2]).length; };
  const box = i => { if (!kind(i)) return ''; const Z = state(); return `<h2>🎁 ${t('exH')}</h2>${from(i)}<div class="exd">${deal(i, Z)}</div>${SHOP.includes(kind(i)) ? `<p class="mu sm">${t('exTk', num(Z.tk))} · ${t('exTp')}</p>` : ''}`; };
  P.extra = (tab, sub) => {
    const Z = state(), T = [['w', '🎴', 'wpT'], ['mpe', '🎯', 'exM'], [SHOP, '🎟️', 'exS']].filter(x => x[0] !== 'w' || of('w').length), cur = (T.find(x => x[0][0] === tab) || T.find(x => x[0] === 'mpe') || T[0])[0], L = of(cur), c = i => Z.s.c[X().key[i]] || 0, hd = `<p><a href="#${G}/packs">← ${t('bxAllP')}</a> <span style="float:right">${SFX.btn()}</span></p>`;
    if (GOT) { const o = GOT; setTimeout(() => PACKS.show($('.bxn'), o), 0); return `${hd}<div class="bxs">${PACKS.big(o, 'exBack', t('exB'))}<p class="bxi" aria-live="polite"><b>${PACKS.cap(o)}</b></p><div class="bar" style="justify-content:center"><button class="pri" data-a="exBack">${t('exB')}</button></div>${PACKS.won()}</div>`; }
    const card = i => K(i, c(i) > 1 ? c(i) : null, {own: 1}), all = list(), n = all.filter(c).length;
    let s = `${hd}<h1>🎁 ${t('exMS')}</h1><div class="bar">${T.map(([k, e, x]) => `<a class="btn ${k === cur ? 'on' : ''}" ${k === cur ? 'aria-current="page"' : ''} href="#${G}/extra/${k[0]}">${e} ${t(x)}${(n => n ? ` <span class="tag ok">${n}</span>` : '')(k === 'mpe' && k !== cur ? ready() + DAILY.ready() : 0)}</a>`).join('')}</div>`;
    const top = `<h2>${t('exT')} <span class="mu sm">${n}/${all.length}</span></h2><div class="pb"><i style="width:${n / all.length * 100}%"></i></div><p class="mu sm">${t(G === 'real' ? 'exPr' : 'exP')}</p>`, shelf = cur === SHOP && 'vam'.includes(sub) ? sub : 'c';
    if (cur === 'w') return `${s}${top}<p class="sm">${t('exWt')}</p>${pairs().sort((a, b) => a.every(c) - b.every(c)).map(L => `<div class="c exw">${L.map(i => `<span class="bxm ${c(i) ? '' : 'no'}">${card(i)}</span>`).join('')}<a class="btn ${L.every(c) ? '' : 'pri'}" href="#${G}/pick/${encodeURIComponent(X().key[L[0]])}">🎴 ${t('exPl')}</a></div>`).join('')}`;
    const R1 = i => { if (c(i)) return 2; if (cur === SHOP) return Z.tk >= price(i) ? 0 : 1; const x = MS.find(x => x.i === i); return Z.at(x.m) >= x.m[2] ? 0 : x.real ? .5 : 1; }, MS = missions();
    if (cur === SHOP) { s += `<p><b>🎟️ ${t('exTk', num(Z.tk))}</b> <span class="mu sm">${t('exTp')}</span></p><div class="bar">${[['c', '🎴', 'lkC'], ['v', '🎨', 'lkV'], ['a', '🖼️', 'lkA'], ['m', '⚔️', 'lkM']].map(([k, e, x]) => `<a class="btn ${k === shelf ? 'on' : ''}" ${k === shelf ? 'aria-current="page"' : ''} href="#${G}/extra/s${k === 'c' ? '' : '/' + k}">${e} ${t(x)}</a>`).join('')}</div>`; if (shelf !== 'c') return s + SKIN.shelf(shelf, Z.tk); s += top; } else { s += DAILY.view(); if (!MS.length) return s; s += `${top}<p class="sm">${t('exMt')}</p>`; }
    return s + (cur === SHOP ? L : MS.map(x => x.i)).map((i, z) => [i, R1(i), z]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([i]) => `<div class="c exm"><span class="bxm ${c(i) ? '' : 'no'}">${card(i)}</span><div><b>${esc(nm(fOf(i)[0]))}</b> <span class="mu sm">${esc(X().key[i])}</span><br>${from(i)}<div class="exd">${deal(i, Z)}</div></div></div>`).join('');
  };
  P.extra.get = PACKS.need;
  Object.assign(A, {
    exGet(e) {
      const i = idA(e.dataset.k), k = X().key[i], Z = state(), kd = kind(i); if (Z.s.c[k] && !multi(i)) return; const shop = SHOP.includes(kd), c = shop ? price(i) : 0; if (shop ? Z.tk < c : !missions().some(x => x.i === i && Z.at(x.m) >= x.m[2])) return;
      const o = {i, c: code(i)}; if (!PACKS.take({i: 'x', s: setOf(i)[0]}, [o], 'x', 0)) return; if (c) { const s = PACKS.SV(); s.t = (s.t || 0) + c; LS.s('packs-' + G, s); }
      GOT = o; const to = `#${G}/extra/${shop ? 's' : 'm'}`; if (location.hash === to) { draw(); scrollTo(0, 0); } else location.hash = to;
    },
    exBack() { GOT = null; draw(); scrollTo(0, 0); }
  });
  return {list, kind, pairs, box, ready, missions, state, code, rank};
})();
