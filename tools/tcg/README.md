# Card guide data (`public/tcg/`)

Two games in one page: the real card game (`real`) and TCG Pocket (`pocket`). Page: `index.html`, `tcg.js`, texts and news `i18n-tcg.js` (each key: en, de, fr, es, it, pt, pt-PT, fil, ja).

- `python3 cards.py [cache dir]` → `real.json`, `pocket.json`, `names-*.json`. Run when a new set is out (about 15 s; use a new cache dir then). Real cards from api.tcgdex.net (Scarlet & Violet onwards), missing pictures and trainer texts from the Pokémon TCG API data; Pocket from the npm packages `pokemon-tcg-pocket-cards` and `pokemon-tcg-pocket-database` (names, pull rates).
- `python3 meta.py real [cache dir]` and `python3 meta.py pocket [cache dir]` → `meta-*.json`: decks, usual list, winning lists, matchups from online tournaments on play.limitlesstcg.com. Only since the newest set and at most 21 days back. The first run takes minutes, later runs only load new tournaments. No player names are stored.

- `python3 refresh.py [folder]` does the whole weekly update (cards, decks, trends, tournaments), checks it and puts the old files back if something is odd. A scheduled task runs it every week.
- `trend-*.json` (from `meta.py`): how many played each deck, week by week. The page compares the last 7 days with up to 2 weeks before.
- `python3 majors_get.py <folder> [new]`, then `python3 majors.py <folder>` → `majors-real.json` (all official tournaments since April 2023 from limitlesstcg.com: winner, decks) and `majors-real-<season>.json` (lists: top 32 of this season, top 16 before). `python3 majors.py pocket [folder]` → the biggest Pocket community tournaments (top 8, no player names; there is no official Pocket championship). Tournaments that are not in the folder keep their old entry.

## Battles

