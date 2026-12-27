// node tools/dex/dex.js : public/dex/dex.json, which Pokémon you can get in which main game (from the data of the main games guides). Run after a refresh of tools/main.
// Checks: every one of the 1,025 needs a way or a line in SPECIAL (looked up at Serebii, Nintendo Life, Bulbapedia, December 2026).
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public/'), J = f => JSON.parse(fs.readFileSync(P + f));
global.window = {}; require(P + 'main/packs.js'); require(P + 'main/list.js');
const EN = Object.keys(J('names.json')), G = window.MGL.filter(x => x.u).map(x => x.id), PK = Object.fromEntries(window.PACKS.map(p => [p.id, p]));
const PL = [], ME = [], EV = [], ix = (L, x) => { let i = L.indexOf(x); if (i < 0) i = L.push(x) - 1; return i; }, W = EN.map(() => []);
const flat = x => x.replace('♀', 'f').replace('♂', 'm').toLowerCase().replace(/[^a-zé]/g, ''), RARE = /swarm|Max Raid|outbreak|SOS|Space-time/i, odds = x => parseFloat(x) || (x ? 0 : 100);
G.forEach((id, gi) => {
  const g = PK[id].grp, d = J(`main/${g}/${id}.json`), D = J(`main/${g}/data.json`), dex = new Map(D.mons.map(m => [m[1], +m[0].split('-')[0]])), leg = {};
  for (const l of J(`main/${g}/world-${id}.json`).legends || []) (leg[l.k] = leg[l.k] || l);
  for (let n = 1; n <= EN.length; n++) {
    /* the normal form first; another form only if the game doesn't have the normal one */
    const ks = Object.keys(d.av).concat(Object.keys(d.enc), Object.keys(leg)).length ? D.mons.filter(m => +m[0].split('-')[0] === n && !/^(Mega|Gigantamax) /.test(m[1])).map(m => m[0]) : []; let w = null, form = 0;
    for (const k of ks.sort((a, b) => a.split('-')[1] - b.split('-')[1])) {
      let a = d.av[k] && d.av[k][1]; const e = (d.enc[k] || []).slice().sort((x, y) => (RARE.test(x[1]) - RARE.test(y[1])) || x[6] - y[6] || odds(y[2]) - odds(x[2]))[0];
      if (a && RARE.test(a[1]) && e) a = [e[0], e[1], 0, e[2]]; if (!a && e) a = [e[0], e[1], 0, e[2]]; if (!a && leg[k]) a = [leg[k].where, 'Fixed encounter', 0, 0];
      if (a && a[1] !== 'Form change') { w = a; const f = D.mons.find(m => m[0] === k)[1]; form = /^(Alolan|Galarian|Hisuian|Paldean) /.test(f) ? f : 0; break; }
    }
    if (!w) continue; const m = /^(Evolve|Breed) (.+)$/.exec(w[0]);
    let r; if (m) { const from = dex.get(m[2]); if (!from) throw new Error(id + ' ' + w[0]); if (from === n) continue; r = m[1] === 'Breed' ? [2, from] : flat(m[2]) === flat(EN[from - 1]) ? [1, from, ix(EV, w[1])] : [1, from, ix(EV, w[1]), m[2]]; } else r = [0, ix(PL, w[0]), ix(ME, w[1]), w[3] && w[3] !== '100%' ? w[3] : 0];
    if (form) r[4] = {f: form}, r[3] = r[3] || 0;
    const s = JSON.stringify(r), o = W[n - 1].find(x => JSON.stringify(x.slice(1)) === s); if (o) o[0].push(gi); else W[n - 1].push([[gi], ...r]);
  }
});
/* not in the data: [number, note, games] ; notes are texts of the page (dxN...) */
const SPECIAL = [[151, 'Mew', ['brilliant-diamond', 'shining-pearl']], [385, 'Jir', ['brilliant-diamond', 'shining-pearl']], [492, 'Sha', ['legends-arceus']], [719, 'Dia', ['legends-za']], [892, 'Urs', ['sword', 'shield']], [894, 'Reg', ['sword', 'shield']], [895, 'Reg', ['sword', 'shield']], [898, 'Cal', ['sword', 'shield']],
  [1009, 'Raid', ['scarlet']], [1010, 'Raid', ['violet']], [251, 'Evt', []], [494, 'Evt', []], [893, 'Evt', []]];
