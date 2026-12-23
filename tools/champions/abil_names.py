#!/usr/bin/env python3
"""Ability descriptions for pt, pt-PT and fil (our own translation of the games' English texts), from abil_pt_fil.txt into public/bb2/names-*.json ("ad")."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); P = H + '/../../public/'
T = {}
for l in open(H + '/abil_pt_fil.txt', encoding='utf8'):
    a = l.rstrip('\n').split('|')
    T[a[0]] = T[a[1][1:]] if a[1].startswith('=') else a[1:]
PT = [('contato', 'contacto'), ('Contato', 'Contacto'), ('gênero', 'género'), ('próprio time', 'própria equipa'), ('do time', 'da equipa'), ('oponente', 'adversário'), ('se transforma conforme', 'transforma-se conforme'), ('nocauteado', 'derrotado'), ('nocauteou', 'derrotou'), ('nocautear', 'derrotar'), ('Um nocaute revela', 'Uma vitória sobre um Pokémon revela'), ('Nocautes aumentam', 'Derrotar Pokémon aumenta'), ('estiver chovendo', 'estiver a chover'), ('um atributo e reduz outro', 'um atributo e baixa outro'), ('acertos críticos', 'golpes críticos'), ('Acertos críticos', 'Golpes críticos'), ('acerto crítico', 'golpe crítico'), ('viram do tipo', 'passam a ser do tipo'), ('Dá prioridade', 'Dá prioridade')]
def pt(s):
    for a, b in PT: s = s.replace(a, b)
    return s
names = {v[0] for g in ('bb2', 'champions') for v in json.load(open(P + g + '/data.json', encoding='utf8'))['abilities'].values()}
miss = [n for n in names if n not in T]; print(len(T), 'abilities, missing:', miss, 'unknown:', [n for n in T if n not in names]); assert not miss
for lang, f in (('pt', lambda t: t[0].replace('HP', 'PS')), ('pt-PT', lambda t: pt(t[0]).replace('HP', 'PS')), ('fil', lambda t: t[1])):
    p = P + f'bb2/names-{lang}.json'; raw = open(p, encoding='utf8').read(); N = json.loads(raw); N['ad'] = {n: f(t) for n, t in T.items()}
    open(p, 'w', encoding='utf8').write(json.dumps(N, ensure_ascii=False, separators=(',', ':')) + ('\n' if raw.endswith('\n') else ''))
