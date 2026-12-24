"""Repairs the card data. Some texts contain HTML. Some prints have no evolution stage / "evolves from" in the card source. Fills them: first from stages.json (read from limitlesstcg.com once), then from other prints of the same Pokémon.
python3 tools/tcg/stages.py        fill public/tcg/real.json (cards.py and refresh.py do this too)
python3 tools/tcg/stages.py fetch  look up legal cards that are missing in stages.json"""
import json, os, re, sys, time, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(H, '../../public/tcg/real.json'); T = os.path.join(H, 'stages.json')
own = lambda n: (re.match(r"^((?:Team )?[A-Z][\w.é]*'s )", n) or ['', ''])[1]
key = lambda n: re.sub(r'^Mega ', '', n.replace(own(n), '')).replace(' ex', '').strip()
def known(F):
    b = {}
    for c in F:
        if c[1] == 0 and c[4] and c[5]: k = b.setdefault(key(c[0]), {}); v = (c[4], c[5].replace(own(c[0]), '')); k[v] = k.get(v, 0) + 1
    return {k: max(v.items(), key=lambda x: x[1])[0] for k, v in b.items()}
def missing(D):
    F = D['f']; b = known(F); return [i for i, c in enumerate(F) if c[1] == 0 and not c[5] and (c[4] or ' ex' in c[0] and key(c[0]) in b)]
def fill(D):
    t = json.load(open(T)) if os.path.exists(T) else {}; F = D['f']; b = known(F); n = 0; ids = {}
    for c in D['c']: ids.setdefault(c[2], []).append(D['sets'][c[0]][0] + '-' + c[1])
    for i in missing(D):
        c = F[i]; v = next((t[x] for x in ids[i] if x in t), None) or b.get(key(c[0]))
        if v and v[0] and v[1]: c[4] = v[0]; c[5] = v[1] if x_in(ids[i], t) else own(c[0]) + v[1]; n += 1
    return n
L = {'Grass': 'G', 'Fire': 'R', 'Water': 'W', 'Lightning': 'L', 'Psychic': 'P', 'Fighting': 'F', 'Darkness': 'D', 'Metal': 'M', 'Fairy': 'Y', 'Dragon': 'N', 'Colorless': 'C'}
def clean(x):  # some texts come with HTML: Energy symbols become {R} like everywhere else, other tags go
    if isinstance(x, list): return [clean(y) for y in x]
    if not isinstance(x, str) or '<' not in x: return x
    x = re.sub(r'<span[^>]*title="(\w+)"[^>]*>.*?</span>', lambda m: '{' + L.get(m.group(1), 'C') + '}', x); return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', '', x)).strip()
def x_in(l, t): return any(x in t for x in l)
def fetch(D):
    t = json.load(open(T)) if os.path.exists(T) else {}; ids = {}
    for c in D['c']: ids.setdefault(c[2], []).append(D['sets'][c[0]][0] + '-' + c[1])
    for i in missing(D):
        if not D['f'][i][10] or x_in(ids[i], t): continue
        x = ids[i][0]; q = urllib.request.Request('https://limitlesstcg.com/cards/' + x.replace('-', '/', 1), headers={'User-Agent': 'Mozilla/5.0 (card guide data check)'})
        try: s = re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', urllib.request.urlopen(q, timeout=30).read().decode()))
        except Exception as e: print(x, e); time.sleep(1); continue
        k = re.search(r'Pokémon - (Basic|Stage 1|Stage 2)( - Evolves from (.{3,40}))?', s)
        if not k: print('?', x); time.sleep(1); continue
        g = {'Basic': 0, 'Stage 1': 1, 'Stage 2': 2}[k.group(1)]; w = k.group(3) or ''; n = max((c[0] for c in D['f'] if c[1] == 0 and (w + ' ').startswith(c[0] + ' ')), key=len, default='')
        o = known(D['f']).get(key(D['f'][i][0])); n = o[1] if g == 2 and o and o[0] == 2 else n  # the site names the Basic Pokémon for some Stage 2 cards
        print(D['f'][i][0], x, g, n); t[x] = [g, n]; time.sleep(1)
    json.dump(t, open(T, 'w'), ensure_ascii=False, indent=0)
if __name__ == '__main__':
    D = json.load(open(P))
    if sys.argv[1:] == ['fetch']: fetch(D)
    else: a = json.dumps(D['f']); D['f'] = clean(D['f']); print('texts cleaned' if json.dumps(D['f']) != a else 'texts fine', '| filled', fill(D)); json.dump(D, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
