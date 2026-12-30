/* node tools/robot/texts.js : the texts of every guide. Reports names set twice with another text, texts missing in a language, and {0} places that don't match. Last line OK or how many problems */
const fs = require('fs'), vm = require('vm'), P = __dirname + '/../../public/', L9 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja'], ph = x => [...new Set(String(x).match(/\{\w*\}/g) || [])].sort().join();
let bad = 0; const say = (...a) => { bad++; console.log(...a); };
/* sc… = left from the removed screenshot scanner, shown nowhere; the engine's status line is replaced on purpose */
const OK = /^sc[A-Z]/, TW = new Set(['status']);
const B = ['', '-de', '-fr', '-es', '-it', '-pt', '-pt-PT', '-ja', '-fil', '-battle', '-game', '-view', '-start'].map(x => `bb2/i18n${x}.js`);
const load = F => { const w = {I18N: {}, addEventListener() {}, document: {addEventListener() {}}}; w.window = w; vm.createContext(w); const twice = []; for (const f of F) { const a = {...(w.I18N.en || {})}; vm.runInContext(fs.readFileSync(P + f, 'utf8'), w); for (const k in w.I18N.en) if (typeof a[k] === 'string' && a[k] !== w.I18N.en[k]) twice.push([k, f]); } return [w.I18N, twice]; };
/* a guide's own file may replace the engine's texts (main games, Champions), so only the engine's own files are checked for doubles */
load(B)[1].filter(x => !TW.has(x[0])).forEach(([k, f]) => say('set twice:', k, 'in', f));
for (const [g, F] of [['BB2', B], ['main games', [...B, 'main/i18n-main.js']], ['Champions', [...B, 'champions/i18n-champ.js']], ['GO', ['bb2/i18n-start.js', 'go/i18n-go.js']], ['Pokédex', ['bb2/i18n-start.js', 'dex/i18n-dex.js']]]) {
  const [T] = load(F); for (const l of L9) for (const k in T.en) { if (OK.test(k)) continue; const a = T.en[k], b = (T[l] || {})[k]; if (b == null) { if (l !== 'pt-PT' || (T.pt || {})[k] == null) say(g, l, 'missing:', k); } else if (typeof a === 'string' && ph(a) !== ph(b)) say(g, l, 'places differ:', k, ph(a), '|', ph(b)); }
}
const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(P + 'tcg/i18n-tcg.js', 'utf8').replace(/^\s*(const|let) /gm, 'var '), w);
for (const k in w.T) { const a = w.T[k]; if (!Array.isArray(a)) continue; if (a.length !== 9 || a.some(x => x == null || x === '')) say('cards missing:', k); a.forEach((x, i) => { if (ph(x) !== ph(a[0])) say('cards', L9[i], 'places differ:', k); }); }
/* online battles: 12 languages in one line */
vm.runInContext(fs.readFileSync(P + 'i18n-net.js', 'utf8'), w); for (const k in w.NETT) { const a = w.NETT[k]; if (a.length !== 12 || a.some(x => !x)) say('online battles missing:', k); a.forEach((x, i) => { if (ph(x) !== ph(a[0])) say('online battles', i, 'places differ:', k); }); }
/* the chat, the same way */
vm.runInContext(fs.readFileSync(P + 'i18n-ask.js', 'utf8'), w); for (const k in w.ASKT) { const a = w.ASKT[k]; if (a.length !== 12 || a.some(x => !x)) say('chat missing:', k); a.forEach((x, i) => { if (ph(x) !== ph(a[0])) say('chat', i, 'places differ:', k); }); }
/* the tutorial: title and text in every language */
vm.runInContext(fs.readFileSync(P + 'i18n-tour.js', 'utf8'), w); for (const k in w.TOURT) { const a = w.TOURT[k]; if (a.length !== 12 || a.some(x => !x) || new Set(a.map(x => x.split('|').length)).size > 1) say('tutorial missing:', k); }
/* the look: ☰ menu, Customize, the big card */
vm.runInContext(fs.readFileSync(P + 'i18n-look.js', 'utf8'), w); for (const k in w.LOOKT) { const a = w.LOOKT[k]; if (a.length !== 12 || a.some(x => !x)) say('look missing:', k); }
vm.runInContext(fs.readFileSync(P + 'i18n-app.js', 'utf8'), w); for (const k in w.APPT) { const a = w.APPT[k]; if (a.length !== 12 || a.some(x => !x) || a.some(x => ph(x) !== ph(a[0]))) say('app missing:', k); }
/* everything the tutorial says is recorded (python3 tools/voice/tour.py) */
const rec = require('../voice/tour.js').check(); if (rec.length) say('tutorial texts without a recording:', rec.length + ', e.g. ' + rec[0].slice(0, 2).join(': '));
console.log(bad ? bad + ' problems' : 'OK');
