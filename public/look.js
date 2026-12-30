/* The look of the whole site (window.LOOK), together with design.css and i18n-look.js. Loaded in the head of every page, so nothing flashes in the wrong colours.
   Day and night, colour, text size and what the start pages show are chosen under 🎨 Customize and kept on the device for every guide:
   `b2:theme` (auto, light, dark), `look` = {a: colour, s: text size 1-3, no: {team, today, medals: 1 = hidden}}, `home:pins` = games at the top.
   data-g on this script = which game's colour the page has (design.css).
   A guide sets LOOK.items = () => [[emoji, text, attributes of the button, 1 = small space above], …] for its ☰ menu; the buttons work through the guide's own click handlers.
   Idea and mood of the design: Fly High Hub by Emder (https://fly-high-hub.pages.dev/), named in the menu and on the home menu. Own code, own drawings. */
window.LOOK = (() => {
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), R = document.documentElement, S0 = document.currentScript, BASE = S0.src.replace(/look\.js.*$/, ''), HOME = S0.dataset.g === 'home';
  const L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], t = k => { const r = (window.LOOKT || {})[k]; return r ? r[Math.max(0, L12.indexOf(R.lang))] || r[0] : k; };
  const COL = ['teal', 'orange', 'green', 'violet', 'pink'], URL = 'https://fly-high-hub.pages.dev/', MQ = matchMedia('(prefers-color-scheme:dark)');
  let o = {};
  function apply() {
    const x = get('look'); o = x && typeof x === 'object' ? x : {}; const th = get('b2:theme');
    R.dataset.theme = th === 'dark' || th === 'light' ? th : MQ.matches ? 'dark' : 'light';
    if (COL.includes(o.a)) R.dataset.acc = o.a; else delete R.dataset.acc;
    if (o.s === 1 || o.s === 3) R.dataset.fs = o.s; else delete R.dataset.fs;
  }
  if (S0.dataset.g) R.dataset.g = S0.dataset.g;
  apply(); MQ.addEventListener('change', apply); addEventListener('pageshow', e => { if (e.persisted) apply(); });
  window.thAll = apply;
  const hid = k => !!(o.no || {})[k];

  /* ---------- the ☰ menu and Customize: two sheets ---------- */
  const N = {}, F = {}; let from = null;
  function sheet(k, h) {
    let d = N[k]; if (!d) { d = N[k] = document.createElement('dialog'); d.className = 'lk' + k; document.body.append(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
    d.lang = R.lang; d.setAttribute('aria-label', t(k)); d.innerHTML = h; if (!d.open) { from = document.activeElement; d.showModal(); d.scrollTop = 0; } return d;
  }
  const xB = `<button type="button" class="lkx" data-look="x">✕</button>`;
  const credB = () => `<a class="lkcr" href="${URL}" target="_blank" rel="noopener"><b>${E(t('cred'))}</b><span>${E(t('credP'))} ›</span></a>`;
  function menu() {
    const it = ([i, n, at, sp], k) => { const a = /\bhref=/.test(at || ''); return `<${a ? 'a' : 'button type="button"'} class="lkmi${sp ? ' sp' : ''}" data-lki="${k}" ${at || ''}><i aria-hidden="true">${i}</i><span>${E(n)}</span></${a ? 'a' : 'button'}>`; };
    const I = (F.items ? F.items() : []).filter(Boolean), tu = window.TUT && !I.some(x => /data-tour/.test(x[2]));
    const d = sheet('menu', `<div class="lkmh"><b>${E(HOME ? 'Challenge Guides' : F.name ? F.name() : 'Challenge Guides')}</b>${xB}</div>${I.map(it).join('')}${[tu && ['🎓', window.TUT.btn().replace(/<[^>]*>/g, '').replace(/^\W*🎓\s*/u, ''), 'data-tour="1"', 1], ['🎨', t('look'), 'data-look="look"', !tu], !HOME && ['🏠', t('games'), `href="${BASE || '/'}"`]].filter(Boolean).map((x, i) => it(x, 'x' + i)).join('')}${credB()}`);
    d.querySelector('.lkx').setAttribute('aria-label', t('x')); if (F.mark) F.mark(d);
  }
  const seg = (k, L, v) => `<div class="lkseg" role="group">${L.map(([x, n]) => `<button type="button" data-lkv="${k}:${x}" aria-pressed="${String(x) === String(v)}">${E(n)}</button>`).join('')}</div>`;
  function custom() {
    const th = get('b2:theme'), P = get('home:pins'), pins = Array.isArray(P) ? P : [], G = [['bb2', 'Boundless Black 2'], ['ch', 'Champions'], ['go', 'Pokémon GO'], ['real', 'Pokémon TCG'], ['pocket', 'TCG Pocket'], ['main', F.main ? F.main() : ''], ['dex', F.dex ? F.dex() : '']].filter(x => x[1]);
    const tick = (k, n) => `<label class="lktk"><input type="checkbox" data-lkh="${k}"${hid(k) ? '' : ' checked'}><span>${E(t(n))}</span></label>`;
    const y = N.look && N.look.open ? N.look.scrollTop : 0, d = sheet('look', `<div class="lkmh"><b>🎨 ${E(t('look'))}</b>${xB}</div><p class="mu">${E(t('lookP'))}</p>
<h3>${E(t('sty'))}</h3>${seg('t', [['auto', t('auto')], ['light', '☀️ ' + t('day')], ['dark', '🌙 ' + t('night')]], th === 'dark' || th === 'light' ? th : 'auto')}
<h3>${E(t('acc'))}</h3><div class="lkcs" role="group">${['', ...COL].map(c => `<button type="button" data-lkv="a:${c}" data-c="${c}" aria-pressed="${(COL.includes(o.a) ? o.a : '') === c}"><i></i>${E(t(c || 'c0'))}</button>`).join('')}</div>
<h3>${E(t('size'))}</h3>${seg('s', [[1, t('s1')], [2, t('s2')], [3, t('s3')]], o.s || 2)}
<h3>${E(t('show'))}</h3>${tick('team', 'hT')}${tick('today', 'hD')}${tick('medals', 'hM')}
<h3>${E(t('top'))}</h3><p class="mu">${E(t('topP'))}</p><div class="lkcs" role="group">${G.map(([k, n]) => `<button type="button" data-lkpin="${k}" aria-pressed="${pins.includes(k)}">${pins.includes(k) ? '★' : '☆'} ${E(n)}</button>`).join('')}</div>${credB()}`);
    d.scrollTop = y; d.querySelector('.lkx').setAttribute('aria-label', t('x'));
  }
  const again = () => { if (F.draw) try { F.draw(); } catch (e) { console.warn(e); } };
  /* the buttons of a guide inside the menu sit outside its page: close first, then the guide's own handler runs as usual */
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest.bind(e.target); if (!c) return; let b;
    if (b = c('[data-look]')) { const k = b.dataset.look; if (N.menu) N.menu.close(); if (k === 'x') { if (N.look) N.look.close(); if (from && from.isConnected) from.focus({preventScroll: true}); } else k === 'menu' ? menu() : custom(); return; }
    if (b = c('.lkmi')) { N.menu.close(); scrollTo(0, 0); return; }
    if (b = c('[data-lkv]')) { const [k, v] = b.dataset.lkv.split(':'); if (k === 't') put('b2:theme', v); else { const n = {...o}; if (k === 'a') n.a = v; else n.s = +v; put('look', n); } apply(); if (k === 't' && F.theme) F.theme(v); const at = b.dataset.lkv; custom(); const n = N.look.querySelector(`[data-lkv="${at}"]`); if (n) n.focus({preventScroll: true}); return; }
    if (b = c('[data-lkpin]')) { const P = get('home:pins'), L = Array.isArray(P) ? P : [], k = b.dataset.lkpin; put('home:pins', L.includes(k) ? L.filter(x => x !== k) : [...L, k]); custom(); const n = N.look.querySelector(`[data-lkpin="${k}"]`); if (n) n.focus({preventScroll: true}); again(); return; }
    if (b = c('[data-lkto]')) { const x = document.querySelector(b.dataset.lkto); if (!x) return; if (x.getAttribute('aria-expanded') === 'false') x.click(); const y = document.querySelector(b.dataset.lkto) || x; if (y.matches('input')) y.focus({preventScroll: true}); (y.closest('.tcard') || y).scrollIntoView({block: y.matches('input') ? 'center' : 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
  }, true);
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.lkh; if (!k) return; const n = {...(o.no || {})}; if (e.target.checked) delete n[k]; else n[k] = 1; put('look', {...o, no: n}); apply(); again(); });

  /* ---------- the circle in the bottom row: always around the page you are on ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    const n = document.querySelector('.nav,body>nav'); if (!n) return;
    const put = () => { const b = [...n.children].find(x => x.classList.contains('on') && x.offsetWidth); n.classList.toggle('cir', !!b); if (b) n.style.setProperty('--x', b.offsetLeft + b.offsetWidth / 2 + 'px'); };
    new MutationObserver(put).observe(n, {childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden']}); new ResizeObserver(put).observe(n); put();
  });

  /* ---------- buttons for the top row ---------- */
  const menuB = () => `<button type="button" class="lkI" data-look="menu" aria-label="${E(t('menu'))}">☰</button>`, askB = () => `<button type="button" class="lkI" data-ask="1" aria-label="${E(t('ask'))}">💬</button>`;

  /* ---------- the big card on a start page ----------
     {seg: html on top, side: html on the right, k: small line, n: big name, ty: html below it, pic: html of a picture, bars: [[text, number or null, mine, button attributes]] (barK: the key of the line below them), cta: [text, attributes], T: team (as for teamRow) or pics: what teamKeep has saved, avT: text next to it, avA: its attributes} */
  const bar = ([n, w, me, at]) => `<${at ? `button type="button" ${at}` : 'div'} class="bwr"><span class="p${me ? ' me' : ''}${w == null ? ' q' : ''}" style="width:${w == null ? 58 : Math.max(46, Math.round(40 + w * .56))}%"><span>${E(n)}</span>${w == null ? '' : `<b>${Math.round(w)} %</b>`}</span>${w == null ? '<b>?</b>' : ''}</${at ? 'button' : 'div'}>`;
  const tag = at => /\bhref=/.test(at) ? 'a' : 'button';
  const btn = ([n, at], c) => `<${tag(at)} class="cta ${c || ''}" ${at}><span>${E(n)}</span></${tag(at)}>`;
  const hero = h => `<section class="hero"><div class="hin">${h.seg || h.side ? `<div class="htp">${h.seg || '<span></span>'}${h.side || ''}</div>` : ''}${h.pic ? `<span class="hpc" aria-hidden="true">${h.pic}</span>` : ''}<p class="hkl">${E(h.k)}</p><p class="hnm${String(h.n).length > 16 ? ' hnlg' : ''}${h.pic ? ' hnpw' : ''}${String(h.n).split(/[\s\u00ad-]+/).some(x => x.length > (h.pic ? 9 : 14)) ? ' hnsm' : ''}">${E(h.n)}</p>${h.ty ? `<p class="hty">${h.ty}</p>` : ''}${h.bars && h.bars.length ? `<div class="hbr">${h.bars.map(bar).join('')}<small>${E(t(h.barK || 'barP'))}</small></div>` : ''}${h.cta ? btn(h.cta) : ''}</div>${(h.T && h.T.length || h.pics && h.pics.length) && !hid('team') ? `<${tag(h.avA)} class="avs" ${h.avA}><span class="avr" aria-hidden="true">${(h.pics ? h.pics.map(teamImg1) : teamPics(h.T)).map(x => `<i>${x}</i>`).join('')}</span><span>${E(h.avT || t('mt'))} ›</span></${tag(h.avA)}>` : ''}</section>`;

  /* ---------- the field: your team stands on it ---------- */
  const ART = `<svg viewBox="0 0 360 250" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fgS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--f1)"/><stop offset="1" stop-color="var(--f2)"/></linearGradient><linearGradient id="fgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--f3)"/><stop offset="1" stop-color="var(--f4)"/></linearGradient><linearGradient id="fgL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="var(--fl)"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<path d="M0 0h360v112H0z" fill="url(#fgS)"/><path d="M0 50Q180 26 360 50V96H0z" fill="var(--f5)"/><g fill="none" stroke="var(--f7)" stroke-linecap="round" stroke-width="3.4"><path d="M2 58Q180 34 358 58" stroke-dasharray=".1 9"/><path d="M6 66Q180 42 354 66" stroke-dasharray=".1 11" opacity=".75"/><path d="M2 74Q180 51 358 74" stroke-dasharray=".1 8" opacity=".55"/></g><path d="M0 80Q180 58 360 80V104H0z" fill="var(--f6)"/>
<path d="M34 20l-34 90h96zM326 20l34 90h-96z" fill="url(#fgL)"/><g fill="var(--f8)"><rect x="20" y="13" width="28" height="9" rx="2"/><rect x="312" y="13" width="28" height="9" rx="2"/></g>
<path d="M0 92h360v158H0z" fill="url(#fgG)"/><path d="M52 92h51l-42 158H-48zM154 92h52l22 158h-96zM257 92h51l100 158H299z" fill="#fff" opacity=".07"/><g fill="none" stroke="#fff" stroke-opacity=".82" stroke-width="2.4"><path d="M62 98h236l58 146H4z"/><path d="M42 152h98M220 152h98"/><ellipse cx="180" cy="152" rx="40" ry="15"/><ellipse cx="180" cy="152" rx="11" ry="4.6"/></g></svg>`;
  /* at(i) = attributes of the button on Pokémon i, add = attributes of a free place, n = places */
  const SPOT = {3: [[180, 214, 104], [66, 196, 92], [294, 196, 92]], 6: [[180, 226, 88], [60, 222, 88], [300, 222, 88], [180, 134, 58], [84, 134, 58], [276, 134, 58]]};
  const field = (T, {n = 6, at, add, foot = '', names = 1}) => { const P = teamPics(T), Q = SPOT[n]; return `<section class="fgr" aria-label="${E(t('mt'))}">${ART}${Q.map(([x, y, z], i) => { const s = `style="left:${(x / 3.6).toFixed(2)}%;top:${(y / 2.5).toFixed(1)}%;width:${(z / 3.6).toFixed(2)}%"`; return P[i] ? `<button type="button" class="fgm" ${s} ${at(i)} aria-label="${E(T[i].n)}"><u></u>${P[i]}</button>` : add ? `<button type="button" class="fgm no" ${s} ${add} aria-label="${E(t('add'))}"><u></u><em>+</em></button>` : ''; }).join('')}</section>${foot ? `<p class="mu sm fgp">${E(t('fldP'))}</p>` : ''}`; };
  return Object.assign(F, {t, hid, menuB, askB, hero, bar, field, credB, open: k => k === 'look' ? custom() : menu(), close: () => Object.values(N).forEach(d => d.close()), url: URL, apply, get opts() { return o; }});
})();
