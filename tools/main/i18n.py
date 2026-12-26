# Texts of the main games guide: i18n.txt (key|en|de|fr|es|it|pt|pt-PT|fil|ja) -> public/main/i18n-main.js.
# They replace the Boundless Black 2 wording under the same key; {game} = the game's name.
# key~sim, key~it = the wording for games without practice battles / without held items (GAME.no.sim, GAME.no.it).
import json, os
D = os.path.dirname(os.path.abspath(__file__)); L = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja']; T = {l: {} for l in L}
for n, x in enumerate(open(D + '/i18n.txt', encoding='utf8'), 1):
    x = x.rstrip('\n')
    if not x: continue
    p = x.split('|'); assert len(p) == 10, (n, p[0], len(p))
    for l, v in zip(L, p[1:]): assert v, (n, l); T[l][p[0]] = v
o = """/* Texts of the main games guide, written by tools/main/i18n.py */
/* puts texts into I18N with the game's own name and rules (also for lang/main-*.js) */
window.mgTexts = T => { for (const l in T) { for (const k in T[l]) { const i = k.indexOf('~'); if (i < 0) continue; if (window.GAME && (window.GAME.no || {})[k.slice(i + 1)]) T[l][k.slice(0, i)] = T[l][k]; delete T[l][k]; } const N = window.GAME ? mgFull(window.GAME.pack.id, l) : ''; for (const k in T[l]) T[l][k] = T[l][k].split('{game}').join(N).split('{shiny}').join(window.GAME && window.GAME.gen < 6 ? '1 / 8192' : '1 / 4096'); Object.assign(window.I18N[l] = window.I18N[l] || {}, T[l]); } };
mgTexts(""" + json.dumps(T, ensure_ascii=False, separators=(',', ':')).replace('"},"', '"},\n"') + """);
if (window.GAME) document.title = window.GAME.name + ' · Challenge Guides';
"""
open(D + '/../../public/main/i18n-main.js', 'w', encoding='utf8').write(o); print(len(T['en']), 'texts')
