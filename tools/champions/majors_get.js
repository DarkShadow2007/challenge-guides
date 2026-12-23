// majors_get.js <folder> [top]: fetches the best teams of every big official Pokémon Champions tournament (Regionals, Internationals, Worlds) from limitlessvgc.com,
// one page a second; pages already there are kept. Needs the host limitlessvgc.com allowed. majors.js turns them into public/champions/majors.json
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'); const [,, dir, top] = process.argv; fs.mkdirSync(dir, {recursive:true});
const slp = ms => new Promise(r => setTimeout(r, ms)), get = async (u, f, again) => { const p = path.join(dir, f); if (!again && fs.existsSync(p) && fs.statSync(p).size > 2000) return fs.readFileSync(p, 'utf8'); await slp(900); for (let i = 0; i < 3; i++) { try { const t = execFileSync('curl', ['-sf', '-m', '25', 'https://limitlessvgc.com' + u], {maxBuffer:5e7}).toString(); fs.writeFileSync(p, t); return t; } catch (e) { await slp(4000); } } console.log('no answer', u); return ''; };
(async () => {
  const L = await get('/tournaments', 'list.html', 1), ev = [...L.matchAll(/<tr data-date="([^"]+)"\s+data-country="([^"]*)"\s+data-name="([^"]*)"\s+data-format="(m-[a-z])"\s+data-players="(\d+)"[\s\S]*?\/tournaments\/(\d+)/g)].map(m => ({d:m[1], c:m[2], n:m[3], reg:m[4], p:+m[5], id:+m[6]})); console.log(ev.length, 'events');
  fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify(ev));
  for (const e of ev) { const t = await get('/tournaments/' + e.id, 'e' + e.id + '.html'), rows = [...t.matchAll(/<tr data-rank="(\d+)"[\s\S]*?<\/tr>/g)].filter(r => +r[1] <= (+top || 32)); let n = 0; for (const r of rows) { const m = /\/teams\/(\d+)/.exec(r[0]); if (m && await get('/teams/' + m[1], 't' + m[1] + '.html')) n++; } console.log(e.n, e.reg, n); }
})();
