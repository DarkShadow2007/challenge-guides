"""Wild Pokémon from saved Serebii place pages (Legends: Arceus, Legends: Z-A).
python3 -I tools/main/wild_sb.py <page.html>…  ->  {page: {title, rows: [[section, name, picture, alpha 0/1, lowest level, highest level, best rate or -1, [times]], …]}}"""
import re, sys, json, os, html
def txt(x): return html.unescape(re.sub(r'<[^>]+>', '', x)).replace('\xa0', ' ').strip()
def rd(f):
    b = open(f, 'rb').read()
    try: return b.decode('utf8')
    except UnicodeDecodeError: return b.decode('cp1252', 'replace')
out = {}
for f in sys.argv[1:]:
    s = rd(f); agg = {}; sec = ''
    m = re.search(r'<title>(.*?)</title>', s, re.S); title = txt(m[1]) if m else ''
    for t in re.findall(r'<table class="extradextable".*?</table>', s, re.S):
        h = re.search(r'class="interact"[^>]*>(.*?)</td>', t, re.S)
        if h: sec = txt(h[1])
        for part in re.split(r'(?=<td[^>]*class="black")', t) if 'class="black"' in t else re.split(r'(?=<tr>\s*<td[^>]*>\s*<a[^>]*>\s*<img[^>]*class="wildsprite")', t):
            w = re.search(r'class="black"[^>]*>(.*?)</td>', part, re.S); w = txt(w[1]) if w else ''
            names = re.findall(r'<td[^>]*class="name"[^>]*>(.*?)</td>', part, re.S)
            if not names: continue
            pics = re.findall(r'class="wildsprite"', part); src = [re.search(r'src="([^"]+)"', x)[1] for x in re.findall(r'<img[^>]*class="wildsprite"[^>]*>', part)]
            rates = [txt(x) for x in re.findall(r'<td[^>]*class="rate"[^>]*>(.*?)</td>', part, re.S)]
            lv = [txt(x) for x in re.findall(r'<td[^>]*class="level"[^>]*>(.*?)</td>', part, re.S)]
            if not lv: lv = [txt(x) for x in re.findall(r'<b>Level</b>\s*<br />(.*?)</td>', part, re.S)]
            for i, n in enumerate(names):
                al = 1 if re.search(r'alt="Alpha"', n) else 0; nm = txt(n); L = [int(x) for x in re.findall(r'\d+', lv[i])] if i < len(lv) else []
                r = re.search(r'[\d.]+', rates[i]) if i < len(rates) else None; pic = os.path.basename(src[i]).split('.')[0] if i < len(src) else ''
                time = w.split(' - ')[0] if ' - ' in w else ''
                k = (sec, nm, pic, al); a = agg.setdefault(k, [999, 0, -1, []])
                if L: a[0] = min(a[0], L[0]); a[1] = max(a[1], L[-1])
                if r: a[2] = max(a[2], round(float(r[0]), 1))
                if time and time not in a[3]: a[3].append(time)
    out[os.path.basename(f).split('.')[0]] = {'title': title, 'rows': [list(k) + v for k, v in agg.items()]}
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
