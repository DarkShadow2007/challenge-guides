/* "What's in your pictures?": asks whose team the pictures show and in which game. Used by 📷 on the home menu (index.html) and by the Android app for pictures from the share menu (app.js).
   PICB.ask(title, film) -> {k: foe | team | party | box, g: game} or null when closed; PICB.url(k, g) = the guide's address. Texts: i18n-app.js */
window.PICB = (() => {
  const D = document, BASE = D.currentScript.src.replace(/picb\.js.*$/, ''), L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'];
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), lang = () => D.documentElement.lang || 'en', pick = (T, k) => { const r = (T || {})[k]; return r ? r[Math.max(0, L12.indexOf(lang()))] : k; }, t = k => pick(window.APPT, k);
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const load = f => new Promise(r => { const s = D.createElement('script'); s.src = BASE + f; s.onload = s.onerror = r; D.head.append(s); });
  /* a window from the bottom; f gets data-app of what was tapped, '' = closed */
  let dl = null, F = null;
  const close = k => { const f = F; F = null; if (dl.open) dl.close(); if (f) f(k); };
  function sheet(h, f) {
    if (!dl) { dl = D.createElement('dialog'); dl.className = 'lklook lkapp'; dl.tabIndex = -1; dl.autofocus = true; D.body.append(dl); dl.addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (b) close(b.dataset.app); }); dl.addEventListener('cancel', e => { e.preventDefault(); close(''); }); }
    F = f; dl.lang = lang(); dl.innerHTML = h; if (!dl.open) dl.showModal(); return dl;
  }
  const row = (k, i, n, s) => `<button type="button" class="lkmi" data-app="${k}"><i aria-hidden="true">${i}</i><span>${E(n)}${s ? `<small style="display:block;font-weight:400;color:var(--mu)">${E(s)}</small>` : ''}</span></button>`, head = x => `<div class="lkmh"><b>${E(x)}</b><button type="button" class="lkx" data-app="" aria-label="${E(pick(window.LOOKT, 'x'))}">✕</button></div>`;
  const need = async () => { if (!window.MGL) await load('main/list.js'); if (!window.APPT) await load('i18n-app.js'); }, ALL = () => [{id: 'bb2', g: 5}, ...window.MGL.filter(x => x.u)];
  /* the list of games, with the one played last chosen */
  const lastG = G => { const last = get('home:last'), l = last && String(last.g || '').replace(/^mg-/, ''); return [l, get('app:g')].find(x => x && G.some(q => q.id === x)); };
  const sel = (G, id = lastG(G) || G[0].id) => `<h3><label for="cgag">${E(t('sG'))}</label></h3><select id="cgag" style="width:100%;min-height:48px;font:inherit;border-radius:12px;padding:8px 12px;border:1px solid var(--bd);background:var(--card);color:inherit">${G.slice().reverse().map(x => `<option value="${x.id}"${x.id === id ? ' selected' : ''}>${E(x.id === 'bb2' ? 'Boundless Black 2' : window.mgFull(x.id, lang()))}</option>`).join('')}</select>`;
  async function ask(title, film) {
    await need();
    /* games up to Generation 5 have their boxes in the save file, which is exact: photos only for the party */
    const G = ALL().filter(x => !film || x.g > 5), old = id => (G.find(x => x.id === id) || {}).g <= 5, id = lastG(G) || G[G.length - 1].id;
    return new Promise(r => {
      const d = sheet(head(t(title)) + (film ? '' : `<h3>Pokémon Champions</h3>${row('foe', '⚔️', t('s1'))}${row('team', '🧩', t('s2'))}`) + sel(G, id) + `${film ? '' : row('party', '🎮', t('s3'))}${row('box', '📦', t('s4'))}`,
        k => { const g = d.querySelector('#cgag').value; if (k === 'party' || k === 'box') try { localStorage.setItem('app:g', JSON.stringify(g)); } catch (e) {} r(k ? {k, g} : null); });
      const s = d.querySelector('#cgag'), b = d.querySelector('[data-app=box]'), f = () => { b.hidden = old(s.value); }; s.addEventListener('change', f); f();
    });
  }
  const url = (k, g) => new URL(k === 'foe' || k === 'team' ? 'champions/' : g === 'bb2' ? 'bb2/' : 'main/play/?g=' + g, BASE);
  return {ask, games: async () => (await need(), ALL()), sel, url, sheet, row, head, close, get dl() { return dl; }};
})();
