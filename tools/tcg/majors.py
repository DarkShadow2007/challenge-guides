# majors.py <folder of majors_get.py>: official TCG tournaments -> public/tcg/majors-real.json (every event, winner, decks) and majors-real-<season>.json (deck lists of the best players; loaded when needed)
# majors.py pocket [cache dir]: the biggest online tournaments of TCG Pocket (there are no official ones) -> majors-pocket.json, majors-pocket-<season>.json. No player names there.
# Tournaments that are not in the folder stay as they are in the public files.
# index: {date, dk: [deck names], ev: [[id, date, country, name, format (0 Standard, 1 Japan/Asia, 2 Expanded), players, season, winner, deck, sets, [[deck, players]...], how many have a deck here, [card, card] of the winning deck]], x: like in the season files, top: {deck: [[event, place, player]...]} (this season), now: {from, set, tours, n, d: [[deck, players, top 8, wins]]}}
# season: {k: [card], x: {card: [name, picture]} (cards that are not in real.json), ev: {id: [[place, player, country, deck, "card.copies card.copies"]]}}
import json, os, re, sys, glob, subprocess, time, collections, datetime
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tcg/'); PK = sys.argv[1] == 'pocket'; DIR = (sys.argv[2] if len(sys.argv) > 2 else '/tmp/tcg-cache') if PK else sys.argv[1]; G = 'pocket' if PK else 'real'; os.makedirs(DIR, exist_ok=True)
D = json.load(open(OUT + G + '.json', encoding='utf8')); M = json.load(open(OUT + f'meta-{G}.json', encoding='utf8')); KEY = {(D['sets'][c[0]][0] + '-' + c[1]).upper(): D['sets'][c[0]][0] + '-' + c[1] for c in D['c']}; today = datetime.date.today().isoformat()
def get(u, js=1):
    for t in range(5):
        time.sleep(.7 + 4 * t); r = subprocess.run(['curl', '-sSfL', '--max-time', '60', u], capture_output=True, text=True)
        if r.returncode == 0: return json.loads(r.stdout) if js else r.stdout
    raise SystemExit('could not load ' + u + ' ' + r.stderr[:200])
season = lambda d: int(d[:4]) + (d[5:] >= '09-01')  # 2026-09 starts season 2027
if PK:
    T = []; p = 1
    while True:
        q = get(f'https://play.limitlesstcg.com/api/tournaments?game=POCKET&limit=1000&page={p}'); T += q; p += 1
        if len(q) < 1000: break
    T = [t for t in T if t.get('format') in (None, 'STANDARD') and t['date'][:10] <= today]; by = collections.defaultdict(list)
    for t in T: by[t['date'][:7]].append(t)
    big = {t['id']: t for t in sorted(T, key=lambda t: -t['players'])[:60]}
    for L in by.values():
        for t in sorted(L, key=lambda t: -t['players'])[:4]: big[t['id']] = t  # and the 4 biggest of every month
    E = []; R = {}; kn = {e[0] for e in json.load(open(OUT + 'majors-pocket.json'))['ev']} if os.path.exists(OUT + 'majors-pocket.json') else set(); late = (datetime.date.today() - datetime.timedelta(14)).isoformat()
    for t in sorted(big.values(), key=lambda t: t['date'], reverse=True):
        if t['id'][-8:] in kn and t['date'][:10] < late: continue  # already in the public files
        f = os.path.join(DIR, 's_' + t['id'] + '.json')
        if not os.path.exists(f): json.dump([[(x.get('deck') or {}).get('name'), x.get('placing'), x.get('decklist')] for x in get(f"https://play.limitlesstcg.com/api/tournaments/{t['id']}/standings")], open(f, 'w'))
        rows = []
        for n, pl, L in json.load(open(f)):
            l = [[c['set'], str(c['number']), c['count'], c['name']] for s in ('pokemon', 'trainer') for c in (L.get(s) or [] if isinstance(L, dict) else []) if isinstance(c, dict)]; rows.append([pl or 9999, '', '', n or '', l or None])
        rows.sort(key=lambda r: r[0])
        if not rows or rows[0][0] != 1 or not rows[0][3] or sum(1 for r in rows if r[3] and r[3] != 'Other') < len(rows) * .5: continue
        E.append({'d': t['date'][:10], 'c': '', 'n': re.sub(r'\s+', ' ', t['name']).strip()[:80], 'f': 'standard', 'p': t['players'], 'id': t['id'][-8:]}); R[t['id'][-8:]] = ('', rows)
    print('Pocket tournaments in all', len(T), 'kept', len(E))
