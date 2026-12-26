# boosters.py: the real booster of every set -> tools/tcg/boosters.json {set code: [TCGplayer product id, left %, top %, width %, height %, shape]} (the box cuts off white margins; shape = width / height of the cut picture)
#  add(packs, sets) is called by packs.py (weekly, looks up new sets by itself) and old.py; it writes 'p': '=<id>,<left>,<top>,<width>,<height>,<shape>' into the packs. The pictures stay at TCGplayer
#  Product ids: tcgcsv.com (public daily copy of TCGplayer's product list). A set without a match keeps the drawn wrapper
import json, os, re, subprocess, time
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, 'boosters.json'); DB = json.load(open(F)) if os.path.exists(F) else {}; PIC = 'https://tcgplayer-cdn.tcgplayer.com/product/%d_in_1000x1000.jpg'
FIX = {'BS': 604, 'B2': 605, 'EX': 1375, 'SSH': 2585, 'SUM': 1863, 'XY': 1387, 'SVI': 22873, 'MEW': 23237, 'BLW': 1400, 'LTR': 1409, 'GEN': 1728}  # sets whose name is different there
def get(u): r = subprocess.run(['curl', '-sSfL', '--max-time', '40', '-A', 'challenge-guides-tools/1.0', u], capture_output=True); return r.stdout if r.returncode == 0 else None
plain = lambda s: re.sub(r'\W', '', re.sub(r'^(SWSH\d*|SM\d*|SV\d*|ME\d*|XY|EX|SM)\s*[:-]\s*|^EX (?=[A-Z])', '', s).lower().replace('and', ''))
def box(raw):  # where the pack is in the picture
    try:
        import io; from PIL import Image, ImageChops
        i = Image.open(io.BytesIO(raw)).convert('RGB'); w, h = i.size; a, b, c, d = ImageChops.difference(i, Image.new('RGB', i.size, (255, 255, 255))).convert('L').point(lambda v: 255 if v > 24 else 0).getbbox()
        a, b, c, d = (a + 1 if a else 0, b + 1 if b else 0, c - 1 if c < w else w, d - 1 if d < h else h); return [round(a / w * 100, 2), round(b / h * 100, 2), round((c - a) / w * 100, 2), round((d - b) / h * 100, 2), round((c - a) / (d - b), 3)]
    except ImportError: return [0, 0, 100, 100, .546]
def add(packs, sets):
    need = [p['s'] for p in packs if not p.get('r') and p['s'] not in DB]; g = get('https://tcgcsv.com/tcgplayer/3/groups') if need else None
    if need and not g: print('  no list of boosters, left out:', need)
    for k in need if g else []:
        s = sets[k]; L = [x for x in json.loads(g)['results'] if x['groupId'] == FIX.get(k)] or [x for x in json.loads(g)['results'] if plain(x['name']) == plain(s[1])] or [x for x in json.loads(g)['results'] if x['abbreviation'] == k and abs(int(x['publishedOn'][:4]) - int(s[2][:4])) < 2]
        r = get(f"https://tcgcsv.com/tcgplayer/3/{L[0]['groupId']}/products") if len(L) == 1 else None; time.sleep(.2)
        P = [x for x in json.loads(r)['results'] if re.search(r'Booster Pack( \[(Rev|Unl).*)?$', x['name']) and x['imageCount'] and not re.search(r'Mini|3-Card|Promo|Code|Case|Box|Bundle|Sleeved|Set of', x['name'])] if r else []
        pic = get(PIC % P[0]['productId']) if len(P) == 1 else None
        if pic: DB[k] = [P[0]['productId'], *box(pic)]
        else: print('  no booster picture for', k, s[1], [x['name'] for x in L], [x['name'] for x in P])
    for p in packs:
        if not p.get('r') and p['s'] in DB: p['p'] = '=' + ','.join(f'{x:g}' if x < 1000 else str(x) for x in DB[p['s']])
    if need: open(F, 'w').write('{\n' + ',\n'.join(f'"{k}": {json.dumps(v)}' for k, v in DB.items()) + '\n}\n')
    return packs
if __name__ == '__main__':  # put the pictures into the two files without building them again
    O = os.path.join(H, '../../public/tcg/'); rd = lambda n: json.load(open(O + n, encoding='utf8')); a, b, r = rd('packs.json'), rd('old.json'), rd('real.json')
    add(a['real']['p'], {s[0]: s for s in r['sets']}); add(b['p'], {s[0]: s for s in b['sets']})
    for n, o in (('packs.json', a), ('old.json', b)): open(O + n, 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
    print(len(DB), 'boosters;', 'without:', [p['i'] for p in a['real']['p'] + b['p'] if not p['p']])
