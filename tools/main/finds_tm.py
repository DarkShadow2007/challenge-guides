#!/usr/bin/env python3
"""finds_tm.py <folder with the saved pages of pokemondb.net/<game>/tms as <game>.html>
Writes finds-tm.json: {group: {"TM01": [[place, note], ...]}}. Facts only (which machine lies where)."""
import re, html, json, sys, os
SRC = {'rb': 'red-blue', 'yellow': 'red-blue', 'gs': 'gold-silver', 'crystal': 'gold-silver', 'rs': 'ruby-sapphire', 'emerald': 'ruby-sapphire', 'frlg': 'firered-leafgreen',
       'dp': 'diamond-pearl', 'platinum': 'diamond-pearl', 'hgss': 'heartgold-soulsilver', 'bw': 'black-white', 'b2w2': 'black-white-2', 'xy': 'x-y', 'oras': 'omega-ruby-alpha-sapphire',
       'sm': 'sun-moon', 'usum': 'ultra-sun-ultra-moon', 'swsh': 'sword-shield', 'bdsp': 'brilliant-diamond-shining-pearl', 'sv': 'scarlet-violet', 'lgpe': 'lets-go-pikachu-eevee', 'za': 'legends-z-a'}
D, out = sys.argv[1], {}
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()
for g, f in SRC.items():
    s = open(os.path.join(D, f + '.html'), encoding='utf8').read(); o = out[g] = {}
    for tb in re.findall(r'<table.*?</table>', s, re.S):
        head = clean((re.findall(r'<thead.*?</thead>', tb, re.S) or [''])[0])
        if 'Location' not in head: continue
        kind = 'HM' if re.match(r'HM', head) else 'TR' if re.match(r'TR', head) else 'TM'
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>', tb, re.S):
            c = re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)
            if len(c) < 5: continue
            n = clean(c[0]); L = []
            for d in re.findall(r'<div>(.*?)</div>', c[-1], re.S):
                m = re.search(r'<a [^>]*>(.*?)</a>(.*)', d, re.S); L.append([clean(m[1]), clean(m[2]).strip('() ')] if m else ['', clean(d).strip('() ')])
            if not re.fullmatch(r'\d+', n): continue
            o.setdefault(kind + n.zfill(2), [clean(c[1]), []])[1].extend(x for x in L if any(x))
    print(g, len(o), 'without a place:', sum(1 for v in o.values() if not v[1]))
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'finds-tm.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
