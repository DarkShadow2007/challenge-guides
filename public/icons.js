/* The real game icons, for the home menu and the top of each guide. u = picture address (or a function), c = its look, e = emoji shown if it can't load.
   Boundless Black 2: Black Kyurem (home:ic-bb2 = the game's own icon, kept on devices where an earlier version had read it) */
window.GICON = {
  bb2: {u: () => { let x = ''; try { x = localStorage.getItem('home:ic-bb2'); } catch (e) {} return x || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10022.png'; }, e: '🖤'},
  ch: {u: 'https://play-lh.googleusercontent.com/CpBUPy9eZPB-lVJzVtVtwE6IPvNbr6hvxwcLDkcw4_LXJd6HYh0nBl37AwjZOWB4IecEM3PcPoYcvd-T6JYldz4=s192', e: '🏆'},
  real: {u: 'https://tcg.pokemon.com/assets/img/global/tcg-card-back-2x.jpg', c: 'cb', e: '🃏'},
  pocket: {u: 'https://play-lh.googleusercontent.com/p_05nasYCOpKzbj4n-j6qFrWRu5mb4oBFiulf9kc-SdLssRKbIqIt8u-XkI2R07vfHh0KE_Vr4L8R0l7c3JTWw=s192', e: '📱'},
  go: {u: 'https://play-lh.googleusercontent.com/pcsb/AEecpha52voW5L6gOvpBj6Ab_CAa_Z7rmRJ7deony0livs4LBmWbOInhTwkj69Mbsq0puv5lYWnwE-RqBuEQ3XaxSwZArJqE0kc=s192', e: '📍'}
};
/* the main games: the Pokémon on the box (main/list.js) */
const mgIc = id => { const p = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/', x = /^mg-/.test(id) && (window.MGL || []).find(x => 'mg-' + x.id === id); return x ? {u: p + 'pokemon/' + x.ic + '.png', e: '🎮'} : id === 'mg' || id === 'main' ? window.GAME && window.GAME.pack ? mgIc(window.GAME.id) : {u: p + 'items/master-ball.png', e: '🎮'} : null; };
window.gicon = id => { const g = window.GICON[id] || mgIc(id); if (!g) return ''; const u = typeof g.u === 'function' ? g.u() : g.u; return `<img class="gi${/^data:/.test(u) ? ' px' : /PokeAPI/.test(u) ? ' pk' : g.c ? ' ' + g.c : ''}" src="${u.replace(/"/g, '&quot;')}" alt="" referrerpolicy="no-referrer" data-e="${g.e}">`; };
addEventListener('error', e => { const x = e.target; if (x && x.classList && x.classList.contains('gi')) x.replaceWith(x.dataset.e); }, true);
/* every <i data-gi="id"> already on the page gets its icon */
document.querySelectorAll('[data-gi]').forEach(x => { x.innerHTML = window.gicon(x.dataset.gi); });
/* Your team as a row of small pictures: "My team" on a guide's start page and the "Continue" bar of the home menu. The same for every game: a new ROM hack or main game only calls teamRow() on its start page and teamKeep() when the team can have changed.
   T = [{u: [picture addresses, best first], n: name, a, b: the two type colours, s: shiny}]; without a picture (or if none loads) a badge in the type colours with the first letters */
window.teamTok = m => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="${m.a || '#777'}"/><stop offset=".5" stop-color="${m.b || m.a || '#777'}"/></linearGradient></defs><circle cx="32" cy="32" r="27" fill="url(#g)"/><text x="32" y="40" text-anchor="middle" font-family="system-ui,sans-serif" font-size="23" font-weight="700" fill="#fff" stroke="#000" stroke-opacity=".55" stroke-width="4" paint-order="stroke">${[...String(m.n || '?')].slice(0, 2).join('').replace(/[<>&]/g, '')}</text></svg>`);
window.teamErr = i => { const L = (i.dataset.f || '').split(' ').filter(Boolean), u = L.shift(); i.dataset.f = L.join(' '); if (u) { i.classList.remove('px'); i.src = u; } else i.remove(); };
const TPOK = /^(https:\/\/(?:raw\.githubusercontent\.com|assets\.tcgdex\.net|images\.pokemontcg\.io)\/[\w.\/-]+|data:image\/png;base64,[\w+\/=]+|data:image\/svg\+xml,[\w%.~!*()-]+)$/;
/* the mark on every picture of a shiny Pokémon */
window.shinyB = t => `<b class="shk"${t ? ` title="${t}"` : ''}>✨</b>`;
/* The collections cut their pictures differently (wide, tall, empty borders), so Pokémon came out tiny or huge. picBox looks where the Pokémon is in the picture: [left, top, width, height] as parts of it.
   In a team row everyone then gets the same area and stands on the same line; in lists (img[crossorigin]) the empty border is cut away */
const PBX = new Map();
const picBox = i => { const u = i.currentSrc || i.src; let r = PBX.get(u); if (r) return r; r = [0, 0, 1, 1]; try { const f = Math.min(1, 96 / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.max(1, Math.round(i.naturalWidth * f)), h = Math.max(1, Math.round(i.naturalHeight * f)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(i, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let a = w, b = h, p = -1, q = -1; for (let y = 0, n = 3; y < h; y++) for (let z = 0; z < w; z++, n += 4) if (d[n] > 24) { if (z < a) a = z; if (z > p) p = z; if (y < b) b = y; q = y; } if (p >= 0) r = [a / w, b / h, (p - a + 1) / w, (q - b + 1) / h]; } catch (e) {} PBX.set(u, r); return r; };
document.addEventListener('load', e => { const i = e.target; if (!i || i.tagName !== 'IMG' || !i.naturalWidth) return; const row = i.parentNode && i.parentNode.classList && i.parentNode.classList.contains('tpk');
  if (!row) { if (i.crossOrigin && !i.matches('.bsp,.bgi,.bmw')) { const [x, y, w, h] = picBox(i), p = v => (Math.max(0, v) * 100).toFixed(1) + '%'; i.style.objectViewBox = w * h > .97 ? '' : `inset(${p(y)} ${p(1 - x - w)} ${p(1 - y - h)} ${p(x)})`; } return; }
  const [x, y, w, h] = picBox(i), W = w * i.naturalWidth, H = h * i.naturalHeight, card = /tcgdex|pokemontcg|PocketDecks/.test(i.src), s = Math.min(card ? 1 / 0 : .82 / Math.sqrt(W * H), 1 / W, 1 / H), p = v => (v * 100).toFixed(2) + '%';
  Object.assign(i.style, {width:p(i.naturalWidth * s), height:p(i.naturalHeight * s), left:p((1 - W * s) / 2 - x * i.naturalWidth * s), top:p(1 - H * s - y * i.naturalHeight * s)}); i.classList.add('in'); }, true);
const teamImg = L => { const s = [].concat(L).includes('✨'); L = [].concat(L).filter(u => TPOK.test(u)); return L.length ? `<span class="tpk"><img${/^data:image\/png/.test(L[0]) || is2D(L[0]) ? ' class="px"' : ''}${/^https:\/\/raw\./.test(L[0]) ? ' crossorigin="anonymous"' : ''} src="${L[0]}" data-f="${L.slice(1).join(' ')}" alt="" onerror="teamErr(this)">${s ? shinyB() : ''}</span>` : ''; };
const teamList = T => T.slice(0, 6).map(m => [].concat(m.s ? '✨' : [], m.u || []).filter(Boolean).concat(teamTok(m)));
/* the same pictures one by one (look.js: the big card, the field on "My team") */
window.teamPics = T => teamList(T).map(teamImg); window.teamImg1 = teamImg;
/* start page row; title and side are plain text, at = the button's data-… attribute */
window.teamRow = (T, title, side, at, n = 6) => { const x = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); return T.length ? `<button type="button" class="lkm" ${at}><span><b>🧩 ${x(title)}</b><small>${x(side)}</small></span><span class="lkp6" aria-hidden="true">${teamList(T).map(teamImg).join('')}${'<i></i>'.repeat(Math.max(0, n - T.length))}</span></button>` : ''; };
/* writes the team down for the home menu (id = the game's id in GAMES), stays on this device; name: shown on the Continue bar (card decks) */
window.teamKeep = (id, T, name) => { try { const k = 'home:pk-' + id, n = 'home:dn-' + id; if (name && T.length) localStorage.setItem(n, JSON.stringify(name)); else localStorage.removeItem(n); if (T.length) localStorage.setItem(k, JSON.stringify(teamList(T))); else localStorage.removeItem(k); } catch (e) {} };
window.teamBar = id => { let L = null; try { L = JSON.parse(localStorage.getItem('home:pk-' + id)); } catch (e) {} const h = Array.isArray(L) ? L.slice(0, 6).map(teamImg).join('') : ''; return h && `<span class="pk6" aria-hidden="true">${h}</span>`; };
/* The big Pokémon on a Pokédex card, the same for every guide: a moving model with a shiny switch and a view from behind.
   The guide says how: window.bigPic(k, shiny, back) = the <img class="bgi"> (what fills it in is up to the guide), window.bigBack(k) = is there a back view. The 2D/3D button comes by itself (window.twoD below). x = small text next to the buttons */
window.bigMon = (k, m, t, x) => `<div class="bigm" data-k="${k}" data-tok="${teamTok(m)}" style="--a:${m.a};--b:${m.b || m.a}"><div class="bms">${bigPic(k, 0, 0)}</div><div class="bmb"><button type="button" class="sm" data-bm="sh" aria-pressed="false">✨ ${t.sh}</button><button type="button" class="sm" data-bm="bk" aria-pressed="false"${bigBack(k) ? '' : ' hidden'}>🔄 ${t.bk}</button>${window.cryBtn ? cryBtn(k, t.cr || '') : ''}${picTog()}${x ? `<small class="mu">${x}</small>` : ''}</div></div>`;
/* draws the pictures again, for one card or (after a change in the settings) for all */
window.bigR = el => (el ? [el] : document.querySelectorAll('.bigm')).forEach(d => { const k = d.dataset.k, s = d.querySelector('[data-bm="sh"]'), b = d.querySelector('[data-bm="bk"]'), on = x => x.getAttribute('aria-pressed') === 'true'; b.hidden = !bigBack(k); d.querySelector('.bms').innerHTML = bigPic(k, on(s) ? 1 : 0, !b.hidden && on(b) ? 1 : 0); });
/* nothing could be loaded: the badge in the type colours */
window.bigGone = i => { const d = i.closest('.bigm'); if (d) d.querySelector('.bms').innerHTML = `<img class="bgi in" src="${d.dataset.tok}" alt="" width="96" height="96">`; return !!d; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bm]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); bigR(b.closest('.bigm')); });
/* as big as fits, but at most 1.7 times its own size, so small models stay sharp and small Pokémon stay smaller */
document.addEventListener('load', e => { const i = e.target; if (!i.classList || !i.classList.contains('bgi')) return; const s = i.parentNode, w = i.naturalWidth, h = i.naturalHeight, f = Math.min(i.classList.contains('tw2') ? 1.5 : 1.7, (s.clientWidth - 24) / w, (s.clientHeight - 22) / h); if (w && !i.classList.contains('px')) { i.style.width = Math.round(w * f) + 'px'; i.style.height = Math.round(h * f) + 'px'; } i.classList.add('in'); const p = s.querySelector('.bmw'); if (p) p.remove(); }, true);
/* ---------- 2D / 3D: one switch for every guide ----------
   A guide sets window.twoD = {on: () => are there pictures to switch between, get: () => '2' or '3', set: v => keep it and draw everything again}.
   Then every Pokédex card has the small button (bigMon), picBtn() goes into the battle menu and the settings, and the credit line needs credH(tr, api, 1).
   pic2D: addresses of the DS style sprites, best first. v = commit of the collection (pics.json), st = file name ("garchomp-omega", "pyroar~f"), mov = it moves (gif: generations 1-5), no = number at PokéAPI,
   which has still pictures of those that move (0 = none), sh shiny, bk from behind, mv = moving if there is one. From generation 6 on the sprites are by the Smogon Sprite Project: free for non-profit use with credit and links */
const P2A = 'https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-v/black-white/';
window.is2D = u => /\/gen5\/|\/generation-v\//.test(u); window.isBack = u => /-b[-.]|\/back\//.test(u);
window.pic2D = (v, st, mov, no, sh, bk, mv) => { const [n, x] = st.split('~'), L = []; for (const s of sh ? [1, 0] : [0]) for (const m of mv ? [1, 0] : [0]) L.push(mov && !m && no ? `${P2A}${bk ? 'back/' : ''}${s ? 'shiny/' : ''}${no}.png` : `https://raw.githubusercontent.com/smogon/sprites/${v}/src/sprites/gen5/s${n}${bk ? '-b' : ''}${x ? '-' + x : ''}${s ? '-s' : ''}.${mov ? 'gif' : 'png'}`); return [...new Set(L)]; };
const pst2D = () => window.twoD && twoD.on() ? twoD.get() : '';
/* the small button on a Pokédex card shows where a tap leads */
window.picTog = () => pst2D() ? `<button type="button" class="sm" data-pst="${pst2D() === '3' ? 2 : 3}" data-ptog="1">${pst2D() === '3' ? '2D' : '3D'}</button>` : '';
window.picBtn = () => pst2D() ? `<span class="tb sspd">${['3', '2'].map(v => `<button type="button" class="sm${pst2D() === v ? ' on' : ''}" data-pst="${v}" aria-pressed="${pst2D() === v}">${v}D</button>`).join('')}</span>` : '';
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pst]'); if (!b || !pst2D()) return; twoD.set(b.dataset.pst); document.querySelectorAll('[data-ptog]').forEach(x => { x.outerHTML = picTog(); }); document.querySelectorAll('.sspd [data-pst]').forEach(x => { const on = x.dataset.pst === pst2D(); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); });
/* Pictures you have seen stay on the device (../sw.js), and the pages open without internet. Not in automated tests, which replace files on the way */
if ('serviceWorker' in navigator && !navigator.webdriver && /^https?:$/.test(location.protocol)) {
  const first = !navigator.serviceWorker.controller, sw = new URL('sw.js', document.currentScript.src);
  addEventListener('load', () => navigator.serviceWorker.register(sw).then(() => navigator.serviceWorker.ready).then(r => {
    /* first visit: what was loaded before the helper was ready */
    if (first) setTimeout(() => r.active && r.active.postMessage({keep:[location.origin + location.pathname, ...new Set(performance.getEntriesByType('resource').map(x => x.name))]}), 3000);
  }).catch(() => {}));
}
/* ---------- "Use without internet": what is kept on the device, saving a whole guide at once, deleting it again ----------
   A guide sets window.offSet = {g: short name, tr: its text function, num: writes a number, and for the button: mb, files: () => site files it only loads when needed, pics: async () => addresses of all still pictures, wheel: 1 = shows type logos, alt: address => a second one to try}
   and puts offBox() where the box belongs (or an element with data-off, which gets the same content). A guide with only {g, tr, num, kept} shows what was kept and the delete button. */
(() => {
  const F = {on:0, n:0, all:0, bad:0, open:0, html:'', miss:null}, O = () => window.offSet, can = () => !!(O() && window.caches && navigator.serviceWorker && navigator.serviceWorker.controller), pack = () => 'pack-' + O().g, stores = () => O().kept || ['pics-1', pack()];
  const list = async () => [...new Set([...await O().pics(), ...(O().wheel ? Array.from({length: 18}, (x, y) => typeLogo(y)) : [])].filter(Boolean))], has = async () => new Set(await caches.has(pack()) ? (await (await caches.open(pack())).keys()).map(r => r.url) : []);
  const kept = async () => { let n = 0, b = 0, p = 0; for (const k of stores()) if (await caches.has(k)) for (const r of await (await caches.open(k)).matchAll()) { const z = +r.headers.get('content-length') || 0; n++; b += z; if (k === pack()) p += z; } return {n, mb:b / 1048576, pk:p / 1048576}; };
  const mbs = x => O().num(x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
  const bar = () => `<div class="offp" role="progressbar" aria-valuemin="0" aria-valuemax="${F.all}" aria-valuenow="${F.n}"><i style="width:${F.all ? 100 * F.n / F.all : 0}%"></i></div><p class="sm">${O().tr('offRun', O().num(F.n), O().num(F.all))}</p>`;
  const paint = h => { F.html = h; document.querySelectorAll('[data-off]').forEach(e => { e.innerHTML = h; }); document.querySelectorAll('.offd,[data-off]').forEach(e => { e.hidden = !h; }); };
  window.offR = async () => {
    if (!can() || F.on) { if (!can()) paint(''); return; }
    const o = O(), t = o.tr, k = await kept(); let h = '';
    if (o.pics) { if (F.miss == null) try { const L = await list(), H = await has(); F.all = L.length; F.miss = L.filter(u => !H.has(u)).length; } catch (e) { F.miss = -1; }
      if (F.on) return; h = F.miss === 0 ? `<p>${t('offOk')}</p>` : `<p class="sm">${t('offP')}</p>${F.bad ? `<p class="sm">⚠️ ${t('offErr')}</p>` : ''}<div class="tb"><button type="button" class="pri" data-ofg="1">📥 ${t('offGo', mbs(Math.max(.1, o.mb - k.pk)))}</button></div>`; }
    else h = `<p class="sm">${t('offC')}</p>`;
    if (k.n > 4) h += `<p class="mu sm">${t('picKeep', o.num(k.n), mbs(k.mb))}</p><div class="tb"><button type="button" class="sm" data-ofx="1">${t('picDel')}</button></div>`; paint(h);
  };
  window.offBox = () => { setTimeout(offR); return `<details class="offd"${F.open ? ' open' : ''}${F.html ? '' : ' hidden'}><summary>📥 ${O().tr('offT')}</summary><div data-off>${F.html}</div></details>`; };
  async function go() {
    if (F.on) return; F.on = 1; F.bad = 0; const o = O(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    try {
      for (const f of [...o.files(), ...(window.NAMES ? [NAMES.url] : [])]) await fetch(f).then(r => r.blob()).catch(() => { F.bad++; });
      const L = await list(), H = await has(), P = await caches.open(pack()), S = await caches.open('pics-1'), Q = L.filter(u => !H.has(u)); F.all = L.length; F.n = L.length - Q.length; let i = 0;
      const show = () => { const x = `${bar()}<div class="tb"><button type="button" class="sm" data-ofs="1">${o.tr('offStop')}</button></div>`; if (document.querySelector('[data-ofs]')) { document.querySelectorAll('.offp').forEach(e => { e.outerHTML = bar().split('<p')[0]; }); document.querySelectorAll('.offp+p').forEach(e => { e.textContent = o.tr('offRun', o.num(F.n), o.num(F.all)); }); F.html = x; } else paint(x); };
      show(); let last = 0; const one = async () => { while (F.on === 1 && F.bad < 6 && i < Q.length) { const u = Q[i++]; try { const get = x => fetch(x, {credentials:'omit'}).then(r => r.ok ? r : Promise.reject()), v = o.alt && o.alt(u); for (let k = 0; ; k++) try { await P.put(u, await get(u).catch(e => v ? get(v) : Promise.reject(e))); break; } catch (e) { if (k > 1 || F.on !== 1) throw e; await new Promise(r => setTimeout(r, 500 + 900 * k)); } await S.delete(u); F.n++; } catch (e) { F.bad++; } if (Date.now() - last > 200) { last = Date.now(); show(); } } };
      await Promise.all([1, 2, 3, 4, 5, 6].map(one)); if (F.on === 1 && !F.bad) { const A = new Set(L); for (const r of await P.keys()) if (!A.has(r.url)) await P.delete(r); }
    } catch (e) { F.bad++; }
    F.on = 0; F.miss = null; offR();
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ofg],[data-ofs],[data-ofx]'); if (!b) return; const d = b.dataset; if (d.ofg) go(); else if (d.ofs) F.on = 2; else Promise.all(stores().map(k => caches.delete(k))).then(() => { F.miss = null; F.bad = 0; offR(); }); });
  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('offd')) { F.open = e.target.open ? 1 : 0; if (F.open) offR(); } }, true);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => O() && offR());
})();
/* The wheel that picks a type for a mono-type run or team (BB2, main games, Champions): typeWheel([{v, n: name, c: colour, y: 0-17 = number of the type}], tr, v => …). Every slice is the same size and the pick is drawn first, the wheel only turns to it */
/* the type logos of Scarlet and Violet (PokéAPI's collection), in the order of the types in every data.json */
window.typeLogo = y => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-ix/scarlet-violet/small/${y + 1}.png`;
/* the logo in front of a type label; the battle screen has the labels without it (little room), there it is on the move buttons (class tym). Without internet only the name stays */
window.typeImg = (y, c) => `<img class="${c || 'tyl'}" src="${typeLogo(y)}" alt=""${c ? '' : ' loading="lazy"'} onerror="this.remove()">`;
/* what a type is good and bad against. A guide says how in window.TYI = {T: its types, n: name of a type, ef: (attack, target) => factor, tb: its label, t: the texts of the chat (i18n-ask.js), no: () => not now} */
window.typeTab = y => {
  const I = window.TYI, R = (k, L) => L.length ? `<p><b>${I.t(k)}:</b> ${L.map(I.tb).join(' ')}</p>` : '', P = (f, b, w, z) => R(b, I.T.filter(x => f(x) > 1.01)) + R(w, I.T.filter(x => f(x) > 0 && f(x) < .99)) + R(z, I.T.filter(x => !f(x)));
  return `<h3>⚔️ ${I.t('tyA')}</h3>${P(x => I.ef(y, x), 'aHits', 'aBad', 'aNil')}<h3>🛡️ ${I.t('tyD')}</h3>${P(x => I.ef(x, y), 'aWeak', 'aRes', 'aImm')}`;
};
/* a tap on a type label shows that; inside of buttons and links the tap belongs to them */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.ty[data-ty]'), I = window.TYI; if (!b || !I || e.defaultPrevented || b.closest('button,a,summary,label') || I.no && I.no()) return;
  let d = b.closest('dialog.tysh'); const y = +b.dataset.ty, h = `<button type="button" class="tyx" aria-label="✖">✖</button><h2>${typeImg(y, 'tyh')}${I.n(y)}</h2>${typeTab(y)}`; if (d) { d.innerHTML = h; d.scrollTop = 0; return; }
  d = document.createElement('dialog'); d.className = 'tysh'; d.innerHTML = h; d.addEventListener('click', e => { if (e.target === d || e.target.closest('.tyx')) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
});
/* a row of type buttons as a filter: L = [[type, name, colour]], cur = the chosen one or -1, all = text of the first button; the guide gets the choice in window.tyrSet */
window.typeRow = (L, cur, all) => `<div class="tyr" role="group"><button type="button" class="sm${cur < 0 ? ' on' : ''}" data-tyr="-1" aria-pressed="${cur < 0}">${all}</button>${L.map(([y, n, c]) => `<button type="button" class="sm${cur === y ? ' on' : ''}" data-tyr="${y}" aria-pressed="${cur === y}" style="border-color:${c}">${typeImg(y, 'tyf')}${n}</button>`).join('')}</div>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tyr]'); if (!b || !window.tyrSet) return; const y = b.classList.contains('on') ? -1 : +b.dataset.tyr; b.parentNode.querySelectorAll('[data-tyr]').forEach(x => { const on = +x.dataset.tyr === y; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); tyrSet(y); });
window.typeWheel = (L, tr, done) => {
  const x = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), n = L.length, a = 360 / n, P = (r, d) => `${(r * Math.sin(d * Math.PI / 180)).toFixed(2)} ${(-r * Math.cos(d * Math.PI / 180)).toFixed(2)}`; if (!n) return;
  if (!document.getElementById('whlc')) { const s = document.createElement('style'); s.id = 'whlc'; s.textContent = '.whl{border:0;border-radius:20px;padding:16px;width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:var(--card,#fff);color:inherit;text-align:center;box-sizing:border-box}.whl::backdrop{background:rgba(0,0,0,.55)}.whl h2{margin:0 0 4px}.whl p{margin:0 0 8px}.whlw{position:relative;width:min(100%,320px,calc(100dvh - 300px));min-width:210px;margin:12px auto 10px}.whlw svg{display:block;width:100%;height:auto}.whl .whlx{position:absolute;right:8px;top:8px;margin:0;padding:0;width:40px;min-height:40px}.whl h2{padding:0 34px}.whlp{position:absolute;left:50%;top:-10px;margin-left:-13px;border:13px solid transparent;border-top:22px solid currentColor;border-bottom:0;z-index:1}.whlr img{width:1.5em;height:1.5em;border-radius:6px;vertical-align:-.35em;margin-right:8px}.whlr{min-height:1.5em;font-size:1.25rem;font-weight:700}.whlb{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}'; document.head.appendChild(s); }
  const d = document.createElement('dialog'); d.className = 'whl'; d.innerHTML = `<button type="button" class="whlx" data-whl="x" aria-label="✖">✖</button><h2>🎡 ${x(tr('whB'))}</h2><p class="mu sm">${x(tr('whP'))}</p><div class="whlw"><i class="whlp" aria-hidden="true"></i><svg viewBox="-152 -152 304 304" aria-hidden="true"><g>${L.map((t, i) => `<path d="M0 0L${P(150, (i - .5) * a)}A150 150 0 ${a > 180 ? 1 : 0} 1 ${P(150, (i + .5) * a)}Z" fill="${/* the logos are little squares: the slice takes exactly their colour */ {14: '#3fd8ff', 16: '#50413f'}[t.y] || x(t.c)}" stroke="#fff" stroke-width="1.5"/>${t.y >= 0 ? `<image href="${typeLogo(t.y)}" transform="rotate(${i * a})" x="-15" y="-138" width="30" height="30" onerror="this.remove()"/>` : ''}<text transform="rotate(${i * a - 90}) translate(${t.y >= 0 ? 106 : 143} 0)" text-anchor="end" dominant-baseline="central" font-size="${t.y >= 0 ? 12 : 13}" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.55)" stroke-width="2.5" paint-order="stroke">${x(t.n)}</text>`).join('')}</g><circle r="22" fill="#fff" stroke="#222" stroke-width="5"/><circle r="7" fill="#222"/></svg></div><p class="whlr" aria-live="polite"></p><div class="whlb"></div>`;
  document.body.appendChild(d); const w = d.querySelector('svg'), r = d.querySelector('.whlr'), bs = d.querySelector('.whlb'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let at = 0, pick = null, busy = 0;
  const btn = (t, k, on) => `<button type="button" data-whl="${k}"${on ? ' class="on"' : ''}>${x(t)}</button>`;
  const idle = () => { bs.innerHTML = btn('🎡 ' + tr('whB'), 'go', 1) ; };
  const go = () => { if (busy) return; busy = 1; const i = Math.floor(Math.random() * n), ms = calm ? 300 : 4200, to = at + (calm ? 0 : 1800) + ((360 - i * a - at) % 360 + 360) % 360 + (Math.random() - .5) * a * .7; r.textContent = '…'; bs.innerHTML = '';
    const A = w.animate([{transform: `rotate(${at}deg)`}, {transform: `rotate(${to}deg)`}], {duration: ms, easing: 'cubic-bezier(.12,.7,.12,1)', fill: 'forwards'}); at = to;
    A.onfinish = () => { busy = 0; pick = L[i]; if (!d.isConnected) return; r.textContent = pick.n + '!'; if (pick.y >= 0) { const m = new Image(); m.alt = ''; m.onload = () => { if (r.textContent === pick.n + '!') r.prepend(m); }; m.src = typeLogo(pick.y); } if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} bs.innerHTML = btn('✓ ' + tr('whY', pick.n), 'ok', 1) + btn('🔁 ' + tr('whA'), 'go'); bs.firstElementChild.focus(); }; };
  d.addEventListener('click', e => { const b = e.target.closest('[data-whl]'), k = b ? b.dataset.whl : e.target === d ? 'x' : ''; if (!k) return; e.stopPropagation(); if (k === 'go') go(); else { d.close(); if (k === 'ok' && pick) done(pick.v); } });
  d.addEventListener('close', () => d.remove()); idle(); d.showModal();
};
/* where the pictures come from, with links: at the bottom of every guide that uses them. tr = the guide's text function, api = also uses PokéAPI's small pictures and Showdown's data,
   two = shows the 2D sprites: the sprite project's condition for using them is this credit with links to its threads */
