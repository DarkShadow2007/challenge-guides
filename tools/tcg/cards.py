# cards.py [cache dir]: card data for the TCG guide, public/tcg/real.json, pocket.json and names-<language>.json. Run again when a new set is out (takes about a minute).
#  Real cards: api.tcgdex.net (every set since Scarlet & Violet); pictures it doesn't have (basic energies, some promos): images.pokemontcg.io
#  TCG Pocket: npm packages pokemon-tcg-pocket-cards (cards, pictures on GitHub) and pokemon-tcg-pocket-database (names in other languages)
# Both files: {date, sets: [[code, name, date, picture path, cards]], f: [what a card does], c: [[set, number, f, rarity, picture, ...]]}; reprints share one f
import json, os, re, sys, subprocess, time, collections, tarfile, io
from concurrent.futures import ThreadPoolExecutor
CA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tcg-cache'; os.makedirs(CA, exist_ok=True); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/'); LA = ['de', 'fr', 'es', 'it', 'pt']
def raw(u, post=None):
    for t in range(4):
        r = subprocess.run(['curl', '-sSfL', '--max-time', '60', u] + (['-H', 'content-type: application/json', '-d', post] if post else []), capture_output=True)
        if r.returncode == 0: return r.stdout
        time.sleep(1 + t * 2)
    raise SystemExit('could not load ' + u + ': ' + r.stderr.decode()[:200])
def js(name, u, post=None):  # sets don't change once they are complete, so they are kept in the cache dir
    p = os.path.join(CA, name)
    if not os.path.exists(p): open(p, 'wb').write(raw(u, post))
    return json.load(open(p, encoding='utf8'))
API = 'https://api.tcgdex.net/v2/'; J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
def pick(c): return c.most_common(1)[0][0]
class Pack:
    def __init__(s): s.f, s.ix, s.c = [], {}, []
    def fn(s, key, o):
        if key not in s.ix: s.ix[key] = len(s.f); s.f.append(o)
        elif not s.f[s.ix[key]][13]: s.f[s.ix[key]][13] = o[13]  # some prints lack the text
        return s.ix[key]
