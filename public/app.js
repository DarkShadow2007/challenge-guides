/* The website's side of the Android app (tools/app). look.js loads this file only inside the app, where window.CGA is the app itself (list of what it can do: class Bridge in MainActivity.java).
   Sharing and saving files, which pages shown inside an app can't do; pictures sent to the app from the share menu; the save file; the back button; colours of the bars.
   A guide that can read pictures says so in window.SHAREIN = {foe | team | party | box: files => …}; address #app=foe opens it with the shared pictures. */
window.CGAPP = (() => {
  const D = document, S0 = D.currentScript.src, BASE = S0.replace(/app\.js.*$/, ''), A = window.CGA, SM = !!A.small /* = the small window over the game, see float.js */, L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'];
  const V = 7; /* newest version of the app */
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), lang = () => D.documentElement.lang || 'en', t = k => { const r = (window.APPT || {})[k]; return r ? r[Math.max(0, L12.indexOf(lang()))] : k; };
  const un64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const en64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };

  /* ---------- files out of the page ---------- */
  async function hand(f, name) { const id = A.fileNew(name || f.name || 'file'); for (let i = 0; i < f.size || !i; i += 750000) { if (!A.fileAdd(id, en64(new Uint8Array(await f.slice(i, i + 750000).arrayBuffer())))) throw new Error('file'); await new Promise(r => setTimeout(r)); } return id; }
  navigator.canShare = d => !!d && (!d.files || d.files.length > 0) && !!(d.files || d.text || d.url || d.title);
  navigator.share = async d => { const F = d.files || [], ids = []; for (const f of F) ids.push(await hand(f)); A.share(ids.join(','), [d.text, d.url].filter(Boolean).join('\n') || (F.length ? '' : d.title || '')); };
  const keep = async a => { const b = await (await fetch(a.href)).blob(); A.fileKeep(await hand(b, a.download || 'file')); }, own = a => a.hasAttribute('download') && /^(blob|data):/.test(a.href), click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (own(this)) keep(this).catch(e => console.warn(e)); else click.call(this); };
  D.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[download]'); if (a && own(a)) { e.preventDefault(); keep(a).catch(x => console.warn(x)); } });
  let tm = 0; const note = x => { let n = D.getElementById('cgan'); if (!n) { n = D.createElement('div'); n.id = 'cgan'; n.setAttribute('role', 'status'); n.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99;background:var(--tx);color:var(--bg);padding:10px 18px;border-radius:99px;font-weight:700'; D.body.append(n); } n.textContent = x; n.hidden = false; clearTimeout(tm); tm = setTimeout(() => { n.hidden = true; }, 2500); };

  /* ---------- the save file ----------
     looks like the file handle of a browser, so engine/save-auto.js needs no second way */
  let pk = null;
  const handle = u => { const st = () => { const s = A.svStat(u); if (!s) throw Object.assign(new Error('gone'), {name: 'NotFoundError'}); return JSON.parse(s); };
    return {app: u, name: (() => { try { return st().n; } catch (e) { return ''; } })(), queryPermission: async () => 'granted', requestPermission: async () => 'granted', when: () => st().t, getFile: async () => { const s = st(), b = A.svRead(u); if (!b) throw Object.assign(new Error('gone'), {name: 'NotFoundError'}); return new File([un64(b)], s.n, {lastModified: s.t}); }}; };
  const pick = () => new Promise(r => { pk = r; A.pick(); }), picked = u => { const f = pk; pk = null; if (f) f(u ? handle(u) : null); };

  /* ---------- pictures sent to the app ---------- */
  const load = f => new Promise(r => { const s = D.createElement('script'); s.src = BASE + f; s.onload = s.onerror = r; D.head.append(s); }), need = () => window.PICB ? Promise.resolve() : load('picb.js');
  async function shared() {
    const F = JSON.parse(A.shared()); if (!F.length || !D.body) return; await need(); const r = await PICB.ask('sT', F.every(x => /^video/.test(x.t))); if (!r) { A.sharedDone(); return; }
    const u = PICB.url(r.k, r.g); if (u.pathname === location.pathname && (r.k === 'foe' || r.k === 'team' || u.search === location.search)) { location.hash = 'app=' + r.k; take(); } else location.href = u.href + '#app=' + r.k;
  }
  /* the guide is open: hand the pictures over as soon as it can take them */
  let busy = 0;
  async function take() {
    const m = /^#app=(foe|team|party|box)$/.exec(location.hash); if (!m || busy) return false; busy = 1; history.replaceState(history.state, '', location.pathname + location.search);
    try {
      const L = JSON.parse(A.shared()), F = []; for (let i = 0; i < L.length; i++) { const P = []; for (let o = 0; o < L[i].s; o += 1 << 20) { P.push(un64(A.read(i, o, 1 << 20))); await new Promise(r => setTimeout(r)); } F.push(new File(P, 'shared-' + i + '.' + (L[i].t.split('/')[1] || 'jpg').replace('jpeg', 'jpg'), {type: L[i].t})); }
      A.sharedDone(); for (let n = 0; n < 240 && !(D.body.classList.contains('ready') && window.SHAREIN && window.SHAREIN[m[1]]); n++) await new Promise(r => setTimeout(r, 125)); if (F.length && window.SHAREIN && window.SHAREIN[m[1]]) window.SHAREIN[m[1]](F);
    } finally { busy = 0; } return true;
  }
  addEventListener('hashchange', take);

  /* ---------- the back button closes what is open first ---------- */
  function back() {
    const O = [...D.querySelectorAll('dialog[open]')].pop(); if (O) { if (window.PICB && O === PICB.dl) PICB.close(''); else O.close(); return true; }
    const seen = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0, M = [...D.querySelectorAll('[aria-modal="true"]')].filter(seen).pop(); if (!M) return false;
    M.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true})); return !M.isConnected || !seen(M);
  }

  /* ---------- the bars at the top and bottom get the colour of the page ---------- */
  function bar() { if (SM) return; const d = D.documentElement.dataset.theme === 'dark', c = (getComputedStyle(D.body).backgroundColor.match(/[\d.]+/g) || []).map(Number); if (c.length === 3 || c[3]) A.bar(c[0] << 16 | c[1] << 8 | c[2], d); }
  /* ---------- the ⚔️ button over the game (FloatButton.java) ----------
     float() = switch it on or off; the answer of Android comes to floated */
  const here = () => { try { return !!(window.PICASK && G.storage && BOSS.length && G.id !== 'champions'); } catch (e) { return false; } };
  async function float() {
    await need(); const {sheet, head, row} = PICB, p = (...k) => k.map(x => `<p>${E(t(x))}</p>`).join('');
    if (A.floats()) { sheet(head('⚔️ ' + t('flT')) + p('flOk') + (lvG() ? row('live', '👁', t('lvT')) + `<p class="mu">${E(t('lvP'))}</p>` : '') + row('tour', '🎓', t('fxH')) + row('off', '⏹️', t('flOff')), k => { if (k === 'tour') tour(); else if (k === 'live') A.liveGo(); else if (k) A.floatOff(); }); return; }
    const L = here() ? null : await PICB.games(), d = sheet(head('⚔️ ' + t('flT')) + p('flP') + `<p id="cgas">${E(t(lvG() ? 'flS2' : 'flS'))}</p>` + (L ? PICB.sel(L) : '') + `<p><b>${E(t('flA'))}</b></p><p>1. ${E(t('flA1'))}</p><p>2. ${E(t('flA2'))}</p>` + row('y', '✅', t('flGo')) + row('tour', '🎓', t('fxH')),
      k => { if (!k) return; if (k === 'tour') return tour(); let u = location.href.split('#')[0]; if (L) { const g = d.querySelector('#cgag').value; put('app:g', g); u = PICB.url('party', g).href; } FU = u; A.floatOn(u); }), q = L && d.querySelector('#cgag'); if (q) { const f = () => { d.querySelector('#cgas').textContent = t(lvG(PICB.url('party', q.value).href) ? 'flS2' : 'flS'); }; q.addEventListener('change', f); f(); }
  }
  /* its tutorial is on the page of the app, with a drawn phone */
  const tour = () => { try { sessionStorage.setItem('tut-go', JSON.stringify(['st', Date.now(), 'app'])); } catch (e) {} location.href = BASE + 'app/'; };
  /* Live (float.js) reads the DS games of Unova so far, and Boundless Black 2 */
  const lvG = u => !!A.liveGo && (u ? /\/bb2\/|[?&]g=(black|white)/.test(u) : here() ? G.id === 'bb2' || G.gen === 5 : /bb2|black|white/.test(get('app:g') || ''));
  let FU = '';
  async function floated(s) {
    dispatchEvent(new Event('cgfloat')); if (s === 'off') return; await need(); const {sheet, head, row} = PICB, ag = row('y', '🔄', t('flAg')), f = k => { if (k === 'i') A.info(); else if (k && FU) A.floatOn(FU); };
    if (s === 'ok') sheet(head('✅ ' + t('flR')) + `<p>${E(t('flOk'))}</p>` + (lvG(FU) ? `<p><b>👁 ${E(t('lvT'))}</b><br>${E(t('lvP'))}</p>` : '') + (A.pops() ? `<p class="mu">${E(t('flXm'))}</p>` + row('p', '⚙️', t('flXb')) : ''), k => { if (k) A.perms(); });
    else if (s === 'no') sheet(head(t('flNo')) + `<p>${E(t('flNoP'))}</p>` + row('i', '⚙️', t('flI')) + ag, f);
    else sheet(head('⚔️ ' + t('flT')) + `<p>${E(t(s === 'x' ? 'flX' : 'flE'))}</p>` + ag, f);
  }
  D.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-float]')) float(); });
  /* the page in the app and the one in the small window keep their progress at the same place: what the other one changed is read again, never in the middle of a battle */
  let old = 0; const again = () => { if (old && !D.hidden && !(window.ASKB && ASKB.on())) location.reload(); };
  addEventListener('storage', e => { let g = ''; try { g = G.storage; } catch (x) {} if (!g || !e.key || !e.key.startsWith(g) || !/^(mine|box|beat|stage|runs?|run@.*|myt|lang)$/.test(e.key.slice(g.length))) return; if (SM) { if (window.FLO) FLO.stale(); } else old = 1; });
  D.addEventListener('visibilitychange', again);

  function start() {
    if (SM) { load('float.js'); return; }
    bar(); new MutationObserver(() => setTimeout(bar, 30)).observe(D.documentElement, {attributes: true, attributeFilter: ['data-theme', 'data-acc', 'data-g']});
    take().then(async x => { if (x) return; await need(); const {sheet, head, row} = PICB; if (A.shared() !== '[]') { shared(); return; } const me = get('app') || {};
      if (A.v() < V && me.up !== V) { put('app', {...me, v: A.v(), up: V}); sheet(head(t('up')) + row('y', '⬇️', t('dl')), k => { if (k) location.href = BASE + 'app/'; }); return; }
      /* first start: did they use the website before? */
      if (!me.v && !/\/app\/$/.test(location.pathname)) { put('app', {v: A.v()}); if (!get('home:last')) sheet(head(t('w1')) + `<p>${E(t('w1P'))}</p>${row('y', '📲', t('w1Y'))}${row('', '✨', t('w1N'))}`, k => { if (k) location.href = BASE + 'app/'; }); } });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
  return {/* the line for a guide's ☰ menu, 0 with an older app */ floatI: () => A.floatOn ? ['⚔️', t('flT'), 'data-float="1"'] : 0, float, floated, shared, picked, pick, handle, back, stored: ok => { if (ok) note('✓ ' + t('kp')); }};
})();
