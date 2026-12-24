# majors_get.py <folder>: every official Pokémon TCG tournament since Scarlet & Violet (Regionals, Internationals, Worlds, Champions Leagues, special events) from limitlesstcg.com, with all deck lists.
# Two pages per tournament, one request a second; tournaments already there are kept (the newest ones are loaded again for 10 days, lists come in late). majors.py makes public/tcg/majors*.json from it.
# majors_get.py <folder> new: only tournaments that are not in public/tcg/majors-real.json yet, and those of the last 100 days (for the weekly refresh; majors.py keeps the older ones)
import json, os, re, sys, subprocess, time, html, datetime
DIR = sys.argv[1]; os.makedirs(DIR, exist_ok=True); FROM = '2023-04-01'
def get(u):
    for t in range(4):
        time.sleep(1 + 4 * t); r = subprocess.run(['curl', '-sSf', '--compressed', '--max-time', '90', 'https://limitlesstcg.com' + u], capture_output=True, text=True)
        if r.returncode == 0: return r.stdout
    print('could not load', u, r.stderr[:150]); return ''
L = get('/tournaments?show=499'); E = re.findall(r'<tr data-date="([^"]*)" data-country="([^"]*)"\s+data-name="([^"]*)" data-format="([^"]*)"\s+data-players="(\d*)"[\s\S]*?/tournaments/(\d+)', L); E = [e for e in E if e[0] >= FROM]
if len(E) < 200: raise SystemExit('the list of tournaments looks wrong: ' + str(len(E)))
json.dump([dict(zip(('d', 'c', 'n', 'f', 'p', 'id'), [html.unescape(x) for x in e])) for e in E], open(os.path.join(DIR, 'events.json'), 'w')); have = {e[0] for e in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/majors-real.json')))['ev']} if sys.argv[2:] == ['new'] else set(); old = (datetime.date.today() - datetime.timedelta(100)).isoformat(); late = (datetime.date.today() - datetime.timedelta(10)).isoformat()
for i, (d, c, n, f, p, id) in enumerate(E):
    out = os.path.join(DIR, f'e{id}.json')
    if id in have and d < old: continue
    if os.path.exists(out) and not (d >= late and time.time() - os.path.getmtime(out) > 72000): continue
    a = get(f'/tournaments/{id}'); rows = [[int(r), html.unescape(x), y, html.unescape(z)] for r, x, y, z in re.findall(r'<tr data-rank="(\d+)" data-name="([^"]*)" data-country="([^"]*)" data-deck="([^"]*)"', a)]
    if not rows: continue  # no results yet
    fmt = re.search(r'\d+\s*Players\s*•?\s*([^•]{0,80})', re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', a))); b = get(f'/tournaments/{id}/decklists'); K = {}
    for x in b.split('class="tournament-decklist"')[1:]:
        m = re.search(r'data-toggle[^>]*>\s*(\d+)\w*\s+([^<]*)<', x); cs = re.findall(r'data-set="([^"]*)" data-number="([^"]*)"[\s\S]*?card-count">(\d+)<[\s\S]*?card-name">([^<]*)<', x)
        if m and cs: K[int(m[1])] = [[s, q, int(k), html.unescape(w).strip()] for s, q, k, w in cs]
    json.dump({'fmt': fmt[1].strip() if fmt else '', 'rows': [r + [K.get(r[0])] for r in rows]}, open(out, 'w'), ensure_ascii=False); print(i, d, n, len(rows), 'rows', len(K), 'lists', flush=True)
print('DONE')
