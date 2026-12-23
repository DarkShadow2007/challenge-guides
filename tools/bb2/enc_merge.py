#!/usr/bin/env python3
"""Merge repeated rows of the "Where to catch" lists (data.json -> enc) with the help of the hack's own tables.
- the same Pokémon several times in ONE table of the docs: the odds are added up (20% + 4% = 24%)
- several tables for one place (floors): one row, with a range if the odds differ (20-24%)
- seasonal forms the guide treats as one Pokémon (Deerling, Sawsbuck): one row, not added up (only one form appears per season)
Run it after rebuilding enc from a new version: python3 -I tools/bb2/enc_merge.py <docs/index.html of the hack> [--check]
"""
import re, json, sys, os, collections
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/bb2/data.json')
raw = open(P, encoding='utf8').read(); D = json.loads(raw); t = open(sys.argv[1], encoding='utf8').read()
U = lambda s: re.sub('<[^>]+>', '', s).replace('&#x27;', "'").replace('&amp;', '&').strip()
nm = lambda s: re.sub(r'[^a-z0-9♀♂ ]', '', s.lower().replace('é', 'e').replace('’', "'"))
KEY = {}
for m in D['mons']: KEY.setdefault(nm(m[1]), m[0])
SEASON = re.compile(r'^(Summer|Autumn|Winter|Spring) ')
tab = collections.defaultdict(lambda: collections.defaultdict(list)); unknown = collections.Counter(); T = 0
for sec in re.findall(r'<section class="route" data-phase="\w+">.*?</section>', t, re.S):
    place = U(re.search(r'<h2>(.*?)</h2>', sec, re.S).group(1))
    for part in sec.split('<h3>')[1:]:
        me = U(part.split('</h3>')[0]); T += 1; rows = collections.Counter()
        for odds, n, lo, hi in re.findall(r'<span class="odds">(\d+)%</span>.*?<span class="name">(.*?)</span><span class="lv"><small>Lv</small> (\d+)(?:–(\d+))?', part, re.S): rows[(U(n), int(lo), int(hi or lo))] += int(odds)
        one = {}
        for (n, lo, hi), odds in rows.items():
            k = KEY.get(nm(n)) or KEY.get(nm(SEASON.sub('', n)))
            if not k: unknown[n] += 1; continue
            one[(k, lo, hi)] = max(one.get((k, lo, hi), 0), odds)
        for (k, lo, hi), odds in one.items(): tab[k][(place, me, lo, hi)].append(odds)
before = after = 0; odd = []
for k, L in D['enc'].items():
    out = []; seen = {}
    for r in L:
        key = (r[0], r[1], r[3], r[4]); before += 1
        if key in seen: continue
        seen[key] = 1; o = tab.get(k, {}).get(key); r = list(r)
        if o: r[2] = f'{min(o)}%' if min(o) == max(o) else f'{min(o)}–{max(o)}%'
        elif r[2]: odd.append((k, r))
        out.append(r)
    after += len(out); D['enc'][k] = out
for m in D['mons']:  # the "where" line shows the odds of the best place
    w = m[10] if len(m) > 10 else []
    if len(w) == 4:
        for r in D['enc'].get(m[0], []):
            if r[0] == w[0] and r[1] == w[1] and r[3] == w[2]: w[3] = r[2]
print('rows', before, '->', after, '| not found in the docs:', len(odd), odd[:6], '| unknown names:', unknown.most_common(6))
if '--check' not in sys.argv: open(P, 'w', encoding='utf8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ('\n' if raw.endswith('\n') else ''))
