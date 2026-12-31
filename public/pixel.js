/* Reads the pixel letters of DS and GBA games in a screenshot, exactly instead of by guessing (photo.js brings the picture back to the game's own dots first and loads this file only then).
   In such a font a letter always has the same dots. Names are therefore solved like a secret code: "Magnezone" is nine shapes, of which the 4th and 8th and the 5th and 9th are the same, and only few of
   the names the guide knows look like that; the letters found that way decide the rest. It needs no font of any game, so it works in every language with an alphabet. Numbers can't be solved like that:
   they are compared with the shapes in NUM.
   PIXEL.read(canvas in the game's own dots, [names], near(text box) -> what the text reader saw there) -> [{s, n: 1 = number, x, y, X, Y}], in dots */
window.PIXEL = (() => {
  /* digits, [width, rows …], the leftmost dot of a row is the highest bit. Only shapes seen in real pictures: party and summary of Black 2, its shop, level and HP in its battles; the rest goes by holes and edges (guess) */
  const NUM = [
    { 1: [6, 12, 28, 12, 12, 12, 63], 3: [7, 63, 6, 28, 3, 99, 62], 4: [7, 14, 30, 54, 102, 127, 6], 5: [7, 126, 96, 126, 3, 99, 62], 6: [7, 62, 96, 126, 99, 99, 62], 7: [7, 127, 99, 6, 12, 24, 24] },
    { 0: [6, 30, 51, 33, 33, 33, 33, 33, 33, 33, 51, 30], 1: [3, 1, 7, 1, 1, 1, 1, 1, 1, 1, 1, 1], 2: [6, 30, 51, 33, 1, 3, 2, 4, 8, 16, 48, 63], 3: [6, 30, 51, 1, 3, 14, 3, 1, 1, 1, 51, 30], 5: [6, 31, 16, 48, 48, 62, 3, 1, 1, 1, 51, 30], 6: [6, 30, 51, 32, 32, 46, 51, 33, 33, 33, 51, 30], 8: [6, 30, 51, 33, 51, 30, 51, 33, 33, 33, 51, 30], 9: [6, 30, 51, 33, 33, 33, 51, 29, 1, 1, 51, 30] },
    { 0: [5, 14, 17, 17, 17, 17, 17, 17, 17, 17, 14], 1: [2, 1, 3, 1, 1, 1, 1, 1, 1, 1, 1], 4: [5, 6, 10, 10, 10, 10, 18, 18, 31, 2, 2] },
    { 2: [5, 14, 17, 17, 2, 4, 8, 31], 3: [5, 14, 17, 1, 6, 1, 17, 14], 4: [6, 2, 6, 10, 18, 63, 2, 2], 5: [5, 31, 16, 30, 1, 1, 17, 14] },
    { 2: [6, 14, 3, 6, 8, 24, 60], 4: [5, 9, 19, 31, 6, 6, 12], 6: [5, 7, 4, 14, 11, 27, 14], 8: [6, 14, 27, 31, 54, 54, 28] }];
  /* the letters alone, without the shadow behind them: sg 1 = light letters, -1 = dark ones */
  function mask(c, sg) {
    const w = c.width, h = c.height, a = c.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h), M = new Uint8Array(w * h); for (let i = 0; i < L.length; i++) L[i] = sg * (.35 * a[i * 4] + .5 * a[i * 4 + 1] + .15 * a[i * 4 + 2]);
    /* brightest and darkest dot around every dot: rows first, then columns */
    const run = (S, f, r, st, n, m, st2) => { const O = new Float32Array(S.length); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let v = S[j * st2 + i * st]; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) { const q = S[j * st2 + k * st]; if (f ? q > v : q < v) v = q; } O[j * st2 + i * st] = v; } return O; };
    const mx = run(run(L, 1, 6, 1, w, h, w), 1, 5, w, h, w, 1), mn = run(run(L, 0, 6, 1, w, h, w), 0, 5, w, h, w, 1); for (let i = 0; i < M.length; i++) M[i] = mx[i] - mn[i] > 60 && L[i] > mn[i] + (mx[i] - mn[i]) * .8 ? 1 : 0; return M;
  }
  /* lines of text: small shapes next to each other, cut into letters where a column is empty */
  function rows(M, w, h) {
    const on = Uint8Array.from(M), C = [], st = [];
    for (let i = 0; i < on.length; i++) { if (on[i] !== 1) continue; const P = []; st.push(i); on[i] = 2; let x0 = w, x1 = 0, y0 = h, y1 = 0; while (st.length) { const q = st.pop(), X = q % w, Y = (q - X) / w; P.push(q); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const x = X + dx, y = Y + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue; const r = y * w + x; if (on[r] === 1) { on[r] = 2; st.push(r); } } }
      if (x1 - x0 < 34 && y1 - y0 < 16) C.push({ x: x0, X: x1, y: y0, Y: y1, P }); }
    C.sort((a, b) => a.x - b.x); const G = [];
    for (const c of C) { let b = null, bg = 99; for (const g of G) { const d = c.x - g.X; if (d > 11 || c.Y < g.y - 2 || c.y > g.Y + 1 || Math.max(c.Y, g.Y) - Math.min(c.y, g.y) > 17) continue; const o = Math.min(c.Y, g.Y) - Math.max(c.y, g.y); if (o < 0 && d > 1) continue; const v = Math.max(d, 0) - o * .3; if (v < bg) { bg = v; b = g; } } if (b) { b.C.push(c); b.X = Math.max(b.X, c.X); b.y = Math.min(b.y, c.y); b.Y = Math.max(b.Y, c.Y); } else G.push({ x: c.x, X: c.X, y: c.y, Y: c.Y, C: [c] }); }
    return G.filter(g => g.Y - g.y > 3).map(g => {
      const W = g.X - g.x + 1, col = new Uint8Array(W), S = new Set(); for (const c of g.C) for (const q of c.P) { S.add(q); col[q % w - g.x] = 1; } const L = []; let a = -1;
      for (let i = 0; i <= W; i++) if (i < W && col[i]) { if (a < 0) a = i; } else if (a >= 0) { const R = []; for (let y = g.y; y <= g.Y; y++) { let v = 0; for (let x = a; x < i; x++) v = v * 2 + (S.has(y * w + g.x + x) ? 1 : 0); R.push(v); } let t = 0, e = R.length; while (!R[t]) t++; while (!R[e - 1]) e--; L.push({ x: g.x + a, X: g.x + i - 1, y: g.y + t, Y: g.y + e - 1, w: i - a, r: R.slice(t, e) }); a = -1; }
      return L; }).filter(L => L.length);
  }
  const bits = v => { let n = 0; while (v) { n += v % 2; v = Math.floor(v / 2); } return n; };
  /* how many dots two shapes differ by; 99 = another size */
  const diff = (a, b) => { if (a.w !== b.w || a.r.length !== b.r.length) return 99; let n = 0; for (let i = 0; i < a.r.length; i++) if (a.r[i] !== b.r[i]) n += a.w < 31 ? bits((a.r[i] ^ b.r[i]) >>> 0) : 9; return n; };
  /* the holes of a shape: [first row, last row] of each */
  function holes(g) {
    const w = g.w + 2, h = g.r.length + 2, M = new Uint8Array(w * h); g.r.forEach((v, y) => { for (let x = 0; x < g.w; x++) if (v >> (g.w - 1 - x) & 1) M[(y + 1) * w + x + 1] = 1; });
    const fill = i => { const st = [i]; let y0 = h, y1 = 0; M[i] = 2; while (st.length) { const q = st.pop(), x = q % w, y = (q - x) / w; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const [r, ok] of [[q - 1, x > 0], [q + 1, x < w - 1], [q - w, y > 0], [q + w, y < h - 1]]) if (ok && !M[r]) { M[r] = 2; st.push(r); } } return [y0 - 1, y1 - 1]; };
    fill(0); const H = []; for (let i = 0; i < M.length; i++) if (!M[i]) H.push(fill(i)); return H;
  }
  /* a digit by its look: how many holes and where, which edge is a full line */
  function guess(g) {
    const n = g.r.length, H = holes(g), top = bits(g.r[0]), low = bits(g.r[n - 1]), full = g.w - 1; if (g.w < 4) return '';
    if (H.length === 2) return H[0][1] < H[1][0] ? '8' : ''; if (H.length === 1) { const [a, b] = H[0], c = (a + b) / 2 / (n - 1); if (b - a + 1 >= n * .55) return '0'; if (low <= 2 && b < n - 2 && bits(g.r[b + 1]) >= full) return '4'; return c < .45 ? '9' : c > .55 ? '6' : ''; }
    if (H.length) return ''; if (low >= g.w) return top > g.w / 2 ? '2' : ''; if (top >= full) return low <= g.w / 2 ? '7' : '5'; return '';
  }
  /* the digit a shape is, '/' or '' */
  function digit(g) {
    const n = g.r.length; if (n < 5 || n > 13 || g.w > 9) return ''; let b = '', v = 99, v2 = 99; const has = new Set();
    for (const F of NUM) { let own = 0; for (const i in F) { const q = F[i]; if (q.length - 1 !== n) continue; own = 1; if (Math.abs(q[0] - g.w) > 1) continue; let e = 99; for (const s of q[0] === g.w ? [0] : [0, 1]) { let k = Math.abs(q[0] - g.w) * 1.5; for (let j = 0; j < n; j++) { const A = q[0] < g.w ? q[j + 1] << s : q[j + 1], B = q[0] > g.w ? g.r[j] << s : g.r[j]; k += bits((A ^ B) >>> 0); } if (k < e) e = k; } if (e < v) { if (b !== i) v2 = v; v = e; b = i; } else if (e < v2 && b !== i) v2 = e; } if (own && !has.size) for (const i in F) has.add(i); }
    if (!v) return b; const H = holes(g).length; if (v <= g.w * n * .055 && v2 - v > 1 && (H === ('8' === b ? 2 : '0469'.includes(b) ? 1 : 0))) return b;
    if (g.w > 2) { const P = g.r.map(x => Math.log2(x || 1)); if (g.r.every(x => bits(x) < 3 && bits(x)) && P.every((p, i) => !i || p >= P[i - 1] - .01) && P[n - 1] > P[0] + 2) return '/'; }
    /* only in the two fonts whose other digits are known: anything else is left to the text reader */
    if (!(n === 6 && g.w === 7 || n === 11 && g.w > 4 && g.w < 8)) return ''; const q = guess(g); return q && !has.has(q) ? q : '';
  }
  const gap = (a, b) => b.x - a.X - 1;
  /* the "L" of "Lv.": a full line down its left side, nothing else at the top */
  const isL = g => g.w < 13 && g.r.length > 4 && g.r.every(v => v >> (g.w - 1) & 1) && bits(g.r[0]) < 4 && bits(g.r[1]) < 4 && bits(g.r[g.r.length - 1]) > bits(g.r[0]);
  function numbers(R) {
    const out = []; for (const L of R) { const D = L.map(digit); for (let i = 0; i < L.length; i++) { if (!/\d/.test(D[i])) continue; let j = i, s = D[i]; while (j + 1 < L.length && D[j + 1] && (D[j] === '/' || D[j + 1] === '/' || Math.abs(L[j].r.length - L[j + 1].r.length) < 2) && gap(L[j], L[j + 1]) <= (D[j] === '/' || D[j + 1] === '/' ? 10 : 4)) s += D[++j];
      const m = /^(\d{1,4})(?:\/(\d{1,3}))?$/.exec(s), p = L[i - 1], z = L[j + 1], k = m && !m[2] && +m[1] <= 100 && s[0] !== '0' && p && gap(p, L[i]) <= 12 && Math.abs(p.Y - L[i].Y) < 2 ? [i - 1, i - 2, i - 3].find(q => L[q] && isL(L[q]) && Math.abs(L[q].Y - L[i].Y) < 2 && gap(L[q], L[i]) < 22 && !(L[q - 1] && gap(L[q - 1], L[q]) < 3)) : null, lv = k != null, free = !(z && gap(L[j], z) < 3);
      /* a number stands alone: letters right next to it make it part of a word */
      if (m && free && (lv || m[2] && +m[1] <= +m[2] || s.length > 1 && !(p && gap(p, L[i]) < 3))) { const q = L.slice(lv ? k : i, j + 1); out.push({ s: (lv ? 'Lv.' : '') + s, n: 1, x: q[0].x, X: q[q.length - 1].X, y: Math.min(...q.map(z => z.y)), Y: Math.max(...q.map(z => z.Y)) }); } i = j; } } return out;
  }
  /* names: T = pieces of lines that could be one, A = the names by their shape (letters and gaps) */
  function names(R, W, near) {
    const K = [], id = g => { let i = K.findIndex(k => diff(k, g) <= (g.w * g.r.length > 24 ? 1 : 0)); if (i < 0) { i = K.length; K.push(g); } return i; }, T = [];
    for (const L of R) { const Z = []; let z = null; L.forEach((g, i) => { if (!i || gap(L[i - 1], g) > 2) Z.push(z = []); z.push(g); }); const I = Z.map(q => q.map(id)); for (let a = 0; a < Z.length; a++) for (let b = a; b < Math.min(Z.length, a + 4); b++) { if (b > a && gap(Z[b - 1][Z[b - 1].length - 1], Z[b][0]) > 8) break; const g = Z.slice(a, b + 1).flat(); if (g.length < 3 || g.length > 24) continue; T.push({ sig: I.slice(a, b + 1).map(q => q.length).join(), I: I.slice(a, b + 1).flat(), x: g[0].x, X: g[g.length - 1].X, y: Math.min(...g.map(q => q.y)), Y: Math.max(...g.map(q => q.Y)) }); } }
    const A = new Map(); for (const n of W) for (const s of new Set([n, n.toUpperCase()])) { const k = s.split(' ').map(q => [...q].length).join(), l = A.get(k); if (l) l.push([s, n]); else A.set(k, [[s, n]]); }
    for (const t of T) { const seen = near(t); t.C = []; for (const [s, n] of A.get(t.sig) || []) { const c = [...s.replace(/ /g, '')], a = new Map(), b = new Map(); let ok = 1; for (let i = 0; i < c.length && ok; i++) { const g = t.I[i]; if (a.has(g) ? a.get(g) !== c[i] : b.has(c[i])) ok = 0; a.set(g, c[i]); b.set(c[i], g); } if (ok) { const h = Math.max(0, ...seen.map(q => like(q, n))); t.C.push({ c, n, h }); } } }
    /* the best explanation: letters every sure name agrees on. F = shape -> letter, OT = which names say so (a name can't confirm itself) */
    let F = new Map(), OT = new Map(); const pick = t => { let B = null, two = -99; const D = [...new Set(t.I)], back = new Map([...F].map(([g, l]) => [l, g])); for (const q of t.C) { let k = 0, no = 0; for (const g of D) { const l = q.c[t.I.indexOf(g)]; if (F.has(g)) { if (F.get(g) !== l) no++; else if (OT.get(g + ' ' + l).size > (OT.get(g + ' ' + l).has(q.n) ? 1 : 0)) k++; } else if (back.has(l)) no++; } const e = { ...q, k: k / D.length, no, v: k / D.length + q.h * 1.2 - 9 * no }; if (!B || e.v > B.v) { two = B ? B.v : -99; B = e; } else if (e.v > two) two = e.v; } return B && { ...B, m: B.v - two }; };
    for (let it = 0; it < 7; it++) { const V = new Map(), O = new Map(); for (const t of T) { const p = t.p = pick(t); if (!p || p.no || p.m < .15 || !(p.h > .87 || p.k > .74 || p.k > .4 && p.h > .5)) { t.p = null; continue; } p.c.forEach((l, i) => { const k = t.I[i] + ' ' + l; V.set(k, (V.get(k) || 0) + p.h + p.k + .1); if (!O.has(k)) O.set(k, new Set()); O.get(k).add(p.n); }); }
      const N = new Map(), used = new Set(); for (const [k] of [...V].sort((a, b) => b[1] - a[1])) { const j = k.indexOf(' '), g = +k.slice(0, j), l = k.slice(j + 1); if (N.has(g) || used.has(l)) continue; N.set(g, l); used.add(l); } const same = N.size === F.size && [...N].every(([g, l]) => F.get(g) === l); F = N; OT = O; if (same && it > 1) break; }
    /* blurred here and there: the same letters with a few dots wrong */
    const al = new Map([...F].map(([g, l]) => [l, K[g]])); for (const t of T) { if (t.p) continue; let B = null, two = 99; for (const [s, n] of A.get(t.sig) || []) { const c = [...s.replace(/ /g, '')]; let e = 0, k = 0; c.forEach((l, i) => { const q = al.get(l); if (!q) return; const g = K[t.I[i]], d = diff(q, g); k++; e += d > 98 ? Math.abs(q.w - g.w) < 2 && Math.abs(q.r.length - g.r.length) < 2 ? 5 : 40 : d; }); if (k < c.length * .74 || k < 4) continue; e = e / k; if (!B || e < B.e) { two = B ? B.e : 99; B = { e, n, k: k / c.length, h: Math.max(0, ...near(t).map(q => like(q, n))), v: 1 }; } else if (e < two) two = e; } if (B && B.e < 2.2 && two - B.e > 1.2) t.p = B; }
    const out = T.filter(t => t.p).sort((a, b) => b.I.length - a.I.length), U = []; for (const t of out) if (!U.some(u => t.y <= u.Y && t.Y >= u.y && t.x <= u.X && t.X >= u.x)) U.push(t); return U.map(t => ({ s: t.p.n, x: t.x, X: t.X, y: t.y, Y: t.Y, v: t.p.v, k: t.p.k, h: t.p.h }));
  }
  /* 0 … 1: how close the text reader's words are to a name */
  function like(a, b) { a = a.toLowerCase(); b = b.toLowerCase(); const n = a.length, m = b.length; if (!n || !m) return 0; let p = Array.from({ length: m + 1 }, (_, i) => i); for (let i = 1; i <= n; i++) { const c = [i]; for (let j = 1; j <= m; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return 1 - p[m] / Math.max(n, m); }
  function read(c, W, near) { const out = []; for (const sg of [1, -1]) { const R = rows(mask(c, sg), c.width, c.height), N = names(R, W, near); out.push(...N, ...numbers(R).filter(q => !N.some(t => q.y <= t.Y && q.Y >= t.y && q.x <= t.X && q.X >= t.x))); } return out; }
  return { read, mask, rows, numbers, digit, guess, NUM };
})();
