/* Wild Pokémon, gifts and fixed encounters of the newest games, read from PKHeX's public data
   (github.com/kwsch/PKHeX, clone path in PKH). PokéAPI has no encounters for these games. */
const fs = require('fs'), PKH = process.env.PKH || '/home/user/kwsch/pkhex/PKHeX.Core/', W = PKH + 'Resources/legality/wild/', T = PKH + 'Resources/text/locations/', DATA = PKH + 'Legality/Encounters/Data/';
const linker = (f, w) => { const b = fs.readFileSync(W + f), n = b.readUInt16LE(2), o = []; for (let i = 0; i < n; i++) o.push(w === 2 ? b.subarray(b.readUInt16LE(4 + 2 * i), b.readUInt16LE(6 + 2 * i)) : b.subarray(b.readUInt32LE(4 + 4 * i), b.readUInt32LE(8 + 4 * i))); return o; };
const FILES = {bdsp: ['gen8b/text_bdsp_', '8b'], pla: ['gen8a/text_la_', '8a'], sv: ['gen9/text_sv_', '9'], za: ['gen9a/text_za_', '9a'], swsh: ['gen8/text_swsh_', '8'], lgpe: ['gen7/text_gg_', '7GG'], sm: ['gen7/text_sm_', ''], xy: ['gen6/text_xy_', ''], bw: ['gen5/text_bw2_', ''], hgss: ['gen4/text_hgss_', ''], rs: ['gen3/text_rsefrlg_', ''], gs: ['gen2/text_gsc_', '']};
const LC = {};
/* place names of a game in a language: number -> name ("" = no such place) */
function locs(g, lang) { const id = g + lang; if (LC[id]) return LC[id]; const o = {}; for (const off of ['00000', '02000', '03000', '30000', '40000', '60000']) { const f = T + FILES[g][0] + off + '_' + lang + '.txt'; if (!fs.existsSync(f)) continue; fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((l, i) => { if (l.trim()) o[+off + i] = l.trim().replace(/’/g, "'"); }); } return LC[id] = o; }
const RODS = {0: 'Grass', 1: 'Grass', 2: 'Surfing', 3: 'Old Rod', 4: 'Good Rod', 5: 'Super Rod', 6: 'Rock Smash', 7: 'Headbutt', 8: 'Honey tree'};
/* times of day in Scarlet and Violet: a set bit = does not appear then (midday, night, dusk, dawn) */
const svTime = t => { const d = !(t & 1), n = !(t & 2); return d && !n ? 'day' : n && !d ? 'night' : ''; };
function slots(g, ver) {
  const N = locs(g, 'en'), out = [];
  if (g === 'bdsp') for (const [f, ug] of [['encounter_' + ver + '.pkl', 0], ['encounter_' + ver + '_underground.pkl', 1]]) for (const a of linker('Gen8/' + f)) { const loc = a.readUInt16LE(0), ty = a[2]; for (let i = 4; i + 4 <= a.length; i += 4) { const s = a.readUInt16LE(i); out.push({sp: s & 0x3FF, form: s >> 11, place: N[loc], me: ug ? 'Grand Underground' : RODS[ty] || 'Grass', lo: a[i + 2], hi: a[i + 3]}); } }
  if (g === 'pla') for (const a of linker('Gen8/encounter_la.pkl')) { const n = a[0], ls = [...a.subarray(1, 1 + n)]; let p = n + 1; p += p & 1; const ty = a[p], c = a[p + 1]; p += 2; for (let i = 0; i < c; i++, p += 8) out.push({sp: a.readUInt16LE(p), form: a[p + 2], alpha: a[p + 3], lo: a[p + 4], hi: a[p + 5], place: N[ls[0]], all: ls.map(x => N[x]), me: ['Wild', 'Space-time distortion', 'Shaking tree or ore', 'Mass outbreak', 'Massive mass outbreak'][ty]}); }
  if (g === 'sv') for (const a of linker('Gen9/encounter_wild_paldea.pkl')) { const loc = a[0]; for (let i = 4; i + 8 <= a.length; i += 8) out.push({sp: a.readUInt16LE(i), form: a[i + 2], lo: a[i + 4], hi: a[i + 5], t: svTime(a[i + 6]), place: N[loc], me: 'Wild'}); }
  if (g === 'za') for (const [f, me] of [['encounter_za.pkl', 'Wild'], ['encounter_hyperspace_za.pkl', 'Hyperspace']]) for (const a of linker('Gen9/' + f, 2)) { const loc = a.readUInt16LE(0); for (let i = 4; i + 8 <= a.length; i += 8) out.push({sp: a.readUInt16LE(i), form: a[i + 2], lo: a[i + 4], hi: a[i + 5], alpha: a[i + 6] === 1 ? 1 : 0, place: N[loc], me}); }
  return out;
}
/* gifts, trades and fixed encounters: the lists in Encounters8b.cs and friends */
function fixed(g, ver) {
  const N = locs(g, 'en'), dir = {bdsp: 'Gen8/Encounters8b.cs', pla: 'Gen8/Encounters8a.cs', sv: 'Gen9/Encounters9.cs', za: 'Gen9/Encounters9a.cs', lgpe: 'Gen7/Encounters7GG.cs'}[g], out = []; let head = '';
  for (const l of fs.readFileSync(DATA + dir, 'utf8').split('\n')) { const c = /^\s*(?:\/\/|#region)\s*(.+)/.exec(l); if (c) { head = c[1].trim(); continue; } const s = /internal static readonly (\w+)/.exec(l); if (s) { head = ''; continue; }
    const m = /^\s*new\(([^)]*)\)\s*\{([^\n]*)\}/.exec(l); if (!m) continue; const a = m[1].split(',').map(x => x.trim()), o = {}; for (const q of m[2].matchAll(/(\w+) = ([\w.]+)/g)) if (!(q[1] in o)) o[q[1]] = q[2];
    if (o.FatefulEncounter) continue; let sp, form = +(o.Form || 0), lv; if (/^\d+$/.test(a[0])) { sp = +a[0]; form = +a[1] || 0; lv = +a[2]; } else if (a[0] === 'TradeNames') { sp = +(a[3] || o.Species); lv = +(a[4] || o.Level); if (a.length < 5) { sp = +o.Species; lv = +o.Level; } } else { sp = +o.Species; lv = +o.Level; }
    if (!sp) continue; const vs = a.find(x => /^(BD|SP|BDSP|SL|VL|SV|GP|GE|GG)$/.test(x)); if (vs && vs.length === 2 && !/^(SV|GG)$/.test(vs) && vs !== ver) continue;
    const trade = a[0] === 'TradeNames'; out.push({sp, form, lo: lv, hi: lv, place: N[+(o.Location || o.EggLocation || -1)] || (o.EggLocation ? N[+o.EggLocation] : '') || '', me: trade ? 'In-game trade' : o.EggLocation ? 'Egg gift' : o.IsRoaming ? 'Roaming' : o.FixedBall || /gift|starter|fossil/i.test(head) ? 'Gift' : 'Fixed encounter', head, note: (/\/\/\s*(.+)$/.exec(l) || [])[1] || '', alpha: o.IsAlpha ? 1 : 0}); }
  return out;
}
module.exports = {slots, fixed, locs, FILES};
if (require.main === module) { const [, , g, v] = process.argv, S = slots(g, v), F = fixed(g, v); console.log(S.length, 'slots', S.slice(0, 3)); const by = {}; for (const s of S) (by[s.place] = by[s.place] || new Set()).add(s.sp); console.log(Object.entries(by).map(([k, x]) => k + ':' + x.size).join(', ')); console.log(F.map(f => [f.sp, f.form, f.lo, f.place, f.me, f.head].join('|')).join('\n')); }
