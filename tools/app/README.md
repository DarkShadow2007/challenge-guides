# Android app

A small app (package `guides.challenge.app`) that shows the website and adds what a browser on a phone can't do:

- reads the save file of an emulator again by itself, whatever browser the reader uses,
- takes pictures and videos from the share menu of other apps (team or opponent from a screenshot),
- a ⚔️ button (the app's logo) over the game: one tap reads the party on the screen and shows who does well in the next big battle, in a small window on top,
- **Live**: watches the game and says out loud what to do,
- full screen, own icon, camera and file picker, saving and sharing files.

The guides themselves are always the ones of the website, so they update by themselves. Only a change in here needs a new file.

It isn't in the Play Store: readers download `public/app/challenge-guides.apk` from `/app/` and allow it once. No account, nothing is sent anywhere. Permissions: internet and vibration; only for the button and Live also "show over other apps" (once) and looking at the screen (Android asks every time it is switched on), and the microphone, asked for only when somebody asks out loud the first time.

## Files

- `AndroidManifest.xml`, `src/…/MainActivity.java` (the app; class `Bridge` = what the website can ask it for, `window.CGA`), `…/Base.java` (the part of `window.CGA` that the small window has too: version, save file), `…/FloatButton.java` (the button over the game, the picture of the screen, the small window), `…/Ask.java` (asks Android for both permissions), `…/Speech.java` (the phone's own voices, for `public/ask.js`), `src/…/Files.java` (hands camera pictures and shared files to other apps), `res/` (name and icon, the two texts the app shows itself, in 12 languages).
- The website's side: `public/app.js` (`CGAPP`, loaded by `look.js` only inside the app), `public/i18n-app.js`, `public/app/index.html` (download, how to install, taking the progress along), `public/float.js` (`FLO`, what the small window shows; only loaded in there), `window.FLOP` in `bb2/engine/ask.js` (reads the party, the answer), `SVA` in `bb2/engine/save-auto.js` (save file), `window.SHAREIN` in `bb2/engine/snap.js` and `champions/snap-champ.js` (shared pictures).

## The button over the game

- Without Live it looks only when it is tapped: between two taps the screen isn't connected (`setSurface(null)`). The picture stays in memory until the page has it.
- The small window is the guide's own page in a second WebView (same storage), everything of it hidden but `#flo`. No window may take the focus or wait for a dialog in there: Android has no activity to hang it on (`<select>` would crash it), so only buttons.
- Progress changed on one side is read again on the other (`storage` event in `app.js`).
- After the phone was locked Android ends the look at the screen; the next tap asks again. Xiaomi blocks that question unless "Display pop-up windows while running in the background" is allowed: `pops`/`perms` in `Bridge`, `flXm` and `flK` in the texts.
- Android 15 and newer: "show over other apps" is grey for apps from outside a store until "Allow restricted settings" was tapped in the app info (`flNoP`).
- For ROM hacks and main games only. Not for Champions: an online game may not allow tools on top of it.

## The window over the game (version 4)
- Upright it lies on the lower screen of a DS emulator (both screens are as wide as the phone, so it starts at 3/4 of the width below the top) and is never higher than that screen: the upper screen and the buttons stay free. Dragged by its upper edge (`hold()`) it stays where it was put, one place each for upright and sideways.
- — folds it up (`CGA.fold`): the voice goes on, a tap on the button within two minutes brings the same answer back. ✕ also stops the voice.
- The text over the game lets touches through. Android only allows that for windows that are see-through enough (alpha below 0.8): keep `cp.alpha` under it.
- Voices: the phone's voices have code names, so nobody can tell which one is good. `Speech.plain` takes the one the phone itself uses for the language, only ones that speak on the phone. The natural voice (`ASK.voice.load`) is offered right in the window (`vox` in `float.js`), because the app doesn't share it with the browser.

## Sooner, and with held items (version 6)
- **Thinking ahead** (`calc`, `think`, `wait` in `bb2/engine/live.js`): once the plates have stood still for two looks, the next turn is worked out while the game still shows its messages. When the menu comes the answer is there. If it isn't yet, the coach's quick answer is shown at once (with " …") and the test battles get `WAIT` ms more (`left` and `early` of `SIMX.watch` in `sim.js`). Only the final answer is spoken.
- **Pace**: the page asks for a look every 160 ms in battle and every 420 ms otherwise (`pace` in `FloatButton.java`; older app versions stay at 420). The thread that looks no longer runs at background priority.
- **Voice**: the first sentence is made in advance (`ASK.voice.prep`), sentences said before are kept (`PC` in `ask.js`), and out loud there are only a few words ("Use Discharge.").
- **Held items**: neither the party screen nor the battle shows them. 🎒 = the reader taps them in once (`FLOP.items`, `LIVEG.holds`, kept in `MINE`; `gs` with `i` = not known). A connected save file knows them anyway. Battle messages that name an item (`item` in `live.js`) say what is held or used up, for both sides; for this battle only that is `B.it` / `B.fit`. The move used last locks in a holder of a Choice item (`last` / `flast`).
- The messages were only tested with painted pictures, not with ones from the real game.

## Bag, healing first, review (website only, no new app version)

All in `bb2/engine/live.js`:

- **Bag** (`bagS`, `bagN`, `bagSet`, key `lvbag` per run): healing items from the save file (with how many) or tapped in (🧴, `FLOP.bag`). `HEALS` in `engine/save.js` = HP and cure in Gen 5 (PokéAPI). They go into `SIMX.watch` as `bag`; the answer names one only when that wins clearly more often than every move and switch (in a Nuzlocke run: keeps clearly more alive). "… used one Hyper Potion!" counts one down. Off with the run rule "no items in battle".
- **Heal first** (`tired`): after a battle, on a new place or after the party screen. Only when the HP known are low; tests the strongest three trainers not beaten yet (`rtTodo`, minus `lvwon` = beaten while Live watched) and a big battle at this place, once with the HP as they are and once healed (`odds` in `watch`), and speaks up when healing makes a clear difference.
- **Review** (`fin`, `LIVEG.rev`): one entry per turn in `B.log` (HP, tip, what was really played). Only HP that were really read count. If my own tip cost the most, it says so.
- **Item from the summary page** (`page`, `LIVE.words`): a picture that stands still outside battles with exactly one of my Pokémon and exactly one item name on it. The real layout of that page was never seen, only tested with painted pictures.

## Asked out loud, notes, history, report (version 7)
- **Spoken questions**: hold the ⚔️ button or tap 🎤 in the window. `Listen.java` = the phone's own speech recognition (the one that works on the phone first, Android 12 and newer; else the usual one, which may need internet: say so). It listens only after that touch and until the sentence is over. Android allows the microphone to a service only if it was started with the type `microphone` while something of the app is in front: `Ask` with the action `mic` asks for the permission and starts the service again. The answer comes to `FLO.heard`; what the question means right now = `FLOP.voice` in `bb2/engine/ask.js` (this battle, else the normal chat). Always answered out loud, a tap on ⚔️ within 40 seconds shows all of it.
- **The bag** is counted as soon as it is open in battle (`o.bag` in `live.js`, `bagSeen` in `bb2/engine/live.js`): six fields with name and "x12", the title says which kind, "1/2" which page. An item that is on none of the pages of its kind is gone. `HEALS` (`engine/save.js`) = what each item does.
- **Noted by itself** (`beat`, `died`): beaten trainers are ticked off, a beaten boss moves the progress on (also outside a Nuzlocke), in a Nuzlocke who fainted. Every note has ↩ in the window (`LIVEG.notes`, `undo`).
- **Battle history**: `engine/hist.js` (`HIST`), key `lvhist` (one list per run, the last 80), also on the Progress page. Kept as raw data, the sentences are made in the reader's language.
- **Potions for the next big battle**: `ptRun` in `engine/run.js` with `SIMX.heals`; on the Progress page, in the chat (`qBuy`) and said once by Live at the boss's place (`shop`). It never says where to buy them: no source tells what the hack's shops sell and from when on.
- **"That's wrong"** 🔎: one picture with the last dots Live has read (never while the window covers the game) and what it made of them, goes to Android's share list. Nothing is sent by itself. A reader's report shows names: only for testing, never into the repo.

## Catches, level limit, shiny hunt, try it again, tutorial (website only, no new app version)
- **Catches** (`caught`, `keepC` in `live.js`): a caught Pokémon goes into the party (`MINE`, fewer than six) or the box, with undo. Nature and IVs can't be seen, so they count as filled in by the guide (`gs`); in a Nuzlocke it becomes the catch of the place first (`rnCatch`).
- **Level limit** (`LIM`, `level`, `grew`, `limit`): only in a Nuzlocke with the limit switched on. Says something two levels and one level before it, at it, over it, and in games that don't stop levelling themselves (not BB2) also when the EXP bar is nearly full (`xp` in `public/live.js`: share of blue at x 168-247, y 136-137 of the top screen; the filled colour has never been seen in a real screenshot, if it is another one this warning stays silent). Each warning comes once (`lvlim`).
- **Shiny hunt** (`hunt`, `huntDo`, `HUNTC`): started in the window during a wild battle, every further meeting counts by itself and goes into the shiny counter of the Living Pokédex. Live can't see whether one is shiny, the reader taps "That's the shiny!".
- **Try it again** (`HIST.again`, `#again=<time>`): a lost trainer battle as a practice battle with the same trainer's team, my six with their sets and the same lead. The last 8 lost battles keep my team (`S`).
- **Tutorial** (`K.app` in `tour.js`, `public/app/fxd.js` = the drawn practice phone on `/app/`): also in the ⚔️ panel (🎓).

## Live starts by itself (version 5)

- As soon as the small window's page is there, `float.js` starts Live in the games it can read. Not if the reader stopped it (👁, then ⏹: key `app:lvoff`) and not after Android closed the view of the screen (`lvx`: starting again would open Android's question out of nowhere).
- What to do now (`LIVEG.adv`: best choice, second best, who could come in) stays under the game until the turn is played (`strip`), in wild battles too (there without the voice, unless somebody could faint). Without read moves it asks to open them once instead of naming a move that may not be there (`gs` with `mv`, `known`).
- It goes on looking while the window is open: `CGA.over()` tells the page which part of the screen the window covers; over the lower screen only the upper one is read, over the upper one nothing. So that this doesn't happen, version 8 puts the window under the game while Live runs, also as long as nobody has moved it (`place`; held upright, at least 150 dp free there; the ⚔️ button hides behind it, `veil`) even if it was dragged onto the upper screen before. Where that isn't possible (sideways, version 7) `blind` in `float.js` folds it up as soon as the lower screen changes a lot, which means the player goes on; then the line under the game has the advice. A switch tip always names the move that comes after it (`nx` of `SIMX.watch`, `n` in `LIVEG.adv`) and the move for staying in (`lvUs` close, `lvSt` clearly worse). **Plates** (`name`, `pl` in `live.js`): my plate moves up and down by one dot while the game waits for a choice, so bar, level, numbers and letters are looked for one dot higher and lower too, and the height of a name comes from its own letters. Letters are bright shapes with a dark rim; anything bright without one is sky or Pokémon. Who of mine is out: first the question "What will Magnezone do?", then the plate (`like` = a letter or two hidden), then level and HP. The small balls over FIGHT! (`o.N`) tell a trainer from a wild Pokémon, which trainer it is when Live started late (size of the team) and who has fainted. A tip is dropped as soon as somebody else is out. `watch` in `sim.js`: the first estimate without test battles is wrong 3 to 16 % of the win chance on average, so it is only shown if the tests take longer than `HOLD`; the tested tip costs about 1 %; an attack that does nearly as well as a switch is the tip (`atk`). Check both with real screenshots moved by a dot. The empty part of an HP bar over the plates is white (found out with the first real screenshot of a hurt Pokémon; before that Live was blind as soon as anybody had lost HP, and the drawn test screens had the same mistake: draw tests only from real pictures). No single thing may make it blind: while "What will … do?" is asked, name and level of a plate are enough (`hp` null = as it was), and if my plate can't be read at all the question itself says who is out. Still no advice after 5 seconds: it says that it can't read the screen and points to 🔎 (`stuck` in `float.js`, `lvSk`). Rain is also read from the box WEATHER on the lower screen (`o.wx` in `live.js`); pictures of the other kinds are missing, so they are only known from the messages. The window follows the battle (`nowW`, `FLOP.fight`).
- A party on the screen that the guide doesn't know is read once from a whole picture (`strange` in `live.js` of the engine, `read1`).
- The questions in the window come from the moment (`FLOP.ctx` in `bb2/engine/ask.js`): battle (why this move, what can it do to me, who can handle it, who else do they have), wild Pokémon (worth catching?), place (what lives here, who is dangerous), before a big battle. `lvA` answers the battle ones from what Live has read. An answer stays open until there is new advice, then the battle is back by itself.
- A tap without Live looks for a running battle first (`glance`), then for the party.

## Live (version 3)

- On in the small window (👁) or in ☰. For Boundless Black 2 and the Unova games in English on an emulator (`lvOk` in `float.js`, `lvG` in `app.js`), never for Champions.
- **How it looks**: once a whole picture (`liveFull` → `FLO.full`): `PHOTO.dots` finds the game's own dots, `LIVE.find` where the two screens are (a message or the banner of a place). From then on the app only takes these 256 x 384 dots about twice a second (`once` in `FloatButton.java`) and only calls the page (`FLO.frame`) when they have changed. The place is kept per size of the screen (`app:lvg`).
- `public/live.js` (`LIVE`): reads the dots: letters (`FONT`, all measured in real pictures; missing ones are learned while playing, `learn`), digits, HP bars, messages, banner, moves, party. `public/bb2/engine/live.js` (`LIVEG`): what it means and what to say; the hints come from `SIMX.watch` in `sim.js`. `public/float.js`: caption, voice, buttons.
- Every caption stands under the game and nothing of ours may lie on the two screens (it would be in the picture).
- The page only keeps its pace while Android takes it for visible: in Live one dot of the small window stays (`dot`).
- Not done yet: double, triple and rotation battles (says so), games in other languages, other generations. The texts for conditions and changed stats come from the games' known wording and weren't checked against real pictures.

## Building

No Gradle and no libraries: the Android SDK (`platforms;android-36`, `build-tools;36.0.0`, from dl.google.com with its `sdkmanager`) and Java 17 or newer are enough.

    ANDROID_HOME=<sdk> bash tools/app/build.sh <key.p12> public/app/challenge-guides.apk

**The key is not in this repo and must never get here.** The owner keeps it. An app signed with another key can't be installed over the old one: every reader would have to remove the app first and would lose what it saved. Without the key, no new version.

A new version: raise `V` in `MainActivity.java` (it is also the version number of the file), `V` and `KB` in `public/app/index.html` and `V` in `public/app.js` (tells readers of older versions about the new one).

## Testing

A third argument of `build.sh` is another address for the website (test builds only, can be read with Chrome's DevTools protocol): `http://10.0.2.2:8765/` is this machine seen from the Android emulator. Without a processor that helps with it (`/dev/kvm`) the emulator takes minutes for a start.
