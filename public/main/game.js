/* GAME PACK for the main games: one page for all of them, ?g=emerald picks the game.
   Everything that differs per game comes from packs.js and the data folders, both written by tools/main/convert.js.
   The engine itself (sim.js, world.js, engine/) is the one of the Boundless Black 2 guide. */
(() => {
  const L = window.PACKS || [], q = new URLSearchParams(location.search).get('g'), P = L.find(p => p.id === q);
  if (!P) { location.replace('../'); return; }   // no game chosen: to the list of games
  const D = '../' + P.grp + '/', gen = P.gen;
  const lang = () => { try { return JSON.parse(localStorage.getItem('mg:lang')) || 'en'; } catch (e) { return 'en'; } };   // one language for all main games
  /* save files (Gen 1 to 5): gen = own reader in bb2/engine/save-gens.js (Gen 5 is read like Black 2), ver = the game by the version number a Gen 4 / 5 save carries (games = this game's) or by the kind of save the older readers tell apart, badges = whose badge each bit is, in the game's own order */
  const JO = a => ['Falkner', 'Bugsy', 'Whitney', 'Morty', a, a === 'Jasmine' ? 'Chuck' : 'Jasmine', 'Pryce', 'Clair', 'Brock', 'Misty', 'Lt. Surge', 'Erika', 'Janine', 'Sabrina', 'Blaine', 'Blue'],
    SI = ['Roark', 'Gardenia', 'Maylene', 'Crasher Wake', 'Fantina', 'Byron', 'Candice', 'Volkner'], VR = { 7: 'heartgold', 8: 'soulsilver', 10: 'diamond', 11: 'pearl', 12: 'platinum', 20: 'white', 21: 'black', 22: 'white2', 23: 'black2', gs: 'gold', crystal: 'crystal', rs: 'ruby', emerald: 'emerald', frlg: 'firered' }, GN = +Object.keys(VR).find(k => +k && VR[k] === P.id),
    SV = gen > 5 ? {} : Object.assign({ ver: VR, badges: P.grp === 'gs' || P.grp === 'crystal' ? JO('Jasmine') : P.grp === 'hgss' ? JO('Chuck') : gen === 4 ? SI : P.leaders.slice(0, 8), flags: null },
      gen < 5 ? { gen } : { tmItems: [], misc: P.grp === 'bw' ? 0x21200 : 0x21100 }, GN ? { games: [GN] } : {});
  document.body.classList.add(gen < 6 ? 'sv' : 'sh'); /* sv = save files, sh = photos of the party */
  window.GAME = {
    id: 'mg-' + P.id, grp: P.grp, pack: P, gen, get name() { return mgFull(P.id, lang()); }, version: '1.0', build: '2026-12-25',
    source: { repo: 'https://github.com/PokeAPI/pokeapi', checked: '2026-12-25' },
    storage: 'mg-' + P.id + ':',            // prefix of everything saved in the visitor's browser. Never change it
    langKey: 'mg:lang',
    backupApp: 'mg-' + P.id + '-guide',
    files: { data: D + 'data.json', world: D + 'world-' + P.id + '.json', fx: D + 'fx.json', names: '../../bb2/names-', names2: '../names-', pics: D + 'pics.json', save: gen < 6 ? '../save/g' + gen + '.json' : '' },
    offline: { mb: P.mb || 15, get files() { const l = lang(); return [D + P.id + '.json', '../mono-rank.json'].concat(l === 'en' ? [] : ['../names-' + l + '.json']); } },
    links: { report: 'https://discord.gg/uFcj93CcV5', dex: 'https://pokemondb.net/pokedex/' },
    /* battle rules of the generation (sim.js): sleep length counts the turn it wakes up. easy: when every choice wins anyway, the hint stays with the direct one unless another saves this much more HP */
    trPic: i => { const x = window.MGT && MGT.p[P.id] && MGT.p[P.id][i]; return x ? 's:' + x : ''; },   // trainer pictures: ../trainers.js
    rules: Object.assign({ gen, noTested: 1, live: 1, easy: .2, fmts: gen < 3 ? ['s'] : gen === 5 || gen === 6 ? ['s', 'd', 't', 'r'] : ['s', 'd'] }, gen > 5 ? { terrain: 1 } : {}, gen > 8 ? { snow: 1 } : {}, gen === 1 ? { slp: [2, 3, 4, 5, 6, 7, 8] } : gen === 2 ? { slp: [2, 3, 4, 5, 6, 7] } : gen < 5 ? { slp: [2, 3, 4, 5] } : {}, P.rules),
    no: gen > 5 ? Object.assign({ sav: 1 }, P.no) : P.no || (gen < 3 ? { ab: 1, nat: 1, ev: 1, it: gen < 2 ? 1 : 2 } : {}),
    leaders: P.leaders, gyms: P.leaders.slice(0, P.gyms), sidePhases: [], stages: P.stages,
    starters: P.starters, one: P.one || [], sform: P.sform, friends: [], tm: { base: 1000, hm: 2000 }, tmStage: {}, tmPlace: {}, itemStage: {}, tutorStage: P.tutors || {}, abilityPatch: 99,
    presets: [], teams: [], plainClasses: [], save: SV, bossRules: {},
    news: [...(gen > 5 ? [['2026-12-30', [['📷', 'nw181', 'start']], 'zzb']] : []), ['2026-12-30', [['🎯', 'nw180', 'start']], 'zza'], ['2026-12-30', [['📂', 'nw179', 'start']], 'zz'], ['2026-12-30', [['💥', 'nw178', 'start']], 'zy'], ['2026-12-30', [['🌸', 'nw177', 'start']], 'zx'], ['2026-12-30', [['🌧️', 'nw175', 'start'], ['✨', 'nw176', 'start']], 'zw'], ['2026-12-30', [['🍃', 'nw174', 'start']], 'zv'], ['2026-12-30', [['🏞️', 'nw172', 'start']], 'zu'], ['2026-12-30', [['🌗', 'nw169', 'start']], 'zt'], ['2026-12-30', [['🌧️', 'nw168', 'start']], 'zs'], ['2026-12-30', [['🏞️', 'nw167', 'start']], 'zr'], ['2026-12-30', [['🏝️', 'nw166', 'start']], 'zq'], ['2026-12-30', [['🔈', 'nw165', 'start']], 'zp'], ['2026-12-30', [['🎨', 'nw164', 'start']], 'zo'], ['2026-12-29', [['👆', 'nw163', 'start']], 'zn'], ['2026-12-29', [['⚔️', 'nw162', 'start']], 'zm'], ['2026-12-29', [['🔥', 'nw161', 'start']], 'zl'], ['2026-12-29', [['🎡', 'nw160', 'start']], 'zk'], ['2026-12-29', [['🔊', 'nw159', 'start']], 'zj'], ['2026-12-29', [['🎓', 'nw158', 'start']], 'zi'], ['2026-12-29', [['🎓', 'nw157', 'start']], 'zh'], ['2026-12-29', [['🏅', 'nw156', 'start']], 'zg'], ['2026-12-29', [['🏠', 'nw155', 'start']], 'zf'], ['2026-12-29', [['🎓', 'nw154', 'start']], 'ze'], ['2026-12-29', [['🔈', 'nw153', 'start']], 'zd'], ['2026-12-29', [...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['🎨', 'nw150', 'start']]), ['✨', 'nw151', 'start'], ['🧩', 'nw152', 'start']], 'zc'], ['2026-12-29', [['🏅', 'nw148', 'start'], ['🎡', 'nw149', 'start']], 'zb'], ['2026-12-29', [['🎨', 'nw143', 'start'], ...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['🚧', 'nw144', 'start']]), ['🔈', 'nw145', 'start']], 'za'], ...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['2026-12-28', [['💬', 'nw142', 'start']], 'z']]), ['2026-12-28', [...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['💬', 'nw140', 'start']]), ['🎤', 'nw141', 'start']], 'y'], ['2026-12-28', [['💬', 'nw139', 'start'], ...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['👥', 'nw137', 'start']])], 'x'], ['2026-12-28', [['💻', 'nw135', 'start']], 'w'], ...(P.nosim || /^(pla|za)$/.test(P.grp) ? [] : [['2026-12-28', [['👥', 'nw133', 'start']], 'v']]), ['2026-12-28', [['🧑', 'nw129', 'start'], ['🏃', 'nw130', 'start'], ['💰', 'nw131', 'start']], 'u'], ['2026-12-28', [['🧑', 'nw125', 'start'], ['⭐', 'nw127', 'start'], ['📕', 'nw126', 'start']], 't'], ['2026-12-27', [['📕', 'nw123', 'start'], ['🚧', 'nw124', 'start']], 'r'], ['2026-12-27', [['🧑', 'nw122', 'start']], 'q'], ['2026-12-27', [['🧩', 'nw121', 'start']], 'p'], ['2026-12-27', [['🔧', 'nw120', 'start']], 'o'], ['2026-12-26', [['🔎', 'nw119', 'start']], 'n'], ['2026-12-26', [['🌏', 'nw118', 'start']], 'm'], ['2026-12-26', [['✨', 'nw117', 'start']], 'l'], ['2026-12-26', [['🎒', 'nw116', 'start']], 'k'], ['2026-12-26', [['💚', 'nw115', 'start']], 'j'], ['2026-12-26', [['🛡️', 'nw114', 'start']], 'i'], ['2026-12-25', [['📍', 'nw113', 'start']], 'h'], ['2026-12-25', [['💎', 'mgNw7', 'start']], 'g'], ['2026-12-25', [['🔊', 'mgNw6', 'dex']], 'f'], ['2026-12-25', [['🎓', 'mgNw5', 'start']], 'e'], ['2026-12-25', [['🏮', 'mgNw4', 'start']], 'd'], ['2026-12-25', [['⚡', 'mgNw3', 'start']], 'c'], ['2026-12-25', [['💿', 'mgNw2', 'world']], 'b'], ['2026-12-25', [['🎮', 'mgNw1', 'start']], 'a']],
    /* the data of the group holds everything the versions share; this adds what belongs to the chosen version */
    prep: async d => {
      const r = await fetch(D + P.id + '.json'); if (!r.ok) throw new Error('HTTP ' + r.status); const v = await r.json();
      for (const m of d.mons) { const a = v.av[m[0]]; m[9] = a ? a[0] : -1; m[10] = a ? a[1] : null; }
      return Object.assign(d, { caps: v.caps, bosses: v.bosses, enc: v.enc, items: v.items || {}, tms: v.tms || {}, stat: [] });
    }
  };
  document.querySelectorAll('[data-gi]').forEach(x => { x.innerHTML = window.gicon ? gicon(x.dataset.gi) : ''; });   // the game's icon at the top
})();
