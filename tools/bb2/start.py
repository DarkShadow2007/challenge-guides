# Texts of the start pages and other parts all guides share: tools/bb2/start.txt (key|en|de|fr|es|it|pt|pt-PT|fil|ja) -> public/bb2/i18n-start.js
# Run from the repo root: python3 tools/bb2/start.py
import json, re
L = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja']; T = {l: {} for l in L}
for r in open('tools/bb2/start.txt').read().strip().split('\n'):
    a = r.split('|'); assert len(a) == 10, a[0]; assert a[0] not in T['en'], 'twice: ' + a[0]; assert all(a), 'empty: ' + a[0]
    for l, x in zip(L, a[1:]):
        assert sorted(re.findall(r'\{\d\}', x)) == sorted(re.findall(r'\{\d\}', a[1])), (a[0], l); T[l][a[0]] = x
open('public/bb2/i18n-start.js', 'w').write("/* Start page, sub pages and tabs: texts all guides share. Written by tools/bb2/start.py from start.txt (look: look.css) */\nwindow.I18N = window.I18N || {};\n" + ''.join(f"Object.assign(window.I18N[{json.dumps(l)}] = window.I18N[{json.dumps(l)}] || {{}}, {json.dumps(T[l], ensure_ascii=False)});\n" for l in L) + "/* French: no line break before ? ! : ; (nbsp), for every text of both guides (this file is loaded last) */\n(F => { for (const k in F) if (typeof F[k] === 'string') F[k] = F[k].replace(/ (?=[?!:;»](?:\\s|$))/g, '\\u00a0'); })(window.I18N.fr);\n")
print(len(T['en']), 'texts')
