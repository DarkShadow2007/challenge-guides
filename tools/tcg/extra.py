# extra.py: how the Pocket cards that are in no pack are given out in the game -> packs.json pocket.x {"P-A-11": "w", ...}
#  w = Wonder Pick event, m = missions, p = Premium Pass (costs real money), s = shop, g = sold with a bundle for real money, c = campaign. Cards without a letter: the page calls them an event and makes a mission for them.
#  Sources: the tags of the card database (pocket.json p), "Obtained from ..." on serebii.net's three promo lists, and HAND (Bulbapedia's promo lists and guides, checked 2026-12-26).
import json, os, re, subprocess, time
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/')
HAND = {'A1-283':'m', 'C1-152':'m', 'C1-183':'m', 'C1-185':'m', 'P-C-10':'m', 'P-C-11':'m', 'P-C-12':'m', 'P-C-13':'p', 'P-B-1':'p', 'P-A-50':'g', **{f'P-B-{n}': 'p' for n in (25, 33, 41, 63, 71, 79, 87, 95)}}
TAG = {'Shop':'s', 'Campaign':'c', 'Premium Missions':'p', 'Wonder Pick':'w', 'Missions':'m'}
def serebii():
    o = {}
    for l in 'abc':
        time.sleep(1.2); r = subprocess.run(['curl', '-sSf', '-A', 'Mozilla/5.0', '--max-time', '40', f'https://www.serebii.net/tcgpocket/promo-{l}/'], capture_output=True)
        t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', r.stdout.decode('latin1'))) if not r.returncode else ''
        for n, s, w in re.findall(r'Promo-\w (\d+) / (P-\w) Obtained from (?:an? |the )?(wonder pick|missions?|shop|campaign)', t): o[f'{s}-{n}'] = {'w':'w', 'm':'m', 's':'s', 'c':'c'}[w[0]]
    return o
def find(P, old):
    x = {**old, **serebii()}
    for c in P['c']:
        q = P['p'][c[5] - 1] if c[5] else ''
        if q in TAG and P['sets'][c[0]][0].startswith('P-'): x[f"{P['sets'][c[0]][0]}-{c[1]}"] = TAG[q]
    return dict(sorted({**x, **HAND}.items(), key=lambda a: (a[0].rsplit('-', 1)[0], int(a[0].rsplit('-', 1)[1]))))
if __name__ == '__main__':  # only this part, without building the packs again
    F = OUT + 'packs.json'; o = json.load(open(F, encoding='utf8')); o['pocket']['x'] = find(json.load(open(OUT + 'pocket.json', encoding='utf8')), o['pocket'].get('x', {}))
    open(F, 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':'))); x = o['pocket']['x']; print(len(x), {k: sum(v == k for v in x.values()) for k in 'wmpsgc'})
