"""Records what the tutorial says, with the natural voice (Supertonic 3), a woman and a man: public/voice/tour/{f,m}/<name>.webm + clips.json.
python3 tools/voice/tour.py <folder with the model files> [seconds]     needs numpy, onnxruntime, node and ffmpeg
Only records what is missing (the name comes from the words, so a changed text gets a new recording) and puts recordings nobody needs any more into <folder>/old. Model files: the pieces of public/voice/files.json, put together (<name>.onnx, unicode_indexer.bin, voice.bin)."""
import sys, os, json, re, subprocess, unicodedata, time, multiprocessing as mp
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/voice/tour'); M = sys.argv[1]; END = time.time() + float(sys.argv[2] if len(sys.argv) > 2 else 1e9); STEPS = 12
SND = [('Pok[ée]mon', 'Pokay-mon'), ('Pok[ée]dex', 'Pokay dex'), (r'\bTCG\b', 'tee see gee'), ('Nuzlocke', 'Nuzlock'), (r'\bZ-A\b', 'Z A'), (r'\bROM\b', 'rom')]
T = None
def start():
    global T
    import onnxruntime as ort
    o = ort.SessionOptions(); o.intra_op_num_threads = 1; o.log_severity_level = 3
    f = lambda n: ort.InferenceSession(os.path.join(M, n + '.onnx'), o, providers=['CPUExecutionProvider'])
    T = [f(n) for n in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')] + [np.fromfile(os.path.join(M, 'unicode_indexer.bin'), np.int32), np.frombuffer(open(os.path.join(M, 'voice.bin'), 'rb').read()[48:], np.float32)]
def say(text, lang, v, steps=STEPS):
    dp, te, ve, vo, ix, st = T; t = text.replace(' GO', ' Go')
    if lang == 'en':
        for a, b in SND: t = re.sub(a, b, t)
    t = unicodedata.normalize('NFKD', t); t = re.sub('[–—‑]', '-', t); t = re.sub('[“”„«»]', '"', t); t = re.sub('[‘’]', "'", t); l = lang[:2]
    if not re.search('[.!?…。！？]$', t): t += '.'
    ids = [int(ix[c]) for c in np.frombuffer(f'<{l}>{t}</{l}>'.encode('utf-16-le'), np.uint16) if ix[c] >= 0]; n = len(ids)
    ti = np.array([ids], np.int64); tm = np.ones((1, 1, n), np.float32); ttl = st[v * 12800:(v + 1) * 12800].reshape(1, 50, 256); sd = st[128000 + v * 128:128128 + v * 128].reshape(1, 8, 16)
    sec = float(dp.run(['duration'], dict(text_ids=ti, style_dp=sd, text_mask=tm))[0].ravel()[0]) / 1.05; k = int(np.ceil(sec * 44100 / 3072)); emb = te.run(['text_emb'], dict(text_ids=ti, style_ttl=ttl, text_mask=tm))[0]
    x = np.random.default_rng(1).standard_normal((1, 144, k), np.float32); lm = np.ones((1, 1, k), np.float32)
    for i in range(steps): x = ve.run(['denoised_latent'], dict(noisy_latent=x, text_emb=emb, style_ttl=ttl, text_mask=tm, latent_mask=lm, total_step=np.array([steps], np.float32), current_step=np.array([i], np.float32)))[0]
    return vo.run(['wav_tts'], dict(latent=x))[0].ravel()[:int(sec * 44100)]
def trim(w):
    # the model puts about half a second of silence at both ends
    k = np.flatnonzero(np.convolve(np.abs(w), np.ones(441) / 441, 'same') > .006)
    if not len(k): return w
    w = w[max(0, k[0] - 1300):k[-1] + 4000].copy(); f = np.linspace(0, 1, 400, dtype=np.float32); w[:400] *= f; w[-400:] *= f[::-1]; return w
def one(j):
    l, t, n, g = j
    if time.time() > END: return 0
    # pieces of whole sentences, long ones on their own: the voice stays steady
    P = []
    for s in re.findall(r'[^.!?。！？]+[.!?。！？]*(?:\d+[.!?]*)*', t):
        if P and len(P[-1]) + len(s) < (70 if l in ('ja', 'ko') else 150): P[-1] += s
        else: P.append(s.strip())
    W = []
    for p in P:
        if not re.search(r'\w', p): continue
        if W: W.append(np.zeros(int(44100 * .3), np.float32))
        W.append(trim(say(p, l, int(n[0]) if g == 's' else 5 if g == 'm' else 0)))
    w = np.concatenate(W); a = np.abs(w); w = w * min(.95 / a.max(), .09 / np.sqrt(np.mean(w[a > .01] ** 2))); w = np.concatenate([np.zeros(1500, np.float32), w]); f = os.path.join(OUT, g, n + '.webm')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '20k', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', f + '.tmp.webm'], input=w.astype('<f4').tobytes(), check=True); os.replace(f + '.tmp.webm', f); return len(w) / 44100
if __name__ == '__main__':
    L = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'tour.js')])); [os.makedirs(os.path.join(OUT, g), exist_ok=True) for g in 'fms']
    J = [(l, t, n, g) for l, t, n in L for g in 'fm' if not os.path.exists(os.path.join(OUT, g, n + '.webm'))]
    J += [(l, t, n, 's') for l, t, n in json.loads(subprocess.check_output(['node', os.path.join(HERE, 'tour.js'), 's'])) if not os.path.exists(os.path.join(OUT, 's', n + '.webm'))]; print(len(J), 'to record')
    with mp.Pool(min(4, os.cpu_count()), start) as p: d = [x for x in p.imap_unordered(one, J) if x]
    print(len(d), 'recorded,', round(sum(d)), 'seconds'); need = {n for _, _, n in L}
    for g in 'fm':
        for f in os.listdir(os.path.join(OUT, g)):
            if f.split('.')[0] not in need: os.makedirs(os.path.join(M, 'old'), exist_ok=True); os.replace(os.path.join(OUT, g, f), os.path.join(M, 'old', g + '-' + f))
    ok = sorted(n for n in need if all(os.path.exists(os.path.join(OUT, g, n + '.webm')) for g in 'fm')); json.dump(ok, open(os.path.join(OUT, 'clips.json'), 'w'), separators=(',', ':')); print(len(ok), 'of', len(need), 'texts ready')
