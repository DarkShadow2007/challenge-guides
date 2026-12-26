# refresh.py [folder for downloads]: the weekly update of the card guide in one go (about 17 minutes, most of it polite waiting)
#  1. is there a set the card files don't know? then cards.py (real and Pocket cards)  2. decks of the online tournaments (meta.py, both games) and official tournaments (majors.py, only new ones), biggest Pocket tournaments
#  3. checks; anything odd: all old files come back and it stops (exit code 1)
# Changes only public/tcg/*.json. The page shows the new date by itself, no news entry needed.
import json, os, sys, subprocess, glob, datetime, re, tempfile
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '../../public/tcg/'); DIR = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'tcg-refresh')); os.makedirs(DIR, exist_ok=True)
keep = {f: open(f, 'rb').read() for f in glob.glob(OUT + '*.json')}; rd = lambda f: json.load(open(OUT + f, encoding='utf8')); old = {f: rd(f) for f in ('real.json', 'pocket.json', 'meta-real.json', 'meta-pocket.json', 'majors-real.json', 'majors-pocket.json')}
def stop(m):
    for f in glob.glob(OUT + '*.json'):
        if f not in keep: os.remove(f)
    for f, b in keep.items(): open(f, 'wb').write(b)
    print('STOPPED, nothing changed: ' + m); sys.exit(1)
def run(*a):
    print('>', *a, flush=True); r = subprocess.run([sys.executable if a[0].endswith('.py') else 'node', os.path.join(H, a[0]), *a[1:]], capture_output=True, text=True); print('\n'.join(x[:300] for x in (r.stdout + r.stderr[-600:]).strip().split('\n')[-8:]), flush=True)
    if r.returncode: stop(a[0] + ' failed')
run('cards.py', os.path.join(DIR, 'cards-' + datetime.date.today().isoformat()))
# Japanese sets for the pack opener: only extra, so a problem here keeps the old file and the rest goes on
r = subprocess.run([sys.executable, os.path.join(H, 'asia.py'), DIR + '/asia'], capture_output=True, text=True); print('> asia.py', (r.stdout + r.stderr)[-400:])
try: jp = rd('asia.json'); jok = r.returncode == 0 and len(jp['c']) >= len(json.loads(keep[OUT + 'asia.json'])['c']) - 20
except Exception: jok = False
if not jok: open(OUT + 'asia.json', 'wb').write(keep[OUT + 'asia.json']); print('NOTE: asia.json kept as it was')
bg = [subprocess.Popen([sys.executable, os.path.join(H, 'meta.py'), 'real', DIR + '/meta'], stdout=open(DIR + '/real.log', 'w'), stderr=subprocess.STDOUT), subprocess.Popen([sys.executable, os.path.join(H, 'majors_get.py'), DIR + '/majors', 'new'], stdout=open(DIR + '/majors.log', 'w'), stderr=subprocess.STDOUT)]
run('meta.py', 'pocket', DIR + '/meta')
for p, n in zip(bg, ('real', 'majors')):
    p.wait(); print(open(f'{DIR}/{n}.log').read()[-500:])
    if p.returncode: stop(n + ' failed')
run('majors.py', DIR + '/majors'); run('majors.py', 'pocket', DIR + '/pocket')
bad = []; new = {f: rd(f) for f in old}; week = (datetime.date.today() - datetime.timedelta(9)).isoformat()
for g, sz, mn in (('real', 60, 1500), ('pocket', 20, 300)):
    a, b, d = old[g + '.json'], new[g + '.json'], new[f'meta-{g}.json']; K = {(b['sets'][c[0]][0] + '-' + c[1]).upper(): c[2] for c in b['c']}
    if len(b['c']) < len(a['c']): bad.append(f'{g}: fewer cards than before')
    if len({c[4] for c in b['c'][-300:]}) < 2 and g == 'real': bad.append('real: pictures missing')
    if d['n'] < mn or d['to'] < week: bad.append(f"{g}: only {d['n']} decks until {d['to']}")
    if len(d['d']) < 10: bad.append(f"{g}: only {len(d['d'])} decks shown")
    for x in d['d']:
        if sum(n for _, n in x[8]) != sz: bad.append(f'{g} {x[1]}: not a full deck')
        if any(k.upper() not in K for k, _ in x[8]) or not x[2]: bad.append(f'{g} {x[1]}: unknown card')
        if g == 'pocket' and not x[12]: bad.append(f'pocket {x[1]}: no Energy type')
for g in ('real', 'pocket'):
    a, b = old[f'majors-{g}.json'], new[f'majors-{g}.json']; A = {e[0]: e for e in a['ev']}; B = {e[0]: e for e in b['ev']}
    if set(A) - set(B): bad.append(f'majors {g}: {len(set(A) - set(B))} tournaments are gone')
    if any(not 1 <= len(rd(f'majors-{g}-{e[6]}.json')['ev'][e[0]]) for e in b['ev'][:12]): bad.append(f'majors {g}: a tournament without players')
pk = rd('packs.json')
for g, mn in (('real', 26), ('pocket', 60)):
    if len(pk[g]['p']) < mn: bad.append(f'{g}: packs are missing')
if bad: stop('; '.join(bad[:8]))
r = subprocess.run(['node', os.path.join(H, 'sim_test.js'), '15'], capture_output=True, text=True); print(r.stdout[:900])
if r.returncode or 'errors []' not in r.stdout: stop('the battle test found errors')
r = subprocess.run(['node', os.path.join(H, 'real_cards.js'), '30'], capture_output=True, text=True); print(r.stdout[:300])
if r.returncode or 'errors: 0' not in r.stdout: stop('the battle test with real cards found errors')
r = subprocess.run(['node', os.path.join(H, 'real_rules.js')], capture_output=True, text=True); print(r.stdout[-300:])
if r.returncode or ' 0 wrong' not in r.stdout: print('NOTE: check the rule tests of the real cards')
run('learn_play.js', 'real', '6', '4', 'on'); run('learn_play.js', 'pocket', '2', '4', 'on'); run('learn_judge.js', 'real'); run('learn_judge.js', 'pocket'); run('sim_bias.js', '28')
run('make_puzzles.js', 'pocket', '30'); run('make_puzzles.js', 'real', '240')
s = {g: [x[0] for x in new[f'{g}.json']['sets'] if x[0] not in {y[0] for y in old[f'{g}.json']['sets']}] for g in ('real', 'pocket')}
print('OK | new sets:', s, '| new tournaments:', [e[3] for e in new['majors-real.json']['ev'] if e[0] not in {x[0] for x in old['majors-real.json']['ev']}])
