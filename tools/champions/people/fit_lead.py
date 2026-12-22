# fit_lead.py <lead rows.jsonl> <d|s> [out.json]: which lead do real players choose? softmax over the pairs (doubles) or Pokemon (singles)
# from the matchup features plus how often each Pokemon led / came in the learning battles. Whole battles are held out for the test.
import json, sys, numpy as np
from collections import defaultdict
R = [json.loads(l) for l in open(sys.argv[1])]; F = sys.argv[2]
tr = [r for r in R if r['g'] % 5]; te = [r for r in R if r['g'] % 5 == 0]
pairs = [(a, b) for a in range(6) for b in range(a + 1, 6)]; base = 2 / 6 if F == 'd' else 1 / 6; K = 12
def rates(T):
    n, led, came = defaultdict(int), defaultdict(int), defaultdict(int)
    for r in T:
        for i, k in enumerate(r['k']): n[k] += 1; led[k] += i in r['lead']; came[k] += i in r['came']
    lg = lambda p: np.log(p / (1 - p)); cb = 4 / 6 if F == 'd' else 3 / 6
    return {k: (lg((led[k] + K * base) / (n[k] + K)) - lg(base), lg((came[k] + K * cb) / (n[k] + K)) - lg(cb), n[k]) for k in n}
def pairrate(T, L):  # how much more often two lead together than their own rates say
    ob, ex = defaultdict(float), defaultdict(float)
    for r in T:
        l = np.array([L.get(k, (0, 0, 0))[0] for k in r['k']]); e = np.array([l[a] + l[b] for a, b in pairs]); e = np.exp(e); e /= e.sum()
        for (a, b), p in zip(pairs, e): ex[tuple(sorted((r['k'][a], r['k'][b])))] += p
        a, b = sorted(r['lead']); ob[tuple(sorted((r['k'][a], r['k'][b])))] += 1
    return {k: float(np.log((ob[k] + 6) / (ex[k] + 6))) for k in ex if ex[k] >= 3}
def mk(T, L, P):
    X, y = [], []
    for r in T:
        l = [L.get(k, (0, 0, 0)) for k in r['k']]; f = np.array(r['f'], float)
        if F == 'd': X.append(np.column_stack([f, [l[a][0] + l[b][0] for a, b in pairs], [l[a][1] + l[b][1] for a, b in pairs], [P.get(tuple(sorted((r['k'][a], r['k'][b]))), 0) for a, b in pairs]])); y.append(pairs.index(tuple(sorted(r['lead']))))
        else: X.append(np.column_stack([f, [x[0] for x in l], [x[1] for x in l]])); y.append(r['lead'][0])
    return np.array(X), np.array(y)
def fit(X, y, cols, l2=3.):
    X = X[:, :, cols]; w = np.zeros(len(cols)); n = len(y)
    for it in range(25):
        z = X @ w; p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); m = (p[:, :, None] * X).sum(1)
        g = (X[np.arange(n), y] - m).sum(0) - l2 * w; H = np.einsum('ij,ijk,ijl->kl', p, X, X) - m.T @ m + l2 * np.eye(len(cols)); w += np.linalg.solve(H, g)
    return w
def top(X, y, w, cols, k=(1, 3)):
    z = X[:, :, cols] @ w; o = np.argsort(-z, 1); p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
    return [round(float((o[:, :j] == y[:, None]).any(1).mean()), 3) for j in k] + [round(float(-np.log(p[np.arange(len(y)), y]).mean()), 3)]
# rates come from the other half of the learning battles, so the fit does not trust them too much
A = [r for r in tr if r['g'] % 2]; B = [r for r in tr if r['g'] % 2 == 0]
Xs, ys = [], []
for a, b in ((A, B), (B, A)): L = rates(a); P = pairrate(a, L) if F == 'd' else {}; X, y = mk(b, L, P); Xs.append(X); ys.append(y)
X, y = np.concatenate(Xs), np.concatenate(ys); L = rates(tr); P = pairrate(tr, L) if F == 'd' else {}; Xt, yt = mk(te, L, P); d = X.shape[2]; nf = d - (3 if F == 'd' else 2)
print(F, len(tr), 'learn', len(te), 'test; chance top1', round(1 / X.shape[1], 3))
if F == 'd':
    PKW = [0.24,0.94,0.36,0.21,-0.18,0.19,0.18,1.17,-0.18,0.05,-0.04,-0.02,-0.06,-0.07,0.02,0.08,0.11,-0.15,0.16,-0.03,0.1,0.04,-0.03,0.13,-0.05,-0.12,0.27,0.05,0.01,0.39,0.0,0.21,-0.06,0.19,-0.03]
    print('guide today (pair on its own)', top(Xt, yt, np.array(PKW), list(range(35))))
else: print('guide today (best matchup sum)', top(Xt, yt, np.array([1.]), [0]))
for nm, c in (('matchup features', list(range(nf))), ('how often they lead', list(range(nf, d))), ('both', list(range(d)))): w = fit(X, y, c); print(nm, top(Xt, yt, w, c))
if len(sys.argv) > 3 and sys.argv[3] != "-":
    L = rates(R); P = pairrate(R, L) if F == 'd' else {}; json.dump(dict(w=[round(float(v), 3) for v in w], L={k: [round(float(v[0]), 2), round(float(v[1]), 2)] for k, v in L.items() if v[2] >= 20}, P={'|'.join(k): round(v, 2) for k, v in P.items() if abs(v) >= .15}), open(sys.argv[3], 'w'), separators=(',', ':'))
def cover(X, w, cols, T):  # the guide keeps four picks in order and leads with 1+2, 1+3 or 2+3: how often is the real lead one of those?
    z = X[:, :, cols] @ w; p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); hit = 0
    for r, q in zip(T, p):
        m = np.zeros(6)
        for (a, b), v in zip(pairs, q): m[a] += v; m[b] += v
        hit += set(r['lead']) <= set(np.argsort(-m)[:3].tolist())
    return round(hit / len(T), 3)
if F == 'd': print('real lead among the three the guide uses:', cover(Xt, w, list(range(d)), te))
if len(sys.argv) > 4:  # people.json of the guide: the model above and what people do with each Pokemon [% of battles it comes, % it leads, win % when it leads, win % when it comes, teams]
    out = sys.argv[4]; J = json.load(open(out)) if __import__('os').path.exists(out) else {}; M = json.load(open(sys.argv[3])); n = defaultdict(int); c = defaultdict(int); l = defaultdict(int); wl = defaultdict(int); wc = defaultdict(int)
    for r in R:
        for i, k in enumerate(r['k']): a, b = i in r['came'], i in r['lead']; n[k] += 1; c[k] += a; l[k] += b; wl[k] += b * r['w']; wc[k] += a * r['w']
    M['R'] = {k: [round(100 * c[k] / v), round(100 * l[k] / v), round(100 * wl[k] / l[k]) if l[k] >= 80 else None, round(100 * wc[k] / c[k]) if c[k] >= 80 else None, v] for k, v in n.items() if v >= 60}
    M['n'] = len({r['g'] for r in R}); J[F] = M; J['date'] = __import__('datetime').date.today().isoformat(); json.dump(J, open(out, 'w'), separators=(',', ':')); print('wrote', out)
