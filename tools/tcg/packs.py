# packs.py [cache dir of cards.py]: what is in every booster pack and how likely -> public/tcg/packs.json, for the pack opener (public/tcg/tcg-packs.js). Run after cards.py (refresh.py does).
#  TCG Pocket: packs, pictures and the game's own rates from the npm packages pokemon-tcg-pocket-cards / pokemon-tcg-pocket-database. Also writes the chance per pack of every card into pocket.json (c[7])
#  Real cards: The Pokémon Company publishes no rates. RATE = one in N packs, counted by others (mostly TCGplayer, about 1,000 to 8,000 packs per set). A set that isn't in RATE gets the newest numbers, marked as estimate
# {<game>: {k: {code: [label, how special 0-5]}, p: [{i: id, s: set, n: name inside the set, p: picture, q: 'g' the game's rates | 'm' counted by others | 'e' estimate, o: [kinds], c: {code: card numbers}, r: 1 = promo}]}}
#   kind = [weight, [slot, ...]], slot = [[code, %], ...]; card numbers "1-5,8", other sets "SVE:1-8"
import json, os, re, sys, subprocess, collections, tarfile, time
import promo, boosters, extra
CA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tcg-cache'; os.makedirs(CA, exist_ok=True); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/')
def raw(u):
    for t in range(4):
        r = subprocess.run(['curl', '-sSfL', '--max-time', '60', u], capture_output=True)
        if r.returncode == 0: return r.stdout
        time.sleep(1 + t * 2)
    raise SystemExit('could not load ' + u)
def npm(p):
    v = json.loads(raw(f'https://registry.npmjs.org/{p}/latest')); f = os.path.join(CA, f"{p}-{v['version']}.tgz")
    if not os.path.exists(f): open(f, 'wb').write(raw(v['dist']['tarball']))
    return tarfile.open(f)
rd = lambda t, n: json.load(t.extractfile('package/' + n)); J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def rng(L):  # [1,2,3,7] -> "1-3,7"; numbers that aren't plain stay as they are
    n, o = sorted({int(x) for x in L if str(x).isdigit()}), [str(x) for x in L if not str(x).isdigit()]; out = []
    for x in n:
        if out and out[-1][1] == x - 1: out[-1][1] = x
        else: out.append([x, x])
    return ','.join([f'{a}-{b}' if a != b else str(a) for a, b in out] + o)
