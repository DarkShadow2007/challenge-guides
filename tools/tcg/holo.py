# holo.py [old]: which cards are really foil, and with which pattern -> public/tcg/holo.json, for the shine in public/tcg/tcg-holo.js. packs.py runs it at the end (current sets and new Pocket promos); "old" also does the sets before Scarlet & Violet (once)
#  Real cards: TCGplayer's list knows for every card whether it is sold as Normal or Holofoil (tcgcsv.com, also promos); TCGdex knows special foils (cosmos, cracked ice, Poké Ball, Dusk Ball, ... reverse holos)
#  Pocket: the frame in the picture shows it: grey = no foil, striped rainbow frame = holo, coloured frame = full foil. Only promos have to be looked at, for the others the rarity says it
# {real: {SET: {x: cards that are different from their rarity (tcg-holo.js: usual), p: {pattern: cards}, r: {pattern: cards, reverse holo}}}, pocket: {SET: {n: no foil, s: holo, f: full foil, h: full art ex, i: immersive, q o: badge}, S: shiny cards "SET:numbers,..."}}
import json, os, re, sys, subprocess, collections, io, time
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, '../../public/tcg/'); rd = lambda n: json.load(open(O + n, encoding='utf8')); F = O + 'holo.json'
GRP = {'SVP': 22872, 'MEP': 24451, 'PR': 1418, 'PR-NP': 1423, 'PR-DPP': 1421, 'PR-HS': 1453, 'PR-BLW': 1407, 'PR-XY': 1451, 'PR-SM': 1861, 'PR-SW': 2545, 'CELC': 2931, '30CC': 24837, 'SVE': 24382, 'MEE': 24461}; DX = {'SVE': 'sve', 'MEE': 'mee', 'MEP': 'mep'}
MORE = {'GEN': 1729, 'LTR': 1465, 'HIF': 2594, 'SHF': 2781, 'BRS': 3020, 'ASR': 3068, 'LOR': 3172, 'SIT': 17674, 'CRZ': 17689}  # second list of the same set
def curl(u, d=None): r = subprocess.run(['curl', '-sSfL', '--max-time', '60', '-A', 'challenge-guides-tools/1.0', u] + (['-H', 'content-type: application/json', '-d', d] if d else []), capture_output=True); return r.stdout if r.returncode == 0 else None
no = lambda n: re.sub(r'^0+(?=.)', '', str(n).split('/')[0].strip().upper())
usual = lambda r, old: not (r in ('Common', 'Uncommon', 'None') or r == 'Rare' and old)
def rng(L):
    n, o, out = sorted({int(x) for x in L if str(x).isdigit()}), sorted(str(x) for x in L if not str(x).isdigit()), []
    for x in n:
        if out and out[-1][1] == x - 1: out[-1][1] = x
        else: out.append([x, x])
    return ','.join([f'{a}-{b}' if a != b else str(a) for a, b in out] + o)
def sold(i):  # card number -> what TCGplayer lists it as
    P, L = curl(f'https://tcgcsv.com/tcgplayer/3/{i}/prices'), curl(f'https://tcgcsv.com/tcgplayer/3/{i}/products'); time.sleep(.2)
    if not P or not L: return {}
    pr = collections.defaultdict(set); out = collections.defaultdict(list); [pr[x['productId']].add(x['subTypeName']) for x in json.loads(P)['results']]
    for x in json.loads(L)['results']:
        n = next((e['value'] for e in x['extendedData'] if e['name'] == 'Number'), None)
        if n: out[no(n)].append((x['name'], pr[x['productId']]))
    return out
def one(a):
    D, si, old, grp = a; s = D['sets'][si]; dx = DX.get(s[0]) or (s[3].split('/')[1] if s[3] else ''); V = {}
    if dx:
        r = curl('https://api.tcgdex.net/v2/graphql', json.dumps({'query': '{cards(filters:{id:"%s-"},pagination:{page:1,itemsPerPage:600}){localId variants_detailed{type foil subtype}}}' % dx})); V = {no(c['localId']): c['variants_detailed'] or [] for c in ((json.loads(r) if r else {}).get('data') or {}).get('cards') or [] if c}
    T = sold(grp) if grp else {}
    if s[0] in MORE: T.update(sold(MORE[s[0]]))
    filled = any(v['type'] == 'holo' for L in V.values() for v in L); x, p, rv, src = [], collections.defaultdict(list), collections.defaultdict(list), collections.Counter()
    for c in D['c']:
        if c[0] != si: continue
        n, r = no(c[1]), D['r'][c[3]]; u = usual(r, old); z = T.get(n); v = V.get(n, []); f = None
        if z:
            q = set().union(*([k for m, k in z if not re.search(r'[(\[]', m)] or [k for _, k in z])); h, nn = any('Holofoil' in k and 'Reverse' not in k for k in q), any(k in ('Normal', '1st Edition', 'Unlimited') for k in q)
            f = u if h and nn else h if h or nn else None; src['TCGplayer'] += 1
        if f is None and v and filled: ty = {k['type'] for k in v}; hh = bool(ty & {'holo', 'lenticular'}); f = u if hh and 'normal' in ty else hh; src['TCGdex'] += 1
        if f is None: f = u; src['rarity'] += 1
        if s[0] == '30CC': f = True  # the whole little set is foil, the list only has part of it
        if f != u: x.append(c[1])
        L = [k['foil'] or '' for k in v if k['type'] == 'holo']
        if any(k['type'] == 'lenticular' for k in v): p['lenticular'].append(c[1])
        elif f and L and '' not in L: p[L[0]].append(c[1])
        L = [k['foil'] for k in v if k['type'] == 'reverse' and k['foil']]
        for k in L:
            if k in ('energy', 'pokeball', 'duskball', 'loveball', 'friendball', 'quickball', 'team-rocket', 'cosmos') and not (k in ('pokeball', 'cosmos') and s[0] in ('SVE',)): rv[k].append(c[1])
        if any(k.get('subtype') == 'peelable-ditto' for k in v): rv['ditto'].append(c[1])
    out = {k: v for k, v in (('x', rng(x)), ('p', {k: rng(v) for k, v in p.items()}), ('r', {k: rng(v) for k, v in rv.items()})) if v}; return s[0], out, dict(src)
