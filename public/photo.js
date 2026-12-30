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
  const box = b => ({ x: b.x0, y: b.y0, X: b.x1, Y: b.y1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, h: b.y1 - b.y0 });
  async function ocr(w, c) { const out = [], R = await w.recognize(c, {}, { blocks: true }); for (const b of R.data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) { const ws = l.words.map(z => Object.assign({ s: z.text, c: z.confidence }, box(z.bbox))).filter(z => z.s.trim()); if (ws.length && l.confidence > 8) out.push(Object.assign({ s: l.text.trim(), c: l.confidence, w: ws, bl: l.baseline }, box(l.bbox))); } return out; }
  /* a photo of a screen: where the text is and how the lines lean (the lean changes from top to bottom when it was taken from the side). null = a straight screenshot */
  function lean(Ls, c) {
    const T = Ls.filter(l => l.c > 45 && plain(l.s).length > 3 && l.h < c.height * .08); if (T.length < 4) return null;
    const P = T.filter(l => l.bl && l.X - l.x > l.h * 3).map(l => ({ y: l.cy / c.height - .5, a: (l.bl.y1 - l.bl.y0) / Math.max(1, l.bl.x1 - l.bl.x0), w: l.X - l.x })).filter(p => Math.abs(p.a) < .35);
    let a = 0, b = 0; for (let it = 0, Q = P; it < 3 && Q.length > 2; it++) { let W0 = 0, Y = 0, A = 0, YY = 0, YA = 0; for (const p of Q) { W0 += p.w; Y += p.w * p.y; A += p.w * p.a; YY += p.w * p.y * p.y; YA += p.w * p.y * p.a; } const D = W0 * YY - Y * Y; b = D > W0 * W0 * .004 ? (W0 * YA - Y * A) / D : 0; a = (A - b * Y) / W0; const E = Q.map(p => Math.abs(p.a - a - b * p.y)).sort((x, y) => x - y)[Q.length >> 1]; Q = P.filter(p => Math.abs(p.a - a - b * p.y) <= Math.max(.008, E * 2.5)); }
    const x0 = Math.min(...T.map(l => l.x)), x1 = Math.max(...T.map(l => l.X)), y0 = Math.min(...T.map(l => l.y)), y1 = Math.max(...T.map(l => l.Y)); return { a, b, x0: x0 / c.width, x1: x1 / c.width, y0: y0 / c.height, y1: y1 / c.height };
  }
  /* cut out and straightened: strip by strip, each moved and stretched by how much the lines lean there */
  function straight(b, g) {
    const W0 = b.width, H0 = b.height, px = .05, x0 = Math.max(0, g.x0 - px) * W0, x1 = Math.min(1, g.x1 + px) * W0, y0 = Math.max(0, g.y0 - px * 1.4) * H0, y1 = Math.min(1, g.y1 + px * 1.4) * H0, z = 2100 / (x1 - x0), c = canvas((x1 - x0) * z, (y1 - y0) * z), x = ctx(c), mx = (x0 + x1) / 2, st = 6;
    /* source y = y + dx * (a + b * (y / H - .5)) */
    for (let X = 0; X < c.width; X += st) { const sx = x0 + X / z, dx = sx + st / z / 2 - mx, k = 1 + dx * g.b / H0, o = dx * (g.a - g.b / 2); x.drawImage(b, sx, y0 * k + o, st / z, (y1 - y0) * k, X, 0, st + .6, c.height); } return c;
  }
  /* -> the text of a picture and the picture it was read in */
  async function lines(w, b) {
    const m = Math.max(b.width, b.height); let c = sized(b, m < 1000 ? Math.min(m * 4, 1600) : Math.min(m < 1500 ? m * 1.5 : m, 1920)), A = await ocr(w, c); const g = lean(A, c);
    if (g && (Math.abs(g.a) > .008 || Math.abs(g.b) > .02 || g.x1 - g.x0 < .72 || Math.abs(b.width / b.height - 16 / 9) > .2 && m > 2300)) { c = straight(b, g); A = await ocr(w, c); }
    return { c, L: A.concat(await ocr(w, local(c))) };
  }
  /* a part of the picture once more, twice as big */
  async function again(w, c, x, y, X, Y) {
    x = Math.max(0, x); y = Math.max(0, y); X = Math.min(c.width, X); Y = Math.min(c.height, Y); const z = 2, q = canvas((X - x) * z, (Y - y) * z); ctx(q).drawImage(c, x, y, X - x, Y - y, 0, 0, q.width, q.height); const out = [], back = b => Object.assign(b, { x: b.x / z + x, y: b.y / z + y, X: b.X / z + x, Y: b.Y / z + y, cx: b.cx / z + x, cy: b.cy / z + y, h: b.h / z });
    for (const pic of [q, local(q)]) for (const l of await ocr(w, pic)) { l.w.forEach(back); l.r = 1; out.push(back(l)); }
    return out;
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
    for (const t of T) { const n = t.p.length, sl = slack(n, cj); for (let m = Math.max(2, n - sl); m <= n + sl; m++) for (const e of ix.get(m) || []) { const mx = Math.min(sl, slack(m, cj)), d = e.p === t.p ? 0 : mx && !(m < 7 && t.c < 45) ? dist(t.p, e.p, mx) : 99; if (d <= mx) out.push({ e, d, q: e.p.length - d * 2.5 - t.left * .4, b: t.b, c: t.c }); } }
    out.sort((a, b) => b.q - a.q); return out;
  }
  /* ---------- stats ---------- */
  const SL = [['hp', 'kp', 'pv', 'ps'], ['attack', 'angriff', 'attaque', 'ataque', 'attacco', 'こうげき', '공격', '攻击', '攻擊'], ['defense', 'defence', 'vert', 'verteidigung', 'defensa', 'difesa', 'ぼうぎょ', '방어', '防御', '防禦'],
    ['spatk', 'spattack', 'spang', 'spangriff', 'spezialangriff', 'atqspe', 'attspe', 'attaquespe', 'atesp', 'ataqueesp', 'attsp', 'attspec', 'attaccosp', 'とくこう', '특수공격', '특공', '特攻'], ['spdef', 'spdefense', 'spvert', 'spverteidigung', 'spezialverteidigung', 'defspe', 'defensespe', 'defesp', 'defensaesp', 'difsp', 'difspec', 'difesasp', 'とくぼう', '특수방어', '특방', '特防'], ['speed', 'initiative', 'init', 'vitesse', 'velocidad', 'velocita', 'すばやさ', '스피드', '速度']], SM = new Map(SL.flatMap((a, i) => a.map(x => [x, i])));
  function statsOf(Ls, c) {
    const lab = [], num = [], put = (i, b, f) => { const o = lab.find(z => z.i === i && Math.abs(z.b.cx - b.cx) < c.width * .06 && Math.abs(z.b.cy - b.cy) < b.h); if (!o) lab.push({ i, b, f }); };
    for (const L of Ls) { const ws = L.w; for (let i = 0; i < ws.length; i++) for (let j = Math.min(ws.length, i + 3) - 1; j >= i; j--) { const p = plain(ws.slice(i, j + 1).map(z => z.s).join('')), s = SM.get(p); if (s == null) continue; put(s, { x: ws[i].x, y: ws[i].y, X: ws[j].X, Y: ws[j].Y, cx: (ws[i].x + ws[j].X) / 2, cy: ws[i].cy, h: ws[i].h }); i = j; break; }
      for (const z of ws) { const m = /^[^\d]{0,2}(\d{1,3})(?:\/(\d{1,3}))?[^\d]{0,2}$/.exec(z.s); if (m && z.c > 5 && !num.some(q => Math.abs(q.b.cx - z.cx) < 12 && Math.abs(q.b.cy - z.cy) < 12 && q.c >= z.c)) num.push({ v: +(m[2] || m[1]), two: !!m[2], b: z, c: z.c }); } }
    if (new Set(lab.map(x => x.i)).size < 4) return null; const P = [];
    for (const l of lab) for (const n of num) { if (l.i && n.two) continue; const dx = n.b.cx - l.b.cx, dy = n.b.cy - l.b.cy, h = Math.max(l.b.h, n.b.h * .9, 18), below = dy > h * .5 && dy < h * 3 && Math.abs(dx) < c.width * .07, right = Math.abs(dy) < h * .8 && dx > 0 && dx < c.width * .32; if (below || right) P.push({ l, n, d: (below ? dy + Math.abs(dx) * .6 : dx * .5 + Math.abs(dy) * 2) - n.c * .1 }); }
    P.sort((a, b) => a.d - b.d); const st = [, , , , , ,].fill(null), at = [], uL = new Set(), uN = new Set();
    for (const p of P) { if (uL.has(p.l.i) || uN.has(p.n)) continue; uL.add(p.l.i); uN.add(p.n); st[p.l.i] = p.n.v; at[p.l.i] = [p.l.b, p.n.b]; }
    if (st.filter(x => x != null).length < 4) return null;
    /* the nature's little arrows: red next to the raised stat, blue next to the lowered one */
    const g = c.getContext('2d'), pad = Math.round(c.width / 1920 * 34), R = [], B = [];
    for (let i = 1; i < 6; i++) { if (!at[i]) continue; const [a, b] = at[i], x = Math.max(0, Math.min(a.x, b.x) - pad), y = Math.max(0, Math.min(a.y, b.y) - 4), d = g.getImageData(x, y, Math.min(c.width - x, Math.max(a.X, b.X) + pad - x), Math.min(c.height - y, Math.max(a.Y, b.Y) + 4 - y)).data; let r = 0, u = 0; for (let q = 0; q < d.length; q += 4) { if (d[q] > 195 && d[q + 1] < 115 && d[q + 2] < 150) r++; else if (d[q] < 90 && d[q + 1] < 165 && d[q + 2] > 205) u++; } R.push([r, i]); B.push([u, i]); }
    const top = A => { A.sort((a, b) => b[0] - a[0]); return A.length > 3 && A[0][0] > pad * 1.2 && A[0][0] > 3 * A[1][0] ? A[0][1] : null; };
    return { st, up: top(R), dn: top(B) };
  }
  /* ---------- one picture ---------- */
  const LV = /(?:^|[^a-z])(?:lv|lvl|niv|nv|lu|ly|iv|tv|n|l|v)[.,:;]{0,2}\s?(\d{1,3})(?![\d\/])/i;
  function levels(Ls) { const out = []; for (const L of Ls) for (let i = 0; i < L.w.length; i++) for (const n of [2, 1]) { const ws = L.w.slice(i, i + n); if (ws.length < n) continue; let t = ws.map(z => z.s).join(' '); const lax = L.r && n === 1 && /^[a-z]{0,2}[.,]?[\dilo]{2,3}$/i.test(t); if (lax) t = 'Lv.' + t.replace(/^[a-z]{0,2}[.,]?(?=[\dilo]{2,3}$)/i, '').replace(/[il]/gi, 1).replace(/o/gi, 0); const m = LV.exec(t); if (!m || +m[1] < 1 || +m[1] > 100 || !L.r && ws.every(z => z.c < 40)) continue; const b = ws[0], c = ws.reduce((a, z) => a + z.c, 0) / n, o = out.find(z => Math.abs(z.b.cx - b.cx) < 60 && Math.abs(z.b.cy - b.cy) < b.h); if (!o) out.push({ v: +m[1], b, c }); else if (c > o.c) { o.v = +m[1]; o.c = c; } i += n - 1; break; } return out; }
  function parse(Ls, c, ix, lang) {
    const w = c.width, h = c.height, M = [];
    for (const L of Ls) { const H = hits(L, ix).filter(x => !lang || x.e.ls.includes(lang)); if (!H.length) continue; const q = H[0].q; const seen = new Set(); for (const x of H) { if (x.q < q - .01) break; const id = x.e.k + x.e.key; if (seen.has(id)) continue; seen.add(id); M.push(Object.assign({ k: x.e.k, key: x.e.key, ls: x.e.ls, d: x.d, L }, { b: x.b, c: x.c })); } }
    const one = []; for (const x of M.sort((a, b) => a.d - b.d || b.c - a.c)) { if (!one.some(y => y.k === x.k && Math.abs(y.b.cy - x.b.cy) < Math.max(y.b.h, 14) * .7 && Math.abs(y.b.cx - x.b.cx) < w * .08)) one.push(x); }
    /* the same word as a move and as an item or ability: a move if it stands in a column with other moves */
    const col = x => one.filter(y => y !== x && y.k === 'm' && Math.abs(y.b.x - x.b.x) < w * .03).length, K = one.filter(x => !one.some(y => y !== x && y.k !== x.k && y.b.cx === x.b.cx && y.b.cy === x.b.cy && (x.k === 'm' ? !col(x) && 'ai'.includes(y.k) : y.k === 'm' && 'ai'.includes(x.k) && col(x))));
    const lv = levels(Ls), P = K.filter(x => x.k === 'p'), used = new Set(), pairs = []; for (const p of P) for (const l of lv) { const dx = Math.abs(l.b.cx - p.b.cx) / w, dy = Math.abs(l.b.cy - p.b.cy) / h; if (dy < .11 && dx < .36) pairs.push([dy * 6 + dx + (100 - l.c) / 250, p, l]); } pairs.sort((a, b) => a[0] - b[0]);
    for (const [, p, l] of pairs) if (p.lv == null && !used.has(l)) { p.lv = l.v; p.l = l; used.add(l); }
    const near = (A, t, n) => A.filter(p => A.filter(q => Math.abs(q.b.x - p.b.x) < w * t && q.key !== p.key).length >= n), wl = P.filter(p => p.lv != null), r3 = near(P, .05, 2), row = r3.length > 2 ? r3 : near(wl, .035, 1), party = row.length > 1;
    let S = party ? P.filter(p => p.lv != null || row.includes(p)) : P;
    /* rows with a level but no name we know: a nickname */
    const nick = []; if (party) for (const l of lv) { if (used.has(l) || l.c < 55) continue; const r = row.find(q => q.l); if (!r) break; const off = r.b.x, L = Ls.filter(z => Math.abs(z.x - off) < w * .03 && Math.abs((z.cy - l.b.cy) - (r.b.cy - r.l.b.cy)) < h * .02 && z.c > 60 && plain(z.s).length > 1)[0]; if (L && !P.some(p => Math.abs(p.b.cy - L.cy) < L.h)) nick.push({ nick: L.w[0].s, lv: l.v, y: L.cy }); }
    return { S, party, row, nick, K, st: statsOf(Ls, c), w, h, Ls };
  }
  const best = (A, f) => { let b = null, v = -1e9; for (const x of A) { const y = f(x); if (y > v) { v = y; b = x; } } return b; };
  function build(R, o) {
    const mons = [], T = R.K, dt = T.filter(x => x.k === 'm' || x.k === 'a' || x.k === 'i' || x.k === 'n'), mk = p => ({ key: p.key, lv: p.lv, mv: [], ab: null, it: null, nat: null, st: null, up: null, dn: null, tera: null, y: p.b.cy, b: p.b });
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
    const on = o.on || (() => { }), w = (on('load'), await worker(o.lang)), pics = []; let n = 0;
    for (const f of files) { on('read', ++n, files.length); pics.push(await lines(w, await load(f))); }
    const LL = OCRL[o.lang] ? [o.lang] : ['en', 'de', 'fr', 'es', 'it'], ix = index(o.names, LL);
    /* which language the game is in: the one most of the names belong to */
    let lang = LL[0]; if (LL.length > 1) { const v = {}; for (const p of pics) for (const x of parse(p.L, p.c, ix).K) if (x.k !== 'n') for (const l of x.ls) v[l] = (v[l] || 0) + (x.d ? .5 : 1) * (5 / x.ls.length) + .001; lang = LL.slice().sort((a, b) => (v[b] || 0) - (v[a] || 0))[0]; }
    /* a list of the party with levels missing: read the list again, bigger */
    for (const p of pics) { const R = parse(p.L, p.c, ix, lang); if (!R.party || R.S.every(q => q.lv != null)) continue; const h = Math.max(...R.row.map(q => q.b.h)), ys = R.row.map(q => q.b.cy).sort((a, b) => a - b), gap = Math.min(p.c.height * .2, Math.max(h * 2, ...ys.slice(1).map((y, i) => y - ys[i]))); p.L.push(...await again(w, p.c, Math.min(...R.row.map(q => q.b.x)) - h, ys[0] - gap * 1.4, Math.max(...R.row.map(q => q.b.x)) + p.c.width * .32, ys[ys.length - 1] + gap * 1.4)); }
    const out = [], nicks = []; let order = null;
    for (const p of pics) { const R = parse(p.L, p.c, ix, lang), A = build(R, o); if (R.party) { order = A.map(z => z.key); R.nick.forEach(q => nicks.push(q)); }
      for (const a of A) { const z = out.find(q => q.key === a.key); if (!z) { out.push(a); continue; } for (const f of ['lv', 'ab', 'it', 'nat', 'st', 'up', 'dn', 'tera']) if (a[f] != null && (z[f] == null || f !== 'lv')) z[f] = a[f]; if (a.mv.length > z.mv.length) z.mv = a.mv; if (a.det) z.det = 1; } p.c.width = 0; }
    for (const z of out) { const F = o.forms ? o.forms(z.key) : [z.key]; if (F.length > 1) z.key = best(F, k => o.fits(k, { m: z.mv, a: z.ab ? [z.ab] : [], st: z.st, lv: z.lv }) - F.indexOf(k) * .01); delete z.b; delete z.y; }
    return { mons: order ? out.filter(z => order.some(k => k === z.key || o.forms && o.forms(k).includes(z.key))).concat(out.filter(z => !order.some(k => k === z.key || o.forms && o.forms(k).includes(z.key)))) : out, nicks, lang, party: !!order };
  }
  const done = async () => { if (W) { const x = W; W = null; try { await x.terminate(); } catch (e) { } } };
  /* names in the languages of the games: urls(l) = the files of a language, later ones win */
  async function names(base, urls, langs) { const N = {}; await Promise.all(langs.filter(l => l !== 'en').map(async l => { N[l] = {}; for (const u of urls(l)) { const r = await fetch(u); if (!r.ok) continue; const j = await r.json(); for (const k in j) N[l][k] = Object.assign(N[l][k] || {}, j[k]); } })); const out = {}; for (const k in base) out[k] = base[k].map(([key, en]) => { const x = { en }; for (const l in N) x[l] = (N[l][k] || {})[en] || en; return [key, x]; }); return out; }
  return { read, names, done, plain, langs: l => OCRL[l] ? [l] : ['en', 'de', 'fr', 'es', 'it'], cjk: l => !!OCRL[l] };
})();
