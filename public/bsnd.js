/* Sounds of a practice battle (window.BSND), loaded by bfx.js only once somebody switches them on (key bsnd, off at first). Made by the browser itself while it plays, no sound files:
   use(how, type, c, f): a move on its way, how = the way it flies (bfx.js), the colour of the sound comes from the type · hit(type, big, f) · guard, dodge, heal, stat(up), come, faint, glow, st(status), side(what)
   amb(list): what keeps sounding: rain, sun, sand, hail, snow, wind, grassy, electric, psychic, misty, room, grav; stops by itself when the battle is closed.
   Quieter while the chat or the commentator talks. Silent in automated tests (window.SFXT switches it on). tools/robot/snd.js measures every sound. */
window.BSND = (() => {
  let C = null, M = null, N = null, D = null; const V = 1.7;
  function ctx() {
    if (D) return D; if (navigator.webdriver && !window.SFXT) return null;
    try { if (!C) set(new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); const v = window.ASK && ASK.talk ? V * .3 : V; M.gain.setTargetAtTime(v, C.currentTime, .08); return C; } catch (e) { return null; }
  }
  function set(c) { C = c; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 6; M = c.createGain(); M.gain.value = V; M.connect(k).connect(c.destination); N = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = N.getChannelData(0); let r = 9; for (let i = 0; i < d.length; i++) { r = r * 16807 % 2147483647; d[i] = r / 1073741824 - 1; } }
  const env = (g, t, a, d, v) => { g.setValueAtTime(.0001, t); g.exponentialRampToValueAtTime(v, t + a); g.exponentialRampToValueAtTime(.0001, t + a + d); };
  /* rushing: noise through a filter that wanders from f0 to f1. A = where in its length it is loudest */
  function nz(at, len, v, f0, f1, q = 1, type = 'bandpass', A = .2) { const c = ctx(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = N; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); env(g.gain, t, len * A, len * (1 - A), v); s.connect(f).connect(g).connect(M); s.start(t, Math.random()); s.stop(t + len + .05); }
  /* a note that slides from h0 to h1; vib = [how fast, how far] */
  function tn(at, len, v, h0, h1 = h0, type = 'sine', A = .02, vib) { const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(h0, t); o.frequency.exponentialRampToValueAtTime(h1, t + len); env(g.gain, t, Math.max(.004, len * A), len * (1 - A), v); if (vib) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = vib[0]; k.gain.value = vib[1]; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + len + .05); } o.connect(g).connect(M); o.start(t); o.stop(t + len + .05); }
  const rep = (n, d, f) => { for (let i = 0; i < n; i++) f(i * d, i); }, rn = (a, b) => a + Math.random() * (b - a);
  const thud = (at, v, h = 130) => { tn(at, .22, v, h, 42, 'sine', .02); nz(at, .1, v * .6, 900, 220, .7, 'lowpass', .05); };
  const ping = (at, v, h) => { tn(at, .5, v, h, h, 'sine', .01); tn(at, .32, v * .5, h * 2.76, h * 2.76, 'sine', .01); tn(at, .18, v * .3, h * 5.4, h * 5.4, 'sine', .01); };
  /* the sound of a type on its way (l = seconds) */
  const TY = [
    l => nz(0, l, .32, 500, 2600, .8), l => { nz(0, l, .3, 300, 1500, .8); thud(l * .6, .3, 110); }, l => nz(0, l, .4, 900, 4200, .6), l => rep(6, l / 6, t => tn(t, .13, .16, rn(160, 260), rn(420, 620), 'sine', .1)),
    l => { nz(0, l, .55, 90, 320, .7, 'lowpass'); rep(5, l / 5, t => nz(t, .1, .22, 700, 260, 1)); }, l => rep(6, l / 6, t => { nz(t, .11, .34, rn(700, 1300), 260, 1.2); thud(t, .16, 100); }), l => { tn(0, l, .11, 190, 260, 'sawtooth', .2, [28, 30]); nz(0, l, .1, 3200, 4600, 3); },
    l => { tn(0, l, .24, 520, 130, 'sine', .3, [6, 34]); nz(0, l, .12, 500, 180, 2); }, l => { nz(0, l, .14, 2600, 6200, 4); ping(0, .16, 740); }, l => { nz(0, l, .5, 260, 900, .6, 'lowpass', .5); rep(9, l / 9, t => nz(t + rn(0, .03), .04, .22, 2400, 1400, 1.5)); },
    l => { nz(0, l, .4, 500, 1700, .8, 'bandpass', .5); rep(5, l / 5, t => tn(t, .09, .1, rn(420, 700), rn(900, 1300), 'sine', .1)); }, l => rep(5, l / 5, t => nz(t, .14, .26, 3200, 6400, 1.4)), l => { rep(7, l / 7, t => { tn(t, .06, .13, rn(500, 1900), rn(90, 300), 'square', .05); nz(t, .05, .2, 4200, 7500, .7); }); },
    l => { tn(0, l, .2, 330, 990, 'sine', .4, [9, 40]); tn(.04, l, .1, 495, 1485, 'triangle', .4, [9, 50]); }, l => { rep(6, l / 6, (t, i) => tn(t, .3, .1, 1500 + i * 190, 1500 + i * 190, 'sine', .01)); nz(0, l, .16, 5200, 8200, 1); }, l => { tn(0, l, .2, 70, 160, 'sawtooth', .5, [21, 22]); nz(0, l, .34, 160, 640, .8, 'lowpass', .5); },
    l => { tn(0, l, .3, 210, 62, 'triangle', .3); nz(0, l, .2, 900, 160, 1.2); }, l => rep(6, l / 6, (t, i) => tn(t, .28, .1, [1047, 1319, 1568, 2093, 1760, 2637][i], undefined, 'triangle', .02))
  ];
  /* the way it flies adds its own sound */
  const HO = {
    quake: l => { nz(0, l * 1.4, .8, 70, 130, .7, 'lowpass', .4); rep(4, .13, t => thud(t + .1, .34, 80)); }, wave: l => nz(0, l * 1.3, .5, 260, 1900, .5, 'bandpass', .6), fall: l => rep(6, l / 7, t => thud(t + l * .25, .24, rn(90, 170))),
    wind: l => { nz(0, l * 1.2, .42, 380, 1300, 1.6, 'bandpass', .5); nz(.1, l, .2, 900, 2400, 2.5, 'bandpass', .5); }, sound: l => rep(4, l / 5, t => tn(t, .16, .13, 660, 420, 'square', .1)), beam: l => { tn(0, l * .4, .1, 240, 1100, 'sawtooth', .9); tn(l * .35, l * .7, .13, 920, 760, 'sawtooth', .1, [31, 60]); },
    ball: l => { tn(0, l * .4, .1, 180, 520, 'triangle', .8); nz(l * .35, l * .65, .26, 500, 1900, 1, 'bandpass', .7); }, bite: l => { nz(l * .85, .07, .4, 2200, 900, 1.2); nz(l * .97, .06, .42, 1700, 700, 1.2); }, slash: l => rep(2, .11, t => nz(l * .6 + t, .15, .42, 6800, 1500, 1.6, 'bandpass', .15)), hitin: l => nz(l * .2, l * .7, .3, 380, 1500, .9, 'bandpass', .7)
  };
  const HT = {1: 1, 5: 1, 4: 1}, F = {
    use(h, t, c, f = 1) { const l = .6 * f; if (!c) { rep(3, .1, (x, i) => tn(x, .28, .09, [523, 659, 784][i] * (t === 16 || t === 7 ? .5 : 1), undefined, 'triangle', .03)); return TY[t] && l > .2 && t && TY[t](l * .6); } TY[t] && TY[t](l); HO[h] && HO[h](l); },
    hit(t, big) { nz(0, .16, big ? .85 : .6, big ? 1500 : 1900, 260, .6, 'lowpass', .04); thud(0, big ? .75 : .45, HT[t] ? 95 : 150); if (t === 8) ping(0, .2, 610); else if (t === 14) ping(0, .1, 1900); else if (t === 12) nz(.03, .16, .24, 5200, 2600, .8); if (big) { nz(.05, .4, .4, 700, 120, .7, 'lowpass', .1); tn(.03, .22, .12, 880, 440, 'square', .05); } },
    guard() { ping(0, .16, 880); ping(.07, .13, 1175); }, dodge() { nz(0, .24, .3, 700, 2900, 1, 'bandpass', .4); }, heal() { [659, 784, 988, 1319].forEach((h, i) => tn(i * .08, .34, .11, h, h, 'sine', .04)); }, stat(up) { rep(4, .07, (t, i) => tn(t, .13, .11, up ? 392 * 1.19 ** i : 660 / 1.19 ** i, undefined, 'triangle', .05)); },
    come() { nz(0, .12, .3, 1300, 3600, .8); tn(.05, .22, .15, 420, 980, 'triangle', .1); }, faint() { tn(0, .55, .22, 420, 70, 'triangle', .05); thud(.42, .4, 100); }, glow() { tn(0, .8, .14, 220, 1320, 'sawtooth', .85); [784, 1047, 1319, 1568].forEach((h, i) => tn(.45 + i * .07, .7, .1, h, h, 'triangle', .02)); },
    st(k) { ({brn: () => TY[9](.5), psn: () => TY[3](.5), tox: () => TY[3](.7), par: () => TY[12](.45), frz: () => TY[14](.5), slp: () => { tn(0, .5, .13, 440, 294, 'sine', .3); tn(.4, .7, .11, 370, 220, 'sine', .3); }, conf: () => rep(5, .11, (t, i) => tn(t, .12, .1, i % 2 ? 620 : 880, i % 2 ? 700 : 760, 'triangle', .1))}[k] || (() => {}))(); },
    side(k) { if (k === 'sr') TY[5](.5); else if (k === 'sp' || k === 'ts') rep(4, .06, t => ping(t, .09, rn(900, 1500))); else if (k === 'web') TY[6](.4); else if (k === 'tw') HO.wind(.6); else F.guard(); }
  };
  /* ---------- what keeps sounding: loops of noise and slow notes, faded in and out ---------- */
  const lp = (c, o, v, type, fr, q, lfo) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = N; s.loop = true; f.type = type; f.frequency.value = fr; f.Q.value = q; g.gain.value = v; s.connect(f).connect(g).connect(o); s.start(0, Math.random()); const L = [s]; if (lfo) for (const [p, hz, by] of lfo) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = hz; k.gain.value = by; l.connect(k).connect(p === 'f' ? f.frequency : g.gain); l.start(); L.push(l); } return L; };
  const hum = (c, o, v, h, type = 'sine', hz = .2, by = v * .6) => { const s = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), k = c.createGain(); s.type = type; s.frequency.value = h; g.gain.value = v; l.frequency.value = hz; k.gain.value = by; l.connect(k).connect(g.gain); s.connect(g).connect(o); s.start(); l.start(); return [s, l]; };
  const AM = {
    rain: (c, o) => [...lp(c, o, .09, 'highpass', 2600, .4), ...lp(c, o, .1, 'bandpass', 700, .6, [['g', .23, .03]])], sun: (c, o) => [...hum(c, o, .018, 523, 'sine', .11), ...hum(c, o, .012, 784, 'sine', .17)], sand: (c, o) => lp(c, o, .17, 'bandpass', 900, .9, [['f', .31, 420], ['g', .19, .06]]),
    hail: (c, o) => [...lp(c, o, .06, 'bandpass', 5200, 1.5, [['g', 13, .05]]), ...lp(c, o, .08, 'bandpass', 600, 1, [['f', .2, 200]])], snow: (c, o) => lp(c, o, .1, 'bandpass', 520, 2.2, [['f', .13, 210], ['g', .09, .05]]), wind: (c, o) => lp(c, o, .2, 'bandpass', 640, 1.8, [['f', .27, 330], ['g', .21, .08]]),
    grassy: (c, o) => lp(c, o, .035, 'highpass', 4200, .5, [['g', .33, .025]]), electric: (c, o) => [...hum(c, o, .012, 100, 'sawtooth', 7, .008), ...lp(c, o, .02, 'highpass', 6000, .5, [['g', 5.3, .02]])], psychic: (c, o) => [...hum(c, o, .022, 294, 'sine', .4), ...hum(c, o, .016, 443, 'sine', .27)], misty: (c, o) => [...hum(c, o, .016, 660, 'sine', .13), ...lp(c, o, .04, 'lowpass', 500, .5)],
    room: (c, o) => [...hum(c, o, .03, 147, 'triangle', .5), ...hum(c, o, .02, 208, 'triangle', .37)], grav: (c, o) => [...hum(c, o, .07, 55, 'sine', .3), ...lp(c, o, .1, 'lowpass', 140, .7)]
  };
  const NOW = {}; let W = 0;
  const off = k => { const a = NOW[k]; if (!a) return; delete NOW[k]; try { const t = C.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, .25); a.L.forEach(x => x.stop(t + 1.5)); setTimeout(() => a.g.disconnect(), 1800); } catch (e) {} };
  function amb(L) {
    for (const k of Object.keys(NOW)) if (!L.includes(k)) off(k); const c = L.some(k => AM[k] && !NOW[k]) && ctx();
    if (c) for (const k of L) if (AM[k] && !NOW[k]) { const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.42, c.currentTime, .5); g.connect(M); NOW[k] = {g, L: AM[k](c, g)}; }
    /* the battle can be left in many ways: look for the picture behind it */
    if (Object.keys(NOW).length && !W && !D) W = setInterval(() => { const e = document.querySelector('.scn .wx'); if (document.hidden || !e || !e.offsetWidth || !BFX.snd) { amb([]); clearInterval(W); W = 0; } else ctx(); }, 600);
  }
  return Object.assign(F, {amb, /* for the measuring: play into a recording instead of the loudspeaker */ into(c) { D = null; set(c); D = c; }, AM, HO});
})();
