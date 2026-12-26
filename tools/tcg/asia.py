# asia.py <cache dir>: Japanese sets (Sun & Moon to today) and promos for the pack opener -> public/tcg/asia.json. Run it when a new Japanese set is out (refresh.py does it weekly)
#  Cards, rarities, pack pictures: tcgcsv.com, category 85 "Pokemon Japan" (public daily copy of TCGplayer's product list). Pictures: assets.tcgdex.net in Japanese and Traditional Chinese where they exist, else TCGplayer
# {sets: [[code, name, date, tcgdex path, cards, {other languages}, 2, series, numbers with a Japanese tcgdex picture, numbers with a Chinese one]], r: rarities, k: like packs.json, p: packs, f: [name, kind, type, HP], c: [set, number, f, rarity, picture],
#  h: foil patterns like holo.json, n: {language: {name: name}}}. Codes start with JP-, because many are used by an English set as well
#  What is in a pack: rough numbers from box openings counted by Japanese collectors (README), nothing official: q 'j'
import json, os, re, sys, time, collections, subprocess
from concurrent.futures import ThreadPoolExecutor
from packs import rng, J, OUT
import boosters as BO
CA = sys.argv[1]; os.makedirs(CA, exist_ok=True); T = 'https://tcgcsv.com/tcgplayer/85/'; X = 'https://api.tcgdex.net/v2/'
def js(n, u, must=1, old=0):  # old: how many days a saved copy may be used
    p = os.path.join(CA, n)
    if not os.path.exists(p) or old and time.time() - os.path.getmtime(p) > old * 86400:
        b = BO.get(u)
        if not b:
            if must: raise SystemExit('could not load ' + u)
            b = b'null'
        open(p, 'wb').write(b)
    return json.load(open(p, encoding='utf8'))
GR = js('groups.json', T + 'groups', 1, 1)['results']
SER = lambda d: 'Mega Evolution' if d >= '2025-08-01' else 'Scarlet & Violet' if d >= '2023-01-01' else 'Sword & Shield' if d >= '2019-11-29' else 'Sun & Moon'
PRO = {24423: ('M-P', 'Mega Evolution', '2025-08-08'), 23779: ('SV-P', 'Scarlet & Violet', '2023-01-20'), 23876: ('S-P', 'Sword & Shield', '2019-11-01'), 23881: ('SM-P', 'Sun & Moon', '2016-11-01'), 23908: ('XY-P', 'XY', '2013-08-01')}  # promos: code, series (for the foil), first year
for g in GR:  # the older promos, by name
    m = re.match(r'(BW-P|L-P|DPt-P|DP-P|PCG-P|ADV-P|P|T|PLAY) Promo|(L-P): ', g['name']); v = re.match(r'Vending Machine cards Series (\d) \((\w+)\)', g['name'])
    if m: c = m[1] or m[2]; PRO[g['groupId']] = (c, {'BW-P': 'Black & White', 'L-P': 'HeartGold & SoulSilver', 'DPt-P': 'Platinum', 'DP-P': 'Diamond & Pearl', 'PCG-P': 'EX', 'ADV-P': 'EX', 'PLAY': 'EX', 'P': 'Neo', 'T': 'E-Card'}[c], {'BW-P': '2010-11-01', 'L-P': '2009-10-01', 'DPt-P': '2008-09-01', 'DP-P': '2006-11-01', 'PCG-P': '2004-09-01', 'ADV-P': '2003-01-01', 'PLAY': '2004-01-01', 'P': '1999-10-01', 'T': '2001-12-01'}[c])
    elif v: PRO[g['groupId']] = ('V' + v[1], 'Base Set', '1998-0%d-01' % (3 + 3 * int(v[1])))
    elif g['name'].startswith('CoroCoro Promo'): PRO[g['groupId']] = ('CORO', 'Base Set', '1996-11-01')
