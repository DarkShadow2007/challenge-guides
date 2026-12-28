# Battles against another player

For Champions, the main games with practice battles, both card games and Pokémon GO. Not in ROM hacks for now.

## How it works
- `worker/index.js` (Cloudflare, `wrangler.jsonc`) only passes messages from one phone to the other: `/api/room/CODE` is a room for two, `/api/line` the queue for "Find an opponent". It knows no rules and keeps nothing except which two seats belong to a room (gone after 6 hours). Files are served without it. Free plan, up to its daily limit; over it, connecting fails and the page says "try again later". Nothing is ever charged.
- No direct connection between the phones on purpose: that would show each other's internet address.
- `public/net.js` (`NET`): lobby (`html`), invitation link, coming back after a lost connection or a reload, repeating lost messages, the name (needed, typed once for all guides), won/lost. `public/i18n-net.js`: its texts, all 12 languages in one line.
- The battle runs on the phone that opened the room, with the engine that is there already. The other phone sends its choices and gets the whole battle with the sides swapped, without what it must not see. So a new rule in an engine works online too, as long as it lives in the battle object. Both need the same data version; otherwise the page asks to reload.
  - Champions and main games: `pv…` in `public/bb2/sim.js`, `pv: {...}` in `champ.js` and `engine/start.js` turns it on.
  - Cards: `np…` in `public/tcg/tcg-play.js`. GO: `n…` / `NP` in `public/go/go-battle.js`.
- Best of 3: chosen by the one who opens the room (`net.js`, series in `NET`), with "Find an opponent" only if both chose it. After every battle a review: Champions and main games `pvReview` in `sim.js`, cards in `tcg-coach.js`, GO in `go-battle.js`; each phone works it out itself.
- No ⭐ hints in these battles, no chat. The name goes to the opponent only and is never kept on the server.

## Test
`wrangler dev --port 8799 --local` in the repo's root (install wrangler outside the repo), then in an empty folder (the tests save pictures there), with `NODE_PATH=$(npm root -g)`:

- `relay.js`: rooms, queue, lost connections.
- `battle.js champ|emerald|scarlet|... s|d [reloadA|reloadB]`: two pages play to the end; "SAME" = both phones show the same result. `giveup.js ... guA|guB`: somebody gives up.
- `cards.js pocket|real [reloadA|reloadB|give]`, `go.js [reloadA|back|quick]`.
- `series.js champ|emerald|pocket|real|go [reload]`: a whole best of 3.
- `name.js`: the name is needed, typed once, there again after a reload and in the other guides.
- `H=https://...` runs them on another address, `PIC=1` loads the pictures too.
