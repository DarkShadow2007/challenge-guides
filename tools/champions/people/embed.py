# embed.py <doubles.json> <singles.json> <boss doubles.json> <boss singles.json>: puts the trained networks into public/bb2/sim.js (weights as whole thousandths, 16 bit, base64)
import json, sys, re, base64, numpy as np
R = '../../../public/bb2/sim.js'; import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), R); s = open(D).read(); o = {}
for k, f in zip(('d', 's', 'bd', 'bs'), sys.argv[1:5]):
    N = json.load(open(f)); w = np.concatenate([np.array(a, float) for a in N['w']]); assert abs(w).max() < 32.7, 'weights too big'; o[k] = base64.b64encode(np.round(w * 1000).astype('<i2').tobytes()).decode()
n = re.sub(r"const NETB = \{[^\n]*\};", lambda m: "const NETB = " + json.dumps(o, separators=(',', ':')) + ";", s, count=1); assert "const NETB = " in n; open(D, 'w').write(n); print({k: len(v) for k, v in o.items()})
