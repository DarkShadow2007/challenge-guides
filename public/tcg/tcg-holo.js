/* Cards that tilt with your finger, the mouse or the phone itself, and the shine that moves with them. HOLO.on(box, strength): 0 only light, 1 holo, 2 very shiny; HOLO.lv(card) = how shiny a card is */
'use strict';
const HOLO = window.HOLO = (() => {
  let E = null, base = null, x = 0, y = 0, tx = 0, ty = 0, held = false, raf = 0, gyro = false; const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, cl = v => Math.max(-1, Math.min(1, v));
  const put = () => { raf = 0; if (!E || !E.isConnected) { E = null; return; } x += (tx - x) * .22; y += (ty - y) * .22; E.style.setProperty('--hx', x.toFixed(3)); E.style.setProperty('--hy', y.toFixed(3)); E.style.setProperty('--hd', Math.min(1, Math.hypot(x, y)).toFixed(3)); if (Math.abs(tx - x) + Math.abs(ty - y) > .004) raf = requestAnimationFrame(put); };
  const to = (a, b) => { tx = cl(a); ty = cl(b); if (!raf) raf = requestAnimationFrame(put); };
  // the phone's own movement, measured from how it is usually held; only where the browser gives it without a question
  const turn = e => { if (!E || held || e.gamma == null || calm()) return; const land = Math.abs(window.orientation || 0) === 90, a = land ? e.beta : e.gamma, b = land ? e.gamma : e.beta; if (Math.abs(e.beta) > 80 && !land) { base = null; return; } if (!base) base = [a, b]; base[0] += (a - base[0]) * .012; base[1] += (b - base[1]) * .012; to((a - base[0]) / 22, (b - base[1]) / 22); };
  function on(box, l) {
    const k = box && (box.matches('.k') ? box : box.querySelector('.k')); if (!k || k.classList.contains('hol')) return; k.classList.add('hol', 'h' + l); k.insertAdjacentHTML('beforeend', '<i class="hs" aria-hidden="true"></i><i class="hg" aria-hidden="true"></i>'); E = k; x = y = tx = ty = 0; base = null;
    if (!gyro && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') { gyro = true; addEventListener('deviceorientation', turn); }
    // a moment of movement at the start shows that the card can be moved
    if (!calm() && l) { to(-.7, .25); setTimeout(() => { if (E === k && !held) to(.7, -.25); }, 420); setTimeout(() => { if (E === k && !held) to(0, 0); }, 900); }
    let p0 = null, far = false; const at = e => { const r = (box.closest('.bigk,.bxn') || box).getBoundingClientRect(); to(((e.clientX - r.left) / r.width - .5) * 2, -((e.clientY - r.top) / r.height - .5) * 2); }, end = () => { held = false; p0 = null; to(0, 0); };
    box.addEventListener('pointerdown', e => { p0 = [e.clientX, e.clientY]; far = false; held = true; }); box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !p0) return; held = true; if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 9) far = true; if (!p0 || far) at(e); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(n, end); box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('click', e => { if (far) { far = false; e.stopPropagation(); e.preventDefault(); } }, true);  // moving a card is not a tap
  }
  const lv = i => { const r = X().r[X().c[i][3]]; if (G === 'pocket') return /☆☆|✨✨|Crown|\?/.test(r) ? 2 : /◊◊◊◊|☆|✨|Promo/.test(r) ? 1 : 0; return /^(Common|Uncommon|None)$/.test(r) || r === 'Rare' && i >= X().nc ? 0 : /^(Rare|Rare Holo|Promo|Double rare|Classic|Trainer Gallery)/.test(r) ? 1 : 2; };
  // the big card in the viewer
  new MutationObserver(() => { const b = document.querySelector('#dlg .bigk'), k = b && b.querySelector('[data-i]'); if (b && k && !b.dataset.h) { b.dataset.h = 1; on(b, lv(+k.dataset.i)); } }).observe(document.querySelector('#dlg'), {childList: true});
  return {on, lv, state: () => [x, y, tx, ty]};
})();