def pocket(old):
    from PIL import Image
    D = rd('pocket.json'); done = {z + '-' + n for z, o in old.items() if z != 'S' for k in o.values() for n in expand(k)}; R = {z: {k: expand(v) for k, v in o.items()} for z, o in old.items() if z != 'S'}
    def look(c):
        b = curl(D['img'] + (c[4] or D['sets'][c[0]][3] + '/' + c[1] + '.webp'))
        if not b: return None
        i = Image.open(io.BytesIO(b)).convert('RGB'); w, h = i.size; g = lambda P: [i.getpixel((int(w * x), int(h * y))) for x, y in P]; K = [k / 60 for k in range(5, 56)]; a, s = g([(x, y) for y in (.012, .985) for x in K]), g([(x, y) for x in (.018, .98) for y in K])
        col = sum(max(p) - min(p) for p in a) / len(a); step = sum(abs(sum(p) - sum(q)) / 3 for p, q in zip(s, s[1:])) / len(s); return 'n' if col < 15 else 's' if step < 8 else 'f'
    L = [c for c in D['c'] if D['r'][c[3]] == 'Promo' and D['sets'][c[0]][0] + '-' + c[1] not in done]
    with ThreadPoolExecutor(6) as ex:
        for c, k in zip(L, ex.map(look, L)):
            if k: R.setdefault(D['sets'][c[0]][0], {}).setdefault(k, []).append(c[1])
    S = collections.defaultdict(list)
    for q in rd('packs.json')['pocket']['p']:
        for k, v in q['c'].items():
            if k in ('S', 'SSR') and not q.get('r'): S[q['s']] += expand(v)
    # the badge on the right of a promo: q = blue square, o = pink circle (the shine must cover it as a whole)
    def badge(k):
        c = next((c for c in D['c'] if D['sets'][c[0]][0] == k[0] and c[1] == k[1]), None); b = c and curl(D['img'] + (c[4] or D['sets'][c[0]][3] + '/' + c[1] + '.webp'))
        if not b: return ''
        i = Image.open(io.BytesIO(b)).convert('RGB').resize((367, 512)); p, q = i.getpixel((306, 222)), i.getpixel((329, 182)); return 'q' if p[2] > 140 and p[0] < 60 else 'o' if q[0] > 210 and q[1] < 110 and q[2] > 80 else ''
    N = [(z, n) for z, o in R.items() for n in o.get('s', []) if n not in o.get('q', []) + o.get('o', [])]
    with ThreadPoolExecutor(6) as ex:
        for (z, n), k in zip(N, ex.map(badge, N)):
            if k: R[z].setdefault(k, []).append(n)
    # promos that are more than their mark says, looked at one by one: S = shiny, h = full art ex, i = immersive
    S['P-A'] += ['50', '51']; R['P-A']['h'] = ['65', '109']; R['P-B']['h'] = ['55']; R['P-B']['i'] = ['103']
    return {**{z: {k: rng(v) for k, v in o.items()} for z, o in R.items()}, 'S': {z: rng(v) for z, v in S.items()}}
def expand(t): return [n for z in t.split(',') for m in [re.fullmatch(r'(\d+)-(\d+)', z)] for n in ([str(k) for k in range(int(m[1]), int(m[2]) + 1)] if m else [z])]
def main(old=False):
    R = rd('holo.json') if os.path.exists(F) else {'real': {}, 'pocket': {}}; r, B = rd('real.json'), json.load(open(H + '/boosters.json')); g = json.loads(curl('https://tcgcsv.com/tcgplayer/3/groups') or b'{"results":[]}')['results']; import boosters
    def grp(s):
        if s[0] in GRP: return GRP[s[0]]
        if s[0] in boosters.FIX: return boosters.FIX[s[0]]
        L = [x for x in g if boosters.plain(x['name']) == boosters.plain(s[1])] or [x for x in g if x['abbreviation'] == s[0] and abs(int(x['publishedOn'][:4]) - int(s[2][:4])) < 2]; return L[0]['groupId'] if len(L) == 1 else 0
    J = [(r, i, False, grp(s)) for i, s in enumerate(r['sets'])]
    if old: o = rd('old.json'); J += [(o, i, True, grp(s)) for i, s in enumerate(o['sets'])]
    with ThreadPoolExecutor(4) as ex:
        for k, v, src in ex.map(one, J):
            if src.get('rarity') and not src.get('TCGplayer') and not src.get('TCGdex'): print('  holo: no list for', k); v = R['real'].get(k, v)
            if src.get('rarity', 0) > 3 or old and v.get('x'): print('  holo', k, src, {a: b for a, b in v.items() if a == 'x'})
            R['real'][k] = v
    R['pocket'] = pocket(R['pocket']); R['real'] = {k: v for k, v in R['real'].items() if v}
    open(F, 'w', encoding='utf8').write(json.dumps(R, ensure_ascii=False, separators=(',', ':'))); print('holo:', len(R['real']), 'sets,', os.path.getsize(F) // 1024, 'KB')
if __name__ == '__main__': main('old' in sys.argv)
