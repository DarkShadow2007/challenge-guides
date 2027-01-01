# Living Pokédex (`public/dex/`)

- `node tools/dex/dex.js`: builds `dex.json` (every way to get each Pokémon in each main game), `pics.json` and the names per language (`n-*.json`) from `public/main/`. Run it after the main games' data changed. It stops with an error if a Pokémon has no way at all. The list of gifts and events that the main games' data doesn't have (Mew, Jirachi, Diancie, …) is in the script, with where each one is from.
- `node tools/dex/i18n.js`: texts from `i18n.txt` (nine languages) to `i18n-dex.js`. Korean and Chinese: `tools/lang/texts/dex.txt`, then `node tools/lang/build.js`.
- Everything the reader ticks stays on the device (`dx:` keys); the backup code starts with `DEX1-`.

`public/dex/hunt.js` is the shiny counter (`#hunt`). Its odds and counting live in `hunt-core.js` (`HUNTC`, also used by Live in the Android app), typed in by hand from the sources named at the top of that file; what no source gives exactly is marked with `e: 1` and shown with ≈.
