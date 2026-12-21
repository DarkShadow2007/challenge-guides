# Challenge Guides

Guides for Pokémon ROM hacks played on Challenge Mode. The site is static (everything it serves is in `public/`) plus one small Worker, `src/worker.js`, for the free in-battle AI coach at `/api/coach` (Cloudflare Workers AI, no API key).

- `public/index.html`: the home page with the list of games
- `public/bb2/`: **Boundless Black 2** (v1.0.10): team builder with recommended sets, natures and abilities, every boss and trainer with their teams, IVs, EVs and stats, a Pokédex, a practice battle simulator, the World (areas, wild Pokémon, items, venues) and a save file reader. Nine languages.

On Cloudflare, `wrangler.jsonc` deploys `public/` as static assets and `src/worker.js` with `npx wrangler deploy`; there is no build step.

**No Nintendo artwork is included.** Pokémon sprites and item icons are read on the player's own device from their own ROM (Settings → 🖼️ Pokémon pictures) and kept in that browser only.

Credits: Boundless Black 2 by magickappy ([repository](https://github.com/magickappy/boundless-black-2)); trainer IVs, EVs and natures from MRLN's [BB2 Damage Calc](https://landeel.github.io/BB2-Damage-Calc/); save and ROM formats follow MRLN's BB2 Save Editor and BB2 Randomizer; boss rules from the B4Ya community guide. Pokémon is © Nintendo, Creatures and Game Freak; this is an unofficial fan project.
