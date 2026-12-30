# The natural voice of the chat
`public/ask.js` reads answers out loud (🔈). Two kinds of voices:
- **The device's own** (`speechSynthesis`): `voiceOf` picks the best sounding one of the wanted sex. Phones often have just one per language: then a man and a woman sound the same, and the panel says so. Never change the pitch to fake one, that sounds terrible.
- **The natural voice** (`public/voice/worker.js`): Supertonic 3, five female and five male voices, runs on the device. The reader loads it once (about 140 MB) from jsDelivr, it then stays in the store `voice-1` and works offline. Not for Filipino and Chinese (the model can't speak them).

How it starts at once (`sayNat` in `ask.js`, `worker.js`):
- The moment the answer is there, a short opening word ("So,", "Okay.") plays that was made in advance (`OPN`). The first two pieces of the answer are cut short, at a comma if need be, and are ready while it is heard.
- Two workers: the model works out every step twice (with the text and without it). `split` in `worker.js` takes the model file apart while loading, so that the second worker does the other half at the same time. Only with 4 cores and 4 GB or more; if it fails (`askVoice2` left behind, or an error) the voice goes on with one (`VO.h`).
- 4 or 5 steps, more of them near the end, and the last ones only with the text: fewer runs than 5 even steps and closer to a 24-step reference.
- The silence the model puts around every sentence (about half a second at both ends) is cut off (`trim`).

**The tutorial is recorded** (`public/voice/tour/`, a woman and a man, nothing to load first): `python3 tools/voice/tour.py <model folder>` records what is missing and writes `clips.json`; `tour.js` lists the texts. The file name comes from the words, so a changed text has no recording until the script has run again; until then the chat's voice reads it, and `tools/robot/texts.js` reports it.

`files.json` lists the pieces with their SHA-256; anything that doesn't match is thrown away. For a new version: `npm pack` the packages `@3sln/donki-lle-voice-multi`, `-2`, `-3` and `onnxruntime-web`, copy `ort.wasm.bundle.min.mjs` to `public/voice/ort.mjs`, then run `files.py` (its first lines say how). Both versions of onnxruntime-web (the script and the `.wasm`) have to be the same.

Licences: model OpenRAIL-M (keep the name, the link and "made by a computer" in the panel; never let it imitate a real person), onnxruntime-web MIT.

`spoken` in `ask.js` turns an answer into sentences a person would say; the few words it needs per language are `sW` in `i18n-ask.js`. A hidden `<span hidden>` in an answer is only read out loud.

**Samples of the ten voices** (`public/voice/tour/s/<voice>-<language>.webm`, voice 0-4 = women, 5-9 = men): the short sentence you hear when you tap 1 to 5 under 🔈 before the natural voice is loaded. `node tour.js s` lists them, `tour.py` records what is missing.
