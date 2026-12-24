/* thinks about the next move in the background, so the page stays smooth */
importScripts('pocket-sim.js');
onmessage = e => { const m = e.data; if (m.f) return PSIM.init(m.f); let r; try { r = PSIM.think(m.S, m.ms); } catch (x) { r = []; } postMessage({id: m.id, r}); };
