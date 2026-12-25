# Challenge Guides

Guides for Pokémon ROM hacks played on Challenge Mode. The site is static: everything it serves is in `public/`.

- `public/index.html`: the home page with the list of games
- `public/bb2/`: **Boundless Black 2** (v1.1.0): team builder with recommended sets, natures and abilities, every boss and trainer with their teams, IVs, EVs and stats, a Pokédex, a practice battle simulator, the World (areas, wild Pokémon, items, venues) and a save file reader. Nine languages.
- `public/champions/`: **Pokémon Champions**: sets, usage, tournament teams, team builder and practice battles
- `public/main/`: **the main games** from Red and Blue to Legends: Z-A, one guide per version
- `public/go/`: **Pokémon GO**: GO Battle League practice battles with hints, team search per league, rankings, IV check, raid counters, Team GO Rocket
- `public/tcg/`: **Pokémon cards**: the real card game and TCG Pocket

On Cloudflare, `wrangler.jsonc` deploys `public/` as static assets with `npx wrangler deploy`; there is no build step.

**No Pokémon artwork is stored in this repository.** The guides load Pokémon and item pictures from public collections ([smogon/sprites](https://github.com/smogon/sprites), [PokeAPI/sprites](https://github.com/PokeAPI/sprites)). The DS-style 2D sprites from Gen 6 on are by the artists of the Smogon Sprite Project ([Gen 6](https://www.smogon.com/forums/threads/x-y-sprite-project.3486712/), [Gen 7](https://www.smogon.com/forums/threads/sun-moon-sprite-project.3577711/), [Gen 8–9](https://www.smogon.com/forums/threads/smogon-sprite-project.3647722/)): free for non-profit use with credit. With the player's own ROM (Settings → 🖼️ Pokémon pictures) the BB2 guide can also show the game's own sprites; they are read on the player's device and kept in that browser only.

Credits: Boundless Black 2 by magickappy ([repository](https://github.com/magickappy/boundless-black-2)); trainer IVs, EVs and natures from MRLN's [BB2 Damage Calc](https://landeel.github.io/BB2-Damage-Calc/); save and ROM formats follow MRLN's BB2 Save Editor and BB2 Randomizer; boss rules from the B4Ya community guide. Pokémon GO: battle data and rankings by [PvPoke](https://github.com/pvpoke/pvpoke) (MIT License, © 2019 pvpoke), game values from [PokeMiners](https://github.com/PokeMiners), raid and Team GO Rocket lists from [LeekDuck.com](https://leekduck.com/) via [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck). Pokémon is © Nintendo, Creatures and Game Freak; this is an unofficial fan project.
