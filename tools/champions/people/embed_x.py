# embed_x.py w=weather.json t=trickroom.json p=psychic.json bw=boss.json ...: the networks only for teams with such a plan (NETX in public/bb2/sim.js; w/t/p against people, bw/bt/bp against a game's own trainers). Keys that aren't given stay as they are; key= takes one out
import json, sys, re, base64, os, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/bb2/sim.js'); s = open(D, encoding='utf8').read(); m = re.search(r"const NETX = (\{[^\n]*\});", s); o = json.loads(m.group(1))
for a in sys.argv[1:]:
    k, f = a.split('=', 1)
    if not f: o.pop(k, None); continue
    if f in o: o[k] = f; continue  # the same network as that key
    N = json.load(open(f)); w = np.concatenate([np.array(x, float) for x in N['w']]); assert abs(w).max() < 32.7, 'weights too big'; o[k] = base64.b64encode(np.round(w * 1000).astype('<i2').tobytes()).decode()
open(D, 'w', encoding='utf8').write(s[:m.start(1)] + json.dumps(o, separators=(',', ':')) + s[m.end(1):]); print({k: len(v) for k, v in o.items()})
