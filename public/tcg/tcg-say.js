/* The hints in plain words: turns the moves of a turn (sim-work.js, LINE) into short steps, each with a reason, and finds the goal of the turn. tcg-play.js shows them on the board. */
'use strict';
const SAY = window.SAY = (() => {
  const X1 = () => PLAY.SX, one = L => { const n = new Map(); L.forEach(x => n.set(x, (n.get(x) || 0) + 1)); return [...n].map(([x, k]) => k > 1 ? `${x} ×${k}` : x).join(', '); };
  // which sentence fits a card that is being picked
  const PK = {disc: 'hDis', odisc: 'hDis', bench: 'hBen', deck: 'hBack', bottom: 'hBack', top: 'hBack', obot: 'hBack'};
  // the move as one sentence, in the moment X.S()
  function head(a) {
    const x = X1(), S = x.S(), P = S.P[0], n = x.name, m = P.m[a.m], q = S.pend[0];
    switch (a.t) {
      case 'set': return t(P.m[0] ? 'hBen' : 'hSetA', n(a.f)); case 'ok': return t('hReady'); case 'bench': return t('hBen', n(a.f)); case 'hab': return t('hUse', x.abN(a.f), n(a.f)); case 'evo': return t('hPut', n(a.f), n(m.f)); case 'candy': return t('hPut', n(a.g), n(m.f));
      case 'ene': return a.f != null ? t('hGive', n(a.f), n(m.f)) : t('hGiveE', x.en(P.en), n(m.f)); case 'tool': return t('hGive', n(a.f), n(m.f)); case 'tr': case 'stad': return t('hPlay', n(a.f)); case 'cave': case 'sta': return t('hUse1', n(S.st)); case 'abi': return t('hUse', x.abN(m.f), n(m.f));
      case 'toss': case 'fos': return t('hDis', n(m.f)); case 'ret': return t('hSwap', n(m.f), n(P.m[0].f)); case 'atk': { const c = x.bg() === 'real' ? x.copyN(a) : ''; return t('hAtk', esc(c || x.atk(a.i).n)); } case 'end': return t('hEnd'); case 'go': return t('hGo', n(m.f));
      case 'pick': return t('hTake', n(a.f)); case 'back': return t('hBack', n(a.f)); case 'pk': return t(PK[q && q.to] || 'hTake', n(a.f)); case 'tg': { const g = x.spot(a.x); return g ? t(q && ['pro', 'sw'].includes(q.fx) && !g[0] ? 'hGo' : 'hCho', n(g[2])) : t('hCho', '…'); } case 'yn': return t(a.x ? 'hYes' : 'hNo'); case 'no': return t('hDone');
    } return '';
  }
  // what is chosen within the first move itself (Pocket)
  function pickOf(a) { const x = X1(); if (a.x == null || ['bench', 'yn', 'tg', 'pk'].includes(a.t)) return ''; const g = x.target(a); if (a.t === 'atk' && (x.bg() === 'real' || g && g[0] && !g[1])) return ''; if (g) return t('hCho', x.name(g[2])); const s = x.tName(a); return s && s !== t('plNone') ? t('hCho', s) : ''; }
  const num = s => parseInt(s) || 0, bestD = f => Math.max(0, ...(f[12] || []).map(y => num(y[2])));
  function reason(L, Z, end) { // why the step is good, from the moment before and after it
    const x = X1(), a = L[0].A, S = x.S(), E = x.E(), P = S.P[0], O = S.P[1], m = P.m[a.m], o = O.m[0];
    switch (a.t) {
      case 'atk': { const d = x.est(a), g = x.target(a), y = g && g[0] === 1 ? O.m[g[1]] : o; if (!y || !d) return ''; const l = E.left(S, y); if (d >= l) return (Z && Z.win === 0 ? t('wWin') + ' ' : '') + t('whyKo', x.name(y.f)); return t('wDmg', d, x.name(y.f), l - d); }
      case 'evo': case 'candy': { const c = x.f(a.t === 'candy' ? a.g : a.f), d = bestD(c); return d ? t('wEvo', c[3], d) : t('wEvoH', c[3]); }
      case 'bench': case 'set': { if (a.t === 'bench' && P.m.length === 1) return t('whyBench'); const nx = i => { const n = x.f(i)[0]; return (x.D2() ? x.D2()[0].l : P.hand /* a puzzle has no deck list */).find(j => x.f(j)[5] === n && !x.f(j)[1]); }; let c = nx(a.f); if (c != null) { const c2 = nx(c); if (c2 != null) c = c2; } return c != null ? t('wLater', x.name(c)) : ''; }
      case 'ene': { const y = Z && Z.P[0].m.find(z => z && z.id === m.id) || (() => { const T = E.clone(S); E.play(T, a); return T.P[0].m[a.m]; })(), go = (T, z) => E.ats(T, z).map(q => q.a || q).filter(q => E.can(T, z, q)).length, T = Z || S; let k = 0; try { k = y && y.f === m.f && go(T, y) > go(S, m); } catch (e) {} return t(k ? 'whyEne' : 'wCh', x.name(m.f)); }
      case 'end': return P.hand.length ? t(E.legal(S).length > 1 ? 'wEndS' : 'wEnd') : t('wEnd');
    }
    if (Z && Z.t === S.t) { const z = Z.P[1].m[0]; if (o && z && (z.id !== o.id || z.f !== o.f)) return t('wFro', x.name(z.f)); if (a.t === 'ret') { const y = P.m[a.m], A1 = P.m[0], can = (T, w) => E.ats(T, w).some(q => E.can(T, w, q.a || q)); try { return can(Z, Z.P[0].m[0]) && !can(S, A1) ? t('whyRet') : ''; } catch (e) { return ''; } } if (Z.P[0].hand.length > P.hand.length + 1 && L.every(y => y.A.t !== 'pk')) return t(end === 'new' ? 'whyDraw' : 'wNew');
      const el = (T, k) => T.P[k].m.filter(Boolean), id = z => z.id ?? z.pt + '/' + z.f, was = (k, z) => el(S, k).find(y => id(y) === id(z)); if (['tr', 'abi', 'cave', 'sta', 'hab', 'bench'].includes(a.t)) {
        for (const y of el(Z, 1)) { const w = was(1, y); if (w && y.d > w.d) return t('wHurt', x.name(y.f), y.d - w.d); if (w && y.e.length < w.e.length) return t('wEnO', x.name(y.f)); }
        for (const y of el(Z, 0)) { const w = was(0, y); if (w && y.e.length > w.e.length && el(Z, 0).reduce((n, q) => n + q.e.length, 0) > el(S, 0).reduce((n, q) => n + q.e.length, 0)) return t('wEnX', x.name(y.f)); if (w && y.d < w.d) return t('wHeal', x.name(y.f)); }
        if (Z.P[1].hand.length < O.hand.length) return t('wHandO'); if (L.length === 1 && Z.P[0].hand.some(f => !P.hand.includes(f))) return t('wNew'); } }
    if (end === 'new' && ['tr', 'abi', 'sta', 'hab'].includes(a.t)) return t('wNew'); return '';
  }
  const hand = f => `.hd [data-v="${f}"]`, me = i => `.mo[data-a=plMine][data-v="${i}"]`, foe = i => `.mo[data-a=plFoe][data-v="${i}"]`, mon = g => g && g[1] >= 0 ? g[0] ? foe(g[1]) : me(g[1]) : null;
  // one step: a move with everything that has to be chosen for it. L: [{S, A}], Z: the moment after it
  function step(L, Z, end) {
    const x = X1(), a = L[0].A; return x.on(L[0].S, S => {
      const P = S.P[0], m = P.m[a.m], d = [], q = pickOf(a); let from = null, to = null, c = null; if (q) d.push(q); if (a.t === 'candy') d.push(t('hPlay', x.name(a.f))); let to2 = null;
      const G2 = []; L.slice(1).forEach(y => x.on(y.S, T => { const b = y.A, p = T.pend[0]; if (b.t === 'yn' && b.x || b.t === 'no') return; let k = '', n = ''; if (b.t === 'pk') { k = PK[p.to] || 'hTake'; n = x.name(b.f); } else if (b.t === 'tg') { const g = x.spot(b.x); if (!g) return; k = ['pro', 'sw'].includes(p.fx) && !g[0] ? 'hGo' : 'hCho'; n = x.name(g[2]); const w = S.P[g[0]].m.findIndex(z => z && z.id === b.x); if (w >= 0) to2 = to2 || mon([g[0], w]); } else if (b.t === 'pick') { k = 'hTake'; n = x.name(b.f); } else if (b.t === 'back') { k = 'hBack'; n = x.name(b.f); } else if (b.t === 'go') { k = 'hGo'; n = x.name(T.P[0].m[b.m].f); } else { d.push(head(b)); return; } const e = G2[G2.length - 1]; if (e && e.k === k) e.n.push(n); else G2.push({k, n: [n]}); }));
      G2.forEach(e => d.push(t(e.k, one(e.n))));
      const g = a.t === 'pk' || a.x == null && a.t !== 'tg' ? null : x.target(a);
      switch (a.t) {
        case 'set': case 'bench': from = hand(a.f); to = P.m[0] ? '.sl0' : '.sla'; c = a.f; break; case 'evo': case 'tool': from = hand(a.f); to = me(a.m); c = a.f; break; case 'candy': from = hand(a.g); to = me(a.m); c = a.g; break; case 'ene': from = a.f != null ? hand(a.f) : '.ez'; to = me(a.m); c = a.f ?? m.f; break;
        case 'tr': case 'stad': case 'hab': from = hand(a.f); to = mon(g) || to2; c = a.f; break; case 'abi': from = me(a.m); to = mon(g) || to2; c = m.f; break; case 'ret': case 'go': from = me(a.m); to = P.m[0] ? me(0) : null; c = m.f; break; case 'atk': from = me(0); to = mon(g) || to2 || foe(0); c = P.m[0].f; break; case 'pk': case 'pick': case 'back': c = a.f; from = a.t === 'back' ? hand(a.f) : null; break; case 'tg': from = mon(g); c = g ? g[2] : null; break; case 'cave': case 'sta': c = S.st; to = mon(g); break; case 'toss': case 'fos': from = me(a.m); c = m.f; break;
      }
      return {A: L.map(y => y.A), h: head(a), d, r: reason(L, Z, end), c, from, to, tx: a.t === 'abi' || a.t === 'hab' ? (x.f(a.t === 'abi' ? m.f : a.f)[11][0] || [])[1] || '' : ['tr', 'stad', 'tool', 'candy'].includes(a.t) ? x.f(a.f)[13] || '' : a.t === 'atk' ? (x.f(P.m[0].f)[12][a.i] || [])[3] || '' : ''};
    });
  }
  // the whole turn: {goal, st: steps}
  function turn(p) {
    const x = X1(), G2 = []; p.st.forEach((y, i) => { if (!i || !y.S.pend.length) G2.push([]); G2[G2.length - 1].push(y); }); const st = G2.map((L, i) => step(L, G2[i + 1] ? G2[i + 1][0].S : p.Z, G2[i + 1] ? '' : p.end)), at = p.st.find(y => y.A.t === 'atk'), S0 = p.st[0].S; let goal = ''; if (at) G2.forEach((L, i) => { const b = L[0].A; if (['ret', 'go'].includes(b.t) && !G2.slice(i + 1).some(M => ['ret', 'go'].includes(M[0].A.t))) st[i].r = t('wAtkN', x.name(L[0].S.P[0].m[b.m].f)); });
    if (p.end === 'win') goal = t('gWin'); else if (S0.ph === 'setup') goal = t('gSet');
    else if (at) { const ko = p.log.find(l => l[0] === 'ko' && l[1] === 1), cn = p.log.some(l => l[0] === 'coin'); goal = ko && !cn ? t('gKo', x.name(ko[2])) : x.on(at.S, S => { const g = at.A.x == null ? null : x.target(at.A), y = S.P[1].m[g && g[0] ? g[1] : 0]; return y && x.est(at.A) ? t('gHit', x.name(y.f)) : ''; }); }
    if (!goal && S0.pend.length && st.length === 1) return {goal: '', st};
    if (!goal) if (p.end === 'new') goal = t('gNew'); else { const B = p.st.filter(y => ['evo', 'candy', 'ene'].includes(y.A.t)), y = B[B.length - 1]; goal = y ? t('gUp', x.name(y.A.t === 'candy' ? y.A.g : y.A.t === 'evo' ? y.A.f : y.S.P[0].m[y.A.m].f)) : t('gOn'); }
    return {goal, st};
  }
  return {head, step, turn};
})();
