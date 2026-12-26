# names.py [pokeapi csv folder]: the name of every Pokémon in all languages -> public/names.json, for the search in every guide (public/names.js). Run again after new Pokémon were released
#  PokeAPI (BSD-3): pokemon_species_names.csv. One line per Pokémon: English name -> the other names that differ from it, "|" between them (German, French, Spanish, Italian, Japanese, its romaji, Korean, Chinese)
import csv, json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1] if len(sys.argv) > 1 else '/home/user/pokeapi/pokeapi/data/v2/csv'
L = ['6', '5', '7', '8', '1', '11', '2', '3', '4', '12']; N = {}
for r in csv.DictReader(open(D + '/pokemon_species_names.csv', encoding='utf8')): N.setdefault(int(r['pokemon_species_id']), {})[r['local_language_id']] = r['name'].strip()
O = {}
for i in sorted(N):
    n = N[i]; en = n.get('9')
    if en: O[en] = '|'.join(dict.fromkeys(x for l in L for x in [n.get(l)] if x and x.lower() != en.lower()))
F = os.path.join(H, '../public/names.json'); json.dump(O, open(F, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(O), 'Pokémon,', os.path.getsize(F) // 1024, 'KB;', sum(1 for v in O.values() if v.count('|') < 5), 'with few names')
