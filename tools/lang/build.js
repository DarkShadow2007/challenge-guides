/* node tools/lang/build.js : public/lang/<part>-<ko|zh|zh-TW>.js from tools/lang/texts/<part>.txt (key|한국어|简体中文[|繁體中文]).
   Traditional Chinese comes from OpenCC + tw.txt unless a line brings its own. Checks every text against the English one. */
const fs = require('fs'), vm = require('vm'), OC = require('./occ.js'), P = __dirname + '/../../public/', LS = ['ko', 'zh', 'zh-TW'];
/* the English texts, read from the guides */
const w = {document: {}, navigator: {}, addEventListener() {}}; w.window = w; vm.createContext(w); const run = f => vm.runInContext(fs.readFileSync(P + f, 'utf8'), w);
for (const f of ['bb2/i18n.js', 'bb2/i18n-battle.js', 'bb2/i18n-game.js', 'bb2/i18n-view.js']) if (fs.existsSync(P + f)) run(f); const base = {...w.I18N.en}; run('champions/i18n-champ.js'); const ch = {...w.I18N.en}; run('bb2/i18n-start.js'); const start = {...w.I18N.en};
run('go/i18n-go.js'); const go = {...w.I18N.en}; run('dex/i18n-dex.js'); const all = {...base, ...ch, ...start, ...w.I18N.en};
const main = Object.fromEntries(fs.readFileSync(__dirname + '/../main/i18n.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#' && x.includes('|')).map(x => { const i = x.indexOf('|'); return [x.slice(0, i), x.slice(i + 1).split('|')[0]]; }));
const ph = s => (String(s).match(/\{\w+\}|<\/?\w+/g) || []).sort().join(' '); let bad = 0; const say = (...a) => { bad++; console.log(...a); };
for (const f of fs.readdirSync(__dirname + '/texts')) { const part = f.replace('.txt', ''), T = {ko: {}, zh: {}, 'zh-TW': {}};
  for (const l of fs.readFileSync(__dirname + '/texts/' + f, 'utf8').split('\n')) { if (!l || l[0] === '#') continue; const [k, ko, zh, tw] = l.split('|'); if (!ko || !zh) say(part, k, 'is not complete'); if (k in T.ko) say(part, k, 'twice');
    T.ko[k] = ko; T.zh[k] = zh; T['zh-TW'][k] = tw || OC.tw(zh); const en = part === 'main' ? main[k] : part === 'home' || part === 'tcg' ? null : ({base, ch, start, go}[part] || all)[k] ?? all[k]; if (en != null) for (const L of LS) if (ph(en) !== ph(T[L][k])) say(part, k, L, 'placeholders:', ph(en), '/', ph(T[L][k])); if (ph(ko) !== ph(zh)) say(part, k, 'ko/zh placeholders', ph(ko), '/', ph(zh)); }
  for (const L of LS) { const j = JSON.stringify(T[L]).replace(/\u2028|\u2029/g, ''); fs.writeFileSync(P + `lang/${part}-${L}.js`, part === 'main' ? `mgTexts({${JSON.stringify(L)}:${j}});\n` : `(window.I18N=window.I18N||{})[${JSON.stringify(L)}]=Object.assign(window.I18N[${JSON.stringify(L)}]||{},${j});\n`); }
  console.log(part, Object.keys(T.ko).length, 'texts'); }
console.log(bad ? bad + ' problems' : 'all fine');
