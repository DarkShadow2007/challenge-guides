# meta.py <real|pocket> [cache dir]: what people win with, from the online tournaments on play.limitlesstcg.com -> public/tcg/meta-<game>.json
# Also public/tcg/trend-<game>.json: how many played each deck, week by week; old weeks stay in it. Last two of a deck in meta: [count last 7 days, all decks last 7 days, count before, all before] and its Energy types (Pocket).
# Only tournaments since the game's newest set (at least 5 days old) and at most 21 days back. No player names are stored. Loaded tournaments stay in the cache dir, so a refresh only loads new ones.
import json, os, re, sys, subprocess, time, collections, datetime
G = sys.argv[1]; CA = sys.argv[2] if len(sys.argv) > 2 else '/tmp/tcg-cache'; os.makedirs(CA, exist_ok=True); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/')
GM, SIZE, MINP = {'real': ('PTCG', 60, 48), 'pocket': ('POCKET', 20, 32)}[G]; DAYS, NDECK = 21, 30
def get(u):
    for t in range(4):
        time.sleep(.6 + 3 * t); r = subprocess.run(['curl', '-sSf', '--max-time', '40', 'https://play.limitlesstcg.com/api/' + u], capture_output=True, text=True)
        if r.returncode == 0: return json.loads(r.stdout)
    raise SystemExit('could not load ' + u + ' ' + r.stderr[:200])
D = json.load(open(OUT + G + '.json', encoding='utf8')); F = D['f']; ID = {}; PR = {}
for i, c in enumerate(D['c']): ID[(D['sets'][c[0]][0].upper(), c[1].upper())] = c[2]
ET = {'Grass':'G', 'Fire':'R', 'Water':'W', 'Lightning':'L', 'Psychic':'P', 'Fighting':'F', 'Darkness':'D', 'Metal':'M'}; today = datetime.date.today(); iso = lambda d: d.isoformat()
new = [s for s in D['sets'] if s[2] and s[2] <= iso(today - datetime.timedelta(5)) and not s[0].startswith('P-') and s[4] >= 60]; new = max(new, key=lambda s: s[2]); frm = max(new[2], iso(today - datetime.timedelta(DAYS)))
T = []
for p in range(1, 6):
    q = get(f'tournaments?game={GM}&limit=400&page={p}'); T += q
    if not q or q[-1]['date'][:10] < frm: break
T = [t for t in T if frm <= t['date'][:10] <= iso(today) and t['players'] >= MINP and t.get('format') in (('STANDARD',) if G == 'real' else (None, 'STANDARD'))]
same = (lambda d: d) if G == 'real' else lambda d: '+'.join(sorted(re.sub(r'-(?:[a-z]\d[a-z]?|p-?[a-z]|sp\d)$', '', x) for x in re.findall(r'.+?-(?:[a-z]\d[a-z]?|p-?[a-z]|sp\d)(?=-|$)', d) for x in [x.strip('-')])) or d  # "A B" and "B A" are one deck
unk = collections.Counter(); dk = {}; M = collections.defaultdict(lambda: [0, 0]); used = 0; total = 0; prints = collections.defaultdict(collections.Counter); dates = []; WK = collections.defaultdict(collections.Counter); lastd = max(t['date'][:10] for t in T); cut = iso(datetime.date.fromisoformat(lastd) - datetime.timedelta(6)); TR = {}
for t in T:
    f = os.path.join(CA, 't_' + t['id'] + '.json')
    if os.path.exists(f): o = json.load(open(f))
    else:
        S, P = get(f"tournaments/{t['id']}/standings"), get(f"tournaments/{t['id']}/pairings"); num = {p['player']: i for i, p in enumerate(S)}  # players become numbers here
        o = {'s': [[(p.get('deck') or {}).get('id'), (p.get('deck') or {}).get('name'), p.get('placing'), p.get('decklist')] for p in S], 'p': [[num.get(q.get('player1')), num.get(q.get('player2')), num.get(q['winner']) if q.get('winner') in num else -1 if q.get('winner') == 0 else None] for q in P]}
        if any(x[2] for x in o['s']): json.dump(o, open(f, 'w'))  # finished
    if sum(1 for x in o['s'] if x[0]) < len(o['s']) * .5 or not o['p']: continue
    used += 1; dates.append(t['date'][:10])
    for i, (d, n, pl, L) in enumerate(o['s']):
        if not d or d == 'other': continue
        d = o['s'][i][0] = same(d)
        total += 1; k = dk.setdefault(d, {'n': n, 'c': 0, 'w': 0, 'l': 0, 't': 0, 'L': [], 'b': [], 'e': collections.Counter()}); k['c'] += 1; l = None; tr = TR.setdefault(d, [0, 0]); tr[t['date'][:10] < cut] += 1; dd = datetime.date.fromisoformat(t['date'][:10]); WK[iso(dd - datetime.timedelta(dd.weekday()))][d] += 1
        if isinstance(L, dict):
            l = collections.Counter(); ok = True; en = set()
            for s in ('pokemon', 'trainer', 'energy'):
                for c in L.get(s) or []:
                    if isinstance(c, str) and s == 'energy': en.add(c); continue  # Pocket: the types of the Energy Zone
                    if not isinstance(c, dict): ok = False; continue
                    fn = ID.get((str(c['set']).upper(), str(c['number']).upper().lstrip('0')))
                    if fn is None: unk[(c['set'], c['number'], c['name'])] += 1; ok = False; continue
                    l[fn] += c['count']; prints[fn][f"{c['set']}-{c['number']}"] += 1
            if ok and sum(l.values()) == SIZE: k['L'].append(l); k['e'][''.join(x for x in 'GRWLPFDM' if x in {ET.get(z) for z in en})] += 1
            else: l = None
        if l and pl and pl <= 8: k['b'].append((pl / t['players'], pl, t['players'], t['date'][:10], t['name'], l))
    for a, b, w in o['p']:
        if a is None or b is None or w is None: continue
        x, y = o['s'][a][0], o['s'][b][0]
        if x not in dk or y not in dk: continue
        if w == -1: dk[x]['t'] += 1; dk[y]['t'] += 1; continue
        if x == y: continue  # mirror
        if w == b: x, y = y, x
        dk[x]['w'] += 1; dk[y]['l'] += 1; M[(x, y)][0] += 1; M[(y, x)][1] += 1