window.credH = (tr, api, two) => { const a = (u, n) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`; return tr('credP', a('https://www.smogon.com/', 'Smogon / Pokémon Showdown'), a('https://github.com/smogon/sprites', 'github.com/smogon/sprites')) + (api ? ' ' + tr('credD', a('https://pokeapi.co/', 'PokéAPI')) : '') + (two ? ' ' + tr('cred2', 'Smogon Sprite Project', [['Gen 6', 'x-y-sprite-project.3486712'], ['Gen 7', 'sun-moon-sprite-project.3577711'], ['Gen 8–9', 'smogon-sprite-project.3647722']].map(([n, u]) => a(`https://www.smogon.com/forums/threads/${u}/`, n)).join(', '), a('https://pokeapi.co/', 'PokéAPI')) : '') + (window.cryPlay ? ' ' + tr('credC', a('https://github.com/PokeAPI/cries', 'PokéAPI')) : ''); };
/* keyboard on a PC, in battles of every guide: 1-4 = attack, Enter = the button that is suggested ("Do it"). Space = attacking in GO (go-battle.js) */
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const s = document.getElementById('sbt'); if (!s || !s.offsetWidth || !s.classList.contains('fs')) return;
  const b = /^[1-4]$/.test(e.key) ? s.querySelectorAll('.fc .mvb,.gmv')[e.key - 1] : e.key === 'Enter' && e.target === document.body ? s.querySelector('.hwb .on') : null;
  if (b && !b.disabled && b.offsetWidth) { e.preventDefault(); b.click(); }
});
