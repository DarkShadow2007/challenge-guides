# python3 -I tools/main/teams_sx.py <saved pages>… > tools/main/story/sv-dlc.json: battles from Serebii's newer story pages (thewayhome, kitakamimaskfestival, blueberryelitefour, mochimayhem), with form and Tera type per Pokémon
import re, html, sys, json, os
tx = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
FORM = {'a': '-Alola', 'g': '-Galar', 'h': '-Heat', 'rsberry': ''}
out = {}
for f in sys.argv[1:]:
    s = open(f, encoding='utf8', errors='replace').read(); s2 = open(f, encoding='cp1252', errors='replace').read(); s = s if s.count('\ufffd') == 0 else s2
    s = re.sub(r'<table><tr><td></td><td></td></tr><tr><td></td><td ?></td></tr></table>', '', s)
    L = []
    for m in re.finditer(r'<table class="trainer">(.*?)</table>', s, flags=re.S):
        rows = [[tx(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', r, flags=re.S)] for r in re.findall(r'<tr>(.*?)</tr>', m[1], flags=re.S)]
        img = re.findall(r'src="/scarletviolet/pokemon/new/(?:small/)?(\w+(?:-\w+)?)\.png"', m[1]); rows = [r for r in rows if any(r)]; i = next((i for i, r in enumerate(rows) if any(x.startswith('Level ') for x in r)), None)
        if not i: continue
        who, *mon = rows[i - 1]; T = [{'n': n + (FORM.get(img[k].split('-')[1], '') if k < len(img) and '-' in img[k] else ''), 'lv': int(l[6:])} for k, (n, l) in enumerate(zip(mon, [x for x in rows[i] if x.startswith('Level ')]))]
        for t, a in zip(T, rows[i + 1]): t['ab'] = a
        for r in rows[i + 2:]:
            for t, x in zip(T, r):
                if x.startswith('Attacks'): t['mv'] = x
                elif x.startswith('Hold Item'): t['it'] = x.split(':', 1)[1].strip()
                elif x.startswith('Tera Type'): t['tera'] = x[9:].strip()
        A = [[tx(y) for y in re.findall(r'<a [^>]*attackdex[^>]*>(.*?)</a>', c)] for r in re.findall(r'<tr>(.*?)</tr>', m[1], flags=re.S) for c in re.findall(r'<td[^>]*>(.*?)</td>', r, flags=re.S) if 'attackdex' in c]
        for t, a in zip(T, A): t['mv'] = a
        L.append({'who': who, 'team': T})
    out[os.path.splitext(os.path.basename(f))[0]] = L
json.dump(out, sys.stdout, ensure_ascii=False)
