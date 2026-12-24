/* A helper in the background: thinks about battles while the page stays smooth */
'use strict';
importScripts('sim-plan.js', 'sim-work.js'); const have = {};
onmessage = e => {
  const m = e.data, E = () => m.g === 'real' ? RSIM : PSIM;
  if (m.f) { if (!have[m.g]) importScripts(m.g + '-sim.js'); have[m.g] = 1; return E().init(m.f, m.t); }
  let r = null; try { r = WORK(E(), m); } catch (x) { r = null; } postMessage(r);
};
