# Champions guide data tools

Scripts that build `public/champions/` data. Node + Python, run from this folder.

1. `convert.js`: data.json + fx.json from a Pokémon Showdown checkout (`data/` and `config/`), `PS=<checkout> PSC=<commit> node convert.js ../../public/champions`
2. `sets.js`: recommended sets and team styles, `PS=<checkout> node sets.js ../../public/champions`
3. `usage.js` (monthly): usage sets, most-used teams and shared teams. Download into a folder (e.g. `dl/`), named `stats_<file>` / `teams_<file>`:
   - `https://raw.githubusercontent.com/pkmn/smogon/main/data/stats/gen9championsvgc2026.json`
   - `.../data/stats/gen9championsbattlestadiumsingles.json`
   - `.../data/teams/gen9championsvgc2026regmc.json` and `.../data/teams/gen9championsou.json`
   then `UDATE=YYYY-MM-DD node usage.js ../../public/champions dl` (after `sets.js`; it can also run alone, it replaces the old usage data). If a new regulation renames the files, list `data/stats` and `data/teams` in pkmn/smogon and use the current Champions ones (update the names in `usage.js`).
4. `python3 i18n_champ.py`: writes `public/champions/i18n-champ.js` (text in `i18n_champ.py`, `i18n_champ2.py`, `i18n_champ3.py`, `i18n_champ4.py`, `i18n_champ5.py`, `i18n_champ6.py`, `i18n_champ7.py`, `i18n_champ8.py`).
