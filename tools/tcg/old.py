# old.py <cache dir>: the real sets from Base Set (1999) to Crown Zenith (2023) for the pack opener -> public/tcg/old.json. These sets never change, so run it once; the weekly refresh doesn't need it.
#  Cards and rarities: github.com/PokemonTCG/pokemon-tcg-data; pictures: assets.tcgdex.net (your language where it exists), else images.pokemontcg.io
# {sets: [[code, name, date, tcgdex path, cards, {other languages}, 1, series, languages with pictures]], r: rarities, f: like real.json but only name, kind, type, HP, c: like real.json, p: packs like packs.json}
#  Pack structure and rates are rough numbers per era, collected from collectors' reports (README): q 'o'
import json, os, re, sys, subprocess, collections
from concurrent.futures import ThreadPoolExecutor
from packs import rng, J, OUT
CA = sys.argv[1]; os.makedirs(CA, exist_ok=True); B = 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/'; API = 'https://api.tcgdex.net/v2/'; LA = ['de', 'fr', 'es', 'it', 'pt']
def js(n, u, must=1):
    p = os.path.join(CA, n)
    if not os.path.exists(p):
        r = subprocess.run(['curl', '-sSfL', '--retry', '3', '--max-time', '60', u], capture_output=True)
        if r.returncode:
            if must: raise SystemExit('could not load ' + u)
            r.stdout = b'null'
        open(p, 'wb').write(r.stdout)
    return json.load(open(p, encoding='utf8'))
S = [s for s in js('sets.json', B + 'sets/en.json') if s['releaseDate'] < '2023/03/01' and not re.match(r'mcd|pop|tk|fut|bp$|ru|si1|xy0|sv', s['id'])]
IN = {'swsh45sv':'swsh45', 'sma':'sm115', 'swsh9tg':'swsh9', 'swsh10tg':'swsh10', 'swsh11tg':'swsh11', 'swsh12tg':'swsh12', 'swsh12pt5gg':'swsh12pt5'}  # these belong to another set
CODE = {'cel25c':'CELC', 'ex5':'HL', 'np':'PR-NP'}; DEX = {'base6':'lc', 'hsp':'hgssp', 'pgo':'swsh10.5', 'cel25c':'cel25cc', 'swsh12pt5':'swsh12.5', 'swsh35':'swsh3.5', 'swsh45':'swsh4.5', 'sm35':'sm3.5', 'sm75':'sm7.5'}
S.sort(key=lambda s: (s['releaseDate'], s['id'])); main = [s for s in S if s['id'] not in IN]; dx = lambda i: DEX.get(i, i)
with ThreadPoolExecutor(8) as ex:
    CS = dict(ex.map(lambda s: (s['id'], js(f"pt_{s['id']}.json", B + f"cards/en/{s['id']}.json")), S))
    DX = dict(ex.map(lambda s: (s['id'], js(f"dx_{s['id']}.json", API + 'en/sets/' + dx(s['id']), 0)), main))
    LN = dict(ex.map(lambda a: (a, js(f"dx_{a[1]}_{a[0]}.json", f'{API}{a[0]}/sets/{dx(a[1])}', 0)), [(l, s['id']) for l in LA for s in main]))
TY = {'Grass':'G', 'Fire':'R', 'Water':'W', 'Lightning':'L', 'Psychic':'P', 'Fighting':'F', 'Darkness':'D', 'Metal':'M', 'Dragon':'N', 'Colorless':'C', 'Fairy':'Y'}
KEY = {'Common':'C', 'Uncommon':'U', 'Rare':'R', 'Rare Holo':'RH', 'Rare Holo EX':'HEX', 'Rare Holo Star':'STAR', 'Rare Holo LV.X':'LVX', 'Rare Prime':'PRI', 'LEGEND':'LEG', 'Rare Ultra':'UR', 'Rare Secret':'SEC', 'Rare ACE':'ACE', 'Rare BREAK':'BRK', 'Rare Holo GX':'GX', 'Rare Rainbow':'RB', 'Rare Prism Star':'PS', 'Rare Shining':'SHI', 'Rare Shiny':'SHR', 'Rare Shiny GX':'SHX', 'Rare Holo V':'V', 'Rare Holo VMAX':'VX', 'Rare Holo VSTAR':'VS', 'Amazing Rare':'AMZ', 'Radiant Rare':'RAD', 'Trainer Gallery Rare Holo':'TG', 'Classic Collection':'CC', 'Promo':'P'}
def code(s, x):
    n, r = x['number'], x.get('rarity') or ''; k = KEY.get(r)
    if re.match('TG|GG', n) and k != 'TG' and k != 'SEC': return 'TGX'
    if re.match('SV', n) and k in ('V', 'VX', 'UR'): return 'SHX'
    if n.startswith('RC') and k in ('C', 'U', 'R', 'RH'): return 'RC'
    if s == 'ex10' and not n.isdigit(): return 'UN'
    if not k: k = 'EN' if x['supertype'] == 'Energy' else 'RH'
    return k
