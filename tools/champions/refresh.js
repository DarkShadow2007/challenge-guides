// Weekly refresh of the Champions guide in one go: node tools/champions/refresh.js [dl dir]
//  1. is there a newer regulation on Showdown? then stop (exit code 3): that needs a real update (convert.js, reg.json, texts)
//  2. download the newest Showdown stats and shared teams (pkmn/smogon), count the tournaments of the last 28 days (limitless.js)
//  3. usage, sets, meta teams, rising/falling (usage.js); singles moves to the current regulation by itself once its stats are out
//  4. check the result; anything odd: put the old files back and stop (exit code 1)
//  5. what an average tournament team scores in the page's "your team against the tournament teams" test (usage.d.tt), then team of the month for the formats whose teams changed (totm.js), then open the page and look for errors
// It changes only sets.json, winners.json, totm.json, history.json and mono.json in public/champions/. The page shows a "weekly refresh" news entry by itself.
const fs = require('fs'), path = require('path'), {execFileSync, spawn} = require('child_process');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'public/champions'), DL = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'champions-dl'));
const RG = JSON.parse(fs.readFileSync(__dirname + '/reg.json')), today = new Date().toISOString().slice(0, 10);
const read = f => JSON.parse(fs.readFileSync(path.join(OUT, f))), run = (f, a, env) => execFileSync('node', [path.join(__dirname, f), ...a], {env:{...process.env, ...env}, maxBuffer:1e9}).toString();
const curl = (u, f) => execFileSync('curl', ['-sSf', '--retry', '3', '--max-time', '120', '-o', f, u]);
const keep = {}; for (const f of ['sets.json', 'totm.json', 'winners.json', 'mono.json']) keep[f] = fs.readFileSync(path.join(OUT, f));
const stop = (msg, code) => { for (const f in keep) fs.writeFileSync(path.join(OUT, f), keep[f]); console.error('STOPPED, nothing changed: ' + msg); process.exit(code); };
const RAW = 'https://raw.githubusercontent.com/';
(async () => {
  fs.mkdirSync(DL, {recursive:true});
  curl(RAW + 'smogon/pokemon-showdown/master/config/formats.ts', DL + '/formats.ts');
  const L = [...fs.readFileSync(DL + '/formats.ts', 'utf8').matchAll(/\[Gen 9 Champions\] (?:VGC \d+|BSS) (Reg M-[A-Z])"/g)].map(m => m[1]).sort(), newest = L[L.length - 1];
  if (!newest) stop('no Champions format found in Showdown\'s format list', 1);
  if (newest > RG.reg || today > RG.to) stop(`the regulation changed (guide: ${RG.reg} until ${RG.to}, Showdown: ${newest}). Update the guide first, see README "New regulation".`, 3);
  for (const f of ['stats/gen9championsvgc2026', 'stats/gen9championsbattlestadiumsingles', 'teams/gen9championsou']) curl(`${RAW}pkmn/smogon/main/data/${f}.json`, `${DL}/${f.replace('/', '_')}.json`);
  console.log(run('limitless.js', [OUT, DL]).split('\n').filter(l => /tournaments|left out/.test(l)).join('\n'));
  try { console.log(run('mono.js', [OUT, DL]).trim().split('\n').pop()); } catch (e) { console.log('mono.json not updated: ' + String(e.message).split('\n')[0]); } // mono-type tournaments; keeps the tested teams (mono_rate.js)
  const old = JSON.parse(keep['sets.json']); run('usage.js', [OUT, DL], {UDATE:today});
  try { console.log(run('history.js', [DL]).trim().split('\n').pop()); } catch (e) { console.log('history.json not updated: ' + String(e.message).split('\n')[0]); } // the usage charts; not worth stopping for
  const J = read('sets.json'), D = read('data.json'), M = new Map(D.mons.map(m => [m[0], m])), src = J.usageSrc, bad = [];
  if (src.d.src !== 'lim' || src.d.reg !== RG.reg || src.d.teams < 500) bad.push('too few doubles teams: ' + src.d.teams);
  if (new Date(today) - new Date(src.d.to) > 5 * 864e5) bad.push('the newest tournament is from ' + src.d.to);
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), isNew = k => RG.new.includes(norm(M.get(k)[1]));
  for (const f of ['d', 's']) {
    const T = J.teams[f].filter(t => t.g !== 'a'), cur = src[f].reg === RG.reg;
    if (T.length < 5) bad.push(f + ': only ' + T.length + ' teams');
    for (const t of T) if (t.mons.length !== 6 || new Set(t.mons.map(m => (M.get(m.k) || [])[2])).size !== 6 || t.mons.some(m => !m.mv.length || (m.it && !D.items[m.it]))) bad.push(f + ' ' + t.id + ' is not a complete team');
    if (cur && !T.some(t => t.mons.some(m => isNew(m.k)))) bad.push(f + ': no Pokémon new in ' + RG.reg + ' in any team');
    if (old.usageSrc[f].reg === RG.reg && !cur) bad.push(f + ' went back to ' + src[f].reg);
  }
  const W = read('winners.json'); if (W.teams.length < 100) bad.push('only ' + W.teams.length + ' top tournament teams');
  if (Object.keys((J.usage.d.wr || {m:{}}).m).length < 30) bad.push('win rates are missing');
  if (Object.keys(J.usage.d.wd || {}).length < 30 || (J.usage.d.pr || []).length < 5) bad.push('items, moves or pairs are missing');
  if (bad.length) stop(bad.join('; '), 1);
  /* one web server for the test battles and the page check */
  let srv = null; try { execFileSync('curl', ['-sf', '--noproxy', '*', '-o', '/dev/null', 'http://localhost:8765/champions/']); } catch (e) { srv = spawn('python3', ['-m', 'http.server', '8765'], {cwd:path.join(ROOT, 'public'), stdio:'ignore'}); await new Promise(r => setTimeout(r, 1500)); }
  const end = () => { if (srv) srv.kill(); };
  try {
    const bat = L => JSON.stringify(L.map(t => [t.id, t.mons])), same = f => bat(J.teams[f]) === bat(old.teams[f]) && JSON.parse(keep['totm.json'])[f], F = ['d', 's'].filter(f => !same(f)).join('');
    console.log('test battles for:', F || 'nothing (same teams)');
    if (F) await new Promise((ok, no) => spawn('node', [path.join(__dirname, 'totm.js'), process.env.RRN || '100', F], {stdio:'inherit'}).on('exit', c => c ? no(new Error('totm.js failed')) : ok()));
    /* what an average top tournament team scores in the "your team against the tournament teams" test: four browsers, 8 random teams each: find the team's plan, then 200 battles */
    const {chromium} = require('playwright'), quiet = p => p.route(/raw\.githubusercontent/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
    const cal = await Promise.all([0, 1, 2, 3].map(async () => { const b = await chromium.launch(), p = await b.newPage(); await quiet(p); await p.goto('http://localhost:8765/champions/'); await p.waitForFunction(() => window.CHAMPX && window.SIMX, null, {timeout:60000}); await p.waitForTimeout(1500); const r = await p.evaluate(() => window.CHAMPX.ttCal(8)); await b.close(); return r; }));
    const cl = cal.flat(), avg = Math.round(cl.reduce((a, b) => a + b, 0) / cl.length * 100); console.log('average tournament team in the team test:', avg + '%', `(${cl.length} teams, ${Math.round(Math.min(...cl) * 100)}-${Math.round(Math.max(...cl) * 100)}%)`);
    if (!(avg >= 40 && avg <= 70)) throw new Error('the average in the team test is ' + avg + '%');
    J.usage.d.tt = avg; fs.writeFileSync(path.join(OUT, 'sets.json'), JSON.stringify(J));
    console.log(run('bias.js', ['75']).trim()); // which Pokémon the simulator overrates (for "fix my weak spot")
    try { console.log(run('beat_rising.js', [])); } catch (e) { console.log('who beats the rising ones: not updated: ' + String(e.message).split('\n')[0]); }
    const tm = read('totm.json'); tm.src = today; fs.writeFileSync(path.join(OUT, 'totm.json'), JSON.stringify(tm));
    const b = await chromium.launch(), p = await b.newPage({viewport:{width:412, height:900}}), errs = []; p.on('pageerror', e => errs.push(e.message));
    await quiet(p); await p.goto('http://localhost:8765/champions/'); const best = '[data-c="go:team:best"]'; await p.waitForSelector(best, {timeout:30000});
    for (const t of ['dex', 'battle', 'team', 'start']) { await p.click(`#nav [data-c="tab:${t}"]`); await p.waitForTimeout(400); }
    await p.locator(best + ':visible').first().click(); await p.waitForSelector('details.totm', {timeout:30000}); // "Best teams"
    const cards = await p.locator('.totm .tmf').count(); await b.close();
    if (errs.length || cards !== 2) throw new Error('page check: ' + (errs.join('; ') || cards + ' of 2 team of the month cards'));
    const N = k => M.get(k)[1];
    for (const f of ['d', 's']) { const u = J.usage[f], c = u.ch; console.log(`${f === 'd' ? 'DOUBLES' : 'SINGLES'} ${src[f].reg}${old.usageSrc[f].reg !== src[f].reg ? ' (NEW, was ' + old.usageSrc[f].reg + ')' : ''}: top ${u.top.slice(0, 5).map(x => N(x[0]) + ' ' + x[1] + '%').join(', ')}${c ? ' | up: ' + c.up.slice(0, 3).map(r => `${N(r[0])} ${r[2]}>${r[1]}`).join(', ') + ' | down: ' + c.dn.slice(0, 3).map(r => `${N(r[0])} ${r[2]}>${r[1]}`).join(', ') : ''} | team of the month: ${tm[f].top.mons.map(N).join(', ')} (${tm[f].top.w}%)`); }
    console.log('DONE, ready to commit: public/champions/sets.json, winners.json, totm.json, history.json, mono.json');
  } catch (e) { end(); stop(e.message, 1); }
  end();
})();
