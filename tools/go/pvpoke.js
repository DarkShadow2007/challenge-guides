// Loads PvPoke's simulator (clone of github.com/pvpoke/pvpoke) in node, for checks and for the matchup tables.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = PV => {
  const js = PV + '/src/js/', read = f => fs.readFileSync(js + f, 'utf8'), data = u => { const f = PV + '/src/' + u.replace(/^.*?data\//, 'data/').replace(/\?.*$/, ''); return JSON.parse(fs.readFileSync(f, 'utf8')); };
  const $ = () => ({on:() => $(), hide:() => $(), show:() => $(), find:() => $(), eq:() => $(), insertAfter:() => $(), length:0}); $.each = (a, f) => { if (Array.isArray(a)) a.forEach((x, i) => f.call(x, i, x)); else for (const k in a) f.call(a[k], k, a[k]); };
  const later = []; $.ajax = o => { if (o.success) later.push(() => o.success(data(o.url))); }; $.getJSON = (u, f) => f(data(u));
  const c = {$, jQuery:$, host:'https://x/', webRoot:'', siteVersion:'1', settings:{gamemaster:'gamemaster', defaultIVs:'gamemaster', animateTimeline:0}, console:{log() {}, error() {}, table() {}}, window:{location:{href:''}, localStorage:{getItem:() => null, setItem() {}}}, setTimeout, clearTimeout, setInterval, clearInterval, Math, JSON}; c.get = undefined; vm.createContext(c);
  for (const f of ['GameMaster.js', 'battle/timeline/TimelineEvent.js', 'battle/timeline/TimelineAction.js', 'training/DecisionOption.js', 'battle/DamageCalculator.js', 'battle/actions/ActionLogic.js', 'pokemon/Pokemon.js', 'pokemon/Player.js', 'battle/Battle.js']) if (fs.existsSync(js + f)) vm.runInContext(read(f), c, {filename:f}); else console.log('! missing', f);
  const run = s => vm.runInContext(s, c); run('var gm = GameMaster.getInstance(); var get = {};'); while (later.length) later.shift()();
  return {run, c};
};
