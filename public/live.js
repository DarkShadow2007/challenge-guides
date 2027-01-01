/* "Live": the app's 📷 button watches the game and the guide speaks up (Android app; the glue: float.js, tools/app/…/FloatButton.java, what is said: bb2/engine/live.js).
   This file = the eyes: it reads the screens of the DS games of Gen 5 (tested with Boundless Black 2) in the game's own dots, 256 x 192 per screen, where everything always stands at the same place.
   A letter always has the same dots (FONT, only from real pictures). Letters nobody has seen yet are solved from what the text can be (the names the guide knows) and are remembered on the device.
   LIVE.look({w, h, d: RGB}) -> what is on the screen, Nothing is stored, nothing is sent */
window.LIVE = (() => {
  /* letters: "width offset rows", offset = first row below the top of the line; "b" = messages, moves, places; "s" = names over the HP bars */
  const FONT = /*FONT*/{"b":{"!":"1 2 1 1 1 1 1 1 0 0 1 1",".":"2 10 3 3","0":"5 2 e h h h h h h h h e","1":"2 2 1 3 1 1 1 1 1 1 1 1","2":"5 2 e h 1 1 2 4 4 8 g v","3":"5 2 e h h 1 6 1 1 h h e","4":"5 2 6 a a a a i i v 2 2","5":"5 2 v g g g u 1 1 h h e","6":"5 2 e h g g u h h h h e","7":"5 2 v 1 1 2 2 2 4 4 4 4","8":"5 2 e h h h e h h h h e","9":"5 2 e h h h h f 1 1 h e","?":"5 2 e h h 1 2 4 4 0 4 4","A":"5 2 e h h h h v h h h h","B":"5 2 u h h h u h h h h u","C":"5 2 e h h g g g g h h e","D":"5 2 u h h h h h h h h u","E":"5 2 v g g g v g g g g v","F":"5 2 v g g g g u g g g g","G":"5 2 e h h g g j h h h e","H":"5 2 h h h h v h h h h h","J":"5 2 1 1 1 1 1 1 1 h h e","L":"5 2 g g g g g g g g g v","M":"5 2 h h h r r r l l l l","P":"5 2 u h h h h u g g g g","R":"5 2 u h h h h u i h h h","S":"5 2 e h h g 8 6 1 h h e","T":"5 2 v 4 4 4 4 4 4 4 4 4","U":"5 2 h h h h h h h h h e","W":"5 2 h h h h h h h l r h","X":"5 2 h h a a 4 4 a a h h","Y":"5 2 h h h a a 4 4 4 4 4","a":"5 6 e 1 f h h f","b":"5 3 g g g u h h h h u","c":"5 6 e h g g h e","d":"5 3 1 1 1 f h h h h f","e":"5 6 e h h v g f","f":"4 3 3 4 4 f 4 4 4 4 4","g":"5 6 f h h f 1 h e","h":"5 3 g g g u h h h h h","i":"1 5 1 0 1 1 1 1 1","k":"5 3 g g g h i s k i h","l":"2 3 3 1 1 1 1 1 1 1 1","m":"5 6 u l l l l l","n":"5 6 u h h h h h","o":"5 6 e h h h h e","p":"5 6 u h h h u g g g","r":"5 6 m p g g g g","s":"5 6 f g e 1 h e","t":"4 5 4 f 4 4 4 4 3","u":"5 6 h h h h h f","w":"5 6 h h l l l a","x":"5 6 h a 4 4 a h","y":"5 6 h h h h f 1 1 e","z":"5 6 v 1 2 4 8 v","é":"5 3 2 4 0 e h h v g f"},"s":{"M":"3 3 5 7 7 7 5 5 5","S":"3 3 2 5 4 2 1 5 2","a":"3 4 6 1 3 5 5 3","c":"3 4 2 5 4 4 5 2","e":"3 4 2 5 7 4 4 3","g":"3 4 3 5 5 3 1 6","k":"3 3 4 5 5 6 6 5 5","l":"2 3 3 1 1 1 1 1 1","n":"3 4 6 5 5 5 5 5","o":"3 4 2 5 5 5 5 2","r":"3 4 5 6 4 4 4 4","z":"3 4 7 1 2 2 4 7"}}/*TNOF*/;
  const K = 'lvf'; let OWN = {b: {}, s: {}}, box = null;
  try { const o = JSON.parse(localStorage.getItem(K)); if (o && o.b && o.s) OWN = o; } catch (e) { }
  const T = {b: new Map(), s: new Map()}, inv = {b: new Map(), s: new Map()};
  const load = () => { for (const f of ['b', 's']) { T[f].clear(); inv[f].clear(); for (const S of [OWN[f], FONT[f]]) for (const c in S) for (const g of [].concat(S[c])) { T[f].set(g, c); inv[f].set(c, g); } } }; load();
  const at = (F, x, y) => { const i = (y * F.w + x) * 3; return Math.min(F.d[i], F.d[i + 1], F.d[i + 2]); };
  const hi = (F, x, y) => { const i = (y * F.w + x) * 3; return Math.max(F.d[i], F.d[i + 1], F.d[i + 2]); };
  const bits = v => { let n = 0; while (v) { v &= v - 1; n++; } return n; };
  /* the letters in a box: [[letter …] per word]; out = 1: letters with a dark rim over any background (only shapes that don't touch the edge of the box count) */
  function seg(F, x0, y0, x1, y1, lim, out, gap) {
    const w = x1 - x0, h = y1 - y0, M = new Uint8Array(w * h); if (x0 < 0 || y0 < 0 || x1 > F.w || y1 > F.h) return [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) M[y * w + x] = lim > 0 ? at(F, x0 + x, y0 + y) >= lim ? 1 : 0 : hi(F, x0 + x, y0 + y) <= -lim ? 1 : 0;
    if (out) { const st = []; for (let i = 0; i < M.length; i++) { const x = i % w, y = (i - x) / w; if (M[i] && (!x || !y || x === w - 1 || y === h - 1)) { M[i] = 0; st.push(i); } } while (st.length) { const q = st.pop(), x = q % w, y = (q - x) / w; for (const [r, ok] of [[q - 1, x], [q + 1, x < w - 1], [q - w, y], [q + w, y < h - 1]]) if (ok && M[r]) { M[r] = 0; st.push(r); } } }
    const L = []; let a = -1, W = [], e = -99;
    for (let x = 0; x <= w; x++) { let on = 0; if (x < w) for (let y = 0; y < h; y++) if (M[y * w + x]) { on = 1; break; } if (on) { if (a < 0) a = x; continue; } if (a < 0) continue;
      const R = []; for (let y = 0; y < h; y++) { let v = 0; for (let k = a; k < x; k++) v = v * 2 + M[y * w + k]; R.push(v); } let t = 0, b = h; while (!R[t]) t++; while (!R[b - 1]) b--; const g = {x: x0 + a, X: x0 + x - 1, w: x - a, o: t, r: R.slice(t, b)}; g.k = g.w + ' ' + t + ' ' + g.r.map(v => v.toString(36)).join(' ');
      if (a - e > gap && W.length) { L.push(W); W = []; } W.push(g); e = x - 1; a = -1; }
    if (W.length) L.push(W); return L;
  }
  const diff = (a, b) => { if (a.w !== b.w || a.r.length !== b.r.length || a.o !== b.o) return 99; let n = 0; for (let i = 0; i < a.r.length; i++) n += bits(a.r[i] ^ b.r[i]); return n; };
  const un = k => { const [w, o, ...r] = k.split(' '); return {w: +w, o: +o, r: r.map(v => parseInt(v, 36))}; }, near = {b: new Map(), s: new Map()};
  /* which letter it is, '' = never seen; a dot or two may be wrong when the emulator draws softly */
  function letter(g, f) { const c = T[f].get(g.k); if (c) return c; const N = near[f]; if (N.has(g.k)) return N.get(g.k); let b = '', v = 99, two = 99; for (const [k, l] of T[f]) { const d = diff(g, un(k)); if (d < v) { if (l !== b) two = v; v = d; b = l; } else if (d < two && l !== b) two = d; } const r = v <= Math.max(1, g.w * g.r.length * .07) && two - v > 1 ? b : ''; if (N.size > 900) N.clear(); N.set(g.k, r); return r; }
  const text = (L, f) => L.map(W => W.map(g => letter(g, f) || '□').join('')).join(' ');
  /* can these letters be this text? 0 = no, else how much of it is known (0 … 1); m = unknown shapes and what they would be */
  function fit(L, s, f) {
    const W = s.split(' '); if (W.length !== L.length || W.some((q, i) => [...q].length !== L[i].length)) return null; const m = new Map(), back = new Map(); let ok = 0, n = 0;
    for (let i = 0; i < W.length; i++) { const c = [...W[i]]; for (let j = 0; j < c.length; j++) { const g = L[i][j], l = letter(g, f); n++; if (l) { if (l !== c[j]) return null; ok++; continue; } if (c[j] >= '0' && c[j] <= '9') { const q = window.PIXEL ? PIXEL.guess(g) : ''; if (inv[f].has(c[j]) || q && q !== c[j]) return null; } if (inv[f].has(c[j]) && Math.abs(un(inv[f].get(c[j])).w - g.w) > 1) return null; if (m.has(g.k) ? m.get(g.k) !== c[j] : back.has(c[j])) return null; m.set(g.k, c[j]); back.set(c[j], g.k); } }
    return {v: ok / n, m, s};
  }
  /* the one text of a list that fits; two that fit = none (sure = this much has to be known already) */
  function solve(L, C, f, sure) { let b = null; const seen = new Set(); for (const s of C) { if (seen.has(s)) continue; seen.add(s); const r = fit(L, s, f); if (!r) continue; if (b) return b.v === 1 && r.v < 1 ? b : r.v === 1 && b.v < 1 ? (b = r) : null; b = r; } return b && b.v >= (sure || 0) ? b : null; }
  /* remember new letters */
  function learn(r, f) { if (!r || !r.m.size) return; let n = 0; for (const [k, c] of r.m) if (!inv[f].has(c) && !T[f].has(k)) { OWN[f][c] = k; n++; } if (n) { load(); near[f].clear(); try { localStorage.setItem(K, JSON.stringify(OWN)); } catch (e) { } } }
  /* every line of text anywhere in the picture, light or dark letters (for pages nobody has told this file about, engine/live.js: page). Slow (tenths of a second), so only for a picture that stands still.
     A letter is only the right one at the right height, so every height is tried; a line counts with four letters known for sure */
  function words(F) {
    const R = []; for (const lim of [200, -90]) for (let y = 0; y + 17 <= F.h; y++) { if (F.h > 192 && y < 192 && y + 17 > 192) continue; const W = seg(F, 0, y, F.w, y + 17, lim, 0, 5); let L = [], x = -99; const put = () => { if (L.length && L.flat().filter(g => T.b.has(g.k)).length > 3) R.push(L); L = []; };
      for (const w of W) { const ok = w.length < 16 && w.every(g => g.w < 12) && w.filter(g => T.b.has(g.k)).length >= w.length * .6; if (!ok || w[0].x - x > 14) put(); if (ok) { L.push(w); x = w[w.length - 1].X; } } put(); }
    return R;
  }
  return {seg, text, fit, solve, learn, letter, un, T, words, get own() { return OWN; }};
})();
/* one screen: what is where (dots from the top left corner of the upper screen; the lower one begins 192 further down) */
Object.assign(LIVE, (() => {
  const L = LIVE, g3 = (F, x, y) => { const i = (y * F.w + x) * 3; return [F.d[i], F.d[i + 1], F.d[i + 2]]; };
  /* the digits of each place: level, HP over the EXP bar, party, PP. The ones nobody has seen yet go by their holes */
  const DIG = {
    v: {2: '5 e h h 2 4 8 v', 3: '5 e h 1 6 1 h e', 4: '6 2 6 a i 1r 2 2', 5: '5 v g u 1 1 h e', 6: '5 e h g u h h e'},
    h: {1: '4 3 3 3 6 6 c', 2: '6 e 3 6 8 o 1o', 3: '6 e 3 v 6 6 1o', 4: '5 9 j v 6 6 c', 5: '6 f 8 s 6 6 1o', 6: '5 7 4 e b r e', 7: '5 v j 3 6 6 c', 8: '6 e r v 1i 1i s'},
    p: {1: '6 c s c c c 1r', 3: '7 3i 2o 3i 3 2r 1q', 4: '7 e u 1i 2u 3j 6', 5: '7 3i 2o 3i 3 2r 1q', 6: '7 1q 2o 3i 2r 2r 1q', 7: '7 3j 2r 6 c o o', 3.5: '7 1r 6 s 3 2r 1q'}};
  DIG.p[3] = DIG.p[3.5]; delete DIG.p[3.5];
  const D2 = {}; for (const k in DIG) D2[k] = Object.entries(DIG[k]).map(([c, s]) => { const [w, ...r] = s.split(' '); return {c, w: +w, r: r.map(v => parseInt(v, 36))}; });
  const bits = v => { let n = 0; while (v) { v &= v - 1; n++; } return n; };
  function digit(g, k) {
    let b = '', v = 99, two = 99; for (const q of D2[k]) { if (q.w !== g.w || Math.abs(q.r.length - g.r.length) > 1) continue; let d = Math.abs(q.r.length - g.r.length); for (let i = 0; i < Math.min(q.r.length, g.r.length); i++) d += bits(q.r[i] ^ g.r[i]); if (d < v) { two = v; v = d; b = q.c; } else if (d < two) two = d; }
    if (v < 4 && two - v > 1) return b; if (g.r.length < 5) return ''; if (g.w < 4 && g.r.every(x => bits(x) < 4 && bits(x))) return '1';
    const has = c => D2[k].some(q => q.c === c), p = window.PIXEL ? PIXEL.guess(g) : ''; return p ? has(p) ? '' : p : !has('3') && g.w > 4 ? '3' : '';
  }
  /* a number: digits next to each other */
  function num(F, x0, y0, x1, y1, lim, k, out) { const G = L.seg(F, x0, y0, x1, y1, lim, out, 99).flat().filter(g => g.r.length > 4 || g.w > 5); let s = '', e = null; for (const g of G) { if (g.w < 7 && g.r.reduce((a, v) => a + bits(v), 0) < 8 && g.r.every(v => bits(v) < 3) && g.r[0] < 3) continue; /* the stroke between the two numbers */ const c = digit(g, k); if (!c) return null; if (e != null && g.x - e > (k === 'h' ? 7 : 4)) s += '/'; s += c; e = g.X; } return s; }
  /* a bar: how much of it is lit (0 … 1), null = there is none. The empty part over the plates is white (real picture), elsewhere it may be dark */
  function bar(F, x, y, n, up) { let on = 0, off = 0, end = 0, rim = 0; const dk = (i, j) => Math.max(...g3(F, x + i, y + j)) < 85; for (let i = 0; i < n; i += 3) rim += (dk(i, up || -2) ? 1 : 0) + (dk(i, 2) ? 1 : 0); if (rim < n / 3 * 2 - 3 || !dk(-1, 0) || !dk(n, 0)) return null; for (let i = 0; i < n; i++) { const [r, g, b] = g3(F, x + i, y), m = Math.max(r, g, b); if (m > 150 && m - Math.min(r, g, b) > 60) { on++; if (off) end++; } else if (m < 110 || m - Math.min(r, g, b) < 40) off++; } return on + off < n - 2 || end > 2 ? null : on / n; }
  /* the EXP bar under my plate: how much of it is blue (0 … 1), null = there is none. Empty it is grey and white */
  function xp(F, x, y, n) { let rim = 0, on = 0; for (let i = 0; i < n; i += 4) rim += (Math.max(...g3(F, x + i, y - 1)) < 70 ? 1 : 0) + (Math.max(...g3(F, x + i, y + 2)) < 70 ? 1 : 0); if (rim < n / 2 * .85) return null; for (let i = 0; i < n; i++) { const [r, , b] = g3(F, x + i, y); if (b > 120 && b - r > 60) on++; else break; } return on / n; }
  /* only what is really there: L message (msg = as text), foe / me the plates {hp share, L name, lv, now, max, xp share of the EXP bar (mine only)}, P banner, M moves, T party, bag = a page of the bag opened in battle {t: 'hp' | 'st' (what heals HP, what cures) | '', p of n: which page, I: [{L name, n how many}]}. The names are solved in bb2/engine/live.js */
  function look(F, oy, two) {
    const o = {}, y = oy || 0, S = (x0, y0, x1, y1, lim, out, gap) => L.seg(F, x0, y + y0, x1, y + y1, lim, out, gap);
    /* the message box: two lines of white letters */
    const A = S(8, 152, 250, 169, 200, 0, 5), B = S(8, 168, 250, 185, 200, 0, 5), n = q => q.reduce((a, w) => a + w.length, 0);
    const ok = q => n(q) > 1 && q.flat().every(g => g.w < 13) && L.text(q, 'b').replace(/[ □]/g, '').length >= n(q) * .5;
    if (ok(A) && A[0][0].x < 11) { o.L = ok(B) && B[0][0].x < 11 ? [...A, ...B] : A; o.msg = L.text(o.L, 'b'); }
    /* the plates; a speck next to ♀ or ♂ is no letter */
    const nm = L => { while (L.length > 1 && L[L.length - 1].length < 2 && L[L.length - 1][0].w * L[L.length - 1][0].r.length < 4) L.pop(); return L; };
    const f = bar(F, 44, y + 43, 48), m = bar(F, 192, y + 124, 48);
    /* a bar that can't be read (something lies on it, a picture nobody knows yet) must not make Live blind: while the game asks "What will … do?" both plates are there, then name and level are enough (hp null = as it was) */
    const menu = /^What will .+ do\?$/.test(o.msg || ''), num1 = v => /^[1-9]\d?0?$/.test(v || '');
    if (f != null || menu && num1(num(F, 88, y + 29, 114, y + 40, 205, 'v', 1))) { o.foe = {hp: f, L: nm(S(18, 29, 84, 42, 200, 1, 9)), lv: num(F, 88, y + 29, 114, y + 40, 205, 'v', 1)}; }
    if (m != null || menu) { /* the white part of the bar just above would grow together with the numbers */ const N = {w: F.w, h: 14, d: F.d.slice((y + 121) * F.w * 3, (y + 135) * F.w * 3)}; N.d.fill(0, 0, 5 * F.w * 3); const h = num(N, 188, 0, 255, 14, 205, 'h', 1), q = /^(\d+)\/(\d+)$/.exec(h || ''); o.me = {hp: m, L: nm(S(148, 110, 216, 123, 200, 1, 9)), lv: num(F, 220, y + 110, 252, y + 121, 205, 'v', 1), now: q && +q[1] <= +q[2] ? +q[1] : null, max: q && +q[1] <= +q[2] ? +q[2] : null}; }
    if (o.me && m == null && o.me.now != null) o.me.hp = o.me.now / o.me.max; if (o.me && o.me.hp == null && !num1(o.me.lv)) delete o.me; if (o.me) o.me.xp = xp(F, 168, y + 136, 80); if (o.foe && o.foe.L.flat().length < 3) delete o.foe; if (o.me && o.me.L.flat().length < 3) delete o.me;
    /* the banner with the name of the place */
    if (!o.foe && !o.me) { let k = 0; for (let x = 60; x < 250; x += 10) { const [r, g, b] = g3(F, x, y + 1); if (Math.max(r, g, b) < 60) k++; } if (k > 17) { const P = S(28, 2, 250, 19, 200, 0, 5); if (n(P) > 3 && P[0][0].x < 33) o.P = P; } }
    if (two == null || y + two + 192 > F.h) return o;
    const z = y + two, Z = (x0, y0, x1, y1, lim, out, gap) => L.seg(F, x0, z + y0, x1, z + y1, lim, out, gap);
    /* the four moves */
    /* the box "WEATHER" is only there while there is some. Rain is the one kind a real picture of is known, so the others stay unread */
    if (o.me) { let n = 0, k = 0; for (let q = 30; q < 50; q++) { if (Math.max(...g3(F, 211, z + q)) < 70) k++; for (let x = 212; x < 248; x += 3) { const [r, g, b] = g3(F, x, z + q); if (b > r + 40 && b > g + 15) n++; } } if (k > 17 && n > 220) o.wx = 'rain'; }
    if (o.me) { const M = [[19, 42], [147, 42], [19, 90], [147, 90]].map(([x, q]) => Z(x, q, x + 89, q + 14, 200, 0, 5)).map(q => ok(q) ? q : null); if (M[0]) o.M = M; }
    /* the bag: six fields with a name, a picture and "x12" */
    if (!o.M && (o.L || o.foe || o.me)) {
      const I = []; for (let i = 0; i < 6; i++) { const x = i % 2 * 128, q = (i >> 1) * 48, C = Z(57 + x, 36 + q, 110 + x, 51 + q, 200, 0, 5).flat().map(g => L.letter(g, 'b')).join(''), k = /^x(\d{1,3})$/.exec(C); if (!k) continue; const N = Z(18 + x, 15 + q, 110 + x, 30 + q, 200, 0, 5); if (ok(N)) I.push({L: N, n: +k[1]}); }
      if (I.length) { const H = L.text(Z(95, 156, 166, 173, 200, 0, 5), 'b'), t = /^HP/.test(H) ? 'hp' : /^STAT/.test(H) ? 'st' : '', G = Z(176, 164, 202, 179, 200, 0, 9).flat().map(g => L.letter(g, 'b')).filter(c => /\d/.test(c)); o.bag = {t, p: +G[0] || 0, n: +G[1] || 0, I}; } }
    if (!o.me && !o.bag) { /* the party: name, level, HP */
      const T = []; for (let i = 0; i < 6; i++) { const x = i % 2 * 128, q = 20 + (i >> 1) * 48 + i % 2 * 8, h = bar(F, x + 61, z + q + 15, 48, -1); if (h == null) continue; const k = num(F, x + 56, z + q + 17, x + 118, z + q + 32, 200, 'p'), r = /^(\d+)\/(\d+)$/.exec(k || ''), N = Z(x + 40, q - 3, x + 104, q + 11, 200, 0, 5); if (ok(N)) T.push({i, hp: h, L: N, now: r ? +r[1] : null, max: r ? +r[2] : null}); } if (T.length) o.T = T; }
    return o;
  }
  /* where the game is in the picture: looks for a text that always stands at the same place (a message, or the name of a place on its banner) */
  function find(F, places) {
    const lit = (x, y) => { for (let j = 3; j < 15; j++) { const [r, g, b] = g3(F, x, y + j); if (Math.min(r, g, b) >= 200) return 1; } return 0; };
    for (let oy = 0; oy + 192 <= F.h; oy++) for (let ox = 0; ox + 256 <= F.w; ox++) {
      if (lit(ox + 8, oy + 152) && !lit(ox + 7, oy + 152)) { const A = L.seg(F, ox + 8, oy + 152, ox + 120, oy + 169, 200, 0, 5); if (A.length > 1 && A[0][0].x === ox + 8 && /^(What will|A wild |You are c)/.test(L.text(A, 'b'))) return {ox, oy}; }
      if (lit(ox + 30, oy + 2) && !lit(ox + 29, oy + 2)) { const P = L.seg(F, ox + 28, oy + 2, ox + 250, oy + 19, 200, 0, 5); if (P.length && P[0][0].x === ox + 30 && P.flat().length > 5 && L.solve(P, places, 'b', .6)) return {ox, oy}; } }
    return null;
  }
  return {look, find, digit, DIG};
})());
