/* The tutorial: the engine shows new players around (window.TUT). It lights up one thing, explains it (out loud too) and moves on by itself as soon as the player has done it.
   Languages come first; until one is chosen it speaks English, and it follows every later change of the language, in the middle of a sentence too. Texts: i18n-tour.js.
   Load it right after icons.js: it has to see whether this visitor is new (nothing saved yet). The first bubble has the voice on top (female, male, none: the same choice as in the chat) and the languages under it. It starts on the home menu (🎓 next to "What do you want to play?"): language, the menu itself, "pick your game"; the guide picked there goes on by itself (`tut-go` in sessionStorage, also through the list of the main games). Offered by itself to new visitors only, never to automated ones; everybody else has 🎓 on the home menu and next to the chat of every guide.
   A step = {k: text, at: what lights up (selector or function), act: 1 = the player has to tap it (hit = the button in it), done: another sign that it is done, skip: not needed now, nw: only for people who are new to battles, do: "Do it for me", over: 1 = still fine when the battle is over, wait: how long it may take to appear (the tip needs a moment), opt: 1 = left out if it isn't there at the start, no: left out if this is true at the start, hid: 1 = extra step that isn't counted, hold: 1 = waits when the player taps something in it, to: the last one if several things below each other light up}
   Short tours start with their own button (data-tour="nz" on the progress page, "pk" on the packs page, "app" on the page of the Android app and in its ⚔️ panel, "net" on the page for battles against other people, "cup" on the mono-type page of Champions) or at the end of another one (SUBS). Reaching the end gives a medal (`md` in the `tut` key, row on the home menu), in the card games tickets too (once) */
