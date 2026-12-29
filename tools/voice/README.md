# The natural voice of the chat
`public/ask.js` reads answers out loud (🔈). Two kinds of voices:
- **The device's own** (`speechSynthesis`): `voiceOf` picks the best sounding one of the wanted sex. Phones often have just one per language.
- **The natural voice** (`public/voice/worker.js`): Supertonic 3, five female and five male voices, runs on the device. The reader loads it once (about 140 MB) from jsDelivr, it then stays in the store `voice-1` and works offline. Not for Filipino and Chinese (the model can't speak them).

`files.json` lists the pieces with their SHA-256; anything that doesn't match is thrown away. For a new version: `npm pack` the packages `@3sln/donki-lle-voice-multi`, `-2`, `-3` and `onnxruntime-web`, copy `ort.wasm.bundle.min.mjs` to `public/voice/ort.mjs`, then run `files.py` (its first lines say how). Both versions of onnxruntime-web (the script and the `.wasm`) have to be the same.

Licences: model OpenRAIL-M (keep the name, the link and "made by a computer" in the panel; never let it imitate a real person), onnxruntime-web MIT.

`spoken` in `ask.js` turns an answer into sentences a person would say; the few words it needs per language are `sW` in `i18n-ask.js`. A hidden `<span hidden>` in an answer is only read out loud.
