# Learning from real players (and from self-play)

Source: public Pokémon Showdown replays (`replay.pokemonshowdown.com`). No player names, nicknames or chat are ever saved; only the battle itself. Only totals and network weights go into the guide.
Serve `public/` on port 8765 first (`cd public && python3 -m http.server 8765 &`). Work in a scratch folder, never commit the logs. `DL` = that folder.

1. `node list.js gen9championsvgc2026regmd 30 1300` and `node get.js gen9championsvgc2026regmd 9000` (singles: `gen9championsbssregmd`): fetch the logs, slowly.
2. `node parse.js <folder> d.jsonl`: one line per battle (preview, sets seen, position and choices of every turn).
3. **Leads** (`public/champions/people.json`): `node extract_lead.js d.jsonl ld.jsonl`, then `python3 fit_lead.py ld.jsonl d lead_d.json ../../../public/champions/people.json`; the same with `s`. Prints how often the real lead is guessed on held-out battles; `check_lead.js` measures the same inside the page. Redo it for a new regulation (and whenever the leads feel old).
   Then `node bias_s.js s.jsonl ../../../public/champions/people.json` (after `fit_lead.py`, which writes the file anew): what the simulator overrates in singles, for "fix my weak spot".
4. **Network** (`NETB` in `public/bb2/sim.js`; 50 numbers about the situation and one choice -> 32 -> 16 -> 1; no Pokémon names, so it fits every guide):
   - `node extract_pol.js d.jsonl pd <part> 4` for parts 0-3, `python3 train_pol.py pol_d.json pd?.jsonl`: learns which choice good players take. Join both formats as `{"d":..., "s":...}`.
   - `node rl.js d 600 net.json rl_d.json d.jsonl .03 2e-3`: then it plays itself on the real match-ups. `node rl.js s 240 net_rl.json bb_s.json bb2 .02 3e-3`: against the bosses of Boundless Black 2 (those play by simple rules, so other habits win).
   - `node ab.js d 50 nets.json '[{"net":0,"b":0.7}]'` and `node ab_bb2.js s 40 nets.json '[{"old":1},{"net":0,"b":0.7}]'`: new against old. Only publish a clear win, then `python3 embed.py rl_d.json rl_s.json bb_d.json`.
   - If `polCtx`/`polCand` in `sim.js` change, everything has to be trained again.

Results, December 2026 (old engine = 50%): doubles 65.8% (3,814 battles), singles 58.3% (8,650). BB2 bosses, teams cut to 2-6 Pokémon: singles 79.8% -> 82.2%, doubles 82.8% -> 84.3%; full tested teams (`tools/bb2/ai_ab.js`): singles 91.9% -> 91.9% with big swings on single bosses (14:4 went from 45 to 2 wins of 60), doubles 88.4% -> 91.4%. So BB2 uses it in doubles only.
Same choice as the real player (held-out battles): old engine 35.8% / 43.0%, network before self-play 42.9% / 48.8%.
Real lead guessed at the first try (held-out battles, only what the preview shows): doubles 9.2% -> 23.9%, singles 21.7% -> 40.4%. Beware of leaks: a Mega or item seen during the battle already tells that the Pokémon came.