NAM = {'M-P': 'Mega Evolution Promos', 'SV-P': 'Scarlet & Violet Promos', 'S-P': 'Sword & Shield Promos', 'SM-P': 'Sun & Moon Promos', 'XY-P': 'XY Promos', 'BW-P': 'Black & White Promos', 'L-P': 'LEGEND Promos', 'DPt-P': 'Platinum Promos', 'DP-P': 'Diamond & Pearl Promos', 'PCG-P': 'PCG Promos', 'ADV-P': 'ADV Promos', 'PLAY': 'PLAY Promos', 'P': 'Neo Promos (P)', 'T': 'e-Card Promos (T)', 'CORO': 'CoroCoro Promos', 'V1': 'Vending Machine Series 1', 'V2': 'Vending Machine Series 2', 'V3': 'Vending Machine Series 3'}
MAIN = [g for g in GR if re.match(r'(SM|S|SV|M)\d+[a-zA-Z+]?: |sm1\+|m\d[LS]: |smP2|CP6: |s8a-P', g['name']) and g['groupId'] not in PRO and g['publishedOn'][:10] <= time.strftime('%Y-%m-%d') and not re.match(r'SM0', g['name'])]
MAIN = [g for g in MAIN if not re.match('SVN|SVM', g['name'])]
with ThreadPoolExecutor(5) as ex: PD = dict(ex.map(lambda i: (i, js(f'p{i}.json', T + f'{i}/products', 1, 6)['results']), [g['groupId'] for g in MAIN] + list(PRO)))
DS = {l: {s['id'].upper(): s for s in js(f's_{l}.json', X + l + '/sets', 1, 6)} for l in ('ja', 'zh-tw')}
def dex(l, code):
    s = DS[l].get(code.upper()); return (js(f"dx_{l}_{code.upper()}.json", X + l + '/sets/' + s['id'].replace('+', '%2B'), 0) if s else None) or {'cards': []}