TY = {'Grass':'G', 'Fire':'R', 'Water':'W', 'Lightning':'L', 'Psychic':'P', 'Fighting':'F', 'Darkness':'D', 'Metal':'M', 'Dragon':'N', 'Colorless':'C', 'Fairy':'Y'}
NM = {l: {} for l in LA + ['ja']}  # English name -> name
# ---------------------------------------------------------------- real cards
def real():
    allS = json.loads(raw(API + 'en/sets')); S = [s for s in allS if re.match(r'(sv|me|30th)', s['id']) and s['id'] != 'mfb']
    with ThreadPoolExecutor(6) as ex:
        D = list(ex.map(lambda s: js(f"set_{s['id']}.json", API + 'en/sets/' + s['id']), S))
        Q = '{ cards(filters:{id:"%s-"}, pagination:{page:1,itemsPerPage:600}) { localId name hp types stage evolveFrom rarity category retreat regulationMark suffix trainerType energyType effect image attacks{name cost damage effect} abilities{name effect type} weaknesses{type value} resistances{type value} legal{standard} set{id} } }'
        C = list(ex.map(lambda s: js(f"cards_{s['id']}.json", API + 'graphql', json.dumps({'query': Q % s['id']})), S))
        jobs = [(l, s['id']) for l in LA for s in S]
        def loc(a):
            try: return a, js(f"set_{a[1]}_{a[0]}.json", f"{API}{a[0]}/sets/{a[1]}")
            except SystemExit: return a, None
        LN = dict(ex.map(loc, jobs)); pt = json.loads(raw('https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/sets/en.json')); PT = {re.sub('pt5$', '.5', re.sub(r'^(sv|me)(\d)(?!\d)', r'\g<1>0\2', x['id'])): x['id'] for x in pt}
    order = sorted(range(len(S)), key=lambda i: D[i]['releaseDate']); P = Pack(); sets = []; cnt = {l: collections.defaultdict(collections.Counter) for l in LA}; miss = collections.Counter()
    for i in order:
        d, cs = D[i], [c for c in C[i]['data']['cards'] if c['set']['id'] == S[i]['id']]
        if len(cs) < d['cardCount']['total'] * .95: print('  incomplete', d['id'], len(cs), d['cardCount']['total'])
        ab = {'30th-c':'30CC'}.get(d['id']) or (d.get('abbreviation') or {}).get('official') or d.get('tcgOnline') or d['id'].upper(); path = next((c['image'].split('/en/')[1].rsplit('/', 1)[0] for c in cs if c['image']), '')
        old = None; notext = [c for c in cs if c['category'] == 'Trainer' and not c['effect']]
        if (notext or any(not c['image'] for c in cs)) and S[i]['id'] in PT:
            pj = js(f"pt_{S[i]['id']}.json", f"https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/cards/en/{PT[S[i]['id']]}.json"); old = {x['number']: x['images']['small'] for x in pj}; rule = {x['number']: ' '.join(r for r in x.get('rules') or [] if not re.match(r'You may (play|only)|ACE SPEC', r)) for x in pj}
            for c in notext: c['effect'] = rule.get(c['localId'].lstrip('0'), '')
        si = len(sets); sets.append([ab, d['name'], d['releaseDate'], path, len(cs), {l: LN[(l, S[i]['id'])]['name'] for l in LA if LN.get((l, S[i]['id'])) and LN[(l, S[i]['id'])]['name'] != d['name']}])
        for l in LA:
            n = {x['localId']: x['name'] for x in (LN.get((l, S[i]['id'])) or {}).get('cards', [])}
            for c in cs:
                if c['localId'] in n: cnt[l][re.sub(r'^((Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy)$', r'Basic \1', c['name'])][n[c['localId']]] += 1
        for c in sorted(cs, key=lambda c: [int(x) if x.isdigit() else x for x in re.findall(r'\d+|\D+', '0' + c['localId'])]):
            if c['category'] == 'Energy' and re.fullmatch(r'(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy', c['name']): c['name'] = 'Basic ' + c['name']  # both spellings are used
            cat = {'Pokemon':0, 'Trainer':1, 'Energy':2}[c['category']]; at = [[a['name'] or '', ''.join(TY.get(x, '') for x in a['cost'] or []), str(a['damage'] or ''), a['effect'] or ''] for a in c['attacks'] or []]; pw = [[a['name'], a['effect']] for a in c['abilities'] or []]
            o = [c['name'], cat, ''.join(TY.get(t, '') for t in c['types'] or []), c['hp'] or 0, {'Basic':0, 'Stage1':1, 'Stage2':2}.get(c['stage'] or 'Basic', 0), c['evolveFrom'] or '', c['retreat'] or 0, ''.join(TY.get(w['type'], '') for w in c['weaknesses'] or []), ''.join(TY.get(w['type'], '') for w in c['resistances'] or []), (c['trainerType'] or '') if cat == 1 else (c['energyType'] or '') if cat == 2 else (c['suffix'] or ''), 0, pw, at, c['effect'] or '']
            key = c['name'] if cat else J([c['name'], o[3], [[a[0], a[1], a[2]] for a in at], [p[0] for p in pw]]); f = P.fn(key, o)
            if (c['legal'] or {}).get('standard'): P.f[f][10] = 1
            if 'ACE SPEC' in (c['rarity'] or ''): P.f[f][9] = 'ACE SPEC'
            no = c['localId'].lstrip('0') or '0'; pic = c['localId'] if c['image'] else (old or {}).get(no, '').replace('https://images.pokemontcg.io/', '!') if old else ''
            if not pic: miss[ab] += 1
            P.c.append([si, no, f, c['rarity'] or '', '' if pic == no else pic or '-'])
    for l in LA: NM[l].update({n: pick(x) for n, x in cnt[l].items() if pick(x) != n})
    R = sorted({c[3] for c in P.c}); 
    for c in P.c: c[3] = R.index(c[3])
    write('real', sets, P, {'r': R}); print('  no picture:', dict(miss), '| Standard:', sum(f[10] for f in P.f), 'of', len(P.f))
