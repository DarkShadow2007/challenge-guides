/* "Live": what the guide makes of the screens the app shows it (../../live.js reads them, ../../float.js asks for them and says the sentences). Only in the small window of the Android app; for Boundless Black 2 and the Unova games in English.
   LIVEG.adv = what to do right now ({x: sentence, s: the other good choice, alts: who could come in}), null as soon as the turn is played: float.js keeps it on the screen that long. LIVEG.want(f): f() is called when a party is on the screen that the guide doesn't know yet
   LIVEG.on(o) = one look (LIVE.look); say({k, x: sentence, i: importance 2 danger or something you'd miss / 1 a hint / 0 nice to know}) = what the guide wants to say. Texts: lv… in ../../i18n-app.js, the hints themselves come from sim.js (watch).
   Battles: the trainer's exact team is known (world.json), a wild Pokémon only by its kind and level: ability, nature and moves stay open. Double, triple and rotation battles aren't read yet. The game is never touched */
window.LIVEG = (() => {
  const HSRC = (document.currentScript || {src: ''}).src.replace(/bb2\/engine\/live\.js.*$/, 'dex/hunt-core.js'), L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], t = (k, ...a) => { const r = (window.APPT || {})[k]; return (r ? r[Math.max(0, L12.indexOf(LANG))] : k).replace(/\{(\d)\}/g, (m, i) => a[i] ?? ''); };
  const okGame = () => { try { return G.id === 'bb2' || G.gen === 5; } catch (e) { return false; } };
  /* my party with the nicknames the photo way has learned (snap.js) */
  const mineS = () => { const N = Object.entries(LS.g('snick', {}) || {}); return mineSets('party').slice(0, 6).map(v => { const e = N.find(x => x[1] === v.m.k); if (e) v.nks = [e[0], e[0].toUpperCase(), e[0][0].toUpperCase() + e[0].slice(1)]; /* kept in small letters */ return v; }); };
  let say = () => {}, B = null, PLACE = LS.g('lvp', ''), HP = new Map(), TOK = 0, seen = '', gone = 0, lastP = '', ADV = null, ask = () => {}, ps = '', pn = 0, NOW = [];
  const out = (k, x, i, a, v) => { if (k === 'turn' || k === 'send') ADV = Object.assign({k, x, i, a: B ? B.a : -1}, a); if (!(a && a.pre)) { NOW.push(x); NOW = NOW.slice(-4); } say({k, x, i, v, pre: a && a.pre}); };
  /* ---------- names ---------- */
  let NM = null, MVL = null, TRL = null; /* the usual form of a number in the Pokédex (the keys of BYK are the game's own numbers, not these) */
  let USU = null; const usual = d => { if (!USU) { USU = new Map(); for (const m of MONS) { const o = USU.get(m.d); if (!o || o.tag && !m.tag) USU.set(m.d, m); } } return USU.get(d); }, base = d => { const m = usual(d); return m ? m.n.replace(/ ?\(.*\)$/, '').replace('Nidoran F', 'Nidoran♀').replace('Nidoran M', 'Nidoran♂') : ''; };
  const names = () => NM || (NM = [...new Set(MONS.map(m => m.d))].map(d => [base(d), d]).filter(x => x[0])), dOf = n => { const e = names().find(x => x[0] === n); return e ? e[1] : 0; };
  const moves = () => MVL || (MVL = [...new Set(Object.values(MV).map(m => m.n))]);
  /* the kind of a Pokémon with this number: the one that lives at this place, else its usual form */
  const kindAt = d => { const L = MONS.filter(m => m.d === d && !m.tag), h = PLACE && L.find(m => (ENC[m.k] || []).some(e => rnBase(e[0]) === rnBase(PLACE))); return h || L.find(m => (ENC[m.k] || []).length) || usual(d); };
  const word = c => c.replace(/ ?([♂♀])/, ' $1');
  function trainers() {
    if (TRL) return TRL; const W = WORLDX && WORLDX.data; if (!W) return []; TRL = []; W.areas.forEach(a => (a.tr || []).forEach(x => { const C = new Set([x.c, word(x.c), x.c.replace(/ ?([♂♀])/, '$1'), x.c.replace(/ ?[♂♀]/, ''), x.c.replace('Pokémon', '⒆⒇')]); C.forEach(c => { if (x.n) TRL.push({s: c + ' ' + x.n, x, a: a.n}); }); })); return TRL;
  }
  const near = q => (rnBase(q.a) === rnBase(PLACE) ? 4 : 0) + (WORLDX.rt.beaten(q.x) ? 0 : 2) + (CAPST[q.x.cap] === ST ? 1 : 0);
  /* a text on the screen, word by word: P = 'You are challenged by {0}!' style patterns; lists fill the gaps */
  const W = L => ({L, n: L.length, s: LIVE.text(L, 'b')}), fits = (L, s) => LIVE.fit(L, s, 'b');
  /* one of the names, then this text: where in the line? 'The foe's Solrock used …' = 1 word before it, mine have none */
  function after(L, N, rest) { let b = null; for (const n of N) { const glue = rest[0] !== ' ', T = (glue ? n + rest : n + ' ' + rest.trim()), len = T.split(' ').length; for (let i = 0; i + len <= L.length && i < 4; i++) { const r = LIVE.fit(L.slice(i, i + len), T, 'b'); if (r && (!b || r.v > b.v || r.v === b.v && n.length > b.n.length)) b = {n, i, len, v: r.v, r}; } } return b && b.v > .45 ? b : null; }

  /* ---------- the battle ---------- */
  const myN = v => [base(v.m.d)].concat(v.nks || []), fill = () => B.me.forEach((v, i) => { const h = HP.get(v.m.d); B.hp[i] = h ? h.h : 1; B.st[i] = h ? h.s : ''; }), start = o => { TOK++; ADV = null; B = Object.assign({me: mineS(), a: -1, fa: -1, hp: [], st: [], b: null, foe: null, fhp: [], fst: [], fb: null, turn: 0, used: 0, k: '', bg: {hp: {}, st: {}}, fm: new Set(), it: [], fit: [], last: '', flast: '', t0: Date.now(), log: [], ko: [], seen: []}, o); PRE = null; HT = null; fill(); };
  const keepHp = () => { if (B) B.me.forEach((v, i) => HP.set(v.m.d, {h: B.hp[i], s: B.st[i]})); }, end = () => { fin(B); keepHp(); B = null; later(); ADV = null; PRE = null; TOK++; };
  const rowT = p => { const m = BYK.get(p[0]); return m && {m, n: p[1], lv: lvA(p), ab: p[3], it: p[4], mv: p[5], nat: p[6], iv: ivA(p[8]), ev: p[9] || null, g: p[11] || null, t: m.t}; }, rowW = (d, lv) => { const m = kindAt(d); return {m, n: m.n, lv, ab: ABN2(m.a[0]), it: '', mv: rtMoves(m, lv), nat: '', iv: null, ev: null, t: m.t}; };
  const teamOf = (x, i) => x.v[i][1].map(rowT).filter(Boolean);
  function meet(q) {
    const i = Math.min(WORLDX.rt.vi(q.x), q.x.v.length - 1), F = teamOf(q.x, i), two = /double|triple|rotation|multi/i.test(q.x.tag || ''); start({tr: q.x, foe: F, vi: i, two: two ? 1 : 0}); if (!F.length) return; const n = WORLDX.rt.name(q.x), top = Math.max(...F.map(f => f.lv)), T = B.me, big = WORLDX.rt.isBoss(q.x);
    let x = t('lvE1', n, F.length, top); if (two) { out('two', x + ' ' + t('lvE2'), 1); return; }
    if (T.length) { const R = F.map(f => { const Z = foeB(f), r = rank(T.map(v => meB(v, v.lv)), Z)[0]; return {f, s: r ? r.s : 0}; }).sort((a, b) => a.s - b.s); if (R[0] && R[0].s < 25) x += ' ' + t('lvE1b', LP(base(R[0].f.m.d) || R[0].f.n)); } out('meet', x, big ? 2 : 1);
  }
  /* who is out over there: in the trainer's team, or (the start was missed) the trainer who has exactly this Pokémon */
  function foeIs(d, lv) {
    if (B.wild) { if (!B.foe || B.foe[0].m.d !== d || lv && B.foe[0].lv !== lv) { B.foe = [rowW(d, lv || (B.foe && B.foe[0].lv) || capOf(ST))]; } return 0; }
    /* the level first, but a digit read wrongly must not make a new Pokémon */
    if (B.tr) for (const q of lv ? [lv, 0] : [0]) for (let k = 0; k < B.tr.v.length; k++) { const vi = (B.vi + k) % B.tr.v.length, T = teamOf(B.tr, vi), i = T.findIndex((f, j) => f.m.d === d && (!q || f.lv === q) && (B.fhp[j] == null || B.fhp[j] > 0)); if (i >= 0) { if (vi !== B.vi) { B.vi = vi; B.foe = T; } return i; } }
    if (!B.tr) { const nb = B.nb, has = v => (!nb || v[1].length === nb.length) && v[1].some(p => (BYK.get(p[0]) || {}).d === d && (!lv || lvA(p) === lv)), S = new Set(), C = trainers().filter(q => !S.has(q.x) && S.add(q.x) && q.x.v.some(has)).sort((a, b) => near(b) - near(a)); if (C.length && (C.length < 2 || near(C[0]) > near(C[1])) && (near(C[0]) > 3 || nb && lv)) { B.tr = C[0].x; B.vi = Math.min(WORLDX.rt.vi(B.tr), B.tr.v.length - 1); if (!has(B.tr.v[B.vi])) B.vi = B.tr.v.findIndex(has); B.foe = teamOf(B.tr, B.vi); return foeIs(d, lv); } }
    /* not in any list: judged like a wild one */
    B.foe = (B.foe || []).filter(f => !f.gen).concat(Object.assign(rowW(d, lv || capOf(ST)), {gen: 1})); return B.foe.length - 1;
  }
  /* names on the plates have no gaps between words: {n: the name, …} */
  const solveP = (L, N, sure) => { const M = new Map(N.map(n => [n.replace(/ /g, ''), n])), r = LIVE.solve(L, [...M.keys()], 's', sure); return r && Object.assign(r, {n: M.get(r.s)}); };
  function mineIs(o) {
    if (o.i != null) return o.i;
    /* the question "What will Magnezone do?" names it, in letters the guide knows for sure; then the name on the plate, then a name that is only partly readable */
    const N = B.me.map((v, i) => [i, ...myN(v)]), A = N.flatMap(x => x.slice(1)), of = n => N.find(x => x.slice(1).includes(n))[0];
    if (o.Q) { const r = LIVE.solve(o.Q, A.map(n => `What will ${n} do?`), 'b', .6); if (r) { const n = r.s.slice(10, -4), q = LIVE.fit(o.L, n.replace(/ /g, ''), 's'); LIVE.learn(r, 'b'); if (q) LIVE.learn(q, 's'); return of(n); } }
    const r = solveP(o.L, A, .3); if (r) { LIVE.learn(r, 's'); return of(r.n); } const w = o.L[0] && LIVE.like(o.L[0], A, 's'); if (w) return of(w);
    /* a nickname: the one with this level and this many HP */
    const lv = +o.lv || 0, was = B.a >= 0 && B.hp[B.a] > 0 && (!lv || Math.abs(B.me[B.a].lv - lv) < 2) && (!o.max || Math.abs(statsOf(B.me[B.a])[0] - o.max) < 6) ? B.a : -1; if (!lv) return B.a; const C = B.me.map((v, i) => { const h = o.max ? Math.abs(statsOf(v)[0] - o.max) / o.max : .1; return {i, v: Math.abs(v.lv - lv) * .06 + h, ok: Math.abs(v.lv - lv) < 4 && h < .16}; }).filter(x => x.ok && !(B.hp[x.i] <= 0)).sort((a, b) => a.v - b.v);
    return C.length && (C.length < 2 || C[1].v - C[0].v > .05) ? C[0].i : was;
  }
  /* the trainer's balls: how many there are (also tells which trainer it is when the start was missed) and who is down already */
  function balls(N) {
    if (B.two) return; if (B.wild) { start({}); } const first = !B.nb; B.nb = N; if (first && !B.tr || B.tr && B.foe && B.foe.some(f => f.gen) && B.foe.filter(f => !f.gen).length !== N.length) { if (B.tr) { B.tr = null; B.foe = null; } B.fa = -1; B.fhp = []; B.fst = []; B.fb = null; B.k = ''; }
    return () => { if (!B.tr || !B.foe || B.foe.length !== N.length || B.fa < 0 || !N[B.fa]) return; N.forEach((q, i) => { if (!q) B.fhp[i] = 0; else if (B.fhp[i] === 0) B.fhp[i] = null; }); };
  }
  const statsOf = v => { try { return SIMX.stats(v); } catch (e) { return [0]; } };
  function plates(o) {
    /* one digit next to a grown party: half of the number was missed */
    if (o.foe) { const l0 = +o.foe.lv || 0, lv = l0 < 10 && Math.max(0, ...B.me.map(v => v.lv)) > 25 ? 0 : l0, own = B.wild && B.foe ? [base(B.foe[0].m.d)] : B.tr ? [...new Set(B.foe.map(f => base(f.m.d)))] : null, ALL = names().map(x => x[0]), G = o.foe.L[0], r = own && solveP(o.foe.L, own, .3) || solveP(o.foe.L, ALL, .5),
      /* a letter or two hidden or unknown: one of this team first, then those with this level in any team nearby */
      n = r ? r.n : G && (own && LIVE.like(G, own, 's', .4) || LIVE.like(G, ALL, 's', .25)) || ''; if (!n && G && B.fa >= 0 && B.foe && !(B.wild) && !LIVE.like(G, [base(B.foe[B.fa].m.d)], 's', .6)) { /* somebody else, and not readable: no advice for the one before */ if (!(B.sent && Date.now() - B.sentT < 2e4)) { B.fa = -1; B.k = ''; } } if (n || B.sent && B.fa < 0) { if (r) LIVE.learn(r, 's'); const d = n ? dOf(n) : B.sent; if (B.fa < 0 || !B.foe || B.foe[B.fa].m.d !== d || B.fhp[B.fa] === 0) { const i = foeIs(d, lv); if (i !== B.fa) { B.fb = null; B.flast = ''; /* the tip was for the one before */ if (ADV && ADV.k === 'turn') ADV = null; } B.fa = i; } if (o.foe.hp != null) B.fhp[B.fa] = o.foe.hp; else if (B.fhp[B.fa] == null) B.fhp[B.fa] = 1; } }
    if (o.me) { if (!B.me.length) { B.me = mineS(); fill(); } const i = mineIs(o.me); B.un = i < 0; if (i >= 0) { B.seen[i] = 1; if (i !== B.a) { if (B.a >= 0 && B.hp[B.a] > 0) did({sw: i}); B.a = i; B.b = null; B.last = ''; ADV = null; } if (+o.me.lv) { level(i, +o.me.lv, o.me.xp); B.me[i].lv = +o.me.lv; } if (o.me.now != null) B.hp[i] = o.me.now / o.me.max; else if (o.me.hp != null) B.hp[i] = o.me.hp; } }
  }
  /* ---------- what the messages say ---------- */
  const AILS = [['was burned!', 'brn'], ['was poisoned!', 'psn'], ['was badly poisoned!', 'tox'], ['fell asleep!', 'slp'], ['was frozen solid!', 'frz'], ['is paralyzed!', 'par'], ['woke up!', ''], ['thawed out!', ''], ['is fast asleep.', 'slp']], STATS = ['', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'], HOWS = [['rose!', 1], ['sharply rose!', 2], ['rose sharply!', 2], ['rose drastically!', 3], ['fell!', -1], ['harshly fell!', -2], ['fell harshly!', -2], ['severely fell!', -3]];
  const SKY = [['It started to rain!', 'rain'], ['The sunlight turned harsh!', 'sun'], ['A sandstorm kicked up!', 'sand'], ['A sandstorm brewed!', 'sand'], ['It started to hail!', 'hail'], ['The rain stopped.', ''], ['The sunlight faded.', ''], ['The sandstorm subsided.', ''], ['The hail stopped.', '']];
  const who = b => { /* mine or theirs: something stands in front of the name of theirs */ const f = b.i > 0; if (f) { const j = B.foe && B.fa >= 0 && base(B.foe[B.fa].m.d) === b.n ? B.fa : -1; return j < 0 ? null : {f, j}; } const j = B.me.findIndex(v => myN(v).includes(b.n)); return j < 0 ? null : {f, j}; };
  function told(L) {
    const N = [...new Set(B.me.flatMap(myN).concat(B.foe && B.fa >= 0 ? base(B.foe[B.fa].m.d) : []))]; let b, w;
    /* "Leader Misty sent out Quagsire!": known before its plate is there */
    const so = L.findIndex((q, i) => i && i < L.length - 2 && fits(L.slice(i, i + 2), 'sent out')); if (so > 0) { const own = B.tr && B.foe ? [...new Set(B.foe.map(f => base(f.m.d)))] : [], R = L.slice(so + 2), r = LIVE.solve(R, own.map(x => x + '!'), 'b', .4) || LIVE.solve(R, names().map(x => x[0] + '!'), 'b', .6); if (r) { LIVE.learn(r, 'b'); B.sent = dOf(r.s.slice(0, -1)); B.sentT = Date.now(); } return; }
    for (const [s, k] of SKY) if (fits(L, s)) { B.wx = k; return; }
    if (B.wild && L.length > 2) { const n = base(B.foe[0].m.d); if ((b = after(L, [n], ' was caught!'))) { LIVE.learn(b.r, 'b'); caught(); return; } if (fits(L, 'Got away safely!')) { left(); return; } }
    if ((b = after(L, N, ' fainted!')) && (w = who(b))) { LIVE.learn(b.r, 'b'); if (w.f) { B.fhp[w.j] = 0; if (B.a >= 0) B.ko[B.a] = (B.ko[B.a] || 0) + 1; if (B.tr && !B.foe.some((f, i) => f.gen || B.fhp[i] !== 0)) { const b = B; setTimeout(() => fin(b), 1200); } if (B.wild) { left(1); return; } } else { B.hp[w.j] = 0; keepHp(); died(B.me[w.j].m.k); if (B.a === w.j) sendIn(); if (B.me.length && !B.me.some((v, i) => B.hp[i] > 0)) { const b = B; setTimeout(() => fin(b), 1200); } } return; }
    for (const [s, k] of AILS) if ((b = after(L, N, ' ' + s)) && (w = who(b))) { (w.f ? B.fst : B.st)[w.j] = k; return; }
    for (let i = 1; i < 6; i++) for (const [s, n] of HOWS) if ((b = after(L, N, `'s ${STATS[i]} ${s}`)) && (w = who(b))) { const q = w.f ? 'fb' : 'b'; B[q] = B[q] || [0, 0, 0, 0, 0, 0, 0, 0]; B[q][i] = Math.max(-6, Math.min(6, B[q][i] + n)); return; }
    if ((b = after(L, N, ' has Mega')) && (w = who(b)) && !w.f) { B.mega = 1; return; }
    if ((b = after(L, N, ' grew to')) && (w = who(b)) && !w.f) { const n = /(\d{1,3})\D*$/.exec(LIVE.text(L.slice(b.i + b.len), 'b')); if (n) grew(w.j, +n[1]); return; }
    if (potion(L)) return; if (item(L)) return;
    if ((b = after(L, N, ' used'))) { const M = L.slice(b.i + b.len), r = M.length && LIVE.solve(M, moves().map(x => x + '!'), 'b', .4); if (r) { LIVE.learn(r, 'b'); B.used++; if ((w = who(b))) { const n = r.s.slice(0, -1); if (w.f) { B.fm.add(n); knows(n); B.flast = n; const c = B.log[B.log.length - 1]; if (c) c.by = n; } else if (w.j === B.a) { B.last = n; did({mv: n}); } } } }
  }
  /* held items show up in the messages only: "Magnezone restored a little HP using its Leftovers!", "The foe's Solrock ate its Sitrus Berry!". Whatever the sentence: the name of an item and whose it is.
     Some stay (KEPT), the others are used up. What mine hold and the guide didn't know is kept for the next battles */
  let ITL = null; const items = () => ITL || (ITL = []), KEPT = /^(Leftovers|Black Sludge|Shell Bell|Life Orb|Rocky Helmet|Flame Orb|Toxic Orb|Quick Claw|King's Rock|Choice .*|Air Balloon|.* Plate|.* Rock|Light Clay|Big Root|Expert Belt)$/;
  const loadIt = async () => { try { const F = [G.files.names, G.files.names2].filter(Boolean), R = await Promise.all(F.map(f => fetch(f + 'de.json').then(r => r.json()))); ITL = [...new Set(R.flatMap(r => Object.keys(r.i || {})))]; } catch (e) { } };
  function item(L) {
    const I = items(); if (!I.length || L.length < 4 || L.length > 14 || !B.foe || B.fa < 0) return 0; let h = null;
    for (let n = 3; n && !h; n--) { const C = I.filter(x => x.split(' ').length === n).flatMap(x => [x, x + '!', x + '.', x + ',']); for (let i = 1; i + n <= L.length && !h; i++) { const r = LIVE.solve(L.slice(i, i + n), C, 'b', .75); if (r) h = {n: r.s.replace(/[!.,]$/, ''), i, r}; } } if (!h) return 0;
    /* whose: the last name before it, else the first one after it ("The Fire Gem strengthened Haxorus's power!") */
    const F = base(B.foe[B.fa].m.d), N = B.me.flatMap(myN).concat(F), at = L.map((q, i) => { const r = i < h.i || i > h.i ? LIVE.solve([q], [...new Set(N)].flatMap(x => [x, x + "'s"]).filter(x => !x.includes(' ')), 'b', .6) : null; return r && r.s.replace(/'s$/, ''); }), a = at.slice(0, h.i).findLastIndex(Boolean), z = a >= 0 ? a : at.findIndex(Boolean), own = h.i > 0 && fits([L[h.i - 1]], "foe's"); if (z < 0 && !own) return 0;
    const f = own || z > 0 && ["foe's", 'foe', 'wild', 'opposing'].some(x => fits([L[z - 1]], x)), j = f ? B.fa : B.me.findIndex(v => myN(v).includes(at[z])); if (j < 0 || f && !own && at[z] !== F) return 0; LIVE.learn(h.r, 'b');
    const kept = KEPT.test(h.n) && !/popp|knock|stole|lost/.test(LIVE.text(L, 'b')) || /Air Balloon/.test(h.n) && /float/.test(LIVE.text(L, 'b')); (f ? B.fit : B.it)[j] = kept ? h.n : ''; if (!f && kept && (B.me[j].gs || []).includes('i')) holds(B.me[j].m.k, h.n, 1); return 1;
  }
  /* told by the reader (or seen): what this one of my party holds, from now on it counts */
  function holds(k, n, q) { const c = MINE && (MINE.party || []).find(c => c.k === k); if (c) { c.i = n; c.ix = 0; c.gs = (c.gs || []).filter(x => x !== 'i'); LS.s('mine', MINE); } if (B) { const v = B.me.find(v => v.m.k === k); if (v) { v.i = n; v.gs = (v.gs || []).filter(x => x !== 'i'); if (!q) { B.it[B.me.indexOf(v)] = undefined; if (ADV && ADV.k === 'turn') turn(); } } } }
  /* ---------- the bag: healing items, from the save file (with how many) or tapped in (FLOP.bag); one is gone when the game says so ---------- */
  const bagS = lvBagG;
  const bagN = () => { if (RNS.noi) return []; const g = bagS(); return g ? Object.keys(HEALS).filter(n => g.h[n]) : []; },
    /* what each of them does for the one that is out: a berry gives back a share of its HP, some cure only one thing */
    bagL = () => { const v = B.me[B.a], s = B.st[B.a]; return bagN().map(n => { const [h, c] = HEALS[n]; return {n, hp: h < 0 ? Math.floor((v ? statsOf(v)[0] : 0) * -h) : h, cure: c === 1 || c && s && c.split(' ').includes(s) ? 1 : 0}; }).filter(x => x.hp || x.cure); };
  function bagSet(n, d) { const g = bagS() || {at: 0, h: {}}; if (n) { if (d) { if (g.h[n] > 1) g.h[n]--; else if (g.sv) delete g.h[n]; } else if (g.h[n]) delete g.h[n]; else g.h[n] = 1; } g.at = Date.now(); LS.s('lvbag', g); if (B && !d && ADV && ADV.k === 'turn') turn(); }
  /* the bag is open in battle: every item with its number is on the screen. What isn't on any page of its kind isn't there any more */
  function bagSeen(o) {
    if (!B || !o.t && !o.I.length) return; const g = bagS() || {at: 0, h: {}}, was = JSON.stringify(g.h), names = Object.keys(HEALS), P = B.bg[o.t]; let got = [];
    for (const q of o.I) { const r = LIVE.solve(q.L, names, 'b', .75); if (!r) continue; LIVE.learn(r, 'b'); g.h[r.s] = q.n; got.push(r.s); }
    if (P && o.p && o.n) { P[o.p] = got; if (Array.from({length: o.n}, (_, i) => P[i + 1]).every(Boolean)) { const S = new Set(Object.values(P).flat()); for (const n in g.h) if (HEALS[n] && !S.has(n) && (o.t === 'hp' ? HEALS[n][0] && !HEALS[n][1] : !HEALS[n][0])) delete g.h[n]; } }
    if (!got.length && JSON.stringify(g.h) === was) return; const v0 = g.sv; g.sv = 2; if (JSON.stringify(g.h) === was) { if (!g.at || v0 !== 2) { g.at = Date.now(); LS.s('lvbag', g); } return; } g.at = Date.now(); LS.s('lvbag', g); const L = Object.keys(HEALS).filter(n => g.h[n]); if (L.length && !B.bgd) { B.bgd = 1; out('note', '🧴 ' + t('bgR', L.slice(0, 5).map(n => healN(n) + ' ×' + g.h[n]).join(', ') + (L.length > 5 ? ' …' : '')), 0); } if (ADV && ADV.k === 'turn') turn();
  }
  /* "Can used one Hyper Potion!": one word in front of "used" = the player, trainers have their class there too */
  function potion(L) { if (L.length < 3 || L.length > 6 || !fits([L[1]], 'used')) return 0; for (const n of Object.keys(HEALS).sort((x, y) => y.split(' ').length - x.split(' ').length)) { const k = n.split(' ').length; if (n === 'Potion' && !fits([L[L.length - 2]], 'one', 'a', 'the', 'used')) continue; const r = LIVE.solve(L.slice(-k), [n + '!', n + '.'], 'b', .6); if (r) { LIVE.learn(r, 'b'); did({bag: n}); bagSet(n, 1); return 1; } } return 0; }

  /* ---------- after the battle: what went well, what cost the most ----------
     B.log = one entry per turn {hp: before it, seen: whose HP were really read, a, fa, tip: {mv | sw | bag}, did: the same, what was really played, by: the move of the other side}. REV = the last battle, kept until the next one */
  let REV = null; const did = x => { const c = B && B.log[B.log.length - 1]; if (c && !c.did) c.did = x; };
  function logT() { const e = {hp: B.hp.slice(), seen: B.seen.slice(), a: B.a, fa: B.fa}; if (B.went || !B.log.length) B.log.push(e); else Object.assign(B.log[B.log.length - 1], e); B.went = 0; }
  /* my team as it was, in the form of MINE: for "Try it again" (hist.js) */
  const packS = v => ({k: v.m.k, lv: v.lv, nat: v.nat, st: null, ck: 0, ab: v.ab && v.ab.n !== '—' ? v.ab.n : '', i: v.i || '', ix: 0, ev: v.ev, iv: v.iv, mv: v.mv.map(m => m.n), sh: v.sh || 0, est: v.est || 0, gs: v.gs || []});
  const code = (b, x) => !x ? '' : x.mv ? 'm|' + x.mv : x.bag ? 'b|' + x.bag : 's|' + b.me[x.sw].m.k;
  function fin(b) {
    if (!b || b.done || b.two || b.wild || !b.me.length || !b.log.length) return; const L = b.log, won = b.tr && b.foe && !b.foe.some((f, i) => f.gen || b.fhp[i] !== 0), lost = !b.me.some((v, i) => b.hp[i] > 0); if (won) beat(b.tr); if (L.length < 2 && !won) return; b.done = 1;
    const at = (q, i) => q < L.length ? L[q] : {hp: b.hp, seen: b.seen}, T = L.map((e, q) => { let w = {d: 0, i: e.a}; const z = at(q + 1); b.me.forEach((v, i) => { const d = e.hp[i] - z.hp[i]; if (e.seen[i] && z.seen[i] && d > w.d) w = {d, i}; }); return {a: b.me[e.a].m.k, f: b.foe && b.foe[e.fa] ? b.foe[e.fa].m.k : '', d: Math.round(w.d * 100) / 100, i: b.me[w.i].m.k, by: e.by || '', tip: code(b, e.tip), did: code(b, e.did)}; }), best = b.ko.map((k, i) => [k || 0, i]).sort((x, y) => y[0] - x[0])[0];
    const r = {at: Date.now(), c: b.tr ? [b.tr.c, b.tr.n, b.tr.cap] : null, w: won ? 1 : lost ? -1 : 0, n: L.length, D: b.me.filter((v, i) => b.hp[i] <= 0 && L[0].hp[i] > 0).map(v => v.m.k), M: best && best[0] ? [b.me[best[1]].m.k, best[0]] : 0, T}; if (lost && b.tr) { r.v = b.vi; r.l = L[0].a; r.S = b.me.map(packS); } HIST.add(r);
    REV = {at: r.at, r, seen: 0}; keepHp0(b); if (L.length > 1) out('rev', HIST.lines(r).join(' '), 1); setTimeout(() => tired(), 2500);
  }
  /* ---------- the progress keeps itself up to date: beaten trainers and big battles, who fainted. Every note can be taken back: NT = [{x: sentence, u: what undoes it}] */
  const NT = [], note = (x, u, i) => { NT.push({x, u, at: Date.now()}); if (NT.length > 6) NT.shift(); if (i != null) out('note', x, i); }, notes = () => NT.map((n, i) => ({x: n.x, i, at: n.at})).filter(n => Date.now() - n.at < 9e5).reverse(), undo = i => { const n = NT[i]; if (n) { NT.splice(i, 1); n.u(); } };
  const bossI = x => BOSS.findIndex(b => b.bc === x.c && b.bn === x.n && b.cap === x.cap && b.v.length === x.v.length);
  function beat(x) {
    const S = LS.g('lvwon', []) || [], id = trId(x), done = WORLDX.rt.beaten(x); if (!S.includes(id)) { S.push(id); LS.s('lvwon', S.slice(-400)); } if (done) return; const bi = bossI(x), st = ST, n = WORLDX.rt.name(x), drop = () => LS.s('lvwon', (LS.g('lvwon', []) || []).filter(y => y !== id)); WORLDX.rt.mark(x, 1);
    if (bi >= 0 && !BEAT[bi]) { setBeat(bi, 1); rnR(); note(t('lvN4', n) + (ST !== st && rnLim() ? ' ' + tr('rnCapN', rnLim()) : ''), () => { drop(); WORLDX.rt.mark(x, 0); setBeat(bi, 0); if (ST !== st) setStage(st); rnR(); }, 1); }
    else note(t('lvN4', n), () => { drop(); WORLDX.rt.mark(x, 0); });
  }
  function died(k) {
    if (!RNS.nz) return; const A = rnAlive(), f = famK(k), z = A.find(x => x.k === k) || A.find(x => famK(x.k) === f); if (!z && RNS.c.some(c => c.d && famK(c.k) === f)) return;
    const F = B && B.foe && B.foe[B.fa], bi = B && B.tr ? bossI(B.tr) : -1, by = !B ? null : bi >= 0 ? {t: 'b', b: [BOSS[bi].bc || '', BOSS[bi].bn || '']} : {t: B.wild ? 'w' : 'o', p: PLACE}; if (by && F) by.k = F.m.k;
    const box = z ? BOX.has(z.k) : 0, i = rnDie(z ? z.i : -1, z ? z.k : k, by); rnChg(); note(t('lvN3', LP(base(BYK.get(k).d))), () => { if (z && z.i >= 0) rnBack(i); else { RNS.c.splice(i, 1); if (box) BOX.add(z.k); rnChg(); } }, 1);
  }
  const trId = x => [x.c, x.n, x.cap].join('|'), keepHp0 = b => b.me.forEach((v, i) => HP.set(v.m.d, {h: b.hp[i], s: b.st[i]}));

  /* ---------- "Heal first": somebody is waiting here (a trainer not beaten yet, the next big battle) and the team is too weak right now, but wouldn't be after healing ---------- */
  let HT = null, HK = ''; const later = () => { clearTimeout(later.t); later.t = setTimeout(() => { tired(); shop(); }, 3000); };
  async function tired() {
    const S = mineS(), me = HT = {}, on = () => HT === me && (!B || B.done); if (!S.length || !PLACE || !SIMX || !on() || S.filter(v => (v.gs || []).includes('mv')).length > S.length / 2) return; const H = S.map(v => HP.get(v.m.d) || {h: 1, s: ''}), hp = H.map(x => x.h), st = H.map(x => x.s), sum = hp.reduce((a, x) => a + x, 0) / hp.length, a = hp.findIndex(x => x > 0);
    if (a < 0 || sum > .7 && !hp.some(x => x < .35)) return; const pl = rnBase(PLACE), W = new Set(LS.g('lvwon', []) || []), top = F => Math.max(...F.map(f => f.lv)), C = rtTodo(pl).T.filter(x => !W.has(trId(x.t)) && !/double|triple|rotation|multi/i.test(x.t.tag || '')).map(({t: x}) => ({id: trId(x), n: WORLDX.rt.name(x), foe: teamOf(x, Math.min(WORLDX.rt.vi(x), x.v.length - 1))}));
    const bi = nextBoss(), Q = BOSS[bi]; if (Q && Q.w && rnBase(Q.w) === pl && (fmtOf(Q.tag) || 's') === 's') C.push({id: 'b' + bi, n: BT(Q), foe: bossFoes(bi, BV[bi] || 0).filter(f => f.m)}); const T = C.filter(x => x.foe.length).sort((x, y) => top(y.foe) - top(x.foe)).slice(0, 3), key = T.map(x => x.id).join() + hp.map(x => Math.round(x * 10)).join(); if (!T.length || key === HK) return; HK = key;
    const play = (x, h, s) => WQ = WQ.catch(() => null).then(() => on() ? SIMX.watch({me: S, a, hp: h, st: s, foe: x.foe, fa: 0, fhp: [], fst: [], odds: 24}, on) : null);
    for (const x of T) { const now = await play(x, hp, st); if (!now) { if (!on()) HK = ''; return; } if (now.w > .9 && now.v > .9) continue; const full = await play(x, hp.map(q => RNS.nz && q <= 0 ? 0 : 1), []); if (!full) { if (!on()) HK = ''; return; } if (full.w - now.w > .15) { out('heal', t('hlW', x.n, Math.round(now.w * 100), Math.round(full.w * 100)), 2); return; } if (RNS.nz && full.v - now.v > .12) { out('heal', t('hlN', x.n), 2); return; } }
  }

  /* ---------- at the place of the next big battle: how many healing items it takes (ptRun in run.js), said once per boss ---------- */
  const SHP = new Set(); async function shop() {
    const bi = nextBoss(), Q = BOSS[bi], key = bi + ':' + ST, S = mineS(); if (!Q || !Q.w || !PLACE || SHP.has(key) || rnBase(Q.w) !== rnBase(PLACE) || !ptOn(bi) || !S.length || S.some(v => (v.gs || []).includes('mv'))) return; SHP.add(key); const off = () => !!(B && !B.done) || bi !== nextBoss();
    WQ = WQ.catch(() => null).then(() => off() ? null : ptRun(bi, S, off)).then(D => { if (!D) { SHP.delete(key); return; } RNPT = Object.assign(D, {key: ptKey()}); if (D.c > 0 && !(D.known && D.have >= D.c)) out('buy', '🧴 ' + rnBossT(bi) + ': ' + ptTx(D).slice(0, 3).join(' '), 1); }).catch(e => { console.warn(e); });
  }

  /* ---------- a page that shows one of my Pokémon and one item (its summary), or a message outside of battles about giving or taking one: what it holds. R = lines of text found anywhere on the screen (LIVE.words) ---------- */
  function page(R, msg) {
    const I = items(), S = mineS(); if (!I.length || !S.length || B) return 0; const N = S.flatMap(myN), it = new Set(), who = new Set(), P = I.map(x => [x, x.split(' ').length]);
    for (const L of R) { for (let i = 0; i < L.length; i++) { for (let n = 3; n; n--) { if (i + n > L.length) continue; const q = L.slice(i, i + n), C = P.filter(x => x[1] === n).flatMap(x => msg ? [x[0], x[0] + '!', x[0] + '.'] : [x[0]]), r = LIVE.solve(q, C, 'b', .7); if (r) { it.add(r.s.replace(/[!.]$/, '')); i += n - 1; break; } } } const r = L.map(q => LIVE.solve([q], N.filter(x => !x.includes(' ')).flatMap(x => msg ? [x, x + '.', x + '!', x + "'s"] : [x]), 'b', .7)).find(Boolean); if (r) who.add(S.findIndex(v => myN(v).includes(r.s.replace(/(?:[.!]|'s)$/, '')))); }
    if (it.size !== 1 || who.size !== 1) return 0; const v = S[[...who][0]]; let n = [...it][0]; if (msg) { if (/took|from|received/i.test(msg)) n = ''; else if (!/hold|given|gave/i.test(msg)) return 0; } if (v.i === n && !(v.gs || []).includes('i')) return 1; holds(v.m.k, n, 1); out('note', t('itS', LP(base(v.m.d)), n ? LI(n) : t('liN')), 0); return 1;
  }
  /* a wild one showed a move: from now on it counts as one of its four */
  function knows(n) { const f = B.foe[B.fa]; if (!B.wild && !f.gen) return; const id = MVN[norm(n)]; if (id == null || f.mv.includes(id)) return; f.mv = [id, ...f.mv.filter(x => B.fm.has(MV[x].n)), ...f.mv.filter(x => !B.fm.has(MV[x].n))].slice(0, 4); }

  /* ---------- wild Pokémon ---------- */
  const area = () => { if (!PLACE) return null; const p = rnBase(PLACE); return rnAreas().find(a => a.n === p) || null; };
  const good = m => { const bi = nextBoss(); if (bi < 0) return null; const cap = capFor(bi); let k = m.k; for (let i = 0; i < 3; i++) { const e = rnEvos(k).find(x => x[1]); if (!e) break; k = e[0]; } const v = genSet(BYK.get(k), autoRole(BYK.get(k)), {cap, egg: false, foes: null, s: Math.min(BOSS[bi].st, POST)}); v.lv = cap; if (!v.mv.length) return null; const F = bossFoes(bi, BV[bi] || 0).filter(f => f.m), n = F.filter(f => { const r = rank([meB(v, cap)], foeB(f))[0]; return r && r.s > 40; }).length; return n >= Math.max(2, F.length / 3) ? bi : null; };
  function wild(d, lv) {
    start({wild: 1}); foeIs(d, lv); B.fa = 0; const m = B.foe[0].m, have = rnFam().has(famK(m.k)) || !RNS.nz && GOT.has(famK(m.k)), a = area(), n = LP(base(d)), hd = t('lvW0', n), fits6 = moOk(m); let x = '', i = 0, want = 0;
    if (RNS.nz) { const done = a && rnUsed(a.n); if (!fits6) x = t('lvWT'); else if (RNS.dup && have) x = t('lvWD'); else if (done) x = t('lvWU'); else { want = 1; i = 2; x = a ? t('lvWF') : t('lvWF0'); } }
    else { const odd = Math.max(0, ...(ENC[m.k] || []).filter(e => PLACE && rnBase(e[0]) === rnBase(PLACE)).map(e => parseFloat(e[2]) || 0)); if (have) x = t('lvWH'); else { x = t('lvWN'); i = 1; let g = null; try { g = good(m); } catch (e) { } if (g != null) { want = 1; i = 2; x += ' ' + t('lvWG', BT(BOSS[g])); } if (odd > 0 && odd <= 5) { want = 1; x += ' ' + t('lvWR', nf(odd)); } } }
    /* hunted: only the number, unless it is the first one of a place in a Nuzlocke */ const hu = met(d), v = x; if (hu) { if (RNS.nz && want) x += ' ' + hu; else { x = hu; i = want = 0; } } B.wt = x; B.want = want; B.nz1 = RNS.nz && want && a ? a.n : ''; out('wild', hd + ' ' + x, i, 0, hd + ' ' + v);
  }
  /* Nuzlocke: the encounter of this place is noted by itself */
  const GOT = new Set(LS.g('lvgot', []) || []); /* caught while Live was on, also outside a Nuzlocke */
  function caught() {
    const p = B.nz1, f = B.foe[0], k = f.m.k, sh = B.shy ? 1 : 0, n = (sh ? '✨ ' : '') + LP(base(f.m.d)), g = famK(k), g0 = GOT.has(g), box0 = BOX.has(k); GOT.add(g); LS.s('lvgot', [...GOT].slice(-400));
    /* in a Nuzlocke only what counts goes into the box: the first one of a place, or a shiny if the rules allow it */
    const c1 = RNS.nz && p && !rnUsed(p), c2 = RNS.nz && !c1 && sh && RNS.shy; if (RNS.nz && !c1 && !c2) { end(); return; }
    const m0 = p ? RNS.m[p] : 0, r0 = RNS.c.length; if (c1 || c2) { RNSY = sh; rnCatch(k, p || (area() || {}).n || ''); } else if (!box0) { BOX.add(k); rnChg(); } const rc = RNS.c.length > r0 ? RNS.c[RNS.c.length - 1] : null, c = keepC(k, f.lv, sh), w = !c ? '' : MINE.party.includes(c) ? 'bxP' : 'bxB';
    note(c1 || c2 ? (p ? t('lvN1', n, LL(p)) : t(w || 'bxB', n)) : t(w || 'bxB', n), () => { if (rc) { const i = RNS.c.indexOf(rc); if (i >= 0) RNS.c.splice(i, 1); if (m0) RNS.m[p] = m0; } if (!box0) BOX.delete(k); if (!g0) { GOT.delete(g); LS.s('lvgot', [...GOT]); } if (c && MINE) { for (const q of ['party', 'box']) MINE[q] = (MINE[q] || []).filter(x => x !== c); LS.s('mine', MINE); MYSH = null; } rnChg(); }, c1 || c2 || sh ? 1 : 0); end();
  }
  /* it joins what the guide knows of my Pokémon: the party while there is room, else the box. Level from the screen, moves as wild ones have them, ability and nature are open until they are read (gs, est). The next save file replaces all of it */
  function keepC(k, lv, sh) {
    if (!MINE || !MINE.party || !lv) return null; let c; try { c = snRec({k, lv, nw: 1, ab: null, i: '', nat: null, mv: rtMoves(BYK.get(k), lv).map(i => MV[i].n), st: null, sh}); } catch (e) { console.warn(e); return null; }
    if (!c.gs.includes('mv')) c.gs.push('mv'); if (MINE.party.length < 6) MINE.party.push(c); else (MINE.box = MINE.box || []).unshift(c); MINE.box = (MINE.box || []).slice(0, 800); MYSH = null; LS.s('mine', MINE); return c;
  }
  /* ---------- my levels: kept up to date, and in a Nuzlocke a word before one of mine gets too strong (limit = rnLim in run.js) ----------
     A level read from the plate has to be there several times in a row, one digit read wrongly must not raise an alarm. Every warning comes once per Pokémon and limit (key lvlim), only "above it" again in every battle, then just in writing */
  let LC = {i: -1, lv: 0, n: 0}; const LIM = () => LS.g('lvlim', []) || [];
  function level(i, lv, xp) { if (LC.i !== i || LC.lv !== lv) { LC = {i, lv, n: 1, l0: B.me[i].lv}; return; } if (++LC.n === 4) { if (Math.abs(lv - LC.l0) < 9) grew(i, lv, xp); } else if (LC.n > 4 && xp >= .8) limit(i, lv, xp); }
  function grew(i, lv, xp) {
    const v = B.me[i], c = MINE && (MINE.party || []).find(c => c.k === v.m.k && c.lv <= lv && lv - c.lv < 9); v.lv = lv; if (c && c.lv < lv) { c.lv = lv; if (c.st) c.st = stats(BYK.get(c.k), lv, c.nat, c.ev, c.iv); LS.s('mine', MINE); } limit(i, lv, xp);
  }
  function limit(i, lv, xp) {
    const L = rnLim(); if (!L || lv < L - 2) return; const v = B.me[i], own = G.id === 'bb2', s = lv > L ? 'o' : lv < L ? 'n' + (L - lv) : xp >= .8 && !own ? 'x' : 'a', key = [v.m.k, L, s].join('|'), S = LIM(), was = S.includes(key); B.lim = B.lim || new Set(); if (B.lim.has(key) || was && s !== 'o') return; B.lim.add(key); if (!was) { S.push(key); LS.s('lvlim', S.slice(-200)); }
    const n = LP(base(v.m.d)), by = LTN(NEXT[ST]); out('lim', s === 'o' ? '⛔ ' + t(own ? 'liOb' : 'liO', n, lv, L, by) : s === 'x' ? '⚠️ ' + t('liX', n, L) : s === 'a' ? '⚠️ ' + t(own ? 'liAb' : 'liA', n, L, by) : '⚠️ ' + t('liC', n, lv, L, by), was ? 0 : s === 'o' || s === 'x' ? 2 : 1);
  }
  /* ---------- shiny hunt (HUNTC, ../../dex/hunt-core.js): every wild one of the kind that is hunted counts by itself. Whether it is a shiny the player has to say, Live can't see that ---------- */
  const HG = () => G.id === 'bb2' ? '' : G.id.replace(/^mg-/, ''), hOf = (Z, d) => Z.L.filter(h => !h.f && h.n === d && h.g === HG()).sort((a, b) => (b.i === Z.c) - (a.i === Z.c) || b.i - a.i)[0]; let HN = null;
  function met(d) { HN = {d, at: Date.now()}; if (!window.HUNTC) return ''; const Z = HUNTC.get(), h = hOf(Z, d); if (!h) return ''; const o = Z.L.find(x => x.i === Z.c); if (o && o !== h && o.a) { o.t = HUNTC.ms(o); o.a = 0; } Z.c = h.i; HUNTC.tick(h, 1); HUNTC.put(Z); return huX(h); }
  const huX = h => '✨ ' + t('huN', nf(HUNTC.cnt(h)), (x => nf(x < .1 ? Math.round(x * 1000) / 10 : Math.round(x * 100)))(HUNTC.luck(h)));
  /* for the window: the wild one that is there (or was a moment ago) */
  const hunt = () => { if (!HN || !window.HUNTC || !(B && B.wild) && Date.now() - HN.at > 3e5) return null; const h = hOf(HUNTC.get(), HN.d); return {n: LP(base(HN.d)), x: h ? huX(h) : '', on: h ? 1 : 0, c: h ? HUNTC.cnt(h) : 0, got: HN.got ? 1 : 0}; };
  function huntDo(q) {
    if (!HN || !window.HUNTC) return; const Z = HUNTC.get(); let h = hOf(Z, HN.d);
    if (q === '+') { if (!h) { /* 1/512: the hack's own number (its website) */ h = HUNTC.start(Z, {n: HN.d, g: HG(), o: G.id === 'bb2' ? 512 : 4096}, 1); h.b = 0; h.a = Date.now(); } } else if (!h) return; else if (q === '-') HUNTC.tick(h, -1);
    else if (q === '!') { const c = HUNTC.cnt(h), id = h.i, d = HN.d, b = B; HUNTC.won(h, 1); HN.got = 1; if (b && b.wild) { b.shy = 1; b.want = 1; b.k = ''; } const mk = on => { const c = MINE && (MINE.party || []).concat(MINE.box || []).find(c => (BYK.get(c.k) || {}).d === d && Date.now() - HN.at < 3e5 && c.est); if (c && !(B && B.wild)) { c.sh = on; MYSH = null; LS.s('mine', MINE); } }; mk(1);
      note('✨ ' + t('huG', LP(base(d)), nf(c)), () => { const Z = HUNTC.get(), h = Z.L.find(x => x.i === id); if (h) { HUNTC.won(h, 0); HUNTC.put(Z); } if (HN) HN.got = 0; if (B === b && b) b.shy = 0; mk(0); }, 1); }
    HUNTC.put(Z);
  }
  function left() { const p = B.nz1; if (p && !rnUsed(p)) { RNS.m[p] = 1; rnChg(); out('note', t('lvN2', LL(p)), 1); } end(); }

  /* ---------- hints ---------- */
  const pos = () => JSON.stringify([B.a, B.fa, Math.round((B.hp[B.a] || 0) * 50), Math.round((B.fhp[B.fa] || 0) * 48), B.used, B.st[B.a], B.fst[B.fa], B.b, B.fb, B.wx, B.it, B.fit, B.last, B.flast, (B.me[B.a] || {mv: []}).i, (B.me[B.a] || {mv: []}).mv.map(m => m.n).join(), bagN().join()]);
  const held = (A, H) => H.some(x => x != null) ? A.map((v, i) => H[i] == null ? v : Object.assign({}, v, 'it' in v ? {it: H[i]} : {i: H[i]})) : A, sit = x => Object.assign({me: held(B.me, B.it), last: B.last, flast: B.flast, a: B.a, hp: B.hp, st: B.st, b: B.b, foe: held(B.foe, B.fit), fa: B.fa, bag: bagL(), fhp: B.fhp, fst: B.fst, fb: B.fb, mega: B.mega, wx: B.wx, turn: B.turn}, x);
  /* thinking ahead: as soon as nothing moves any more on the plates the turn after this one is worked out, while the game still shows its animations. When the menu comes the answer is there; if it isn't yet, the quick
     one is shown at once and the test battles get a moment longer (WAIT ms). One at a time: PRE = {key, r: the answer, q: the quick one, by: when it has to be there, cb: somebody waits} */
  const WAIT = 600; let PRE = null, WQ = Promise.resolve(), still = '', sn = 0;
  function calc(kind, x) {
    const key = kind + pos(); if (PRE && PRE.key === key) return PRE; const b = B, P = PRE = {key, by: 0, cb: null, q: null, r: null, done: 0}, on = () => PRE === P && b === B, d = sit(Object.assign({early(r) { P.q = r; if (P.cb && on()) P.cb(); }, left: () => P.by ? P.by - Date.now() : 1, more: 2600}, x));
    WQ = WQ.then(() => on() ? SIMX.watch(d, on) : null).catch(() => null).then(r => { P.r = r; P.done = 1; if (!on()) return; if (P.cb) P.cb(); else if (kind === 't' && r && r.t) say({k: 'soon', x: short(r.t)}); /* the voice can get ready */ }); return P;
  }
  const can = () => !B.two && B.me.length && !B.un && B.a >= 0 && B.fa >= 0 && B.foe && B.foe[B.fa] && B.fhp[B.fa] > 0 && B.hp[B.a] > 0 && !(B.me[B.a].gs || []).includes('mv'), think = () => calc('t', {prob: B.wild && B.want ? 1 : 0});
  /* the very first estimate (no test battles yet, no w) is wrong too often to be shown right away: only if the tests take longer than HOLD */
  const HOLD = 700, wait = (P, f) => { const t0 = Date.now(); P.by = P.by || t0 + WAIT; P.cb = () => { if (P.done) { P.cb = null; if (P.r) f(P.r); } else if (P.q && (P.q.w != null || Date.now() - t0 >= HOLD)) f(P.q, 1); }; P.cb(); if (P.cb) setTimeout(() => { if (P.cb && PRE === P) P.cb(); }, HOLD + 10); };
  function turn() {
    if (B.two) return; if (!B.me.length || B.un) { if (B.k !== 'no') { B.k = 'no'; out('turn', t(B.me.length ? 'lvNk' : 'lvNo'), B.noP ? 0 : 1); B.noP = 1; } return; } if (B.a < 0 || B.fa < 0 || !B.foe) return;
    const k = pos(); if (k === B.k) return; B.k = k; B.turn++; logT(); const v0 = B.me[B.a], cur = B.log[B.log.length - 1];
    /* the moves were only filled in by the guide: a hint for a move that isn't there helps nobody */
    if (v0.gs && v0.gs.includes('mv')) { out('turn', t('lvFt', LP(base(v0.m.d))), 1); return; }
    const b = B; wait(think(), (r, pre) => {
      const who = LP(base(b.me[b.a].m.d)), dng = r.dng ? t('lvD', who) + ' ' : '', i = r.dng ? 2 : 1, a = Object.assign(r.catch ? {} : more(r), {pre});
      /* out loud: what to do first, in a few words (the voice starts sooner), the danger after it */
      if (!pre && !r.catch) cur.tip = r.bag ? {bag: r.bag} : r.sw != null ? {sw: r.sw} : v0.mv[r.mi] ? {mv: v0.mv[r.mi].n} : null;
      if (r.bag) { const x = t(r.dng ? 'bgU1' : 'bgU2', healN(r.bag), who); out('turn', x, 2, a, short(x)); return; }
      const x = r.catch ? r.ko ? t('lvC3') : r.use ? t(r.st ? 'lvC4' : 'lvC1', LM(r.use)) : t('lvC2') : r.t; if (x) out('turn', x + (dng ? ' ⚠️ ' + dng.trim() : ''), !r.catch && b.wild && !r.dng ? 0 : i, a, short(x) + (r.catch ? '' : nx(r)) + (r.dng ? ' ' + dng.trim() : ''));
    });
  }
  const short = x => { const s = x.split(/[:：]/)[0].trim(); return /[.!?。！]$/.test(s) ? s : s + (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s) ? '。' : '.'); };
  /* the other good choice: who else could come in, or the best attack if switching is better. In one line only if it is nearly as good */
  const nmO = i => LP(base(B.me[i].m.d)), more = r => { const A = (r.alts || []).filter(x => B.hp[x.sw] > 0), n = A[0]; return {alts: A.map(x => x.sw), mi: r.mi, sw: r.sw, bag: r.bag, n: r.sw != null && r.nx ? t('lvTh', LM(r.nx)) : '', s: r.sw != null || r.bag ? r.alm && (r.sw != null || r.w - r.alm.w <= .25) ? t(r.w - r.alm.w <= .25 ? 'lvUs' : 'lvSt', LM(r.alm.n)) : n && r.w - n.w <= .1 ? t('lvSw', nmO(n.sw)) : '' : n && r.w - n.w <= .25 ? t('lvSw', nmO(n.sw)) : ''}; };
  const nx = r => r.sw != null && r.nx ? ' ' + t('lvTh', LM(r.nx)) : '';
  function sendIn() { const b = B; if (b.two || b.wild && b.fhp[b.fa] === 0 || b.fa < 0 || !b.me.some((v, i) => b.hp[i] > 0)) return; wait(calc('s', {rep: 1}), (r, pre) => { if (r.t) out('send', r.t, 2, Object.assign(more(r), {pre}), short(r.t) + nx(r)); }); }

  /* ---------- the party on the lower screen: who has how many HP, and who is new ---------- */
  function party(T) { const S = B ? B.me : mineS(); if (!S.length) return; for (const q of T) { const r = LIVE.solve(q.L, S.flatMap(myN), 'b', .3); if (!r) continue; LIVE.learn(r, 'b'); const i = S.findIndex(v => myN(v).includes(r.s)), h = q.now != null ? q.now / q.max : q.hp, h0 = HP.get(S[i].m.d); if (q.now === 0 && q.hp === 0 && h0 && h0.h > 0) died(S[i].m.k); HP.set(S[i].m.d, {h, s: (HP.get(S[i].m.d) || {}).s || ''}); if (B) B.seen[i] = 1; if (B && i !== B.a) B.hp[i] = h; } if (!B || B.done) later(); }
  /* somebody is there the guide doesn't know: the whole picture is read once (float.js) */
  function strange(T) { const S = mineS(), N = S.flatMap(myN), un = !S.length || T.length > S.length || T.some(q => !LIVE.solve(q.L, N, 'b', .3)); if (!un) { ps = ''; return; } const s = T.map(q => LIVE.text(q.L, 'b')).join('|'); if (s !== ps) { ps = s; pn = 0; } if (++pn === 3) ask(); }
  function known(M) { if (!B || B.a < 0) return; const R = M.map(q => q && LIVE.solve(q, moves(), 'b', .5)); if (R.some((r, i) => !r && M[i])) return; const L = R.filter(Boolean).map(r => { LIVE.learn(r, 'b'); return MV[MVN[norm(r.s)]]; }).filter(Boolean); const v = B.me[B.a]; if (!L.length || B.un) return; const gs = v.gs && v.gs.includes('mv'); if (!gs && L.map(m => m.n).join() === v.mv.map(m => m.n).join()) return; v.mv = L.map(m => ({n: m.n, t: m.t, c: m.c}));
    /* kept: from now on these are read moves, not guessed ones */
    if (gs) { v.gs = v.gs.filter(x => x !== 'mv'); const c = MINE && (MINE.party || []).find(c => c.k === v.m.k); if (c) { c.mv = L.map(m => m.n); c.gs = (c.gs || []).filter(x => x !== 'mv'); LS.s('mine', MINE); } } if (B.turn && B.k) { B.k = ''; turn(); } }

  /* ---------- one look ---------- */
  function on(o) {
    if (!SIMX || !WORLDX || !WORLDX.data) return; const L = o.L, m = L && /[.!?]$/.test(o.msg) ? o.msg : '';
    if (o.P) { const C = (WORLDX.data.areas || []).map(a => a.n.split(':')[0]).concat(Object.values(ENC).flatMap(e => e.map(x => x[0].split(':')[0]))), r = LIVE.solve(o.P, [...new Set(C)], 'b', .5); if (r) { LIVE.learn(r, 'b'); if (B) end(); if (r.s !== PLACE || lastP !== r.s) { lastP = PLACE = r.s; LS.s('lvp', PLACE); const a = area(); if (a && RNS.nz && !rnUsed(a.n) && a.st <= ST) out('place', t('lvP1', LL(r.s)), 1); later(); } } }
    if (o.foe || o.me || L) gone = 0; else if (B && ++gone > 40) end();
    /* another text: the turn is played */
    if (ADV && ADV.k === 'turn' && L && o.msg.length > 3 && !/^What/.test(o.msg)) { ADV = null; if (B) B.k = ''; if (PRE) PRE.cb = null; }
    if (B && L && o.msg.length > 3 && !/^What/.test(o.msg)) B.went = 1;
    if (m && m !== seen) {
      seen = m; if (!B && L.length > 3) page([L], m); if (L.length > 3) { let r;
        if ((r = /^A wild /.test(m) && LIVE.solve(L, names().map(x => `A wild ${x[0]} appeared!`), 'b', .5))) { LIVE.learn(r, 'b'); const d = dOf(r.s.slice(7, -10)); if (!B || !B.wild || Date.now() - B.t0 > 4000) { B = null; WLD = {d, n: 0}; } }
        else if (/^You are ch/.test(m)) { const C = trainers().filter(q => fits(L, `You are challenged by ${q.s}!`)).sort((a, b) => near(b) - near(a)); if (C.length) { LIVE.learn(fits(L, `You are challenged by ${C[0].s}!`), 'b'); meet(C[0]); } else start({}); }
        else if (/full health\.?/.test(m)) HP.clear(); }
      if (B && !/^What will /.test(m)) told(L);
    }
    if (WLD) { /* the level stands on the plate, a moment later; without it (gone quickly) it is said without */ const lv = o.foe && +o.foe.lv; if (lv || ++WLD.n > 6) { const w = WLD; WLD = null; wild(w.d, lv || 0); } }
    if (!B && o.foe && o.me) start({});
    /* my plate can't be read at all: the question itself says who is out, the HP stay as they were */
    if (B && m && !o.me && o.foe && B.me.length && /^What will /.test(m)) { let b = null; B.me.forEach((v, i) => myN(v).forEach(n => { const r = fits(L, `What will ${n} do?`); if (r && (!b || r.v > b.v)) b = {i, v: r.v}; })); if (b && B.hp[b.i] > 0) o = Object.assign({}, o, {me: {i: b.i, hp: null, now: null, max: null, lv: ''}}); }
    if (B && o.me && !o.me.i && m && /^What will /.test(m)) o.me.Q = L; const bl = B && o.N && m && /^What will /.test(m) ? balls(o.N) : null; if (B && (o.foe || o.me)) plates(o); if (bl) bl();
    if (o.T) { party(o.T); strange(o.T); } if (o.M) known(o.M); if (o.bag) { /* twice the same: nothing was still sliding in */ const k = o.bag.t + o.bag.p + o.bag.I.map(q => LIVE.text(q.L, 'b') + q.n).join(); if (k === bk) bagSeen(o.bag); bk = k; }
    if (B && m && /^What will /.test(m) && o.me && o.foe) { if (o.wx) B.wx = o.wx; turn(); }
    else if (B && o.me && o.foe && can()) { const k = pos(); if (k !== still) { still = k; sn = 0; } else if (++sn === 1) think(); }
  }
  let WLD = null, bk = '';
  return {ok: okGame, on, get items() { return ITL; }, places: () => [...new Set((WORLDX && WORLDX.data ? WORLDX.data.areas : []).map(a => a.n.split(':')[0]).concat(Object.values(ENC).flatMap(e => e.map(x => x[0].split(':')[0]))))], set tell(f) { say = f; }, set want(f) { ask = f; }, get adv() { return ADV; }, again() { ps = ''; pn = 0; if (B && !B.turn) B.me = []; }, holds, page, get rev() { return REV; }, get notes() { return notes(); }, undo, bag: bagN, bagS, bagSet, hunt, huntDo, load: () => { loadIt(); if (!window.HUNTC) { const x = document.createElement('script'); x.src = HSRC; document.head.append(x); } return WORLDX && !WORLDX.data ? WORLDX.load() : Promise.resolve(); }, get now() { return NOW; }, get b() { return B; }, get place() { return PLACE; }, t};
})();