RK = {'C': ['Common', 0], 'U': ['Uncommon', 0], 'N': ['Normal', 0], 'RV': ['Reverse Holo', 0], 'BL': ['Ball Holo', 1], 'PB': ['Poké Ball Holo', 1], 'MB': ['Master Ball Holo', 3], 'R': ['Rare', 1], 'JRR': ['RR (Double Rare)', 2], 'RRR': ['RRR (Triple Rare)', 3], 'PIK': ['Pikachu Rare', 2], 'ACE': ['ACE SPEC', 3], 'K': ['Radiant Rare', 3], 'JPR': ['Prism Star', 3], 'AMZ': ['Amazing Rare', 3], 'JTR': ['TR (Trainer Rare)', 3], 'CHR': ['CHR (Character Rare)', 3], 'JSI': ['Shining', 3], 'JS': ['S (Shiny)', 3], 'AR': ['AR (Art Rare)', 3], 'CC': ['Classic Collection', 3], 'JSR': ['SR (Super Rare)', 4], 'CSR': ['CSR (Character Super Rare)', 4], 'SSR': ['SSR (Shiny Super Rare)', 4], 'JMA': ['MA (Mega Attack Rare)', 4], 'SAR': ['SAR (Special Art Rare)', 5], 'JHR': ['HR (Hyper Rare)', 4], 'JUR': ['UR (Ultra Rare, gold)', 5], 'MUR': ['MUR (Mega Ultra Rare)', 5], 'BWR': ['Black White Rare', 5], 'FUT': ['Futuristic Rare', 5], 'RGB': ['RGB Rare', 5], 'P': ['Promo', 1]}
RC = {'Common': 'C', 'Uncommon': 'U', 'Rare': 'R', 'Double Rare': 'JRR', 'Triple Rare': 'RRR', 'Super Rare': 'JSR', 'Hyper Rare': 'JHR', 'Ultra Rare': 'JUR', 'Prism Rare': 'JPR', 'Trainer Rare': 'JTR', 'Character Rare': 'CHR', 'Character Super Rare': 'CSR', 'Kagayaku': 'K', 'Amazing Rare': 'AMZ', 'Shining': 'JSI', 'Shiny Rare': 'JS', 'Shiny Secret Rare': 'SSR', 'ACE Rare': 'ACE', 'Art Rare': 'AR', 'Special Art Rare': 'SAR', 'Mega Attack Rare': 'JMA', 'Mega Ultra Rare': 'MUR', 'Black White Rare': 'BWR', 'Pikachu Rare': 'PIK', 'Futuristic Rare': 'FUT', 'RGB Rare': 'RGB', 'Classic Collection': 'CC', 'Promo': 'P'}
RN = {'Kagayaku': 'Radiant Rare', 'ACE Rare': 'ACE SPEC Rare', 'Shiny Secret Rare': 'Shiny Super Rare', 'Prism Rare': 'Rare Prism Star', 'Double Rare': 'Double Rare', 'None': 'Normal'}
TY = {'Grass': 'G', 'Fire': 'R', 'Water': 'W', 'Lightning': 'L', 'Psychic': 'P', 'Fighting': 'F', 'Darkness': 'D', 'Metal': 'M', 'Dragon': 'N', 'Colorless': 'C', 'Fairy': 'Y'}
VAR = {'mirror holofoil': 'RV', 'mirror holo': 'RV', 'mirror foil': 'RV', 'energy symbol pattern': 'RV', 'poke ball pattern': 'PB', 'master ball pattern': 'MB', 'dusk ball pattern': 'BL', 'love ball pattern': 'BL', 'friend ball pattern': 'BL', 'quick ball pattern': 'BL', 'team rocket pattern': 'BL'}
BALL = {'poke ball pattern': 'pokeball', 'dusk ball pattern': 'duskball', 'love ball pattern': 'loveball', 'friend ball pattern': 'friendball', 'quick ball pattern': 'quickball', 'team rocket pattern': 'team-rocket'}
# ---------- cards per box -> chances. box(packs, {rarity: cards per box}) spreads them over the last places of a pack
HC = {'SM8B', 'S4A', 'SM12A', 'S8B', 'S12A', 'SV4A', 'SV8A', 'M2A'}
def pack(k, ser, C):
    f = lambda c, n: [[c, 100]] if C.get(c) else [[n, 100]]; low = 'C' if C.get('C') else 'N'; mid = 'U' if C.get('U') else low; hit = lambda o, rest: [[r, round(v, 4)] for r, v in o.items() if C.get(r)] + [[rest, round(100 - sum(v for r, v in o.items() if C.get(r)), 4)]]
    if k == 'S8A-P': return [[['P', 100]]]
    if k == 'M6A': return [[[low, 100]]] * 2 + [hit({'AR': 20, 'CC': 10}, low), hit({'JRR': 22, 'SAR': 5, 'FUT': .9, 'RGB': .01}, low), [['PIK', 100]]]
    if k in HC:  # 10 cards, 10 packs in a box: a Double Rare in every pack, one Super Rare or better in a box
        sp = {'RRR': 20, 'K': 10, 'JPR': 20, 'AMZ': 10, 'ACE': 10, 'AR': 35, 'CHR': 35, 'JS': 100 if k != 'SM8B' else 90}
        top = {'SM8B': {'SSR': 12, 'JSR': 6, 'JUR': 1.5}, 'SM12A': {'JSR': 12, 'JHR': 2, 'JUR': 1.5}, 'S4A': {'SSR': 10, 'JSR': 4, 'JUR': 1}, 'S8B': {'CSR': 14, 'JSR': 7, 'JUR': 1}, 'S12A': {'SAR': 10, 'JSR': 4, 'JUR': 1}, 'SV4A': {'SSR': 10, 'JSR': 3, 'SAR': 2.5, 'JUR': 1}, 'SV8A': {'SAR': 12, 'JSR': 3, 'JUR': .7}, 'M2A': {'JMA': 10, 'SAR': 4, 'JSR': 3, 'MUR': .2}}[k]
        L = [[[low, 100]]] * (6 if C.get('RV') else 7) + ([hit({'MB': .5 if k == 'SV8A' else 0, 'PB': 10, 'BL': 15}, 'RV')] if C.get('RV') else []); a = hit({r: v for r, v in sp.items() if v < 90}, low)
        L.append(a if sum(1 for r in a) > 1 else [[low, 100]]); L.append([['JS', sp['JS']], *([[low, 10]] if sp['JS'] < 100 else [])] if C.get('JS') else [[low, 100]]); L.append(hit(top, 'JRR')); return L
    if k in ('SV2A', 'SV11B', 'SV11W'):  # 7 cards, 20 packs
        return [[[low, 100]]] * 3 + [[[mid, 100]]] * 2 + [hit({'MB': 5}, 'PB'), hit({'BWR': .05, 'JRR': 20, 'AR': 15 if k == 'SV2A' else 30, 'JSR': 4, 'SAR': 1.5, 'JUR': .6}, 'R')]
    if ser == 'Sun & Moon': top = {'R': 24, 'JRR': 11.7, 'JPR': 6, 'JTR': 3.3, 'CHR': 13, 'JSI': 8, 'JSR': 2.8, 'JHR': .5, 'JUR': .3}
    elif ser == 'XY': top = {'R': 24, 'JRR': 14, 'JSR': 5}
    elif ser == 'Sword & Shield': top = {'R': 24, 'JRR': 14, 'RRR': 4.3, 'AMZ': 6, 'K': 5, 'CHR': 10, 'JSR': 2.7, 'CSR': .8, 'JHR': .6, 'JUR': .3}
    else: top = {'R': 25, 'JRR': 13.3, 'ACE': 3.3, 'AR': 10, 'JSR': 3.4, 'SAR': .7, 'JUR': .27, 'MUR': .1}
    if k in ('S8A', 'SMP2'): return [[[low, 100]]] * (3 if C.get('RV') else 4) + ([[['RV', 100]]] if C.get('RV') else []) + [hit({'JRR': 20, 'RRR': 15, 'JSR': 2, 'JUR': 1}, mid)]
    six = bool(C.get('RV') or C.get('PB')); return [[[low, 100]]] * 3 + [[[mid, 100]]] + ([[['RV' if C.get('RV') else 'PB', 100]]] if six else []) + [hit(top, mid)]
