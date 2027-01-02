/* GAME PACK: Pokémon Champions.
   The battle simulator (../bb2/sim.js) is shared with the Boundless Black 2 guide and reads this as window.GAME.
   Data comes from Pokémon Showdown's Champions files (data/mods/champions and its random-battle sets), turned into
   data.json / fx.json / sets.json by the converter; pictures: the game's own and Showdown's 3D models (pics.json, tools/champions/pics.js), PokéAPI's sprites as a fallback. Before an update, check Showdown for a
   newer regulation (config/formats.ts: "[Gen 9 Champions] VGC ..."). */
window.GAME = {
  id: 'champions',
  name: 'Pokémon Champions',
  version: 'Reg M-D',
  build: '2026-12-20',
  source: { repo: 'https://github.com/smogon/pokemon-showdown', path: 'data/mods/champions', format: '[Gen 9 Champions] VGC 2026 Reg M-D', checked: '2026-12-20' },
  storage: 'ch:',                  // prefix of everything saved in the visitor's browser. Never change it, or people lose their team
  files: { data: 'data.json', fx: 'fx.json', sets: 'sets.json', names: '../bb2/names-' },
  // the game's own pictures and Showdown's moving models, always from the same saved state (v) of the public collection, see tools/champions/pics.js
  pics: v => 'https://raw.githubusercontent.com/smogon/sprites/' + v + '/src/',
  sprite: id => 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + id + '.png',
  spriteBack: id => 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/' + id + '.png',
  // "Use without internet" (icons.js): size of all still pictures, and the files that are only loaded when needed
  offline: { mb: 4.4, files: ['mono.json', 'majors.json', 'winners.json', 'singles.json', 'history.json', 'people.json', 'totm.json', 'keyof.json'] },
  links: { showdown: 'https://play.pokemonshowdown.com/' },
  // battle rules for the shared simulator (see sim.js): Champions' status changes, Snow, terrains, its own PP
  rules: { par: 1 / 8, slp: [2, 3, 3], frz: { thaw: .25, max: 3 }, snow: 1, terrain: 1, ppFixed: 1, noNext: 1, noTested: 1, foeDSW: 1, illum: 1, dynSpeed: 1,
    // Champions' own changes: more slicing moves, Unseen Fist at a quarter of the damage through Protect, Toxic Boost 2×, Run Away can't be trapped, weaker Salt Cure, Healer 50%
    slice: 'crushclaw direclaw dragonclaw metalclaw shadowclaw', pierce: 1, toxBoost: 2, runAway: 1, salt: 1, healer: .5 },
  level: 50,
  sp: { total: 66, max: 32 },      // stat points: at most 32 in one stat, 66 in all
  bring: { s: 3, d: 4 },           // team preview: bring 6, pick 3 (singles) or 4 (doubles)
  // newest first: [date, [[icon, text key]]]
  news: [['2027-01-02', [['🔧', 'nw199']], 'zzzd'], ['2026-12-31', [['📷', 'chNw184', 'battle']], 'zzzc'], ['2026-12-30', [['📲', 'nw183']], 'zzzb'], ['2026-12-30', [['📷', 'chNw182', 'battle']], 'zzza'], ['2026-12-30', [['📷', 'chNw181', 'team']], 'zzz'], ['2026-12-30', [['💥', 'nw178']], 'zzy'], ['2026-12-30', [['🌸', 'nw177']], 'zzx'], ['2026-12-30', [['🌧️', 'nw175']], 'zzw'], ['2026-12-30', [['🍃', 'nw174']], 'zzv'], ['2026-12-30', [['🏞️', 'nw170']], 'zzu'], ['2026-12-30', [['🌧️', 'nw168']], 'zzt'], ['2026-12-30', [['🏞️', 'nw167']], 'zzs'], ['2026-12-30', [['🏝️', 'nw166']], 'zzr'], ['2026-12-30', [['🔈', 'nw165']], 'zzq'], ['2026-12-30', [['🎨', 'nw164']], 'zzp'], ['2026-12-29', [['👆', 'nw163']], 'zzo'], ['2026-12-29', [['⚔️', 'nw162']], 'zzn'], ['2026-12-29', [['🔥', 'nw161']], 'zzm'], ['2026-12-29', [['🎡', 'nw160']], 'zzl'], ['2026-12-29', [['🔊', 'nw159']], 'zzk'], ['2026-12-29', [['🎓', 'nw158']], 'zzj'], ['2026-12-29', [['🎓', 'nw157']], 'zzi'], ['2026-12-29', [['🏅', 'nw156']], 'zzh'], ['2026-12-29', [['🏠', 'nw155']], 'zzg'], ['2026-12-29', [['🎓', 'nw154']], 'zzf'], ['2026-12-29', [['🔈', 'nw153']], 'zze'], ['2026-12-29', [['🎨', 'nw150']], 'zzd'], ['2026-12-29', [['🎨', 'nw147'], ['🎡', 'nw149']], 'zzc'], ['2026-12-29', [['💬', 'nw146'], ['🔈', 'nw145']], 'zzb'], ['2026-12-28', [['💬', 'nw142']], 'zza'], ['2026-12-28', [['💬', 'nw140'], ['🎤', 'nw141']], 'zz'], ['2026-12-28', [['💬', 'nw138'], ['👥', 'nw137']], 'zy'], ['2026-12-28', [['💻', 'nw135']], 'zx'], ['2026-12-28', [['👥', 'nw133'], ['⭐', 'nw134']], 'zw'], ['2026-12-28', [['⭐', 'nw132']], 'zv'], ['2026-12-27', [['🔧', 'nw120']], 'zu'], ['2026-12-26', [['🔎', 'nw119']], 'zt'], ['2026-12-26', [['🌏', 'nw118']], 'zs'], ['2026-12-26', [['🖼️', 'chNw74']], 'zr'], ['2026-12-26', [['🧩', 'chNw73']], 'zq'], ['2026-12-26', [['⚖️', 'chNw72']], 'zp'], ['2026-12-25', [['🔊', 'chNw71']], 'zo'], ['2026-12-25', [['👾', 'chNw70']], 'zn'], ['2026-12-25', [['💙', 'chNw69']], 'zm'], ['2026-12-25', [['📥', 'chNw68']], 'zl'], ['2026-12-25', [['📖', 'chNw66'], ['📥', 'chNw67']], 'zk'], ['2026-12-25', [['🧩', 'chNw65']], 'zj'], ['2026-12-25', [['🖼️', 'chNw62'], ['📈', 'chNw63'], ['⚡', 'chNw64']], 'zi'], ['2026-12-25', [['🛡️', 'chNw61']], 'zh'], ['2026-12-25', [['⚠️', 'chNw60']], 'zg'], ['2026-12-25', [['🧩', 'chNw59']], 'zf'], ['2026-12-25', [['⚔️', 'chNw58']], 'ze'], ['2026-12-24', [['⭐', 'chNw57']], 'zd'], ['2026-12-23', [['🏟️', 'chNw53'], ['🔧', 'chNw54'], ['🛡️', 'chNw55'], ['🧠', 'chNw56']], 'zc'], ['2026-12-23', [['🚀', 'chNw49'], ['🏟️', 'chNw50'], ['🌦️', 'chNw51'], ['🌐', 'chNw52']], 'zb'], ['2026-12-23', [['🔍', 'chNw47'], ['🔧', 'chNw48']], 'za'], ['2026-12-23', [['🏟️', 'chNw44'], ['🎯', 'chNw45'], ['🌦️', 'chNw46']], 'z'], ['2026-12-23', [['🔧', 'chNw43']], 'y'],
    ['2026-12-23', [['🧠', 'chNw40'], ['🔗', 'chNw41'], ['📺', 'chNw42']], 'x'],
    ['2026-12-22', [['🧠', 'chNw36'], ['👥', 'chNw37'], ['🔧', 'chNw38'], ['⚡', 'chNw39'], ['👎', 'chNw35'], ['🎯', 'chNw34'], ['🤝', 'chNw33'], ['🏅', 'chNw32'], ['📊', 'chNw31'], ['🏆', 'chNw30'], ['🔍', 'chNw29'], ['🧠', 'chNw28'], ['⚙️', 'chNw27']]], ['2026-12-21', [['⚔️', 'chNw26'], ['⚡', 'chNw25'], ['🐞', 'chNw24'], ['🎯', 'chNw23'], ['🧠', 'chNw22'], ['🧠', 'chNw21'], ['💬', 'chNw20'], ['🤖', 'chNw19'], ['🔀', 'chNw18'], ['🔁', 'chNw17'], ['⭐', 'chNw16'], ['🎯', 'chNw15'], ['🔄', 'chNw14'], ['🎯', 'chNw13'], ['🧠', 'chNw12'], ['🤝', 'chNw11']]], ['2026-12-20', [['👑', 'chNw10'], ['🗓️', 'chNw9'], ['🏅', 'chNw8'], ['📅', 'chNw7'], ['🪜', 'chNw6'], ['🛡️', 'chNw5'], ['🔧', 'chNw4'], ['📊', 'chNw3'], ['📈', 'chNw2'], ['🏆', 'chNw1']]]]
};
