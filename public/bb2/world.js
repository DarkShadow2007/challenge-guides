/* World tab: every place, trainer, item, legendary, venue, Warp Ride grade and secret from the hack's documentation.
   Data comes from world.json, loaded the first time the tab opens. */
window.WORLD = function (X) {
  const { tr, E } = X;
  let W = null, LOADING = null, FAIL = 0;
  let ACF = X.LS.g('wac', 0), SUB = X.LS.g('wsub', 'a'), AQ = '', APH = X.LS.g('wph', 'all'), IQ = '', ICAT = 'all', LF = 'all', VSEL = 0;
  let TQ = '', TRG = X.LS.g('wtrg', 'all'), TBS = X.LS.g('wtbs', 0), TNB = X.LS.g('wtnb', 0), TNOW = X.LS.g('wtnow', 0), TMO = 0, TCL = '';
  const VT = {};
  const SUBS = [['a', '🗺️', 'wsA'], ['t', '🧑', 'wsT'], ['i', '🎒', 'wsI'], ['l', '🌟', 'wsL'], ['v', '🏟️', 'wsV'], ['w', '🌀', 'wsW'], ['s', '🤫', 'wsS'], ['f', '✨', 'wsF']].filter(x => !window.GAME.grp || 'atil'.includes(x[0]));
  const G = window.GAME, POST = G.leaders.length, SIDE = new Map(G.sidePhases);
  const CAP = Object.fromEntries(G.leaders.map((n, i) => [n, i]));
  const CATK = { 'Tools': 'wcTools', 'Form Items': 'wcForm', 'Mega Stones': 'wcMega', 'Cosplay Pikachu Costumes': 'wcCos', 'Evolution Items': 'wcEvo', 'Stat Items': 'wcStat', 'Battle Items': 'wcBattle', 'Cheats': 'wcCheat', 'TM': 'wcTM', 'Held': 'wcHeld' };
  const base = n => String(n || '').split(':')[0].trim();
  const low = s => X.KF ? X.KF(s || '') : String(s || '').toLowerCase();
  const capSt = c => { const m = /^Pre-(.+)$/.exec(c || ''); return m && CAP[m[1]] != null ? CAP[m[1]] : null; };
  const needSt = n => { if (typeof n === 'number') return n; const l = low(n); if (/any time/.test(l)) return 0; const m = /(\d+) badge/.exec(l); return m ? +m[1] : POST; };
  const phL = p => SIDE.has(p) ? tr(SIDE.get(p)) : p === 'post' ? tr('wPost') : p === 'pre post' ? tr('wStory') + ' · ' + tr('wPost') : tr('wStory');
  const mineKeys = () => { const M = X.getMine(); const s = new Set(); if (M) (M.party || []).concat(M.box || []).forEach(c => s.add(c.k)); if (X.runK) for (const k of X.runK()) s.add(k); return s; };
  const placeRe = n => new RegExp('(^|[^\\w])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w\\d])');

  function load() {
    if (W) return Promise.resolve(W);
    if (!LOADING) LOADING = fetch(G.files.world).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => { W = j; prep(); return W; }).catch(e => { LOADING = null; FAIL = 1; throw e; });
    return LOADING;
  }

  function prep() {
    // the ROM writes "PKMN" as two private glyphs (⒆⒇); show it as a word
    const fixC = t => { if (t && typeof t.c === 'string') t.c = t.c.replace(/⒆⒇/g, 'Pokémon'); };
    W.areas.forEach(a => (a.tr || []).forEach(fixC)); (W.venues || []).forEach(v => (v.b || []).forEach(b => fixC(b.tr))); (W.warp || []).forEach(x => fixC(x.tr));
    W.areas.forEach(a => a.tr.forEach(t => { t.plc = a.n; })); // for the picture behind the battle (scene.js)
    W.A = new Map(W.areas.map(a => [a.n, a]));
    W.WILD = new Map();
    for (const [k, L] of Object.entries(X.ENC)) for (const e of L) { const b = base(e[0]); if (!W.WILD.has(b)) W.WILD.set(b, []); W.WILD.get(b).push([k].concat(e)); }
    W.ST = new Map();
    W.areas.forEach(a => { const s = a.tr.map(t => capSt(t.cap)).filter(x => x != null); if (s.length) W.ST.set(a.n, Math.min(...s)); });
    // every item, with where and from how many badges
    const I = [], seen = new Set();
    W.items.forEach(([n, w, st, cat]) => { I.push({ n, w, st, cat }); seen.add(n); });
    Object.entries(X.TMS).forEach(([k, v]) => I.push({ n: k, mv: v[0], w: v[1], st: v[2], cat: 'TM' }));
    Object.entries(X.VLOC).forEach(([k, w]) => {
      if (/^(TM|HM)\d/.test(k)) { if (!X.TMS[k]) I.push({ n: k, mv: X.tmMove(k), w, st: X.VTM[k] ?? POST, cat: 'TM' }); }
      else I.push({ n: k, w, st: X.VIT[k] ?? POST, cat: seen.has(k) ? 'Battle Items' : 'Held', b2: 1 });
    });
    I.forEach(x => { x.q = low([x.n, x.mv || '', x.w].join(' ')); });
    W.I = I.sort((a, b) => a.st - b.st || String(a.n).localeCompare(String(b.n), undefined, { numeric: true }));
  }

  // ---------- shared bits ----------
  function itemName(x) { return /^(TM|HM)\d/.test(x.n) ? x.n + (x.mv ? ' ' + X.LM(x.mv) : '') : X.LI(x.n); }
  function itemOwn(x) { return /^(TM|HM)\d/.test(x.n) ? X.ownTM(x.n) : X.ownIt(x.n); }
  function itemLi(x) {
    const own = itemOwn(x);
    const ic = X.itemTag(x.n, x.mv);
    return `<li class="wit${own ? ' own' : ''}${ic ? ' wic' : ''}">${ic}<span><b>${own ? '✓ ' : ''}${E(itemName(x))}</b> <span class="pill">${E(X.stW(x.st))}</span><br><span class="mu sm">${E(X.LOs(x.w))}${x.b2 ? ' · ' + E(tr('wB2')) : ''}</span></span></li>`;
  }
  // a Pokémon chip: its picture, ✓ when your save's Pokédex has it caught (else: when it's in your party or box)
  const caughtSp = k => { const C = X.dexC(); return C ? C.has(parseInt(k, 10)) : null; };
  function monChip(k, n, extra, own) {
    const m = X.BYK.get(k), c = caughtSp(k), ok = c == null ? own : c, im = m ? X.sprTag(m.k, 0, 'wsp', '') : '';
    return `<span class="wmon${own ? ' own' : ''}${ok ? ' cg' : ''}${im ? ' wpi' : ''}">${im}${ok ? '✓ ' : ''}${E(m ? X.LP(m.n) : n)}${extra ? ' <span class="mu">' + E(extra) + '</span>' : ''}</span>`;
  }
  function starterVi(t) {
    const S = X.getStarter(); if (S == null || t.v.length < 3 || t.v.length % 3) return 0;
    const line = v => { for (const p of v[1]) { const sp = parseInt(p[0], 10); const l = G.starters.lines.findIndex(x => x.includes(sp)); if (l >= 0) return l; } return -1; };
    const ls = t.v.slice(0, 3).map(line); if (new Set(ls).size !== 3 || ls.includes(-1)) return 0;
    return S;
  }
  // which team to show first: the one for your difficulty (Normal / Challenge Mode), else the one for your starter
  function defVi(t) { if (t.v.length > 1 && t.v.some(v => /Challenge/.test(v[0]))) { const d = X.dif(), i = t.v.findIndex(v => d === 'c' ? /Challenge/.test(v[0]) : !/Challenge/.test(v[0])); if (i >= 0) return i; } return starterVi(t); }
  const winSet = () => { const M = X.getMine(); return M && M.wins ? (winSet.c && winSet.c.at === M.at ? winSet.c.s : (winSet.c = { at: M.at, s: new Set(M.wins) }).s) : null; };
  // beaten: from your save, your own ticks on trainer cards, or a ticked boss. One set of each per drawing.
  const tIds = t => t.v.map(v => v[2]).filter(Boolean);
  const MAN = () => { const a = X.LS.g('trbeat', []); return new Set(Array.isArray(a) ? a : []); };
  let BSC = null;
  const bsets = () => BSC || (BSC = { w: winSet() || new Set(), m: MAN(), b: X.bossBeatIds(), B: X.bossIds() });
  const fromSave = (t, S) => tIds(t).some(i => (S || bsets()).w.has(i));
  const beaten = (t, S) => { S = S || bsets(); return tIds(t).some(i => S.w.has(i) || S.m.has(i) || S.b.has(i)); };
  const isBoss = (t, S) => tIds(t).some(i => (S || bsets()).B.has(i));
  /* prize money (main games up to HeartGold/SoulSilver): of the team shown, and up to the last rematch */
  const again = t => t.v.length > 1 && /^Rematch/.test(t.v[1][0]) || /^(Elite Four|Champion)$/.test(t.c), yen = n => '¥' + X.nf(n);
  const pzT = (t, vi) => { const a = t.pz[Math.min(vi, t.pz.length - 1)], m = Math.max(...t.pz); return a ? '💰 ' + yen(a) + (m > a && again(t) ? ' → ' + yen(m) : '') : ''; };
  const pzBest = t => !t.pz ? 0 : again(t) && X.getST() >= POST ? Math.max(...t.pz) : again(t) && t.pz[1] || t.pz[0];
  /* a whole place in a row: everyone there you can meet by now (rematches and trainers of later parts stay out), the big battles last */
  const trSt = (a, t) => capSt(t.cap) ?? (t.cap === 'Post-game' ? POST : W.ST.get(a.n) ?? 0), byNow = a => { const m = Math.max(Math.min(X.getST(), POST), Math.min(...a.tr.map(t => trSt(a, t)))); return a.tr.filter(t => trSt(a, t) <= m); };
  function rowOf(a) {
    if (!X.gauntlet || !a) return []; const S = bsets(), st = t => trSt(a, t), L = a.tr.filter(t => !/^Multi/.test(t.tag || '') && t.v.some(v => v[1].some(p => p[0]))); if (L.length < 2) return [];
    const m = Math.max(Math.min(X.getST(), POST), Math.min(...L.map(st))), R = L.filter(t => st(t) <= m), op = R.filter(t => !beaten(t, S)), Q = op.length > 1 ? op : R;
    return Q.length < 2 ? [] : [Q.filter(t => !isBoss(t, S)).concat(Q.filter(t => isBoss(t, S))), Math.max(...Q.map(st))];
  }
  const rowB = a => { const R = rowOf(a); return R.length ? `<button type="button" data-wrow="${W.areas.indexOf(a)}">🏃 ${E(tr('gnAll', R[0].length))}</button>` : ''; };
  const leftOf = (a, S) => a.tr.filter(t => !beaten(t, S)).length;
  const leftP = (a, S) => { const n = leftOf(a, S); return `<span class="pill tgc${n ? '' : ' done'}">${n ? E(tr('wLeft', n)) : '✓'}</span>`; };
  const actB = a => { const S = bsets(), n = byNow(a).filter(t => !beaten(t, S)).length; return `<div class="tb">${rowB(a)}${a.tr.some(t => tIds(t).length) ? `<button type="button" data-wall="${W.areas.indexOf(a)}|${n ? 1 : 0}">${n ? '✓ ' + E(tr('wAllT')) : '↩ ' + E(tr('wAllU'))}</button>` : ''}</div>`; };
  const trName = t => { const tn = /^\d+ trainers$/.test(t.n) ? txt(t.n) : X.LTN ? X.LTN(t.n, t.c) : t.n; if (t.c === t.n) return tn; return t.c === 'Pokémon Trainer' ? (t.n === 'Rival' ? X.LC('Rival') : tn) : X.LC(t.c) + ' ' + tn; };
  function trSum(t, id, S) {
    S = S || bsets();
    const nm = trName(t), ids = tIds(t), bt = beaten(t, S), sv = fromSave(t, S);
    const bits = [t.cap ? txt(X.capL(t.cap)) : '', X.FMT ? X.FMT(t.tag) : t.tag, (t.x || []).map(txt).join(' · ')].filter(Boolean).join(' · ');
    const pz = t.pz ? pzT(t, id ? VT[id] ?? defVi(t) : 0) : '';
    const vi = id ? (VT[id] ?? defVi(t)) : 0, v = t.v[Math.min(vi, t.v.length - 1)], team = v ? v[1] : [];
    const lab = tr(sv ? 'wBeat' : 'wTick', nm);
    const strip = team.map(p => { const m = X.BYK.get(p[0]), n = m ? X.LP(m.n) : p[1];
      return `<span class="tsm">${m && X.sprHas(m.k) ? `<img data-spr="${E(m.k)}" alt="${E(n)}" title="${E(n)}">` : `<i style="background:${m ? X.TC[m.t[0]] : '#999'}"></i>${E(n)}`}<small>${X.lvA(p)}</small></span>`; }).join('');
    return `<span class="tcs">${ids.length ? `<input type="checkbox" class="tck" data-wbeat="${E(id || '')}"${bt ? ' checked' : ''}${sv ? ' disabled' : ''} aria-label="${E(lab)}" title="${E(lab)}">` : ''}${X.trPicH ? X.trPicH(t.p || X.trOf && X.trOf(t)) : ''}<span class="tcm"><b>${E(nm)}</b>${isBoss(t, S) ? ` <span class="bchip">${E(tr('wBoss'))}</span>` : ''}${t.chg && X.updChip ? X.updChip(t.chg) : ''}${bits || pz ? `<br><span class="mu sm">${E([bits, pz].filter(Boolean).join(' · '))}</span>` : ''}${strip ? `<span class="tstrip">${strip}</span>` : ''}</span></span>`;
  }
  function trBody(t, id) {
    const vi = VT[id] ?? defVi(t);
    const P = X.mineSets('party');
    const v = t.v[Math.min(vi, t.v.length - 1)];
    let h = '';
    if (t.v.some(x => x[1].some(p => p[0]))) h += `<div class="tb"><button type="button" class="on" data-wbat="${E(id)}">⚔️ ${E(tr('wBat'))}</button></div>`;
    if (t.v.length > 1) h += `<div class="tb">${t.v.map((x, j) => `<button type="button" data-wvt="${E(id)}|${j}" class="${j === vi ? 'on' : ''}">${E(txt(X.LV(x[0])) || '#' + (j + 1))}</button>`).join('')}</div>`;
    if (t.chg && X.updH) h += X.updH(t.chg, Math.min(vi, t.v.length - 1));
    if (t.note) h += `<p class="mu sm">${E(txt(t.note))}</p>`;
    if (t.tag && X.fmtH && v) h += X.fmtH(t.tag, v[1].map(p => { const m = X.BYK.get(p[0]); return { m, n: p[1], lv: X.lvA(p), ab: p[3], it: p[4], mv: p[5], nat: p[6], iv: p[8] == null || p[8] === '' ? null : Array.isArray(p[8]) ? p[8] : [0, 0, 0, 0, 0, 0].map(() => p[8]), ev: p[9] || null, t: m ? m.t : [] }; }), null, t, {t, vi: Math.min(vi, t.v.length - 1)});
    if (v && v[2] && X.calcH) h += X.calcH(v[2]);
    if (t.who) h += `<details class="ex"><summary>${E(tr('wWho'))}</summary><p class="sm">${E(t.who.replace(/\(([^)]+)\)/g, (m, c) => '(' + X.LC(c) + ')'))}</p></details>`;
    if (v) { const F = v[1].map(p => { const m = X.BYK.get(p[0]); return { m, n: p[1], lv: X.lvA(p), ab: p[3], it: p[4], mv: p[5], nat: p[6], iv: p[8] == null || p[8] === '' ? null : Array.isArray(p[8]) ? p[8] : [0, 0, 0, 0, 0, 0].map(() => p[8]), ev: p[9] || null, t: m ? m.t : [] }; });
      h += `<div class="tfoes">${F.map(f => X.foeH(f, 0, 0, P.length ? P : null)).join('')}</div>` + X.foeApH(F); }
    if (t.sets) h += `<p class="sm"><b>${E(tr('wSets'))}</b></p><ul class="wsets">${t.sets.map(s => { const i = s.indexOf(':'); const n = i > 0 ? s.slice(0, i) : s; const k = X.byName(n); return `<li class="sm"><b>${E(k ? X.LP(n) : n)}</b>${E(i > 0 ? s.slice(i) : '')}</li>`; }).join('')}</ul>`;
    return h;
  }
  function trCard(t, id, S) { S = S || bsets(); return `<details class="wtr${beaten(t, S) ? ' beat' : ''}" data-wtr="${E(id)}"><summary>${trSum(t, id, S)}</summary><div class="wtb"></div></details>`; }

  // ---------- areas ----------
  function areaMatch(n, ph, q) {
    const ST = X.getST();
    if (ACF) { const C = X.dexC(); if (C && !wildFor(n).some(e => !C.has(parseInt(e[0], 10)))) return false; }
    if (APH === 'now') { const s = W.ST.get(n); if (s == null || s !== Math.min(ST, POST) || SIDE.has(ph)) return false; }
    else if (APH !== 'all' && !(ph === APH || (APH === 'pre' && ph === 'pre post') || (APH === 'post' && ph === 'pre post'))) return false;
    if (!q) return true;
    if (low(n).includes(q) || low(X.LL(n)).includes(q)) return true;
    const a = W.A.get(n);
    if (a && a.tr.some(t => low(t.n + ' ' + t.c + ' ' + X.LC(t.c) + ' ' + (X.LTN ? X.LTN(t.n, t.c) : '')).includes(q) || t.v.some(v => v[1].some(p => low(p[1]).includes(q) || low(X.LP(p[1])).includes(q) || NAMES.hit(p[1], q))))) return true;
    return wildFor(n).some(e => { const m = X.BYK.get(e[0]); return m && (low(m.n).includes(q) || low(X.LP(m.n)).includes(q) || NAMES.hit(m.n, q)); });
  }
  function wildFor(n) { const L = W.WILD.get(base(n)) || []; if (!n.includes(':')) return L; const f = L.filter(e => e[1] === n || e[1].startsWith(n)); return f.length ? f : L; }
  function areaItems(n) { const re = placeRe(n); return W.I.filter(x => re.test(x.w)); }
  function areaLegs(n) { const re = placeRe(n); return W.legends.concat(W.secrets).filter(l => re.test(l.where || '')); }
  function areaSum(n, ph) {
    const S = bsets(), a = W.A.get(n), wild = wildFor(n), nt = a ? a.tr.length : 0, nb0 = a ? a.tr.filter(t => beaten(t, S)).length : 0, ni = areaItems(n).length, nl = areaLegs(n).length;
    const s = W.ST.get(n), now = s != null && s === Math.min(X.getST(), POST) && !SIDE.has(ph);
    const sp = [...new Set(wild.map(e => e[0]))], C = X.dexC(), nc = C ? sp.filter(k => C.has(parseInt(k, 10))).length : null;
    return `<b>${now ? '📍 ' : ''}${E(X.LL(n))}</b> <span class="pill">${E(phL(ph))}</span><br><span class="mu sm">🌿 ${nc != null && sp.length ? nc + '/' + sp.length : sp.length} ${nt || !window.GAME.grp ? '· 🧑 ' + (nt ? nb0 === nt ? '✓' : E(tr('wLeft', nt - nb0)) : 0) : ''} ${ni || !window.GAME.grp ? ' · 🎒 ' + ni : ''}${nl ? ' · 🌟 ' + nl : ''}</span>${X.runS && X.runS(n) ? ` <span class="sm">${X.runS(n)}</span>` : ''}`;
  }
  function areaBody(n) {
    const a = W.A.get(n), wild = wildFor(n), own = mineKeys();
    let h = '';
    if (wild.length) {
      const G = new Map();
      wild.forEach(([k, area, meth, odds, lo, hi, post]) => { const sub = area.includes(':') ? X.LL(area.split(':').slice(1).join(':').trim()) + ' · ' : ''; const g = sub + X.LMe(meth); if (!G.has(g)) G.set(g, []); G.get(g).push([k, odds, lo, hi, post]); });
      const C = X.dexC(), miss = C ? [...new Set(wild.map(e => e[0]))].filter(k => !C.has(parseInt(k, 10))) : null;
      h += (X.runB ? X.runB(n) : '') + `<h4>🌿 ${E(tr('wWild'))}</h4>`;
      if (miss) h += miss.length ? `<details class="wnc"><summary>🔎 ${E(tr('wNotC', miss.length))}</summary><div class="wmons">${miss.map(k => { const best = wild.filter(e => e[0] === k).sort((a, b) => parseFloat(b[3]) - parseFloat(a[3]))[0]; return monChip(k, k, best ? X.LMe(best[2]) + (best[3] ? ' · ' + best[3] : '') : '', own.has(k)); }).join('')}</div></details>` : `<p class="ok sm">✓ ${E(tr('wAllC'))}</p>`;
      h += [...G].map(([g, L]) => `<p class="sm mu">${E(g)}${/Fishing/.test(g) ? ' · ' + E(tr('rodN')) : ''}</p><div class="wmons">${L.sort((x, y) => parseFloat(y[1]) - parseFloat(x[1])).map(([k, odds, lo, hi]) => monChip(k, k, [odds, hi ? tr('srcLv', lo + (hi !== lo ? '–' + hi : '')) : ''].filter(Boolean).join(' · '), own.has(k))).join('')}</div>`).join('');
    }
    if (a && a.tr.length) h += `<h4>🧑 ${E(tr('wTr'))} (${a.tr.length})</h4>` + actB(a) + a.tr.map((t, i) => trCard(t, 'a|' + W.areas.indexOf(a) + '|' + i)).join('');
    const it = areaItems(n);
    if (it.length) h += `<h4>🎒 ${E(tr('wIt'))}</h4><ul class="wits">${it.map(itemLi).join('')}</ul>`;
    const lg = areaLegs(n);
    if (lg.length) h += `<h4>🌟 ${E(tr('wLg'))}</h4>` + lg.map(legCard).join('');
    return h || `<p class="mu">${E(tr('wNone'))}</p>`;
  }
  function areasH() {
    const q = low(AQ.trim());
    const ph = [['all', 'wAll'], ['now', 'wNow'], ['pre', 'wStory'], ['post', 'wPost'], ...G.sidePhases];
    const L = W.order.filter(([n, p]) => areaMatch(n, p, q));
    return `<input id="waq" type="search" placeholder="${E(tr('wQ'))}" value="${E(AQ)}" aria-label="${E(tr('wQ'))}"><div class="tb wph">${ph.map(([k, l]) => `<button type="button" data-wph="${k}" class="${APH === k ? 'on' : ''}">${E(tr(l))}</button>`).join('')}</div>${X.dexC() ? `<div class="tb"><button type="button" data-wac="1" aria-pressed="${!!ACF}" class="${ACF ? 'on' : ''}">🔎 ${E(tr('wStillC'))}</button></div>` : ''}
<div id="wal">${L.length ? L.map(([n, p]) => `<details class="warea" data-warea="${E(n)}"><summary>${areaSum(n, p)}</summary><div class="wab"></div></details>`).join('') : `<p class="mu">${E(tr('wNone'))}</p>`}</div>`;
  }

  // ---------- trainers: every trainer by area, with filters and beaten ticks ----------
  function tText(a, t) {
    const L = X.lang(); if (t._ql === L) return t._q;
    const ns = [t.n, t.c, X.LC(t.c), X.LTN ? X.LTN(t.n, t.c) : '', a.n, X.LL(a.n)];
    for (const v of t.v) for (const p of v[1]) { const m = X.BYK.get(p[0]); ns.push(p[1], m ? X.LP(m.n) : '', p[3] || '', p[3] ? X.LAb(p[3]) : '', p[4] || '', p[4] ? X.LI(p[4]) : ''); for (const id of p[5] || []) { const n = X.mvN(id); if (n) ns.push(n, X.LM(n)); } }
    t._q = low(ns.join(' | ')); t._ql = L; return t._q;
  }
  function tMatch(a, t, q, S) {
    if (TRG === 'johto' ? a.ph !== 'johto' : TRG === 'unova' ? a.ph === 'johto' : false) return false;
    if (TCL && t.c !== TCL) return false;
    if (TBS && !isBoss(t, S)) return false;
    if (TNB && beaten(t, S)) return false;
    if (TNOW) { const s = capSt(t.cap) ?? W.ST.get(a.n); if (s == null || s !== Math.min(X.getST(), POST) || SIDE.has(a.ph)) return false; }
    return !q || tText(a, t).includes(q) || t.v.some(v => v[1].some(p => NAMES.hit(p[1], q)));
  }
  function tAreas() {
    if (W.TA) return W.TA; const seen = new Set(), L = [];
    for (const [n] of W.order) { const a = W.A.get(n); if (a && a.tr.length && !seen.has(n)) { seen.add(n); L.push(a); } }
    for (const a of W.areas) if (a.tr.length && !seen.has(a.n)) { seen.add(a.n); L.push(a); }
    return (W.TA = L);
  }
  function tList(S) {
    const q = low(TQ.trim()), G0 = []; let n = 0, nb = 0;
    for (const a of tAreas()) { const ai = W.areas.indexOf(a), L = []; a.tr.forEach((t, i) => { if (tMatch(a, t, q, S)) { L.push(i); n++; if (beaten(t, S)) nb++; } }); if (L.length) G0.push([a, ai, L]); }
    return { G0, n, nb };
  }
  function tGroup(a, ai, L, S, open) {
    return `<details class="warea tga" data-wtg="${ai}" data-wti="${L.join(',')}"${open ? ' open' : ''}><summary><span><b>${E(X.LL(a.n))}</b> ${leftP(a, S)} <span class="mu sm">${E(phL(a.ph))}</span></span></summary><div class="wtgb">${open ? tgIn(ai, L, S) : ''}</div></details>`;
  }
  const tgIn = (ai, L, S) => (L.length > 1 ? actB(W.areas[ai]) : '') + tCards(ai, L, S);
  const tCards = (ai, L, S) => { const a = W.areas[ai]; return L.map(i => trCard(a.tr[i], 'a|' + ai + '|' + i, S)).join(''); };
  /* "💰": who pays most, first those you can battle again; one flat list with the place on each card */
  function tMoneyH(R, S) {
    const L = R.G0.flatMap(([a, ai, l]) => l.map(i => [a, ai, i, a.tr[i], pzBest(a.tr[i])])).filter(x => x[4] && (capSt(x[3].cap) ?? POST) <= Math.min(X.getST(), POST)).sort((x, y) => y[4] - x[4]), one = (k, l) => l.length ? `<h4>${E(tr(k))}</h4>` + l.slice(0, 25).map(([a, ai, i, t, m]) => `<p class="sm mpl"><b>💰 ${yen(m)}</b> · ${E(X.LL(a.n))}</p>${trCard(t, 'a|' + ai + '|' + i, S)}`).join('') : '';
    return `<p class="mu sm">${E(tr('wPzI', X.LI('Amulet Coin')))}</p>` + (one('wPzA', L.filter(x => again(x[3]))) + one('wPzO', L.filter(x => !again(x[3]) && !beaten(x[3], S))) || `<p class="mu">${E(tr('wNone'))}</p>`);
  }
  function tListH() {
    const S = bsets(), R = tList(S), open = R.n <= 30, q = low(TQ.trim());
    if (TMO && W.PZ) return { c: tr(R.n === 1 ? 'wTCount1' : 'wTCount', X.nf(R.n), X.nf(R.nb)), h: tMoneyH(R, S) };
    /* a search: people with that name or class (or that place) first, then those who only have it in their team */
    if (q) { const hit = (a, t) => low([t.n, t.c, X.LC(t.c), X.LTN ? X.LTN(t.n, t.c) : '', trName(t), a.n, X.LL(a.n)].join(' | ')).includes(q), P = [[], []]; for (const [a, ai, L] of R.G0) for (const k of [0, 1]) { const l = L.filter(i => hit(a, a.tr[i]) === !k); if (l.length) P[k].push([a, ai, l]); }
      if (P[0].length && P[1].length) { const cn = G => G.reduce((x, g) => x + g[2].length, 0), g = (G, o) => G.map(([a, ai, L]) => tGroup(a, ai, L, S, o)).join(''); return { c: tr(R.n === 1 ? 'wTCount1' : 'wTCount', X.nf(R.n), X.nf(R.nb)), h: g(P[0], cn(P[0]) <= 30) + `<h4>${E(tr('wHasIt'))}</h4>` + g(P[1], cn(P[1]) <= 12) }; } }
    return { c: tr(R.n === 1 ? 'wTCount1' : 'wTCount', X.nf(R.n), X.nf(R.nb)), h: R.G0.map(([a, ai, L]) => tGroup(a, ai, L, S, open)).join('') || `<p class="mu">${E(tr('wNone'))}</p>` };
  }
  function trainersH() {
    const grp = window.GAME.grp; if (grp) TRG = 'all'; if (W.PZ == null) W.PZ = W.areas.some(a => a.tr.some(t => t.pz)) ? 1 : 0;
    const rg = [['all', 'wAll'], ['unova', 'wUnova'], ['johto', 'wJohto']], tg = [['wtbs', TBS, 'wBossOnly', '⭐'], ['wtnb', TNB, 'wNotBeat', '🎯'], ['wtnow', TNOW, 'wNowT', '📍']].concat(W.PZ ? [['wtmo', TMO, 'wPz', '💰']] : []), L = tListH();
    const S = bsets(), st = Math.min(X.getST(), POST); let n = 0, np = 0; for (const a of tAreas()) if (!SIDE.has(a.ph)) { const k = a.tr.filter(t => capSt(t.cap) === st && !beaten(t, S)).length; if (k) { n += k; np++; } }
    const C = new Map(); for (const a of tAreas()) for (const t of a.tr) if (t.c !== t.n) C.set(t.c, (C.get(t.c) || 0) + 1);
    return `${X.getMine() ? X.profH() : ''}${st < POST && n && !(TNB && TNOW) ? `<button type="button" class="wleft" data-wtl="1">📍 <span>${E(tr(n === 1 ? 'wLeftN1' : 'wLeftN', X.LTN ? X.LTN(G.leaders[st]) : G.leaders[st], n, np))}</span> ›</button>` : ''}
<input id="wtq" type="search" placeholder="${E(tr('wTQ'))}" value="${E(TQ)}" aria-label="${E(tr('wTQ'))}">
<select id="wtcl" aria-label="${E(tr('wCls'))}"><option value="">${E(tr('wCls'))}</option>${[...C].map(([c, k]) => [X.LC(c), c, k]).sort((a, b) => a[0].localeCompare(b[0])).map(([l, c, k]) => `<option value="${E(c)}"${TCL === c ? ' selected' : ''}>${E(l)} (${k})</option>`).join('')}</select>
${grp ? '' : `<div class="tb wseg" role="radiogroup" aria-label="${E(tr('wRegion'))}">${rg.map(([k, l]) => `<button type="button" role="radio" aria-checked="${TRG === k}" data-wtrg="${k}" class="${TRG === k ? 'on' : ''}">${E(tr(l))}</button>`).join('')}</div>`}
<div class="tb">${tg.map(([k, v, l, ic]) => `<button type="button" aria-pressed="${!!v}" data-wtt="${k}" class="${v ? 'on' : ''}">${ic} ${E(tr(l))}</button>`).join('')}</div>
<p class="mu sm" id="wtc" role="status">${E(L.c)}</p><div id="wtl">${L.h}</div>`;
  }

  // ---------- items ----------
  function itemsH() {
    const q = low(IQ.trim()), cats = ['all'].concat(Object.keys(CATK).filter(c => W.I.some(x => x.cat === c)));
    let L = W.I.filter(x => (ICAT === 'all' || x.cat === ICAT) && (!q || x.q.includes(q) || low(itemName(x)).includes(q)));
    const more = L.length - 80; L = L.slice(0, 80);
    return `<input id="wiq" type="search" placeholder="${E(tr('wIQ'))}" value="${E(IQ)}" aria-label="${E(tr('wIQ'))}"><div class="tb wcat">${cats.map(c => `<button type="button" data-wcat="${E(c)}" class="${ICAT === c ? 'on' : ''}">${E(c === 'all' ? tr('wAll') : tr(CATK[c]))}</button>`).join('')}</div>
<ul class="wits" id="wil">${L.map(itemLi).join('') || `<li class="mu">${E(tr('wNone'))}</li>`}</ul>${more > 0 ? `<p class="mu sm">${E(tr('wMore', more))}</p>` : ''}`;
  }

  /* fixed texts of the docs (tier names, schedules, notes), part by part where they are lists: "Tennis · Sun · closed for the game 10–11 am" */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const day = d => { try { return new Intl.DateTimeFormat(X.LOC(), {weekday:'short', timeZone:'UTC'}).format(new Date(Date.UTC(2023, 0, 1 + DAYS.indexOf(d)))); } catch (e) { return d; } };
  const hours = h => X.LOC() === 'en-US' ? h : h.replace(/^(\d+)(?: am)?–(\d+|noon) ?(am|pm)?$/, (m, a, b, p) => p === 'pm' ? `${+a + 12}:00–${+b + 12}:00` : `${a}:00–${b === 'noon' ? 12 : b}:00`);
  const pat = (k, v) => { const x = X.LO(k); return (x || k).replace('{0}', v); };
  function txt(s) {
    if (!s) return s; const w = X.LO(s); if (w !== s) return w; let m;
    if (s.includes(' · ')) return s.split(' · ').map(txt).join(' · ');
    if (DAYS.includes(s)) return day(s);
    if ((m = /^(\w{3}) (.+)$/.exec(s)) && DAYS.includes(m[1])) return day(m[1]) + ' ' + txt(m[2]);
    if ((m = /^(Areas?|Normal|Super|Grade) (\d[\d+–-]*)$/.exec(s))) return pat(m[1] + ' {0}', m[2]);
    if ((m = /^(\d+) trainers$/.exec(s))) return pat('{0} trainers', m[1]);
    if ((m = /^(\d+) x one of: (.+)$/.exec(s))) return pat('{0} x one of', m[1]) + ': ' + m[2].split(', ').map(q => { const y = /^(.+?) (\d+%)$/.exec(q); return y ? X.LI(y[1]) + ' ' + y[2] : X.LI(q); }).join(', ');
    if ((m = /^(.+) Lv (\d+)$/.exec(s))) return txt(m[1]) + ' ' + tr('srcLv', m[2]);
    if ((m = /^(\d+) Trainers$/.exec(s))) return pat('{0} Trainers', m[1]);
    if ((m = /^closed for the game (.+)$/.exec(s))) return pat('closed for the game {0}', hours(m[1]));
    if ((m = /^Always brings (.+)$/.exec(s))) return pat('Always brings {0}', X.LP(m[1]));
    if ((m = /^Only when you play as (.+)$/.exec(s))) return pat('Only when you play as {0}', X.LTN(m[1]));
    if ((m = /^(Cars?) (.+)$/.exec(s))) return pat(m[1] + ' {0}', m[2]);
    if ((m = /^(\w+), for (\w+)$/.exec(s))) return pat('{0}, for {1}', txt(m[1])).replace('{1}', X.LTN(m[2]));
    if ((m = /^area (\d+)$/.exec(s))) return pat('Area {0}', m[1]);
    if ((m = /^IVs (.+)$/.exec(s))) return X.LO('IVs') + ' ' + m[1];
    if ((m = /^Lv (.+)$/.exec(s))) return tr('srcLv', m[1]);
    for (const f of [X.LTy, X.LI, X.LC, X.LP]) { const it = f(s); if (it !== s) return it; } return X.LL(s);
  }

  // ---------- legendaries and secrets ----------
  function legCard(l) {
    const own = mineKeys().has(l.k), st = needSt(l.need), m = X.BYK.get(l.k);
    const nm = (l.shiny ? '✨ ' : '') + (m ? X.LP(m.n) : txt(l.n.replace(/^Shiny /, '')));
    const meta = [tr('srcLv', l.lv), X.stW(st)].join(' · ');
    return `<div class="wleg${own ? ' own' : ''}"><p><b>${own ? '✓ ' : ''}${E(nm)}</b> <span class="mu sm">${E(meta)}</span></p><p class="sm">📍 ${E(X.LL(l.where || ''))}${l.trigger ? `<br>🔑 ${E(X.LO(l.trigger))}` : ''}</p></div>`;
  }
  function legsH() {
    const ST = X.getST(), own = mineKeys();
    const fs = [['all', 'wAll'], ['now', 'wLNow'], ['not', 'wLNot']];
    const L = W.legends.filter(l => LF === 'all' || (LF === 'now' ? needSt(l.need) <= ST : !own.has(l.k)));
    return `${W.lnote ? `<p class="mu sm">${E(txt(W.lnote))}</p>` : ''}<div class="tb">${fs.map(([k, l]) => `<button type="button" data-wlf="${k}" class="${LF === k ? 'on' : ''}">${E(tr(l))}</button>`).join('')}</div><p class="mu sm">${E(tr('wCount', L.length, W.legends.length))}</p><div class="wgrid">${L.map(legCard).join('') || `<p class="mu">${E(tr('wNone'))}</p>`}</div>`;
  }
  function secretsH() { return `${W.snote ? `<p class="mu sm">${E(txt(W.snote))}</p>` : ''}<div class="wgrid">${W.secrets.map(legCard).join('')}</div>`; }

  // ---------- Warp Ride ----------
  function blocksH(B, id) {
    const own = mineKeys();
    return B.map((e, j) => { const b = Array.isArray(e) ? e[0] : e, i = Array.isArray(e) ? e[1] : j;
      if (b.h) return `<h4>${E(txt(b.h))}</h4>`;
      if (b.h3) return `<p><b>${E(txt(b.h3))}</b></p>`;
      if (b.p) return `<p class="sm">${E(txt(b.p))}</p>`;
      if (b.t) return `<div class="wtab"><table>${b.t.map((r, j) => `<tr>${r.map(c => j ? `<td>${E(txt(c))}</td>` : `<th>${E(txt(c))}</th>`).join('')}</tr>`).join('')}</table></div>`;
      if (b.mons) return `<div class="wmons">${b.mons.map(([k, n]) => monChip(k, n, '', own.has(k))).join('')}</div>`;
      if (b.tr) return trCard(b.tr, id + '|' + i);
      return '';
    }).join('');
  }
  function warpH() { return blocksH(W.warp, 'w'); }

  // ---------- venues ----------
  function venuesH() {
    const v = W.venues[VSEL] || W.venues[0];
    const t = VT['v' + VSEL] ?? 0;
    const B = v.b.map((b, i) => [b, i]).filter(([b]) => b.tier == null || !v.tiers.length || b.tier === t);
    return `<div class="tb wven">${W.venues.map((x, i) => `<button type="button" data-wven="${i}" class="${i === VSEL ? 'on' : ''}">${E(txt(x.n))}</button>`).join('')}</div>
${v.tiers.length > 1 ? `<p class="sm"><b>${E(tr('wShow'))}</b></p><div class="tb">${v.tiers.map((x, i) => `<button type="button" data-wvtier="${i}" class="${i === t ? 'on' : ''}">${E(txt(x))}</button>`).join('')}</div>` : ''}
<div>${blocksH(B, 'v|' + VSEL) || `<p class="mu">${E(tr('wNone'))}</p>`}</div>`;
  }

  // ---------- hack features ----------
  function featH() {
    const n = 22, caps = X.CAPS;
    const cheats = W.I.filter(x => x.cat === 'Cheats');
    return `<p class="mu sm">${E(tr('hfIntro'))}</p><ul class="wfeat">${Array.from({ length: n }, (_, i) => tr('hf' + (i + 1))).filter(x => x && !/^hf\d/.test(x)).map(x => `<li>${E(x)}</li>`).join('')}</ul>
<h4>🎮 ${E(tr('wcCheat'))}</h4><ul class="wits">${cheats.map(itemLi).join('')}</ul>
<h4>📈 ${E(tr('hfCaps'))}</h4><div class="wtab"><table>${caps.map((c, i) => `<tr><th>${E(X.STG[i] || '')}</th><td>${c > 100 ? '—' : 'Lv ' + c}</td></tr>`).join('')}</table></div>`;
  }

  // ---------- render ----------
  function body() {
    if (!W) return `<p class="mu">${E(FAIL ? tr('wErr') : tr('wLoad'))}</p>${FAIL ? `<button type="button" class="on" data-wretry="1">↻</button>` : ''}`;
    BSC = null;
    const f = { a: areasH, t: trainersH, i: itemsH, l: legsH, v: venuesH, w: warpH, s: secretsH, f: featH }[SUB] || areasH;
    return f() + (X.lang() !== 'en' && SUB !== 'f' ? `<p class="mu sm">${E(tr('wEn'))}</p>` : '');
  }
  function render() {
    const el = document.getElementById('wv'); if (!el) return;
    el.innerHTML = `<div class="wsub" role="tablist">${SUBS.filter(x => x[0] !== 'i' || !window.GAME.grp || (W && W.items.length)).map(([k, ic, l]) => `<button type="button" role="tab" data-ws="${k}" aria-selected="${SUB === k}" class="${SUB === k ? 'on' : ''}">${ic} ${E(tr(l))}</button>`).join('')}</div><div id="wbody">${body()}</div>`;
    if (!W && !LOADING && !FAIL) load().then(() => render()).catch(() => render());
    else goPend();
  }
  // open the area asked for from elsewhere (a boss's 📍), once the list is drawn
  // and, for a boss, open its trainer card there and make it glow
  let PEND = null, PIDS = null;
  function goPend() {
    if (!PEND || !W || SUB !== 'a') return;
    const n = PEND, ids = PIDS; PEND = PIDS = null;
    const d = [...document.querySelectorAll('#wal details.warea')].find(x => x.dataset.warea === n); if (!d) return;
    const b = d.querySelector('.wab'); if (b && !b.innerHTML) b.innerHTML = areaBody(n);
    d.open = true;
    const c = ids && [...d.querySelectorAll('details.wtr')].find(x => { const [t] = trOf(x.dataset.wtr); return t && tIds(t).some(i => ids.includes(i)); });
    if (c) c.open = true;
    setTimeout(() => {
      if (!c) { d.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      c.scrollIntoView({ block: 'start', behavior: 'smooth' }); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit');
    }, 80);
  }
  function rebody() { const b = document.getElementById('wbody'); if (b) b.innerHTML = body(); }
  function trOf(id) {
    const p = id.split('|');
    if (p[0] === 'a') { const a = W.areas[+p[1]]; return [a.tr[+p[2]], (/post/.test(a.ph) || SIDE.has(a.ph)) && !/pre/.test(a.ph) ? 'post' : 'story']; }
    if (p[0] === 'v') return [W.venues[+p[1]].b[+p[2]].tr, 'venue'];
    if (p[0] === 'w') return [W.warp[+p[1]].tr, 'venue'];
    return [null, ''];
  }
  function fillTr(d) {
    const id = d.dataset.wtr, p = id.split('|'); let t = null;
    if (p[0] === 'a') t = W.areas[+p[1]].tr[+p[2]];
    else if (p[0] === 'v') t = W.venues[+p[1]].b[+p[2]].tr;
    else if (p[0] === 'w') t = W.warp[+p[1]].tr;
    const b = d.querySelector('.wtb'); if (t && b) b.innerHTML = trBody(t, id);
    const sm = d.querySelector(':scope>summary'); if (t && sm && sm.querySelector('.tstrip')) sm.innerHTML = trSum(t, id);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('#wv [data-ws],#wv [data-wph],#wv [data-wcat],#wv [data-wlf],#wv [data-wven],#wv [data-wvtier],#wv [data-wvt],#wv [data-wretry],#wv [data-wbat],#wv [data-wtrg],#wv [data-wtt],#wv [data-wac],#wv [data-wrow],#wv [data-wall],#wv [data-wtl]');
    if (!b) return;
    const d = b.dataset;
    if (d.ws) { SUB = d.ws; X.LS.s('wsub', SUB); render(); return; }
    if (d.wretry) { FAIL = 0; render(); return; }
    if (d.wbat) { const [t, ph] = trOf(d.wbat); if (t) X.practice(t, Math.min(VT[d.wbat] ?? defVi(t), t.v.length - 1), ph); return; }
    if (d.wrow != null) { const a = W.areas[+d.wrow], R = rowOf(a); if (R.length) X.gauntlet(X.LL(a.n), R[0].map(t => ({ t, v: Math.min(defVi(t), t.v.length - 1) })), R[1]); return; }
    if (d.wtl) { TNB = TNOW = 1; TMO = 0; TBS = 0; TCL = ''; TQ = ''; X.LS.s('wtnb', 1); X.LS.s('wtnow', 1); X.LS.s('wtbs', 0); rebody(); return; }
    if (d.wall) { const [i, on] = d.wall.split('|').map(Number), a = W.areas[i], M = MAN(), S0 = bsets(); (on ? byNow(a) : a.tr).forEach(t => { const ids = tIds(t); if (fromSave(t, S0)) return; ids.forEach(x => { on ? M.add(x) : M.delete(x); }); X.LS.s('trbeat', [...M]); if (isBoss(t, S0)) ids.forEach(x => X.beatById(x, !!on)); }); X.LS.s('trbeat', [...M]); BSC = null; const op = b.closest('details[data-warea],details[data-wtg]'), S = bsets(); if (op && op.dataset.wtg != null) { op.outerHTML = tGroup(a, i, op.dataset.wti.split(',').map(Number), S, 1); } else if (op) { op.querySelector('.wab').innerHTML = areaBody(op.dataset.warea); const o = W.order.find(x => x[0] === op.dataset.warea); if (o) op.querySelector(':scope>summary').innerHTML = areaSum(o[0], o[1]); } return; }
    if (d.wph) { APH = d.wph; X.LS.s('wph', APH); rebody(); return; }
    if (d.wac) { ACF = ACF ? 0 : 1; X.LS.s('wac', ACF); rebody(); return; }
    if (d.wtrg) { TRG = d.wtrg; X.LS.s('wtrg', TRG); rebody(); return; }
    if (d.wtt) { const k = d.wtt; if (k === 'wtmo') { TMO = TMO ? 0 : 1; rebody(); return; } const v = { wtbs: TBS, wtnb: TNB, wtnow: TNOW }[k] ? 0 : 1; if (k === 'wtbs') TBS = v; else if (k === 'wtnb') TNB = v; else TNOW = v; X.LS.s(k, v); rebody(); return; }
    if (d.wcat) { ICAT = d.wcat; rebody(); return; }
    if (d.wlf) { LF = d.wlf; rebody(); return; }
    if (d.wven) { VSEL = +d.wven; rebody(); return; }
    if (d.wvtier) { VT['v' + VSEL] = +d.wvtier; rebody(); return; }
    if (d.wvt) { const c = d.wvt.lastIndexOf('|'), id = d.wvt.slice(0, c), j = d.wvt.slice(c + 1); VT[id] = +j; const det = b.closest('details[data-wtr]'); if (det) fillTr(det); }
  });
  document.addEventListener('toggle', e => {
    const d = e.target; if (!d.open || !d.closest || !d.closest('#wv')) return;
    if (d.dataset.warea != null) { const b = d.querySelector('.wab'); if (b && !b.innerHTML) b.innerHTML = areaBody(d.dataset.warea); }
    else if (d.dataset.wtg != null) { const b = d.querySelector('.wtgb'); if (b && !b.innerHTML) b.innerHTML = tgIn(+d.dataset.wtg, d.dataset.wti.split(',').map(Number), bsets()); }
    else if (d.dataset.wtr != null) { const b = d.querySelector('.wtb'); if (b && !b.innerHTML) fillTr(d); }
  }, true);
  let tq = 0, tq0 = 0;
  document.addEventListener('input', e => {
    if (e.target.id === 'waq') { AQ = e.target.value; clearTimeout(tq); tq = setTimeout(() => { const l = document.getElementById('wal'); if (!l) return; const q = low(AQ.trim()); const L = W.order.filter(([n, p]) => areaMatch(n, p, q)); l.innerHTML = L.length ? L.map(([n, p]) => `<details class="warea" data-warea="${E(n)}"><summary>${areaSum(n, p)}</summary><div class="wab"></div></details>`).join('') : `<p class="mu">${E(tr('wNone'))}</p>`; }, 200); }
    if (e.target.id === 'wtq') { TQ = e.target.value; clearTimeout(tq0); tq0 = setTimeout(() => { BSC = null; const L = tListH(), l = document.getElementById('wtl'), c = document.getElementById('wtc'); if (l) l.innerHTML = L.h; if (c) c.textContent = L.c; }, 250); }
    if (e.target.id === 'wiq') { IQ = e.target.value; clearTimeout(tq); tq = setTimeout(() => { const pos = e.target.selectionStart; rebody(); const i = document.getElementById('wiq'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (_) {} } }, 250); }
  });
  // ticking a trainer card: kept in this browser; bosses also get their tick in the Bosses list
  document.addEventListener('change', e => {
    const c = e.target; if (c.id === 'wtcl') { TCL = c.value; rebody(); return; } if (!c.matches || !c.matches('#wv input[data-wbeat]') || !W) return;
    const [t] = trOf(c.dataset.wbeat); if (!t) return;
    const on = c.checked, M = MAN(), ids = tIds(t); ids.forEach(i => on ? M.add(i) : M.delete(i)); X.LS.s('trbeat', [...M]); ids.forEach(i => X.beatById(i, on));
    BSC = null; const S = bsets(), bt = beaten(t, S);
    const d = c.closest('details.wtr'); if (d) d.classList.toggle('beat', bt); if (c.checked !== bt) c.checked = bt;
    const g = c.closest('details[data-wtg]'); if (g) { const a = W.areas[+g.dataset.wtg], p = g.querySelector('.tgc'); if (p) p.outerHTML = leftP(a, S); }
    const ar = c.closest('details[data-warea]'); if (ar) { const sm = ar.querySelector(':scope>summary'), o = W.order.find(x => x[0] === ar.dataset.warea); if (sm && o) sm.innerHTML = areaSum(o[0], o[1]); }
    const wc = document.getElementById('wtc'); if (wc) { const R = tList(S); wc.textContent = tr(R.n === 1 ? 'wTCount1' : 'wTCount', X.nf(R.n), X.nf(R.nb)); }
  });
  return { render, load, sub(k, cat) { SUB = k; X.LS.s('wsub', k); if (cat) ICAT = cat; },
    area(n, ids) { SUB = 'a'; X.LS.s('wsub', 'a'); AQ = ''; APH = 'all'; ACF = 0; PEND = n; PIDS = ids || null; }, areaR() { document.querySelectorAll('#wal details[data-warea]').forEach(d => { const o = W && W.order.find(x => x[0] === d.dataset.warea), s = d.querySelector(':scope>summary'); if (o && s) s.innerHTML = areaSum(o[0], o[1]); }); }, get data() { return W; }, rt: { vi: defVi, beaten: t => beaten(t), mark(t, on) { const M = MAN(); tIds(t).forEach(x => { on ? M.add(x) : M.delete(x); }); X.LS.s('trbeat', [...M]); BSC = null; }, isBoss: t => isBoss(t), name: trName } };
};
