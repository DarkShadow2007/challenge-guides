/* The real game icons, for the home menu and the top of each guide. u = picture address (or a function), c = its look, e = emoji shown if it can't load.
   Boundless Black 2: the game's own icon, read from the user's ROM on this device (engine/rom.js); without a ROM, Black Kyurem */
window.GICON = {
  bb2: {u: () => { let x = ''; try { x = localStorage.getItem('home:ic-bb2'); } catch (e) {} return x || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10022.png'; }, e: '🖤'},
  ch: {u: 'https://play-lh.googleusercontent.com/CpBUPy9eZPB-lVJzVtVtwE6IPvNbr6hvxwcLDkcw4_LXJd6HYh0nBl37AwjZOWB4IecEM3PcPoYcvd-T6JYldz4=s192', e: '🏆'},
  real: {u: 'https://tcg.pokemon.com/assets/img/global/tcg-card-back-2x.jpg', c: 'cb', e: '🃏'},
  pocket: {u: 'https://play-lh.googleusercontent.com/p_05nasYCOpKzbj4n-j6qFrWRu5mb4oBFiulf9kc-SdLssRKbIqIt8u-XkI2R07vfHh0KE_Vr4L8R0l7c3JTWw=s192', e: '📱'}
};
window.gicon = id => { const g = window.GICON[id]; if (!g) return ''; const u = typeof g.u === 'function' ? g.u() : g.u; return `<img class="gi${/^data:/.test(u) ? ' px' : /PokeAPI/.test(u) ? ' pk' : g.c ? ' ' + g.c : ''}" src="${u.replace(/"/g, '&quot;')}" alt="" referrerpolicy="no-referrer" data-e="${g.e}">`; };
addEventListener('error', e => { const x = e.target; if (x && x.classList && x.classList.contains('gi')) x.replaceWith(x.dataset.e); }, true);
/* every <i data-gi="id"> already on the page gets its icon */
document.querySelectorAll('[data-gi]').forEach(x => { x.innerHTML = window.gicon(x.dataset.gi); });
/* Your team as a row of small pictures: "My team" on a guide's start page and the "Continue" bar of the home menu. The same for every game: a new ROM hack or main game only calls teamRow() on its start page and teamKeep() when the team can have changed.
   T = [{u: [picture addresses, best first], n: name, a, b: the two type colours}]; without a picture (or if none loads) a badge in the type colours with the first letters */
window.teamTok = m => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stop-color="${m.a || '#777'}"/><stop offset=".5" stop-color="${m.b || m.a || '#777'}"/></linearGradient></defs><circle cx="32" cy="32" r="27" fill="url(#g)"/><text x="32" y="40" text-anchor="middle" font-family="system-ui,sans-serif" font-size="23" font-weight="700" fill="#fff" stroke="#000" stroke-opacity=".55" stroke-width="4" paint-order="stroke">${[...String(m.n || '?')].slice(0, 2).join('').replace(/[<>&]/g, '')}</text></svg>`);
window.teamErr = i => { const L = (i.dataset.f || '').split(' ').filter(Boolean), u = L.shift(); i.dataset.f = L.join(' '); if (u) { i.classList.remove('px'); i.src = u; } else i.remove(); };
const TPOK = /^(https:\/\/raw\.githubusercontent\.com\/[\w.\/-]+|data:image\/png;base64,[\w+\/=]+|data:image\/svg\+xml,[\w%.~!*()-]+)$/;
const teamImg = L => { L = [].concat(L).filter(u => TPOK.test(u)); return L.length ? `<img${/^data:image\/png/.test(L[0]) ? ' class="px"' : ''} src="${L[0]}" data-f="${L.slice(1).join(' ')}" alt="" width="64" height="64" onerror="teamErr(this)">` : ''; };
const teamList = T => T.slice(0, 6).map(m => [].concat(m.u || []).filter(Boolean).concat(teamTok(m)));
/* start page row; title and side are plain text, at = the button's data-… attribute */
window.teamRow = (T, title, side, at) => { const x = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); return T.length ? `<button type="button" class="lkm" ${at}><span><b>🧩 ${x(title)}</b><small>${x(side)}</small></span><span class="lkp6" aria-hidden="true">${teamList(T).map(teamImg).join('')}${'<i></i>'.repeat(Math.max(0, 6 - T.length))}</span></button>` : ''; };
/* writes the team down for the home menu (id = the game's id in GAMES), stays on this device */
window.teamKeep = (id, T) => { try { const k = 'home:pk-' + id; if (T.length) localStorage.setItem(k, JSON.stringify(teamList(T))); else localStorage.removeItem(k); } catch (e) {} };
window.teamBar = id => { let L = null; try { L = JSON.parse(localStorage.getItem('home:pk-' + id)); } catch (e) {} const h = Array.isArray(L) ? L.slice(0, 6).map(teamImg).join('') : ''; return h && `<span class="pk6" aria-hidden="true">${h}</span>`; };
/* The big Pokémon on a Pokédex card, the same for every guide: a moving model with a shiny switch and a view from behind.
   The guide says how: window.bigPic(k, shiny, back) = the <img class="bmi"> (what fills it in is up to the guide), window.bigBack(k) = is there a back view. x = small text next to the buttons */
window.bigMon = (k, m, t, x) => `<div class="bigm" data-k="${k}" data-tok="${teamTok(m)}" style="--a:${m.a};--b:${m.b || m.a}"><div class="bms">${bigPic(k, 0, 0)}</div><div class="bmb"><button type="button" class="sm" data-bm="sh" aria-pressed="false">✨ ${t.sh}</button><button type="button" class="sm" data-bm="bk" aria-pressed="false"${bigBack(k) ? '' : ' hidden'}>🔄 ${t.bk}</button>${x ? `<small class="mu">${x}</small>` : ''}</div></div>`;
/* draws the pictures again, for one card or (after a change in the settings) for all */
window.bigR = el => (el ? [el] : document.querySelectorAll('.bigm')).forEach(d => { const k = d.dataset.k, s = d.querySelector('[data-bm="sh"]'), b = d.querySelector('[data-bm="bk"]'), on = x => x.getAttribute('aria-pressed') === 'true'; b.hidden = !bigBack(k); d.querySelector('.bms').innerHTML = bigPic(k, on(s) ? 1 : 0, !b.hidden && on(b) ? 1 : 0); });
/* nothing could be loaded: the badge in the type colours */
window.bigGone = i => { const d = i.closest('.bigm'); if (d) d.querySelector('.bms').innerHTML = `<img class="bmi in" src="${d.dataset.tok}" alt="" width="96" height="96">`; return !!d; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bm]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); bigR(b.closest('.bigm')); });
/* as big as fits, but at most 1.7 times its own size, so small models stay sharp and small Pokémon stay smaller */
document.addEventListener('load', e => { const i = e.target; if (!i.classList || !i.classList.contains('bmi')) return; const s = i.parentNode, w = i.naturalWidth, h = i.naturalHeight, f = Math.min(1.7, (s.clientWidth - 24) / w, (s.clientHeight - 22) / h); if (w && !i.classList.contains('px')) { i.style.width = Math.round(w * f) + 'px'; i.style.height = Math.round(h * f) + 'px'; } i.classList.add('in'); const p = s.querySelector('.bmw'); if (p) p.remove(); }, true);
/* Pictures you have seen stay on the device (../sw.js), and the pages open without internet. Not in automated tests, which replace files on the way */
if ('serviceWorker' in navigator && !navigator.webdriver && /^https?:$/.test(location.protocol)) {
  const first = !navigator.serviceWorker.controller, sw = new URL('sw.js', document.currentScript.src);
  addEventListener('load', () => navigator.serviceWorker.register(sw).then(() => navigator.serviceWorker.ready).then(r => {
    /* first visit: what was loaded before the helper was ready */
    if (first) setTimeout(() => r.active && r.active.postMessage({keep:[location.origin + location.pathname, ...new Set(performance.getEntriesByType('resource').map(x => x.name))]}), 3000);
  }).catch(() => {}));
}
/* how much is kept: {n: pictures, mb}, and throwing it away */
window.picKept = async () => { try { if (!window.caches || !(await caches.has('pics-1'))) return null; const c = await caches.open('pics-1'), L = await c.matchAll(); return {n:L.length, mb:L.reduce((a, r) => a + (+r.headers.get('content-length') || 0), 0) / 1048576}; } catch (e) { return null; } };
window.picDrop = () => caches.delete('pics-1').catch(() => {});
