# BB2 tools

Run from the repo root with the site served locally: `(cd public && python3 -m http.server 8765 &)`.

- `trainer_pics.py`: trainer pictures from the hack's docs site into `world.json` / `data.json`.
- `../pics.js`: which online picture shows which Pokémon (`pics.json`). Run it after a data update that adds Pokémon or items, and to refresh the collection's version; its output lists guesses to look at by eye.
- `tested_check.js`: rechecks `public/bb2/tested.json` (the simulator-tested team per boss) with the current simulator and data.
  It re-measures every tested team and the guide's own team (with its best lead), re-optimizes entries that got
  more than 10 points worse or win less than 90% (with every role of every Pokémon available by then), and refreshes
  their tips. Run it after any data update (new hack version) or simulator/AI change. `--dry` only reports. The bosses are split over one browser per CPU core.
- `weights.py <pokedex.ts>`: Pokémon weights (`_w` in `fx.json`, for Low Kick, Heavy Slam and co.) from Showdown's pokedex; fills in new Pokémon after a data update (`--check` only reports).
- `tested_deep.js [sec per boss=45] [sec per start of a weak boss=360] [keys like 52:0,4:1]`: long search for better tested teams, about 200 times as many battles as `tested_check.js` uses. Tries every obtainable Pokémon in every slot (four roles each, no legendaries), then items, natures, EVs, abilities and moves, then leads; bosses under 99.5% get three separate starts. A new team only counts if it is clearly better in 2000 fresh battles. `TD_CORES`, `TD_LOG=<file>`; with 45/180 on 3 cores about an hour. Run `tested_check.js` afterwards.
  - Afterwards `TD_STY=fast node tools/bb2/tested_deep.js 30` looks for a second team per boss that wins as often in fewer turns (`e.f`, shown when the player picks "Risky"), and writes turns per win and HP left (`tn`, `h`) for both. `tested_check.js` re-measures the fast teams too and drops one that wins clearly less than the safe one.
- `tested_how.js [battles]`: recomputes the "How to play it" tips for every tested team (default 60 battles each). About 10 seconds.
- `ai_mistakes.js bb2|champ|<main game id like firered> [s|d|t|-] [battles]`: counts the battle AI's wasted moves per 1000 actions (BB2 tested teams or the Champions meta teams), by move. Use it to find the next AI improvement and to check one. About 30 seconds.
- Worker pool: hints and test battles run in up to 6 web workers built from `window.SIM` itself, so page and workers are always the same version; results are identical to the page's (seeded). Without workers or with fewer than 3 cores the page plays them.
- Neural network (`NETB` in `sim.js`, AI bit 2048): trained with `tools/champions/people/` (README there), `bd` = against the hack's bosses (doubles only: no gain in singles).
- `ai_ab.js bb2|champ [battles] [fmt] [pairs] [dsw]`: A/B test of battle AI versions (the `AIV` bits in `sim.js`, one per side) on the same seeds: the player's win rate per pair. Turn a bit on for one side only: a real improvement raises that side's wins. About 5 minutes.

- `rules_check.js`, `rare_check.js bb2|champions`: exact checks of battle rules and rarer effects; run after changing `sim.js`, every line should start with "ok".
- AI bit 1024 (`think` in `sim.js`): plans two turns ahead in real battles. On for both sides in Champions, only for your side (auto-play) in BB2, off in test battles because it is slow (`_test.setPLN({all:1})` turns it on for A/B tests).
- `i18n_ws.py`: texts of "Fix my weak spot" (`WSO`, `wsRun` in `sim.js`) in all languages, written into `i18n-battle.js`.
- `clean_changes.py [--check]`: tidies the "changed in vX" labels of trainers (no-op changes, moves stored by name). Run after a hack update adds new labels.
- `enc_merge.py <docs/index.html of the hack> [--check]`: merges repeated rows of the "Where to catch" lists (`data.json` → `enc`): same Pokémon twice in one table = odds added up, several floors = one row with a range. Run after `enc` was rebuilt from a new version; every row must be found in the docs.
- Forms that only exist in battle are tagged `Battle form` (index 7 of a Pokémon in `data.json`): they are never suggested, adding one adds the normal form, and the Pokédex says what triggers them (`frmTx` in `engine/ui.js`).
- Suggested sets (`genSet` in `engine/sets.js`): before changing a rule, measure it with the guide's own teams against the hardest bosses (lowest `base` in `tested.json`), not by feel. Example: walls with Rest looked fine but won 77%, a second attack instead 83%; Rest with a Lum Berry was the worst.

## Player reports (👎 button)
`replay_turn.js report.txt [n]`: rebuilds the exact turn from the code in a player's report (both guides), checks that it matches, and plays every option of that turn n times. Several reports in one file are fine. "Rebuilt DIFFERENTLY" means that the rules changed since the report, or that the pasted code is incomplete.
- Suggested sets in doubles, measured December 2026 with the guide's own teams against every boss as a double battle: 97% on average, and 100% in all battles of the hack that really are 2-on-2. On the 29 bosses below 100%, none of six other rules won clearly more (88.2% now): a second attack for supports before more support moves +0.4 ±0.7, Focus Sash for frail attackers -0.1 ±3.0, supports without Protect -0.1 ±2.0, coverage picked with the doubles weights -1.1 ±1.9, attackers without Protect -1.2 ±2.4, attackers with a set-up move -3.5 ±3.9.
- "Your team against the next bosses" (`nbRun` in `engine/team.js`, `bossVs` in `sim.js`): the team on screen at each boss's level cap, evolved where only levels are needed. All leads first, the best three again, then fresh battles for the number shown. Swaps for one boss are "Fix my weak spot" (`wsRun`), which only offers Pokémon obtainable by then.
- Boss order after a data update: the Rival in Undella Town has two fights with the same place name (trainers 378-380 at Lv 45 before Drayden, 693-695 at Lv 72 after the League). They are two entries in `data.json` `bosses` and `world.json`; new bosses go at the END of `bosses`, because ticks and `tested.json` use the boss number.
