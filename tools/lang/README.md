# Korean, Simplified and Traditional Chinese (`ko`, `zh`, `zh-TW`)

The other nine languages sit in the guides' own text files. These three have files of their own, which only their readers load: `public/lang.js` (list with flags, browser language, loader, Korean endings) and `public/lang/<part>-<language>.js`.

- **A new text**: write it for the nine languages as before, then add `key|한국어|简体中文` to `texts/<part>.txt` and run `node tools/lang/build.js`. Parts: `home` (home menu), `base` (BB2 engine, `bb2/i18n*.js`), `ch` (Champions), `start` (texts all guides share), `main` (main games, keys as in `tools/main/i18n.txt`), `go`, `tcg`. Traditional Chinese is made by OpenCC with Taiwan's words (`tw.txt` = corrections); a fourth column overrides it. The script compares the placeholders with the English text and must end with "all fine". A missing key shows in English.
- Korean endings: write both forms, `{0}은(는)`, `이(가)`, `을(를)`, `과(와)`, `(으)로`; `LX.ko` picks the right one.
- News: entries without a text in these languages are left out there (`LX.has`).
- **Names**: `node tools/lang/names.js [bb2] [main] [tcg]` → `names-<ko|zh|zh-TW>.json`, from PokéAPI's CSV files and PKHeX (folders: see `tools/main/lib.js`), people, classes and forms from `names.txt`; it lists what stays English. Run it after new Pokémon, places or trainers. `CARDS` = unpacked npm package pokemon-tcg-pocket-database for `tcg`. GO's names come from `tools/go/convert.js`. New cards get their names from `tools/tcg/cards.py` every week.
- `OCC` = folder with `node_modules/opencc-js`; without it the package is put next to the temp files.

The translations were not checked by native speakers.
