# Data and checks for the Pokémon GO guide (`public/go/`)

Everything in `public/go/` that is data (`data.json`, `l/*.json`, `names-*.json`, `pics.json`, `live.json`, `i18n-go.js`) is written by these scripts. Written by hand: `index.html`, `go.js` (frame, start, rankings, Pokémon page, IV check), `go-team.js`, `go-battle.js`, `go-raid.js`, `sim.js` (battle rules), `ai.js` (computer player and hint), `team.js` (team search).

Power-up prices (Stardust, Candy, Candy XL, factors for Shadow, Purified and Lucky, second Charged Attack) come from the game master too: `up` in `data.json`, shown by `public/go/go-up.js`. `convert.js` stops if their shape changes.

## Refresh (weekly, or after a new season or a balance change of attacks)

**In one go:** `node tools/go/refresh.js <scratch folder>` (about 2 minutes) downloads everything, writes the data, checks it and says what changed. The weekly scheduled task for all guides runs it. The last line starts with `DONE`, `NOTHING NEW` or `STOPPED` (then every old file is back). In a cloud session where the clone of a public repository is refused, call `add_repo` with access `read` for `pvpoke/pvpoke` and `smogon/sprites` first. By hand, step by step:

Saved teams on the players' phones hold positions in the lists of Pokémon and attacks, so `convert.js` never moves an entry: new ones go to the end, and what is gone stays, marked as not in the game.

1. Clones: `pvpoke/pvpoke` and `PokeMiners/game_masters`. For the names also the game's text files from `PokeMiners/pogo_assets` (`Texts/Latest APK/JSON/i18n_<language>.json`), saved as `english.json`, `german.json`, `french.json`, `spanish.json`, `italian.json`, `brazilianportuguese.json`, `japanese.json` in one folder.
2. `node tools/go/convert.js <pvpoke> <game_masters> <texts>` writes `data.json`, one file per league and the names.
3. `node tools/pics.js public/go <smogon/sprites clone>` writes `pics.json`.
4. `node tools/go/live.js` saves the current raid bosses and Team GO Rocket line-ups as the copy for offline use. The page itself loads the newest list on every visit.
5. `node tools/go/check.js <pvpoke> 300 1500` (also `2500` and `10000`): the same battles in PvPoke and here must end the same. Only perfect ties in the Attack value differ: there the game decides by chance.

New or changed texts: `tools/go/i18n.txt` (nine languages per line), then `node tools/go/i18n.js`.

`node tools/go/ab.js 1 60 48 6 0` measures the hint after a change of `ai.js`. The numbers in the rules of thumb (`KN`) come from `node tools/go/tune.js 80 great,ultra,master` (battles rules against rules; 58-60% against the hand-written ones, `KO`). The hint and the hard computer expect both kinds of player, half of the tries each: against the tuned computer 77.5% instead of 70.8%, against the old one 81% as before (400 battles each; expecting only the tuned kind was worse there: 68%). Spending more tries on the closest choices gave nothing.

## Where the numbers come from

- Battle values, rankings, matchups and usage of attacks: [PvPoke](https://github.com/pvpoke/pvpoke), MIT License, © 2019 pvpoke.
- Raid values of attacks, type chart, weather: the game master ([PokeMiners](https://github.com/PokeMiners/game_masters)).
- Raid bosses and Team GO Rocket: [LeekDuck.com](https://leekduck.com/), collected by [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck). Conditions: no paywall, no ads, credit to both. Keep the credit line (`credGo`).
- Raid counters are an estimate: attacker at level 40 with 15/15/15, average over the boss's attacks, sorted by damage per second and staying power. 
- Boss HP, time limit and boss level per raid level (for "How many people?"): the open raid calculator [DialgaDex](https://github.com/mgrann03/dialgadex) (`scripts/pokemon_utils.js`, `scripts/calc.js`; read on 2026-12-25). Only the numbers are used, not its code. Primal and Elite Raids show no number of people. Stronger enraged Shadow bosses: [pokemongo.com](https://pokemongo.com/news/shadow-raids).
- "Worth powering up" on the raid page: your own Pokémon ranked against today's big bosses, plus the best 15 per type (against a boss weak to just that type). Stardust prices (`sd` in `data.json`) come from the game master.
- Names of cups are only in English.

## Battle rules in `sim.js`

Turns of 0.5 seconds, two shields, 45 seconds until the next switch, a charged attack takes 10 seconds off that clock, Shadow Pokémon hit 20% harder and take 20% more, stat changes up to ±4, special forms (Aegislash, Mimikyu, Morpeko, Cramorant, Minior), third charged attack of Mega Evolutions. Fast attacks land when their turns are over. The attack in the shield question stays unknown, like in the game.
