/* The natural voice of the chat (ask.js): runs completely on the device, no service behind it. Loaded only when the reader wants it.
   Model: Supertonic 3 by Supertone (OpenRAIL-M licence: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE), packed for the web as @3sln/donki-lle-voice-multi; ort.mjs = onnxruntime-web by Microsoft (MIT).
   files.json (tools/voice/files.py) lists the pieces on jsDelivr with their SHA-256: a piece that doesn't match is thrown away; pieces are read as text, never run.
   Two of these can work together (ask.js starts the second one on devices that have room): the model works out every step twice, with the text and without it, and the second worker does the "without" half at the same time; it also turns the sound of one sentence into a wave while the first is at the next.
   In: {do:'get'} loads what is missing · {do:'load', help: 1 = this is the second one} · {do:'link', port} = the line between the two · {do:'say', id, L: the sentences, lang, v (0-4 female, 5-9 male), sp = how fast (1 = normal), steps, first: steps for the first one} · {do:'stop'}. Out: {p} progress 0-1, {got}, {ready}, {none} = not on the device, {id, i, w} = sentence i as a wave, {err} */
import * as ort from './ort.mjs';
/* The model file as it comes does both halves in one go and puts them together itself. split() rewrites its list of steps (ONNX = protobuf, the numbers stay as they are): "sel" says which half ([0] with the text, [1] without, [0, 1] both), "rep" = how many times, out comes the raw direction */
const utf = new TextEncoder(), str = b => new TextDecoder().decode(b);
function* flds(b, i, e) { const v = () => { let x = 0, m = 1, c; do { c = b[i++]; x += (c & 127) * m; m *= 128; } while (c & 128); return x; }; while (i < e) { const s = i, k = v(), t = k % 8, no = (k - t) / 8; let a = i, z; if (t === 2) { const n = v(); a = i; z = i += n; } else { if (t === 0) v(); else i += t === 5 ? 4 : 8; z = i; } yield {no, s, a, z}; } }
const vint = n => { const o = []; do { o.push(n > 127 ? n % 128 + 128 : n); n = Math.floor(n / 128); } while (n); return o; }, cat = L => { const o = new Uint8Array(L.reduce((a, x) => a + x.length, 0)); let n = 0; for (const x of L) { o.set(x, n); n += x.length; } return o; }, fld = (no, d) => { const x = typeof d === 'string' ? utf.encode(d) : d; return cat([vint(no * 8 + 2), vint(x.length), x]); };
function split(b) {
  const V = '/vector_estimator', CAT = [5, 6, 7].map(i => V + '/Concat_' + i), OUT = V + '/vector_field/proj_out/Mul_output_0', REP = 'onnx::Tile_1065', DROP = new Set([...['Shape_10', 'Gather_5', 'Add', 'Div', 'Mul_5', 'Slice_1', 'Slice_2'].map(x => V + '/' + x), '/Mul_1', '/Mul_2', '/Sub', '/Mul_3', '/Add', '/Mul_4', '/Reciprocal', '/Reshape_1']);
  const info = (n, type, D) => cat([fld(1, n), fld(2, fld(1, cat([[8, type], fld(2, cat(D.map(d => fld(1, typeof d === 'string' ? fld(2, d) : cat([[8], vint(d)])))))])))]);
  const one = (f, no) => { for (const x of flds(b, f.a, f.z)) if (x.no === no) return str(b.subarray(x.a, x.z)); return ''; }; let cut = 0, sum = 0, G; const top = []; for (const f of flds(b, 0, b.length)) if (f.no === 7) { G = f; top.push(0); } else top.push(b.subarray(f.s, f.z));
  const L = [];
  for (const f of flds(b, G.a, G.z)) {
    if (f.no === 12) continue; if (f.no === 5 && one(f, 8) === REP) { cut++; continue; }
    if (f.no === 1) { const n = one(f, 3); if (DROP.has(n)) { cut++; continue; } if (CAT.includes(n)) { const o = one(f, 2); sum++; L.push(fld(1, cat([...flds(b, f.a, f.z)].map(x => x.no === 2 ? fld(2, o + '_all') : b.subarray(x.s, x.z)))), fld(1, cat([fld(1, o + '_all'), fld(1, 'sel'), fld(2, o), fld(3, n + '_sel'), fld(4, 'Gather')]))); continue; } }
    L.push(b.subarray(f.s, f.z));
  }
  if (sum !== 3 || cut !== DROP.size + 1) throw Error('model'); L.push(fld(11, info('sel', 7, ['k'])), fld(11, info(REP, 7, [3])), fld(12, info(OUT, 1, ['k', 144, 'latent_length'])));
  const n = L.reduce((a, x) => a + x.length, 0), H = [vint(58), vint(n)]; return cat(top.flatMap(x => x || [...H, ...L]));
}
const CDN = 'https://cdn.jsdelivr.net/', STORE = 'voice-1', T = (d, s) => new ort.Tensor('float32', d, s); let S = null, IX, VO, now = 0;
const list = async () => (await fetch('files.json')).json(), kOf = p => new URL('p/' + p[3], self.location.href).href;
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
const unb = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b; };
async function get() {
  const F = await list(), c = await caches.open(STORE), P = Object.values(F).flat(), all = P.reduce((a, p) => a + p[2], 0); let done = 0, last = 0;
  const tell = n => { const p = (done + n) / all; if (p - last >= .005) { last = p; postMessage({p}); } };
  for (const p of P) {
    if (!(await c.match(kOf(p)))) {
      const r = await fetch(CDN + p[0], {credentials:'omit', mode:'cors'}); if (!r.ok) throw Error('http ' + r.status);
      const b = new Uint8Array(p[2]), rd = r.body.getReader(); let n = 0; for (;;) { const x = await rd.read(); if (x.done) break; if (n + x.value.length > p[2]) throw Error('size'); b.set(x.value, n); n += x.value.length; tell(n); }
      if (n !== p[2]) throw Error('size'); const d = /\.js$/.test(p[0]) ? unb(new TextDecoder().decode(b).split('"')[1]) : b; if (await hex(d) !== p[3]) throw Error('sum');
      await c.put(kOf(p), new Response(d, {headers:{'content-type':'application/octet-stream', 'content-length':String(d.length)}}));
    }
    done += p[2]; tell(0);
  }
}
async function load(help) {
  const F = await list(), c = await caches.open(STORE), one = async L => { const b = new Uint8Array(L.reduce((a, p) => a + p[1], 0)); let n = 0; for (const p of L) { const r = await c.match(kOf(p)); if (!r) return null; b.set(new Uint8Array(await r.arrayBuffer()), n); n += p[1]; } return b; };
  for (const p of Object.values(F).flat()) if (!(await c.match(kOf(p)))) return false;
  ort.env.wasm.wasmBinary = await one(F.wasm); ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; const o = {executionProviders:['wasm'], graphOptimizationLevel:'all'}, s = {};
  for (const [k, f] of [['dp', 'duration_predictor'], ['te', 'text_encoder'], ['ve', 'vector_estimator'], ['vo', 'vocoder']]) if (!help || k[0] === 'v') s[k] = await ort.InferenceSession.create(k === 've' ? split(await one(F[f])) : await one(F[f]), o);
  if (help) { S = s; return true; }
  IX = new Int32Array((await one(F.unicode_indexer)).buffer); VO = new Float32Array((await one(F.voice)).buffer, 48); S = s; return true;
}
const rest = () => new Promise(r => setTimeout(r));
/* every sentence comes with about half a second of silence at both ends: that is where the odd pauses came from */
const trim = w => { const n = 441, loud = i => { let s = 0; for (let k = i; k < i + n && k < w.length; k++) s += w[k] < 0 ? -w[k] : w[k]; return s / n > .006; }; let a = 0, z = w.length - n; while (a < z && !loud(a)) a += n; while (z > a && !loud(z)) z -= n; const o = w.slice(Math.max(0, a - 1300), Math.min(w.length, z + n + 4000)), f = 400; for (let i = 0; i < f && i < o.length; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; } return o; };
async function say(d) { for (let i = 0; i < d.L.length && now === d.id; i++) await piece(d, i); }
async function piece(d, at) {
  const me = d.id, text = d.L[at].normalize('NFKD').replace(/[–—‑]/g, '-').replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'"), ids = [];
  for (const ch of `<${d.lang}>${text}${/[.!?…。！？,;:、]$/.test(text) ? '' : '.'}</${d.lang}>`) for (let i = 0; i < ch.length; i++) { const x = IX[ch.charCodeAt(i)]; if (x >= 0) ids.push(BigInt(x)); }
  const n = ids.length, tm = T(new Float32Array(n).fill(1), [1, 1, n]), ti = new ort.Tensor('int64', BigInt64Array.from(ids), [1, n]), ttl = T(VO.slice(d.v * 12800, (d.v + 1) * 12800), [1, 50, 256]), dp = T(VO.slice(128000 + d.v * 128, 128128 + d.v * 128), [1, 8, 16]);
  const sec = (await S.dp.run({text_ids:ti, style_dp:dp, text_mask:tm})).duration.data[0] / 1.05 / (d.sp || 1), len = Math.ceil(sec * 44100 / 3072), emb = (await S.te.run({text_ids:ti, style_ttl:ttl, text_mask:tm})).text_emb;
  const x = new Float32Array(144 * len); for (let i = 0; i < x.length; i++) x[i] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const F = {text_emb:emb, style_ttl:ttl, text_mask:tm, latent_mask:T(new Float32Array(len).fill(1), [1, 1, len])}, K = at ? d.steps : d.first, D = [1, 144, len]; if (two && !busy) two.postMessage({F:[emb.data, ttl.data, n, len]}); let sent = two && !busy;
  for (let i = 0; i < K; i++) {
    await rest(); if (now !== me) return; const t = i / K, both = i < K - (K > 4 ? 2 : 1); let a, b;
    /* the last two steps do without the second half: measured, no difference to hear */
    if (!both) a = await dir(F, x, D, t, [0]); else if (two && !busy) { if (!sent) { two.postMessage({F:[emb.data, ttl.data, n, len]}); sent = 1; } const h = help({x, t}); [a, b] = await Promise.all([dir(F, x, D, t, [0]), h]); if (now !== me) return; }
    else { const c = await dir(F, x, D, t, [0, 1]); a = c.subarray(0, x.length); b = c.subarray(x.length); }
    for (let k = 0; k < x.length; k++) x[k] += (b ? 4 * a[k] - 3 * b[k] : a[k]) / K;
  }
  await rest(); if (now !== me) return; const end = w => { if (now === me) { w = trim(w.subarray(0, Math.floor(sec * 44100))); postMessage({id:me, i:at, w}, [w.buffer]); } };
  if (two && !busy && at && at < d.L.length - 1) { busy = 1; help({v:x, len}).then(w => { busy = 0; end(w); }, () => { busy = 0; }); } else end((await S.vo.run({latent:T(x, D)})).wav_tts.data);
}
/* the direction from here to the finished sound, for one half or both */
const dir = async (F, x, D, t, sel) => (await S.ve.run({...F, noisy_latent:T(x.slice(), D), current_step:T(new Float32Array([t]), [1]), total_step:T(new Float32Array([1]), [1]), sel:new ort.Tensor('int64', BigInt64Array.from(sel.map(BigInt)), [sel.length]), 'onnx::Tile_1065':new ort.Tensor('int64', BigInt64Array.of(BigInt(sel.length), 1n, 1n), [3])}))['/vector_estimator/vector_field/proj_out/Mul_output_0'].data;
/* the line between the two: two = there is a helper, busy = it is making a wave */
let two = null, busy = 0, jn = 0; const wait = new Map(), help = m => new Promise(r => { const j = ++jn; wait.set(j, r); two.postMessage({...m, j}); });
function link(p, helper) {
  if (!helper) { p.onmessage = e => { const f = wait.get(e.data.j); wait.delete(e.data.j); if (f) f(e.data.r); }; two = p; return; }
  let F, D; p.onmessage = async e => { const m = e.data; if (m.F) { const [emb, ttl, n, len] = m.F; D = [1, 144, len]; F = {text_emb:T(emb, [1, 256, n]), style_ttl:T(ttl, [1, 50, 256]), text_mask:T(new Float32Array(n).fill(1), [1, 1, n]), latent_mask:T(new Float32Array(len).fill(1), [1, 1, len])}; return; }
    const r = m.v ? (await S.vo.run({latent:T(m.v, [1, 144, m.len])})).wav_tts.data.slice() : (await dir(F, m.x, D, m.t, [1])).slice(); p.postMessage({j:m.j, r}, [r.buffer]); };
}
/* one job after the other; a new "say" or "stop" ends the running one at its next step */
let Q = Promise.resolve();
onmessage = e => { const d = e.data; if (d.do === 'say') now = d.id; if (d.do === 'stop') { now = 0; return; }
  Q = Q.then(async () => { try { if (d.do === 'get') { await get(); postMessage({got:1}); } else if (d.do === 'load') { if (S || await load(d.help)) postMessage({ready:1}); else postMessage({none:1}); } else if (d.do === 'link') link(d.port, d.help); else if (d.do === 'say' && now === d.id) await say(d); } catch (x) { postMessage({err:String(x && x.message || x), at:d.do}); } }); };