window.TUT = (() => {
  const HASH = location.hash; /* #app=…, #pic=…: here because of pictures, no time for a tour */
  const LS12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], KEYS = ['b2:lang', 'ch:lang', 'tcg:lang', 'mg:lang', 'go:lang', 'dx:lang'];
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const E = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let M = get('tut'); if (!M || typeof M !== 'object') { let n = 0; try { n = localStorage.length ? 0 : 1; } catch (e) {} put('tut', M = {n}); }
  const mem = o => { M = Object.assign(get('tut') || {}, o); put('tut', M); };
  const SRC = document.currentScript.src, P = location.pathname, W = /\/champions\//.test(P) ? 'ch' : /\/bb2\//.test(P) ? 'bb2' : /\/main\/play\//.test(P) ? 'main' : /\/go\//.test(P) ? 'go' : /\/tcg\//.test(P) ? 'tcg' : /\/dex\//.test(P) ? 'dex' : /\/app\//.test(P) ? 'app' : /\/main\//.test(P) ? 'list' : 'home';
  const g = () => W === 'tcg' ? (/^#pocket/.test(location.hash) ? 'pocket' : 'real') : W;

  /* ---------- the steps ---------- */
  const on = e => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0, all = s => [...document.querySelectorAll(s)].filter(on), q = s => all(s)[0], nth = (s, i) => () => all(s)[i], up = s => () => { const e = q(s); return e && e.parentElement; }, $ = s => document.querySelector(s);
  const prog = () => { const b = $('#hdc'); return b && b.getAttribute('aria-expanded') === 'true'; };
  /* the end of a battle shows the chat as a button with words */
  const over = () => all('[data-ask=bt]').some(b => b.textContent.trim().length > 2);
  /* a battle is running: its header has the chat as a small round button */
  const fight = () => all('[data-ask=bt]').some(b => b.textContent.trim().length <= 2);
  /* the settings behind ☰ in a battle: open them, go through the switches in groups (at = first row, to = last row), close them */
  const shut = () => !q('.sht .bset'), row = (...k) => () => { for (const x of k) { const e = q(`.sht ${x}`); if (e) return e.closest('.spdw') || e.parentElement; } }, above = f => () => { const e = f(); return e && e.previousElementSibling; }, last = (...k) => () => k.map(x => row(x)()).filter(Boolean).pop();
  const SET = [{k: 'seM', act: 1, at: '[data-q="sheet:menu"]', done: () => !shut(), skip: () => !shut()}, {k: 'seH', hold: 1, at: row('[data-q^="hint:"]'), skip: shut},
    {k: 'seL', hold: 1, at: row('.bset [data-pst]', '[data-q^="spd:"]'), to: last('[data-q^="spd:"]', '[data-q^="move:"]', '[data-q^="bfx:"]', '[data-q^="lgt:"]', '[data-q^="plc:"]', '[data-q^="bsn:"]', '[data-q^="amb:"]', '[data-q^="snd:"]'), skip: shut}, {k: 'seN', hold: 1, at: row('[data-q^="wc:"]'), to: row('[data-q^="det:"]'), skip: shut}, {k: 'seA', hold: 1, at: () => q('.sht [data-q=ai]') && q('.sht .fmn'), skip: () => shut() || !q('.sht [data-q=ai]')}, {k: 'seC', act: 1, at: '.sht .shh button', done: shut, skip: shut}];
  const SEG = [{k: 'seM', act: 1, at: '[data-b=menu]', done: () => !shut(), skip: () => !shut()}, {k: 'seG', hold: 1, at: above(row('[data-c^="mode:"]')), to: last('[data-c^="mode:"]', '[data-c^="sp:"]'), skip: shut}, {k: 'seH', hold: 1, at: above(row('[data-c^="hint:"]')), to: row('[data-c^="hint:"]'), skip: shut},
    {k: 'seS', hold: 1, at: above(row('[data-c^="snd:"]')), to: row('[data-pst]'), skip: shut}, {k: 'seC', act: 1, at: '.sht .wide[data-b=close]', done: shut, skip: shut}];
  const BAT = [
    {k: 'foe', nw: 1, at: nth('.ff .frow', 0)}, {k: 'me', nw: 1, at: nth('.ff .frow', 1)}, {k: 'wc', wait: 16000, at: () => { const e = q('.wcb'); return e && /\d/.test(e.textContent) ? e : null; }}, {k: 'tip', act: 1, wait: 16000, at: () => q('.hwb [data-q=do]') && q('.hw.adv'), hit: '.hwb [data-q=do]'}, {k: 'mv', act: 1, at: '.mvg', do: () => (q('.mvb.best') || q('.mvb')).click()},
    {k: 'tg', act: 1, at: () => q('[data-q^="tg:"]') && q('.fb'), hit: '.fb', skip: () => !q('[data-q^="tg:"]'), do: () => (q('[data-q^="tg:"].best') || q('[data-q^="tg:"]')).click()}, {k: 'sw', at: () => q('.fb [data-q^="sw:"]') && q('.fb')}, ...SET, {k: 'ask', over: 1, at: '[data-ask=bt]'}, {k: 'end', over: 1}];
  const PROG = [{k: 'pr', act: 1, at: '#hdc', skip: prog, done: prog}, {k: 'pr2', at: '.prog', act: 1, any: 1, done: () => !prog(), do: () => $('#hdc').click()}];
  const K = {
    ch: {nav: '#nav', home: () => { const b = q('[data-q=home]'); if (b) b.click(); const n = $('#nav [data-c="tab:start"]'); if (n) n.click(); }, st: [
      {k: 'nav', at: '#nav'}, {k: 'best', act: 1, at: '[data-c="go:team:best"]'}, {k: 'use', act: 1, at: '[data-c^="tmuse:d"]'}, {k: 'team', at: '.tcd'}, {k: 'try', act: 1, at: '[data-c=tfight]'}, {k: 'go', act: 1, at: '[data-q=start]'}, ...BAT]},
    bb2: {nav: '#nav', home: () => { const b = q('[data-q=home]'); if (b) b.click(); const n = $('#nav [data-t=h]'); if (n) n.click(); }, st: [
      {k: 'nav', at: '#nav'}, ...PROG, {k: 'boss', act: 1, at: '.hero .cta'}, {k: 'team', at: '[data-tcd]'}, {k: 'try', act: 1, at: () => all('[data-t=s].on').find(b => !b.closest('nav')) || all('main [data-t=s]')[0]}, {k: 'go', act: 1, at: '[data-q=start]'}, ...BAT]},
    go: {nav: 'nav', home: () => { const b = q('[data-b=hide]'); if (b) b.click(); location.hash = '#start'; }, st: [
      {k: 'nav', at: 'nav'}, {k: 'lg', at: '[data-lg]'}, {k: 'goB', act: 1, at: '.lkb[href="#play"]'}, {k: 'lend', act: 1, at: '[data-a=lend]', skip: () => q('[data-a=fight]') && !q('[data-a=lend]')}, {k: 'go', act: 1, at: '[data-a=fight]'},
      {k: 'foe', nw: 1, at: '#foM'}, {k: 'me', nw: 1, at: '#meM'}, {k: 'tip', act: 1, wait: 16000, at: () => q('.hwb .on[data-x]') && q('.hw'), hit: '.hwb .on[data-x]'}, {k: 'gmv', at: up('.gmv')}, {k: 'shd', nw: 1, at: '#meT'}, {k: 'sw', at: '.gsw'}, ...SEG, {k: 'ask', over: 1, at: '[data-ask=bt]'}, {k: 'end', over: 1}]}
  };
  K.main = K.bb2;
  /* the home menu and the list of the main games end with "pick your game" */
  K.home = {home: () => scrollTo(0, 0), st: [{k: 'hCo', opt: 1, at: '#co .hero'}, {k: 'hFl', at: '#cb'}, {k: 'hSr', at: '#sb'}]}; K.list = {home: () => {}, st: []};
  K.dex = {home: () => { const d = $('#dlg'); if (d && d.open) d.close(); scrollTo(0, 0); }, st: [{k: 'dxA', at: '#gr .dxg'}, {k: 'dxB', at: '[data-a=quick]'}, {k: 'dxC', at: '#dt details'}, {k: 'dxD', at: '[data-a="f:mis"]'}, {k: 'endD'}]};
  K.real = K.pocket = {nav: 'nav', home: () => { const b = q('[data-a=plQuit]'); if (b) b.click(); location.hash = `#${g()}/start`; }, st: [
    {k: 'nav', at: () => all('nav').pop()}, {k: 'kB', act: 1, at: '.lkb[href$="/play"]'}, {k: 'kOp', hold: 1, at: up('[data-a=plLvl]'), to: up('[data-a=plBo]'), skip: () => !q('[data-a=plGo]') && fight()}, {k: 'go', act: 1, at: '[data-a=plGo]'},
    {k: 'kSt', act: 1, any: 1, at: '[data-a=plDo]', skip: () => q('[data-a=plMine]')}, {k: 'kRd', act: 1, at: () => all('[data-a=plDo]').pop(), skip: () => q('[data-a=plFoe]')},
    {k: 'kHd', nw: 1, at: '.hd'}, {k: 'kAc', nw: 1, at: '[data-a=plMine][data-v="0"]'}, {k: () => g() === 'pocket' ? 'kWp' : 'kWr', nw: 1, at: '[data-a=plFoe][data-v="0"]'},
    {k: 'kQ', act: 1, at: '[data-a=plHint]', skip: () => q('[data-a=plTip]')}, {k: 'tip', act: 1, at: () => { const e = q('[data-a=plTip]'); return e && e.parentElement; }, hit: '[data-a=plTip]'}, {k: 'kAu', at: '[data-a=plAuto]'}, {k: 'ask', over: 1, at: '[data-ask=bt]'}, {k: 'end', over: 1}]};

  /* the progress page (BB2 and main games) and opening packs (both card games) */
  const card = f => () => { const e = f(); return e && e.closest('.c'); }, tap = s => { const b = q(s); if (b) b.click(); };
  K.nz = {nav: '#nav', home: () => { tap('[data-q=home]'); tap('#nav [data-stgo=box]'); scrollTo(0, 0); }, st: [
    {k: 'nzA', hold: 1, wait: 12000, at: () => { const e = q('#run [data-rn=beat]'); return e ? e.closest('.rnr') : q('#run .rnn'); }}, {k: 'nzB', hold: 1, at: '#run .rnn'}, {k: 'nzC', hold: 1, at: card(() => q('#rnq') || q('#run .rnp'))}, {k: 'nzE', hold: 1, at: card(() => q('#rndg')), skip: () => !q('#rndg')}, {k: 'nzF', hold: 1, at: '#rnnx', skip: () => !q('#rnnx')},
    {k: 'nzD', hold: 1, at: '#rnmy'}, {k: 'nzG', hold: 1, at: '#rns'}, {k: 'endN'}]};
  const pulled = () => q('.bxb');
  K.pk = {nav: 'nav', home: () => { try { A.bxOne(); } catch (e) {} location.hash = `#${g()}/packs`; }, st: [
    {k: 'pkA', act: 1, any: 1, wait: 16000, at: '.bxg a'}, {k: 'pkB', act: 1, wait: 12000, at: '.rgp:not(.tk)', done: () => q('.bxo'), skip: () => q('.bxo') || q('.bxn') || pulled()}, {k: 'pkC', act: 1, at: '.bxo:not(.go)', done: () => q('.bxn') || pulled(), skip: () => q('.bxn') || pulled()},
    {k: 'pkD', act: 1, at: '.bxn', done: pulled, skip: pulled, do: () => tap('[data-a=bxSkip]')}, {k: 'pkF', at: '.cg.b .bxc'}, {k: 'pkG', act: 1, at: '.bxb a[href*="/album/"]'}, {k: 'pkH', wait: 12000, at: card(() => q('.gol'))}, {k: 'endP'}]};
  /* battles against other people (Champions, main games, GO, cards): only shown, nobody is searched for unless the player taps it. */
  const live = () => !!window.NET && NET.st !== 'off', net = o => ({...o, hold: 1, skip: live}), team0 = () => W !== 'ch' || CHK.TEAM.length, par = s => { const e = q(s); return e && e.parentElement; };
  K.net = {nav: /^(ch|main)$/.test(W) ? '#nav' : 'nav', home: () => { if (live() || q('[data-net=make]')) return scrollTo(0, 0); if (W === 'ch') return team0() ? (tap('[data-q=home]'), tap('#nav [data-c="tab:battle"]')) : K.ch.home(); if (W === 'main') { tap('[data-q=home]'); return tap('#nav [data-t=s]'); } if (W === 'go') { tap('[data-b=hide]'); location.hash = '#play'; return; } tap('[data-a=plQuit]'); location.hash = `#${g()}/play`; }, st: [
    {k: 'best', act: 1, no: team0, at: '[data-c="go:team:best"]'}, {k: 'use', act: 1, no: team0, at: '[data-c^="tmuse:d"]'}, {k: 'nBt', act: 1, no: team0, at: '#nav [data-c="tab:battle"]'},
    {k: 'nA', act: 1, no: () => live() || q('[data-net=make]'), at: '[data-q=pvopen],[data-a=nopen],[data-a=npOpen]'}, net({k: 'nB', at: () => q('.net .nwho') || q('.net .nme')}),
    net({k: () => ({ch: 'nCc', main: 'nCm', go: 'nCg'})[W] || 'nCk', at: () => par('[data-q^="pvf:"]') || par('[data-q^="pvl:"]') || q('.net .lgs') || par('.net #plm'), to: () => par('[data-q=pvmo]') || par('[data-q^="pvl:"]')}), net({k: 'nBo', at: () => par('[data-net=bo1]')}),
    {...net({k: 'nI', at: '[data-net=make]'}), done: live}, {k: 'nR', hid: 1, hold: 1, at: '.ncode', to: () => q('[data-net=copy]'), skip: () => !q('.ncode')}, {...net({k: 'nQ', at: '[data-net=quick]'}), done: live}, net({k: 'nJ', at: () => par('.net #netc')}), net({k: 'nF', at: () => { const e = par('.net #netc'); return e && e.nextElementSibling; }}), {k: 'endO'}]};
  /* the Mono-type Cup in Champions, up to the first battle. A cup that is running stays */
  const cupOn = () => { const c = get('ch:mcup'); return !!c && !c.done; };
  K.cup = {nav: '#nav', home: () => { tap('[data-q=home]'); MONOX.open(cupOn() ? get('ch:mcup').y : -1); scrollTo(0, 0); }, st: [
    {k: 'cA', act: 1, no: cupOn, wait: 16000, at: '[data-c=mnwh]', to: nth('.mng button', 8), done: () => !q('.mng'), do: () => q('.mng button').click()}, {k: 'cB', hold: 1, wait: 12000, at: () => { const e = q('#p-mono .mn6'); return e && e.closest('section'); }}, {k: 'cC', hold: 1, at: '#p-mono .mngb'},
    {k: 'cD', hold: 1, no: cupOn, at: () => par('[data-c^="mnb3:"]'), skip: () => !q('[data-c^="mnb3:"]')}, {k: 'cE', act: 1, no: cupOn, at: '#p-mono [data-c=mncupn]'}, {k: 'use', hid: 1, act: 1, at: '#p-mono [data-c=mncupt]', skip: () => !q('[data-c=mncupt]')}, {k: 'cF', hold: 1, at: '#p-mono .mnc'}, {k: 'cG', act: 1, at: '#p-mono [data-c=mncup]'}, {k: 'go', act: 1, at: '[data-q=start]'}, {k: 'endC'}]};
  /* the ⚔️ button of the Android app, on the drawn phone of app/index.html (FXD) */
  const fx = (k, f, d) => ({k, act: 1, at: '#fxp', do: () => FXD[f](), done: () => FXD.s[d]});
  K.app = {home: () => FXD.reset(), st: [{k: 'bA', hold: 1, at: '#fxp'}, fx('bB', 'tap', 'tap'), {k: 'bC', hold: 1, at: '#fxp .fxlv', skip: () => !q('#fxp .fxlv')}, {k: 'bD', hold: 1, at: '#fxp .fxso', skip: () => !q('#fxp .fxso')}, fx('bE', 'hold', 'held'), fx('bF', 'drop', 'off'), {k: 'bG', at: () => q('[data-float]') || q('#fxp')}, {k: 'endB'}]};
  /* which tours ask how much the player knows, the short tours of a guide (offered one after the other), and the medals */
  const HI = /^(ch|bb2|main|go|real|pocket)$/, SUB = /^(nz|pk|net|cup|app)$/, MD = ['bb2', 'ch', 'go', 'real', 'pocket', 'main', 'dex', 'nz', 'pk', 'net', 'cup', 'app'], TIX = 30, SUBS = {bb2: ['nz'], main: ['nz', 'net'], ch: ['cup', 'net'], go: ['net'], real: ['pk', 'net'], pocket: ['pk', 'net']};
  const subs = () => (SUBS[g()] || []).filter(k => k !== 'net' || window.NETT && !(window.GAME && GAME.no && GAME.no.sim)), then = u => subs().find(k => k !== u && !has(k));
  const has = k => !!(M.md || {})[k], cnt = () => MD.filter(has).length;
  function award() {
    if (R.aw) return; const u = R.u, o = {nw: !has(u), tk: 0}; if (!MD.includes(u)) return; const md = {...M.md, [u]: 1}, mt = {...M.mt}, G1 = g(), k = u + ':' + G1;
    if (/^(real|pocket)$/.test(G1) && !mt[k] && window.DAILY && DAILY.give(G1, TIX)) { mt[k] = 1; o.tk = TIX; } mem({md, mt}); R.aw = o; if (o.nw && window.SFX && SFX.goal) SFX.goal();
  }
  const awT = () => !R.aw || !R.aw.nw && !R.aw.tk ? '' : [R.aw.nw ? t(cnt() === MD.length ? 'mdA' : 'md1') : '', R.aw.tk ? t('mdK', R.aw.tk) : ''].filter(Boolean).join(' ');
  const awH = () => !R.aw ? '' : `<div class="tutm${R.aw.nw ? ' nw' : ''}"><span aria-hidden="true">${cnt() === MD.length ? '🏆' : '🏅'}</span><div>${awT() ? `<b>${E(awT())}</b>` : ''}<small>${E(t('mdH'))}: ${cnt()} / ${MD.length}</small></div></div>`;

  /* ---------- language ---------- */
  const sel = () => [...document.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'pt-PT') && [...s.options].some(o => o.value === 'fil'));
  const lang = () => { const s = sel(), v = s && s.value; return LS12.includes(v) ? v : LS12.includes(document.documentElement.lang) ? document.documentElement.lang : 'en'; };
  /* on the language question: English, until a language has been chosen once */
  const L = () => R && R.ph === 'lang' && !M.l ? 'en' : lang();
  const t = (k, ...a) => { const r = (window.TOURT || {})[k]; let s = r ? r[LS12.indexOf(L())] || r[0] : k; a.forEach((x, i) => { s = s.split('{' + i + '}').join(x); }); return s; };
  function setLang(l) { mem({l: 1}); for (const k of KEYS) if (get(k) == null) put(k, l); const s = sel(); if (s && s.value !== l) { s.value = l; s.dispatchEvent(new Event('change', {bubbles: true})); } }
  const NAMES = {en: '🇬🇧 English', de: '🇩🇪 Deutsch', fr: '🇫🇷 Français', es: '🇪🇸 Español', it: '🇮🇹 Italiano', pt: '🇧🇷 Português', 'pt-PT': '🇵🇹 Português', fil: '🇵🇭 Filipino', ja: '🇯🇵 日本語', ko: '🇰🇷 한국어', zh: '🇨🇳 简体中文', 'zh-TW': '🇹🇼 繁體中文'};

  /* ---------- the bubble ---------- */
  let R = null, box = null, ring = null, TM = 0, RF = 0;
  const css = `#tut{position:fixed;inset:0;z-index:1000;pointer-events:none}#tut[hidden]{display:none}.tutr{position:fixed;border-radius:14px;box-shadow:0 0 0 3px #ffc93c,0 0 0 200vmax rgba(6,8,14,.5);transition:left .25s ease,top .25s ease,width .25s ease,height .25s ease}.tutr.a{animation:tutp 1.4s ease-in-out infinite}
@keyframes tutp{50%{box-shadow:0 0 0 7px #ffc93c99,0 0 0 200vmax rgba(6,8,14,.5)}}.tutb{position:fixed;pointer-events:auto;box-sizing:border-box;width:min(calc(100vw - 16px),380px);max-height:calc(100dvh - 16px);overflow:auto;overscroll-behavior:contain;background:var(--card,#fff);color:var(--tx,inherit);border:1px solid var(--bd,#8884);border-radius:18px;padding:12px 14px;box-shadow:0 14px 40px rgba(0,0,0,.4);font-size:1rem;line-height:1.42;text-align:start}
.tutb:focus{outline:none}.tuth{display:flex;align-items:center;gap:2px;margin:0}.tuth b{flex:1;min-width:0;font-size:1.05rem;line-height:1.25}.tutb p{margin:4px 0 0}.tutb .tutk{flex:none;width:38px;height:38px;min-height:0;min-width:0;padding:0;border:0;background:none;color:var(--mu,inherit);font:inherit;font-size:1.05rem;cursor:pointer;border-radius:50%}
.tutf{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.tutf small{color:var(--mu,inherit);flex:1;min-width:0}.tutf button,.tutl button{position:relative;overflow:hidden;min-height:44px;padding:8px 14px;border:1px solid var(--bd,#8884);border-radius:14px;background:var(--chip,transparent);color:var(--tx,inherit);font:inherit;font-weight:600;cursor:pointer}.tutf button.p{background:var(--tuta);border-color:var(--tuta);color:var(--on,#fff)}.tutf button.w{flex:1 1 100%}
.tutf .p i{position:absolute;inset:0;background:#fff3;transform-origin:0 50%;transform:scaleX(0);pointer-events:none}.tutf .p i.go{animation:tutg linear forwards}@keyframes tutg{to{transform:scaleX(1)}}.tutv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}.tutv button,.tutn{min-height:44px;padding:6px;border:1px solid var(--bd,#8884);border-radius:14px;background:var(--chip,transparent);color:var(--tx,inherit);font:inherit;font-weight:600;cursor:pointer;overflow-wrap:anywhere}.tutv button.s{border-color:var(--tuta);box-shadow:0 0 0 1px var(--tuta)}.tutn{width:100%;margin-top:6px;font-size:.86rem;font-weight:500}.tutb .tutq{font-size:.78rem;opacity:.8;margin:6px 0 0}
.tutl{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.tutl button{padding:6px 8px;text-align:start;font-weight:500;white-space:nowrap;text-overflow:ellipsis}.tutl button.s{border-color:var(--tuta);box-shadow:0 0 0 1px var(--tuta)}
#tut{--tuta:var(--ac,#2b59c3)}@media (prefers-reduced-motion:reduce){.tutr{transition:none}.tutr.a{animation:none}}
.tutm{display:flex;align-items:center;gap:10px;margin-top:10px;padding:8px 12px;border-radius:14px;background:#ffc93c2b}.tutm span{flex:none;font-size:2rem;line-height:1}.tutm b,.tutm small{display:block}.tutm.nw span{animation:tutn .9s cubic-bezier(.2,1.6,.4,1) both}@keyframes tutn{0%{transform:scale(0) rotate(-160deg)}60%{transform:scale(1.35) rotate(12deg)}}@media (prefers-reduced-motion:reduce){.tutm.nw span{animation:none}}
.tutw{display:flex;gap:8px;margin:0 0 11px}.tutw>button{align-self:stretch;box-sizing:border-box;margin:0!important}.tutw .askb{flex:1;min-width:0;width:auto}.askt{flex:none;min-height:48px;padding:0 14px;border:1px solid var(--bd,#8884);border-radius:24px;background:var(--card,#fff);color:inherit;font:inherit;font-weight:600;cursor:pointer}`;
  { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }
  const V = () => window.ASK && ASK.voice, cur = () => R && R.st[R.i], key = s => typeof s.k === 'function' ? s.k() : s.k;
  const parts = () => { const k = R.ph === 'st' ? key(cur()) : R.ph, a = t(k).split('|'); return a.length > 1 ? a : ['', a[0]]; };
  const plain = s => s.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
  const target = s => s.at ? typeof s.at === 'function' ? s.at() : q(s.at) : null;

  function draw() {
    if (!R) return; const [h, x] = parts(), l = L(), s = R.ph === 'st' ? cur() : null, vo = canSay(l), pl = R.st.filter(z => (!z.nw || R.nw) && (!z.hid || z === s) && (R.u !== 'nz' || z === s || !z.skip || !z.skip())), n = pl.indexOf(s) + 1, last = s && /^end/.test(key(s)), B = (k, w, c) => `<button type="button" data-tut="${k}" class="${c || ''}">${E(w)}${c === 'p' && k === 'ok' && !last ? '<i></i>' : ''}</button>`;
    const ic = (k, e, a) => `<button type="button" class="tutk" data-tut="${k}" aria-label="${E(t(a))}">${e}</button>`; box.lang = l; box.setAttribute('aria-label', t('lbl'));
    box.innerHTML = `<div class="tuth"><b>${E(h)}</b>${vo ? ic('vo', M.v === 0 ? '🔇' : '🔊', 'voi') : ''}${s && !s.act && !last ? ic('ps', `<svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="${R.pause ? 'M5 3l12 7-12 7z' : 'M4 3h4v14H4zM12 3h4v14h-4z'}"/></svg>`, 'ps') : ''}${ic('x', '✕', 'stop')}</div><p>${E(x)}</p>${last ? awH() : ''}`
      + (R.ph === 'lang' ? `${voH()}<div class="tutl">${LS12.map(k => `<button type="button" lang="${k}" data-tutl="${k}" class="${k === lang() ? 's' : ''}">${NAMES[k]}</button>`).join('')}</div>`
        : `<div class="tutf">${R.ph === 'hi' ? B('new', t('yes'), 'p w') + B('old', t('no'), 'w') : R.ph === 'home' ? '' : R.ph === 'lost' ? B('back', t('back'), 'p w') + B('x', t('stop'), 'w') : `${last && then(R.u) ? B('nx', t('nxt', t('nm_' + then(R.u))), 'w') : ''}<small>${n} / ${pl.length}</small>${s.act ? B('do', t('do')) : B('ok', t(last ? 'fin' : 'ok'), 'p')}`}</div>`);
  }
  /* recordings of everything the tutorial says, a woman and a man (voice/tour/, made by tools/voice/tour.py; the name comes from the words, so a text that changed simply has none until it is recorded again): they start at once and nothing has to be loaded first. Without one the chat's voice reads it */
  const CL = {L: null, on: 0, a: null, u: {}}, CN = /^(fil|zh)/, clipOK = l => !CN.test(l) && CL.L && CL.a, base = () => new URL('voice/tour/', SRC).href;
  const nameOf = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
  const clips = () => CL.p || (CL.p = (async () => { try { const a = new Audio(); if (!a.canPlayType('audio/webm; codecs="opus"')) return; CL.a = a; CL.L = new Set(await (await fetch(base() + 'clips.json')).json()); } catch (e) {} CL.ok = 1; })());
  const sex = () => { if (V()) return V().g; try { return JSON.parse(localStorage.getItem('askVoice')).g || 'f'; } catch (e) { return 'f'; } };
  const clipOf = (w, l) => { const i = V() && V().info(l), n = clipOK(l) && !(i && i.nat && i.i) && nameOf(l + '|' + w); return n && CL.L.has(n) ? sex() + '/' + n : ''; }, clipU = n => CL.u[n] || (CL.u[n] = fetch(base() + n + '.webm').then(r => r.ok ? r.blob() : Promise.reject()).then(b => URL.createObjectURL(b)).catch(() => { delete CL.u[n]; return ''; }));
  /* says L = [text, …] one after the other, f = done */
  function speak(L, l, f) {
    const id = ++CL.on, N = L.map(w => clipOf(w, l)); if (!N.every(Boolean)) return V() && V().can(l) ? V().say(L.join(' '), l, f) : f(); let i = 0; const live = () => { if (CL.on === id) V() && V().can(l) ? V().say(L.slice(i).join(' '), l, f) : f(); };
    const go = async () => { if (CL.on !== id) return; if (i >= N.length) return f(); const u = await clipU(N[i]); if (CL.on !== id) return; if (!u) return live(); CL.a.onended = () => { i++; go(); }; CL.a.onerror = live; CL.a.src = u; CL.a.defaultPlaybackRate = CL.a.playbackRate = V() ? V().rate : 1; try { await CL.a.play(); } catch (e) { live(); } }; go();
  }
  const canSay = l => !!(clipOK(l) || V() && V().can(l));
  const wordsOf = k => { const a = t(k).split('|'), h = a.length > 1 ? plain(a[0]) : ''; return (h ? h + (/[.!?…。！？]$/.test(h) ? ' ' : /^(ja|zh)/.test(L()) ? '。' : '. ') : '') + plain(a[a.length > 1 ? 1 : 0]); };
  /* reading time: a bit slower than most people read */
  const slow = x => /^(ja|ko|zh)/.test(L()) ? x.length * 170 : x.length * 62;
  function talk() {
    if (!R) return; clearTimeout(TM); R.lg = L(); if (!CL.ok) { const k = ++R.tk; clips().then(() => { if (R && R.tk === k) { draw(); place(); talk(); } }); return; } const l = L(), W = [wordsOf(R.ph === 'st' ? key(cur()) : R.ph)], w = (R.ph === 'st' && /^end/.test(key(cur())) && R.aw && (R.aw.nw && W.push(plain(t(cnt() === MD.length ? 'mdA' : 'md1'))), R.aw.tk && W.push(plain(t('mdK', R.aw.tk)))), W.join(' ')), id = ++R.tk, s = R.ph === 'st' ? cur() : null, auto = s && !s.act && !/^end/.test(key(s));
    const run = ms => { if (!R || R.tk !== id || !auto || R.pause) return; const i = box.querySelector('.tutf .p i'); if (i) { i.style.animationDuration = ms + 'ms'; i.classList.add('go'); } TM = setTimeout(() => { if (R && R.tk === id && !R.pause) (R.hid ? talk() : next()); }, ms); };
    if (canSay(l) && M.v !== 0 && !document.hidden) { let done = 0; const f = () => { if (done) return; done = 1; clearTimeout(TM); run(1600); }; speak(W, l, f); { const z = R.ph === 'st' && R.st[R.i + 1], n = z && typeof z.k !== 'function' && z.k && clipOf(wordsOf(z.k), l); if (n) clipU(n); /* the next one, so that it is there in time */ } /* a voice that never answers */ TM = setTimeout(f, 7000 + slow(w) * 1.6 / (V() ? Math.min(1, V().rate) : 1)); } else run(Math.max(4000, 2200 + slow(w)));
  }
  /* the first bubble: the voice on top, the languages under it */
  const ta = k => ((window.ASKT || {})[k] || [])[LS12.indexOf(L())] || '', vI = () => V() ? V().info(L()) : null, vK = () => { const i = vI(); return i ? [i.nat, i.get, i.err, i.p < 0 ? '' : Math.floor(i.p * 100)].join() : ''; };
  function voH() {
    const i = vI(); if (!i || !window.ASKT) return ''; const s = M.v === 0 ? 'x' : V().g, b = (k, e, n) => `<button type="button" data-tutv="${k}" class="${k === s ? 's' : ''}" aria-pressed="${k === s}">${e} ${E(n)}</button>`;
    return `<div class="tutv" role="group">${b('f', '👩', ta('zF'))}${b('m', '👨', ta('zM'))}${b('x', '🔇', t('vNo'))}</div>` + (i.p >= 0 ? `<p class="tutq">${E(ta('zL'))} ${Math.floor(i.p * 100)} %</p>` : i.nat ? '' : clipOK(L()) ? `<p class="tutq">Supertonic 3 · © Supertone · <a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noopener">OpenRAIL-M</a> · ${E(ta('zK'))}</p>` : i.get && s !== 'x' ? `<button type="button" class="tutn" data-tutv="get">✨ ${E(ta(i.err ? 'zE' : 'zG'))}</button>` : '') + (i.p >= 0 || i.nat ? `<p class="tutq">Supertonic 3 · © Supertone · <a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noopener">OpenRAIL-M</a> · ${E(ta('zK'))}</p>` : '');
  }
  function voDo(k) {
    if (k === 'get') { M.v === 0 && mem({v: 1}); V().load(); draw(); place(); return; } hush(); if (k === 'x') mem({v: 0}); else { mem({v: 1}); V().set(k); } draw(); place(); if (k !== 'x') { V().wake(); if (canSay(L())) speak([wordsOf('vHi')], L(), () => {}); }
  }
  const hush = () => { clearTimeout(TM); CL.on++; if (CL.a) try { CL.a.pause(); } catch (e) {} if (V()) V().stop(); if (R) R.tk++; };
  function phase(p) { hush(); if (p !== 'home') pad(0); R.ph = p; R.pause = 0; R.hid = 0; R.t = Date.now(); draw(); place(); talk(); try { box.focus({preventScroll: true}); } catch (e) {} }
  /* "pick your game" stays at the bottom of the screen: leave room to scroll the last tiles above it */
  const pad = n => { const v = n ? n + 'px' : ''; if (document.body.style.paddingBottom !== v) document.body.style.paddingBottom = v; };
  /* these two start over after a reload: what is done already falls away by itself */ const AG = /^(net|cup)$/;
  const keep = () => { try { if (R && R.ph === 'st' && !(AG.test(R.u) && /^(go|end)/.test(key(cur())))) sessionStorage.setItem('tut-run', JSON.stringify([g(), R.i, R.nw, R.u])); else sessionStorage.removeItem('tut-run'); } catch (e) {} };
  /* on to step i, or the first one after it that is needed */
  /* only one Pokémon on the other side: one move may end the battle, so the settings come before it */
  const early = i => { const c = q('.ff') && q('.tl'), n = R.st.findIndex(s => s.k === 'seM'); if (c && c.children.length === 2 && n > i) R.st.splice(i, 0, ...R.st.splice(n, SET.length)); };
  function go(i) { if (R.st[i] && R.st[i].k === 'tip') early(i); while (i < R.st.length - 1 && (R.st[i].nw && !R.nw || R.st[i].skip && R.st[i].skip())) i++; if (i >= R.st.length) return W === 'home' || W === 'list' ? phase('home') : stop(1); hush(); R.i = i; R.ph = 'st'; R.wait = 1; R.pause = 0; R.scr = R.sct = R.saw = 0; R.t = Date.now(); keep(); show(0); tick(); }
  const next = () => R && R.ph === 'st' && go(R.i + 1), show = v => { box.style.visibility = v ? '' : 'hidden'; ring.style.display = v ? '' : 'none'; };

  /* the place that lights up: from `at` to `to` */
  const area = (s, e) => { const r = e.getBoundingClientRect(), z = s.to && s.to(), y = z ? z.getBoundingClientRect() : r, o = {left: Math.min(r.left, y.left), top: Math.min(r.top, y.top), right: Math.max(r.right, y.right), bottom: Math.max(r.bottom, y.bottom)}; o.width = o.right - o.left; o.height = o.bottom - o.top; return o; };
  /* where the bubble goes: under or over the thing that lights up, never on it */
  function place() {
    if (!R) return; const s = R.ph === 'st' ? cur() : null, e = s && target(s), m = 8, vw = document.documentElement.clientWidth, vh = innerHeight, bw = box.offsetWidth, bh = box.offsetHeight, cl = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
    if (!e) { if (R.ph === 'home') pad(bh + 24); ring.style.display = 'none'; box.style.left = cl((vw - bw) / 2, m, vw) + 'px'; box.style.top = (R.ph === 'home' ? vh - bh - 14 : R.ph === 'lang' || R.ph === 'hi' ? cl(vh - bh - 90, m, vh) : cl((vh - bh) / 2, m, vh)) + 'px'; return; }
    const r = area(s, e), p = 5, l = Math.max(4, r.left - p), T = Math.max(4, r.top - p), rt = Math.min(vw - 4, r.right + p), b = Math.min(vh - 4, r.bottom + p); ring.style.display = R.wait || r.bottom < 0 || r.top > vh ? 'none' : ''; ring.classList.toggle('a', !!s.act);
    Object.assign(ring.style, {left: l + 'px', top: T + 'px', width: Math.max(0, rt - l) + 'px', height: Math.max(0, b - T) + 'px'});
    const low = b + 12 + bh <= vh - m, up = T - 12 - bh >= m; box.style.left = cl((l + rt) / 2 - bw / 2, m, vw - bw - m) + 'px'; box.style.top = (up && (T > vh / 2 || !low) ? T - 12 - bh : low ? b + 12 : (T + b) / 2 > vh / 2 ? m : vh - bh - m) + 'px';
  }
  /* can the player see it right now? Not if a window, the chat or an animation is in front of it */
  function free(e) { const r = e.getBoundingClientRect(); for (const [x, y] of [[.5, .5], [.2, .3], [.8, .7]]) { const z = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (z && (e.contains(z) || z.contains(e) && z !== document.body && z !== document.documentElement && z.offsetHeight < r.height * 3 || box.contains(z))) return 1; } return 0; }
  const shown = e => { const r = e.getBoundingClientRect(); return r.bottom > 30 && r.top < innerHeight - 30; }, fixed = e => { for (; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return 1; return 0; };
  /* "Do it for me"; a button that is still loading gets its tap as soon as it is ready */
  const btn = s => s.hit ? q(s.hit) : target(s), dead = s => { const x = s.act && btn(s); return !!x && x.disabled; };
  function doIt() { const s = cur(), x = btn(s); if (dead(s)) { R.todo = s; return; } R.todo = null; if (s.do) s.do(); else if (x) x.click(); if (R && cur() === s && s.do && !s.done) next(); }
  function tick() {
    if (!R) return; if (R.lg !== L()) { R.lg = L(); if (!R.wait) { R.pause = 0; draw(); place(); talk(); } }
    if (R.ph === 'lang' && R.vk !== vK()) { const n = R.vk; R.vk = vK(); draw(); place(); if (n && /^true/.test(R.vk) && M.v !== 0) voDo(V().g); }
    if (R.ph !== 'st') { if (R.ph === 'home' || R.ph === 'lang' || R.ph === 'hi') place(); return; } if (R.g !== g()) return stop(); /* somebody came into the room: the battle comes first */ if (R.u === 'net' && NET.met) { award(); return stop(1); }
    const s = cur(); if (s.done && !R.wait && s.done()) return next(); /* over sooner than expected: the last steps still fit */ if (!s.over && !SUB.test(R.u) && over()) return go(R.st.findIndex(z => z.over));
    const e = target(s), w = Date.now() - R.t; if (!e && s.at) {
      if (s.skip && s.skip()) return next(); if (!R.wait) { hush(); R.wait = 1; R.t = Date.now(); show(0); return; } if (w < (s.wait || 6000)) return;
      /* not where it should be: go on from the step that is here, else offer the way back. During a battle never to a step from before it */
      const bi = R.st.findIndex(z => z.k === 'go') + 1, bat = bi && !SUB.test(R.u) && fight(); if (bat && R.i < bi) return go(bi);
      for (let j = R.i + 1; j < R.st.length - 1; j++) { const z = R.st[j], x = (z.act || bat && w > 25000) && !(z.nw && !R.nw) && target(z); if (x && shown(x) && free(x)) return go(j); } if (bat) return;
      for (let j = R.i - 1; j >= 0; j--) { const z = R.st[j]; if (z.act && target(z) && (w > 15000 || j < R.i - 1)) return go(j); }
      if (w > (R.saw ? 7000 : 20000)) { show(1); phase('lost'); } return; }
    if (R.todo) { if (R.todo !== s) R.todo = null; else if (!dead(s)) return doIt(); }
    if (R.wait) { if (e && dead(s) && w < 20000) return; if (e) { /* again if a redraw moved it away, five times at most */ if (R.scr < 5 && Date.now() - R.sct > 700 && !shown2(e) && (!fixed(e) || e.closest('.sht'))) { R.scr++; R.sct = Date.now(); const z = s.to && s.to(); e.scrollIntoView({block: 'center'}); if (z) { z.scrollIntoView({block: 'nearest'}); e.scrollIntoView({block: 'nearest'}); } return; } if (!free(e)) return; } /* let it come to rest first */ if (e && !still(e)) return; R.wait = 0; R.saw = 1; R.hid = 0; R.t = Date.now(); if (/^end/.test(key(s))) award(); draw(); show(1); place(); talk(); try { box.focus({preventScroll: true}); } catch (x) {} return; }
    if (e) { const f = free(e) || !shown(e); if (!f && !R.hid) { R.hid = 1; hush(); show(0); } else if (f && R.hid) { R.hid = 0; if (!s.act) return next(); show(1); draw(); talk(); } }
    /* the page got longer or shorter and pushed it away (not when the reader scrolls) */ if (e && !fixed(e) && (!shown(e) || (R.hid || e.getBoundingClientRect().top > innerHeight - 170) && !shown2(e)) && Date.now() - TCH > 1800) e.scrollIntoView({block: 'center'});
    place();
  }
  let TCH = 0; for (const x of ['touchstart', 'touchmove', 'wheel', 'keydown']) addEventListener(x, () => { TCH = Date.now(); }, {passive: true, capture: true});
  const shown2 = e => { const r = area(cur(), e), n = K[R.u].nav && $(K[R.u].nav), b = innerHeight - (n && on(n) && getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().top > innerHeight / 2 ? n.offsetHeight : 0); return r.top >= 56 && r.bottom <= b - 8; };
  const still = e => { const r = e.getBoundingClientRect(), k = [r.left, r.top, r.width].map(Math.round).join(); const s = R.sk === k; R.sk = k; return s; };

  /* ---------- start and stop ---------- */
  function make() {
    if (box) return; const d = document.createElement('div'); d.id = 'tut'; d.innerHTML = '<div class="tutr" style="display:none"></div><div class="tutb" role="dialog" tabindex="-1"></div>'; document.body.append(d); ring = d.firstChild; box = d.lastChild;
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (R && R.ph === 'st' && !cur().act && !R.pause) { R.pause = 1; hush(); draw(); place(); } return; } e.stopPropagation(); if (V()) V().wake();
      if (b.dataset.tutv) return voDo(b.dataset.tutv);
      if (b.dataset.tutl) { const l = b.dataset.tutl; setLang(l); if (W === 'home') mem({home: 1}); if (SUB.test(R.u)) K[R.u].home(); return HI.test(R.u) ? phase('hi') : R.st.length ? go(0) : phase('home'); }
      const k = b.dataset.tut; if (k === 'x') return stop(); if (k === 'new' || k === 'old') { R.nw = k === 'new' ? 1 : 0; K[R.u].home(); return go(0); } if (k === 'nx') { const n = then(R.u); stop(1); return start('st', 0, 0, n); } if (k === 'ok') return next(); if (k === 'back') { K[R.u].home(); return go(0); }
      if (k === 'vo') { mem({v: M.v === 0 ? 1 : 0}); draw(); if (M.v === 0) { hush(); if (!R.pause) talk(); } else talk(); return; } if (k === 'ps') { R.pause = R.pause ? 0 : 1; draw(); if (R.pause) hush(); else next(); return; }
      if (k === 'do') doIt();
    });
  }
  /* the voice comes with the chat; pages without the chat get it when the tutorial needs it */
  function voice() { if (window.ASK || voice.on) return; voice.on = 1; for (const u of ['i18n-ask.js', 'ask.js']) { const s = document.createElement('script'); s.src = new URL(u, SRC).href; s.async = false; if (u === 'ask.js') s.onload = () => { if (R && !R.wait && !R.hid && V()) { draw(); place(); /* already talking? then don't start again */ if (!clipOK(L())) talk(); } }; document.head.append(s); } }
  function start(p, i, nw, u) {
    if (!K[g()]) return; if (!subs().includes(u)) u = g(); make(); voice(); if (R) stop(2); if (window.ASK && ASK.shut) ASK.shut(); R = {g: g(), u, st: K[u].st.filter(s => (!s.opt || target(s)) && !(s.no && s.no())), i: 0, ph: '', tk: 0, nw: nw ? 1 : 0, lg: ''}; if (u === 'main' && window.GAME && GAME.no && GAME.no.sim) R.st = R.st.filter(s => /^(nav|pr2?|boss|team)$/.test(s.k)).concat({k: 'endL'});
    R.lg = L(); document.getElementById('tut').hidden = false; R.iv = setInterval(tick, 180); if (p === 'st') { if (!i && SUB.test(u)) K[u].home(); go(i || 0); } else { show(1); phase(p || 'lang'); }
  }
  /* how: 1 = to the end, 2 = starts again, nothing = the reader closed it */
  function stop(how) { if (!R) return; hush(); pad(0); clearInterval(R.iv); const w = R.u; R = null; keep(); document.getElementById('tut').hidden = true; if (how === 2) return; const n = how || SUB.test(w) ? M.no || 0 : (M.no || 0) + 1; mem({[w]: 1, no: n, ...(n > 1 ? {n: 0} : {})}); }
  /* the player tries something in what lights up: wait until they are done with it */
  document.addEventListener('click', e => { if (!R || R.ph !== 'st' || R.wait || R.pause || !cur().hold) return; const x = target(cur()), r = x && area(cur(), x), y = e.target.closest && !e.target.closest('#tut') && e.target.getBoundingClientRect(); if (r && y && y.left >= r.left - 2 && y.right <= r.right + 2 && y.top >= r.top - 2 && y.bottom <= r.bottom + 2) { R.pause = 1; hush(); draw(); place(); } }, true);
  /* the player did it: on to the next one */
  document.addEventListener('click', e => { if (!R || R.ph !== 'st' || R.wait || !e.target.closest || e.target.closest('#tut')) return; const s = cur(), x = btn(s); if (s.act && !s.done && x && (x.contains(e.target) || s.any && e.target.closest(s.at))) { if (s.k === 'mv' && !e.target.closest('.mvb') || s.k === 'tg' && !e.target.closest('[data-q^="tg:"]')) return; const n = R; setTimeout(() => { if (R === n && cur() === s) next(); }, 0); } }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-tour]')) { if (V()) V().wake(); const u = e.target.closest('[data-tour]').dataset.tour; SUB.test(u) && M.l ? start('st', 0, 0, u) : start('lang', 0, 0, u); } });
  /* a game was picked on the home menu: the tutorial goes on in there */
  const GO = 'tut-go', carry = (p, u) => { try { sessionStorage.setItem(GO, JSON.stringify([p, Date.now(), u || ''])); sessionStorage.removeItem('tut-run'); } catch (e) {} };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-tutg]'); if (a) { if (R) stop(2); carry(M.l ? 'hi' : 'lang', a.dataset.tutg); } });
  document.addEventListener('click', e => { const a = R && (W === 'home' || W === 'list') && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.origin !== location.origin || a.closest('#tut')) return; const p = R.ph === 'lang' ? 'lang' : 'hi'; stop(2); carry(p); });
  document.addEventListener('keydown', e => { if (!R) return; if (e.key === 'Escape') { e.stopPropagation(); stop(); } else if (box.contains(document.activeElement) && e.target === box && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) { const b = box.querySelector('.p'); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } } }, true);
  document.addEventListener('visibilitychange', () => { if (!R) return; if (document.hidden) hush(); else if (!R.wait && !R.hid && !R.pause) { draw(); talk(); } });
  addEventListener('scroll', () => { if (R && !RF) RF = requestAnimationFrame(() => { RF = 0; if (R && !R.wait && !R.hid) place(); }); }, {passive: true, capture: true}); addEventListener('resize', () => { if (R && !R.wait) place(); });

  /* by itself: after a reload where it was, and for new visitors */
  addEventListener('load', () => { let n = 0, r = null, c = null; try { r = JSON.parse(sessionStorage.getItem('tut-run') || 'null'); c = JSON.parse(sessionStorage.getItem(GO) || 'null'); sessionStorage.removeItem(GO); } catch (e) {} if (c && Date.now() - c[1] > 9e5) c = null; if (W === 'list' && !c) return;
    const f = setInterval(() => { if (++n > 60) return clearInterval(f); if (R) return clearInterval(f); if (W === 'home' || W === 'list' ? !q('#ls a') : !q('.askt')) return; clearInterval(f);
      if (c) return start(c[0] === 'lang' ? 'lang' : W === 'home' || W === 'list' ? 'home' : W === 'dex' || SUB.test(c[2]) ? 'st' : 'hi', 0, 0, c[2]);
      if (r && r[0] === g()) return start('st', AG.test(r[3]) ? 0 : r[1], r[2], r[3]); if (navigator.webdriver || !M.n || M[g()] || W === 'home' && M.home || W === 'app' || /^#(app|pic)=/.test(HASH)) return; setTimeout(() => { if (!R) start(!M.l ? 'lang' : W === 'dex' || W === 'home' ? 'st' : 'hi'); }, 500); }, 250); });
  if (W === 'home' && M.n && !M.home) voice();
  /* the chat knows it too: "How does this work?" */
  const TQ = /tutorial|\btuto\b|show me (around|everything)|how does (this|it|the (app|site|guide))( \w+)? ?work|how do i use (this|the)|i.?m new\b|(zeig|erkl[äa]r) mir alles|f[üu]hr mich|ich bin neu|wie (geht|funktioniert) (das|die (app|seite)|der guide)( hier)?\W*$|comment ([çc]a|le guide) (marche|fonctionne)|je d[ée]bute|fais.moi visiter|c[óo]mo funciona (esto|la gu[íi]a)|soy nuev|come funziona( questo| la guida)?\W*$|sono nuov|como funciona (isso|isto|o guia)|sou nov[oa]|paano (ito )?(gamitin|gumagana)|bago (lang )?ako|使い方|案内して|初心者|사용법|튜토리얼|처음이에요|안내해|教程|教學|怎么用|怎麼用|新手/i;
  return {asks: s => TQ.test(s), reply: () => `<p>${E(t('tq'))}</p><div class="askg"><button type="button" data-tour="1">🎓 ${E(t('lbl'))}</button>${subs().map(k => `<button type="button" data-tour="${k}">🎓 ${E(t('nm_' + k))}</button>`).join('')}</div>`, medals: () => cnt() ? {n: cnt(), of: MD.length, has, t: t('mdH'), nm: k => t('nm_' + k)} : null, start, stop, get on() { return R ? R.ph + (R.ph === 'st' ? ':' + key(cur()) + (R.wait ? '?' : '') : '') : ''; }, btn: u => `<button type="button" class="askt" data-tour="${u || 1}">🎓 ${E(t('lbl'))}</button>`};
})();
