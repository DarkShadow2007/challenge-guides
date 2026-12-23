# embed_val.py d=<val_d.json> s=<val_s.json>: puts the "who is ahead" networks (train_val.py) into public/bb2/sim.js
import base64, json, os, re, struct, sys
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/bb2/sim.js'); s = open(f).read()
m = re.search(r'const VNB = (\{[^\n]*\});', s); o = json.loads(m.group(1))
for a in sys.argv[1:]:
    k, p = a.split('=', 1); v = [x for w in json.load(open(p))['w'] for x in w]; q = [round(x * 1000) for x in v]; assert max(map(abs, q)) < 32768, k
    o[k] = base64.b64encode(struct.pack('<%dh' % len(q), *q)).decode()
s = s[:m.start(1)] + json.dumps(o, separators=(',', ':')) + s[m.end(1):]; open(f, 'w').write(s); print({k: len(v) for k, v in o.items()})