F, ix, cards, sets, packs, rar, HO = [], {}, [], [], [], [], {}; NM = {'ja': {}, 'zh-TW': {}}; have = {l: json.load(open(OUT + f'names-{l}.json', encoding='utf8')) if os.path.exists(OUT + f'names-{l}.json') else {} for l in NM}; CN = {l: collections.defaultdict(collections.Counter) for l in NM}
def add(gid, k, name, date, ser, promo):
    P = PD[gid]; ex = lambda x: {a['name']: a['value'] for a in x['extendedData']}; d = {l: dex(l, k) for l in DS}; i = len(sets); C = collections.defaultdict(list); seen = {}; path = ''; av = {}
    for l in d: av[l] = {re.sub(r'^0+(?=.)', '', c['localId']): c for c in d[l]['cards']}
    pj = {n: c for n, c in av['ja'].items() if c.get('image')}
    if pj: path = next(iter(pj.values()))['image'].split('/ja/')[1].rsplit('/', 1)[0]
    pad = lambda n: next((c['localId'] for c in (pj.get(n), av['zh-tw'].get(n)) if c), n); tw = [n for n, c in av['zh-tw'].items() if c.get('image') and path and c['image'].split('/zh-tw/')[1].rsplit('/', 1)[0] == path]
    for x in P:
        e = ex(x)
        if not promo and k != 's8a-P' and e.get('Rarity') == 'Promo': continue
        if 'Rarity' not in e and 'Number' not in e or re.search(r'Set of|Jumbo|Booster|Deck\b|Code Card', x['name']): continue
        v = [w.lower() for w in re.findall(r'[\(\[]([^\)\]]*)[\)\]]', x['name'])]; no = re.sub(r'\s', '', (e.get('Number') or '').split('/')[0]); no = re.sub(r'^0+(?=.)', '', no); var = next((VAR[w] for w in v if w in VAR), None)
        if not no: no = 'x%d' % (sum(1 for q in seen if q.startswith('x')) + 1)
        if var and promo: continue
        if var and no[0] == 'x': continue  # a mirror card without a number
        if var:
            C[var].append(no)
            for w in v:
                if w in BALL: HO.setdefault('JP-' + k, {'r': {}})['r'].setdefault(BALL[w], []).append(no)
            continue
        if not x['imageCount'] and no not in pj: continue
        nm = re.sub(r'\s+', ' ', re.sub(r'\s*[\(\[][^\)\]]*[\)\]]|\s*-\s+[\w-]+/[\w-]+.*$|\s+-\s+(\w+-P|[A-Z]{3})$', '', x['name'])).strip().replace('’', "'"); ct = e.get('CardType', ''); cat = 2 if 'Energy' in ct else 1 if re.search('Trainer|Item|Supporter|Stadium|Tool', ct) or not e.get('HP') else 0; hp = int(re.sub(r'\D', '', e.get('HP') or '') or 0)
        if no in seen:
            if not promo: continue
            n0 = no; z = 1
            while no in seen: no = f'{n0}{chr(96 + z)}'; z += 1
        seen[no] = 1; r = e.get('Rarity') or 'None'; r = 'Promo' if promo or k == 's8a-P' else r if r in RC else 'None'; q = (nm, cat, ''.join(TY.get(t.strip(), '') for t in re.split('[/,]', ct)) if not cat else '', hp)
        if q not in ix: ix[q] = len(F); F.append(list(q))
        rn = RN.get(r, r); rar.append(rn) if rn not in rar else 0; cards.append([i, no, ix[q], rar.index(rn), pj[no]['localId'] if no in pj and not promo else '=%d' % x['productId']]); C['P' if promo or k == 's8a-P' else 'N' if k.upper() in HC and r in ('Common', 'Uncommon', 'Rare') else RC.get(r, 'N')].append(no)
        for l, c in (('ja', av['ja'].get(no)), ('zh-TW', av['zh-tw'].get(no))):
            if c and not promo and nm not in have[l]: CN[l][nm][re.sub(r'\s+(?=ex$|V|GX$)', '', c['name'])] += 1
    if not seen: print('  empty', k); return
    sets.append(['JP-' + k, name, date, path, len(seen), {l: v for l, v in (('ja', (DS['ja'].get(k.upper()) or {}).get('name')), ('zh-TW', (DS['zh-tw'].get(k.upper()) or {}).get('name'))) if v and not promo}, 2, 'Promos' if promo else ser, rng(list(pj)) if pj else '', rng(tw) if tw else ''] + ([ser] if promo else []))
    S0 = [[['P', 100]]] if promo else pack(k.upper(), ser, C); used = {r for s in S0 for r, _ in s}; left = set(C) - used; gone = used - set(C)
    if left or gone: print('  check', k, name, 'never pulled', left, 'empty', gone)
    b = ''
    if not promo:
        key = 'JP-' + k
        if key not in BO.DB:
            L = [x for x in P if re.search(r'Booster Pack( \((1st|\d+ Yen).*)?$', x['name']) and x['imageCount'] and not re.search('Deluxe', x['name'])]; pic = BO.get(BO.PIC % L[0]['productId']) if len(L) == 1 else None
            if pic: BO.DB[key] = [L[0]['productId'], *BO.box(pic)]
            else: print('  no booster picture', k, [x['name'] for x in L])
        if key in BO.DB: b = '=' + ','.join(f'{x:g}' if x < 1000 else str(x) for x in BO.DB[key])
    packs.append({'i': 'JP-' + k, 's': 'JP-' + k, 'n': '', 'p': b, 'q': 'j', 'o': [[100, S0]], 'c': {r: rng(sorted(set(C[r]))) for r in C if r in used}, **({'r': 1} if promo or k == 's8a-P' else {})})
