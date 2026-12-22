# train_pol.py <out.json> <rows.jsonl...>: a small network that learns which choice real players take (softmax over the choices). numpy only.
import json, sys, numpy as np
rng = np.random.default_rng(1); out = sys.argv[1]; EP = 14; H1, H2 = 32, 16
C, K, O, chosen, eng, gid = [], [], [0], [], [], []
for f in sys.argv[2:]:
    for l in open(f):
        i, r, j, e, c, L = json.loads(l); b = O[-1]; C.append(c); K.extend(L); O.append(b + len(L)); chosen.append(b + j); eng.append(b + e); gid.append(i)
C = np.array(C, 'f4'); K = np.array(K, 'f4'); O = np.array(O); ch = np.array(chosen); eng = np.array(eng); gid = np.array(gid); n = len(C); seg = np.repeat(np.arange(n), np.diff(O)); X = np.concatenate([C[seg], K], 1)
te = gid % 5 == 0; tr = np.where(~te)[0]; ti = np.where(te)[0]; print(n, 'choices', X.shape, 'test', te.sum(), flush=True)
d = X.shape[1]; W = [rng.normal(0, 1, (d, H1)) * np.sqrt(2 / d), np.zeros(H1), rng.normal(0, 1, (H1, H2)) * np.sqrt(2 / H1), np.zeros(H2), rng.normal(0, .1, (H2, 1)), np.zeros(1)]; W = [w.astype('f4') for w in W]
M = [np.zeros_like(w) for w in W]; V = [np.zeros_like(w) for w in W]; step = 0
def fwd(x): a = x @ W[0] + W[1]; h = np.maximum(a, 0); b = h @ W[2] + W[3]; g = np.maximum(b, 0); return a, h, b, g, (g @ W[4] + W[5])[:, 0]
def rows(ix): L = np.diff(O)[ix]; s = np.repeat(np.arange(len(ix)), L); p = np.concatenate([np.arange(O[i], O[i + 1]) for i in ix]); return p, s
def soft(z, s, m): mx = np.full(m, -1e9, 'f4'); np.maximum.at(mx, s, z); e = np.exp(z - mx[s]); t = np.bincount(s, e, m); return (e / t[s]).astype('f4')
def ev(ix):
    p, s = rows(ix); z = fwd(X[p])[4]; q = soft(z, s, len(ix)); pos = np.full(len(X), -1); pos[p] = np.arange(len(p)); top = np.lexsort((-z, s)); first = np.unique(s[top], return_index=True)[1]
    sw = K[ch[ix], 0] == 1; pr = K[ch[ix], 10] == 1; pk = p[top[first]]; ok = pk == ch[ix]
    return dict(logloss=float(-np.log(q[pos[ch[ix]]] + 1e-9).mean()), same=float(ok.mean()), engine=float((eng[ix] == ch[ix]).mean()), p_switch=float(np.bincount(s, q * K[p, 0]).mean()), switches=float(sw.mean()), p_protect=float(np.bincount(s, q * K[p, 10]).mean()), protects=float(pr.mean()), protect_found=float((K[pk, 10][pr] == 1).mean()) if pr.any() else 0)
def pack(): return dict(d=d, h=[H1, H2], w=[[round(float(v), 3) for v in w.ravel()] for w in W])
best = None
for ep in range(EP):
    rng.shuffle(tr); lr = 2e-3 * (1 if ep < EP * .5 else .4 if ep < EP * .8 else .12)
    for k in range(0, len(tr), 256):
        ix = tr[k:k + 256]; p, s = rows(ix); x = X[p]; a, h, b, g, z = fwd(x); q = soft(z, s, len(ix)); y = np.zeros(len(p), 'f4'); pos = np.cumsum(np.r_[0, np.diff(O)[ix]])[:-1] + ch[ix] - O[ix]; y[pos] = 1
        dz = ((q - y) / len(ix))[:, None]; G4 = g.T @ dz; dg = (dz @ W[4].T) * (b > 0); G2 = h.T @ dg; dh = (dg @ W[2].T) * (a > 0); G = [x.T @ dh, dh.sum(0), G2, dg.sum(0), G4, dz.sum(0)]; step += 1
        for i in range(6): gg = G[i] + (1e-5 * W[i] if i % 2 == 0 else 0); M[i] = .9 * M[i] + .1 * gg; V[i] = .999 * V[i] + .001 * gg * gg; W[i] -= lr * (M[i] / (1 - .9 ** step)) / (np.sqrt(V[i] / (1 - .999 ** step)) + 1e-8)
        W = [w.astype('f4') for w in W]
    r = ev(ti)
    if best is None or r['logloss'] < best[0]: best = (r['logloss'], pack(), r)
    if ep % 3 == 0 or ep == EP - 1: print(ep, {k: round(v, 3) for k, v in r.items()}, flush=True)
json.dump(dict(best[1], test={k: round(v, 4) for k, v in best[2].items()}, n=n), open(out, 'w'), separators=(',', ':')); print('best', {k: round(v, 3) for k, v in best[2].items()})