# ---------------------------------------------------------------- TCG Pocket
PK = {'C':['◊', 0], 'U':['◊◊', 0], 'CF':['◊ foil', 1], 'UF':['◊◊ foil', 1], 'R':['◊◊◊', 1], 'RF':['◊◊◊ foil', 2], 'RR':['◊◊◊◊', 2], 'AR':['☆', 3], 'S':['✨ shiny', 3], 'SR':['☆☆', 4], 'SSR':['✨✨ shiny', 4], 'IM':['☆☆☆', 5], 'UR':['♛ Crown', 5], 'M':['Mew', 5], 'P':['Promo', 1], 'P2':['Promo', 2], 'P3':['Promo', 2], 'P4':['Promo', 2]}
def pocket():
    a, b = npm('pokemon-tcg-pocket-cards'), npm('pokemon-tcg-pocket-database'); EX = {e['id']: e for e in rd(a, 'data/v5/expansions.json')}; PR = rd(b, 'dist/pullRates.json'); db = rd(b, 'dist/cards.no-image.min.json')
    P = json.load(open(OUT + 'pocket.json', encoding='utf8')); sk = lambda x: x.lower().replace('-', '').replace('promo', 'p'); SI = {sk(s[0]): s for s in P['sets']}; ix = {(sk(P['sets'][c[0]][0]), c[1]): c for c in P['c']}
    pool = collections.defaultdict(lambda: collections.defaultdict(list)); base = 'https://raw.githubusercontent.com/PocketDecks/pokemon-tcg-pocket-cards/refs/heads/main/images/webp/packs/'
    PICS = {p.get('image') for e in EX.values() for p in e.get('packs', [])}; foil = collections.defaultdict(list)  # deluxe packs: the second print of the same card is the foil one
    for x in db:
        k = (sk(x['set']), str(x['number'])); c = ix.get(k)
        if c and x['rarity'] in 'CUR' and 'CF' in J(PR.get(x['set'], {})): foil[(k[0], c[2], x['rarity'])].append(x['number'])
    FO = {(k[0], n) for k, L in foil.items() for n in sorted(L)[1::2]}
    for x in db:
        s = sk(x['set']); c = ix.get((s, str(x['number'])))
        if not c: continue
        r = {'SAR':'SR', 'AN':'M'}.get(x['rarity'], x['rarity']); r = r + 'F' if (s, x['number']) in FO else 'P' if s in ('pa', 'pb', 'pc') else r
        for q in x.get('packs') or []: pool[(s, q)][r].append(x['number'])
    for c in P['c']:  # First Partners: the three Mew have odd numbers in the database
        if P['sets'][c[0]][0] == 'Sp1' and P['r'][c[3]] == '???': pool[('sp1', 'First Partners')]['M'].append(c[1])
    new = [k for k in PR if 'CF' not in J(PR[k])][-1]; out = []; per = collections.defaultdict(float)
    for s in sorted({k[0] for k in pool}, key=lambda s: (SI[s][2] or '0', s)):
        qs = [q for z, q in pool if z == s]; pics = {re.sub(r'\W', '', p['name'].lower()): p.get('image') or '' for p in (EX.get(s) or {}).get('packs', [])}; code = SI[s][0]; isp = s in ('pa', 'pb', 'pc'); mo = None; gs = ''; key = next((k for k in PR if sk(k) == s), None)
        for q in sorted(qs, key=lambda q: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', q)]):
            C = pool[(s, q)]; m = re.search(r'Vol\. (\d+)', q); nm = re.sub(r'\W', '', q.lower())
            if isp:
                pic = pics.get('promov' + m[1], '') if m else ''; n = 'Vol. ' + m[1] if m else q; i = f'{s}-{m[1] if m else nm}'; O = [[100, [[['P', 100]]]]]; e = 'e'; mo = promo.more(i, C['P'])
                if mo:  # rates per card (Serebii); cards with the same chance are one group: P the common ones, P2, P3 the rarer ones
                    L = [x for x in mo['c'] if (s, x[0]) in ix]; vs = sorted({x[1] for x in L}, reverse=True); ks = ['P', 'P2', 'P3', 'P4'][:len(vs)]; C = {k: [x[0] for x in L if x[1] == v] for k, v in zip(ks, vs)}; O = [[100, [[[k, round(v * len(C[k]), 4)] for k, v in zip(ks, vs)]]]]; e = 'g'; gs = ' '.join(ks) if mo.get('g') else ''
                    if not pic or pic not in PICS: pic = f"{s}-promov{m[1]}.webp"; pic = pic if promo.ok(base + pic) else mo.get('p', '')
            else:
                hit = [k for k in pics if nm.endswith(k)]; pic = pics[hit[0]] if hit else next(iter(pics.values()), '') if len(qs) == 1 else ''; n = '' if len(qs) == 1 else q.replace(SI[s][1] + ' ', ''); i = s if len(qs) == 1 else s + '-' + re.sub(r'\W+', '-', n.lower())
                if s == 'sp1': O = [[100, [[['AR', 99.95], ['M', .05]]]]]; e = 'g'
                else:
                    e = 'g' if key else 'e'; O = []
                    for kn, t in PR[key or new].items():
                        S = [[[r, v] for r, v in sl.items() if C.get(r)] for _, sl in sorted(t['slots'].items(), key=lambda z: int(z[0]))]
                        if kn == 'Rare Pack' and not key: S = [[[r, round(len(C[r]) * 100 / sum(len(C[z]) for z in ('AR', 'SR', 'IM', 'UR')), 3)] for r in ('AR', 'SR', 'IM', 'UR') if C.get(r)]] * 5  # every card of these rarities is equally likely in it
                        assert all(S), (s, q, kn); O.append([t['appearance_rate'], S])
                        for sl, full in zip(S, t['slots'].values()):
                            if key and abs(sum(v for _, v in sl) - 100) > .1: print('  note:', code, q, kn, 'slot adds up to', round(sum(v for _, v in sl), 2), 'cards missing for', [r for r in full.items() if not C.get(r[0])])
                    if not key: print('  no rates for', code, q, '- taken from', new)
            w = sum(k[0] for k in O)
            if not isp:
                v = collections.Counter()
                for kw, S in O:
                    for sl in S:
                        z = sum(x[1] for x in sl)
                        for r, x in sl: v[r] += kw / w * x / z * 100
                for r in v:
                    for no in C[r]: per[(s, str(no))] = max(per[(s, str(no))], v[r] / len(C[r]))
            out.append({'i': i, 's': code, 'n': n, 'p': pic.replace(base, ''), 'q': e, 'o': O, 'c': {r: rng(C[r]) for r in PK if C.get(r)}, **({'g': gs} if gs else {}), **({'r': 1} if isp else {})})
    for i, x in promo.DB.items():  # special packs with cards from many sets
        if i[0] != '+': continue
        G2 = collections.defaultdict(list); ty = {}
        for k, sl in enumerate(x['o']):
            for z, no, v in sl:
                c = ix[(sk(z), no)]; G2[(['C', 'U', 'R', 'RR', 'AR', 'SR', 'IM', 'UR', 'P', 'M'][c[3]] if '???' in P['r'] else 'P', v, tuple(j for j, s2 in enumerate(x['o']) if [z, no, v] in s2))].append((z, no))
        cn = collections.Counter(); name = {}; cc = {}
        for (r, v, at), L in sorted(G2.items(), key=lambda a: -a[0][1]):
            L = list(dict.fromkeys(L)); cn[r] += 1; k = r + (str(cn[r]) if cn[r] > 1 else ''); PK.setdefault(k, PK[r]); cc[k] = ','.join(f'{z}:{no}' for z, no in L); name[(r, v, at)] = [k, round(v * len(L), 4), at]
        out.append({'i': 's' + i[1:], 's': x['s'], 'n': '', 't': x['n'], 'p': x['p'], 'q': 'g', 'o': [[100, [[[k, v] for k, v, at in name.values() if j in at] for j in range(len(x['o']))]]], 'c': cc, 'r': 1})
    for k, c in ix.items(): c[7] = float(f'{per.get(k, 0):.3g}')
    open(OUT + 'pocket.json', 'w', encoding='utf8').write(J(P)); return {'k': PK, 'b': base, 'p': out}
# ---------------------------------------------------------------- real cards
RK = {'EN':['Energy', 0], 'C':['Common', 0], 'U':['Uncommon', 0], 'RV':['Reverse Holo', 0], 'PB':['Poké Ball Holo', 1], 'MB':['Master Ball Holo', 3], 'R':['Rare', 1], 'DR':['Double Rare', 2], 'PIK':['Pikachu Rare', 2], 'ACE':['ACE SPEC', 3], 'UR':['Ultra Rare', 3], 'SHR':['Shiny Rare', 3], 'IR':['Illustration Rare', 3], 'CC':['Classic Collection', 3], 'SUR':['Shiny Ultra Rare', 4], 'MAR':['Mega Attack Rare', 4], 'SIR':['Special Illustration Rare', 4], 'HR':['Hyper Rare', 4], 'BWR':['Black White Rare', 5], 'MHR':['Mega Hyper Rare', 5], 'FUT':['Futuristic Rare', 5], 'RGB':['RGB Rare', 5], 'P':['Promo', 1]}
RN = {'Common':'C', 'Uncommon':'U', 'Rare':'R', 'Double rare':'DR', 'Ultra Rare':'UR', 'Illustration rare':'IR', 'Special illustration rare':'SIR', 'Hyper rare':'HR', 'ACE SPEC Rare':'ACE', 'Shiny rare':'SHR', 'Shiny Ultra Rare':'SUR', 'Black White Rare':'BWR', 'Mega Hyper Rare':'MHR', 'Mega Attack Rare':'MAR', 'Pikachu Rare':'PIK', 'RGB Rare':'RGB', 'Futuristic Rare':'FUT', 'Promo':'P'}
# one in N packs; '~' in the second part = these are guesses from the sets around it, everything else was counted (sources: tools/tcg/README.md)
RATE = {'SVI': ('DR7 UR15 IR13 SIR32 HR54', ''), 'PAL': ('DR7 UR15 IR13 SIR32 HR54', 'HR'), 'OBF': ('DR7 UR15 IR13 SIR32 HR52', ''), 'MEW': ('DR8 UR16 IR12 SIR32 HR51', ''), 'PAR': ('DR7 UR15 IR13 SIR47 HR82', ''), 'PAF': ('DR7.5 UR15 IR14 SIR58 HR62 SHR4 SUR13', ''),
 'TEF': ('DR6 UR15 ACE20 IR13 SIR86 HR139', ''), 'TWM': ('DR6 UR15 ACE20 IR13 SIR86 HR146', ''), 'SFA': ('DR6 UR15 ACE20 IR12 SIR67 HR144', ''), 'SCR': ('DR6 UR16 ACE20 IR13 SIR90 HR137', 'DR'), 'SSP': ('DR6 UR15 ACE20 IR13 SIR87 HR188', 'DR'), 'PRE': ('DR5.6 UR13 ACE21 SIR45 HR180 PB3 MB20', ''),
 'JTG': ('DR5 UR15 IR12 SIR86 HR137', ''), 'DRI': ('DR5 UR16 IR12 SIR94 HR149', ''), 'BLK': ('DR5 UR16 IR6 SIR78 BWR1000 PB3 MB19', 'DR UR BWR PB'), 'WHT': ('DR5 UR16 IR6 SIR78 BWR1000 PB3 MB19', 'DR UR BWR PB'),
 'MEG': ('DR5 UR12 IR10 SIR101 MHR1260', ''), 'PFL': ('DR5 UR12 IR9 SIR80 MHR1100', 'UR IR'), 'ASC': ('DR5 UR21 IR9 MAR29 SIR70 MHR540', ''), 'POR': ('DR5 UR12 IR9 SIR81 MHR956', 'MHR'), 'CRI': ('DR5 UR12 IR9 SIR83 MHR956', ''), 'PBL': ('DR4.76 UR12 IR9 SIR80 MHR956', 'MHR')}
def real():
    P = json.load(open(OUT + 'real.json', encoding='utf8')); by = collections.defaultdict(lambda: collections.defaultdict(list)); out = []
    for c in P['c']: by[P['sets'][c[0]][0]][RN.get(P['r'][c[3]], 'CC')].append(c[1])
    f = {(P['sets'][c[0]][0], c[1]): P['f'][c[2]] for c in P['c']}
    en = {s: s + ':' + rng([n for (z, n), x in f.items() if z == s and re.match('Basic ', x[0])][:8]) for s in ('SVE', 'MEE')}
    for s in P['sets']:
        k = s[0]; B = by[k]
        if set(B) == {'P'}: out.append({'i': k, 's': k, 'n': '', 'p': '', 'q': 'e', 'o': [[100, [[['P', 100]]]]], 'c': {'P': rng(B['P'])}, 'r': 1}); continue
        e = en['MEE' if (s[3] or '').startswith('me/') else 'SVE']
        if k == '30C':  # 5 foil cards: always a Pikachu, a rare slot, commons that can turn into something better
            S = [[['EN', 100]], [['C', 100]], [['C', 100]], [['IR', 20], ['CC', 10], ['C', 70]], [['DR', 22], ['SIR', 5], ['FUT', .9], ['RGB', .01], ['R', 72.09]], [['PIK', 100]]]
            out.append({'i': k, 's': k, 'n': '', 'p': '', 'q': 'm', 'g': 'RGB FUT', 'o': [[100, S]], 'c': {'EN': e, **{r: rng(B[r]) for r in RK if B.get(r)}, 'CC': '30CC:' + rng(by['30CC']['CC'])}}); continue
        if not all(len(B.get(r, [])) >= 5 for r in ('C', 'U', 'R', 'DR')): print('  no packs:', k); continue
        q = 'm' if k in RATE else 'e'; txt, g = RATE.get(k) or RATE['PBL']; one = {m[1]: 100 / float(m[2]) for m in re.finditer(r'([A-Z]+)([\d.]+)', txt)}
        lost = [r for r in B if r not in one and r not in ('C', 'U', 'R')]; assert q == 'e' or not lost, (k, lost)
        for r in lost: one[r] = 100 / {0: 3, 1: 3, 2: 5, 3: 15, 4: 80, 5: 1000}[RK[r][1]]; print('  guessed:', k, r)
        one = {r: v for r, v in one.items() if B.get(r) or r in ('PB', 'MB')}; miss = lambda *z: [[r, round(one[r], 4)] for r in z if r in one]
        fill = lambda L, r: L + [[r, round(100 - sum(v for _, v in L), 4)]]
        S = [[['EN', 100]]] + [[['C', 100]]] * 4 + [[['U', 100]]] * 3 + [fill(miss('ACE', 'SHR', 'SUR', 'PB', 'MB', 'MAR', 'BWR'), 'RV'), fill(miss('IR', 'SIR', 'MHR'), 'RV'), fill(miss('DR', 'UR', 'HR'), 'R')]
        allc = rng(B['C'] + B['U'] + B['R']); C = {'EN': e, **{r: rng(B[r]) for r in RK if B.get(r)}, 'RV': allc, **{r: allc for r in ('PB', 'MB') if r in one}}
        used = {r for sl in S for r, _ in sl}; assert used == set(C), (k, used ^ set(C)); out.append({'i': k, 's': k, 'n': '', 'p': '', 'q': q, **({'g': g} if g else {}), 'o': [[100, S]], 'c': C})
    return {'k': RK, 'b': '', 'p': boosters.add(out, {s[0]: s for s in P['sets']})}
if __name__ == '__main__':
  was = json.load(open(OUT + 'packs.json', encoding='utf8'))['pocket'].get('x', {}) if os.path.exists(OUT + 'packs.json') else {}
  o = {'date': time.strftime('%Y-%m-%d'), 'pocket': pocket(), 'real': real()}; o['pocket']['x'] = extra.find(json.load(open(OUT + 'pocket.json', encoding='utf8')), was); open(OUT + 'packs.json', 'w', encoding='utf8').write(J(o))
  print('packs:', {g: len(o[g]['p']) for g in ('real', 'pocket')}, '| promos:', {g: sum(1 for p in o[g]['p'] if p.get('r')) for g in ('real', 'pocket')}, os.path.getsize(OUT + 'packs.json') // 1024, 'KB')
  import holo; holo.main()
