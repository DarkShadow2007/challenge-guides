# embed_ms.py [NETB=<net.json>] [NETQ=<small net.json>] [VNB=<val.json>]: puts networks for the single battles of the main games (key "ms") into public/bb2/sim.js; the others stay as they are
import base64, json, os, re, struct, sys
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/bb2/sim.js'); s = open(f, encoding='utf8').read()
for a in sys.argv[1:]:
    k, p = a.split('=', 1); d = json.load(open(p)); d = d.get('s') or d.get('ms') or d; q = [round(x * 1000) for w in d['w'] for x in w]; assert max(map(abs, q)) < 32768, k
    m = re.search(r'const ' + k + r' = (\{[^\n]*?\});', s); t = re.sub(r'([{,])\s*([a-z]+):', r'\1"\2":', m.group(1)); o = json.loads(t); o['ms'] = base64.b64encode(struct.pack('<%dh' % len(q), *q)).decode()
    s = s[:m.start(1)] + json.dumps(o, separators=(',', ':')) + s[m.end(1):]; print(k, {x: len(v) for x, v in o.items()})
open(f, 'w', encoding='utf8').write(s)
