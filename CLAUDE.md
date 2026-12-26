# CLAUDE.md: Challenge Guides (Boundless Black 2)

## What this is
A guide site for the ROM hack **Pokémon Boundless Black 2** (challenge mode). It covers recommended sets, natures, abilities and teams per Pokémon, a team builder, boss and trainer info, and a battle simulator with hints and a review. The engine is meant to become the base for guides to other ROM hacks and the main-series games later.

## Where it lives
- **This repo is the main version.** The guide is in `public/bb2/`. Cloudflare Workers deploys `main` automatically to https://challenge-guides.ds27.workers.dev/bb2/.
- **When a task is done and checked, commit and push straight to `main`**, so the site updates. I'm on my phone and can't easily review branches. Sign commits as "Claude" <noreply@anthropic.com>.
- **Pokémon Champions** guide: `public/champions/` (https://challenge-guides.ds27.workers.dev/champions/). It reuses `bb2/sim.js` and the `bb2/i18n*.js` files; its own files are `champ.js` (shell), `game-champions.js` (config, battle rules, news), `i18n-champ.js`, `data.json`/`fx.json`/`sets.json` (built from Pokémon Showdown's Champions data, current regulation). The BB2 "obtainable at current progress" rule doesn't apply there; VGC/Showdown data is the point. Changes to `sim.js` must keep BB2 working (game rules go in `window.GAME.rules`). Data scripts are in `tools/champions/` (see its README); usage stats and meta teams come from github.com/pkmn/smogon (`data/stats`, `data/teams`) and can be refreshed monthly.
- **Main games** (Red to Legends: Z-A, one guide per version): `public/main/`. The page "Main games" (`index.html`) lists them by generation, `play/?g=emerald` opens one. They run on the BB2 engine (`bb2/sim.js`, `bb2/engine/`); what differs comes from `packs.js`, `game.js` and one data folder per group. Everything there except `index.html` and `game.js` is written by the scripts in `tools/main/` (see its README): never edit it by hand, and run `node tools/main/page.js` after a change of `public/bb2/index.html`. The "More main games · soon" tile on the home menu always stays, for the next new games. In the engine `G.grp` is set only for main games, `RU.gen` / `G.gen` is the generation. `G.no.sim` = a game without practice battles (the two Legends games).
- **Pokémon GO**: `public/go/` (https://challenge-guides.ds27.workers.dev/go/). Own battle rules and computer player (`sim.js`, `ai.js`, `team.js`), power-up prices (`go-up.js`, from the game master), doesn't use BB2's `sim.js`, but shares `icons.js`, `look.css`, `i18n-start.js` and `engine/webpics.js`. Texts in `tools/go/i18n.txt`, data scripts in `tools/go/` (see its README; `refresh.js` is the refresh, run weekly by the scheduled task). Raid bosses are loaded live from ScrapedDuck / LeekDuck: free, but only without ads or paywall and with the credit line. After a change of `sim.js` run `tools/go/check.js`, after a change of `ai.js` run `tools/go/ab.js`.
- **Pokémon cards** guide (real cards + TCG Pocket): `public/tcg/` (https://challenge-guides.ds27.workers.dev/tcg/). Own page and data, doesn't use `sim.js`; the deck used last (`curDeck`) is its "team" on the start page and the Continue bar; data scripts are in `tools/tcg/` (see its README). Pack opener and album: `tcg-packs.js` + `packs.json` (`tools/tcg/packs.py`); pulled cards also show up in "My cards" and count for decks (`PUL` in `tcg.js`), unless the reader switches that off there. Sets before Scarlet & Violet (`old.json`) are only for packs and album: deck tools stop at `d.nc`. Japanese sets and promos: `asia.json` from `tools/tcg/asia.py` (weekly), codes `JP-…`; cards only in China/Korea: list in `tcg-asia.js`, no pictures allowed. Booster pictures come from TCGplayer (`tools/tcg/boosters.py`), `tcg-pull.js` = share, packs until a card, deck from pulls, `tcg-holo.js` = tilt and which card gets which foil, `tcg-foil.js` = how each foil and reverse holo looks (own pattern per time, drawn with shapes; black text stays black on reverse holos), `tcg-vers.js` = versions of a card (normal, reverse, ball holos) in viewer and album, and trading duplicates (only cards that are foil in real life or Pocket: `holo.json` from `tools/tcg/holo.py`; cards never tilt by themselves), art out of the frame and the ☆☆☆ animation (`cut-*.json`), `tcg-fx.js` = sounds and peeling (Ditto), `tcg-pick.js` = circle of packs and Wonder Pick, `tcg-goals.js` = goals and medals. Real pull rates are counted by others, not official: keep saying so.
- **Weekly data**: one scheduled task ("Weekly refresh of all guides", Mondays) does Champions, cards, GO, the BB2 version check and the AI tuning one after the other. Don't add separate ones, they would collide when pushing.
- There is also an older copy as a Claude artifact ("Boundless Black 2 · Challenge Set Guide"). It is only brought up to date in a claude.ai chat when I ask. Don't try to update it from here.

## Before any work
- Check whether the hack has a newer version: read the latest commit of https://github.com/magickappy/boundless-black-2 (the guide is on v1.1.0). If there is a newer one, tell me and update the guide's data to it first. After a data update or a simulator/AI change, run `tools/bb2/tested_check.js` (see `tools/bb2/README.md`).

## Hard rules
- Never put my real name or any account email anywhere public (site, commits, files).
- Never ask for, upload or send the ROM. Save files and the guide's own sprite exports are fine.
- No live Claude calls inside the site, and no live AI service at all: the coach is the battle engine's own explanations (no limits, offline). Everyone must get unlimited use for free.
- Everything suggested (Pokémon, moves, abilities, items) must be obtainable at the player's current progress in the hack. Use the hack's own data and type chart, not competitive/VGC sets.
- A Pokémon holding its Mega Stone is always meant to Mega Evolve in battle.
- New UI text needs translations for all languages: en, de, fr, es, it, pt, pt-PT, fil, ja, plus ko, zh, zh-TW (these three: `tools/lang/texts/<part>.txt`, then `node tools/lang/build.js`). Use official move/Pokémon names from the `names-*.json` files.
- Add a news entry in `game-bb2.js` for each user-facing update.

## Key files (`public/bb2/`)
- `sim.js`: battle simulator, AI, hints (quick ⭐ + tested play-outs; in Nuzlocke runs of BB2 and main games they aim to keep everyone alive: `SAFE`, `careful`), battle review, comparing two Pokémon (`duelVs`)
- `engine/*.js`: core, team builder, save file, UI, sets, randomizer
- `engine/run.js`: "My progress" (beaten bosses, catches per area, Nuzlocke rules, level limit, who could faint, "Who should I bring?" (`rnBring`: safest six from the box), graveyard, "Catch this next", several runs per game (`runs`, `run@<id>`; a new key that belongs to one run goes into `RUK`), the picture to share, drawn on the device), kept in the `run` key on the device; for BB2 and all main games
- `data.json`, `fx.json` (move effects), `tested.json` (precomputed boss teams)
- `i18n*.js`: translations; `game-bb2.js`: game config and news
- `look.css`: the shared look of all three guides (start page, sub tabs, cards); `i18n-start.js`: start page texts for BB2 and Champions. The home menu is `public/index.html` (a new game = one line in `GAMES`)
- `public/lang.js`, `public/lang/`: Korean and Chinese for every guide (flags, loader), loaded only by their readers; written by `tools/lang/` (see its README). Every new guide includes `lang.js` after its texts (`data-p` = parts, `data-k` = language key) and waits for `LX.load(l)` before it changes the language
- `public/names.js` + `names.json` (`tools/names.py`): search a Pokémon by its name in any language; every search field of every guide also asks `NAMES.hit(English name, typed text)`
- `public/fix.js`: ✏️ "Suggest a better translation" at the bottom of every page (BB2 and main games have it in their report window); nothing is sent, the reader copies or shares the list
- `public/icons.js`: game icons and the "My team" row for every guide. Every new ROM hack or main game shows the player's team on its start page (`teamRow`) and on the home menu's Continue bar (`teamKeep`); see `stTeam` in `engine/ui.js`. `picBox` in `icons.js` evens out the picture sizes (needs `crossorigin="anonymous"` on the img), `shinyB()` is the ✨ mark for shinies (`s:1` in `teamRow`/`teamKeep`). Also the big moving Pokémon with ✨ shiny and 🔄 back on Pokédex cards (`bigMon`; the guide sets `bigPic` and `bigBack`)
- `public/sw.js`: keeps seen pictures on the device (address = never changes, max. 100 MB, card pictures 100 MB on their own) and opens the guides offline; site files always come from the internet first. Not active in automated tests (`navigator.webdriver`). A new picture host needs a line in `isPic`. "Use without internet" on the start pages (save all still pictures at once, delete them) is `offBox()` in `icons.js`; every new guide sets `offSet` and `offline: {mb, files}` in its config
- `engine/webpics.js` + `pics.json`: Pokémon and item pictures without a ROM (Showdown's public collection, 3D by default with a 2D/3D button; 2D = the DS style sprites). No guide reads a ROM any more (removed on 2026-12-25). Cries: `public/cries.js` (PokeAPI/cries, `node tools/cries.js` for new forms); every new guide loads it and sets `cryKey`. The 2D/3D switch is shared by all guides (`window.twoD`, `picBtn`, `picTog`, `pic2D` in `icons.js`): every new guide sets `twoD`, shows it on Pokédex cards (comes by itself), in the battle menu and in its settings or at the bottom of its start page. Every new ROM hack or main game: run `tools/pics.js` for its data and set `files.pics` in its config. The DS style sprites from Gen 6 on are by the Smogon Sprite Project: free for non-profit use with credit and a link to its threads, so keep the credit line (`credH`), no ads, no copies in the repo

## How to work (keep usage low)
- **Testing**: small changes get a *quick check* only (syntax check plus one short test). Do the full test runs (many battles, every format) only for big simulator or AI changes, or when I ask.
- **Shared styles** (`look.css`, `icons.js`): `grep` a new class name in all guides first, and look at one battle screenshot in BB2 and Champions before publishing (a reused name once made the Pokémon in battle invisible).
- Don't re-read big files when you only need a part; search for the bit you need.
- Fix bugs right away; don't list them as ideas.
- Keep replies short. I read on my phone.

## End of every update
End with a few short ideas (features, UI, anything) I can pick from by number. I'll add my own too.
Also give the links every time: the website (https://challenge-guides.ds27.workers.dev/, plus /champions/ or /bb2/ for the project worked on) and the Claude guide artifact (https://claude.ai/artifact/79T1zsVoNSGY1DC3NcHFr9).

## About me
- I use the Claude app on an Android phone and have no PC. Don't suggest PC-only tools.
- Time zone: Europe/Berlin.
