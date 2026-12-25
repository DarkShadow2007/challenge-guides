"""python3 -I tools/main/teams_sb.py <page.html>… : big battles from saved Serebii pages (gyms, elitefour, rival, teamrocket …)
-> JSON on stdout {page: [{sec, loc, who, note, team: [{n, lv, mv, it, ab, nat, tera}]}]}; note = text right after the team (version, starter choice)"""
import re, html, sys, json, os
def text(f):
    s = open(f, 'rb').read(); s = s.decode('utf8', 'replace') if 'é'.encode() in s and s.count('é'.encode()) >= s.count(b'\xe9') else s.decode('cp1252', 'replace')
    s = s.replace('Ã©', 'é')
    s = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S); s = re.sub(r'<img[^>]*?/type/(?:icon/)?(?:tera/)?([a-z]+)\.\w+[^>]*>', '', s)
    return [x for x in (re.sub(r'\s+', ' ', html.unescape(y)).strip() for y in re.split(r'<[^>]+>', s)) if x]
KEYS = {'Attacks': 'mv', 'Hold Item': 'it', 'Ability': 'ab', 'Nature': 'nat', 'Tera Type': 'tera', 'Type': 'ty', 'Held Item': 'it'}
def parse(f):
    T = text(f); out = []; sec = loc = ''; i = 0
    lev = lambda x: re.fullmatch(r'(?:Level|Lv\.?|Lv) ?(\d+)', x)
    while i < len(T):
        x = T[i]
        if T[i] == 'Location' and i + 1 < len(T):
            loc = T[i + 1].lstrip(': ').strip() or T[i + 2]; sec = T[i - 1]
        if lev(x) and not (out and i < out[-1]['_e']):
            j = i; lv = []
            while j < len(T) and lev(T[j]): lv.append(int(lev(T[j])[1])); j += 1
            n = len(lv); b = i - 1; skip = []
            while T[b] in ('Items', 'Battle Type', 'Single Battle', 'Double Battle') or b > i - 8 and T[b] != 'Battle Type' and 'Battle Type' in T[b - 7:b]: skip.append(T[b]); b -= 1
            mons = T[b - n + 1:b + 1]; who = T[b - n]; t = [{'n': m, 'lv': l} for m, l in zip(mons, lv)]; cnt = {}
            while j < len(T) - 1 and T[j] in KEYS and T[j + 1].startswith(':'):
                k = KEYS[T[j]]; j += 1; v = []
                if T[j] != ':': v.append(T[j][1:].strip())
                j += 1
                while j < len(T) and T[j] not in KEYS and len(v) < (4 if k == 'mv' else 1) and len(T[j]) < 32: v.append(T[j]); j += 1
                q = cnt.get(k, 0); cnt[k] = q + 1
                if q < n: t[q][k] = v if k == 'mv' else (v or [''])[0]
            note = T[j] if j < len(T) and len(T[j]) < 60 else ''
            out.append({'sec': sec, 'loc': loc, 'who': who, 'note': note, 'items': [s for s in skip if s not in ('Items', 'Battle Type')], 'team': t, '_e': j}); i = j; continue
        i += 1
    for o in out: del o['_e']
    return out
if __name__ == '__main__': print(json.dumps({os.path.splitext(os.path.basename(f))[0]: parse(f) for f in sys.argv[1:]}, ensure_ascii=False))
