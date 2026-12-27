# trainers_box.py <folder>: where the figure stands in each 80 x 80 trainer picture -> {"name": [x, y, width, height]} (called by trainers.js, needs Pillow).
# The pictures have a lot of empty space, so the page shows only this part, larger. Missing pictures are loaded into the folder (outside the repo).
import json, os, sys, time, urllib.request
from PIL import Image
D = sys.argv[1]; U = 'https://play.pokemonshowdown.com/sprites/trainers/'; os.makedirs(D, exist_ok=True); o = {}
for n in sys.stdin.read().split():
    f = os.path.join(D, n + '.png')
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(U + n + '.png', headers={'User-Agent': 'Mozilla/5.0'})) as r: open(f, 'wb').write(r.read())
        time.sleep(.2)
    i = Image.open(f).convert('RGBA'); assert i.size == (80, 80), (n, i.size)
    x, y, a, b = i.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); o[n] = [x, y, a - x, b - y]
print(json.dumps(o))
