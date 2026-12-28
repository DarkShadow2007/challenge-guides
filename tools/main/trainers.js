// Which trainer picture belongs to which big battle -> public/main/trainers.js (names only, no pictures: the page loads them from Pokémon Showdown).
// node tools/main/trainers.js [saved copy of https://play.pokemonshowdown.com/sprites/trainers/] [folder for the pictures]   (after new games or battles; lists what has no picture)
// Rules of that collection: use the sprites unedited and name the artist. The artist of every picture is kept (`a`), the page shows it with the open battle and at the bottom of the start page.
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public/main/');
(async () => {
  const h = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : await (await fetch('https://play.pokemonshowdown.com/sprites/trainers/')).text();
  const A = {}; for (const m of h.matchAll(/<figure id="([\w-]+)\.png">[\s\S]*?<\/figure>/g)) A[m[1]] = (/<br \/>by ([^<]+)</.exec(m[0]) || [])[1] || '';
  if (Object.keys(A).length < 1000) throw new Error('page changed?');
  global.window = {}; require(P + 'packs.js');
  /* endings to try per game, best first: the look of the game itself, then the plain picture */
  const X = {rb: ['-gen1rb', '-gen1'], yellow: ['-gen1'], gs: ['-gen2'], crystal: ['-gen2'], rs: ['-gen3rs', '-rse', '-gen3'], emerald: ['-gen3', '-rse'], frlg: ['-gen3'], dp: ['-gen4dp', '-gen4'], platinum: ['-gen4pt', '-gen4', '-gen4dp'], hgss: ['-gen4'],
    bw: ['-gen5bw'], b2w2: ['-gen5bw2'], xy: ['-gen6xy', '-gen6'], oras: ['-gen6'], sm: ['-gen7'], usum: ['-usum', '-gen7'], lgpe: ['-lgpe', '-gen7'], swsh: ['-gen8'], bdsp: [], pla: ['-hisui'], sv: ['-gen9'], za: ['-lza']};
  const id = n => n.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase(), R1 = /Lab|Pallet|Route 22|Cerulean/;
  /* pictures whose name doesn't follow the rule: [game group, title, name, place, team] => picture(s) */
  const SP = (g, t, n, pl, team, seen, vi) => {
    if (n === 'Blue' && t !== 'Leader' && /^(rb|yellow|frlg)$/.test(g)) { const e = X[g][0]; if (t === 'Champion') return 'blue' + (g === 'rb' ? '-gen1rbchampion' : g === 'yellow' ? '-gen1champion' : '-gen3champion'); return seen < 3 ? 'blue' + e : 'blue' + (g === 'rb' ? '-gen1rbtwo' : g === 'yellow' ? '-gen1two' : '-gen3two'); }
    if (n === 'Executive') return team.includes('Arbok') ? 'rocketexecutivef-gen2' : 'rocketexecutive-gen2';
    if (n === 'Silver' && /^(gs|crystal)$/.test(g) && pl === 'Mt. Moon') return 'silver-gen2kanto';
    if (n === 'Jessie & James') return g === 'yellow' ? 'jessiejames-gen1' : 'teamrocket';
    if (n === 'May / Brendan') return g === 'rs' ? 'may-gen3rs,brendan-gen3rs' : g === 'emerald' ? 'may-gen3,brendan-gen3' : 'may,brendan';
    if (n === 'Tate & Liza') return g === 'oras' ? 'tateandliza-gen6' : 'tateandliza-gen3';
    if (n === 'Akari / Rei') return 'akari,rei'; if (n === 'Serena / Calem') return 'serena,calem'; if (n === 'Taunie / Urbain') return 'taunie,urbain';
    if (n === 'Kimono Girls') return 'kimonogirl'; if (n === 'Shadow') return 'shadowtriad'; if (n === 'Philippe') return 'phillipe';
    if (g === 'oras' && n === 'Drake') return 'drake-gen3';
    if (g === 'sv') { if (n === 'Nemona') return vi ? 'nemona-v' : 'nemona-s'; if (n === 'Arven') return vi ? 'arven-v' : 'arven-s'; if (n === 'Clavell') return 'clavell-s'; if (t === 'AI Professor') return n === 'Sada' ? 'sada-ai' : 'turo-ai'; if (t === 'BB League Champion') return 'kieran-champion'; }
    if (g === 'swsh') { if (n === 'Marnie' && t !== 'Pokémon Trainer') return 'marnie-league'; if (n === 'Bede' && t === 'Champion Cup') return 'bede-leader'; }
    if (g === 'usum' && n === 'Archie') return 'archie-usum'; if (g === 'usum' && n === 'Maxie') return 'maxie-gen6';
    if (g === 'pla' && n === 'Volo') return t === 'Ginkgo Guild' ? 'volo-ginkgo' : 'volo';
    if (g === 'lgpe' && n === 'Green') return 'green'; if (g === 'lgpe' && n === 'Blue') return 'blue-lgpe';
    return null;
  };
  const WILD = /^(Titan|Noble Pokémon|Legendary Pokémon|Wild Pokémon|Rogue Mega Evolution)$|^Totem Pokémon Kommo-o$/;
  const out = {}, a = {}, miss = {}; let n = 0, ok = 0;
  for (const k of window.PACKS) {
    const v = JSON.parse(fs.readFileSync(P + k.grp + '/' + k.id + '.json')), seen = {};
    out[k.id] = v.bosses.map(b => {
      const [t, nm, , , , V, pl] = b; if (WILD.test(t) || WILD.test(t + ' ' + nm)) return 0; n++;
      const s = seen[t + nm] = (seen[t + nm] || 0) + 1, team = V[0][1].map(x => x[1]);
      const one = x => { const y = x === 'Lt. Surge' ? 'ltsurge' : id(x); for (const e of [...(X[k.grp] || []), '']) if (y + e in A) return y + e; return null; };
      const r = SP(k.grp, t, nm, pl, team, s - 1, k.id === 'violet') || (one(nm) || nm.split(/ [&\/] |, /).map(z => one(z === 'Grunt' ? (/Aqua/.test(t) ? 'aquagrunt' : 'magmagrunt') : z)).filter(Boolean).join(','));
      const L = r.split(',').filter(x => x in A); if (!L.length) { (miss[t + ' ' + nm] = miss[t + ' ' + nm] || []).push(k.id); return 0; }
      ok++; for (const x of L) a[x] = A[x]; return L.join(','); });
  }
  /* ordinary trainers: one picture per class ('class' or 'class|f' / 'class|m' for the ones with both); a class with both and no hint which = both pictures */
  const FX = {rb: 1, yellow: 1, gs: 2, crystal: 2, rs: 3, emerald: 3, frlg: 3, dp: 4, platinum: 4, hgss: 4, bw: 5, b2w2: 5, xy: 6, oras: 6, sm: 7, usum: 7, lgpe: 7, swsh: 8, bdsp: 8, sv: 9, za: 9};
  const CN = {Cooltrainer: 'acetrainer', 'Jr. Trainer': 'jrtrainer', 'Poké Fan': 'pokefan', 'Police Officer': 'policeman', 'Cue Ball': 'cueball', 'Team Rocket Grunt': 'rocketgrunt', 'Team Magma Grunt': 'magmagrunt', 'Team Aqua Grunt': 'aquagrunt', 'Team Galactic Grunt': 'galacticgrunt', 'Team Plasma Grunt': 'plasmagrunt', 'Team Flare Grunt': 'flaregrunt', 'Team Skull Grunt': 'skullgrunt', 'Team Yell Grunt': 'yellgrunt', 'Aether Foundation Employee': 'aetheremployee', 'Free Diver': 'freediver', 'Cool Couple': 'acetrainercouple', 'Furisode Girl': 'furisodegirl-black', 'Macro Cosmos': 'macrocosmos', Rancher: 'rancher', Fisherman: 'fisherman', 'Crush Kin': 'crushkin', 'Sis & Bro': 'sisandbro', 'Old Couple': 'oldcouple', 'Kitakami Ogre Clan': 'ogreclan', 'Pokémon Ranger': 'pokemonranger', 'School Kid': 'schoolkid', 'Fairy Tale Girl': 'fairytalegirl', 'Team Star Grunt': 'stargrunt', Expert: 'expert', 'Aether Foundation': 'aetherfoundation', 'Ruin Maniac': 'ruinmaniac', 'PI': 'pi', Commander: 'galacticcommander', 'Sr. & Jr.': 'srandjr', Glitterati: 'socialite', 'The Riches': 'richboy'}, NOP = /^(Leader|Elite Four|Champion|Rival|Pokémon Trainer|Student|Triathlete|Captain|Expert Pair)$/, clsM = {}, c = {};
  for (const k of window.PACKS) { const f = P + k.grp + '/world-' + k.id + '.json'; if (!fs.existsSync(f)) continue; const w = JSON.parse(fs.readFileSync(f)); for (const ar of w.areas) for (const t of ar.tr || []) { if (!/^r/.test(t.v[0][2] || '')) continue;
    if (NOP.test(t.c)) { const y = id(t.n); for (const e of [...(X[k.grp] || []), '']) if (t.n && y + e in A) { const K = t.c + '~' + t.n; (c[k.grp] = c[k.grp] || {})[K] = y + e; a[y + e] = A[y + e]; break; } continue; }
    const K = t.c + (t.sx ? '|' + t.sx : ''); if ((c[k.grp] || {})[K]) continue; const y = CN[t.c] || id(t.c), g = FX[k.grp], E = [...(X[k.grp] || []), ...(g < 5 ? [g, g - 1, g + 1] : [g, g + 1, g - 1]).filter(n => n !== 5).map(n => '-gen' + n), '', '-gen' + (g - 2), '-gen3', '-gen4', '-gen1'];
    const both = E.some(e => y + 'f' + e in A), Y = t.sx === 'f' ? (both ? y + 'f' : y) : y; let q = null; const see = y => { for (const e of E) if (y + e in A) return y + e; return null; }; q = t.sx || !both ? see(Y) : [see(y), see(y + 'f')].filter(Boolean).join() || null;
    if (q) { (c[k.grp] = c[k.grp] || {})[K] = q; for (const z of q.split(',')) a[z] = A[z]; } else clsM[t.c] = (clsM[t.c] || 0) + 1; } }
  const AR = [...new Set(Object.values(a).filter(Boolean))].sort((x, y) => x.localeCompare(y)), pa = {}; for (const x in a) if (a[x]) pa[x] = AR.indexOf(a[x]);
  /* p: picture(s) per battle in the order of the game's data, a: artist of a picture (number in n; none = drawn by the game's makers) */
  const B = JSON.parse(require('child_process').execFileSync('python3', [path.join(__dirname, 'trainers_box.py'), process.argv[3] || path.join(require('os').tmpdir(), 'trainer-pics')], {input: Object.keys(a).join(' '), maxBuffer: 1e7}));
  const bx = {}; for (const x in a) bx[x] = B[x].join();   // b: the part of the picture with the figure (x, y, width, height of 80 x 80)
  fs.writeFileSync(P + 'trainers.js', '/* written by tools/main/trainers.js */\nwindow.MGT=' + JSON.stringify({u: 'https://play.pokemonshowdown.com/sprites/trainers/', p: out, c, a: pa, n: AR, b: bx}) + ';\n');
  console.log(ok + ' of ' + n + ' battles with a picture,', Object.keys(a).length, 'pictures,', AR.length, 'artists: ' + AR.join(', ')); console.log('none:', JSON.stringify(miss)); console.log('classes without a picture:', Object.entries(clsM).sort((x, y) => y[1] - x[1]).map(x => x.join(' ')).join(', '));
})();
