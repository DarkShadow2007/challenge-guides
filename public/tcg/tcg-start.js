/* Start page of the card guide and the pages inside each bottom tab. Look: ../bb2/look.css */
'use strict';
const START = window.START = (() => {
  const Z = k => G === 'real' ? k + '-r' : k, H = p => `#${G}/${p}`;
  const row = (e, p, a, b) => `<a class="lkr" href="${H(p)}"><em aria-hidden="true">${e}</em><span>${a}${b ? `<small>${b}</small>` : ''}</span></a>`, D1 = x => 'deck/' + encodeURIComponent(x[0]);
  /* what the device keeps (../icons.js): card pictures you have looked at */
  window.offSet = {g: 'tcg', kept: ['cards-1'], tr: t, num: n => n.toLocaleString(LANG === 'pt' ? 'pt-BR' : LANG)};
  LOOK.name = () => G === 'pocket' ? 'TCG Pocket' : 'Pokémon TCG'; LOOK.draw = () => { if (R[0] === 'start') draw(); }; LOOK.mark = d => d.querySelectorAll('[href^="#"]').forEach(a => a.classList.toggle('on', a.getAttribute('href') === H(R[0])));
  LOOK.items = () => [['⭐', 'start', 'sTab'], ['⚔️', 'play', 'plT'], ['🧩', 'puzzle', 'puT'], ['📦', 'packs', 'bxT', 1], ['📖', 'album', 'bxAl'], ['📊', 'decks', 'sWin2', 1], ['🧩', 'build', 'build'], ['🏆', 'events', 'evT2'], ['📒', 'col', 'col', 1], ['🎴', 'cards', 'sAll'], G === 'pocket' && ['🔁', 'trade', 'trT'], ['📰', 'news', 'news']].filter(Boolean).map(([e, p, k, s]) => [e, t(k), `href="${H(p)}"`, s]);
  P.start = () => {
    const m = X().m, s = LS.g(Z('bt'), null), best = [...m.d].slice(0, 25).sort((a, b) => adj(b) - adj(a))[0], T = [];
    // your own decks first, then what is close, then the news of the day
    const f = DK.find(x => MINE.tag(x)); if (f) T.push(row('📉', 'play', t('sFall', esc(f.n)), t('sFallP')));
    T.push(row('🎯', 'extra/m', t('dyT'), t('dyN', DAILY.done(), 3)));
    const pz = Object.values(LS.g(Z('pzd'), {})).filter(v => v === 1).length; T.push(row('🧩', 'puzzle', t('sPuz'), pz ? t('sPuzN', pz) : t('sPuzP')));
    if (hasCol()) { const n = m.d.map(x => [x, lack(x[8])]).sort((a, b) => (a[1].z - a[1].a) - (b[1].z - b[1].a) || adj(b[0]) - adj(a[0]))[0]; T.push(row('🏗️', D1(n[0]), esc(dn(n[0])), n[1].a === n[1].z ? t('canB') : t('sLack', n[1].z - n[1].a))); }
    const up = m.d.map(x => [x, trend(x)]).filter(([, r]) => r && r[2] && r[1] > 0).sort((a, b) => b[1][1] - a[1][1])[0]; if (up) T.push(row('📈', D1(up[0]), t('sUp', esc(dn(up[0]))), t('sUpP', num1(up[1][1]))));
    T.push(row('📰', 'news', esc(t(NEWS[0][1] + 't')), t('news') + ' · ' + day(NEWS[0][0])));
    const big = (p, e, a, b, c = '') => `<a class="lkb ${c}" href="${H(p)}"><em aria-hidden="true">${e}</em><span><b>${t(a)}</b><small>${b}</small></span></a>`, sm = (p, e, a, b = '') => `<a class="lks" href="${H(p)}"><em aria-hidden="true">${e}</em><span>${t(a)}${b ? `<small>${b}</small>` : ''}</span></a>`, own = Object.keys(COL).filter(k => COL[k]).length;
    const cd = curDeck(), ci = idx((best[2] || [])[0]), pc = ci == null ? [] : [url(ci), url(ci, false, true)].filter(Boolean), hero = LOOK.hero({k: LOOK.t('topD'), n: dn(best), pic: pc.length ? teamPics([{u: pc, a: '#5b6b8c', b: '#39465f'}])[0] : '', bars: [[LOOK.t('barW'), adj(best) * 100]], barK: 'barT', cta: [t('sDeck'), `href="${H('decks')}"`], T: cd ? cd.C : [], avT: cd ? cd.n : '', avA: cd ? `data-a="dkGo" data-k="${esc(cd.h)}"` : ''});
    return `${s && s.S ? `<a class="lkc" href="${H('play/go')}"><span><small>${t('sCont')}</small><b>⚔️ ${esc(String(s.meN).replace('🧩 ', ''))} – ${esc(s.foeN)}</b></span><i aria-hidden="true">▶</i></a>` : ''}${hero}${window.ASK ? ASK.bar() : ''}<h2 class="sech">${t('sQ')}</h2><div class="lkg">${big('play', '⚔️', 'sPlay', t('sPlayP'))}${big('packs', '📦', 'bxT', `${t('dyT')} ${DAILY.done()}/3`, 'two')}</div><div class="lkg">${sm('build', '🧩', 'build', DK.length ? t('sN', DK.length) : '')}${sm('col', '📒', 'col', own ? t('sN', own) : '')}${sm('events', '🏆', 'evT2')}${sm('cards', '🎴', 'sAll')}${sm('decks', '📊', 'sWin2')}${sm('album', '📖', 'bxAl')}</div><div class="lkt"${LOOK.hid('today') ? ' hidden' : ''}><h2>${t('sToday')}</h2>${T.slice(0, 5).join('')}</div>${offBox()}`;
  };
  A.dkGo = b => { location.hash = H(b.dataset.k); };
  /* the pages of each bottom tab, shown as a row on top of them */
  const SUB = {play: [['play', '⚔️', 'plT'], ['puzzle', '🧩', 'puT'], ['stats', '📈', 'stT']], decks: [['decks', '📊', 'sWin2'], ['build', '🧩', 'build'], ['events', '🏆', 'evT2']], packs: [['packs', '📦', 'bxT'], ['album', '📖', 'bxAl']], col: [['col', '📒', 'col'], ['add', '⚡', 'adT'], ['cards', '🎴', 'sAll'], ['trade', '🔁', 'trT', 'pocket']]};
  const sub = () => { const L = Object.values(SUB).find(L => L.some(([p]) => p === R[0])); return L && !(R[0] === 'play' && PLAY.on()) ? `<div class="lkn">${L.filter(x => !x[3] || x[3] === G).map(([p, e, k]) => `<a href="${H(p)}" class="${p === R[0] ? 'on' : ''}" ${p === R[0] ? 'aria-current="page"' : ''}>${e} ${t(k)}</a>`).join('')}</div>` : ''; };
  // #<game>/play/go opens the battle that is still running at once (from here and from the home menu)
  const play = P.play, get = play.get; P.play = go => { if (go === 'go') { R = ['play']; history.replaceState(null, '', H('play')); shown = G + '/play/' + LANG; if (!PLAY.on() && LS.g(Z('bt'), null)?.S) { setTimeout(A.plRes, 0); return play(); } } return play(); }; P.play.get = get;
  return {sub};
})();
