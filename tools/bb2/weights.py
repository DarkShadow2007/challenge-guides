# Pokémon weights (kg) for Low Kick, Heavy Slam and co.: public/bb2/fx.json `_w` {pokemon key: kg}. Fills in Pokémon that have none yet (after a data update).
# Run from the repo root: python3 tools/bb2/weights.py <Pokémon Showdown checkout>/data/pokedex.ts [--check]
import json, re, sys, unicodedata
f = 'public/bb2/fx.json'; fx = json.load(open(f)); data = json.load(open('public/bb2/data.json')); W = fx.setdefault('_w', {})
norm = lambda s: re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower().replace('♀', 'f').replace('♂', 'm')).encode('ascii', 'ignore').decode())
D = {m[1]: float(w[1]) for m in re.finditer(r'\n\t(\w+): \{\n(.*?)\n\t\},', open(sys.argv[1], encoding='utf8').read(), re.S) if (w := re.search(r'weightkg: ([\d.]+)', m[2]))}
REG = {'Alolan': 'alola', 'Galarian': 'galar', 'Hisuian': 'hisui', 'Paldean': 'paldea'}
def kg(n):
    if norm(n) in D: return D[norm(n)]
    p = n.split(' ')
    if p[0] in REG: return D.get(norm(' '.join(p[1:])) + REG[p[0]]) or D.get(norm(' '.join(p[1:])))
    if p[0] == 'Mega': return D.get(norm(p[1]) + 'mega' + norm(' '.join(p[2:]))) or D.get(norm(' '.join(p[1:]) + 'mega')) or D.get(norm(p[1]))
    for x in (p[-1], p[0]):   # "Sunny Castform", "Rotom (Wash)": the weight of the species
        if norm(x) in D: return D[norm(x)]
new, miss, diff = 0, [], 0
for m in data['mons']:
    w = kg(m[1])
    if m[0] in W: diff += bool(w) and abs(W[m[0]] - w) > .05
    elif w: W[m[0]] = w; new += 1
    else: miss.append(m[1])
print('have', len(W), 'new', new, 'different from Showdown', diff, 'missing', miss)
if new and '--check' not in sys.argv: json.dump(fx, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