const S = {}; for (const [n, t, g] of SPECIAL) { if (W[n - 1].length) console.log('now in the data, line not needed:', n, EN[n - 1]); S[n] = [t, g.map(x => G.indexOf(x))]; }
const miss = EN.map((n, i) => [n, i + 1]).filter(([, i]) => !W[i - 1].length && !S[i]); if (miss.length) { console.log('no way for', miss.join('; ')); process.exitCode = 1; }
if (Object.values(S).some(x => x[1].includes(-1))) throw new Error('game id');
/* pictures: the entries of the main games' pics.json */
const pics = {v: '', p: {}, i: []}; for (const d of fs.readdirSync(P + 'main', {withFileTypes: true})) if (fs.existsSync(P + `main/${d.name}/pics.json`)) { const x = J(`main/${d.name}/pics.json`); pics.v = pics.v || x.v; for (let n = 1; n <= EN.length; n++) if (x.p[n + '-0']) pics.p[n + '-0'] = pics.p[n + '-0'] || x.p[n + '-0']; }
const noP = EN.filter((_, i) => !pics.p[i + 1 + '-0']); if (noP.length) console.log('no picture:', noP.join(', '));
fs.writeFileSync(P + 'dex/pics.json', JSON.stringify(pics));
/* names, places and methods per language, with the engine's own functions (core.js) */
const core = fs.readFileSync(P + 'bb2/engine/core.js', 'utf8'), cut = (a, b) => { const i = core.indexOf(a), j = core.indexOf(b, i); if (i < 0 || j < 0) throw new Error('core.js: ' + a); return core.slice(i, j + b.length); };
const FN = new Function('I18', 'LANG', 'NMS', 'LX', `const G = {grp: 'x', version: ''}; ${cut('const nm=', '\n').replace('let NMS={};', '')} const tr = (k, a) => (I18[k] || k).replace('{0}', a); ${cut('const LP=', '\n')}${cut('const LI=', '\n')}${cut('const LL=', '\n')}${cut('const LMe=', '\n')}${cut('const EVP=', '\n')}${cut('function LEv', "}).join(', ')}")} return {LP, LL, LMe, LEv};`);
for (const f of fs.readdirSync(P + 'bb2').filter(f => /^i18n.*\.js$/.test(f)).sort((a, b) => a.length - b.length)) if (f !== 'i18n-start.js') require(P + 'bb2/' + f); for (const l of ['ko', 'zh', 'zh-TW']) require(P + `lang/base-${l}.js`);
const forms = [...new Set(W.flat().flatMap(x => [x[5] && x[5].f, x[1] === 1 && x[4]]).filter(Boolean))];
for (const l of ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW']) {
  const N = {}; if (l !== 'en') for (const f of ['bb2', 'main']) for (const [k, v] of Object.entries(J(`${f}/names-${l}.json`))) N[k] = Object.assign(N[k] || {}, v);
  const I = window.I18N[l];
  const F = FN(I, l, N, {ko: x => x}), sp = (n, i) => { const x = F.LP(n.replace('’', "'")); if (n.startsWith('Nidoran')) { const o = J('names.json')[n].split('|'); return l === 'ja' ? o[0] : l === 'ko' ? o[1] : l === 'zh-TW' ? o[2] : l === 'zh' ? o[3] || o[2] : n; } return x === n.replace('’', "'") ? n : x; };
  const o = {n: EN.map(sp), p: PL.map(F.LL), m: ME.map(F.LMe), e: EV.map(F.LEv), f: Object.fromEntries(forms.map(f => [f, F.LP(f)])), sh: I.shS || window.I18N.pt.shS, cr: I.cryA || window.I18N.pt.cryA};
  if (l !== 'en') { const raw = o.e.filter((x, i) => x === EV[i] && !/^Lv/.test(x)), rm = o.m.filter((x, i) => x === ME[i]), rp = o.p.filter((x, i) => x === PL[i]); if (!/^(pt|fil)/.test(l)) console.log(l, 'same as English:', raw.length, raw.slice(0, 4).join(' / '), '| methods', rm.length, '| places', rp.length, rp.slice(0, 5).join(' / ')); else if (rm.length) console.log(l, 'methods', rm.join(' / ')); }
  fs.writeFileSync(P + `dex/n-${l}.json`, JSON.stringify(o));
}
fs.writeFileSync(P + 'dex/dex.json', JSON.stringify({n: EN, g: G, w: W, s: S})); console.log(EN.length, 'Pokémon,', G.length, 'games,', Math.round(fs.statSync(P + 'dex/dex.json').size / 1024), 'KB; most:', G.map((g, i) => [g, W.filter(w => w.some(x => x[0].includes(i))).length]).sort((a, b) => b[1] - a[1]).slice(0, 4).join(' | '));
