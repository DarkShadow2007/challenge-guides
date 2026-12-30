/* The commentator: talks along during practice battles, with the chat's voice (ask.js). Off until somebody switches it on; never against another person.
   ev(key, names, rank): key = a line of i18n-ask.js (k…). While one line is spoken only the most important next one waits, and it is dropped when it is too old. */
window.CAST = (() => {
  let on = 0, till = 0, nx = null, T0 = 0, lw = '', lk = '', lt = 0; try { on = localStorage.getItem('cast') === '1' ? 1 : 0; } catch (e) {}
  const A = () => window.ASK && ASK.on ? ASK : null, lang = () => document.documentElement.lang || 'en', can = () => !!(A() && A().voice.can(lang()));
  const free = () => !document.hidden && !A().up && !(window.TUT && TUT.on);
  const go = () => {
    const q = nx; nx = null; if (!q || !on || !free() || Date.now() - q.at > 3500) return; const V = A().t(q.k, ...q.a).split('~'); let x = V[Math.floor(Math.random() * V.length)]; if (x === lw && V.length > 1) x = V[(V.indexOf(x) + 1) % V.length]; lw = x;
    const me = till = Date.now() + 9000; A().voice.say(x, lang(), () => { if (till === me) { till = 0; setTimeout(go, 250); } }, 1);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-cast]'); if (!b) return; e.preventDefault(); e.stopPropagation(); on = +b.dataset.cast; try { localStorage.setItem('cast', String(on)); } catch (x) {}
    const w = b.parentNode; w.querySelectorAll('[data-cast]').forEach(y => { const z = +y.dataset.cast === on; y.classList.toggle('on', z); y.setAttribute('aria-pressed', z); }); const o = w.parentNode.querySelector('.castn'); if (o) o.remove(); nx = null; if (!A()) return;
    if (!on) { if (till) A().voice.stop(); till = 0; return; } if (!can()) return w.insertAdjacentHTML('afterend', `<p class="mu sm castn" role="status">${A().E(A().t('kNo'))}</p>`); if (window.TUT && TUT.on) return; A().voice.wake(); till = Date.now() + 5000; A().voice.say(A().t('kHi'), lang(), () => { till = 0; }, 1);
  }, true);
  /* phones let sound start only after a tap */
  document.addEventListener('pointerdown', () => { if (on && T0 && Date.now() - T0 < 3e5 && can()) A().voice.wake(); }, {capture: true, passive: true});
  return {get on() { return !!on && !!A(); },
    ev(k, a = [], r = 1) { if (!on || !can()) return; T0 = Date.now(); /* not the same news twice in a row */ if (a.length && r < 4) { const z = k + a; if (z === lk && T0 - lt < 4e4) return; lk = z; lt = T0; } if (nx && nx.r > r && T0 - nx.at < 3500) return; nx = {k, a, r, at: T0}; if (Date.now() > till) go(); },
    /* the battle was left */ off() { nx = null; if (till && A()) A().voice.stop(); till = 0; }, lab: () => A() ? '🎙️ ' + A().E(A().t('kL')) : '',
    btns: (cls, off = A().E(A().t('kN')), yes = A().E(A().t('kY'))) => [[0, off], [1, yes]].map(([v, l]) => `<button type="button" data-cast="${v}" class="${cls || ''}${on === v ? ' on' : ''}" aria-pressed="${on === v}">${l}</button>`).join('')};
})();
