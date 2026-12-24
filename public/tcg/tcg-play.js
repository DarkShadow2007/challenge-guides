/* TCG Pocket practice battles: the board, your moves, the other player and the ⭐ hint. Rules and thinking: pocket-sim.js */
'use strict';
const PLAY = window.PLAY = (() => {
  let S = null, D2 = null, LOG = [], sel = null, tip = null, busy = false, foeN = '', meN = '', ready = false, run = 0, full = false, open = false; const W = []; let job = 0; const wait = {};
  const f = i => X().f[i], pic = (i, o = {}) => K(X().best[i], null, {flat: 1, now: 1, ...o}), name = i => nm(f(i)[0]), wt = ms => new Promise(r => setTimeout(r, ms));
  function init() { if (ready) return; ready = true; PSIM.init(X().f); try { const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); for (let i = 0; i < n; i++) { const w = new Worker('pocket-worker.js'); w.postMessage({f: X().f}); w.onmessage = e => { const x = wait[e.data.id]; if (x) x(e.data.r); }; w.onerror = () => { W.length = 0; Object.values(wait).forEach(x => x([])); }; W.push(w); } } catch (e) { W.length = 0; } }
  // every helper plays its own games; the results are added up
  function think(ms) {
    if (!W.length) return new Promise(r => setTimeout(() => r(PSIM.think(S, ms / 2)), 30)); const s = PSIM.clone(S), id = ++job; for (const k in wait) delete wait[k];
    return new Promise(res => { const all = []; let n = W.length; const end = () => { delete wait[id]; const m = {}; all.flat().forEach(x => { const k = JSON.stringify(x.A), o = m[k] = m[k] || {A: x.A, s: 0, n: 0}; o.n += x.n || 1; o.s += (x.w ?? .5) * (x.n || 1); }); const L = Object.values(m), top = Math.max(1, ...L.map(x => x.n)); res(L.map(x => ({A: x.A, w: x.s / x.n, n: x.n})).sort((a, b) => (b.n > top * .3) - (a.n > top * .3) || b.w - a.w)); }; wait[id] = r => { all.push(r); if (!--n) end(); }; W.forEach(w => w.postMessage({S: s, ms, id})); });
  }
  /* decks to choose from */
  const known = l => !l.some(i => PSIM.card(i).why), funcs = l => l.flatMap(([k, n]) => { const i = idx(k); return i == null ? [] : Array(n).fill(X().c[i][2]); });
  const list = () => { init(); return [...DK.map(x => { const l = funcs(sorted(x.c)); return {id: 'my/' + x.id, n: '🧩 ' + x.n, l, e: '', my: 1, s: sorted(x.c).filter(([k]) => fOf(idx(k))[1] === 0).sort((a, b) => fOf(idx(b[0]))[3] - fOf(idx(a[0]))[3]).slice(0, 2).map(([k]) => k)}; }).filter(x => x.l.length === 20), ...X().m.d.map((x, i) => ({id: 'top/' + x[0], n: dn(x), l: funcs(x[8]), e: x[12] || '', s: x[2], r: i, p: x}))]; };
  const bad = d => d.l.filter((c, i) => PSIM.card(c).why && d.l.indexOf(c) === i), noB = d => !d.l.some(c => { const x = PSIM.card(c); return !x.k && !x.st; }), usable = d => known(d.l) && !noB(d);
  const REC = () => LS.g('rec', {}), save = () => LS.s('bt', S && S.win == null ? {S: {...S, log: []}, D2: D2.map(d => ({l: d.l, e: d.e})), LOG: LOG.slice(-40), foeN, meN, me: PLAY.me, foe: PLAY.foe} : null);
  function start(me, foe) { D2 = [me, foe].map(d => ({l: d.l, e: d.e || PSIM.energy(d.l)})); S = PSIM.start(D2[0], D2[1]); LOG = []; meN = me.n; foeN = foe.n; PLAY.me = me.id; PLAY.foe = foe.id; sel = tip = null; busy = false; full = false; run++; open = true; draw(); scrollTo(0, 0); }
  function resume() { const b = LS.g('bt', null); if (!b) return; init(); S = b.S; S.log = []; D2 = b.D2; LOG = b.LOG; foeN = b.foeN; meN = b.meN; PLAY.me = b.me; PLAY.foe = b.foe; sel = tip = null; busy = false; run++; open = true; draw(); loop(); }
  function stop() { run++; save(); open = false; draw(); scrollTo(0, 0); }
  /* what happened, in as few words as possible */
  const IC = {Asleep: '😴', Paralyzed: '⚡', Poisoned: '☠️', Burned: '🔥', Confused: '💫'};
  function line(x) {
    const [k, p, a, b, c] = x, q = p ? 'fo' : '', L = s => `<div class="${q}">${p ? '🔴' : '🔵'} ${s}</div>`, n = i => esc(name(i));
    switch (k) {
      case 'turn': return `<div class="mu">— ${t(p ? 'plFoeT' : 'plMyT', a)} —</div>`; case 'first': return L(t(p ? 'plFoe1' : 'plMe1')); case 'draw': return L('🎴 +' + a); case 'find': return p ? L('🔎 +' + a.length) : a.length ? L('🔎 ' + a.map(n).join(', ')) : L('🔎 –');
      case 'ene': return L(n(a) + ' +' + en(b)); case 'dmg': return L(`${b === undefined ? '' : ''}${c === 'po' ? '☠️' : c === 'bu' ? '🔥' : '💥'} ${n(a)} −${b}`); case 'heal': return L(`💚 ${n(a)} +${b}`); case 'st': return L(`${IC[b]} ${n(a)}: ${t('st' + b)}`); case 'wake': return L(`${n(a)}: ${t('plWake')}`);
      case 'offE': return L(`${n(a)} −${b} ${t('energy')}`); case 'offC': return L('🗑 ' + n(a)); case 'in': return L('↪ ' + n(a)); case 'bench': return L('＋ ' + n(a)); case 'evo': return L(`⬆ ${n(a)} → ${n(b)}`); case 'play': return L('🃏 ' + n(a)); case 'back': return L('🃏 ↩ ' + n(a)); case 'cave': return L('🃏 ' + n(a)); case 'tool': return L(`🔧 ${n(a)} → ${n(b)}`); case 'abi': return L('✨ ' + n(a) + (PSIM.card(a).abi ? ': ' + esc(PSIM.card(a).abi) : '')); case 'ret': return L('↩ ' + n(a));
      case 'atk': return L(`⚔️ <b>${n(a)}: ${esc(b)}</b>`); case 'miss': return L(`⚔️ ${n(a)}: ${esc(b)} – ${t('plMiss')}`); case 'coin': return L('🪙 ' + t('plCoin', a, b)); case 'ko': return L(`💀 <b>${n(a)}</b> · ${'●'.repeat(b)}`);
    } return '';
  }
  const flush = () => { const n = S.log.length; LOG.push(...S.log); S.log = []; if (LOG.length > 400) LOG = LOG.slice(-300); return n; };
  // the play-outs are too optimistic for the player who chooses; corrected with strong against strong battles (tools/tcg/sim_calib.js)
  const CAL = [[0, .03], [.15, .15], [.5, .46], [.65, .57], [.75, .67], [.85, .75], [1, .93]], real = w => { let i = 1; while (i < CAL.length - 1 && w > CAL[i][0]) i++; const [a, b] = CAL[i - 1], [c, d] = CAL[i]; return Math.max(1, Math.round((b + (w - a) / (c - a) * (d - b)) * 100)); };
  /* the turns */
  async function loop() {
    const r = run; if (S.win != null) return over();
    while (S.win == null && PSIM.who(S) === 1) {
      busy = true; paint(); let a; const L = PSIM.legal(S);
      if (L.length === 1) a = L[0]; else if (LS.g('lvl', 1) && S.ph !== 'setup') { a = (await think(700))[0]?.A; if (r !== run) return; if (!a || !L.some(x => JSON.stringify(x) === JSON.stringify(a))) a = PSIM.pick(S); } else a = PSIM.pick(S, 14);
      PSIM.play(S, a); const n = flush(); if (S.ph !== 'setup') { save(); paint(); if (n) await wt(a.t === 'atk' ? 1100 : 650); } if (r !== run) return;
    }
    busy = false; if (S.win != null) return over(); paint();
  }
  function over() { busy = false; flush(); const R1 = REC(), k = PLAY.me, x = R1[k] = R1[k] || [0, 0, 0]; if (!S.done) { S.done = 1; x[S.win === 0 ? 0 : S.win === 1 ? 1 : 2]++; LS.s('rec', R1); } save(); paint(); }
  function act(a) { if (busy || !S || S.win != null) return; PSIM.play(S, a); flush(); sel = tip = null; save(); loop(); }
  /* names of the moves */
  const side = a => { let s = ''; if (a.t === 'tr') s = f(a.f)[13]; else if (a.t === 'abi') s = f(S.P[0].m[a.m].f)[11][0][1]; else if (a.t === 'atk') s = f(S.P[0].m[0].f)[12][a.i][3]; return /(1 of your opponent's|yours or your opponent's)/.test(s.replace(/[’`]/g, "'")) ? 1 : 0; };
  const est = a => { const m = S.P[0].m[0], o = S.P[1].m[0]; return o ? Math.round(PSIM.est(S, 0, m, PSIM.card(m.f).at[a.i], o, a.x)) : 0; };
  function what(a) { // [icon, words, key of the group]
    const P1 = S.P[0], m = P1.m[a.m];
    switch (a.t) {
      case 'set': return ['＋', t(P1.m[0] ? 'plBench' : 'plActive'), 'set' + a.f]; case 'ok': return ['✓', t('plReady'), 'ok']; case 'bench': return ['＋', t('plBench') + (a.x ? ' + ' + PSIM.card(a.f).abi : ''), 'b' + a.f + (a.x || '')]; case 'evo': return ['⬆', t('plEvo'), 'evo' + a.f]; case 'candy': return ['🍬', name(a.f) + ' → ' + name(a.g), 'candy' + a.g];
      case 'ene': return [en(P1.en), t('plEne'), 'ene']; case 'cave': case 'sta': return ['🏞', name(S.st), a.t]; case 'toss': return ['🗑', t('plToss', name(m.f)), 'toss' + a.m]; case 'tool': return ['🔧', name(a.f), 'tool' + a.f]; case 'stad': case 'tr': return ['🃏', t('plPlay', name(a.f)), 'tr' + a.f];
      case 'abi': return ['✨', PSIM.card(m.f).abi + ' (' + name(m.f) + ')', 'abi' + a.m]; case 'ret': return ['↩', t('plRet', PSIM.retCost(S, 0)), 'ret']; case 'atk': return ['⚔️', PSIM.card(P1.m[0].f).at[a.i].n, 'atk' + a.i]; case 'end': return ['⏭', t('plEnd'), 'end']; case 'go': return ['↪', t('plSend'), 'go']; case 'pick': return ['🔎', t('plTake'), 'pick']; case 'back': return ['↩', t('plBack'), 'back'];
    } return ['', '', ''];
  }
  function target(a) { // who a move is for: [side, position, card] or null
    if ('m' in a && !['abi', 'toss'].includes(a.t)) return [0, a.m, S.P[0].m[a.m].f]; if (a.t === 'pick' || a.t === 'back' || a.t === 'set') return [0, -1, a.f]; if (a.x == null || a.t === 'bench') return null;
    if (a.t === 'tr' && PSIM.card(a.f).tr.hand) return [0, -1, a.x]; if (a.t === 'tr' && a.x === 9 && S.st) return [2, -1, S.st]; const s = side(a), m = S.P[s].m[a.x]; return m && (a.x || s || a.t !== 'atk') ? [s, a.x, m.f] : null;
  }
  const tName = a => { if (a.t === 'atk' && a.x > 9) return String(a.x).split('').map(i => name(S.P[0].m[+i].f)).join(' + '); const g = target(a); if (!g) return t('plNone'); const m = g[1] >= 0 ? S.P[g[0]].m[g[1]] : null; return esc(name(g[2])) + (m ? ` <span class="mu">${PSIM.left(S, m)} HP${g[1] ? '' : ' · ' + t('plAct')}</span>` : ''); };
  const full1 = a => { const [i, w] = what(a), g = target(a); return `${i} ${w.includes('<') ? w : esc(w)}${g && a.t !== 'set' && a.t !== 'go' ? ' → ' + tName(a) : a.t === 'go' || a.t === 'set' ? ' – ' + esc(name(g[2])) : a.t === 'bench' ? ': ' + esc(name(a.f)) : ''}${a.t === 'evo' ? ` (${esc(name(a.f))})` : ''}`; };
  function why(a) { const m = S.P[0].m[0]; if (a.t === 'atk') { const o = S.P[1].m[0], d = est(a); if (o && d >= PSIM.left(S, o)) return t('whyKo', name(o.f)); return ''; } if (a.t === 'bench' && S.P[0].m.length === 1) return t('whyBench'); if (a.t === 'ene') { const x = S.P[0].m[a.m], c = PSIM.card(x.f), e = x.e + S.P[0].en; if (c.at.some(z => PSIM.pay(e, z.cost) && !PSIM.pay(x.e, z.cost))) return t('whyEne', name(x.f)); } if (a.t === 'ret' && m) return t('whyRet'); if (a.t === 'tr' && /^(Draw|Put \d random)/.test(f(a.f)[13])) return t('whyDraw'); return ''; }
  async function hint() { if (busy || tip === 1) return; tip = 1; paint(); const r = run, s = JSON.stringify(PSIM.legal(S)), L = await think(1800); if (r !== run || s !== JSON.stringify(PSIM.legal(S))) return; tip = L.length ? L : null; paint(); $('.pn')?.scrollIntoView({block: 'nearest'}); }
  /* the board */
  function mon(p, i, can) { const m = S.P[p].m[i]; if (!m) return '<span class="no"></span>'; const h = PSIM.maxHp(S, m), l = Math.max(0, h - m.d), st = [m.sl && 'Asleep', m.pa && 'Paralyzed', m.po && 'Poisoned', m.bu && 'Burned', m.co && 'Confused'].filter(Boolean), s = sel && sel.m === i && !p;
    return `<button class="mo ${can ? 'can' : ''} ${s ? 'sel' : ''}" data-a="${p ? 'plFoe' : 'plMine'}" data-v="${i}" aria-label="${esc(name(m.f))}, ${l} HP${st.map(x => ', ' + t('st' + x)).join('')}">${pic(m.f)}<span class="es">${en(m.e)}</span><span class="su">${st.map(x => IC[x]).join('')}${m.tool != null ? '🔧' : ''}</span><span class="hp">${l}/${h}<i class="b"><s class="${l < h * .35 ? 'lo' : ''}" style="width:${l / h * 100}%"></s></i></span></button>`; }
  const pts = n => `<span class="pt" aria-label="${t('koPts', n)}">${'●'.repeat(Math.min(3, n))}${'○'.repeat(Math.max(0, 3 - n))}</span>`;
  function panel(L) {
    if (S.win != null) return `<h2>${S.win === 0 ? '🏆 ' + t('plWon') : S.win === 1 ? '💀 ' + t('plLost') : '🤝 ' + t('plDraw')}</h2><p class="mu sm" style="margin:0">${S.P[0].pts} : ${S.P[1].pts}</p><div class="two"><button class="pri" data-a="plAgain">🔁 ${t('plAgain')}</button><button data-a="plQuit">${t('plOther')}</button></div>`;
    if (busy) return `<p class="mu" style="margin:0">⏳ ${t('plWait')}</p>`; const G1 = new Map(); let H = '';
    if (tip === 1) H = `<p class="mu sm" style="margin:0">⭐ ${t('plThink')}</p>`; else if (tip) H = `<div class="w g" style="margin:0"><b>⭐ ${full1(tip[0].A)}</b><br><span class="sm">${why(tip[0].A) ? esc(why(tip[0].A)) + ' ' : ''}${tip[0].w != null && tip.length > 1 ? t('plChance', real(tip[0].w)) : ''}</span>${tip[1] && tip[1].n > tip[0].n * .15 ? `<br><span class="sm mu">${t('plNext', full1(tip[1].A), real(tip[1].w))}</span>` : ''}</div><button class="pri" data-a="plTip">⭐ ${t('plDo')}</button>`;
    const btn = (a, h) => `<button data-a="plDo" data-v="${L.indexOf(a)}">${h}</button>`;
    if (sel && sel.g) { const o = L.filter(a => what(a)[2] === sel.g); return `<b>${what(o[0])[0]} ${esc(what(o[0])[1]).replace(/&lt;.*/, '')}</b>${o.map(a => { const g = target(a); return btn(a, (g ? pic(g[2]) : '') + `<span>${tName(a)}${a.t === 'atk' && est(a) ? ' · ' + t('plDmg', est(a)) : ''}</span>`); }).join('')}<button data-a="plBackB">‹ ${t('plCancel')}</button>`; }
    let V = L; if (sel && sel.f != null) V = L.filter(a => a.f === sel.f && a.t !== 'candy' || a.g === sel.f || a.t === 'candy' && a.f === sel.f); else if (sel && sel.m != null) V = L.filter(a => ['evo', 'ene', 'tool', 'abi', 'toss', 'candy'].includes(a.t) && a.m === sel.m || sel.m === 0 && (a.t === 'atk' || a.t === 'ret') || a.t === 'ret' && a.m === sel.m || a.t === 'go' && a.m === sel.m); else if (S.ph !== 'setup' && !S.pend.length) V = L.filter(a => ['atk', 'ene', 'abi', 'ret', 'cave', 'sta', 'toss', 'end'].includes(a.t));
    const O = ['go', 'pick', 'back', 'set', 'atk', 'ene', 'abi', 'evo', 'candy', 'bench', 'tool', 'tr', 'stad', 'cave', 'sta', 'ret', 'toss', 'ok', 'end']; V = V.slice().sort((a, b) => O.indexOf(a.t) - O.indexOf(b.t)); V.forEach(a => { const k = sel && sel.m != null ? L.indexOf(a) : what(a)[2]; G1.set(k, [...(G1.get(k) || []), a]); });
    const B1 = [...G1.values()].map(o => { const a = o[0], [i, w, k] = what(a), at = a.t === 'atk' ? PSIM.card(S.P[0].m[0].f).at[a.i] : null, tx = `${i.includes('<') ? i : i} <span>${esc(w)}${at ? ` ${en(at.cost)}${Math.max(...o.map(est)) ? ' · ' + t('plDmg', Math.max(...o.map(est))) : ''}` : ''}${sel && sel.m != null && ['evo', 'tool', 'candy'].includes(a.t) ? ' – ' + esc(name(a.g ?? a.f)) : ''}</span>`; if (['pick', 'back', 'go', 'set'].includes(a.t)) return o.map(z => btn(z, `${pic(target(z)[2])}<span>${esc(what(z)[1])}: ${tName(z)}</span>`)).join(''); return o.length > 1 || (!sel && target(a) && a.t !== 'atk') ? `<button data-a="plGrp" data-v="${esc(k)}">${tx} ›</button>` : `<button data-a="plDo" data-v="${L.indexOf(a)}" class="${a.t === 'end' || a.t === 'ok' ? '' : a.t === 'atk' ? 'pri' : ''}">${tx}</button>`; }).join('');
    const c = sel ? sel.f ?? S.P[0].m[sel.m]?.f : null, top = S.pend.length ? `<b>${t({pr: 'plNewA', sw: 'plNewA', pick: 'plPick', back: 'plBackT'}[S.pend[0].k])}</b>` : S.ph === 'setup' ? `<b>${t(S.P[0].m[0] ? 'plSet2' : 'plSet1')}</b>` : '';
    return `${H}${top}${B1 || `<p class="mu sm" style="margin:0">${t('plNo')}</p>`}<div class="two">${c != null ? `<button data-a="card" data-k="${esc(X().key[X().best[c]])}">🔍 ${t('card')}</button><button data-a="plBackB">‹ ${t('plCancel')}</button>` : tip ? '' : `<button data-a="plHint">⭐ ${t('plHint')}</button><button data-a="plLog">📜 ${t('plLog')}</button>`}</div>`;
  }
  function board() {
    const L = !busy && S.win == null && PSIM.who(S) === 0 ? PSIM.legal(S) : [], A1 = S.P[0], A2 = S.P[1], can = new Set(L.flatMap(a => a.f != null ? a.t === 'candy' ? [a.f, a.g] : [a.f] : [])), cm = new Set(L.flatMap(a => a.t === 'atk' ? [0] : a.t === 'abi' || a.t === 'toss' || a.t === 'go' ? [a.m] : [])), hide = S.ph === 'setup', row = (p, c) => [1, 2, 3].map(i => S.P[p].m[i] && !(p && hide) ? mon(p, i, c && c.has(i)) : '<span class="no"></span>').join('');
    const hnd = [...new Set(A1.hand)].map(i => [i, A1.hand.filter(x => x === i).length]).sort((a, b) => f(a[0])[1] - f(b[0])[1] || f(a[0])[4] - f(b[0])[4]);
    return `<div class="bd"><div class="bh"><b>🔴 ${esc(foeN)}</b><span>${pts(A2.pts)} · ✋${A2.hand.length} · 🎴${A2.deck.length}</span><button data-a="plQuit" aria-label="${esc(t('close'))}" style="padding:2px 12px;min-height:36px">✕</button></div><div class="bn">${row(1)}</div>
<div class="ac2">${A1.m[0] ? mon(0, 0, cm.has(0)) : '<span class="mo"><span class="k"></span></span>'}${A2.m[0] && !hide ? mon(1, 0) : '<span class="mo"><span class="k"></span></span>'}</div>
<div class="bn">${row(0, cm)}</div><div class="bh"><b>🔵 ${esc(meN.replace('🧩 ', ''))}</b><span>${pts(A1.pts)} · 🎴${A1.deck.length}${S.ph !== 'setup' ? ` · ${A1.en ? en(A1.en) : '–'} → ${en(A1.nx)}` : ''}</span></div>${S.st ? `<button class="sm" data-a="card" data-k="${esc(X().key[X().best[S.st]])}" style="justify-content:center;min-height:34px;padding:2px 12px">🏞 ${esc(name(S.st))}</button>` : ''}
<div class="hd">${hnd.map(([i, n]) => `<button class="k ${can.has(i) ? 'can' : ''} ${sel && sel.f === i ? 'sel' : ''}" data-a="plCard" data-v="${i}" aria-label="${esc(name(i))}">${pic(i)}${n > 1 ? `<u>${n}</u>` : ''}</button>`).join('') || `<span class="mu sm">${t('plEmpty')}</span>`}</div>
<div class="pn">${panel(L)}</div><div class="lg2" role="log">${LOG.slice(full ? 0 : -4).map(line).join('')}</div></div>`;
  }
  function paint() { if (R[0] !== 'play' || !open || G !== 'pocket') return; const y = scrollY, h = $('.hd')?.scrollLeft || 0; $('#m').innerHTML = board(); scrollTo(0, y); const e = $('.hd'); if (e) e.scrollLeft = h; }
  /* choosing the decks */
  function setup() {
    const L = list(), U = L.filter(usable), me = L.find(x => x.id === (PLAY.me || LS.g('plm', ''))) || U.find(x => x.my) || U[0], fo = PLAY.foe || LS.g('plf', 'rnd'), r = REC()[me.id], b = usable(me) ? [] : bad(me), tot = Object.values(REC()).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]), s = LS.g('bt', null), fd = U.find(x => x.id === fo), lv = LS.g('lvl', 1);
    const sl = (id, v, O) => `<select id="${id}" style="width:100%" aria-label="${esc(t(id === 'plm' ? 'plMy' : 'plFo'))}">${O.map(([k, n]) => opt(k, n, v)).join('')}</select>`;
    return `<h1>⚔️ ${t('plT')}</h1><p class="mu sm">${t('plP')}</p>${s ? `<button class="pri" data-a="plRes">▶ ${t('plRes')}</button>` : ''}<div class="c"><h2>🔵 ${t('plMy')}</h2>${sl('plm', me.id, L.map(x => [x.id, (usable(x) ? '' : '🚫 ') + x.n]))}<div class="fan" style="margin-top:12px">${me.s.map(k => K(idx(k), null, {flat: 1})).join('')}<div class="in">${me.p ? `<b>${pct(me.p[4], me.p[5])}%</b> <span class="sm mu">${t('winsOf', me.p[4] + me.p[5])}</span><br>` : ''}${en(me.e || (usable(me) ? PSIM.energy(me.l) : ''))}${r ? `<br><span class="sm">${t('plRec', r[0], r[1])}</span>` : ''}</div></div>${b.length ? `<p class="w sm">${t('plBad', b.map(c => esc(name(c))).join(', '))}</p>` : ''}</div>
<div class="c"><h2>🔴 ${t('plFo')}</h2>${sl('plf', fd ? fo : 'rnd', [['rnd', '🎲 ' + t('plRnd')], ...U.map(x => [x.id, x.n])])}${fd ? `<div class="fan" style="margin-top:12px">${fd.s.map(k => K(idx(k), null, {flat: 1})).join('')}</div>` : ''}<div class="bar"><button data-a="plLvl" data-v="0" class="${lv ? '' : 'on'}">🙂 ${t('plEasy')}</button><button data-a="plLvl" data-v="1" class="${lv ? 'on' : ''}">🧠 ${t('plHard')}</button></div></div>
<button class="pri" data-a="plGo" ${usable(me) ? '' : 'disabled'} style="width:100%;justify-content:center">⚔️ ${t('plGo')}</button>${tot[0] + tot[1] ? `<p class="mu sm">${t('plRecA', tot[0], tot[1])}</p>` : ''}<details class="c"><summary>${t('plHow')}</summary><p class="sm">${t('plHowP')}</p></details>`;
  }
  P.play = () => { if (G !== 'pocket') return P.decks(); init(); return open && S ? board() : setup(); };
  const go = (m, fo) => { const U = list().filter(usable), me = U.find(x => x.id === m), T = U.filter(x => !x.my).slice(0, 10); if (me) start(me, U.find(x => x.id === fo) || T[Math.floor(Math.random() * T.length)]); };
  const cur = () => PSIM.legal(S);
  Object.assign(A, {
    plGo() { const m = $('#plm').value, fo = $('#plf').value; LS.s('plm', m); LS.s('plf', fo); go(m, fo); }, plAgain() { go(PLAY.me, LS.g('plf', 'rnd')); }, plQuit() { stop(); }, plRes() { resume(); }, plLvl(e) { LS.s('lvl', +e.dataset.v); const y = scrollY; draw(); scrollTo(0, y); }, plWith(e) { run++; open = false; PLAY.me = null; LS.s('plm', e.dataset.k); location.hash = 'pocket/play'; },
    plDo(e) { const a = cur()[+e.dataset.v]; if (a) act(a); }, plTip() { if (tip && tip[0]) act(tip[0].A); }, plGrp(e) { sel = {...(sel || {}), g: e.dataset.v}; paint(); }, plBackB() { sel = sel && sel.g && (sel.f != null || sel.m != null) ? {...sel, g: null} : null; paint(); }, plHint() { sel = null; hint(); }, plLog() { full = !full; paint(); if (full) $('.lg2').scrollIntoView({block: 'nearest'}); },
    plCard(e) { if (busy) return; const v = +e.dataset.v; sel = sel && sel.f === v ? null : {f: v}; paint(); }, plMine(e) { if (busy) return; const v = +e.dataset.v; sel = sel && sel.m === v ? null : {m: v}; paint(); }, plFoe(e) { A.card({dataset: {k: X().key[X().best[S.P[1].m[+e.dataset.v].f]]}}); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'plm' || e.target.id === 'plf') { LS.s(e.target.id, e.target.value); PLAY[e.target.id === 'plm' ? 'me' : 'foe'] = null; const y = scrollY; draw(); scrollTo(0, y); } });
  return {on: () => open && !!S && G === 'pocket', me: null, foe: null, state: () => S, busy: () => busy};
})();