# ---------- packs: how many C, U, does it have a reverse holo, one in N packs for the reverse slot and the rare slot
def era(i, y):
    n = int((re.search(r'\d+', i) or [0])[0])
    if i in ('neo3', 'neo4'): return 7, 3, 0, {}, {'RH':3, 'SHI':18 if i == 'neo3' else 12}
    if i in ('base1', 'base4', 'gym1', 'gym2', 'neo1'): return 5, 3, 0, {}, {'RH':3}  # plus 2 Energy
    if re.match('base[235]|neo', i): return 7, 3, 0, {}, {'RH':3, 'SEC':72}
    if i == 'base6': return 6, 3, 1, {}, {'RH':3}
    if i.startswith('ecard'): return 5, 2, 1, {}, {'RH':3, 'SEC':72}
    if re.match(r'ex\d', i): return 5, 2, 1, {'UN':12}, {'RH':3, 'HEX':18 if n < 14 else 12, 'STAR':36 if n == 16 else 72, 'SEC':36}
    if re.match('dp|pl', i): return 5, 3, 1, {}, {'RH':3, 'LVX':36 if i in ('dp1', 'dp2', 'dp3') else 18, 'SEC':72}
    if re.match('hgss|col', i): return 5, 3, 1, {}, {'RH':3, 'PRI':9, 'LEG':18, 'SEC':72}
    if i.startswith('bw'): return 5, 3, 1, {'ACE':18}, {'RH':3, 'HEX':9, 'UR':30, 'SEC':72}
    if i == 'g1': return 4, 3, 0, {}, {'RH':3, 'HEX':6, 'UR':18}  # plus 2 Radiant Collection
    if i.startswith('xy'): return 5, 3, 1, {'BRK':9}, {'RH':3, 'HEX':9 if n < 7 else 6, 'UR':18, 'SEC':72 if n < 12 else 36}
    if i.startswith('sm'): return 5, 3, 1, {'PS':12, 'SHI':12, 'SHR':4, 'SHX':9}, {'RH':3.5, 'GX':9, 'UR':23, 'RB':75, 'SEC':100}
    return 5, 3, 1, {'AMZ':20, 'RAD':20, 'TG':10 if i != 'swsh12pt5' else 5, 'TGX':20 if i != 'swsh12pt5' else 8, 'SHR':4, 'SHX':20}, {'RH':4, 'V':6, 'VX':18, 'VS':18, 'UR':23, 'RB':80, 'SEC':140}
def pack(i, y, C):
    if set(C) == {'P'}: return [[['P', 100]]]
    has = lambda o: [[r, round(100 / n, 4)] for r, n in o.items() if C.get(r)]; fill = lambda L, r: L + [[r, round(100 - sum(v for _, v in L), 4)]]
    if i == 'cel25': return [[['R', 100]]] * 2 + [[['R', 50], ['RH', 50]], [['CC', 33], ['V', 14], ['VX', 5], ['UR', 1.5], ['RH', 46.5]]]
    if i == 'det1': return [[['C', 100]]] * 2 + [[['R', 100]], [['UR', 11], ['R', 89]]]
    if i == 'dv1': return [[['RH', 100]]] * 5
    if i == 'dc1': return [[['C', 100]]] * 4 + [[['U', 100]]] * 2 + [[['UR', 11], ['RH', 89]]]
    c, u, rv, A, Z = era(i, y); out = [[['EN', 100]]] * (2 if C.get('EN') else 0) + [[['C', 100]]] * c + [[['U', 100]]] * u + ([[['RC', 100]]] * (2 if i == 'g1' else 1) if C.get('RC') else [])
    if i == 'bw11': out.remove([['C', 100]])
    if not C.get('R'): Z.pop('RH')  # sets whose rares are all holo
    return out + ([fill(has(A), 'RV')] if rv else []) + [fill(has(Z), 'R' if C.get('R') else 'RH')]
F, ix, cards, sets, packs, rar = [], {}, [], [], [], []; stat = collections.Counter()
def nos(L):  # Celebrations: Classic Collection has four different cards with the number 15 -> 15, 15B, 15C, 15D
    seen = collections.Counter(); out = []
    for n in L: seen[n] += 1; out.append(n + (chr(64 + seen[n]) if seen[n] > 1 else ''))
    return out
