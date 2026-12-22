# Champions guide data tools

Scripts that build `public/champions/` data. Node + Python, run from this folder.

1. `convert.js`: data.json + fx.json from a Pokémon Showdown checkout (`data/` and `config/`), `PS=<checkout> PSC=<commit> node convert.js ../../public/champions`
2. `sets.js`: recommended sets and team styles, `PS=<checkout> node sets.js ../../public/champions`
3. `usage.js` (monthly): usage sets, most-used teams and shared teams. Download into a folder (e.g. `dl/`), named `stats_<file>` / `teams_<file>`:
   - `https://raw.githubusercontent.com/pkmn/smogon/main/data/stats/gen9championsvgc2026.json`
   - `.../data/stats/gen9championsbattlestadiumsingles.json`
   - `.../data/teams/gen9championsvgc2026regmc.json` and `.../data/teams/gen9championsou.json`
   then `UDATE=YYYY-MM-DD node usage.js ../../public/champions dl` (after `sets.js`; it can also run alone, it replaces the old usage data). If a new regulation renames the files, list `data/stats` and `data/teams` in pkmn/smogon and use the current Champions ones (update the names in `usage.js`).
4. `python3 i18n_champ.py`: writes `public/champions/i18n-champ.js` (text in `i18n_champ.py`, `i18n_champ2.py`, `i18n_champ3.py`, `i18n_champ4.py`, `i18n_champ5.py`, `i18n_champ6.py`, `i18n_champ7.py`, `i18n_champ8.py`, `i18n_champ9.py`, `i18n_champ10.py`, `i18n_champ11.py`, `i18n_champ12.py`, `i18n_champ13.py`, `i18n_champ14.py`, `i18n_champ15.py`, `i18n_champ16.py`, `i18n_champ17.py`, `i18n_champ18.py`, `i18n_champ19.py`, `i18n_champ20.py`, `i18n_champ21.py`, `i18n_champ22.py`, `i18n_champ23.py`, `i18n_champ24.py`, `i18n_champ25.py`, `i18n_champ26.py`, `i18n_champ27.py`, `i18n_champ28.py`, `i18n_champ29.py`).
5. `totm.js` (monthly, after `usage.js`): team of the month. Serve `public/` (`cd ../../public && python3 -m http.server 8765 &`), then `node totm.js` from this folder (100 battles each way by default; about 3 minutes). It plays every meta team (most used + shared) against every other one in the page's own simulator and writes the top 3 teams per format, ties (broken by head-to-head when possible), a head-to-head of the top 3 and "how to play it" tips to `public/champions/totm.json`. The page only shows it when its `src` date matches the usage data, so rerun it after each usage refresh.
