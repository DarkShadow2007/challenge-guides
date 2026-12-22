"""Tidies the "changed in vX" labels (chg) of trainers in data.json and world.json. Run after adding them for a new hack version.
- a move the guide didn't know before is stored by name: give it its number, so it can't show as "changed" into itself
- drops changes that aren't any: the same move, or an ability/nature the docs only state more precisely now
Run from the repo root: python3 tools/bb2/clean_changes.py [--check]"""
import json, re, sys
P = 'public/bb2/'; dry = '--check' in sys.argv
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
rd = lambda f: json.load(open(P + f, encoding='utf8'))
D, W = rd('data.json'), rd('world.json')
ID = {norm(v[0]): int(k) for k, v in D['moves'].items()}
mid = lambda x: ID.get(norm(x), x) if isinstance(x, str) else x
st = dict(moves=0, dropped=0, unlabelled=0)

def team(v):
    for p in v[1]:
        for i, m in enumerate(p[5]):
            if mid(m) != m: p[5][i] = mid(m); st['moves'] += 1

def clean(c):
    if not c or 'd' not in c: return c
    out = []
    for e in c['d']:
        e = list(e); f = e[3]
        if f == 'm':
            o, n = [mid(x) for x in e[4]], [mid(x) for x in e[5]]; same = set(o) & set(n)
            e[4], e[5] = [x for x in o if x not in same], [x for x in n if x not in same]
            keep = e[4] or e[5]
        elif f == 'a': keep = e[5] and e[4] and e[5] not in e[4].split(' / ')
        elif f == 'n': keep = e[4] and e[5]
        else: keep = True
        if keep: out.append(e)
        else: st['dropped'] += 1
    if not out: st['unlabelled'] += 1; return None
    return dict(c, d=out)

for b in D['bosses']:
    for v in b[5]: team(v)
    if len(b) > 7 and b[7]: b[7] = clean(b[7]) or 0
def walk(x):
    if isinstance(x, dict):
        if isinstance(x.get('v'), list):
            for v in x['v']:
                if isinstance(v, list) and len(v) > 1 and isinstance(v[1], list):
                    try: team(v)
                    except (IndexError, TypeError): pass
        if isinstance(x.get('chg'), dict):
            c = clean(x['chg'])
            if c: x['chg'] = c
            else: del x['chg']
        for y in list(x.values()): walk(y)
    elif isinstance(x, list):
        for y in x: walk(y)
walk(W); print(st)
if not dry:
    for f, d in (('data.json', D), ('world.json', W)): open(P + f, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
