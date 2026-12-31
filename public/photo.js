/* Reads a team from screenshots or photos, on the device itself: no service, the pictures never leave the phone.
   PHOTO.read(files, {names, forms, fits, lang, on}) -> {mons: [...], nicks: [...], lang}
   names = {p, m, a, i, n, t}: lists of [key, {language: name}] (Pokémon, moves, abilities, items, natures, types).
   forms(key) = every form that shares the name in the game; fits(key, mon) = how well a form fits what was read (more is better).
   The text recognition is Tesseract (Apache 2.0) from jsDelivr, about 7 MB, loaded only when somebody reads a picture. */
window.PHOTO = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/', OCRL = { ja: 'jpn', ko: 'kor', zh: 'chi_sim', 'zh-TW': 'chi_tra' };
  let W = null, WL = '', LIB = null;
  const lib = () => LIB = LIB || new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + 'tesseract.js@7.0.0/dist/tesseract.min.js'; s.onload = ok; s.onerror = () => { LIB = null; s.remove(); no(new Error('lib')); }; document.head.append(s); });
  async function worker(lang) {
    const l = OCRL[lang] || 'eng'; if (W && WL === l) return W; if (W) { try { await W.terminate(); } catch (e) { } W = null; }
    await lib(); W = await Tesseract.createWorker(l, 1, { errorHandler: () => { } }); WL = l; await W.setParameters({ tessedit_pageseg_mode: '11' }); return W;
  }
  /* ---------- text ---------- */
  const CJ = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  const plain = s => String(s).toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/♀/g, 'f').replace(/♂/g, 'm').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, '');
  /* letters different by at most x */
  function dist(a, b, x) {
    const n = a.length, m = b.length; if (Math.abs(n - m) > x) return 99; let p = Array.from({ length: m + 1 }, (_, i) => i);
    for (let i = 1; i <= n; i++) { const c = [i]; let lo = i; for (let j = 1; j <= m; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (c[j] < lo) lo = c[j]; } if (lo > x) return 99; p = c; }
    return p[m];
  }
  const slack = (n, cj) => cj ? (n > 3 ? 1 : 0) : n < 4 ? 0 : n < 7 ? 1 : n < 11 ? 2 : 3;
  /* ---------- pictures ---------- */
  async function load(f) { if (window.createImageBitmap) try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { } const i = new Image(); i.src = URL.createObjectURL(f); await i.decode(); return i; }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }, ctx = c => { const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return x; };
  const sized = (b, m) => { const z = m / Math.max(b.width, b.height), c = canvas(b.width * z, b.height * z); ctx(c).drawImage(b, 0, 0, c.width, c.height); return c; };
  /* light letters stand out from what is around them, whatever the light in the room: dark letters on white */
  function local(c) {
    const w = c.width, h = c.height, o = canvas(w, h), x = ctx(o), s = canvas(w / 28, h / 28), sx = ctx(s); sx.drawImage(c, 0, 0, s.width, s.height); x.imageSmoothingQuality = 'medium'; x.drawImage(s, 0, 0, w, h);
    const m = x.getImageData(0, 0, w, h).data, d = ctx(c).getImageData(0, 0, w, h), a = d.data, L = (z, q) => .35 * z[q] + .55 * z[q + 1] + .1 * z[q + 2];
    for (let q = 0; q < a.length; q += 4) { const v = L(a, q), l = L(m, q); a[q] = a[q + 1] = a[q + 2] = 255 - Math.max(0, Math.min(255, (v - l - 22) * 3.4)); }
    x.putImageData(d, 0, 0); return o;
  }
  /* finds the lines of text itself: letters stand out from what is around them (light or dark ones), have about the same height and stand in a row.
     They are laid out below each other in black on white, which the text recognition reads far better than a colourful screen. -> {c, R: [{y, h, x0, y0, z}]} */
  function strips(c, lim) {
    const w = c.width, h = c.height, s = canvas(w / 24, h / 24); ctx(s).drawImage(c, 0, 0, s.width, s.height); const o = canvas(w, h), x = ctx(o); x.imageSmoothingQuality = 'medium'; x.drawImage(s, 0, 0, w, h);
    const m = x.getImageData(0, 0, w, h).data, a = ctx(c).getImageData(0, 0, w, h).data, V = new Int16Array(w * h); for (let q = 0, i = 0; i < V.length; i++, q += 4) V[i] = .35 * (a[q] - m[q]) + .55 * (a[q + 1] - m[q + 1]) + .1 * (a[q + 2] - m[q + 2]);
    const L = [], lo = lim ? lim[0] : Math.max(7, h * .0062), hi = lim ? lim[1] : h * .06, st = new Int32Array(w * h);
    for (const sg of [1, -1]) {
      const on = new Uint8Array(w * h), C = []; for (let i = 0; i < V.length; i++) on[i] = V[i] * sg > 26 ? 1 : 0;
      for (let i = 0; i < on.length; i++) { if (on[i] !== 1) continue; let n = 0, k = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[n++] = i; on[i] = 2; while (n) { const q = st[--n], X = q % w, Y = (q - X) / w; k++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (X && on[q - 1] === 1) { on[q - 1] = 2; st[n++] = q - 1; } if (X < w - 1 && on[q + 1] === 1) { on[q + 1] = 2; st[n++] = q + 1; } if (Y && on[q - w] === 1) { on[q - w] = 2; st[n++] = q - w; } if (Y < h - 1 && on[q + w] === 1) { on[q + w] = 2; st[n++] = q + w; } }
        const W = x1 - x0 + 1, H = y1 - y0 + 1; if (H < lo * .55 || H > hi || W > H * 7 || k < W * H * .12 || k < 8) continue; C.push({ x: x0, y: y0, X: x1, Y: y1, h: H, w: W }); }
      C.sort((p, q) => p.x - q.x); const G = [];
      for (const z of C) { if (z.h < lo) continue; let b = null; for (let i = G.length - 1; i >= 0 && i > G.length - 400; i--) { const g = G[i], d = z.x - g.X, mh = Math.max(z.h, g.lh); if (d < mh * .95 && d > -mh * .4 && Math.min(z.Y, g.lY) - Math.max(z.y, g.ly) > Math.min(z.h, g.lh) * .55 && mh < Math.min(z.h, g.lh) * 2.1 && (!b || g.X > b.X)) b = g; } if (b) { b.n++; b.X = Math.max(b.X, z.X); b.y = Math.min(b.y, z.y); b.Y = Math.max(b.Y, z.Y); b.lh = z.h; b.ly = z.y; b.lY = z.Y; b.hs.push(z.h); b.P.push([(z.x + z.X) / 2, z.Y]); } else G.push({ P: [[(z.x + z.X) / 2, z.Y]], x: z.x, X: z.X, y: z.y, Y: z.Y, lh: z.h, ly: z.y, lY: z.Y, n: 1, hs: [z.h] }); }
      for (const g of G) { const H = g.Y - g.y + 1, W = g.X - g.x + 1; if (g.n < 3 && !(g.n === 2 && W > H * .7) || W < H * .9 || H > hi * 1.3) continue; g.hs.sort((p, q) => p - q); const e = g.hs[g.hs.length >> 1]; const S2 = []; for (let i = 0; i < g.P.length; i++) for (let j = i + 1; j < g.P.length; j++) if (g.P[j][0] - g.P[i][0] > e * 1.5) S2.push((g.P[j][1] - g.P[i][1]) / (g.P[j][0] - g.P[i][0])); S2.sort((p, q) => p - q); L.push({ x: g.x, X: g.X, y: g.y, Y: g.Y, sl: S2.length > 2 ? S2[S2.length >> 1] : null, sg, v: g.hs.filter(q => Math.abs(q - e) < e * .45).length / Math.sqrt(g.n), n: g.n }); }
    }
    L.sort((p, q) => q.v - p.v); const T = L.slice(0, 110), K = 46, pad = 10, R = []; let y = 14, W = 0; for (const t of T) { t.z = K / (t.Y - t.y + 1); W = Math.max(W, (t.X - t.x + 1) * t.z); t.py = y; y += K + pad * 3; } if (!T.length) return null;
    const out = canvas(Math.min(2400, W + 60), y), g = ctx(out); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height);
    for (const t of T) { const px = Math.ceil(pad / t.z), sx = Math.max(0, t.x - px), sy = Math.max(0, t.y - px), sw = Math.min(w, t.X + px) - sx, sh = Math.min(h, t.Y + px) - sy, q = canvas(sw, sh), d = ctx(q).createImageData(sw, sh), vs = []; for (let Y = t.y; Y <= t.Y; Y += 2) for (let X = t.x; X <= t.X; X += 2) vs.push(V[Y * w + X] * t.sg); vs.sort((p, q) => q - p); const f = Math.max(1.6, Math.min(8, 250 / Math.max(20, vs[vs.length * .06 | 0] - 12))); for (let Y = 0; Y < sh; Y++) for (let X = 0; X < sw; X++) { const v = 255 - Math.max(0, Math.min(255, (V[(sy + Y) * w + sx + X] * t.sg - 12) * f)), i = (Y * sw + X) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } ctx(q).putImageData(d, 0, 0); g.drawImage(q, 20, t.py - pad, sw * t.z, sh * t.z); R.push({ sl: t.sl, a: t.py - pad * 1.5, b: t.py + K + pad * 1.5, sx, sy, z: t.z, y0: t.py - pad }); }
    return { c: out, R };
  }
  async function neat(w, c, lim) {
    const s = strips(c, lim), out = []; if (!s) return out; await w.setParameters({ tessedit_pageseg_mode: '6' }); let A; try { A = await ocr(w, s.c); } finally { await w.setParameters({ tessedit_pageseg_mode: '11' }); }
    for (const l of A) { const r = s.R.find(q => l.cy > q.a && l.cy < q.b); if (!r) continue; const f = b => { b.x = (b.x - 20) / r.z + r.sx; b.X = (b.X - 20) / r.z + r.sx; b.y = (b.y - r.y0) / r.z + r.sy; b.Y = (b.Y - r.y0) / r.z + r.sy; b.cx = (b.x + b.X) / 2; b.cy = (b.y + b.Y) / 2; b.h = b.Y - b.y; }; l.w.forEach(f); f(l); l.bl = r.sl == null ? null : { x0: l.x, x1: l.X, y0: l.cy, y1: l.cy + r.sl * (l.X - l.x) }; out.push(l); }
    return out;
  }
  const box = b => ({ x: b.x0, y: b.y0, X: b.x1, Y: b.y1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, h: b.y1 - b.y0 });
  async function ocr(w, c) { const out = [], R = await w.recognize(c, {}, { blocks: true }); for (const b of R.data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) { const ws = l.words.map(z => Object.assign({ s: z.text, c: z.confidence }, box(z.bbox))).filter(z => z.s.trim()); if (ws.length && l.confidence > 8) out.push(Object.assign({ s: l.text.trim(), c: l.confidence, w: ws, bl: l.baseline }, box(l.bbox))); } return out; }
  /* a photo of a screen: where the text is and how the lines lean (the lean changes from top to bottom when it was taken from the side). null = a straight screenshot */
  function lean(Ls, c) {
    const T = Ls.filter(l => l.c > 45 && plain(l.s).length > 3 && l.h < c.height * .08); if (T.length < 4) return null;
    const P = T.filter(l => l.bl && l.X - l.x > l.h * 3).map(l => ({ y: l.cy / c.height - .5, a: (l.bl.y1 - l.bl.y0) / Math.max(1, l.bl.x1 - l.bl.x0), w: l.X - l.x })).filter(p => Math.abs(p.a) < .35);
    let a = 0, b = 0; for (let it = 0, Q = P; it < 3 && Q.length > 2; it++) { let W0 = 0, Y = 0, A = 0, YY = 0, YA = 0; for (const p of Q) { W0 += p.w; Y += p.w * p.y; A += p.w * p.a; YY += p.w * p.y * p.y; YA += p.w * p.y * p.a; } const D = W0 * YY - Y * Y; b = D > W0 * W0 * .004 ? (W0 * YA - Y * A) / D : 0; a = (A - b * Y) / W0; const E = Q.map(p => Math.abs(p.a - a - b * p.y)).sort((x, y) => x - y)[Q.length >> 1]; Q = P.filter(p => Math.abs(p.a - a - b * p.y) <= Math.max(.008, E * 2.5)); }
    const U = T.filter(l => l.c > 62 || l.X - l.x > l.h * 4), x0 = Math.min(...U.map(l => l.x)), x1 = Math.max(...U.map(l => l.X)), y0 = Math.min(...U.map(l => l.y)), y1 = Math.max(...U.map(l => l.Y)); return { a, b, x0: x0 / c.width, x1: x1 / c.width, y0: y0 / c.height, y1: y1 / c.height };
  }
  /* cut out and straightened: strip by strip, each moved and stretched by how much the lines lean there */
  function straight(b, g) {
    const W0 = b.width, H0 = b.height, px = .05, x0 = Math.max(0, g.x0 - px) * W0, x1 = Math.min(1, g.x1 + px) * W0, y0 = Math.max(0, g.y0 - px * 1.4) * H0, y1 = Math.min(1, g.y1 + px * 1.4) * H0, z = 2100 / (x1 - x0), c = canvas((x1 - x0) * z, (y1 - y0) * z), x = ctx(c), mx = (x0 + x1) / 2, st = 6;
    /* source y = y + dx * (a + b * (y / H - .5)) */
    for (let X = 0; X < c.width; X += st) { const sx = x0 + X / z, dx = sx + st / z / 2 - mx, k = 1 + dx * g.b / H0, o = dx * (g.a - g.b / 2); x.drawImage(b, sx, y0 * k + o, st / z, (y1 - y0) * k, X, 0, st + .6, c.height); } return c;
  }
  /* a screenshot of a DS or GBA game that the emulator has enlarged (by 4, by 4.2 …): brought back to the size the game drew it in, one dot per dot. Every edge then stands on the same grid: p = how far
     its lines are apart, o = where it begins, v = how much of the picture's edges stand on it (0 … 1). null = no such picture (photos, newer games).
     Enlarged softly there are no edges, but every dot's middle is a bend: the same search with how much the slope changes (e = 1) */
  function dots(b) {
    const w = b.width, h = b.height; if (w * h > 8e6 || Math.max(w, h) > 4200 || Math.max(w, h) < 500) return null; /* phones go up to 1644 x 3840; bigger = a photo from a camera */ const a = ctx(sized(b, Math.max(w, h))).getImageData(0, 0, w, h).data;
    const grid = (n, m, at, e2, p0) => { const G = new Float64Array(n); let S = 0; for (let j = 1; j < m; j += 3) for (let i = 1; i < n - e2; i++) { const q = at(i, j) * 4, r = at(i - 1, j) * 4, t = at(i + e2, j) * 4, D = e2 ? k => Math.abs(2 * a[q + k] - a[r + k] - a[t + k]) : k => Math.abs(a[q + k] - a[r + k]), d = D(0) + D(1) + D(2); if (d > (e2 ? 12 : 24)) { G[i] += d; S += d; } }
      if (!S) return null; const P = []; for (let p = p0 ? p0 * .996 : 1.9; p < (p0 ? p0 * 1.004 : 13); p += p * p / n / 5) { let x = 0, y = 0; const k = 2 * Math.PI / p; for (let i = 1; i < n; i++) if (G[i]) { x += G[i] * Math.cos(k * i); y += G[i] * Math.sin(k * i); } P.push({ p, v: Math.hypot(x, y) / S, o: Math.atan2(y, x) / k }); }
      const mx = Math.max(...P.map(q => q.v)); let e = null; for (const q of P) if (q.v > mx * .88) { if (!e || q.p > e.p * 1.15 || q.v > e.v) e = q; }
      /* sure = nothing else comes close (and it isn't the 8 dot blocks of a JPEG, or a part of them) */
      if (e) e.sure = e.v > .12 && [8, 4, 8 / 3, 2].every(k => Math.abs(e.p - k) > .03) && P.every(q => q.v < e.v * .75 || [1, 2, 3, 4, .5].some(k => Math.abs(q.p * k / e.p - 1) < .04)); return e; };
    const fx = (i, j) => j * w + i, fy = (i, j) => i * w + j; let e = 0, X = grid(w, h, fx, 0), Y = X && (X.v > .5 || X.v > .3 && X.sure) && grid(h, w, fy, 0);
    if (!Y || !(X.v > .5 && Y.v > .5 || X.v > .3 && X.sure && Y.sure && Math.abs(X.p / Y.p - 1) < .01) || Math.abs(X.p / Y.p - 1) > .3) { e = 1; X = grid(w, h, fx, 1); if (!X || X.v < .12) return null; Y = grid(h, w, fy, 1); if (!Y) return null; const two = X.sure && Y.sure && Math.abs(X.p / Y.p - 1) < .003; /* both directions say the same */ if (X.v > Y.v) Y = grid(h, w, fy, 1, X.p); else X = grid(w, h, fx, 1, Y.p); if (!two && (Math.max(X.v, Y.v) < .4 || Math.min(X.v, Y.v) < .25) || Math.abs(X.p - 8) < .04) return null; /* 8 = the blocks of a JPEG */ }
    const N = (g, n) => { const o = ((g.o - e * g.p / 2 + (e ? .5 : 0)) % g.p + g.p) % g.p, k0 = o > g.p * .5 ? -1 : 0, L = []; for (let k = k0; ; k++) { const x = o + (k + .5) * g.p; if (x >= n - .5) break; if (x >= 0) L.push(Math.min(n - 1, Math.floor(x))); } return L; }, A = N(X, w), B = N(Y, h), c = canvas(A.length, B.length), x = ctx(c), d = x.createImageData(c.width, c.height);
    B.forEach((y, j) => A.forEach((u, i) => { const q = (y * w + u) * 4, t = (j * c.width + i) * 4; for (let k = 0; k < 4; k++) d.data[t + k] = a[q + k]; })); x.putImageData(d, 0, 0); c.grid = {A, B, w, h}; /* where in the picture each dot is (Live asks the app for just these) */ return c;
  }
  /* -> the text of a picture and the picture it was read in */
  /* the letters of a DS or GBA game, dot by dot (glyphs.js): c = picture in the game's own dots, z = how much bigger the lines L were read */
  let PX = null; const pix = () => window.PIXEL ? Promise.resolve() : PX = PX || new Promise(ok => { const s = document.createElement('script'), me = [...document.scripts].find(q => /\/photo\.js/.test(q.src)); s.src = me ? me.src.replace('photo.js', 'glyphs.js') : '../glyphs.js'; s.onload = s.onerror = () => { if (!window.PIXEL) PX = null; ok(); }; document.head.append(s); });
  async function exact(c, z, L, W) {
    await pix(); if (!window.PIXEL) return []; const near = t => { const cy = (t.y + t.Y) / 2 * z, h = (t.Y - t.y + 1) * z, out = []; for (const l of L) { if (Math.abs(l.cy - cy) > h * .6) continue; const ws = l.w.filter(q => q.X > t.x * z - h * .4 && q.x < t.X * z + h * .4).map(q => q.s.replace(/[^\p{L}\p{N}.'’-]/gu, '')).filter(Boolean); if (ws.length) { out.push(ws.join(' ')); if (ws.length > 1) out.push(...ws); } } return out; };
    return PIXEL.read(c, W, near).map(t => { const b = { x: t.x * z, y: t.y * z, X: (t.X + 1) * z, Y: (t.Y + 1) * z }; Object.assign(b, { cx: (b.x + b.X) / 2, cy: (b.y + b.Y) / 2, h: b.Y - b.y, c: 99, e: 1 }); const ws = t.s.split(' '), u = (b.X - b.x) / t.s.length; let at = 0; const w = ws.map(s => { const q = { ...b, s, x: b.x + at * u, X: b.x + (at + s.length) * u }; q.cx = (q.x + q.X) / 2; at += s.length + 1; return q; }); return { ...b, s: t.s, w }; });
  }
  async function lines(w, b, fast, W) {
    const nat = fast ? null : b.width < 257 && b.height < 400 ? sized(b, Math.max(b.width, b.height)) : dots(b); if (nat) b = nat;
    const m = Math.max(b.width, b.height); let c = sized(b, nat ? Math.min(m * 4, 2500) : m < 1000 ? Math.min(m * 4, 1600) : Math.min(m < 1500 ? m * 1.5 : m, 2600)), N = await neat(w, c);
    const full = nat || m < 520 || Math.abs(b.width / b.height - 16 / 9) < .02 && Math.abs(b.width / 480 - Math.round(b.width / 480)) < .01; /* full = a screenshot: nothing to straighten */
    let g = lean(N, c), out = Math.abs(b.width / b.height - 16 / 9) > .2 && m > 2300, cutd = 0; const bent = g => g && (Math.abs(g.a) > .008 || Math.abs(g.b) > .02 || g.x1 - g.x0 < .72 || out);
    for (let it = 0; it < 2 && !full && bent(g); it++) { /* only a few words read: cut out with a lot of room around them, read again, then once more */
      const few = g.x1 - g.x0 < .5 || g.y1 - g.y0 < .28, q = few ? .22 : 0; c = straight(it ? c : b, { ...g, x0: g.x0 - q, x1: g.x1 + q, y0: g.y0 - q, y1: g.y1 + q }); N = await neat(w, c); cutd = 1; out = 0; if (!few) break; g = lean(N, c); }
    if (!cutd && c.width > 1920) { const z = 1920 / c.width; c = sized(b, 1920); for (const l of N) for (const q of [l, ...l.w]) for (const k of ['x', 'y', 'X', 'Y', 'cx', 'cy', 'h']) q[k] *= z; }
    const L = fast ? N : (await ocr(w, c)).concat(await ocr(w, local(c)), N); if (nat && W) L.push(...await exact(nat, c.width / nat.width, L, W)); return { c, L };
  }
  /* a part of the picture once more, twice as big */
  async function again(w, c, x, y, X, Y) {
    x = Math.max(0, x); y = Math.max(0, y); X = Math.min(c.width, X); Y = Math.min(c.height, Y); const z = 2, q = canvas((X - x) * z, (Y - y) * z); ctx(q).drawImage(c, x, y, X - x, Y - y, 0, 0, q.width, q.height); const out = [], back = b => Object.assign(b, { x: b.x / z + x, y: b.y / z + y, X: b.X / z + x, Y: b.Y / z + y, cx: b.cx / z + x, cy: b.cy / z + y, h: b.h / z });
    for (const pic of [q, local(q)]) for (const l of await ocr(w, pic)) { l.w.forEach(back); l.r = 1; out.push(back(l)); }
    return out;
  }
  /* one short piece of text: letters 40 dots high, once as it is and once softened (hard dots look like other letters) */
  async function spot(w, c, x, y, X, Y) {
    x = Math.max(0, x); y = Math.max(0, y); X = Math.min(c.width, X); Y = Math.min(c.height, Y); const z = 76 / Math.max(4, Y - y), W = (X - x) * z, H = (Y - y) * z, out = []; if (W < 8 || W > 1500) return out;
    const q = canvas(W + 40, H + 40), g = ctx(q), k = c.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data; g.fillStyle = `rgb(${k[0]},${k[1]},${k[2]})`; g.fillRect(0, 0, q.width, q.height); g.drawImage(c, x, y, X - x, Y - y, 20, 20, W, H); const f = canvas(q.width, q.height), e = ctx(f); e.filter = 'blur(2px)'; e.drawImage(q, 0, 0);
    await w.setParameters({ tessedit_pageseg_mode: '7' }); try { for (const pic of [q, local(q), local(f)]) for (const l of await ocr(w, pic)) { const back = b => { for (const a of ['x', 'X', 'cx']) b[a] = (b[a] - 20) / z + x; for (const a of ['y', 'Y', 'cy']) b[a] = (b[a] - 20) / z + y; b.h /= z; return b; }; l.w.forEach(back); back(l); out.push(l); } } finally { await w.setParameters({ tessedit_pageseg_mode: '11' }); } return out;
  }
  /* ---------- finding names ---------- */
  function index(names, langs) { const X = []; for (const k in names) for (const [key, N] of names[k]) { const by = new Map(); for (const l of langs) { const p = plain(N[l] || ''); if (p) by.set(p, (by.get(p) || []).concat(l)); } for (const [p, ls] of by) X.push({ k, key, p, ls, cj: CJ.test(p) }); } const L = new Map(); for (const e of X) { const a = L.get(e.p.length); a ? a.push(e) : L.set(e.p.length, [e]); } return L; }
  /* every name a line can stand for: some neighbouring words of it, with only signs or bits of icons left over */
  function hits(L, ix) {
    const out = [], ws = L.w, cj = CJ.test(L.s), T = [];
    if (cj) { const s = plain(L.s); for (let n = Math.min(s.length, 14); n > 1; n--) for (let i = 0; i + n <= s.length; i++) if (s.length - n <= 5) T.push({ p: s.slice(i, i + n), b: L, c: L.c, left: s.length - n }); }
    else for (let i = 0; i < ws.length; i++) for (let j = i; j < Math.min(ws.length, i + 5); j++) {
      const rest = ws.filter((_, q) => q < i || q > j).map(z => plain(z.s)).filter(z => z && !/^\d+$/.test(z)); if (rest.some(z => z.length > 4) || rest.join('').length > 7) continue; const a = ws[i], b = ws[j], p = plain(ws.slice(i, j + 1).map(z => z.s).join(''));
      if (p.length > 1) T.push({ p, c: ws.slice(i, j + 1).reduce((q, z) => q + z.c, 0) / (j - i + 1), left: rest.join('').length, b: { x: a.x, y: Math.min(a.y, b.y), X: b.X, Y: Math.max(a.Y, b.Y), cx: (a.x + b.X) / 2, cy: (a.cy + b.cy) / 2, h: Math.max(a.h, b.h) } });
    }
    for (const t of T) { if (SM.has(t.p) || LAB.has(t.p)) continue; const n = t.p.length, sl = slack(n, cj); for (let m = Math.max(2, n - sl); m <= n + sl; m++) for (const e of ix.get(m) || []) { const mx = Math.min(sl, slack(m, cj)), d = e.p === t.p ? 0 : mx && !(m < 7 && t.c < 45) ? dist(t.p, e.p, mx) : 99; if (d <= mx) out.push({ e, d, q: e.p.length - d * 2.5 - t.left * .4, b: t.b, c: t.c }); } }
    out.sort((a, b) => b.q - a.q); return out;
  }
  /* ---------- stats ---------- */
  const SL = [['hp', 'kp', 'pv', 'ps'], ['attack', 'angriff', 'attaque', 'ataque', 'attacco', 'こうげき', '공격', '攻击', '攻擊'], ['defense', 'defence', 'vert', 'verteidigung', 'defensa', 'difesa', 'ぼうぎょ', '방어', '防御', '防禦'],
    ['spatk', 'spattack', 'spang', 'spangriff', 'spezialangriff', 'atqspe', 'attspe', 'attaquespe', 'atesp', 'ataqueesp', 'attsp', 'attspec', 'attaccosp', 'とくこう', '특수공격', '특공', '特攻'], ['spdef', 'spdefense', 'spvert', 'spverteidigung', 'spezialverteidigung', 'defspe', 'defensespe', 'defesp', 'defensaesp', 'difsp', 'difspec', 'difesasp', 'とくぼう', '특수방어', '특방', '特防'], ['speed', 'initiative', 'init', 'vitesse', 'velocidad', 'velocita', 'すばやさ', '스피드', '速度']], SM = new Map(SL.flatMap((a, i) => a.map(x => [x, i])));
  /* words on the screens that are no names, however close they come ("Defense" is nearly Dedenne, "Ability" nearly Agility) */
  const LAB = new Set(['ability', 'abilities', 'fahigkeit', 'fahigkeiten', 'talent', 'talents', 'habilidad', 'habilidades', 'abilita', 'moves', 'move', 'attacken', 'attacke', 'capacites', 'capacite', 'movimientos', 'movimiento', 'mosse', 'mossa', 'item', 'helditem', 'objet', 'objeto', 'strumento', 'nature', 'wesen', 'naturaleza', 'natura', 'statpoints', 'statalignment', 'statuspunkte', 'summary', 'bericht', 'level', 'status', 'party', 'team', 'box', 'boxes', 'boxen', 'confirm', 'cancel', 'back', 'done', 'swap', 'quickmenu', 'showsummary', 'offline', 'online', 'とくせい', '特性', 'わざ', '技', 'もちもの', '持ち物', 'せいかく', '性格', '특성', '기술', '도구', '성격', '招式', '道具'].map(plain));
  function statsOf(Ls, c) {
    const lab = [], num = [], put = (i, b, f) => { const o = lab.find(z => z.i === i && Math.abs(z.b.cx - b.cx) < c.width * .06 && Math.abs(z.b.cy - b.cy) < b.h); if (!o) lab.push({ i, b, f }); };
    for (const L of Ls) { const ws = L.w; for (let i = 0; i < ws.length; i++) for (let j = Math.min(ws.length, i + 3) - 1; j >= i; j--) { const p = plain(ws.slice(i, j + 1).map(z => z.s).join('')), s = SM.get(p); if (s == null) continue; put(s, { x: ws[i].x, y: ws[i].y, X: ws[j].X, Y: ws[j].Y, cx: (ws[i].x + ws[j].X) / 2, cy: ws[i].cy, h: ws[i].h }); i = j; break; }
      for (const z of ws) { const m = /^[^\d]{0,2}(\d{1,3})(?:\/(\d{1,3}))?[^\d]{0,2}$/.exec(z.s); if (m && z.c > 5 && !num.some(q => Math.abs(q.b.cx - z.cx) < 12 && Math.abs(q.b.cy - z.cy) < 12 && q.c >= z.c)) num.push({ v: +(m[2] || m[1]), two: !!m[2], b: z, c: z.c }); } }
    if (new Set(lab.map(x => x.i)).size < 4) return null; const P = [];
    /* every number that was read in the row of a stat, bits of the bars next to it included: who knows the stat formula can tell which ones are right */
    const rows = [0, 1, 2, 3, 4, 5].map(i => { const R = new Map(); for (const l of lab) if (l.i === i) for (const L of Ls) for (const z of L.w) { if (Math.abs(z.cy - l.b.cy) > Math.max(l.b.h, 18) * .75 || z.cx < l.b.cx || z.x - l.b.X > c.width * .36) continue; for (const d of z.s.match(/\d+/g) || []) for (const q of d.length < 4 ? [d] : [d.slice(0, 3), d.slice(-3)]) R.set(+q, (R.get(+q) || 0) + 1); } return [...R.keys()]; });
    for (const l of lab) for (const n of num) { if (l.i && n.two) continue; const dx = n.b.cx - l.b.cx, dy = n.b.cy - l.b.cy, h = Math.max(l.b.h, n.b.h * .9, 18), below = dy > h * .5 && dy < h * 3 && Math.abs(dx) < c.width * .07, right = Math.abs(dy) < h * .8 && dx > 0 && dx < c.width * .32; if (below || right) P.push({ l, n, d: (below ? dy + Math.abs(dx) * .6 : dx * .5 + Math.abs(dy) * 2) - n.c * .1 }); }
    P.sort((a, b) => a.d - b.d); const st = [, , , , , ,].fill(null), at = [], pair = Q => { const uL = new Set(), uN = new Set(); return Q.filter(p => !uL.has(p.l.i) && !uN.has(p.n) && (uL.add(p.l.i), uN.add(p.n), true)); };
    /* the number stands at the same distance from its label for every stat: one that doesn't belongs to another stat */
    const off = p => [p.n.b.cx - p.l.b.cx, p.n.b.cy - p.l.b.cy], P1 = pair(P).map(off), md = i => P1.map(q => q[i]).sort((a, b) => a - b)[P1.length >> 1], mx = md(0), my = md(1);
    for (const p of pair(P1.length > 3 ? P.filter(p => { const [x, y] = off(p); return Math.abs(x - mx) < c.width * .05 && Math.abs(y - my) < Math.max(p.l.b.h, 18) * .9; }) : P)) { st[p.l.i] = p.n.v; at[p.l.i] = [p.l.b, p.n.b]; }
    /* the nature's little arrows: red next to the raised stat, blue next to the lowered one */
    const g = c.getContext('2d'), pad = Math.round(c.width / 1920 * 34), R = [], B = [];
    for (let i = 1; i < 6; i++) { if (!at[i]) continue; const [a, b] = at[i], x = Math.max(0, Math.min(a.x, b.x) - pad), y = Math.max(0, Math.min(a.y, b.y) - 4), d = g.getImageData(x, y, Math.min(c.width - x, Math.max(a.X, b.X) + pad - x), Math.min(c.height - y, Math.max(a.Y, b.Y) + 4 - y)).data; let r = 0, u = 0; for (let q = 0; q < d.length; q += 4) { if (d[q] > 195 && d[q + 1] < 115 && d[q + 2] < 150) r++; else if (d[q] < 90 && d[q + 1] < 165 && d[q + 2] > 205) u++; } R.push([r, i]); B.push([u, i]); }
    const top = A => { A.sort((a, b) => b[0] - a[0]); return A.length > 3 && A[0][0] > pad * 1.2 && A[0][0] > 3 * A[1][0] ? A[0][1] : null; };
    return { st, rows, at: [Math.min(...lab.map(l => l.b.x)), Math.min(...lab.map(l => l.b.y)), Math.max(...lab.map(l => l.b.X)), Math.max(...lab.map(l => l.b.Y)), Math.max(...lab.map(l => l.b.h))], up: top(R), dn: top(B) };
  }
  /* ---------- one picture ---------- */
  const LV = /(?:^|[^a-z])(?:lv|lvl|niv|nv|lu|lw|la|ly|iv|tv|n|l|v)[.,:;]{0,2}\s?(\d{1,3})(?![\d\/])/i;
  function levels(Ls) { const out = []; for (const L of Ls) for (let i = 0; i < L.w.length; i++) for (const n of [2, 1]) { const ws = L.w.slice(i, i + n); if (ws.length < n) continue; let t = ws.map(z => z.s).join(' '); const lax = L.r && n === 1 && /^[a-z]{0,2}[.,]?[\dilo]{2,3}$/i.test(t); if (lax) t = 'Lv.' + t.replace(/^[a-z]{0,2}[.,]?(?=[\dilo]{2,3}$)/i, '').replace(/[il]/gi, 1).replace(/o/gi, 0); t = t.replace(/(l[vwu][.,:]?\s?)([\dSsOoIl]{2,3})(?![\w])/i, (_, a, b) => /\d/.test(b) ? a + b.replace(/s/gi, 5).replace(/o/gi, 0).replace(/[il]/gi, 1) : a + b); const m = LV.exec(t); if (!m || +m[1] < 1 || +m[1] > 100 || !L.r && ws.every(z => z.c < 40) && !/l[vwu][.,]?\s?\d\d/i.test(t)) continue; const b = ws[0], c = ws.reduce((a, z) => a + z.c, 0) / n, o = out.find(z => Math.abs(z.b.cx - b.cx) < 60 && Math.abs(z.b.cy - b.cy) < b.h) || (out.push({ b, c: 0, V: [] }), out[out.length - 1]); let v = o.V.find(q => q.v === +m[1]); if (!v) o.V.push(v = { v: +m[1], s: 0, c: 0, n: 0 }); v.s += c + 12 + (ws[0].e ? 1000 : 0); if (ws[0].e) v.r = 1; v.n++; if (L.r) v.r = 1; if (c > v.c) v.c = c; if (c > o.c) o.b = b, o.c = c; i += n - 1; break; } 
    /* the same number read several times counts more than one lucky reading; a level nobody is sure of needs a second reading */
    for (const o of out) { o.V.sort((a, b) => b.s - a.s); o.v = o.V[0].v; o.c = o.V[0].c; } return out.filter(o => o.V[0].c >= 40 || o.V[0].n > 1 || o.V[0].r); }
  /* HP like 150/150: the highest HP says which levels are possible at all */
  function hps(Ls) { const out = []; for (const L of Ls) for (const z of L.w) { const m = /(\d{1,3})\s?\/\s?(\d{2,3})(?!\d)/.exec(z.s); if (m && +m[2] > 10 && +m[1] <= +m[2]) out.push({ v: +m[2], cx: z.cx, cy: z.cy, c: z.c, s: z.c + 20 + (m[1] === m[2] ? 40 : 0) + (z.e ? 1000 : 0) }); } return out; }
  /* the level that fits the HP: one that was read, else one that differs in one digit (a pixel 5 looks like a 2) */
  function fitLv(z, o, all) {
    if (!o.hp || !z.hp || z.lv == null || z.lvs && z.lvs[0].s > 1000) return; const ok = v => { const [a, b] = o.hp(z.key, v); return z.hp.v >= a && z.hp.v <= b; }; if (ok(z.lv)) return; const V = (z.lvs || []).map(q => q.v).filter(ok); if (V.length) { z.lv = V[0]; return; }
    if (z.hp.s < 90) return; z.lq = 1; const t = String(z.lv), C = []; for (let i = 0; i < t.length; i++) for (let d = i || t.length < 2 ? 0 : 1; d < 10; d++) { const v = +(t.slice(0, i) + d + t.slice(i + 1)); if (v && v !== z.lv && ok(v)) C.push(v); } const s = C.filter(v => all.some(q => q !== z && q.lv === v)); if (C.length === 1 || s.length === 1) z.lv = (s.length === 1 ? s : C)[0];
  }
  function parse(Ls, c, ix, lang) {
    const w = c.width, h = c.height, M = [];
    for (const L of Ls) { const H = hits(L, ix).filter(x => !lang || x.e.ls.includes(lang)); if (!H.length) continue; const q = H[0].q; const seen = new Set(); for (const x of H) { if (x.q < q - .01) break; const id = x.e.k + x.e.key; if (seen.has(id)) continue; seen.add(id); M.push(Object.assign({ k: x.e.k, key: x.e.key, ls: x.e.ls, d: x.d, L }, { b: x.b, c: x.c })); } }
    const one = []; for (const x of M.sort((a, b) => a.d - b.d || b.c - a.c)) { if (!one.some(y => y.k === x.k && Math.abs(y.b.cy - x.b.cy) < Math.max(y.b.h, 14) * .7 && Math.abs(y.b.cx - x.b.cx) < w * .08)) one.push(x); }
    /* the same word as a move and as an item or ability: a move if it stands in a column with other moves */
    const col = x => one.filter(y => y !== x && y.k === 'm' && Math.abs(y.b.x - x.b.x) < w * .03).length, K = one.filter(x => !one.some(y => y !== x && y.k !== x.k && y.b.cx === x.b.cx && y.b.cy === x.b.cy && (x.k === 'm' ? !col(x) && 'ai'.includes(y.k) : y.k === 'm' && 'ai'.includes(x.k) && col(x))));
    const lv = levels(Ls), P = K.filter(x => x.k === 'p'), used = new Set(), pairs = [];
    /* the level stands at the same place next to every name of a party: that place is found first (it can be as close to the next name as to its own) */
    const uh = Math.min(h, w * .75), off = []; let O = null; for (const p of P) for (const l of lv) { const x = l.b.x - p.b.x, y = l.b.cy - p.b.cy; if (Math.abs(y) < uh * .17 && Math.abs(x) < w * .42) off.push([x, y]); }
    const at = (p, l, o) => Math.abs(l.b.x - p.b.x - o[0]) < w * .028 && Math.abs(l.b.cy - p.b.cy - o[1]) < uh * .022;
    if (P.length > 1) { let n0 = 1; for (const o of off) { const n = P.filter(p => lv.some(l => at(p, l, o))).length - (Math.abs(o[1]) / uh + Math.abs(o[0]) / w) * .8; if (n > n0) { n0 = n; O = o; } } }
    if (O) for (const p of P) { const l = lv.filter(l => !used.has(l) && at(p, l, O)).sort((a, b) => b.V[0].s - a.V[0].s)[0]; if (l) { p.lv = l.v; p.l = l; used.add(l); } }
    if (O) { const m = f => { const A = P.filter(p => p.l).map(f).sort((a, b) => a - b); return A[A.length >> 1]; }; O = { x: m(p => p.l.b.x - p.b.x), y: m(p => p.l.b.cy - p.b.cy), h: m(p => p.l.b.h), w: m(p => p.l.b.X - p.l.b.x) }; }
    for (const p of P) if (!p.l) for (const l of lv) { const dx = Math.abs(l.b.cx - p.b.cx) / w, dy = Math.abs(l.b.cy - p.b.cy) / h; if (!used.has(l) && !(O && Math.abs(l.b.cy - p.b.cy - O.y) > uh * .03) && dy < .11 && dx < .36) pairs.push([dy * 6 + dx + (100 - l.c) / 250, p, l]); } pairs.sort((a, b) => a[0] - b[0]);
    for (const [, p, l] of pairs) if (p.lv == null && !used.has(l)) { p.lv = l.v; p.l = l; used.add(l); }
    const HP = hps(Ls); for (const p of P) { if (!p.l) continue; const V = new Map(); for (const q of HP) { const dx = q.cx - p.l.b.cx, dy = Math.abs(q.cy - p.l.b.cy); if (dx > -w * .05 && dx < w * .34 && dy < Math.max(p.l.b.h * 1.6, h * .03)) V.set(q.v, (V.get(q.v) || 0) + q.s); } const e = [...V].sort((a, b) => b[1] - a[1])[0]; if (e) p.hp = { v: e[0], s: e[1] }; }
    const near = (A, t, n) => A.filter(p => A.filter(q => Math.abs(q.b.x - p.b.x) < w * t && q.key !== p.key).length >= n), wl = P.filter(p => p.lv != null), r3 = near(P, .05, 2), row = r3.length > 2 ? r3 : near(wl, .035, 1), party = row.length > 1;
    let S = party ? P.filter(p => p.lv != null || row.includes(p)) : P;
    /* the ride Pokémon of Scarlet and Violet: below the party, further away, without a level */
    if (party && S.length > 3) { const Q = S.slice().sort((a, b) => a.b.cy - b.b.cy), z = Q[Q.length - 1], gs = Q.slice(1, -1).map((q, i) => q.b.cy - Q[i].b.cy).sort((a, b) => a - b); if (z.lv == null && Q.some(q => q.lv != null) && (Q.length > 6 || z.b.cy - Q[Q.length - 2].b.cy > gs[gs.length >> 1] * 1.25 || Math.abs(z.b.x - Q[0].b.x) > w * .045)) S = S.filter(q => q !== z); }
    /* rows with a level but no name we know: a nickname */
    const nick = []; if (party) for (const l of lv) { if (used.has(l) || l.c < 55) continue; const r = row.find(q => q.l); if (!r) break; const off = r.b.x, L = Ls.filter(z => Math.abs(z.x - off) < w * .03 && Math.abs((z.cy - l.b.cy) - (r.b.cy - r.l.b.cy)) < h * .02 && z.c > 60 && plain(z.s).length > 1)[0]; if (L && !P.some(p => Math.abs(p.b.cy - L.cy) < L.h)) nick.push({ nick: L.w[0].s, lv: l.v, y: L.cy }); }
    return { S, party, row, nick, K, O, st: statsOf(Ls, c), w, h, Ls };
  }
  const best = (A, f) => { let b = null, v = -1e9; for (const x of A) { const y = f(x); if (y > v) { v = y; b = x; } } return b; };
  function build(R, o) {
    const mons = [], T = R.K, dt = T.filter(x => x.k === 'm' || x.k === 'a' || x.k === 'i' || x.k === 'n'), mk = p => ({ key: p.key, lv: p.lv, lvs: p.l && p.l.V, hp: p.hp, mv: [], ab: null, it: null, nat: null, st: null, up: null, dn: null, tera: null, y: p.b.cy, b: p.b });
    const by = new Map(); for (const p of R.S.slice().sort((a, b) => a.b.cy - b.b.cy || a.b.cx - b.b.cx)) { const m = by.get(p.key); if (m) { m.n++; if (m.lv == null) m.lv = p.lv; } else { const z = mk(p); z.n = 1; by.set(p.key, z); mons.push(z); } }
    if (!mons.length) return mons; const fit = (z, k, key) => o.fits(z.key, { [k]: [key] });
    const mvs = dt.filter(x => x.k === 'm'), many = mvs.length > 4 && mons.length > 1;
    const one = !many && (mons.length === 1 ? mons[0] : dt.length || R.st ? best(mons, z => z.n * 1.5 + mvs.reduce((a, x) => a + fit(z, 'm', x.key), 0) + dt.filter(x => x.k === 'a').reduce((a, x) => a + fit(z, 'a', x.key), 0)) : null);
    for (const x of dt.sort((a, b) => a.b.cy - b.b.cy || a.b.cx - b.b.cx)) { const z = one || many && best(mons, q => fit(q, x.k, x.key) * .3 - Math.hypot((x.b.cx - q.b.cx) / R.w, (x.b.cy - q.b.cy) / R.h * .8) - (x.b.cy < q.b.y - q.b.h ? .3 : 0)); if (!z) continue;
      if (x.k === 'm') { if (z.mv.length < 4 && !z.mv.includes(x.key) && (x.d === 0 || fit(z, 'm', x.key) > 0)) z.mv.push(x.key); } else if (x.k === 'a') { if (!z.ab || fit(z, 'a', x.key) > fit(z, 'a', z.ab)) z.ab = x.key; } else if (x.k === 'i') { if (!z.it) z.it = x.key; } else if (x.d === 0 && x.L.w.length < 5 && !z.nat) z.nat = x.key; }
    if (one) { if (R.st) Object.assign(one, R.st); const t = R.Ls.find(l => /tera/.test(plain(l.w[0].s)) && l.w.length < 5); if (t) { const y = T.filter(x => x.k === 't' && Math.abs(x.b.cy - t.cy) < t.h && x.b.cx > t.x).sort((a, b) => a.b.cx - b.b.cx)[0]; if (y) one.tera = y.key; } one.det = 1; }
    return mons;
  }
  /* ---------- all pictures together ---------- */
  async function read(files, o) {
    const on = o.on || (() => { }), w = (on('load'), await worker(o.lang)), pics = [], LL = OCRL[o.lang] ? [o.lang] : ['en', 'de', 'fr', 'es', 'it']; let n = 0;
    /* every name that can stand in a pixel picture; Japanese, Korean and Chinese only get the numbers that way */
    const px = OCRL[o.lang] ? [] : [...new Set(['p', 'm', 'a', 'i'].flatMap(k => (o.names[k] || []).flatMap(([, N]) => LL.map(l => N[l]).filter(Boolean))))];
    for (const f of files) { on('read', ++n, files.length); pics.push(await lines(w, await load(f), 0, px)); }
    const ix = index(o.names, LL);
    /* which language the game is in: the one most of the names belong to */
    let lang = LL[0]; if (LL.length > 1) { const v = {}; for (const p of pics) for (const x of parse(p.L, p.c, ix).K) if (x.k !== 'n') for (const l of x.ls) v[l] = (v[l] || 0) + (x.d ? .5 : 1) * (5 / x.ls.length) + .001; lang = LL.slice().sort((a, b) => (v[b] || 0) - (v[a] || 0))[0]; }
    /* a list of the party with levels missing: read the list again, bigger */
    for (const p of pics) { const R = parse(p.L, p.c, ix, lang); if (!R.party || R.S.every(q => q.lv != null)) continue; const h = Math.max(...R.row.map(q => q.b.h)), ys = R.row.map(q => q.b.cy).sort((a, b) => a - b), gap = Math.min(p.c.height * .2, Math.max(h * 2, ...ys.slice(1).map((y, i) => y - ys[i]))); p.L.push(...await again(w, p.c, Math.min(...R.row.map(q => q.b.x)) - h, ys[0] - gap * 1.4, Math.max(...R.row.map(q => q.b.x)) + p.c.width * .32, ys[ys.length - 1] + gap * 1.4)); }
    /* levels still missing, read only once or not possible with the HP next to them: that little place alone, bigger */
    for (const p of pics) { const R = parse(p.L, p.c, ix, lang); if (!R.party || !R.O) continue; const { x, y, h, w: lw } = R.O; for (const q of R.S) { const V = q.l && q.l.V[0], bad = V && o.hp && q.hp && (([a, b]) => q.hp.v < a || q.hp.v > b)(o.hp(q.key, q.lv)); if (V && (V.n > 1 || V.s > 1000) && !bad) continue; const X = q.b.x + x, Y = q.b.cy + y; p.L.push(...await spot(w, p.c, X - h * .8, Y - h * .95, X + Math.max(lw * 1.25, h * 4.2), Y + h * .95)); } }
    /* stats without a readable number: that part again, bigger */
    for (const p of pics) { const t = statsOf(p.L, p.c); if (!t || t.rows.every(q => q.some(v => v > 9))) continue; const [x, y, X, Y, h] = t.at; p.L.push(...await again(w, p.c, x - h, y - h * 2.5, X + p.c.width * .3, Y + h * 2.5)); }
    const out = [], nicks = []; let order = null;
    for (const p of pics) { const R = parse(p.L, p.c, ix, lang), A = build(R, o); if (R.party) { order = A.map(z => z.key); R.nick.forEach(q => nicks.push(q)); }
      for (const a of A) { const z = out.find(q => q.key === a.key); if (!z) { out.push(a); continue; } for (const f of ['lv', 'ab', 'it', 'nat', 'st', 'rows', 'up', 'dn', 'tera']) if (a[f] != null && (z[f] == null || f !== 'lv')) z[f] = a[f]; if (a.mv.length > z.mv.length) z.mv = a.mv; if (a.det) z.det = 1; } p.c.width = 0; }
    for (let i = 0; i < 2; i++) for (const z of out) fitLv(z, o, out);
    for (const z of out) { delete z.lvs; delete z.hp; const F = o.forms ? o.forms(z.key) : [z.key]; if (F.length > 1) z.key = best(F, k => o.fits(k, { m: z.mv, a: z.ab ? [z.ab] : [], st: z.st, lv: z.lv }) - F.indexOf(k) * .01); delete z.b; delete z.y; }
    return { mons: order ? out.filter(z => order.some(k => k === z.key || o.forms && o.forms(k).includes(z.key))).concat(out.filter(z => !order.some(k => k === z.key || o.forms && o.forms(k).includes(z.key)))) : out, nicks, lang, party: !!order };
  }
  /* ---------- the opponent's team before a battle in Pokémon Champions: little pictures and type signs, no names ----------
     The own names on the left say where and how big everything is (in the picture the numbers below were measured in: 960 × 540),
     then every row is compared with the game's own pictures. sprites = [{key, src, t: [colours of its types]}] -> [[{key, v}…]…], best first */
  let SPR = null, SPK = '';
  const N0 = 36, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  async function sprites(L) {
    const k = L.length + L[0].src; if (SPR && SPK === k) { const B = new Map(L.map(z => [z.key, z.b || 0])); SPR.forEach(p => { p.b = B.get(p.key) || 0; }); return SPR; }
    const A = await Promise.all(L.map(async z => { try { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = z.src; await i.decode(); const c = canvas(N0, N0); ctx(c).drawImage(i, 0, 0, N0, N0); const d = ctx(c).getImageData(0, 0, N0, N0).data, ix = [], v = []; let r = 0, g = 0, b = 0; for (let q = 0; q < N0 * N0; q++) if (d[q * 4 + 3] > 150) { ix.push(q); r += d[q * 4]; g += d[q * 4 + 1]; b += d[q * 4 + 2]; } const n = ix.length; if (!n) return null; let e = 0; for (const q of ix) { const a = [d[q * 4] - r / n, d[q * 4 + 1] - g / n, d[q * 4 + 2] - b / n]; v.push(...a); e += a[0] ** 2 + a[1] ** 2 + a[2] ** 2; } return { key: z.key, b: z.b || 0, t: z.t.map(rgb), ix: Int16Array.from(ix), v: Float32Array.from(v), e: Math.sqrt(e), n }; } catch (e) { return null; } }));
    SPR = A.filter(Boolean); SPK = k; if (SPR.length < L.length * .8) { const o = SPR; SPR = null; if (!o.length) throw new Error('pictures'); return o; } return SPR;
  }
  /* how alike a picture and a place are, whatever the light: -1 … 1 */
  function alike(p, d) { let r = 0, g = 0, b = 0, s2 = 0, x = 0; const I = p.ix, V = p.v, n = p.n; for (let i = 0, j = 0; i < n; i++, j += 3) { const q = I[i] * 4, R = d[q], G = d[q + 1], B = d[q + 2]; r += R; g += G; b += B; s2 += R * R + G * G + B * B; x += R * V[j] + G * V[j + 1] + B * V[j + 2]; } const e = s2 - (r * r + g * g + b * b) / n; return e > 1 ? x / (Math.sqrt(e) * p.e) : 0; }
  async function foes(f, o) {
    const on = o.on || (() => { }); o.mk = o.mk ?? .7; on('load'); const [w, P] = await Promise.all([worker(o.lang), sprites(o.sprites)]); on('read', 1, 1);
    const { c, L } = await lines(w, await load(f), 1), ix = index(o.names, OCRL[o.lang] ? [o.lang] : ['en', 'de', 'fr', 'es', 'it']), R = parse(L, c, ix), own = R.S.filter(q => q.b.cx < c.width * .5).sort((a, b) => a.b.cy - b.b.cy);
    /* rows of the own team: same distance between all of them */
    let u = c.width / 960, y0 = 80 * u, x0 = 51 * u; if (own.length > 1) { const D = []; for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) for (let k = j - i; k < 6; k++) D.push([(own[j].b.cy - own[i].b.cy) / k, k]); let best = -1; for (const [p] of D) { if (p < c.height * .05 || p > c.height * .2) continue; for (const q of own) for (let r = 0; r < 6; r++) { const y = q.b.cy - r * p, n = own.filter(z => { const e = (z.b.cy - y) / p; return e > -.2 && e < 5.2 && Math.abs(e - Math.round(e)) < .09; }).length - Math.abs(p - c.height * .119) / c.height; if (n > best) { best = n; u = p / 64.5; y0 = y; } } } const X = own.map(q => q.b.x).sort((a, b) => a - b); x0 = X[X.length >> 1]; }
    const LX = own.map(q => [q.b.cy, q.b.x]).sort((a, b) => a[0] - b[0]), sk = LX.length > 2 ? (LX[LX.length - 1][1] - LX[0][1]) / (LX[LX.length - 1][0] - LX[0][0] || 1) : 0; /* the left edge may lean */
    const cut = (X, Y, s) => { const q = canvas(N0, N0); ctx(q).drawImage(c, X - s / 2, Y - s / 2, s, s, 0, 0, N0, N0); return ctx(q).getImageData(0, 0, N0, N0).data; }, rowY = i => y0 + (40 + i * 63) * u - up * 64.5 * u, mis = own.length > 1 ? Math.max(0, 5 - Math.round((own[own.length - 1].b.cy - y0) / (64.5 * u))) : 0; let up = 0; /* up = how many rows on top weren't read */
    const sign = (X, Y) => { const s = 24 * u, q = canvas(16, 16); ctx(q).drawImage(c, X - s / 2, Y - s / 2, s, s, 0, 0, 16, 16); const d = ctx(q).getImageData(0, 0, 16, 16).data, r = [0, 0, 0]; let n = 0; for (let i = 0; i < 1024; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]), l = Math.min(d[i], d[i + 1], d[i + 2]); if (l > 150 && m - l < 70) continue; r[0] += d[i]; r[1] += d[i + 1]; r[2] += d[i + 2]; n++; } return n ? r.map(x => x / n) : [255, 255, 255]; };
    const near = (a, b) => { const la = Math.hypot(...a) + 40, lb = Math.hypot(...b) + 40; return Math.hypot(a[0] / la - b[0] / lb, a[1] / la - b[1] / lb, a[2] / la - b[2] / lb); };
    const TK = [...new Map(P.flatMap(p => p.t).map(t => [String(t), t])).values()], TI = P.map(p => p.t.map(t => TK.findIndex(z => String(z) === String(t))));
    /* how badly the two type signs next to a place fit every picture */
    const types = (X, Y) => { const a = sign(X + 51 * u, Y + 14 * u), b = sign(X + 80 * u, Y + 14 * u), A = TK.map(t => near(a, t)), B = TK.map(t => near(b, t)); return TI.map(t => .5 * (A[t[0]] + (t.length > 1 ? B[t[1]] : .12))); };
    /* every picture at one place; look() = the best place around a point */
    const try1 = (X, Y, z, B, K) => { const d = cut(X, Y, z * u); let t = -1; for (let j = 0, e = K ? K.length : P.length; j < e; j++) { const k = K ? K[j] : j; const v = alike(P[k], d); if (v > t) t = v; if (B && v > B[k]) B[k] = v; } return t; };
    const six = [0, 1, 2, 3, 4, 5], X0 = i => x0 + 779 * u + ln * (rowY(i) - y0); let ln = sk; /* ln = how the right column leans */
    /* all six rows move together: the place where they fit best on the whole, then every row on its own nearby */
    const all = (dx, dy, R) => R.reduce((a, i) => { const X = X0(i) + dx * u, Y = rowY(i) + dy * u, B = new Float32Array(P.length).fill(-1), t = types(X, Y); try1(X, Y, 60, B); let m = 0; for (let k = 0; k < P.length; k++) if (B[k] - t[k] > m) m = B[k] - t[k]; return a + m; }, 0) / R.length;
    let B0 = { v: -1, x: 0, y: 0, ln }; const CA = [], scan = (X, Y, R) => { for (const x of X) for (const y of Y) CA.push({ v: all(x, y, R) - Math.min(60, Math.abs(x)) * .0014, x, y, ln, up }); };
    for (up = 0; up <= mis; up++) for (const l of Math.abs(sk) > .012 && own.length > 3 ? [sk, 0, -sk / 2] : [0]) { ln = l; scan([-42, -35, -28, -21, -14, -7, 0, 7, 14, 21, 28, 35, 42], [-8, 0, 8], six); } up = 0; on('match');
    if (Math.max(...CA.map(q => q.v)) < .3) { const X = [], a = (c.width * .55 - X0(0)) / u, b = (c.width - 25 * u - X0(0)) / u; for (let x = a; x < b; x += 8) if (Math.abs(x) > 42) X.push(x); scan(X, [-7, 0, 7], [0, 2, 3, 5]); }
    /* the best few places once more, every row on its own nearby */
    CA.sort((a, b) => b.v - a.v); const C2 = []; for (const q of CA) if (C2.length < 7 && !C2.some(z => z.ln === q.ln && z.up === q.up && Math.abs(z.x - q.x) < 13)) C2.push(q);
    for (const q of C2) { ln = q.ln; up = q.up; let v = 0; for (const i of [0, 2, 3, 5]) { let m = 0; for (const x of [-6, 0, 6]) for (const y of [-6, 0, 6]) { const X = X0(i) + (q.x + x) * u, Y = rowY(i) + (q.y + y) * u, B = new Float32Array(P.length).fill(-1), t = types(X, Y); try1(X, Y, 60, B); for (let k = 0; k < P.length; k++) if (B[k] - t[k] > m) m = B[k] - t[k]; } v += m / 4; } v -= Math.min(60, Math.abs(q.x)) * .0014; if (v > B0.v) B0 = { ...q, v }; }
    ln = B0.ln; up = B0.up || 0; const bv = B0.v;
    const out = [], n = P.length, fits = (i, x, y, z) => { const X = X0(i) + (B0.x + x) * u, Y = rowY(i) + (B0.y + y) * u, t = types(X, Y), B = new Float32Array(n).fill(-1); try1(X, Y, z, B); let v = -9; for (let k = 0; k < n; k++) v = Math.max(v, B[k] - t[k]); return { x, y, z, t, B, v: v - Math.hypot(x, y) * .002 }; };
    /* every row on its own: a coarse look around, then the likeliest 70 closely. Some pictures fit a little everywhere: that much is taken off again (M) */
    const CC = six.map(i => { const C = []; for (const x of [-18, -12, -6, 0, 6, 12, 18]) for (const y of [-12, -6, 0, 6, 12]) C.push(fits(i, x, y, 60)); return C.sort((a, b) => b.v - a.v); });
    const M = P.map((p, k) => { const A = CC.map(C => { let m = 0; for (const q of C) m += Math.max(0, q.B[k]); return m / C.length; }).sort((a, b) => a - b); return (A[1] + A[2] + A[3] + A[4]) / 4; });
    for (const i of six) {
      const C = CC[i], V = new Float32Array(n).fill(-9), R = new Float32Array(n), take = q => { const m = Math.hypot(q.x, q.y) * .002; for (let k = 0; k < n; k++) { const v = q.B[k] - q.t[k] - m; if (v > V[k]) { V[k] = v; R[k] = q.B[k]; } } };
C.forEach(take); const K = P.map((p, k) => k).sort((a, b) => V[b] - M[b] * o.mk - V[a] + M[a] * o.mk).slice(0, 70), W = new Float32Array(n).fill(-9);
      for (let x = -21; x <= 21; x += 3) for (let y = -15; y <= 15; y += 3) { const X = X0(i) + (B0.x + x) * u, Y = rowY(i) + (B0.y + y) * u, t = types(X, Y), B = new Float32Array(n).fill(-1), m = Math.hypot(x, y) * .002; for (const z of [56, 63]) try1(X, Y, z, B, K); for (const k of K) { const v = B[k] - t[k] - m; if (v > W[k]) { W[k] = v; R[k] = B[k]; } } }
      for (const k of K) V[k] = W[k];
      out.push(P.map((p, k) => ({ key: p.key, r: R[k], v: V[k] + p.b - M[k] * o.mk })).sort((a, b) => b.v - a.v).slice(0, 6)); }
    return { rows: out, own: own.map(q => q.key), sure: bv };
  }
  /* ---------- boxes on video: the cursor goes over the Pokémon, the game writes the name of the selected one at the same place every time ----------
     A few frames show where that place is, then only this part is read. -> [{key, n}], most certain first; null = the browser can't play the video */
  async function film(files, o) {
    const on = o.on || (() => { }); on(0); const w = await worker(o.lang), ix = index({ p: o.names.p }, OCRL[o.lang] ? [o.lang] : ['en', 'de', 'fr', 'es', 'it']), F = new Map(); let bad = 0;
    const put = (x, v) => { const m = F.get(x.e.key) || { key: x.e.key, n: 0, v: 0 }; m.n++; m.v += v || (x.d === 0 || x.d === 1 && x.e.p.length > 6 ? 2 : 1); F.set(x.e.key, m); }, names = A => A.map(l => hits(l, ix)[0]).filter(x => x && x.e.p.length > (x.e.cj ? 1 : 2) && (x.c > 45 || x.d === 0));
    for (let f = 0; f < files.length; f++) {
      const part = q => on((f + q) / files.length); if (/^image\//.test(files[f].type)) { const { c, L } = await lines(w, await load(files[f]), 1), A = names(L).sort((a, b) => b.b.h - a.b.h || a.d - b.d); if (A.length === 1) put(A[0], 2); else if (A.length) for (const x of A) if (x.d === 0) put(x, 2); part(1); continue; }
      const v = document.createElement('video'), u = URL.createObjectURL(files[f]); v.muted = true; v.playsInline = true; v.preload = 'auto'; const ev = (n, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error(n)), ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(new Error('video')); }, { once: true }); });
      try {
        const e = ev('loadeddata', 15000); v.src = u; v.load(); await e; if (!v.videoWidth) throw new Error('video'); if (!isFinite(v.duration)) { const z = ev('seeked', 8000); v.currentTime = 1e7; await z; }
        const T = Math.min(300, isFinite(v.duration) ? v.duration : v.currentTime), c = canvas(v.videoWidth * Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)), v.videoHeight * Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight))), g = ctx(c), W1 = c.width, H1 = c.height;
        const at = async t => { const z = ev('seeked', 6000); v.currentTime = Math.min(T - .02, t); await z; g.drawImage(v, 0, 0, W1, H1); };
        /* 1. where the name stands: the place that has names in most frames, different ones if possible */
        const P = []; let spot = null; for (const n of [7, 13]) { for (let i = 0; i < n; i++) { await at(T * (i + .5) / n); for (const x of names(await neat(w, c))) P.push({ x: x.b.x / W1, y: x.b.cy / H1, h: x.b.h / H1, key: x.e.key, i: n * 100 + i, d: x.d }); part(.25 * (i + 1) / n); }
          let bs = 0; for (const a of P) { const N = P.filter(q => Math.abs(q.x - a.x) < .06 && Math.abs(q.y - a.y) < .05), s = new Set(N.map(q => q.i)).size + 2 * new Set(N.map(q => q.key)).size; if (s > bs && new Set(N.map(q => q.i)).size > 1) { bs = s; const md = k => N.map(q => q[k]).sort((p, q) => p - q)[N.length >> 1]; spot = { x: md('x'), y: md('y'), h: md('h') }; } } if (spot && bs > 5 || T < 3) break; }
        if (!spot) { for (const a of P) if (a.d === 0) put({ e: { key: a.key }, d: 0 }); continue; }
        /* 2. that place in every frame */
        const st = T < 40 ? .25 : T < 120 ? .33 : .45; let last = null;
        for (let t = st / 2; t < T; t += st) {
          await at(t); const ch = Math.max(spot.h * 5, .09) * H1, cw = Math.max(.34 * W1, ch * 3), X = Math.max(0, spot.x * W1 - cw * .16), Y = Math.max(0, spot.y * H1 - ch / 2), z = Math.min(3, 60 / Math.max(8, spot.h * H1)), q = canvas(cw * z, ch * z); ctx(q).drawImage(c, X, Y, cw, ch, 0, 0, q.width, q.height);
          const th = canvas(64, 16); ctx(th).drawImage(q, 0, 0, 64, 16); const d = ctx(th).getImageData(0, 0, 64, 16).data; let df = 99; if (last) { df = 0; for (let i = 0; i < d.length; i += 4) df += Math.abs(d[i + 1] - last.d[i + 1]) > 14 ? 1 : 0; } /* how many of 1,024 points changed */ part(.25 + .75 * t / T);
          if (last && df < 5) { if (last.x && !last.two) { put(last.x); last.two = 1; } continue; }
          const A = names(await neat(w, q, [z * spot.h * H1 * .35, z * spot.h * H1 * 1.9])).sort((a, b) => a.d - b.d || Math.abs(a.b.cy - q.height / 2) - Math.abs(b.b.cy - q.height / 2)), x = A[0]; last = { d, x }; if (x) { put(x); spot.x += ((X + x.b.x / z) / W1 - spot.x) * .4; spot.y += ((Y + x.b.cy / z) / H1 - spot.y) * .4; }
        }
      } catch (e) { console.warn(e); bad++; } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); }
    }
    on(1); if (bad === files.length) return null; return [...F.values()].filter(m => m.v > 1).sort((a, b) => b.v - a.v);
  }
  /* everything loaded before the picture is there (team preview: little time) */
  const warm = (l, L) => Promise.all([worker(l), sprites(L)]);
  const done = async () => { if (W) { const x = W; W = null; try { await x.terminate(); } catch (e) { } } };
  /* names in the languages of the games: urls(l) = the files of a language, later ones win */
  async function names(base, urls, langs) { const N = {}; await Promise.all(langs.filter(l => l !== 'en').map(async l => { N[l] = {}; for (const u of urls(l)) { const r = await fetch(u); if (!r.ok) continue; const j = await r.json(); for (const k in j) N[l][k] = Object.assign(N[l][k] || {}, j[k]); } })); const out = {}; for (const k in base) out[k] = base[k].map(([key, en]) => { const x = { en }; for (const l in N) x[l] = (N[l][k] || {})[en] || en; return [key, x]; }); return out; }
  return { read, foes, dots, film, warm, names, done, plain, langs: l => OCRL[l] ? [l] : ['en', 'de', 'fr', 'es', 'it'], cjk: l => !!OCRL[l] };
})();
