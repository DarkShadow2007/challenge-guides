'use strict';
/* The practice phone on the page of the Android app (window.FXD): a drawn battle with the ⚔️ button on top, for trying it out and for its tutorial (K.app in tour.js). Nothing here looks at a screen or listens: the answers are fixed texts.
   s = what the reader has done so far (tap, held, off), the tutorial waits for it */
window.FXD = (() => {
  const S0 = () => ({x: 74, y: 52, w: 0, cap: '', so: 0, tap: 0, held: 0, off: 0, mic: 0, ov: 0}); let s = S0(), TM = 0, el = null, T = k => k, E = x => x, IC = '';
  const SW = 'M0-31 4.2-25V10H-4.2V-25z';
  /* two made-up creatures, no Pokémon */
  const art = `<svg class="fxa" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#9fd3ff" d="M0 0h300v300H0z"/><circle cx="250" cy="40" r="20" fill="#ffe28a"/><path fill="#7ecb74" d="M0 120q80-34 160-8t140-10v198H0z"/><path fill="#5fb35c" d="M0 190q120-34 300 4v106H0z"/><ellipse cx="222" cy="136" rx="52" ry="12" fill="#4f9c50"/><ellipse cx="84" cy="238" rx="62" ry="14" fill="#468f49"/>
<path fill="#4b87d8" d="M192 130q-8-52 30-54 40 2 30 54-30 12-60 0z"/><path fill="#3a6cb2" d="M196 84l-10-22 24 12zM246 84l10-22-22 12z"/><circle cx="210" cy="100" r="5" fill="#fff"/><circle cx="232" cy="100" r="5" fill="#fff"/><circle cx="209" cy="101" r="2.4"/><circle cx="231" cy="101" r="2.4"/><path d="M212 116q9 6 18 0" fill="none" stroke="#173a6b" stroke-width="3" stroke-linecap="round"/>
<path fill="#f2b632" d="M44 232q-10-66 40-68 52 2 42 68-40 14-82 0z"/><path fill="#d99a1b" d="M52 176l-16-28 34 14zM116 176l16-28-32 14z"/><path fill="#d99a1b" d="M126 214l30-26-8 20 18-4-34 28z"/>
<g fill="#fff" stroke="#3336"><rect x="12" y="40" width="128" height="30" rx="8"/><rect x="170" y="196" width="118" height="30" rx="8"/></g><path fill="#ddd" d="M22 54h106v7H22zM180 210h98v7h-98z"/><path fill="#e0a100" d="M22 54h48v7H22z"/><path fill="#2da44e" d="M180 210h82v7h-82z"/></svg>`;
  function h() {
    if (!el) return; const f = document.activeElement && document.activeElement.classList.contains('fxb');
    el.innerHTML = art + (s.w ? `<div class="fxw" role="status"><div class="fxh"><span class="fxlv">👁 ${E(T('lvT'))}</span><button type="button" class="fxso" data-fx="so" aria-label="🔈" aria-pressed="${!!s.so}">${s.so ? '🔊' : '🔈'}</button><button type="button" data-fx="x" aria-label="✕">✕</button></div><b>➤ ${E(T('fxA'))}</b></div>` : '') + (s.cap ? `<p class="fxc" role="status">${s.cap}</p>` : '') + `<i class="fxz${s.ov === 1 ? ' fxon' : s.ov === 2 ? ' fxon fxin' : ''}" aria-hidden="true">✕</i>`
      + (s.off ? `<button type="button" class="fxo" data-fx="on">⚔️ ${E(T('fxO'))}</button>` : `<button type="button" class="fxb${s.mic ? ' mic' : ''}" style="left:${s.x}%;top:${s.y}%" aria-label="⚔️">${IC}</button>`); if (f && !s.off) el.querySelector('.fxb').focus({preventScroll: true});
  }
  const tap = () => { clearTimeout(TM); s.cap = ''; s.mic = 0; s.w = s.w && s.tap ? 0 : 1; s.tap = 1; h(); };
  const hold = () => { clearTimeout(TM); s.w = 0; s.mic = 1; s.cap = '🎤 …'; h(); TM = setTimeout(() => { s.cap = '🎤 “' + E(T('fxQ')) + '”'; h(); TM = setTimeout(() => { s.mic = 0; s.cap += `<br><b>${E(T('fxR'))}</b>`; h(); TM = setTimeout(() => { s.held = 1; }, 1300); }, 1000); }, 900); };
  const drop = () => { clearTimeout(TM); s.ov = s.mic = 0; s.w = 0; s.cap = ''; s.off = 1; h(); };
  const back = () => { const o = s.off; s = {...S0(), so: s.so}; s.off = 0; if (o) s.again = 1; h(); };
  let P = null;
  const bin = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 34]; };
  function down(e) { const b = e.target.closest('.fxb'); if (!b || P) return; const r = b.getBoundingClientRect(); P = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2, t: setTimeout(() => { if (P && !P.mv) { P.hd = 1; hold(); } }, 450)}; }
  function move(e) {
    if (!P || e.pointerId !== P.id || P.hd) return; if (!P.mv && Math.hypot(e.clientX - P.x, e.clientY - P.y) < 9) return; P.mv = 1; clearTimeout(P.t); const r = el.getBoundingClientRect(), [bx, by] = bin(), ov = Math.hypot(e.clientX - bx, e.clientY - by) < 46 ? 2 : 1;
    s.x = Math.min(91, Math.max(9, (e.clientX - P.dx - r.left) / r.width * 100)); s.y = Math.min(91, Math.max(9, (e.clientY - P.dy - r.top) / r.height * 100)); const b = el.querySelector('.fxb'), z = el.querySelector('.fxz'); if (b) { b.style.left = s.x + '%'; b.style.top = s.y + '%'; } if (s.ov !== ov) { s.ov = ov; z.className = 'fxz fxon' + (ov === 2 ? ' fxin' : ''); }
  }
  function up(e) { if (!P || e.pointerId !== P.id) return; clearTimeout(P.t); const p = P, c = e.type === 'pointercancel'; P = null; if (p.hd) return; if (p.mv) { if (s.ov === 2 && !c) return drop(); s.ov = 0; h(); return; } if (!c) tap(); }
  /* on the window: drawing the phone anew must not lose the finger */
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  function on(root, t, esc, icon) {
    T = t; E = esc; IC = icon; el = root; if (!el) return; h(); el.addEventListener('pointerdown', down); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.fx; if (k === 'so') { s.so = !s.so; h(); } else if (k === 'x') { s.w = 0; h(); } else if (k === 'on') back(); /* keyboard and screen readers have no finger */ else if (b.classList.contains('fxb') && !e.detail) tap(); });
  }
  return {on, tap: () => { if (!s.w) tap(); }, hold, drop, reset: () => { clearTimeout(TM); s = S0(); h(); }, get s() { return s; }};
})();
