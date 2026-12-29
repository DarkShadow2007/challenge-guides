"""Writes public/voice/files.json: where the natural voice's pieces are, how big each is and its SHA-256 (the page keeps a piece only if it matches).
python3 -I files.py <folder with the three unpacked npm packages: multi, multi-2, multi-3> <ort-wasm-simd-threaded.wasm> <onnxruntime-web version>"""
import base64, hashlib, json, os, sys
D, W, V = sys.argv[1:4]
s = open(os.path.join(D, 'multi/voice.js')).read(); o = json.loads(s[s.index('export default') + 14:].strip().rstrip(';'))
out = {}
for n, f in o['files'].items():
    if n == 'tts.json': continue
    L = []
    for p in f['parts']:
        k = p.split('/')[1]; name, ver = k.split('@'); t = open(os.path.join(D, name.replace('donki-lle-voice-', ''), p.split('/', 2)[2])).read(); b = base64.b64decode(t.split('"')[1])
        L.append(['npm/' + p, len(b), len(t), hashlib.sha256(b).hexdigest()])
    assert sum(x[1] for x in L) == f['size'], n
    out[n.split('.')[0]] = L
b = open(W, 'rb').read(); out['wasm'] = [[f'npm/onnxruntime-web@{V}/dist/ort-wasm-simd-threaded.wasm', len(b), len(b), hashlib.sha256(b).hexdigest()]]
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])), '../../public/voice/files.json'), 'w'), separators=(',', ':'))
print({k: sum(x[1] for x in v) for k, v in out.items()}, sum(x[1] for v in out.values() for x in v))
