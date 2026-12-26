# promo.py: TCG Pocket promo packs that the npm packages know too little about: the game's rates per card and the pack pictures, read from serebii.net (one page per pack, once) -> tools/tcg/promo.json
#  {"pb-3": {"c": [["20", 23.84], ...], "g": 1 if Serebii shows the cards of another pack and only the rates were taken}, "+eevee": {"n": name, "s": set, "p": picture, "o": [slot: [[set, number, %], ...], ...]}}
#  packs.py calls more() for every new promo pack, so nothing has to be done by hand. "python3 promo.py" reads the three special packs again.
import json, os, re, subprocess, time
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'promo.json'); B = 'https://www.serebii.net/tcgpocket/promo/'
DB = json.load(open(F, encoding='utf8')) if os.path.exists(F) else {}
def save(): open(F, 'w', encoding='utf8').write('{\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(DB[k], ensure_ascii=False, separators=(',', ':')) for k in DB) + '\n}\n')
def page(n):
    time.sleep(1.2); r = subprocess.run(['curl', '-sSf', '-A', 'Mozilla/5.0', '--max-time', '40', B + n + '.shtml'], capture_output=True)
    return '' if r.returncode else re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', r.stdout.decode('utf8', 'ignore')))
def ok(u): return subprocess.run(['curl', '-sf', '-o', '/dev/null', '-A', 'Mozilla/5.0', '--max-time', '40', u]).returncode == 0
def more(i, own):  # i = 'pb-3', own = the card numbers the database knows
    if i in DB: return DB[i]
    m = re.fullmatch(r'p([abc])-(\d+)', i)
    if not m: return None
    t = page(f'promopack{m[1]}seriesvol.{m[2]}'); L = re.findall(r'Promo-[A-Z] (\d+) / P-[A-Z] .+? ([\d.]+)%', t)
    if not L: return None
    own = sorted(map(str, own), key=int); v = {'c': [[a, float(x)] for a, x in L]}
    if own and not set(own) & {a for a, _ in L}:
        if len(own) != len(L): return None
        v = {'c': [[a, float(x)] for a, (_, x) in zip(own, L)], 'g': 1}
    pic = f'{B}promopack{m[1]}seriesvol.{m[2]}th.png'
    if ok(pic): v['p'] = pic
    DB[i] = v; save(); print('  new promo pack:', i, v); return v
SP = {'+pikachu':['Pika Pika! Pikachu Pack', 'pikapika!pikachupack'], '+pikachu-ex':['Pika Pika! Pikachu Pack ex', 'pikapika!pikachupackex'], '+eevee':['Vee Vee! Eevee Pack', 'veevee!eeveepack']}
def special(sets):  # sets: {name: code}
    key = lambda s: re.sub(r'\W', '', s.lower()); N = {key(n): c for n, c in sets.items()}; rx = '|'.join(re.escape(x) for x in sorted({n for s in sets for n in (s, s.replace(':', ''))}, key=len, reverse=True)); W = ['first', 'second', 'third', 'fourth', 'fifth']
    for i, (n, u) in SP.items():
        t = page(u); o = {}
        for a in re.split(r'(?=(?:%s) \d+ / \d+ )' % rx, t, flags=re.I)[1:]:
            m = re.match(r'(%s) (\d+) / \d+ ' % rx, a, re.I); r = re.search(r'((?:First|Second|Third|Fourth|Fifth)[^%]*?) ([\d.]+)%', a)
            for k, w in enumerate(W):
                if w in r[1].lower(): o.setdefault(k, []).append([N[key(m[1])], m[2], float(r[2])])
        DB[i] = {'n': n, 's': 'P-B', 'p': f'{B}{u}th.png', 'o': [o[k] for k in sorted(o)]}; print(i, [(len(s), round(sum(x[2] for x in s), 2)) for s in DB[i]['o']])
    save()
if __name__ == '__main__': special({s[1]: s[0] for s in json.load(open(os.path.join(os.path.dirname(F), '../../public/tcg/pocket.json'), encoding='utf8'))['sets']})