for g in sorted(MAIN, key=lambda g: (g['publishedOn'], g['groupId'])):
    k, n = (g['name'].split(': ', 1) + [''])[:2] if ': ' in g['name'] else ('SM1+', 'Sun & Moon'); k = {'m1L': 'M1L', 'm1S': 'M1S', 'smP2': 'SMP2'}.get(k, k)
    if k == 'SM1+' and any(s[0] == 'JP-SM1+' for s in sets) or not any(re.search('Booster Pack', x['name']) for x in PD[g['groupId']]): continue
    n = re.sub(r'^(High Class Pack|TAG TEAM GX|MEGA Expansion|Expansion Pack): ?|^MEGA Expansion ', '', n); add(g['groupId'], k, {'Pokemon Card 151': 'Pokémon Card 151', 'Pokemon GO': 'Pokémon GO', 'Promo Card Pack 25th Anniversary Edition': '25th Anniversary Promo Pack'}.get(n, n), g['publishedOn'][:10], 'XY' if k == 'CP6' else SER(g['publishedOn'][:10]), 0)
for gid, (k, ser, d) in sorted(PRO.items(), key=lambda a: a[1][2]): add(gid, k, NAM[k], d, ser, 1)
for l in CN:
    for n, c in CN[l].items(): NM[l][n] = c.most_common(1)[0][0]
for s in HO: HO[s]['r'] = {b: rng(L) for b, L in HO[s]['r'].items()}
assert len({s[0].upper() for s in sets}) == len(sets), [k for k, n in collections.Counter(s[0].upper() for s in sets).items() if n > 1]
open(BO.F, 'w').write('{\n' + ',\n'.join(f'"{k}": {json.dumps(v)}' for k, v in BO.DB.items()) + '\n}\n')
o = {'sets': sets, 'r': rar, 'k': RK, 'p': packs, 'f': F, 'c': cards, 'h': HO, 'n': NM}; open(OUT + 'asia.json', 'w', encoding='utf8').write(J(o)); print(len(sets), 'sets', len(cards), 'cards', len(F), 'different', sum(1 for c in cards if c[4][:1] != '='), 'tcgdex pictures', {l: len(v) for l, v in NM.items()}, os.path.getsize(OUT + 'asia.json') // 1024, 'KB')
