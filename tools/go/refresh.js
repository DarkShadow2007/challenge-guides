// The monthly update of the Pokémon GO guide in one go (about 3 minutes): node tools/go/refresh.js <folder for downloads>
//  1. newest PvPoke (rankings, attacks, cups), game master and game texts  2. data, names, pictures of new Pokémon, raid list for offline  3. checks; anything odd: every old file comes back, exit code 1
// Last line: "DONE ..." (commit public/go), "NOTHING NEW" (nothing to commit but live.json) or "STOPPED ...".
const fs = require('fs'), path = require('path'), {execFileSync, spawn} = require('child_process'), OUT = 'public/go/', DIR = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'go-refresh')), RAW = 'https://raw.githubusercontent.com/';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), files = () => fs.readdirSync(OUT).filter(f => /\.json$/.test(f)).concat(fs.readdirSync(OUT + 'l').map(f => 'l/' + f)), keep = new Map(files().map(f => [f, fs.readFileSync(OUT + f)]));
const back = () => { for (const f of files()) if (!keep.has(f)) fs.unlinkSync(OUT + f); for (const [f, b] of keep) fs.writeFileSync(OUT + f, b); }, stop = m => { back(); console.log('STOPPED, nothing changed: ' + m); process.exit(1); };
const git = (...a) => execFileSync('git', a, {stdio:['ignore', 'pipe', 'pipe'], maxBuffer:1 << 28}).toString().trim(), node = (...a) => { const r = execFileSync('node', a, {maxBuffer:1 << 28}).toString().trim(); console.log('> ' + a[0] + '\n' + r.split('\n').slice(-6).map(x => x.slice(0, 260)).join('\n')); return r; };
const get = async (u, f) => { for (let n = 0; ; n++) { try { const r = await fetch(RAW + u); if (!r.ok) throw new Error('HTTP ' + r.status); fs.mkdirSync(path.dirname(f), {recursive:true}); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); return; } catch (e) { if (n > 2) throw new Error(u + ': ' + e.message); await new Promise(r => setTimeout(r, 3000 * (n + 1))); } } };
const clone = (url, d, ...a) => { if (!fs.existsSync(d)) git('clone', '-q', '--depth', '1', '--filter=blob:none', ...a, url, d); };
(async () => {
  fs.mkdirSync(DIR, {recursive:true}); const old = J(OUT + 'data.json'), oldL = Object.fromEntries(old.L.map(l => [l.id, J(OUT + `l/${l.id}.json`)]));
  const PV = path.join(DIR, 'pvpoke'), GM = path.join(DIR, 'gm'), TX = path.join(DIR, 'txt');
  clone('https://github.com/pvpoke/pvpoke', PV, '--sparse'); git('-C', PV, 'sparse-checkout', 'set', 'src/js', 'src/data');
  await get('PokeMiners/game_masters/master/latest/latest.json', GM + '/latest/latest.json');
  for (const l of ['english', 'german', 'french', 'spanish', 'italian', 'brazilianportuguese', 'japanese', 'korean', 'chinesetraditional']) await get(`PokeMiners/pogo_assets/master/Texts/Latest%20APK/JSON/i18n_${l}.json`, `${TX}/${l}.json`);
  node('tools/go/convert.js', PV, GM, TX); const now = J(OUT + 'data.json'), P = J(OUT + 'pics.json');
  if (now.mons.some(m => !P.p[m[0]])) { const SP = path.join(DIR, 'sprites'); if (!fs.existsSync(SP)) { git('init', '-q', SP); git('-C', SP, 'remote', 'add', 'origin', 'https://github.com/smogon/sprites'); } git('-C', SP, 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', P.v); git('-C', SP, 'update-ref', 'HEAD', 'FETCH_HEAD'); node('tools/pics.js', 'public/go', SP); }
  node('tools/go/live.js');
  /* ---- checks ---- */
  const bad = [], pics = J(OUT + 'pics.json').p, main = ['great', 'ultra', 'master'];
  old.mons.forEach((m, i) => { if (now.mons[i][0] !== m[0] || now.mons[i][1] !== m[1]) bad.push(`place ${i}: ${m[1]} is now ${now.mons[i][1]}`); }); old.mv.forEach((m, i) => { if (now.mv[i].id !== m.id) bad.push(`attack place ${i}: ${m.id}`); });
  const lost = now.mons.filter((m, i) => m[10].no && old.mons[i] && !old.mons[i][10].no); if (lost.length > 10) bad.push(lost.length + ' Pokémon gone');
  for (const m of now.mons) if (m[3].some(x => x < 0) || !m[7].length || [...m[7], ...m[8]].some(x => x == null || !now.mv[x]) || !(m[4] > 0 && m[5] > 0 && m[6] > 0)) bad.push('odd values: ' + m[1]);
  for (const id of main.concat('little')) if (!now.L.some(l => l.id === id)) bad.push('league missing: ' + id);
  for (const l of now.L) { const R = J(OUT + `l/${l.id}.json`); if (R.length < 30 || main.includes(l.id) && R.length < 400) bad.push(`${l.id}: only ${R.length}`); if (R.some(r => !now.mons[r[0] >> 1] || r[2].some(x => !now.mv[x]))) bad.push(l.id + ': unknown Pokémon or attack'); }
  if (bad.length) stop(bad.slice(0, 8).join('; '));
  const same = await Promise.all([1500, 2500, 10000].map(c => new Promise(ok => { const p = spawn('node', ['tools/go/check.js', PV, '300', c]); let s = ''; p.stdout.on('data', x => s += x); p.on('close', () => ok(+(/same: (\d+) of/.exec(s) || [])[1] || 0)); })));
  console.log('battles that end like in PvPoke (of 300 each):', same.join(' ')); if (Math.min(...same) < 285) stop('battles end differently than in PvPoke: a rule or a new kind of attack changed, look at sim.js');
  /* ---- what changed ---- */
  const nm = (D, k) => D.mons[k >> 1][1] + (k & 1 ? ' (Shadow)' : ''), fresh = now.mons.slice(old.mons.length).filter(m => !m[10].no).map(m => m[1]), out = now.mons.filter((m, i) => !m[10].no && old.mons[i] && old.mons[i][10].no).map(m => m[1]);
  console.log('new Pokémon:', fresh.concat(out).join(', ') || 'none'); console.log('no picture for:', now.mons.filter(m => !pics[m[0]] && !m[10].no).map(m => m[1]).join(', ') || 'none');
  console.log('new attacks:', now.mv.slice(old.mv.length).map(m => m.n).join(', ') || 'none'); const ch = old.mv.map((m, i) => [m, now.mv[i]]).filter(([a, b]) => ['p', 'e', 'g', 'd', 'bc'].some(k => a[k] !== b[k]) || JSON.stringify([a.bs, a.bo]) !== JSON.stringify([b.bs, b.bo])); console.log('changed attacks:', ch.map(([a, b]) => `${b.n} (power ${a.p}→${b.p}, energy ${a.e || a.g}→${b.e || b.g})`).join(', ') || 'none');
  console.log('cups:', now.L.filter(l => l.t).map(l => l.t).join(', ') || 'none', '| over:', old.L.filter(l => !now.L.some(x => x.id === l.id)).map(l => l.t || l.id).join(', ') || 'none');
  let moved = 0; for (const id of main) { const A = new Map(oldL[id].map((r, i) => [r[0], i])), R = J(OUT + `l/${id}.json`), X = R.slice(0, 150).map((r, i) => [r[0], i, (A.has(r[0]) ? A.get(r[0]) : 999) - i]).filter(x => x[2]), B = new Map(R.map((r, i) => [r[0], i])), dn = oldL[id].slice(0, 30).map((r, i) => [r[0], i, i - (B.has(r[0]) ? B.get(r[0]) : 999)]).filter(x => x[2] < -15).sort((a, b) => a[2] - b[2]); moved += X.length;
    console.log(`${id}: first ${R.slice(0, 5).map(r => nm(now, r[0])).join(', ')} | up: ${X.filter(x => x[1] < 40 && x[2] > 15).slice(0, 5).map(x => `${nm(now, x[0])} (now ${x[1] + 1})`).join(', ') || '–'} | down: ${dn.slice(0, 5).map(x => `${nm(now, x[0])} (was ${x[1] + 1})`).join(', ') || '–'}`); }
  const diff = files().filter(f => f !== 'live.json' && (!keep.has(f) || !keep.get(f).equals(fs.readFileSync(OUT + f)))); console.log(diff.length ? `DONE, data of ${now.v}, ${diff.length} files changed` : 'NOTHING NEW since ' + old.v);
})().catch(e => stop(String(e.message || e).slice(0, 400)));