- `public/tcg/pocket-sim.js`: rules, card effects, AI. Effects are read from the English card texts by the tables `AT` (attacks), `AB` (abilities), `TR` (trainers); a card with a text that isn't understood completely gets `why` and can't be played in battles. For a new set: run `sim_test.js`, look at the decks that can't be played, add their texts.
- The quick AI scores every action (`sc`). `public/tcg/sim-plan.js` (`PLAN`) is the thinking for both games: it builds a tree of moves (mine, the answer, my next turn), mixes what the player can't see for every try, and after 4 turns a small learned judge says who is ahead. `E.think` in the engines is the older way (every action, then play to the end), used when there is no judge. `tcg-play.js` is the board for both games.
- `node sim_test.js [games]`: known cards, random games with checks after every action, win rates next to the real ones. `node sim_rules.js`: fixed rule situations. `node calib.js <real|pocket> [seconds]`: is the shown win chance honest?
- `node sim_cards.js`: random Pocket decks with every understood card.
- `public/tcg/real-sim.js`: the same for the real cards. Every choice on a card is a step of its own (`S.pend`: `pick`, `tgt`, `yn`), answered with `pk`/`tg`/`yn`/`no`. `card(f).why` lists the texts that aren't understood; such cards can be played, but those texts do nothing.
- `node real_rules.js`: fixed rule situations. `node real_cards.js [seconds] [part/parts, from 0/2]`: random decks with every understood card, the number of cards must stay 120.
- `public/tcg/sim-worker.js` and `sim-work.js`: the helpers in the background. `public/tcg/tcg-coach.js`: battle review (every own decision played through again, the biggest differences confirmed with new battles), deck test and card swaps. Swaps only use cards that real lists of the deck play, because the quick AI plays some cards badly.
- `node sim_bias.js [seconds]` → `ai.json`: how well the quick AI plays each top deck compared with people (`b`), how much its matchups count (`k`), the matchups (`l`) and how far off it is (`e`). Run after every deck update (`refresh.py` does).
- `node learn_play.js <real|pocket> [minutes] [rounds] [on]` → `play.json` / `play-pocket.json`, key `d`: the quick AI learns how to play each top deck. Every game changes its habits a little at random (how much a card is wanted, who gets Energy, who is Active, what is played); what wins more is kept. For Pocket a last step throws out habits that don't win more. `on` goes on from the last file (without it everything starts at zero). A deck uses the habits of the closest top deck (60% same cards).
- `node learn_judge.js <real|pocket> [seconds]` → key `judge` of the same files: the judge of the planner. Run it after `learn_play.js`, then `sim_bias.js`.
- `node make_puzzles.js <real|pocket> [seconds] [how many]` → `puzzles-<game>.json`: "win this turn" puzzles from practice games; each is checked 14 times with other hidden cards. Card numbers in there belong to the current `real.json`/`pocket.json`, so make new ones after every card update (`refresh.py` does; the page hides puzzles that don't fit). `tcg-puz.js` shows them on the battle board, together with the player's own mistakes (`pzo`).
- `public/tcg/tcg-add.js`: adding many cards at once. The shopping list is in `tcg-mine.js` (`shop`).
- `public/tcg/tcg-mine.js`: best deck from the own cards (`fill` puts owned cards in the gaps, then test battles), warning for a falling deck, battle record (`bl`, `rec`) and repeated mistakes (`mis`) in the browser's storage.
- `python3 stages.py` repairs the card data: removes HTML from texts and fills evolution stages that the source lacks (`stages.json`, looked up on limitlesstcg.com with `stages.py fetch`); `cards.py` runs both.

Pictures are not copied into the site: they load from assets.tcgdex.net, images.pokemontcg.io and raw.githubusercontent.com (PocketDecks). A card without a picture shows as a plain card.

Things to know: a card's version is `SET-number`; versions with the same name, HP, attacks and ability share one entry in `f`, so owning any version counts. Pocket decks "A B" and "B A" are one deck. The C sets have no published rates in the data yet, so they use those of the last B set (`packs.py`). The draw chance formula was checked against simulated hands.

Page files added later: `tcg-start.js` (start page, the pages inside each bottom tab, `#<game>/play/go` = continue the running battle), `tcg-say.js` (hint sentences, arrow), `sim-work.js` `LINE` (plan for the rest of the turn). The shared look of all guides is `public/bb2/look.css`; the home menu (`public/index.html`) reads `home:last`, written by every guide.

## Pack opener

- `python3 packs.py [cache dir]` → `public/tcg/packs.json` (what is in every pack, how likely) and the chance per pack in `pocket.json`. `cards.py` runs it at the end, so new sets come by themselves. Page: `public/tcg/tcg-packs.js` (`P.packs`, `P.album`); opened cards are stored as `packs-<game>`, apart from "My cards" (`col-<game>`).
- Pocket: the game's own rates. Estimates: sets without rates in the data, promo packs (every card equally likely). First Partners: 1 card, 99.95 % / 0.05 % Mew.
- Real cards: nobody official publishes rates. `RATE` in `packs.py` = one in N packs, counted by others: mostly the TCGplayer articles "<set> Pull Rates" (about 1,000 to 8,000 packs each), also PokeBeach, PokeCompare, cardcodex.com, obsidia-tcg.store. The second text of a line lists what is only a guess. A new set gets the numbers of Pitch Black, marked as estimate, until a line is added; look for its TCGplayer article a few weeks after release.
- Pack structure (Scarlet & Violet onwards): 1 basic Energy, 4 Common, 3 Uncommon, 2 reverse holo slots (ACE SPEC, shiny, ball patterns in the first; Illustration, Special Illustration, Mega Hyper Rare in the second), 1 Rare or better. 30th Celebration has its own. God packs of real sets are left out: the numbers found differ too much.
- Real promos (SVP, MEP) aren't sold in packs, the page says so and gives a random one. Pack pictures of real sets are drawn by the page (set logo from TCGdex plus a card of the set).