for s in main:
    i = s['id']; d = DX[i] or {'cards': []}; dc = {re.sub(r'^0+(?=.)', '', x['localId']): x for x in d['cards'] if x.get('image')}; path = next((x['image'].split('/en/')[1].rsplit('/', 1)[0] for x in dc.values()), '') if dc else (d.get('logo') or '').split('/en/')[-1].rsplit('/', 1)[0]
    cd = CODE.get(i) or s.get('ptcgoCode') or i.upper(); own = [(z, x) for z in S if IN.get(z['id'], z['id']) == i for x in CS[z['id']] if not re.fullmatch(r'\d+[ab]', x['number'])]; C = collections.defaultdict(list); y = s['releaseDate'].replace('/', '-')
    loc = {l: LN[(l, i)]['name'] for l in LA if LN.get((l, i)) and LN[(l, i)]['name'] not in (s['name'], d.get('name'))}; name = re.sub('^HS—', '', d.get('name') or s['name']); name = 'Base Set' if i == 'base1' else name; sets.append([cd, name, y, path, len(own), loc, 1, {'Base':'Base Set', 'Gym':'Base Set', 'Neo':'Neo', 'Other':'Base Set' if y < '2003' else 'Black & White', 'NP':'EX'}.get(s['series'], s['series']), ''.join(l for l in LA if any(q.get('image') for q in ((LN.get((l, i)) or {}).get('cards') or [])[:3]))])
    for (z, x), nn in zip(own, nos([x['number'] for _, x in own])):
        cat = {'Pokémon':0, 'Trainer':1, 'Energy':2}[x['supertype']]; ty = ''.join(TY.get(t, '') for t in x.get('types') or []); hp = int(x['hp']) if str(x.get('hp', '')).isdigit() else 0; nm = x['name'].replace('\u2019', "'"); k = (nm, cat, ty, hp)
        if k not in ix: ix[k] = len(F); F.append([nm, cat, ty, hp])
        r = x.get('rarity') or 'None'; rar.append(r) if r not in rar else 0; no = x['number']; t = dc.get(re.sub(r'^0+(?=.)', '', no)); pic = (t['localId'] if t['localId'] != no else '') if t else '!' + x['images']['small'].replace('https://images.pokemontcg.io/', ''); stat['tcgdex' if t else 'pokemontcg'] += 1
        cards.append([len(sets) - 1, nn, ix[k], rar.index(r), pic]); C[code(z['id'], x)].append(nn)
    if i == 'cel25c': continue
    if i == 'cel25': C['CC'] = nos([x['number'] for x in CS['cel25c']])
    S0 = pack(i, y, C); used = {r for sl in S0 for r, _ in sl}
    if 'RV' in used: C['RV'] = [n for r in ('C', 'U', 'R', 'RH') for n in C.get(r, [])]
    if i == 'pgo':  # Pokémon GO: the holo Ditto is never in a pack as itself, it hides under a sticker on three reverse holos (counted by others: about 1 in 33 packs)
        for sl in S0:
            if sl[-1][0] == 'RV': sl[-1][1] -= 3; sl.insert(-1, ['DIT', 3])
        used.add('DIT'); C['DIT'] = ['53']; C['RH'].remove('53'); C['RV'].remove('53')
    left = set(k for k in C if C[k]) - used; gone = used - set(C)
    if left or gone: print('  check', i, name, 'never pulled', left, 'empty', gone)
    packs.append({'i': cd, 's': cd, 'n': '', 'p': '', 'q': 'o', 'o': [[100, S0]], 'c': {r: ('CELC:' if r == 'CC' else '') + rng(C[r]) for r in C if r in used}, **({'r': 1} if 'P' in used else {}), **({'y': '6,13,59'} if 'DIT' in used else {})})
assert len({s[0] for s in sets}) == len(sets), [k for k, n in collections.Counter(s[0] for s in sets).items() if n > 1]
new = {s[0].upper() for s in json.load(open(OUT + 'real.json', encoding='utf8'))['sets']}; assert not new & {s[0].upper() for s in sets}, new & {s[0].upper() for s in sets}
RK = {'DIT':['Peelable Ditto', 3], 'RH':['Holo Rare', 2], 'V':['Pokémon V', 2], 'GX':['Pokémon-GX', 2], 'HEX':['Pokémon-ex / EX', 3], 'RC':['Radiant Collection', 1], 'PS':['Prism Star', 3], 'BRK':['BREAK', 3], 'PRI':['Prime', 3], 'VX':['VMAX', 3], 'VS':['VSTAR', 3], 'AMZ':['Amazing Rare', 3], 'RAD':['Radiant Rare', 3], 'UN':['Unown Collection', 3], 'TG':['Gallery', 3], 'TGX':['Gallery V / Full Art', 4], 'SHX':['Shiny V / GX', 4], 'LVX':['LV.X', 4], 'LEG':['LEGEND', 4], 'RB':['Rainbow Rare', 4], 'SHI':['Shining', 4], 'SEC':['Secret Rare', 5], 'STAR':['Gold Star', 5]}
import boosters; boosters.add(packs, {s[0]: s for s in sets})
o = {'sets': sets, 'r': rar, 'k': RK, 'p': packs, 'f': F, 'c': cards}; open(OUT + 'old.json', 'w', encoding='utf8').write(J(o)); print(len(sets), 'sets', len(cards), 'cards', len(F), 'different', len(packs), 'packs', dict(stat), os.path.getsize(OUT + 'old.json') // 1024, 'KB')