# ---------------------------------------------------------------- TCG Pocket
def npm(p):
    v = json.loads(raw(f'https://registry.npmjs.org/{p}/latest')); f = os.path.join(CA, f"{p}-{v['version']}.tgz")
    if not os.path.exists(f): open(f, 'wb').write(raw(v['dist']['tarball']))
    print('  ' + p, v['version']); return tarfile.open(f)
def pocket():
    a = npm('pokemon-tcg-pocket-cards'); b = npm('pokemon-tcg-pocket-database'); rd = lambda t, n: json.load(t.extractfile('package/' + n)); C = rd(a, 'data/v5/cards.min.json')
    try: SL = rd(b, 'dist/sets.json')
    except KeyError: SL = {}
    flat = [s for v in (SL.values() if isinstance(SL, dict) else [SL]) for s in v]; lab = {s['code'].lower().replace('-', '').replace('promo', 'p'): s for s in flat}
    base = 'https://raw.githubusercontent.com/PocketDecks/pokemon-tcg-pocket-cards/refs/heads/main/images/webp/cards/'
    P = Pack(); sets, si, R = [], {}, ['◊', '◊◊', '◊◊◊', '◊◊◊◊', '☆', '☆☆', '☆☆☆', 'Crown Rare', 'Promo', '???']; packs = []; cs = sorted(C, key=lambda c: (c['release_date'] or '2099', c['set_code'], c['id']))
    en = {(x['set'].lower().replace('-', ''), x['number']): x['name'] for x in rd(b, 'dist/cards.no-image.min.json')}; cnt = {l: collections.defaultdict(collections.Counter) for l in NM}
    for l in NM:
        for x in rd(b, f'dist/cards.{l}.no-image.min.json'):
            e = en.get((x['set'].lower().replace('-', ''), x['number']))
            if e and x['name'] != e: cnt[l][e][x['name']] += 1
        for n, x in cnt[l].items(): NM[l].setdefault(n, pick(x))
    # packs of each card; how likely it is per pack (c[7]) is written by packs.py
    sk = lambda x: x.lower().replace('-', '').replace('promo', 'p'); odds = {(sk(x['set']), x['number']): x.get('packs') or [] for x in rd(b, 'dist/cards.no-image.min.json')}
    for c in cs:
        k = c['set_code']; code = {'pa':'P-A', 'pb':'P-B', 'pc':'P-C'}.get(k) or k[0].upper() + k[1:]
        if k not in si:
            si[k] = len(sets); w = (lab.get(k) or {}); w = w.get('label') or w.get('name') or {}; sets.append([code, c['set_name'], c['release_date'] or '', k, 0, {l: w[l] for l in NM if isinstance(w, dict) and w.get(l) and w[l] != c['set_name']}])
        sets[si[k]][4] += 1; cat = 0 if c['type'] == 'Pokémon' else 1; ab = c['ability'] or {}; at = [[x['name'], x['cost'] or '', str(x['damage'] or ''), x['effect'] or ''] for x in (c['attacks'] or {}).values() if x['name']]
        o = [c['name'], cat, TY.get(c['subtype'], '') if not cat else '', c['health'] or 0, {'Basic':0, 'Stage 1':1, 'Stage 2':2}.get(c['stage'], 0), c['evolves_from'] or '', c['retreat'] or 0, TY.get(c['weakness'], '') if not cat else '', '', c['subtype'] if cat else 'Mega' if c['mega'] else 'ex' if c['ex'] else '', 1, [[ab['name'], ab['effect'] or '']] if ab.get('exists') else [], at, c['card_text'] or '', c.get('points') or 1]
        f = P.fn(c['name'] if cat else J([c['name'], o[3], [x[:3] for x in at], ab.get('name')]), o); no = str(int(c['id'].split('-')[1])) if c['id'].split('-')[1].isdigit() else c['id'].split('-')[1]; pic = c['image'].replace(base, ''); assert not pic.startswith('http'), pic
        oq = odds.get((k, int(no) if no.isdigit() else no), []); pk = ' / '.join(oq) if 0 < len(oq) else c['pack'] or ''
        if pk and pk not in packs: packs.append(pk)
        P.c.append([si[k], no, f, R.index(c['rarity']) if c['rarity'] in R else 9, '' if pic == f'{k}/{no}.webp' else pic, packs.index(pk) + 1 if pk else 0, c['pack_points'] or 0, 0])
    write('pocket', sets, P, {'r': R, 'p': packs, 'img': base})
