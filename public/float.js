/* The small window over the game (Android app, tools/app/…/FloatButton.java). app.js loads this file only there: the guide's own page runs in it as always, hidden, and this file shows the answer on top.
   A tap on the 📷 button = FLO.shot(): fetches the picture of the screen from the app, lets the guide read it (photo.js) and shows who does well in the next big battle.
   What a guide can do is in window.FLOP = {read(file, tell) -> {n: Pokémon found, ok: sure enough to be used, h}, mine(tell) -> {h, q}}, bb2/engine/ask.js. Questions go to the chat's engine (ask.js). Texts: fl… in i18n-app.js */
window.FLO = (() => {
  const D = document, A = window.CGA, L12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), t = k => { const r = (window.APPT || {})[k] || (window.LOOKT || {})[k]; return r ? r[Math.max(0, L12.indexOf(D.documentElement.lang || 'en'))] : k; };
  /* windows of the page (news, tutorial) would lie on top of everything */
  HTMLDialogElement.prototype.showModal = function () {};
  const css = D.createElement('style'); css.textContent = 'html,html.flo body{background:var(--card)!important;overflow:hidden!important}html.flo body>:not(#flo){display:none!important}#flo{position:fixed;inset:0;display:flex;flex-direction:column;background:var(--card);color:var(--tx);font-size:15px;line-height:1.4}#flo .flh{display:flex;align-items:center;gap:2px;padding:2px 4px 2px 14px;border-bottom:1px solid var(--bd)}#flo .flh b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#flo .flh button{flex:none;width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.05rem}#flo .flb{overflow-y:auto;overscroll-behavior:contain;padding:10px 14px 12px}#flo .aska{all:unset;display:block;overflow-wrap:anywhere}#flo .askm>*{min-height:34px;pointer-events:none}#flo .askm img{width:28px;height:28px}#flo .askt img{max-height:44px;max-width:44px}#flo .askg>:not([data-fl]){display:none}#flo .fl6{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#flo .fl6>*{padding:2px 6px 2px 3px;gap:4px;border-radius:11px}#flo .fl6>*>span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.77rem}#flo .fl6 small{display:block;font-size:.82rem}#flo .low{border-color:#e0862c}#flo .aska>:last-child{margin-bottom:0}#flo .askt{margin:10px 0 8px}#flo .aska p{margin:0 0 7px}#flo .aska h3{font-size:1rem;margin:0}#flo details{margin:0 0 8px}';
  D.head.append(css);
  let el = null, body, no = 0, up = 0, stale = 0, tm = 0;
  const fit = () => { if (el) A.tall(Math.ceil(el.firstChild.offsetHeight + body.firstChild.offsetHeight + 24)); };
  const set = (h, top) => { body.innerHTML = `<div class="aska">${h}</div>`; if (top) body.scrollTop = 0; fit(); body.querySelectorAll('img').forEach(i => i.addEventListener('load', fit)); };
  const busy = s => set(`<p>⏳ ${E(s)}</p>`), go = L => ASK.go(L.map(([k, x, two]) => `<button type="button" data-fl="${k}"${two ? ' class="two"' : ''}>${E(x)}</button>`));
  const name = () => { try { return G.name; } catch (e) { return D.title; } };
  const head = () => { const s = window.ASK && ASK.voice && ASK.voice.can(D.documentElement.lang || 'en'); el.firstChild.innerHTML = `<b>${E(name())}</b>${s ? `<button type="button" data-fl="say" aria-pressed="${ASK.loud}" aria-label="${E(ASK.t('say'))}">${ASK.loud ? '🔊' : '🔈'}</button>` : ''}<button type="button" data-fl="flip" aria-label="${E(t('flMv'))}">⇅</button><button type="button" data-fl="x" aria-label="${E(t('x'))}">✕</button>`; };
  function ui() { el = D.createElement('div'); el.id = 'flo'; el.innerHTML = '<div class="flh"></div><div class="flb" aria-live="polite"></div>'; body = el.lastChild; D.body.append(el); D.documentElement.classList.add('flo'); head(); busy(t('flL')); A.ready(); addEventListener('resize', fit); }
  const there = async () => { for (let i = 0; i < 480 && !(D.body.classList.contains('ready') && window.FLOP && window.ASK && ASK.on); i++) await new Promise(r => setTimeout(r, 125)); };
  const un64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const show = (r, me, top) => { if (me !== no) return; set(r.h + (r.q && r.q.length ? ASK.chips(r.q.slice(0, 4)) : ''), top); };

  async function shot() {
    up = 1; if (stale) { location.reload(); return; }/* the app keeps the picture until it was fetched */
    const me = ++no; busy(t('flB')); const P = []; for (let o = 0, s; s = A.shot(o, 1 << 20); o += 1 << 20) P.push(un64(s)); A.shotDone(); await there(); head(); if (me !== no) return;
    if (!P.length) { set(`<p>${E(t('flE'))}</p>` + go([['again', '📷 ' + t('flAg')]])); return; }
    try {
      const r = await FLOP.read(new File(P, 'screen.png', {type: 'image/png'}), s => { if (me === no) busy(s); }); if (me !== no) return;
      if (!r.n) { const x = {h: `<p>${E(t('flN'))}</p>`, q: ASK._chips()}; show(x, me, 1); ASK.tell(x.h); return; }
      if (!r.ok) { set(r.h + `<p>${E(t('flQ'))}</p>` + go([['app', t('flOpen')], ['mine', t('flUse'), 1]]), 1); return; }
      await mine(me);
    } catch (e) { console.warn(e); set(`<p>${E(ASK.t('none'))}</p>` + go([['again', '📷 ' + t('flAg')]])); }
  }
  /* Android wants to be asked again, but the phone doesn't let the button open the question (Xiaomi and others) */
  const locked = () => { ++no; up = 1; set(`<p>${E(t('flK'))}</p>`, 1); };
  async function mine(me) { let first = 1; const r = await FLOP.mine(x => { if (x) { show(x, me, first); first = 0; } return me === no; }); show(r, me, first); if (me === no) ASK.tell(r.h); }
  async function ask(q, sub) { const me = ++no; set(`<p><b>${E(q)}</b></p><p>⏳ <span class="fw">${E(ASK.t('think'))}</span></p>`, 1); await new Promise(r => setTimeout(r, 30)); const h = await ASK.reply(q, sub); if (me !== no) return; set(`<p><b>${E(q)}</b></p>` + h, 1); ASK.tell(h); }
  const hush = () => { up = 0; if (window.ASK && ASK.voice) ASK.voice.stop(); };

  /* the page behind it must not react to these buttons */
  addEventListener('click', e => {
    const b = el && e.target.closest && e.target.closest('#flo button,#flo a'); if (!b) return; const d = b.dataset, k = d.fl;
    if (k == null && !d.ask && !d.asks) { if (b.tagName === 'BUTTON') { e.stopPropagation(); e.preventDefault(); } return; } e.stopPropagation(); e.preventDefault();
    if (d.asks) ask(b.textContent, d.asks); else if (d.ask) ask(d.ask); else if (k === 'x') { hush(); A.close(); } else if (k === 'flip') A.flip(); else if (k === 'again') A.again(); else if (k === 'say') { ASK.loud = !ASK.loud; if (!ASK.loud) ASK.voice.stop(); else ASK.voice.wake(); head(); } else if (k === 'app') A.open(location.href.split('#')[0] + '#pic=party'); else if (k === 'mine') { const me = ++no; FLOP.keep(); mine(me); }
  }, true);
  addEventListener('toggle', () => fit(), true);
  /* changed in the app meanwhile: load again while nobody is looking */
  const again = () => { stale = 1; clearTimeout(tm); tm = setTimeout(() => { if (!up) location.reload(); }, 5000); };
  if (D.body) ui(); else D.addEventListener('DOMContentLoaded', ui);
  return {shot, locked, hush, stale: again, wait: s => { const x = body && body.querySelector('.fw'); if (x) x.textContent = s; }};
})();
