"""Move values of the two Legends games from Serebii's saved "attacks" pages.
python3 -I tools/main/moves_sb.py <attacks.html> [cd]  ->  {name: [type, category, PP (with cd: seconds of cooldown), power, accuracy (101 = never misses)]}"""
import re, sys, json, os, html
s = open(sys.argv[1], 'rb').read().decode('utf8', 'replace'); cd = len(sys.argv) > 2; out = {}
txt = lambda x: html.unescape(re.sub(r'<[^>]+>', '', x)).replace('\xa0', ' ').strip()
for tr in re.findall(r'<tr>(.*?)</tr>', s, re.S):
    c = re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)
    if len(c) < (6 if cd else 7): continue
    img = [re.search(r'/([a-z]+)\.(?:gif|png)', x) for x in c[1:3]]
    if not all(img) or not re.search(r'attackdex|<a ', c[0]): continue
    n = lambda x: int(re.sub(r'\D', '', txt(x)) or 0)
    ty, ca = img[0][1].capitalize(), {'physical': 'Physical', 'special': 'Special', 'other': 'Status', 'status': 'Status'}.get(img[1][1], img[1][1])
    out[txt(c[0])] = [ty, ca, n(c[3]), n(c[4]), 101 if cd else n(c[5])]
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
