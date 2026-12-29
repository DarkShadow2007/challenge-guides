# Test robot

`node tools/robot/robot.js [minutes=4] [seed=this week]`: starts its own server, checks the texts and lets four browsers tap around in every guide on a phone-sized screen. The last line is OK or PROBLEMS.

- It finds page errors, missing files, broken texts (undefined, NaN, {0}) and pages wider than the screen. It doesn't notice wrong facts, ugly layouts or bad battle advice.
- Every week each guide comes in another language, and five other main games are visited.
- Under each problem stand the taps before it. The same seed gives the same languages and nearly the same taps.
- `texts.js`: only the text check (a few seconds). `walk.js`: one browser, started by `robot.js`. A new guide = a line in `J` in `robot.js`; an area deeper in a guide = `SU` in `walk.js`.
- `tour.js [guide …]`: plays the tutorial (`public/tour.js`) of every guide from the voice and language question to the end and changes the language on the way; checks the medal and the tickets too. Guides: home, dex, bb2, emerald, violet, arceus, ch, go, real, pocket, and the second tours nz (BB2), nzl (a Legends game), pkr, pkp (packs). Last line OK or PROBLEMS; `SHOT=folder` saves a picture per step, `PC=1`, `L2=de`. Also cup (Mono-type Cup in Champions) and nec, nem, neg, ner, nep (battles against other people in Champions, a main game, GO, real cards, Pocket; no relay needed, no room is opened).
