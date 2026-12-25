# Main games (`public/main/`)

One guide per version, all on the engine of the Boundless Black 2 guide. Nothing here needs a ROM; all data comes from public collections.

## Files the scripts write
- `public/main/<group>/data.json`, `fx.json`: Pokémon, moves, abilities, move effects of a group (versions with the same data, e.g. `rs` = Ruby and Sapphire)
- `public/main/<group>/<version>.json`, `world-<version>.json`: what one version has: level caps, big battles, wild Pokémon, from which point each Pokémon can be had, places in story order
- `public/main/packs.js` (settings per game), `list.js` (short list for the "Main games" page and the home menu), `names-<lang>.json` (names the shared `bb2/names-*.json` lack), `i18n-main.js`, `play/index.html`

By hand: `public/main/index.html` (list of games), `public/main/game.js` (config, news), `games.js`, `names.txt`, `i18n.txt` in this folder.

## Sources (clones next to the repo, paths in `lib.js` and `pk.js`)
- github.com/PokeAPI/pokeapi (`data/v2/csv`): learnsets per game, wild Pokémon up to Sword/Shield, names in other languages
- github.com/smogon/pokemon-showdown (`data`, `data/mods`): stats, types, moves and evolutions of each generation
- github.com/domtronn/nuzlocke.data: teams of the big battles
- github.com/kwsch/PKHeX: wild Pokémon, gifts and trades of Brilliant Diamond/Shining Pearl and Scarlet/Violet, place names

## Run (from the repo root)
```
node tools/main/convert.js all          # or a group: emerald, bw, sv …
node tools/pics.js public/main/<group> <clone of smogon/sprites>   # new group only, then convert.js again (picture size)
node tools/main/list.js
python3 tools/main/i18n.py
node tools/main/names.js                # node tools/main/names.js l de = places still in English
node tools/main/page.js                 # after a change of public/bb2/index.html
```

`games.js` holds what the sources don't say: story order, from which badge a place or a method counts, names of the big battles, version differences. The badge numbers there are written by hand and not yet checked against a walkthrough. A line "places without a stage" from `convert.js` means a new place is missing there.

## Known gaps
- Places of TMs and items aren't in yet, so sets use level-up moves only, and Pokémon that need an evolution stone or a held item count only where they can be caught.
- Trainers' exact stats aren't known: they are estimated (marked with ~).
- Not covered yet: Let's Go, Legends: Arceus, Legends: Z-A; big battles of the Scarlet/Violet DLCs and the AI professor.
