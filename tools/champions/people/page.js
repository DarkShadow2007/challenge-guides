// the guide's page with a way into the simulator's own functions (for the learning tools only; the site itself is untouched)
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, '../../../public');
exports.open = async (guide = 'champions') => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page error', e.message)); p.on('console', m => m.type() === 'log' && console.log(m.text()));
  await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
  await p.addInitScript(() => { try { localStorage.setItem('ch:tour', '1'); } catch (e) {} });
  await p.route(/\/sim\.js/, r => { const t = fs.readFileSync(PUB + '/bb2/sim.js', 'utf8'), i = t.indexOf('return {\n  render,'); r.fulfill({contentType:'text/javascript', body:(t.slice(0, i) + 'window.SDBG = s => eval(s);\n' + t.slice(i)).replace('const N = PNP.n && PNP.n[s]', '/* NOQ: a network under test leaves the planning its own network, as on the site */ const N = !(PLD && window.NOQ) && PNP.n && PNP.n[s]')}); });
  if (guide === 'champions') await p.route(/\/champ\.js/, r => { const t = fs.readFileSync(PUB + '/champions/champ.js', 'utf8'), i = t.indexOf('window.CHAMPX = {'); r.fulfill({contentType:'text/javascript', body:t.slice(0, i) + 'window.DBG = s => eval(s);\n' + t.slice(i)}); });
  await p.goto('http://localhost:8765/' + (guide.startsWith('main:') ? 'main/play/?g=' + guide.slice(5) : guide + '/')); await p.waitForFunction(() => window.SDBG, null, {timeout:20000}); await p.waitForTimeout(1200);
  await p.evaluate(async src => { await window.SDBG('loadFx()'); window.SDBG(src); }, fs.readFileSync(__dirname + '/scope.js', 'utf8'));
  if (guide === 'champions') await p.evaluate(() => { HX.sets = DBG('SETS'); });
  return {b, p};
};
