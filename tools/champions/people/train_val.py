# train_val.py <out.json> <battles.jsonl> [start.json]: a small network that says who is ahead in a position (trained on who won in the end). numpy only.
# With start.json it goes on from that network, gently (real battles are few and noisy): first only how sure it is, then the rest.
# The same network looks at both sides and the difference counts, so it can't prefer a side.
import json, os, sys, numpy as np
rng = np.random.default_rng(1); A, B, G, Y, P, gid, A2, B2 = [], [], [], [], [], [], [], []
for i, l in enumerate(open(sys.argv[2])):
    w, L = json.loads(l)[:2]
    for a, b, g, a2, b2, p in L: A.append(a); B.append(b); A2.append(a2); B2.append(b2); G.append(g); Y.append(w); P.append(p); gid.append(i)
A, B, G, Y, P, A2, B2 = [np.array(v, 'f4') for v in (A, B, G, Y, P, A2, B2)]; gid = np.array(gid)
if os.environ.get('FEW'): A2, B2 = A2[:, :0], B2[:, :0]   # without the field's extra numbers, like the network in use
X0 = np.concatenate([A, B, G, A2, B2], 1); X1 = np.concatenate([B, A, G, B2, A2], 1); te = gid % 10 == 0; tr = np.where(~te)[0]
IN = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None; d = X0.shape[1]; H1, H2 = 24, 12; EP = 6 if IN else 10; print(gid.max() + 1, 'battles', X0.shape, 'win', Y.mean().round(3), flush=True)
W = [rng.normal(0, 1, (d, H1)) * np.sqrt(2 / d), np.zeros(H1), rng.normal(0, 1, (H1, H2)) * np.sqrt(2 / H1), np.zeros(H2), rng.normal(0, .1, (H2, 1)), np.zeros(1)]; W = [w.astype('f4') for w in W]; M = [np.zeros_like(w) for w in W]; V = [np.zeros_like(w) for w in W]; st = 0
def fwd(x): a = x @ W[0] + W[1]; h = np.maximum(a, 0); b = h @ W[2] + W[3]; g = np.maximum(b, 0); return a, h, b, g, (g @ W[4] + W[5])[:, 0]
def back(x, f, dz): a, h, b, g, _ = f; dz = dz[:, None]; dg = (dz @ W[4].T) * (b > 0); dh = (dg @ W[2].T) * (a > 0); return [x.T @ dh, dh.sum(0), h.T @ dg, dg.sum(0), g.T @ dz, dz.sum(0)]
sg = lambda z: 1 / (1 + np.exp(-z)); ll = lambda q, y: float(-(y * np.log(q + 1e-7) + (1 - y) * np.log(1 - q + 1e-7)).mean()); acc = lambda q, y: float(((q > .5) == (y > .5)).mean())
# the hand-made formula, as good as it can be scaled
k = 1.; p = np.clip(P, -9, 9)
for _ in range(300): k += .3 * ((Y[~te] - sg(k * p[~te])) * p[~te]).mean()
q = sg(k * p[te]); early = G[te][:, 2] < .3; print('formula: k %.2f logloss %.4f right %.3f early %.3f' % (k, ll(q, Y[te]), acc(q, Y[te]), acc(q[early], Y[te][early])), flush=True)
if IN:
    W = [np.array(v, 'f4').reshape(w.shape) for v, w in zip(IN['w'], W)]; z0 = fwd(X0)[4] - fwd(X1)[4]; q = sg(z0[te]); print('start: logloss %.4f right %.3f early %.3f' % (ll(q, Y[te]), acc(q, Y[te]), acc(q[early], Y[te][early])))
    k = .5
    for _ in range(300): k += .3 * ((Y[tr] - sg(k * z0[tr])) * z0[tr]).mean()
    W[4] *= k; q = sg(k * z0[te]); print('only how sure (x%.2f): logloss %.4f' % (k, ll(q, Y[te])), flush=True)
best = None
for ep in range(EP):
    rng.shuffle(tr); lr = (3e-4 if IN else 2e-3) * (1 if ep < EP * .5 else .3 if ep < EP * .8 else .08)
    for o in range(0, len(tr), 512):
        ix = tr[o:o + 512]; f0, f1 = fwd(X0[ix]), fwd(X1[ix]); r = (sg(f0[4] - f1[4]) - Y[ix]) / len(ix); g0, g1 = back(X0[ix], f0, r), back(X1[ix], f1, -r); st += 1
        for i in range(6): gg = g0[i] + g1[i] + ((1e-3 if IN else 1e-5) * W[i] if i % 2 == 0 else 0); M[i] = .9 * M[i] + .1 * gg; V[i] = .999 * V[i] + .001 * gg * gg; W[i] = (W[i] - lr * (M[i] / (1 - .9 ** st)) / (np.sqrt(V[i] / (1 - .999 ** st)) + 1e-8)).astype('f4')
    if IN or ep % 3 == 0 or ep == EP - 1: q = sg(fwd(X0[te])[4] - fwd(X1[te])[4]); print(ep, 'logloss %.4f right %.3f early %.3f' % (ll(q, Y[te]), acc(q, Y[te]), acc(q[early], Y[te][early])), flush=True)
    if IN:
        if best is None or ll(q, Y[te]) < best[0]: best = (ll(q, Y[te]), [w.copy() for w in W])
if best: W = best[1]
json.dump(dict(d=d, h=[H1, H2], w=[[round(float(v), 3) for v in w.ravel()] for w in W]), open(sys.argv[1], 'w'))
