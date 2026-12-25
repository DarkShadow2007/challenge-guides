#!/usr/bin/env python3
"""finds_it.py <folder with the saved pages of serebii.net/itemdex/<item>.shtml> <list of item names as JSON>
Writes finds-it.json: {item: {"ruby,sapphire,emerald": [[place, note, 1 if bought there], ...]}}. Facts only (which item lies where)."""
import re, html, json, sys, os
VID = {'Red': 'red', 'Blue': 'blue', 'Yellow': 'yellow', 'Gold': 'gold', 'Silver': 'silver', 'Crystal': 'crystal', 'Ruby': 'ruby', 'Sapphire': 'sapphire', 'Emerald': 'emerald', 'FireRed': 'firered', 'LeafGreen': 'leafgreen',
       'Diamond': 'diamond', 'Pearl': 'pearl', 'Platinum': 'platinum', 'HeartGold': 'heartgold', 'SoulSilver': 'soulsilver', 'Black': 'black', 'White': 'white', 'Black 2': 'black2', 'White 2': 'white2', 'X': 'x', 'Y': 'y',
       'Omega Ruby': 'omega-ruby', 'Alpha Sapphire': 'alpha-sapphire', 'Sun': 'sun', 'Moon': 'moon', 'Ultra Sun': 'ultra-sun', 'Ultra Moon': 'ultra-moon', "Let's Go, Pikachu!": 'lets-go-pikachu', "Let's Go, Eevee!": 'lets-go-eevee',
       'Sword': 'sword', 'Shield': 'shield', 'Brilliant Diamond': 'brilliant-diamond', 'Shining Pearl': 'shining-pearl', 'Legends Arceus': 'legends-arceus', 'Legends: Arceus': 'legends-arceus', 'Scarlet': 'scarlet', 'Violet': 'violet', 'Legends: Z-A': 'legends-za', "Let's Go, Eevee": 'lets-go-eevee'}
DLC = ('Isle of Armor', 'The Crown Tundra', 'The Teal Mask', 'The Indigo Disk')
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()
D, names, out, odd, none = sys.argv[1], json.load(open(sys.argv[2])), {}, {}, []
for name in names:
    f = os.path.join(D, re.sub(r'[^a-z0-9]', '', name.lower()) + '.html')
    if not os.path.exists(f) or os.path.getsize(f) < 5000: none.append(name); continue
    b = open(f, 'rb').read()
    try: s = b.decode('utf8')
    except UnicodeDecodeError: s = b.decode('cp1252', 'replace')
    o = {}
    for title, shop in (('Locations', 0), ('Shopping Details', 1)):
        i = s.find(title + '</td>')
        if i < 0: continue
        last = None
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>', s[i:s.find('</table>', i)], re.S):
            c = re.findall(r'<td([^>]*)>(.*?)</td>', r, re.S)
            if not c: continue
            v = [VID.get(clean(x[1])) for x in c[:-1]]; un = [clean(x[1]) for x in c[:-1] if clean(x[1]) not in VID and clean(x[1])]
            if un: odd[' / '.join(un)] = odd.get(' / '.join(un), 0) + 1
            dlc = un and un[0] in DLC; v = [x for x in v if x] or (last if dlc else None)
            if not v: continue
            last = v; x = re.sub(r'<br ?/?>', '¶', re.sub(r'<b>.*?</b>:?', '', c[-1][1])); L = o.setdefault(','.join(v), [])
            for p in re.finditer(r'<a [^>]*>(.*?)</a>((?:(?!<a ).)*)', x, re.S):
                q = [clean(p[1]), ('DLC ' if dlc else '') + clean(p[2].split('¶')[0]).strip(' ,()/'), shop]
                if q[0] and q not in L: L.append(q)
            t = clean(re.sub(r'<a .*?</a>', '', x).replace('¶', ' ')).strip(' ,()')
            if not L and t: L.append(['', t[:80], shop])
    out[name] = {k: v for k, v in o.items() if v}
# Mega Stones of X/Y and Omega Ruby/Alpha Sapphire: when they appear (pages <folder>/../mega/xy.html and oras.html = serebii.net/xy/megaevolutions.shtml, /omegarubyalphasapphire/megaevolutions.shtml)
mega = {}
for g in ('xy', 'oras'):
    f = os.path.join(D, '..', 'mega', g + '.html')
    if not os.path.exists(f): continue
    t = re.sub(r'(\| ?)+', '|', re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '|', open(f, 'rb').read().decode('utf8', 'replace')))))
    for m in re.finditer(r'\|Mega ([^|]+?) ?\|[^|]*\|[^|]+\|(?:\d+\|){6}(.*?)(?=\|#\d|\|Game Names|\|These|\|No\. )', t): mega.setdefault(g, {}).setdefault(m[1], clean(m[2].replace('|', ' / ')))
out['_mega'] = mega
print(len(out), 'items; no page:', ', '.join(none)); print('other row names:', odd)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'finds-it.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