def write(n, sets, P, x):
    o = {'date': time.strftime('%Y-%m-%d'), 'sets': sets, **x, 'f': P.f, 'c': P.c}; open(OUT + n + '.json', 'w', encoding='utf8').write(J(o)); print(n, len(sets), 'sets', len(P.c), 'cards', len(P.f), 'different', os.path.getsize(OUT + n + '.json') // 1024, 'KB')
real(); pocket(); [subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stages.py'), *x], check=True) for x in (['fetch'], [])]  # evolution stages that are missing in the source
JA = json.load(open(OUT + '../bb2/names-ja.json', encoding='utf8')); sp = next((JA[k] for k in ('pk', 'p', 'mon') if isinstance(JA.get(k), dict)), {})
used = {f[0] for n in ('real', 'pocket') for f in json.load(open(OUT + n + '.json', encoding='utf8'))['f']} | {f[5] for n in ('real', 'pocket') for f in json.load(open(OUT + n + '.json', encoding='utf8'))['f']}
for n in used:
    m = re.match(r"^(Mega )?(.+?)( ex)?$", n)
    if n not in NM['ja'] and m and m[2] in sp: NM['ja'][n] = ('メガ' if m[1] else '') + sp[m[2]] + (m[3] or '').strip()
for l in ('de', 'fr', 'es'):  # one spelling: Mega-Altaria-ex (es: Mega-Altaria ex)
    for n, v in NM[l].items():
        if n.endswith(' ex'): NM[l][n] = re.sub(r'^(M[eé]ga) ', r'\1-', v if l == 'es' else re.sub(r' ex$', '-ex', v)) if n.startswith('Mega ') else v if l == 'es' else re.sub(r' ex$', '-ex', v)
for l, o in NM.items(): o = {k: v for k, v in o.items() if k in used}; open(f'{OUT}names-{l}.json', 'w', encoding='utf8').write(J(o)); print(l, len(o), 'of', len(used), 'names')
# Korean and Chinese: tools/lang/names.js made these files; here only cards that are new since then get a name (Pocket's own, or the Pokémon's)
_db = npm('pokemon-tcg-pocket-database'); _rd = lambda n: json.load(_db.extractfile('package/dist/' + n)); _en = {(x['set'], x['number']): x['name'] for x in _rd('cards.no-image.min.json')}
for l, f in (('ko', 'ko'), ('zh-TW', 'zh'), ('zh', None)):
    o = json.load(open(f'{OUT}names-{l}.json', encoding='utf8')); own = {_en.get((x['set'], x['number'])): x['name'] for x in _rd(f'cards.{f}.no-image.min.json')} if f else {}; pk = json.load(open(f'{OUT}../bb2/names-{l}.json', encoding='utf8'))['p']; k0 = len(o)
    for n in sorted(x for x in used - set(o) if x):  # basic Pokémon have an empty "evolves from"
        m = re.match(r'^(.+?)( ex)?$', n); v = pk.get(m[1]); v = v + (' ex' if l == 'ko' else 'ex') * bool(m[2]) if v else own.get(n)
        if v and v != n: o[n] = v
    if len(o) > k0: open(f'{OUT}names-{l}.json', 'w', encoding='utf8').write(J(o))
    print(l, len(o) - k0, 'new names')
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'packs.py'), CA], check=True)  # booster packs and their rates
