/* Shiny counter without its page (HUNTC): odds per game and method, tries, time. The page is hunt.js (#hunt in the Living Pokédex); "Live" in the Android app counts wild Pokémon with it too (../bb2/engine/live.js).
   Kept on the device: dx:hunt = {c: open hunt, L: [{i id, n Pokédex number, g game or '', m method, x: {extra: value}, o own odds, s: [[chance, tries], …], b tries it started with, t time in ms, a last try or 0 when paused, k tries per tap, f day it was found, sh: 1 = its tick for shinies came from here}]}; dx:shiny = the shinies ticked off.
   s keeps the odds of every try, so a change of method or a new Shiny Charm in the middle of a hunt counts from then on only.
   Odds (RATE): D = 1 in D per roll, r = rolls, one more roll = one more chance; q = a fixed chance [without, with Shiny Charm], ~ in front = only roughly known.
   Checked against serebii.net (Sword/Shield, Brilliant Diamond, Legends: Arceus, Scarlet/Violet, Legends: Z-A, Let's Go) and the guide on pokemondb.net/pokebase/403360 on 2026-12-30. What depends on a chain or a search level step by step (DexNav, Ultra Warp Ride) isn't listed: own odds. */
'use strict';
window.HUNTC = (() => {
  const CAP = 6e5, B1 = {k: 'base', r: 1}, MAS = {k: 'mas', r: 6}, sp = r => [0, 1, 2, 3].map(i => [i, r * i]);
  const RATE = {
    g2: {D: 8192, m: [B1, {k: 'egg2', q: [64]}]}, g3: {D: 8192, m: [B1]}, g4: {D: 8192, m: [B1, {k: 'mas', r: 5}]}, dp: {D: 8192, m: [B1, {k: 'mas', r: 5}, {k: 'rad', q: [200], e: 1}]}, bw: {D: 8192, m: [B1, MAS]}, b2: {D: 8192, ch: 2, m: [B1, MAS]},
    xy: {D: 4096, ch: 2, m: [B1, MAS, {k: 'saf', r: 5}, {k: 'rad', q: [200], e: 1}, {k: 'fis', q: [96], e: 1}]}, or: {D: 4096, ch: 2, m: [B1, MAS, {k: 'fis', q: [96], e: 1}]}, sm: {D: 4096, ch: 2, m: [B1, MAS, {k: 'sos', r: 13}]},
    lg: {D: 4096, ch: 2, m: [{...B1, w: ['lure']}, ...[['11–20', 3], ['21–30', 7], ['31+', 11]].map(([a, r]) => ({k: 'cmb', a, r: 1 + r, w: ['lure']}))]},
    ss: {D: 4096, ch: 2, m: [B1, MAS, ...[1, 50, 100, 200, 300, 500].map((a, i) => ({k: 'bri', a, r: 2 + i})), {k: 'dyn', q: [300, 100]}]},
    bd: {D: 4096, ch: 2, m: [{...B1, no: 1}, {k: 'egg', r: 1}, MAS, {k: 'rad', q: [99]}, {k: 'und', r: 2, no: 1}]},
    la: {D: 4096, ch: 3, m: [{...B1, w: ['res']}, {k: 'out', r: 26, w: ['res']}, {k: 'mmo', r: 13, w: ['res']}]},
    sv: {D: 4096, ch: 2, m: [{...B1, w: ['san']}, MAS, {k: 'ou3', a: 30, r: 2, w: ['san']}, {k: 'ou3', a: 60, r: 3, w: ['san']}]},
    za: {D: 4096, ch: 3, m: [{...B1, w: ['don']}]}
  };
  const XT = {lure: [[0, 0], [1, 1]], res: [[0, 0], [1, 1], [2, 3]], san: sp(1), don: sp(1)};
  const FAM = {gold: 'g2', silver: 'g2', crystal: 'g2', ruby: 'g3', sapphire: 'g3', emerald: 'g3', firered: 'g3', leafgreen: 'g3', diamond: 'dp', pearl: 'dp', platinum: 'dp', heartgold: 'g4', soulsilver: 'g4', black: 'bw', white: 'bw', black2: 'b2', white2: 'b2', x: 'xy', y: 'xy', 'omega-ruby': 'or', 'alpha-sapphire': 'or', sun: 'sm', moon: 'sm', 'ultra-sun': 'sm', 'ultra-moon': 'sm', 'lets-go-pikachu': 'lg', 'lets-go-eevee': 'lg', sword: 'ss', shield: 'ss', 'brilliant-diamond': 'bd', 'shining-pearl': 'bd', 'legends-arceus': 'la', scarlet: 'sv', violet: 'sv', 'legends-za': 'za'};
  const met = h => { const R = RATE[FAM[h.g]]; return R && (R.m[h.m] || R.m[0]); };
  /* the chance of one try: [chance, only roughly known] */
  const rate = h => { const R = RATE[FAM[h.g]], m = met(h); if (!m) return [1 / Math.max(1, +h.o || 4096), 0]; const x = h.x || {}, c = R.ch && !m.no && x.ch; if (m.q) return [1 / (c && m.q[1] || m.q[0]), m.e]; let r = m.r + (c ? R.ch : 0); for (const w of m.w || []) r += (XT[w].find(y => y[0] === +x[w]) || [0, 0])[1]; return [1 - Math.pow(1 - 1 / R.D, r), 0]; };
  const cnt = h => h.s.reduce((a, x) => a + x[1], 0), luck = h => 1 - h.s.reduce((a, [p, n]) => a * Math.pow(1 - p, n), 1);
  const add = (h, n) => { const p = rate(h)[0], l = h.s[h.s.length - 1]; if (n > 0) { l && l[0] === p ? l[1] += n : h.s.push([p, n]); return; } n = -n; while (n && h.s.length) { const l = h.s[h.s.length - 1], k = Math.min(n, l[1]); l[1] -= k; n -= k; if (!l[1]) h.s.pop(); } };
  const ms = h => h.t + (h.a ? Math.min(Date.now() - h.a, CAP) : 0);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem('dx:' + k)) || d; } catch (e) { return d; } }, write = (k, v) => { try { localStorage.setItem('dx:' + k, JSON.stringify(v)); } catch (e) { } };
  const get = () => { const Z = read('hunt', {}); Z.L = (Array.isArray(Z.L) ? Z.L : []).filter(h => h && h.n >= 1 && Array.isArray(h.s)); return Z; }, put = Z => write('hunt', Z);
  /* one more (or one less), the clock runs on */
  const tick = (h, n) => { h.t = ms(h); h.a = Date.now(); add(h, n); };
  /* a new hunt, it becomes the open one */
  const start = (Z, o, c) => { const l = Z.L.find(x => x.i === Z.c); if (l && l.a) { l.t = ms(l); l.a = 0; } const h = Object.assign({i: Math.max(0, ...Z.L.map(x => x.i)) + 1, n: 0, g: '', m: 0, x: {}, o: 4096, k: 1, s: [], b: c || 0, t: 0, a: 0}, o); if (c) add(h, c); Z.L.push(h); Z.c = h.i; return h; };
  /* found it, or back again */
  const won = (h, on) => { const S = new Set(read('shiny', [])), put = () => write('shiny', [...S].sort((a, b) => a - b)); if (on) { h.t = ms(h); h.a = 0; h.f = Date.now(); if (!S.has(h.n)) { S.add(h.n); h.sh = 1; put(); } } else { delete h.f; if (h.sh) { S.delete(h.n); delete h.sh; put(); } } };
  return {CAP, RATE, XT, FAM, met, rate, cnt, luck, add, ms, get, put, tick, start, won};
})();
