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
- pokemondb.net and www.serebii.net: places of TMs, evolution items, held items and Mega Stones
- github.com/kwsch/PKHeX: wild Pokémon, gifts and trades of Brilliant Diamond/Shining Pearl and Scarlet/Violet, place names

- www.serebii.net: big battles of games nuzlocke.data doesn't have (`story/<id>.json`, made with `teams_sb.py` from saved pages; `story/<id>.js` puts them in story order)

- The two Legends games: `legends.js` reads `story/pla*.json` and `story/za*.json` (wild Pokémon, moves, TMs, Mega Stones, side missions, evolution methods; from www.serebii.net), `story/pla.js` and `story/za.js` are their battles in story order

## Run (from the repo root)
```
node tools/main/convert.js all          # or a group: emerald, bw, sv …
node tools/pics.js public/main/<group> <clone of smogon/sprites>   # new group only, then convert.js again (picture size)
node tools/main/list.js
python3 tools/main/i18n.py
node tools/main/names.js                # node tools/main/names.js l de = places still in English
node tools/main/page.js                 # after a change of public/bb2/index.html
node tools/main/saves.js                # numbers inside save files -> public/main/save/g1..g5.json
```

`games.js` holds what the sources don't say: story order, from which badge a place or a method counts, names of the big battles, version differences. The badge numbers there are written by hand and not yet checked against a walkthrough. A line "places without a stage" from `convert.js` means a new place is missing there.

## Known gaps
- Places of TMs and items: `finds-tm.json` (`finds_tm.py`, pages pokemondb.net/<games>/tms) and `finds-it.json` (`finds_it.py`, pages www.serebii.net/itemdex/<item>.shtml, Mega Stones from xy/ and omegarubyalphasapphire/megaevolutions.shtml). Save the pages slowly (2 s apart). `finds.js` turns a place and its note into the point in the story; where the lists don't say in which part of a big cave a thing lies, it counts for the later visit. An evolution item without any place counts only after the story.
- Trainers' exact stats aren't known: they are estimated (marked with ~).
- Legends: Arceus and Legends: Z-A have their own battle systems, so there is no practice battle (`no.sim` in `games.js`; the engine then hides the battle tab and shows types instead of damage numbers). From which point a side mission counts in Legends: Z-A is an estimate (`SM` in `legends.js`). People there keep their English names in most languages.
- Scarlet/Violet: the DLC battles are the teams of a finished story (`story/sv-dlc.js`, `after` in `games.js`; `teams_sx.py` reads the saved pages); the lower teams for people who play the DLC early, and the battle with only Koraidon/Miraidon, aren't in.
- Where forms change (Rotom, Giratina …): `FORMAT` in `convert.js`, checked on Serebii; Deoxys' forms in Omega Ruby/Alpha Sapphire aren't in.
- Tera, Z-Moves, Dynamax: `gim.js` writes `_g` into `fx.json` (names and powers of Z-/Max Moves, Z-Crystals and who can use them), from Showdown's data; which boss powers up which Pokémon: index 11 of a boss row (Tera type, or `d` / `g` for Dynamax / Gigantamax; Serebii). `rules.gim` in `games.js` switches it on for a group, `gimAt` = first boss from which the player may Terastallize. In the engine it is the block "the power-up of a game" in `bb2/sim.js`; BB2 and Champions have no `_g`, so nothing of it runs there. Not in: Stellar Tera, Ogerpon's and Terapagos' own Tera, the exact place of a Tera Raid type change. Damage was checked against @smogon/calc (Z 500/500, Dynamax 498/500, Tera 490/500; the rest are moves that always crit or need a type).

## Ordinary trainers
- `trainers/<group>.json`: every trainer on Serebii's place pages (facts only: place, class, name, team, levels, moves), written by `python3 -I trainers_sb.py <folder>` from pages saved with `crawl_sb.py`. Only needed again for a new game.
- `route.js` (called by `convert.js`) puts them into `world-<version>.json`: place names (`PL` = the ones with another name), one spelling per class (`CL`), before which big battle (place and level), rematches as further teams. Big battles, facilities with changing teams (Battle Tower & co.) and stadium matches in Nimbasa City are left out. Moves not listed there = the last four by level.
- New classes need a line in `[cl]` of `names.txt` and `tools/lang/names.txt`: `node names.js cl de` lists what is missing (also run it after a new game, and `node trainers.js` for the pictures of the classes: `c` in `public/main/trainers.js`).
- Known gaps: Lumiose City in X and Y (its old page is gone), Legends: Arceus (big battles only), Blueberry Academy.

## Prize money
`prize.js` (called by `convert.js`; `node tools/main/prize.js` alone fills the finished files and lists classes without a number) writes `pz`, one amount per team, into the world files: class number × a factor per generation × level of the last Pokémon. The class numbers come from the public disassemblies (github.com/pret). Covered: Red to HeartGold/SoulSilver without Diamond and Pearl. For the others there is no public source yet, so nothing is shown and nothing is guessed. The "Most money" list (`tMoneyH` in `bb2/world.js`) shows up by itself where there are amounts.

## Trainer pictures
`node tools/main/trainers.js`: which picture of play.pokemonshowdown.com/sprites/trainers belongs to which big battle -> `public/main/trainers.js` (names, artists and where the figure stands in the picture; no pictures in the repo). Run it after new games or battles; it lists battles without a picture. Rules of that collection: unedited, and name the artist.
