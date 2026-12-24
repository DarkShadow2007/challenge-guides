# Card guide data (`public/tcg/`)

Two games in one page: the real card game (`real`) and TCG Pocket (`pocket`). Page: `index.html`, `tcg.js`, texts and news `i18n-tcg.js` (each key: en, de, fr, es, it, pt, pt-PT, fil, ja).

- `python3 cards.py [cache dir]` → `real.json`, `pocket.json`, `names-*.json`. Run when a new set is out (about 15 s; use a new cache dir then). Real cards from api.tcgdex.net (Scarlet & Violet onwards), missing pictures and trainer texts from the Pokémon TCG API data; Pocket from the npm packages `pokemon-tcg-pocket-cards` and `pokemon-tcg-pocket-database` (names, pull rates).
- `python3 meta.py real [cache dir]` and `python3 meta.py pocket [cache dir]` → `meta-*.json`: decks, usual list, winning lists, matchups from online tournaments on play.limitlesstcg.com. Only since the newest set and at most 21 days back. The first run takes minutes, later runs only load new tournaments. No player names are stored.

- `python3 refresh.py [folder]` does the whole weekly update (cards, decks, trends, tournaments), checks it and puts the old files back if something is odd. A scheduled task runs it every week.
- `trend-*.json` (from `meta.py`): how many played each deck, week by week. The page compares the last 7 days with up to 2 weeks before.
- `python3 majors_get.py <folder> [new]`, then `python3 majors.py <folder>` → `majors-real.json` (all official tournaments since April 2023 from limitlesstcg.com: winner, decks) and `majors-real-<season>.json` (lists: top 32 of this season, top 16 before). `python3 majors.py pocket [folder]` → the biggest Pocket community tournaments (top 8, no player names; there is no official Pocket championship). Tournaments that are not in the folder keep their old entry.

## Battles

- `public/tcg/pocket-sim.js`: rules, card effects, AI. Effects are read from the English card texts by the tables `AT` (attacks), `AB` (abilities), `TR` (trainers); a card with a text that isn't understood completely gets `why` and can't be played in battles. For a new set: run `sim_test.js`, look at the decks that can't be played, add their texts.
- The quick AI scores every action (`sc`). `think` tries every action and plays the rest of the game many times with the quick AI, mixing what the player can't see. `tcg-play.js` is the board for both games.
- `node sim_test.js [games]`: known cards, random games with checks after every action, win rates next to the real ones. `node sim_rules.js`: fixed rule situations. `node sim_calib.js`: is the shown win chance honest?
- `node sim_cards.js`: random Pocket decks with every understood card.
- `public/tcg/real-sim.js`: the same for the real cards. Every choice on a card is a step of its own (`S.pend`: `pick`, `tgt`, `yn`), answered with `pk`/`tg`/`yn`/`no`. `card(f).why` lists the texts that aren't understood; such cards can be played, but those texts do nothing.
- `node real_rules.js`: fixed rule situations. `node real_cards.js [seconds] [part/parts, from 0/2]`: random decks with every understood card, the number of cards must stay 120. `node real_calib.js [seconds]`: is the shown win chance honest?
- `public/tcg/sim-worker.js` and `sim-work.js`: the helpers in the background. `public/tcg/tcg-coach.js`: battle review (every own decision played through again, the biggest differences confirmed with new battles), deck test and card swaps. Swaps only use cards that real lists of the deck play, because the quick AI plays some cards badly.
- `node sim_bias.js [seconds]` → `ai.json`: how well the quick AI plays each top deck compared with people (`b`), how much its matchups count (`k`), the matchups (`l`) and how far off it is (`e`). Run after every deck update (`refresh.py` does).
- `node learn_play.js [minutes] [rounds] [on]` → `play.json`: the quick AI learns how to play each top deck of the real cards. Every game changes its habits a little at random (how much a card is wanted, who gets Energy, who is Active, what is played); what wins more is kept. `on` goes on from the last file (`refresh.py` does that for 6 minutes). A deck uses the habits of the closest top deck (60% same cards). Run `sim_bias.js` afterwards.
- `public/tcg/tcg-mine.js`: best deck from the own cards (`fill` puts owned cards in the gaps, then test battles), warning for a falling deck, battle record (`bl`, `rec`) and repeated mistakes (`mis`) in the browser's storage.
- `python3 stages.py` repairs the card data: removes HTML from texts and fills evolution stages that the source lacks (`stages.json`, looked up on limitlesstcg.com with `stages.py fetch`); `cards.py` runs both.

Pictures are not copied into the site: they load from assets.tcgdex.net, images.pokemontcg.io and raw.githubusercontent.com (PocketDecks). A card without a picture shows as a plain card.

Things to know: a card's version is `SET-number`; versions with the same name, HP, attacks and ability share one entry in `f`, so owning any version counts. Pocket decks "A B" and "B A" are one deck. There are no pull rates yet for the C sets, so the pack advice only counts cards there. The draw chance formula was checked against simulated hands.
