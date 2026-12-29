/* The natural voice of the chat (ask.js): runs completely on the device, no service behind it. Loaded only when the reader wants it.
   Model: Supertonic 3 by Supertone (OpenRAIL-M licence: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE), packed for the web as @3sln/donki-lle-voice-multi; ort.mjs = onnxruntime-web by Microsoft (MIT).
   files.json (tools/voice/files.py) lists the pieces on jsDelivr with their SHA-256: a piece that doesn't match is thrown away; pieces are read as text, never run.
   In: {do:'get'} loads what is missing · {do:'load'} · {do:'say', id, text, lang, v (0-4 female, 5-9 male), steps} · {do:'stop'}. Out: {p} progress 0-1, {got}, {ready}, {none} = not on the device, {id, w, ms}, {err} */
import * as ort from './ort.mjs';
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
async function load() {
  const F = await list(), c = await caches.open(STORE), one = async L => { const b = new Uint8Array(L.reduce((a, p) => a + p[1], 0)); let n = 0; for (const p of L) { const r = await c.match(kOf(p)); if (!r) return null; b.set(new Uint8Array(await r.arrayBuffer()), n); n += p[1]; } return b; };
  for (const p of Object.values(F).flat()) if (!(await c.match(kOf(p)))) return false;
  ort.env.wasm.wasmBinary = await one(F.wasm); ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; const o = {executionProviders:['wasm'], graphOptimizationLevel:'all'}, s = {};
  for (const [k, f] of [['dp', 'duration_predictor'], ['te', 'text_encoder'], ['ve', 'vector_estimator'], ['vo', 'vocoder']]) s[k] = await ort.InferenceSession.create(await one(F[f]), o);
  IX = new Int32Array((await one(F.unicode_indexer)).buffer); VO = new Float32Array((await one(F.voice)).buffer, 48); S = s; return true;
}
const rest = () => new Promise(r => setTimeout(r));
async function say(d) {
  const me = d.id, text = d.text.normalize('NFKD').replace(/[–—‑]/g, '-').replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'"), ids = [];
  for (const ch of `<${d.lang}>${text}${/[.!?…。！？]$/.test(text) ? '' : '.'}</${d.lang}>`) for (let i = 0; i < ch.length; i++) { const x = IX[ch.charCodeAt(i)]; if (x >= 0) ids.push(BigInt(x)); }
  const n = ids.length, t0 = performance.now(), tm = T(new Float32Array(n).fill(1), [1, 1, n]), ti = new ort.Tensor('int64', BigInt64Array.from(ids), [1, n]), ttl = T(VO.slice(d.v * 12800, (d.v + 1) * 12800), [1, 50, 256]), dp = T(VO.slice(128000 + d.v * 128, 128128 + d.v * 128), [1, 8, 16]);
  const sec = (await S.dp.run({text_ids:ti, style_dp:dp, text_mask:tm})).duration.data[0] / 1.05, len = Math.ceil(sec * 44100 / 3072), emb = (await S.te.run({text_ids:ti, style_ttl:ttl, text_mask:tm})).text_emb;
  const x = new Float32Array(144 * len); for (let i = 0; i < x.length; i++) x[i] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const lm = T(new Float32Array(len).fill(1), [1, 1, len]); let L = T(x, [1, 144, len]);
  for (let i = 0; i < d.steps; i++) { await rest(); if (now !== me) return; L = (await S.ve.run({noisy_latent:L, text_emb:emb, style_ttl:ttl, text_mask:tm, latent_mask:lm, total_step:T(new Float32Array([d.steps]), [1]), current_step:T(new Float32Array([i]), [1])})).denoised_latent; }
  await rest(); if (now !== me) return; const w = (await S.vo.run({latent:L})).wav_tts.data.slice(0, Math.floor(sec * 44100)); postMessage({id:me, w, ms:performance.now() - t0}, [w.buffer]);
}
/* one job after the other; a new "say" or "stop" ends the running one at its next step */
let Q = Promise.resolve();
onmessage = e => { const d = e.data; if (d.do === 'say') now = d.id; if (d.do === 'stop') { now = 0; return; }
  Q = Q.then(async () => { try { if (d.do === 'get') { await get(); postMessage({got:1}); } else if (d.do === 'load') { if (S || await load()) postMessage({ready:1}); else postMessage({none:1}); } else if (d.do === 'say' && now === d.id) await say(d); } catch (x) { postMessage({err:String(x && x.message || x), at:d.do}); } }); };
