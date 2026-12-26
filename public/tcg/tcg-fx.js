/* Sounds and vibration of the packs (made by the browser itself, no sound files), and cards with a sticker that is peeled off with the finger */
'use strict';
const SFX = window.SFX = (() => {
  let C = null, N = null; const on = () => LS.g('snd', 1) === 1;
  function ctx() { if (!on() || navigator.webdriver && !window.SFXT) return null; try { C = C || new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume(); if (!N) { N = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = N.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return C; } catch (e) { return null; } }
  const env = (g, t0, a, d, v) => { g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d); };
  function noise(at, len, v, f0, f1, q = 1, type = 'bandpass') { const c = ctx(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime + at; s.buffer = N; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + len); env(g, t0, len * .15, len * .85, v); s.connect(f).connect(g).connect(c.destination); s.start(t0, Math.random() * .5); s.stop(t0 + len + .05); }
  function tone(at, hz, len, v, type = 'sine') { const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + at; o.type = type; o.frequency.value = hz; env(g, t0, .012, len, v); o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + len + .1); }
  const buzz = p => { if (on() && navigator.vibrate && !HOLO.calm()) try { navigator.vibrate(p); } catch (e) { /* not allowed yet */ } };
  // notes of a rare pull: the rarer, the longer
  const RUN = {2: [784, 1175], 3: [659, 880, 1319], 4: [587, 740, 880, 1175, 1480], 5: [523, 659, 784, 1047, 1319, 1568, 2093]};
  return {
    on, set(v) { LS.s('snd', v ? 1 : 0); if (v) { ctx(); tone(0, 880, .18, .12); buzz(30); } }, btn: () => `<button class="ic" data-a="sfx" aria-pressed="${on()}" aria-label="${esc(t('sfT'))}" title="${esc(t('sfT'))}">${on() ? '🔊' : '🔇'}</button>`,
    tear(n) { for (let i = 0; i < (n > 1 ? 4 : 1); i++) { noise(i * .09, .34, .3, 1800, 6500, .8); noise(i * .09 + .03, .22, .16, 5200, 2600, 3); } buzz(n > 1 ? [25, 20, 25, 20, 25, 20, 60] : [20, 15, 45]); }, flip() { noise(0, .13, .11, 900, 3200, .7); },
    card(l, nw) { const L = RUN[l]; if (L) { const at = l > 2 ? .9 : .28; L.forEach((h, k) => { tone(at + k * .075, h, l > 3 ? .9 : .45, .11, 'triangle'); if (l > 3) tone(at + k * .075 + .02, h * 2, .7, .035); }); if (l > 3) noise(at, 1.1, .05, 5000, 9500, .6); if (l > 2) setTimeout(() => buzz(l > 4 ? [60, 40, 60, 40, 180] : l > 3 ? [40, 40, 120] : [50]), at * 1000); } else if (nw) { tone(.3, 1047, .14, .06); tone(.38, 1397, .2, .06); } },
    peel() { noise(0, .06, .09, 2600 + Math.random() * 1800, 4800, 2); }, tick() { noise(0, .03, .06, 2400, 1500, 2); }, dive() { noise(0, 1.5, .16, 220, 1500, .5, 'lowpass'); [262, 392, 523, 784].forEach((h, k) => tone(.7 + k * .22, h, 2.6, .05)); }, goal() { [523, 659, 784, 1047].forEach((h, k) => tone(k * .11, h, k === 3 ? .8 : .25, .12, 'triangle')); buzz([40, 50, 40, 50, 120]); }
  };
})();
A.sfx = e => { SFX.set(!SFX.on()); e.outerHTML = SFX.btn(); };
/* ---------- peel: the top card is cut along the fold, the cut piece is shown mirrored (its back) ---------- */
const PEEL = window.PEEL = (() => {
  function on(box, end) {
    const top = box.querySelector('.plc'), flap = box.querySelector('.plf'); if (!top) return; let c = null, p0 = null, fin = 0, n = 0; const W = () => top.offsetWidth, H = () => top.offsetHeight;
    // cut the card at the middle line between corner a and point b
    function draw(b) {
      const w = W(), h = H(), a = c, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 3) { top.style.clipPath = ''; flap.style.clipPath = 'polygon(0 0,0 0,0 0)'; return 0; } const nx = dx / L, ny = dy / L, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side = p => (p[0] - m[0]) * nx + (p[1] - m[1]) * ny, R = [[0, 0], [w, 0], [w, h], [0, h]];
      const cut = s => { const o = []; R.forEach((p, i) => { const q = R[(i + 1) % 4], u = side(p) * s, v = side(q) * s; if (u >= 0) o.push(p); if (u * v < 0) { const k = u / (u - v); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return o; }, px = P => P.length > 2 ? `polygon(${P.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',')})` : 'polygon(0 0,0 0,0 0)', off = cut(-1);
      top.style.clipPath = px(cut(1)); flap.style.clipPath = px(off.map(p => { const d = side(p); return [p[0] - 2 * d * nx + w, p[1] - 2 * d * ny + h]; })); flap.style.setProperty('--an', (Math.atan2(ny, nx) * 180 / Math.PI + 90).toFixed(0) + 'deg'); const f = (m[0] - a[0]) * nx + (m[1] - a[1]) * ny; flap.style.setProperty('--fp', (f / Math.hypot(w, h) * 33).toFixed(1) + '%');
      return Math.min(1, L / (2 * Math.hypot(w, h)));  // 1 = nothing left on the card
    }
    const rel = e => { const r = top.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W(), (e.clientY - r.top) / r.height * H()]; };
    function away(from) { if (fin) return; fin = 1; box.classList.add('pld'); const w = W(), h = H(), b = [c[0] ? -w * 1.15 : w * 2.15, c[1] ? -h * 1.15 : h * 2.15], t0 = performance.now(), D = HOLO.calm() ? 1 : 420; (function f(z) { const k = Math.min(1, (z - t0) / D), e = k * k * (3 - 2 * k); draw([from[0] + (b[0] - from[0]) * e, from[1] + (b[1] - from[1]) * e]); if (k < 1) requestAnimationFrame(f); else end(); })(t0); SFX.peel(); setTimeout(SFX.peel, 90); setTimeout(SFX.peel, 180); }
    const near = p => [p[0] > W() / 2 ? W() : 0, p[1] > H() / 2 ? H() : 0], at = e => { const p = rel(e); return [c[0] + (p[0] - p0[0]) * 1.25, c[1] + (p[1] - p0[1]) * 1.25]; }; let far = false;
    box.addEventListener('pointerdown', e => { if (fin) return; p0 = rel(e); c = near(p0); far = false; try { box.setPointerCapture(e.pointerId); } catch (x) { /* mouse left */ } });
    box.addEventListener('pointermove', e => { if (!p0 || fin) return; const b = at(e); if (Math.hypot(b[0] - c[0], b[1] - c[1]) > 9) far = true; if (!far) return; box.classList.add('plg'); const q = draw(b); if (Math.floor(q * 40) !== n) { n = Math.floor(q * 40); SFX.peel(); } if (q > .42) away(b); });
    const up = e => { if (!p0 || fin) { p0 = null; return; } const b = far ? at(e) : null; p0 = null; box.classList.remove('plg'); if (!b) return; if (Math.hypot(b[0] - c[0], b[1] - c[1]) > W() * .55) return away(b); const t0 = performance.now(); (function f(z) { if (p0 || fin) return; const k = Math.min(1, (z - t0) / 220); draw([b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]); if (k < 1) requestAnimationFrame(f); })(t0); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('dragstart', e => e.preventDefault());
    box.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); if (fin) return; if (far) { far = false; return; } c = [W(), H()]; away(c); }, true);  // a tap peels it by itself
  }
  return {on};
})();
