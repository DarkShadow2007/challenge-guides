# Learning from real players (and from self-play)

Source: public Pokémon Showdown replays (`replay.pokemonshowdown.com`). No player names, nicknames or chat are ever saved; only the battle itself. Only totals and network weights go into the guide.
Serve `public/` on port 8765 first (`cd public && python3 -m http.server 8765 &`). Work in a scratch folder, never commit the logs. `DL` = that folder.

1. `node list.js gen9championsvgc2026regmd 30 1300` and `node get.js gen9championsvgc2026regmd 9000` (singles: `gen9championsbssregmd`): fetch the logs, slowly.
2. `node parse.js <folder> d.jsonl`: one line per battle (preview, sets seen, position and choices of every turn).
3. **Leads** (`public/champions/people.json`): `node extract_lead.js d.jsonl ld.jsonl`, then `python3 fit_lead.py ld.jsonl d lead_d.json ../../../public/champions/people.json`; the same with `s`. Prints how often the real lead is guessed on held-out battles; `check_lead.js` measures the same inside the page. Redo it for a new regulation (and whenever the leads feel old).
   Then `node bias_s.js s.jsonl ../../../public/champions/people.json` (after `fit_lead.py`, which writes the file anew): what the simulator overrates in singles, for "fix my weak spot".
4. **Network** (`NETB` in `public/bb2/sim.js`; 81 numbers (singles: 70) about the situation, the field, the partner and one choice -> 32 -> 16 -> 1; no Pokémon names, so it fits every guide):
   - `node extract_pol.js d.jsonl pd <part> 4` for parts 0-3, `python3 train_pol.py pol_d.json pd?.jsonl`: learns which choice good players take. Join both formats as `{"d":..., "s":...}`.
   - `node rl.js d 600 net.json rl_d.json d.jsonl .03 2e-3`: then it plays itself on the real match-ups. `node rl.js s 240 net_rl.json bb_s.json bb2 .02 3e-3`: against the bosses of Boundless Black 2 (those play by simple rules, so other habits win).
   - `node ab.js d 50 nets.json '[{"net":0,"b":0.7}]'` and `node ab_bb2.js s 40 nets.json '[{"old":1},{"net":0,"b":0.7}]'`: new against old. Only publish a clear win, then `python3 embed.py rl_d.json rl_s.json bb_d.json`.
   - If `polCtx`/`polCand` in `sim.js` change, everything has to be trained again.

Results, December 2026 (old engine = 50%): doubles 65.8% (3,814 battles), singles 58.3% (8,650). BB2 bosses, teams cut to 2-6 Pokémon: singles 79.8% -> 82.2%, doubles 82.8% -> 84.3%; full tested teams (`tools/bb2/ai_ab.js`): singles 91.9% -> 91.9% with big swings on single bosses (14:4 went from 45 to 2 wins of 60), doubles 88.4% -> 91.4%. So BB2 uses it in doubles only.
Same choice as the real player (held-out battles): old engine 35.8% / 43.0%, network before self-play 42.9% / 48.8%.
Real lead guessed at the first try (held-out battles, only what the preview shows): doubles 9.2% -> 23.9%, singles 21.7% -> 40.4%. Beware of leaks: a Mega or item seen during the battle already tells that the Pokémon came.

## "Who is ahead" (`winVal`, `VNB` in `public/bb2/sim.js`)
A second small network (20 numbers per side + 5 about the field -> 24 -> 12 -> 1, the same for both sides): the chance to win from a position. Planning (`PLP`) and the replay review use it, in every guide.

1. `node val_rec.js d 60 vd.jsonl` (needs `d.jsonl`; `bb2` at the end: battles against BB2's bosses), `python3 train_val.py val_d.json vd.jsonl`: learns from the engine's own battles.
2. `node val_real.js d vr_d.jsonl`, `python3 train_val.py vh_d.json vr_d.jsonl val_d.json`: goes on with real battles. `python3 embed_val.py d=vh_d.json s=vh_s.json`.
3. `node check_val.js d 400`: chance shown against who really won, on battles kept out of the training.
4. `node ab_plan.js d 240 vals.json '[{"vn":1,"os":1}]'` and `node ab_plan_bb2.js s 120 '[{"off":1},{}]' vals.json`: planning against planning. Only turn on a clear win.
5. `node check_judge.js s 600`: does the replay review rate turns fairly (what "mistakes" really cost)?

Results, December 2026: real battles fit much better after step 2 (logloss doubles .599 -> .502, singles .753 -> .549; shown 80-90% -> won 85-93%). New planning against the old one: doubles 66.5% +-7, singles 60.5% +-6; BB2's player side against the bosses (teams cut short) 83.4 -> 86.0% and 57.2 -> 61.1%; a network trained on BB2 only was no better (87.2%, 61.4%), so there is one for all.
Beware: in real battles count the Pokémon that never came out too (everyone brings four, three in singles). Leaving them out made every close battle look lost.
Don't judge several turns at once in one page (`Promise.all`): they share the battle. The workers take one job at a time.

- `replay.js` (Champions) reads any Showdown replay in the browser; `parse.js` is the same reader for the learning. A change to one belongs in the other.

## Weather, terrain, Trick Room, Tailwind
- `node wx_rate.js d 60`: how often teams with each of them win between real people and how often the engine wins with them from the same match-ups ("gap", 0 = plays them as well as people). `BY=1/2` by Pokémon, `NETF=net.json` with another network.
- `node field_use.js d 40`: how often, how early and in what state people and the engine use field moves, Protect, switches ...
- `fldLook` in `sim.js` works out what weather, terrain, Trick Room and Tailwind are worth to each side; both networks see that, how long it lasts, and (doubles) what the partner is going to do (`PMATE`).
- `node ab_net.js d 60 net.json`: a new move-choice network against the one on the site.
- `node calib.js d 60`: how sure the engine is of a match-up against how often it really went that way (the slope `BTK` in `champ.js`).

Field and partner update, 23 December 2026 (new networks against the live ones):
- Quick play: doubles 55.1% +-0.9, singles 52.0% +-0.6, BB2 double bosses 83.9 -> 85.7% (`rlb2`, trained on BB2).
- Planning on both sides: no measurable gain (49.1% +-3.8). So `NETQ`, the smaller networks from before, still plays out the planning's battles: same strength (48.7% +-4.5, singles 51.4% +-4.1) and as fast as before.
- Tried without gain, so not used: value network with 5 more field numbers per side (51.4% +-6.7), choosing both Pokemon's moves jointly in planning (+-0), trusting the quick choice more in planning (`pr`: clearly worse).
- Still weaker than people with rain, sun, sand, Psychic Terrain and Trick Room teams (`wx_rate.js`).
- `calib.js`: a match-up the engine calls 80-100% was won by people 55% of the time (slope .10), so "How to beat this team" shows both numbers.