top = [d for d in sorted(dk, key=lambda d: -dk[d]['c']) if len(dk[d]['L']) >= 8][:NDECK]; code = {f: c.most_common(1)[0][0] for f, c in prints.items()}; out = []
wr = lambda f, l: [[code[c], n] for c, n in sorted(l.items(), key=lambda z: (F[z[0]][1], -z[1], F[z[0]][0]))]
def mains(name, use):
    nm = ' ' + re.sub(r"[^\w' ]", ' ', name.lower()) + ' '; P = [c for c in use if F[c][1] == 0]; hit = []
    for c in sorted(P, key=lambda c: (-len(F[c][0]), -use[c])):
        b = ' ' + re.sub(r' (ex|v|vstar)$', '', re.sub(r"[^\w' ]", ' ', F[c][0].lower())) + ' '
        for w in (b, ' ' + b.split()[-1] + ' '):
            p = nm.find(w)
            if p >= 0: hit.append((p, c)); nm = nm[:p] + ' ' + '#' * (len(w) - 2) + ' ' + nm[p + len(w):]; break
    r = [c for _, c in sorted(hit)][:2]
    for c in sorted(P, key=lambda c: -(use[c] * (F[c][3] + 60 * (F[c][4] > 0)))):
        if len(r) < 2 and c not in r and use[c] >= .4 and not any(F[x][5] == F[c][0] for x in P): r.append(c)
    return [code[c] for c in r]
for d in top:
    k = dk[d]; n = len(k['L']); use = collections.Counter(); av = collections.Counter()
    for l in k['L']:
        for c, x in l.items(): use[c] += 1; av[c] += x
    share = {c: use[c] / n for c in use}; mean = {c: av[c] / n for c in av}
    near = min(k['L'], key=lambda l: sum(abs(l.get(c, 0) - mean[c]) for c in mean))  # the real list closest to the average of all lists
    b = sorted(k['b'], key=lambda z: (z[1] > 1, z[0]))[:3]
    out.append([d, k['n'], mains(k['n'], share), k['c'], k['w'], k['l'], k['t'], n, wr(F, near), [[code[c], round(share[c] * 100), round(av[c] / use[c], 1)] for c, _ in use.most_common(45) if share[c] >= .05], [[x[1], x[2], x[3], x[4], wr(F, x[5])] for x in b], [TR[d][0], sum(x[0] for x in TR.values()), TR[d][1], sum(x[1] for x in TR.values())], next((e for e, _ in k['e'].most_common() if e), '')])
ix = {d: i for i, d in enumerate(top)}; m = [[ix[a], ix[b], w, l] for (a, b), (w, l) in M.items() if a in ix and b in ix and w + l >= 5]
json.dump({'date': iso(today), 'from': min(dates), 'to': max(dates), 'set': new[1], 'tours': used, 'n': total, 'd': out, 'm': m}, open(OUT + f'meta-{G}.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(G, 'since', frm, new[1], '|', used, 'tournaments', total, 'decks', len(top), 'shown |', os.path.getsize(OUT + f'meta-{G}.json') // 1024, 'KB | unknown cards', len(unk), unk.most_common(6))
for x in out[:14]: print('  ', x[1], f"{x[3] / total * 100:.1f}% {x[4] / max(1, x[4] + x[5]) * 100:.0f}% of {x[4] + x[5]}", x[2], [F[ID[tuple(c.upper().rsplit('-', 1))]][0] for c in x[2]], x[10][:1] and x[10][0][:4])
p = OUT + f'trend-{G}.json'; old = {w: [w, n, c] for w, n, c in (json.load(open(p))['w'] if os.path.exists(p) else [])}
for w, c in WK.items():
    n = sum(c.values())
    if n >= 200 and (w not in old or old[w][1] <= n): old[w] = [w, n, dict(c.most_common(45))]
json.dump({'w': [old[w] for w in sorted(old)][-60:]}, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('weeks', [(w, old[w][1]) for w in sorted(old)][-6:])
print('moving', sorted([(x[1], round(x[11][0] / max(1, x[11][1]) * 100 - x[11][2] / max(1, x[11][3]) * 100, 1)) for x in out], key=lambda z: -abs(z[1]))[:6])
