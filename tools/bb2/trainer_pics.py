"""Trainer pictures for the BB2 guide, from the hack's own documentation page.

The guide ships no pictures: it only stores the file name of each trainer's picture on the hack's docs site
(https://magickappy.github.io/boundless-black-2/docs/img/<name>.png) and the page loads it from there.

Usage (from the repo root):
  git clone --depth 1 --filter=blob:none --no-checkout https://github.com/magickappy/boundless-black-2 /tmp/bb2
  git -C /tmp/bb2 show HEAD:docs/index.html > /tmp/bb2docs.html
  python3 tools/bb2/trainer_pics.py /tmp/bb2docs.html

Writes "p" (picture name) on every trainer in public/bb2/world.json and "trp" (ROM trainer number -> picture name)
into public/bb2/data.json, for the boss cards. Matching: area + class + name (in order for repeats such as Grunts),
then class + name anywhere, then the most common picture of the class.
"""
import html, json, re, sys
from collections import Counter, defaultdict

src = open(sys.argv[1], encoding='utf-8').read()
D = []
for sec in re.split(r'<section class="place"', src)[1:]:
    h = re.search(r'<h2>(.*?)</h2>', sec)
    area = html.unescape(re.sub('<[^>]+>', '', h.group(1))) if h else ''
    for a in re.findall(r'<article class="trainer[^"]*"[^>]*>\s*<div class="who">(.*?)</div>\s*<div class="party', sec, re.S):
        im = re.search(r'src="img/([0-9a-f]+)\.png"', a)
        tc = re.search(r'<p class="tclass">(.*?)</p>', a)
        tn = re.search(r'<p class="tname">(.*?)</p>', a)
        if im:
            fix = lambda s: html.unescape(s).replace('⒆⒇', 'Pokémon')
            D.append((area, fix(tc.group(1)) if tc else '', fix(tn.group(1)) if tn else '', im.group(1)))
byA, byN, byC = defaultdict(list), defaultdict(Counter), defaultdict(Counter)
for area, c, n, p in D:
    byA[(area, c, n)].append(p); byN[(c, n)][p] += 1; byC[c][p] += 1

W = json.load(open('public/bb2/world.json', encoding='utf-8'))
used, stat = Counter(), Counter()
def pic(area, t):
    c, n = t['c'].replace('⒆⒇', 'Pokémon'), t['n']
    L = byA.get((area, c, n))
    if L:
        i = used[(area, c, n)]; used[(area, c, n)] += 1; stat['area'] += 1
        return L[min(i, len(L) - 1)]
    if byN.get((c, n)): stat['name'] += 1; return byN[(c, n)].most_common(1)[0][0]
    # the class alone: only when (almost) all trainers of the class share one picture, so no one gets the wrong look
    if byC.get(c):
        (p, k), tot = byC[c].most_common(1)[0], sum(byC[c].values())
        if k >= 0.9 * tot: stat['class'] += 1; return p
    stat['none'] += 1; return None

trp = {}
for a in W['areas']:
    for t in a.get('tr', []):
        p = pic(a['n'], t)
        if p:
            t['p'] = p
            for v in t.get('v', []):
                if len(v) > 2 and isinstance(v[2], int): trp.setdefault(str(v[2]), p)
for v in W.get('venues', []):
    for b in v.get('b', []):
        if 'tr' in b:
            p = pic(v['n'], b['tr'])
            if p: b['tr']['p'] = p
for x in W.get('warp', []):
    if 'tr' in x:
        p = pic('', x['tr'])
        if p: x['tr']['p'] = p
json.dump(W, open('public/bb2/world.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

d = json.load(open('public/bb2/data.json', encoding='utf-8'))
for b in d['bosses']:
    if not any(len(v) > 2 and isinstance(v[2], int) for v in b[5]):
        p = pic('', {'c': b[0], 'n': b[1]})
        if p: trp[b[0] + '|' + b[1]] = p
    for v in b[5]:
        if len(v) > 2 and isinstance(v[2], int) and str(v[2]) not in trp:
            p = pic('', {'c': b[0], 'n': b[1]})
            if p: trp[str(v[2])] = p
d['trp'] = trp
json.dump(d, open('public/bb2/data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(D), 'pictures in the docs;', dict(stat), ';', len(trp), 'ROM trainers mapped')
