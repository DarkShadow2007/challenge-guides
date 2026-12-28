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

## Networks only for field teams (`NETX`, `fldPlan` in `sim.js`)
A side built around the field plays doubles with its own network: `w` rain, sun or sand, `t` Trick Room, `p` Psychic Terrain. Every other team, the quick play-outs of planning (`NETQ`) and singles use the normal ones, so nothing else can get worse.

1. Split `d.jsonl` in training and test battles (`tr.jsonl`, `te.jsonl`), `node net_out.js champions live.json` (the networks on the site).
2. `FX=rain,sun,sand HUMAN=live.json node rl.js d 540 live.json fw.json tr.jsonl .015 2e-3`: only the side with such a plan learns, the other plays with the network on the site. Then `tr` and `psychic` the same way (`tr` went on from the weather network, `psychic` started from the site's).
3. `node ab_fx.js 60 fw.json te.jsonl rain,sun,sand`: gain on battles it never saw. `NEED=sun,tr` = only teams with both plans, `EMB=1` = what is embedded now on against off, `THINK=1` = with planning.
4. `python3 embed_x.py w=fw.json t=ft.json p=fp.json`, then `node plan_check.js` (does the simulator see the same plans?).

Results, 23 December 2026 (15,532 match-ups never seen in training, plan's side now -> new): all 45.0 -> 51.7% (+6.8 +-0.9), rain 40.0 -> 50.0, sun 46.6 -> 53.6, sand 35.2 -> 50.3, Trick Room 49.4 -> 53.9, Psychic Terrain 47.5 -> 50.9.
- Two plans at once: rain or sun with Trick Room is played best by the normal network (new ones -2 to -10), sand with Trick Room by `t`, Psychic Terrain with Trick Room by `p`, sun with Psychic Terrain by `w`.
- One network for all plans was weaker (Trick Room +2.9, Psychic Terrain -2.7).
- Not used in Boundless Black 2: these networks lose against its bosses (-3.7), and its own training had nothing to gain (such teams already win 95% there).
- With planning on both sides (867 match-ups): +2.2 +-2.8, rain +10.6 +-5.9, nothing clearly worse. Planning already made up for part of the weakness.
- Boundless Black 2, second try with only its field teams: 91.4 -> 91.0%, so nothing is embedded for it.

## The normal networks trained again (December 2026)
`FX=norm` (every team that plays with the normal network) and `FX=all` (singles, or everything) in `rl.js`. A first doubles round won +2.4 against the AI of the site but +0.0 against an AI without networks: it had learned to beat itself. `ALT=0.4` (that share of battles against the AI without networks) fixed it. Always check with `OPPV=1791` (without networks) and `OPPV=1279` (also without the danger switch; never trained against).

| | against the site's AI | without networks | style never seen |
|---|---|---|---|
| doubles `d` | +1.7 ±1.2 | +1.6 ±0.8 | +1.4 ±1.0 |
| singles `s` | +1.4 ±0.5 | +1.0 ±0.5 | +0.3 ±0.4 |
| BB2 bosses `bd` | +0.8 ±0.3 | | |

With planning on both sides (`THINK=1`, 1,896 match-ups) doubles is +0.1 ±1.8: no harm, no measurable gain. `THINK=1` leaves the planning its own network (`NETQ`), as on the site; before that fix the numbers were wrong.

BB2 singles: -0.1 ±0.2, not used. A second round for singles was no better than the first.

28 December 2026, again on 9,000 match-ups from the 500 tournament teams of 2-27 December: doubles +1.0 ±0.5 against the site's network (35,204 battles) and 70.0 -> 70.6% against an AI without networks (38,320), so it is embedded. Singles 49.6 ±0.4%, not used.

28 December 2026, 8,998 new doubles replays (rating from 1300): the lead model from 23 December guessed only 13.0% of the new battles' leads (24.4% on its own time), a new fit 24.1%. The Pokémon people use had changed, so refit it whenever the usage changes. Singles stayed (876 new battles are too few, and the old model still finds 35.4%).
Doubles network, 8 minutes of self-play on the match-ups of 7,198 of these battles (`FX=norm ALT=0.4`, pull .015, lr 1.5e-3, `HUMAN` = the network on the site), tested on the 1,800 others: +1.4 ±0.9 against the site's network, +1.1 ±0.6 against an AI without networks (70.1 -> 71.2%), 50.3% ±0.7 with the usage teams, so it is embedded. The same with `HUMAN` = what people really choose (pull .03) was clearly worse (-2.4 ±1.0): copying people more closely doesn't make it stronger.

## Single battles of the main games (`ms` in `NETB`, `NETQ`, `VNB`)
Big battle's team against big battle's team of about the same point in the story, 20 games, the foe plays by the games' simple rules (no network). `ruby`... = any id of `public/main/list.js`.
1. `node val_main.js 60 v.jsonl [net.json]`, then `FEW=1 python3 train_val.py vms.json v.jsonl [start.json]` (start = `node val_out.js all.json`, its `s`): who is ahead.
2. `VAL=vms_file node rl_main.js 780 start.json net.json .002 3e-3` with `{"ms": ...}` in the VAL file: learns to choose. With the learned judge as teacher much better than with the formula; the small network (2,177 numbers) gets as good as the big one did without it.
3. `tools/main/ai_main.js` (quick choice), `node ab_plan_main.js 900 '[{"vk":""},{"net":1}]' vals.json nets.json` (planning, the real hint). `embed_ms.py NETB=... NETQ=... VNB=...` puts them in.

Results, December 2026: judge right 81.2 -> 87.4%, logloss .413 -> .293 (31,317 battles, positions never seen); quick choice against the games' rules 54.5 -> 57.4% (7,074 battles, none of the four groups of games worse).
- With planning (`ab_plan_main.js`, 1,453 battles, the same for all): 65.9% before, 67.0% with network and judge, 68.3% also looking 7 turns ahead instead of 4. Looking 1 or 2 turns ahead with more tries: worse.
- The same in BB2 (`ab_plan_bb2.js`, teams cut short): singles 7 turns +1.9 points (2,247 battles), doubles 4 turns instead of 2 +1.5 (2,235). Champions singles: 50.4%, so it keeps 4 turns there (`PLP` in `sim.js`).
