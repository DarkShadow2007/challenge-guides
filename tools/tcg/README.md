# Card guide data (`public/tcg/`)

Two games in one page: the real card game (`real`) and TCG Pocket (`pocket`). Page: `index.html`, `tcg.js`, texts and news `i18n-tcg.js` (each key: en, de, fr, es, it, pt, pt-PT, fil, ja).

- `python3 cards.py [cache dir]` → `real.json`, `pocket.json`, `names-*.json`. Run when a new set is out (about 15 s; use a new cache dir then). Real cards from api.tcgdex.net (Scarlet & Violet onwards), missing pictures and trainer texts from the Pokémon TCG API data; Pocket from the npm packages `pokemon-tcg-pocket-cards` and `pokemon-tcg-pocket-database` (names, pull rates).
- `python3 meta.py real [cache dir]` and `python3 meta.py pocket [cache dir]` → `meta-*.json`: decks, usual list, winning lists, matchups from online tournaments on play.limitlesstcg.com. Only since the newest set and at most 21 days back. The first run takes minutes, later runs only load new tournaments. No player names are stored.

Pictures are not copied into the site: they load from assets.tcgdex.net, images.pokemontcg.io and raw.githubusercontent.com (PocketDecks). A card without a picture shows as a plain card.

Things to know: a card's version is `SET-number`; versions with the same name, HP, attacks and ability share one entry in `f`, so owning any version counts. Pocket decks "A B" and "B A" are one deck. There are no pull rates yet for the C sets, so the pack advice only counts cards there. The draw chance formula was checked against simulated hands.
