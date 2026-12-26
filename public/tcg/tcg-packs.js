/* Pack opener and album of the opened cards. What is in a pack and how likely: packs.json (tools/tcg/packs.py).
   The album is kept apart from "My cards" (COL): opened cards are only for fun and must not change the deck advice. */
'use strict';
const PACKS = window.PACKS = (() => {
  let ALL = null, OP = null, WAIT = 0; const POOL = {}, H = p => `#${G}/${p}`, SV = () => LS.g('packs-' + G, {n: {}, c: {}, b: []}), D2 = () => ALL[G], num = n => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG);
  const need = async () => { ALL = ALL || await get('packs.json'); };
  /* "1-5,8" or "SVE:1-8" -> card numbers of this page */
  const ids = (s, set) => { const [a, b] = s.includes(':') ? s.split(':') : [set, s], out = []; b.split(',').forEach(r => { const m = r.match(/^(\d+)-(\d+)$/); if (m) for (let i = +m[1]; i <= +m[2]; i++) out.push(idx(a + '-' + i)); else out.push(idx(a + '-' + r)); }); return out.filter(i => i != null); };
  const pool = p => POOL[G + p.i] = POOL[G + p.i] || Object.fromEntries(Object.entries(p.c).map(([k, s]) => [k, ids(s, p.s)]));
  const roll = L => { let r = Math.random() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((r -= x[1]) < 0) return x[0]; return L[L.length - 1][0]; };
  const open = p => { const P1 = pool(p), kind = p.o[roll(p.o.map((k, i) => [i, k[0]]))]; return kind[1].map(s => { const c = roll(s), L = P1[c]; return {i: L[Math.floor(Math.random() * L.length)], c}; }); };
  const FOIL = /^(RV|PB|MB|CF|UF|RF)$/, lv = c => D2().k[c][1], lab = c => D2().k[c][0];
  /* ---------- the album: every card that can come out of a pack, by set ---------- */
  const book = () => { const o = POOL['book' + G]; if (o) return o; const m = new Map(); D2().p.forEach(p => { const P1 = pool(p); for (const c in P1) P1[c].forEach(i => { const s = X().c[i][0]; if (!m.has(s)) m.set(s, new Set()); m.get(s).add(i); }); }); return POOL['book' + G] = new Map([...m].sort((a, b) => X().sets[a[0]][2] < X().sets[b[0]][2] ? 1 : -1).map(([s, S]) => [s, [...S].sort((a, b) => a - b)])); };
  const got = (L, c) => L.reduce((n, i) => n + (c[X().key[i]] ? 1 : 0), 0);
  function keep(p, L) {
    const s = SV(); L.forEach(o => { const k = X().key[o.i]; o.nw = !s.c[k]; s.c[k] = (s.c[k] || 0) + 1; if (lv(o.c) >= 3) s.b.push([k, lv(o.c)]); }); s.n[p.i] = (s.n[p.i] || 0);
    s.b = s.b.map((x, i) => [x, i]).sort((a, b) => b[0][1] - a[0][1] || b[1] - a[1]).slice(0, 24).sort((a, b) => a[1] - b[1]).map(x => x[0]); return s;
  }
  /* ---------- how a pack looks ---------- */
  const set = p => X().sets.find(s => s[0] === p.s), title = p => { const s = setN(set(p)); return p.r ? p.n ? `${s} ${p.n}` : s : p.n ? `${s} · ${nm(p.n)}` : s; };
  const HUE = p => [...p.i].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  const art = p => { const P1 = pool(p); for (const c of ['SIR', 'FUT', 'IR', 'DR', 'P', 'SR', 'RR', 'AR']) { const L = (P1[c] || []).filter(i => X().c[i][4] !== '-' && fOf(i)[1] === 0).sort((a, b) => fOf(b)[3] - fOf(a)[3] || a - b); if (L.length) return L[0]; } for (const i of Object.values(P1).flat()) if (fOf(i)[1] === 0 && /^Mega /.test(fOf(i)[0]) && X().best[X().c[i][2]] >= 0) { const j = X().best[X().c[i][2]]; if (X().c[j][4] !== '-') return j; } return null; };
  function look(p, big) {
    if (p.p) return `<span class="bxp"><img ${big ? '' : 'loading="lazy" '}decoding="async" src="${D2().b + p.p}" alt="" data-bx="${esc(p.i)}"></span>`;
    const i = art(p), s = set(p), u = i != null ? url(i, big, true) : '', logo = !p.r && G === 'real' && s[3] ? `https://assets.tcgdex.net/en/${s[3]}/logo.webp` : '', tx = `<b>${esc(p.r ? p.n || s[1].replace(/ Black Star Promos/, '') : s[1])}</b>`;
    return `<span class="bxp bxw" style="--h:${HUE(p)}">${u ? `<img class="bxa" ${big ? '' : 'loading="lazy" '}decoding="async" src="${u}" alt="" data-bx="-">` : ''}<span class="bxl">${logo ? `<img ${big ? '' : 'loading="lazy" '}src="${logo}" alt="" data-bx="${esc(s[1])}">` : tx}${p.r ? '<small>PROMO</small>' : ''}</span></span>`;
  }
  document.addEventListener('error', e => { const m = e.target, b = m.dataset && m.dataset.bx; if (!b || m.tagName !== 'IMG') return; if (b === '-') return m.remove(); const p = ALL[G].p.find(x => x.i === b); if (p) m.parentElement.outerHTML = look({...p, p: ''}); else { const x = document.createElement('b'); x.textContent = b; m.replaceWith(x); } }, true);
  /* ---------- choose a pack ---------- */
  function list() {
    const s = SV(), pr = B.bxr ? 1 : 0, L = D2().p.filter(p => (p.r || 0) === pr).map((p, i) => [p, i]).sort((a, b) => { const D = p => pr && G === 'pocket' ? p.s : set(p)[2], x = D(a[0]), y = D(b[0]); return x !== y ? (x < y ? 1 : -1) : pr ? b[1] - a[1] : a[1] - b[1]; }).map(x => x[0]), n = B.bxn || 12;
    return `<h1>${t('bxT')}</h1><p class="mu sm">${t('bxP')}</p><div class="bar"><button data-a="bxTab" data-v="0" class="${pr ? '' : 'on'}" aria-pressed="${!pr}">📦 ${t('bxPk')}</button><button data-a="bxTab" data-v="1" class="${pr ? 'on' : ''}" aria-pressed="${!!pr}">🎁 ${t('bxPr')}</button></div>${pr && G === 'real' ? `<p class="sm mu">${t('bxV')}</p>` : ''}<div class="bxg">${L.slice(0, n).map(p => { const A2 = [...new Set(Object.values(pool(p)).flat())]; return `<a href="${H('packs/' + encodeURIComponent(p.i))}">${look(p)}<b>${esc(title(p))}</b><small>${got(A2, s.c)}/${A2.length}</small></a>`; }).join('')}</div>${L.length > n ? `<button data-a="bxMore">${t('moreC')}</button>` : ''}`;
  }
  /* ---------- one pack ---------- */
  function odds(p) {
    const w = p.o.reduce((a, k) => a + k[0], 0), v = {}; p.o.forEach(([kw, S]) => { const no = {}; S.forEach(s => { const z = s.reduce((a, x) => a + x[1], 0); s.forEach(([c, x]) => { no[c] = (no[c] ?? 1) * (1 - x / z); }); }); for (const c in no) v[c] = (v[c] || 0) + kw / w * (1 - no[c]); });
    const g = new Set((p.g || '').split(' ')), f = (c, x) => x > .999 ? '✓ ' + t('bxEv') : (p.q === 'e' || g.has(c) ? '≈ ' : '') + (x > .4 ? Math.round(x * 100) + ' %' : t('bx1', num(Math.round(1 / x) > 20 ? Math.round(1 / x) : Math.round(10 / x) / 10)));
    return `<details class="c"><summary>${t('bxIn')}</summary>${Object.keys(D2().k).filter(c => v[c] && !['EN', 'RV'].includes(c)).map(c => `<div class="o"><span>${esc(lab(c))} <span class="mu sm">· ${num(pool(p)[c].length) + ' ' + t('cards2')}</span></span><b>${f(c, v[c])}</b></div>`).join('')}<p class="sm mu">${t(p.r ? (G === 'real' ? 'bxV' : 'bxPp') : {g: 'bxG', m: 'bxM', e: 'bxE'}[p.q])}</p></details>`;
  }
  const cap = o => `${esc(nm(fOf(o.i)[0]))}<small>${esc(lab(o.c))} · ${esc(X().key[o.i])}</small>`;
  const card = (o, n, big) => { const h = K(o.i, n > 1 ? n : null, {own: X().r[X().c[o.i][3]] === 'Promo', flat: big, big: big && lv(o.c) > 1, now: big}); return FOIL.test(o.c) || lv(o.c) > 1 ? h.replace('class="k ', 'class="k bxf ') : h; };
  const cell = (o, n) => `<div class="bxc l${lv(o.c)}">${card(o, n)}${o.nw ? `<em>${t('bxNew')}</em>` : ''}</div>`;
  const more = p => `<div class="bar bxb"><button class="pri" data-a="bxOpen">📦 ${t('bxGo')}</button><button data-a="bxTen">${t('bx10')}</button><a class="btn" href="${H('album/' + encodeURIComponent(p.s))}">📖 ${t('bxAl')}</a></div>`;
  function one(p) {
    if (!OP || OP.id !== G + p.i) OP = {id: G + p.i, ph: 'pack'}; const head = `<p><a href="${H('packs')}">← ${t('bxAllP')}</a></p>`, s = SV(), A2 = [...new Set(Object.values(pool(p)).flat())];
    if (OP.ph === 'cards') {
      const o = OP.L[OP.at], l = lv(o.c), last = OP.at === OP.L.length - 1;
      return `<div class="bxs"><p class="mu sm">${OP.at + 1} / ${OP.L.length}</p><button class="bxn l${l}" data-a="bxNext" aria-label="${esc(nm(fOf(o.i)[0]))}, ${esc(lab(o.c))}. ${t(last ? 'bxSkip' : 'bxNext')}"><span class="bxt ${l > 2 ? 'slow' : ''}"><span class="bxk" aria-hidden="true"></span><span class="bxv">${card(o, 1, 1)}</span></span></button><p class="bxi ${l > 2 ? 'late' : ''}" aria-live="polite"><b>${cap(o)}</b>${o.nw ? ` <em>${t('bxNew')}</em>` : ''}</p><div class="bar" style="justify-content:center"><button data-a="bxSkip">${t('bxSkip')}</button></div><p class="mu sm">${t('bxNext')}</p></div>`;
    }
    if (OP.ph === 'done') {
      const m = new Map(); OP.L.forEach(o => { const k = o.i + (FOIL.test(o.c) ? 'f' : ''), x = m.get(k); if (x) { x[1]++; x[0].nw = x[0].nw || o.nw; } else m.set(k, [o, 1]); }); const L = [...m.values()].sort((a, b) => lv(b[0].c) - lv(a[0].c) || (b[0].nw ? 1 : 0) - (a[0].nw ? 1 : 0) || a[0].i - b[0].i), nw = L.filter(x => x[0].nw).length, top = OP.many ? L.filter(([o]) => lv(o.c) > 1 || o.nw) : L, rest = OP.many ? L.filter(([o]) => !(lv(o.c) > 1 || o.nw)) : [];
      const cnt = {}; OP.L.forEach(o => { if (lv(o.c) > 1) cnt[o.c] = (cnt[o.c] || 0) + 1; });
      return `${head}<h1>${esc(title(p))}</h1><p class="mu sm">${OP.many ? t('bxTenN', OP.many) + ' · ' : ''}${t('bxNw', nw)}</p>${OP.many && Object.keys(cnt).length ? `<p>${Object.keys(D2().k).filter(c => cnt[c]).reverse().map(c => `<span class="tag">${cnt[c]}× ${esc(lab(c))}</span>`).join('')}</p>` : ''}${more(p)}<div class="cg b">${top.map(([o, n]) => cell(o, n)).join('')}</div>${rest.length ? `<details class="c"><summary>${t('bxRest', rest.reduce((a, x) => a + x[1], 0))}</summary><div class="cg">${rest.map(([o, n]) => cell(o, n)).join('')}</div></details>` : ''}`;
    }
    return `${head}<div class="bxs"><h1>${esc(title(p))}</h1><button class="bxo" data-a="bxOpen" aria-label="${esc(t('bxTap'))}">${look(p, 1)}</button><p><b>${t('bxTap')}</b></p><p class="mu sm">${got(A2, s.c)}/${A2.length} · ${t('bxCnt', num(s.n[p.i] || 0))}</p></div><div class="bar" style="justify-content:center"><button data-a="bxTen">${t('bx10')}</button><a class="btn" href="${H('album/' + encodeURIComponent(p.s))}">📖 ${t('bxAl')}</a></div>${odds(p)}`;
  }
  const cur = () => D2().p.find(p => p.i.toLowerCase() === String(R[1] || '').toLowerCase());
  P.packs = id => { const p = id && cur(); return p ? one(p) : list(); }; P.packs.get = need;
  /* opened cards are saved at once, so closing the page loses nothing */
  function start(n) {
    const p = cur(); if (!p || WAIT) return; const L = []; for (let i = 0; i < n; i++) L.push(...open(p)); const s = keep(p, L); s.n[p.i] += n; if (!LS.s('packs-' + G, s)) return; LS.s('packL-' + G, p.s);
    if (n === 1) { L.forEach((o, i) => { o.z = i; }); L.sort((a, b) => lv(a.c) - lv(b.c) || (b.c === 'EN') - (a.c === 'EN') || a.z - b.z); L.forEach(o => { const u = url(o.i, lv(o.c) > 1); if (u) new Image().src = u; }); }
    const go = () => { WAIT = 0; OP = {id: G + p.i, ph: n > 1 || L.length === 0 ? 'done' : 'cards', L, at: 0, many: n > 1 ? n : 0}; if (cur() === p) { draw(); scrollTo(0, 0); } }, b = $('.bxo'); if (b && n === 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { b.classList.add('go'); WAIT = 1; setTimeout(go, 520); } else go();
  }
  Object.assign(A, {
    bxTab(e) { B.bxr = +e.dataset.v; B.bxn = 0; draw(); }, bxMore() { B.bxn = (B.bxn || 12) + 24; const y = scrollY; draw(); scrollTo(0, y); }, bxOpen() { start(1); }, bxTen() { start(10); },
    bxNext() { if (OP.at < OP.L.length - 1) OP.at++; else OP.ph = 'done'; draw(); }, bxSkip() { OP.ph = 'done'; draw(); scrollTo(0, 0); },
    bxF(e) { B.bxf = e.dataset.v; B.bxm = 0; const y = scrollY; draw(); scrollTo(0, y); }, bxAM() { B.bxm = (B.bxm || 60) + 90; const y = scrollY; draw(); scrollTo(0, y); },
    bxCopy() { const c = SV().c, S = book(), out = []; S.forEach((L, s) => { const M = L.filter(i => c[X().key[i]]); if (M.length) out.push(`${setN(X().sets[s])} (${M.length}/${L.length})\n` + M.map(i => `${c[X().key[i]]}x ${nm(fOf(i)[0])} ${X().key[i]}`).join('\n')); }); copy(out.join('\n\n')); },
    bxDel() { if (confirm(t('bxDelQ'))) { LS.s('packs-' + G, {n: {}, c: {}, b: []}); OP = null; draw(); } }
  });
  /* ---------- album ---------- */
  P.album = key => {
    const s = SV(), S = book(), n = Object.values(s.n).reduce((a, b) => a + b, 0), sets = X().sets, last = key || LS.g('packL-' + G, ''), at = [...S.keys()].find(i => sets[i][0].toLowerCase() === String(last).toLowerCase()) ?? [...S.keys()][0], L = S.get(at), c = i => s.c[X().key[i]] || 0, have = got(L, s.c), f = B.bxf || 'all', V = L.filter(i => f === 'mis' ? !c(i) : f === 'dbl' ? c(i) > 1 : f === 'got' ? c(i) : true), m = B.bxm || 60, all = [...S.values()].reduce((a, L) => a + got(L, s.c), 0), tot = [...S.values()].reduce((a, L) => a + L.length, 0);
    const best = s.b.map((x, i) => [x, i]).sort((a, b) => b[0][1] - a[0][1] || b[1] - a[1]).map(x => x[0][0]).filter((k, i, A) => idx(k) != null && A.indexOf(k) === i).slice(0, 8), rar = new Map(); L.forEach(i => { const r = X().c[i][3], o = rar.get(r) || [0, 0]; o[1]++; if (c(i)) o[0]++; rar.set(r, o); });
    const go = D2().p.filter(p => p.s === sets[at][0]);
    return `<h1>${t('bxAl')}</h1><p class="mu sm">${t('bxAlP')}</p><div class="c"><div class="o"><span>${t('bxOpd')}</span><b>${num(n)}</b></div><div class="o"><span>${t('bxDif')}</span><b>${num(all)} / ${num(tot)}</b></div></div>${n ? '' : `<p><a class="btn pri" href="${H('packs')}">📦 ${t('bxT')}</a></p>`}${best.length ? `<h2>🏆 ${t('bxBest')}</h2><div class="pr">${best.map(k => `<div>${K(idx(k), null, {own: 1})}</div>`).join('')}</div>` : ''}
<div class="c"><select id="als" style="width:100%" aria-label="${esc(t('set'))}">${[...S].map(([i, L]) => opt(sets[i][0], `${setN(sets[i])} (${got(L, s.c)}/${L.length})`, sets[at][0])).join('')}</select><div class="pb" style="margin-top:12px"><i style="width:${have / L.length * 100}%"></i></div><p class="sm mu">${t('gotN', have, L.length)}</p><p>${[...rar].map(([r, [a, b]]) => `<span class="tag ${a === b ? 'ok' : ''}">${esc(X().r[r] === 'None' ? 'Classic' : X().r[r])} ${a}/${b}</span>`).join('')}</p>${go.length ? `<div class="bar">${go.slice(0, 3).map(p => `<a class="btn" href="${H('packs/' + encodeURIComponent(p.i))}">📦 ${esc(p.n ? nm(p.n) : t('bxT'))}</a>`).join('')}${go.length > 3 ? `<a class="btn" href="${H('packs')}">…</a>` : ''}</div>` : ''}<div class="bar">${[['all', 'bxAll'], ['got', 'bxHave'], ['mis', 'bxMis'], ['dbl', 'bxDbl']].map(([k, x]) => `<button data-a="bxF" data-v="${k}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}">${t(x)}</button>`).join('')}</div>${V.length ? `<div class="cg b">${V.slice(0, m).map(i => `<div class="bxm ${c(i) ? '' : 'no'}">${K(i, c(i) || null, {own: 1})}</div>`).join('')}</div>` : `<p class="mu">${t('none')}</p>`}${V.length > m ? `<button data-a="bxAM">${t('moreC')}</button>` : ''}</div>
${n ? `<div class="bar"><button data-a="bxCopy">📋 ${t('bxCopy')}</button><button data-a="bxDel">🗑 ${t('bxDel')}</button></div>` : ''}`;
  };
  P.album.get = need;
  document.addEventListener('change', e => { if (e.target.id === 'als') { B.bxm = 0; history.replaceState(null, '', H('album/' + encodeURIComponent(e.target.value))); route(); } });
  return {open, pool, all: () => D2(), need, odds, n: () => Object.values(SV().c).filter(Boolean).length};
})();