else:
    E = json.load(open(os.path.join(DIR, 'events.json'))); R = {}
    for e in E:
        p = os.path.join(DIR, f"e{e['id']}.json")
        if os.path.exists(p): o = json.load(open(p)); R[e['id']] = (o['fmt'], o['rows'])
    PT = json.loads(subprocess.run(['curl', '-sSfL', 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/sets/en.json'], capture_output=True, text=True).stdout); PIC = {}
    for s in PT:
        if s.get('ptcgoCode'): PIC.setdefault(s['ptcgoCode'], s['id'])
    PIC['SP'] = 'swshp'
SZ = 20 if PK else 60; dk = {}; ev = []; S = collections.defaultdict(lambda: {'k': {}, 'x': {}, 'ev': {}}); unk = collections.Counter(); seen = set(); bad = 0
FN = {(D['sets'][c[0]][0] + '-' + c[1]).upper(): D['f'][c[2]] for c in D['c']}; X0 = {}; TOP = collections.defaultdict(list)
def mains(name, L, x):  # the Pokemon in the deck's name, then the strongest one
    nm = ' ' + re.sub(r"[^\w' ]", ' ', (name or '').lower()) + ' '; r = []; C = [(k, (FN[k.upper()][0] if k.upper() in FN else x[k][0]), FN.get(k.upper()), n) for k, n in L]; hit = []
    for k, n, f, c in sorted(C, key=lambda z: (-len(z[1]), -z[3])):
        if f and f[1]: continue
        w = re.sub(r"[^\w' ]", ' ', re.sub(r'[ -](ex|v|vstar|vmax|gx)$', '', n.lower())).split(); p = nm.find(' ' + w[-1] + ' ')
        if p < 0 or any(q == n for _, _, q in hit): continue
        hit.append((p, k, n)); nm = nm[:p] + ' ' + '#' * len(w[-1]) + nm[p + 1 + len(w[-1]):]
    r = [k for _, k, _ in sorted(hit)][:2]
    for k, n, f, c in sorted(C, key=lambda z: -((z[2][3] or 0) * min(z[3], 2) if z[2] and not z[2][1] else 0)):
        if len(r) < 2 and f and not f[1] and k not in r: r.append(k)
    for k in r:
        if k in x: X0[k] = x[k]
    return r
def pic(s, n):
    if PK: return ''
    b = PIC.get(s, '')
    if not b: return ''
    if n[:2] == 'TG': b += 'tg'
    elif n[:2] == 'GG': b += 'gg'
    elif n[:2] == 'SV' and b == 'swsh45': b += 'sv'
    return f"!{b}/{'SWSH' + n.zfill(3) if b == 'swshp' and n.isdigit() else n}.png"
OLD = {}; OS = {}
if os.path.exists(OUT + f'majors-{G}.json'):
    O = json.load(open(OUT + f'majors-{G}.json', encoding='utf8')); have = {e['id'] for e in E if e['id'] in R}
    for e in O['ev']:
        if e[0] in have: continue
        y = e[6]; OS[y] = OS.get(y) or json.load(open(OUT + f'majors-{G}-{y}.json', encoding='utf8')); OLD[e[0]] = e; E = [x for x in E if x['id'] != e[0]] + [{'id': e[0], 'd': e[1]}]
E.sort(key=lambda e: e['d'], reverse=True); cur = season(E[0]['d'])
for e in E:
    if e['id'] in seen: continue
    if e['id'] in OLD:  # as it was, with the new numbers for decks and cards
        o = OLD[e['id']]; y = o[6]; Q = S[y]; ks = OS[y]['k']; ds = lambda n: dk.setdefault(n, len(dk)); seen.add(e['id']); out = []
        for pl, who, co, n, l in OS[y]['ev'][o[0]]:
            q = []
            for x in l.split():
                a, b = x.split('.'); k = ks[int(a)]
                if k.upper() not in KEY and k not in Q['x']: Q['x'][k] = OS[y]['x'].get(k) or [k, '']
                q.append(f"{Q['k'].setdefault(k, len(Q['k']))}.{b}")
            n2 = ds(O['dk'][n]) if n >= 0 else -1; out.append([pl, who, co, n2, ' '.join(q)])
            if n2 >= 0 and y == cur and not PK: TOP[n2].append((pl / (o[5] or 1), [o[0], pl, who]))
        for k in o[12]:
            if k in O['x']: X0[k] = O['x'][k]
        Q['ev'][o[0]] = out; ev.append(o[:8] + [ds(O['dk'][o[8]]) if o[8] >= 0 else -1] + [o[9], [[ds(O['dk'][a]), b] for a, b in o[10]], *o[11:]]); continue
    if e['id'] not in R: continue
    seen.add(e['id']); fmt, rows = R[e['id']]; m = re.match(r'\s*(.+? - .+?) (?:Results|Pairings|Decklists|Statistics)\b', fmt or ''); y = season(e['d']); Q = S[y]; ds = lambda n: dk.setdefault(n, len(dk)); keep = (32 if y == cur else 16) if not PK else 8; out = []; cn = collections.Counter(r[3] for r in rows if r[3] and r[3] != 'Other')
    win = []
    for pl, who, co, n, L in rows[:keep]:
        l = ''
        if L:
            tot = sum(c[2] for c in L)
            if tot != SZ: bad += 1
            q = collections.Counter()
            for s, nr, c, name in L:
                k = KEY.get(f'{s}-{nr}'.upper()) or KEY.get(f"{s}-{nr.lstrip('0')}".upper())
                if not k:
                    k = f'{s}-{nr}'; unk[s] += 1
                    if k not in Q['x']: Q['x'][k] = [name, pic(s, nr)]
                q[Q['k'].setdefault(k, len(Q['k']))] += c
            if not out: win = mains(n, [(list(Q['k'])[a], b) for a, b in q.items()], Q['x'])
            l = ' '.join(f'{a}.{b}' for a, b in q.items())
        if n and y == cur and not PK: TOP[ds(n)].append((pl / int(e['p'] or 1), [e['id'], pl, who]))
        out.append([pl, who, co, ds(n) if n else -1, l])
    if not out: continue
    Q['ev'][e['id']] = out; w = out[0]; ev.append([e['id'], e['d'], e['c'], e['n'], {'standard': 0, 'standard-jp': 1}.get(e['f'], 2), int(e['p'] or 0), y, w[1], w[3], (m[1] if m else '').replace('&amp;', '&'), [[ds(n), c] for n, c in cn.most_common(8)], sum(cn.values()), win])
# decks at official tournaments in the current card pool
now = None
if not PK:
    st = next(e[9] for e in ev if e[4] == 0 and e[9]); new = st.split(' - ')[1]; C = [e for e in ev if e[4] == 0 and (e[9].endswith(' - ' + new))]
    C = [e for e in C if e[0] in R]
    if sum(e[11] for e in C) < 800: C = [e for e in ev if e[4] == 0 and e[6] == cur and e[0] in R]; new = ''
    al = collections.Counter(); t8 = collections.Counter(); w1 = collections.Counter()
    for e in C:
        for r in R[e[0]][1]:
            if r[3] and r[3] != 'Other': al[r[3]] += 1; t8[r[3]] += r[0] <= 8; w1[r[3]] += r[0] == 1
    now = {'from': min(e[1] for e in C), 'set': new, 'tours': len(C), 'n': sum(al.values()), 'd': [[dk.setdefault(n, len(dk)), c, t8[n], w1[n]] for n, c in al.most_common(40)]}
J = lambda o, f: (json.dump(o, open(OUT + f, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')), print(f, os.path.getsize(OUT + f) // 1024, 'KB'))
J({'date': today, 'dk': list(dk), 'ev': ev, 'now': now, 'x': X0, 'top': {k: [x for _, x in sorted(v)[:5]] for k, v in TOP.items()}}, f'majors-{G}.json')
for y, Q in S.items(): J({'k': list(Q['k']), 'x': Q['x'], 'ev': Q['ev']}, f'majors-{G}-{y}.json')
print(len(ev), 'events', 'without data:', [e['n'] for e in E if e['id'] not in seen][:5], '| lists with a wrong number of cards', bad, '| cards not in the card file', unk.most_common(12)); print(now and [(list(dk)[a], b, c, d) for a, b, c, d in now['d'][:8]], now and {k: v for k, v in now.items() if k != 'd'})
