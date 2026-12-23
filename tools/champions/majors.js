// majors.js <folder of majors_get.js>: public/champions/majors.json = the best teams of every big official tournament, words by number, plus how often each Pokémon got far per regulation.
// The sheets are read by the guide's own team reader, so public/ has to be served on port 8765. Stat Points are not on the sheets; the guide fills them in.
const fs = require('fs'), path = require('path'), {open} = require('./people/page.js'); const [,, dir] = process.argv, OUT = path.join(__dirname, '../../public/champions/majors.json');
const un = s => s.replace(/&#0?39;|&rsquo;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');
/* a team page as a pasted team */
function sheet(h) {
  const t = un(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n')).split('\n').map(x => x.trim()).filter(Boolean), a = t.indexOf('Standings'), b = t.indexOf('Copy to Clipboard'); const L = t.slice(a + 1, b < 0 ? undefined : b), I = L.map((x, i) => /^Ability:/.test(x) ? i : -1).filter(i => i >= 0), o = [];
  I.forEach((i, n) => { const nat = L.findIndex((x, j) => j > i && / Nature$/.test(x)), end = n + 1 < I.length ? I[n + 1] - 2 : L.length, mv = L.slice(nat + 1, end).slice(0, 4), ab = L[i].replace(/^Ability:\s*/, '') || L[i + 1]; o.push(`${L[i - 2]} @ ${L[i - 1].replace(/^@\s*/, '')}\nAbility: ${ab}\n${L[nat]}\n${mv.map(m => '- ' + m.replace(/^[-–]\s*/, '')).join('\n')}`); });
  return o.join('\n\n');
}
(async () => {
  const EV = JSON.parse(fs.readFileSync(path.join(dir, 'events.json'))), {b, p} = await open(), W = [], wi = x => { let i = W.indexOf(x); if (i < 0) i = W.push(x) - 1; return i; }, U = {}, out = [], miss = {}; let bad = 0;
  for (const [ei, e] of EV.entries()) {
    const R = [...fs.readFileSync(path.join(dir, `e${e.id}.html`), 'utf8').matchAll(/<tr data-rank="(\d+)" data-name="([^"]*)"[\s\S]*?<\/tr>/g)];
    const nm = R.map(r => [...r[0].matchAll(/data-tooltip="([^"]+)"><img class="pokemon"/g)].map(m => un(m[1])));
    const key = await p.evaluate(N => { const o = {}; for (const n of new Set(N.flat())) { const m = DBG('findMon')(n, ''); o[n] = m ? m.k : null; } return o; }, nm); for (const n in key) if (!key[n]) miss[n] = 1;
    const u = U[e.reg] = U[e.reg] || {n:0, t:0, a:{}, b:{}}; nm.forEach((L, i) => { const top = +R[i][1] <= 16; u.n++; if (top) u.t++; for (const k of new Set(L.map(n => key[n]).filter(Boolean))) { u.a[k] = (u.a[k] || 0) + 1; if (top) u.b[k] = (u.b[k] || 0) + 1; } });
    const T = R.map(r => ({pl:+r[1], by:un(r[2]), id:(/\/teams\/(\d+)/.exec(r[0]) || [])[1]})).filter(t => t.id && fs.existsSync(path.join(dir, `t${t.id}.html`))).map(t => (t.txt = sheet(fs.readFileSync(path.join(dir, `t${t.id}.html`), 'utf8')), t));
    const P = await p.evaluate(L => L.map(t => { DBG("FMT = 'd'"); const r = DBG('parseText')(t); return [r.out.map(m => [m.k, m.it, m.ab, m.nat, m.mv]), r.bad]; }), T.map(t => t.txt));
    T.forEach((t, i) => { const [M, B] = P[i]; if (B.length) console.log('typo on the sheet:', EV[ei].n, t.pl, B.join(', ')); if (M.length !== 6 || M.some(m => m[4].length < 1)) { bad++; if (bad < 6) console.log('left out', e.n, t.pl, B, M.length); return; } out.push([ei, t.pl, t.by, M.map(m => [m[0], wi(m[1]), wi(m[2]), wi(m[3]), m[4].map(wi)])]); });
  }
  await b.close(); const pc = (o, n) => Object.fromEntries(Object.entries(o).filter(x => x[1] / n >= .02).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v / n * 1000) / 10]));
  /* teams that were there before keep their rating (majors_rate.js) until it runs again */
  if (fs.existsSync(OUT)) { const O = JSON.parse(fs.readFileSync(OUT)), old = new Map(O.teams.map(t => [O.ev[t[0]].slice(0, 2) + t[1] + t[2], t[4]])); out.forEach(t => { const e = EV[t[0]], r = old.get([e.n, e.d] + t[1] + t[2]); if (r != null) t[4] = r; }); }
  fs.writeFileSync(OUT, JSON.stringify({ev:EV.map(e => [e.n, e.d, e.c, 'Reg ' + e.reg.toUpperCase(), e.p]), words:W, teams:out, use:Object.fromEntries(Object.entries(U).map(([r, u]) => ['Reg ' + r.toUpperCase(), {n:u.n, t:u.t, a:pc(u.a, u.n), b:pc(u.b, u.t)}]))}));
  console.log(out.length, 'teams', bad, 'left out', 'unknown:', Object.keys(miss).join(', ') || '-', fs.statSync(OUT).size, 'bytes');
})();
