/* GAME PACK: Pokémon Boundless Black 2.
   Everything that is specific to this game lives here; the engine (index.html, sim.js, world.js) reads it as window.GAME.
   To make a guide for another game: copy this file, change the values, point the page at the new file and swap the data files.

   Progress is counted in stages: stage 0 = before the first leader, stage i = after beating leaders[i-1],
   and the last stage (= number of leaders) = post-game. Level caps per stage are in data.json ("caps"). */
window.GAME = {
  id: 'bb2',                       // short id; also names the practice-battle history key (bb2hist)
  name: 'Boundless Black 2',
  version: '1.1.1',
  build: '2027-01-02',
  // where the data comes from; check `repo` for a newer version before every update of the guide
  source: { docs: 'https://magickappy.github.io/boundless-black-2/docs/', repo: 'https://github.com/magickappy/boundless-black-2', commit: '55b89c3', checked: '2027-01-02' },             // guide build date shown in reports
  storage: 'b2:',                  // prefix of everything saved in the visitor's browser. Never change it for this game, or people lose their box and progress
  backupApp: 'bb2-guide',          // name written into backup codes; restores only accept this name

  // trainer pictures: the hack's own documentation site (the guide stores only file names)
  trPics: 'https://magickappy.github.io/boundless-black-2/docs/img/', trPicsAlt: 'https://raw.githubusercontent.com/magickappy/boundless-black-2/HEAD/docs/img/',
  files: { data: 'data.json', world: 'world.json', fx: 'fx.json', save: 'save-data.json', names: 'names-', pics: 'pics.json', dataSize: 1348309 },  // dataSize: for the loading bar
  // "Use without internet" (icons.js): size of all still pictures, and the files that are only loaded when needed
  offline: { mb: 25.3, files: ['tested.json', 'mono-rank.json'] },
  links: {
    download: 'https://magickappy.github.io/boundless-black-2/download/',
    report: 'https://discord.gg/uFcj93CcV5',   // where "Report a problem" sends people
    dex: 'https://pokemondb.net/pokedex/',
    calc: 'https://landeel.github.io/BB2-Damage-Calc/'                     // MRLN's damage calc (lists trainers by their ROM number)                                  // + Pokémon name, for the picture links
  },

  // battle rules for the shared simulator: the hack has all four terrains (Elesa's Pincurchin, Valerie's Weezing, Caitlin's Tapu Lele set one)
  rules: { terrain: 1 },

  // the trainer that ends each stage, in order; data.json level caps are written as 'Pre-<name>'
  leaders: ['Cheren','Roxie','Burgh','Elesa','Clay','Skyla','Drayden','Marlon','Iris'],
  // leaders that hand out a badge (the last leader above is the Champion)
  gyms: ['Cheren','Roxie','Burgh','Elesa','Clay','Skyla','Drayden','Marlon'],
  // story phases that sit outside the main badge order: [id in data, label key]
  sidePhases: [['johto', 'wJohto']],

  // starter lines (species numbers); the save reader spots the starter by where and at what level it was met
  starters: { lines: [[495, 496, 497], [498, 499, 500], [501, 502, 503]], met: [117, 5], where: ['Aspertia City', 'Starter choice', 5] },
  // when a wild encounter counts as catchable: the level cap must reach its lowest level, and these methods need at least this stage
  // (Surf = HM03 after 5 badges; fishing counts as post-game). Post-game areas always count as post-game.
  catchRules: { Surfing: 5, Fishing: 9 },
  // the randomizer whose log the guide can read (wild Pokémon, starters, abilities; trainers stay the same)
  randomizer: { name: 'BB2 Randomizer', url: 'https://landeel.github.io/BB2-Randomizer/' },
  // trainers who fight on your side in multi battles
  friends: ['Rival','Cheren','Bianca','Nate','Rosa','Lyra','Silver','Calem','Hugh'],
  // stage from which the Ability Patch counts as obtainable if data.json does not say
  abilityPatch: 5,
  // how data.json numbers TMs and HMs: TM01 = base+1, HM01 = hm+1
  tm: { base: 1000, hm: 2000 },
  // ordinary trainer classes whose trainers can share a famous character's name: their names are not translated
  plainClasses: ['Pokémon Ranger', 'Camper', 'Ace Trainer', 'Beauty', 'Lass', 'Clerk ♀', 'Worker', 'Super Nerd'],
  // move names the game had to shorten, shown in full
  moveNames: { 'Elec. Terrain': 'Electric Terrain', PrecipiceBlades: 'Precipice Blades', FirstImpression: 'First Impression', RevelationDance: 'Revelation Dance', StompingTantrum: 'Stomping Tantrum', NaturesMadness: 'Nature\'s Madness', ParabolicCharge: 'Parabolic Charge', DoubleIronBash: 'Double Iron Bash', BurningJealousy: 'Burning Jealousy', SpringtideStorm: 'Springtide Storm', CollisionCourse: 'Collision Course' },
  // save file format the save reader understands
  // Scripted boss battles that set no trainer flag: how the save shows they're done, by ROM trainer number.
  // b = Unova badge bit, f = event flag, v = [variable, min, max], or = any of. Flags/variables from the B4Ya community guide's research.
  // Gym leaders come from badges; the Elite Four rematches, Hilda, Hilbert and Hugh have no known marker yet.
  bossRules: {
    161: { f: 0x2E9 },                                 // Rival, Aspertia City (first battle)
    166: { v: [0x40A7, 1, 5] },                       // Rival, Floccesy Ranch
    582: { f: 428 },                                   // Alder, Floccesy Town
    588: { or: [{ b: 2 }, { f: 0x960 }] },              // Rival, Castelia Sewers (done once Burgh is)
    358: { or: [{ f: 757 }, { b: 3 }] },                // Colress, Route 4
    709: { f: 438 },                                   // Cheren, Route 5
    823: { v: [20529, 1, 1] },                         // Valerie
    696: { f: 2779 },                                  // Rival, Driftveil City
    868: { f: 12756 },                                 // Clemont
    368: { or: [{ b: 5 }, { f: 0x960 }] },              // Rival, Plasma Frigate (Driftveil)
    371: { or: [{ b: 5 }, { f: 0x960 }] },              // Cheren, Plasma Frigate (Driftveil)
    869: { f: 12757 },                                 // Korrina
    378: { v: [0x40CD, 1, 1] },                        // Rival, Undella Town
    456: { f: 2745 },                                  // Cynthia, Undella Town
    856: { f: 12647 },                                 // Misty
    852: { v: [20543, 5, 9] },                         // Colress, Seaside Cave
    701: { or: [{ b: 6 }, { f: 0x960 }] },              // Rival, Lacunosa Town
    704: { or: [{ b: 6 }, { f: 0x960 }] },              // Zinzolin, Lacunosa Town
    857: { f: 12648 },                                 // Diantha
    584: { or: [{ b: 7 }, { f: 0x960 }] },              // Zinzolin, Opelucid City
    859: { f: 12651 },                                 // Leon
    858: { f: 12649 },                                 // Nessa
    347: { f: 0x375 }, 794: { f: 0x375 }, 497: { f: 0x375 }, 345: { f: 0x375 },   // Plasma Frigate (Route 21, Giant Chasm), Ghetsis
    344: { or: [{ v: [0x40F3, 3, 3] }, { f: 0x375 }] }, // Colress, Plasma Frigate (Giant Chasm)
    684: { v: [0x4124, 1, 1] },                        // Rival, Victory Road
    38: { f: 0x960 }, 39: { f: 0x960 }, 40: { f: 0x960 }, 41: { f: 0x960 }, 341: { f: 0x960 },   // Elite Four and Iris, first time
    5: { v: [16660, 2, 3] },                           // N
    706: { v: [16694, 2, 2] },                         // Bianca, Route 1
    813: { f: 2793 },                                  // Colress, P2 Laboratory
    1086: { f: 0x3F62 }, 1108: { f: 0x3F63 }, 1141: { f: 0x3F64 }, 1070: { f: 0x3F65 },   // Johto badges: Falkner, Bugsy, Whitney, Morty
    1059: { f: 0x3F66 }, 1061: { f: 0x3F67 }, 1153: { f: 0x3F68 }, 1213: { f: 0x3F69 },   // Chuck, Jasmine, Pryce, Clair
    1237: { f: 13841 }, 1238: { f: 13842 }, 1239: { f: 13843 }, 1242: { f: 13844 }, 1243: { f: 13611 },   // Johto Elite Four, Lance
    834: { f: 2810 },                                  // Red
    1261: { v: [20873, 1, 3] }                         // Cynthia, Sinjoh Ruins
  },
  // IV letter grades as the hack's summary screen shows them: [lowest IV for the letter, letter], best first.
  // Checked against a real save and its summary screens: D 0-10, C 11-16, B- 17-19, B+ 23-25 and A 26-28 are confirmed;
  // 20-22 (B) and 29-31 (S) follow the same 3-wide steps but haven't been seen in-game yet. If a letter ever differs, move the boundary here.
  ivGrades: [[29, 'S'], [26, 'A'], [23, 'B+'], [20, 'B'], [17, 'B-'], [11, 'C'], [0, 'D']],
  // a Pokémon is shiny when (TID ^ SID ^ PID high ^ PID low) is below this (Gen 5: 8; the hack's 1/512 odds come from rerolls)
  shinyBelow: 8,
  // save file format the save reader understands, and the game numbers a save of this game carries (23 = Black 2)
  save: { format: 'gen5', games: [23],
    // Johto badges for the profile card: event flags johto.f .. johto.f + n - 1 (the hack's RGNF section)
    johto: { f: 0x3F62, n: 8 },
    // TM/HM item numbers: [first item, prefix, first number, last number]
    tmItems: [[328, 'TM', 1, 92], [420, 'HM', 1, 6], [618, 'TM', 93, 95], [1024, 'TM', 96, 119], [1178, 'HM', 7, 7]],
    // names stored by older versions of the guide that were wrong
    itemRename: { 'Lift Key': 'TM29' },
    // beaten trainers (save research by the B4Ya community guide): one flag per ROM trainer number.
    // Unova: event flags at EventWork+at, flag = number + base. Johto: the hack's B2DEXEXT extension, RGNV section, flag = number + johtoBase.
    flags: { trainer: { at: 0x35E, base: 1520, len: 0x180, max: 1300 }, ext: { magic: 'B2DEXEXT', slots: [0x80000, 0xA0000], johtoBase: 3096 } } },

  /* Original Black 2 TM locations (pokemondb B2W2 TM list) mapped to the badge count at which that place is reachable in this hack.
   BP shop: from 3 badges (the hack lists the Battle Subway / World Tournament BP exchange at 3; the Wii gives free BP). */
  tmStage: {TM01:8,TM02:9,TM03:8,TM04:9,TM05:8,TM06:7,TM07:5,TM08:9,TM09:2,TM10:3,TM11:5,TM12:8,TM13:8,TM14:6,TM15:6,TM16:3,TM17:3,TM18:5,TM19:9,TM20:3,TM21:0,TM22:9,TM23:3,TM24:8,TM25:6,TM26:9,TM27:1,TM28:3,TM29:6,TM30:6,
TM31:3,TM32:3,TM33:3,TM34:3,TM35:8,TM36:9,TM37:5,TM38:6,TM39:3,TM40:6,TM41:2,TM42:7,TM43:6,TM44:2,TM45:2,TM46:1,TM47:9,TM48:3,TM49:3,TM50:8,TM51:3,TM52:9,TM53:0,TM54:6,TM55:8,TM56:4,TM57:6,TM58:5,TM59:3,TM60:3,
TM61:5,TM62:6,TM63:4,TM64:3,TM65:5,TM66:3,TM67:5,TM68:6,TM69:6,TM70:2,TM71:9,TM72:4,TM73:3,TM74:3,TM75:3,TM76:3,TM77:3,TM78:5,TM79:3,TM80:5,TM81:5,TM82:7,TM83:1,TM84:9,TM85:9,TM86:9,TM87:3,TM88:3,TM89:3,TM90:9,
TM91:9,TM92:9,TM93:8,TM94:1,TM95:3,HM02:3,HM05:8,HM06:6},
  /* where TMs and held items are in the original Black 2 (the hack left them there) */
  tmPlace: {"TM01":"Victory Road, east side of the entrance area.","TM02":"Dragonspiral Tower 5F.","TM03":"Giant Chasm, the western plains.","TM04":"Striaton City Poké Mart, $80,000.","TM08":"Striaton City Poké Mart, $80,000.","TM05":"Route 23 2F, southwest.","TM06":"Seaside Cave 1F, north.","TM07":"Mistralton City Poké Mart, $50,000.","TM11":"Mistralton City Poké Mart, $50,000.","TM18":"Mistralton City Poké Mart, $50,000.","TM37":"Mistralton City Poké Mart, $50,000.","TM09":"Roxie, after her Gym battle.","TM10":"BP exchange in the World Tournament lobby, 18 BP.","TM23":"BP exchange in the World Tournament lobby, 18 BP.","TM48":"BP exchange in the World Tournament lobby, 18 BP.","TM75":"BP exchange in the World Tournament lobby, 18 BP.","TM87":"BP exchange in the World Tournament lobby, 18 BP.","TM88":"BP exchange in the World Tournament lobby, 18 BP.","TM17":"BP exchange in the World Tournament lobby, 6 BP.","TM20":"BP exchange in the World Tournament lobby, 6 BP.","TM32":"BP exchange in the World Tournament lobby, 6 BP.","TM59":"BP exchange in the World Tournament lobby, 6 BP.","TM31":"BP exchange in the World Tournament lobby, 12 BP.","TM79":"BP exchange in the World Tournament lobby, 12 BP.","TM89":"BP exchange in the World Tournament lobby, 12 BP.","TM34":"BP exchange in the World Tournament lobby, 24 BP.","TM51":"BP exchange in the World Tournament lobby, 24 BP.","TM60":"BP exchange in the World Tournament lobby, 24 BP.","TM64":"BP exchange in the World Tournament lobby, 24 BP.","TM77":"BP exchange in the World Tournament lobby, 24 BP.","TM12":"Route 23, 2F south, after the boulder puzzle.","TM13":"Giant Chasm, cave 1F, northeast.","TM14":"Lacunosa Town Poké Mart, $70,000.","TM25":"Lacunosa Town Poké Mart, $70,000.","TM38":"Lacunosa Town Poké Mart, $70,000.","TM15":"Shopping Mall Nine, $90,000.","TM68":"Shopping Mall Nine, $90,000.","TM16":"Nimbasa City Poké Mart, $30,000.","TM33":"Nimbasa City Poké Mart, $30,000.","TM73":"Nimbasa City Poké Mart, $10,000.","TM74":"Nimbasa City Poké Mart, $10,000.","TM19":"Route 18, southwest.","TM21":"Floccesy Ranch, after you find the lost Herdier.","TM22":"Pinwheel Forest, east.","TM24":"Victory Road, the final cave, after your battle with Hugh.","TM26":"Route 15, southeast.","TM27":"Aspertia City, outside the Gym, after you beat Cheren.","TM28":"Route 4, northwest.","TM29":"Route 13, southeast.","TM30":"Reversal Mountain, east, behind the Strange House.","TM35":"Route 23, the house on the east side.","TM36":"Route 8, southwest.","TM39":"Relic Castle B1F.","TM40":"Mistralton City runway, southwest, after you talk to a youngster once Skyla is beaten.","TM41":"Castelia Sewers, southeast (spring and summer only).","TM42":"Marine Tube, at the Humilau City end.","TM43":"Tubeline Bridge, the middle, after you beat the Battle Girl.","TM44":"Castelia City, a Guitarist on 11F of the Game Freak building.","TM45":"Castelia City, North Street: 47F of the building on the right.","TM46":"Virbank Complex, the far southeast.","TM47":"Wellspring Cave B1F, center.","TM52":"Wellspring Cave B1F, north.","TM49":"Nimbasa City’s Musical Theater.","TM50":"N's Castle 1F, east.","TM53":"Aspertia City, southeast.","TM54":"Reversal Mountain: a Scientist in the northeast, once you’ve seen every Pokémon there.","TM55":"Marlon, after his Gym battle.","TM56":"Route 6, above the Season Research Lab.","TM57":"Lentimas Town, a girl in the southwest.","TM58":"Mistralton City runway, east.","TM61":"Celestial Tower 3F.","TM62":"Skyla, after her Gym battle.","TM63":"Driftveil City’s market, the left entrance.","TM65":"Celestial Tower 4F.","TM66":"Route 16, northeast, behind the fence.","TM67":"Plasma Frigate 1F, south.","TM69":"Reversal Mountain, east.","TM70":"Castelia City, Narrow Street: the person behind the dumpster.","TM71":"Twist Mountain B1F, near the icy rock.","TM72":"Elesa, after her Gym battle.","TM76":"Burgh, after his Gym battle.","TM78":"Clay, after his Gym battle.","TM80":"Guidance Chamber in Mistralton Cave, northeast.","TM81":"Route 7, east.","TM82":"Drayden, after his Gym battle.","TM83":"Cheren, after his Gym battle.","TM84":"Moor of Icirrus, southwest.","TM85":"Dreamyard 1F, center, behind a wall.","TM86":"Pinwheel Forest, northwest.","TM90":"Twist Mountain 2F, west.","TM91":"Twist Mountain 2F, west.","TM92":"Abundant Shrine, north.","TM93":"Victory Road, cave 1F, south of the second cave.","TM94":"Virbank Complex: the foreman in the north, after you beat his workers.","TM95":"Lostlorn Forest, northwest: a Trainer who is really a Zoroark.","HM05":"N, in Victory Road.","HM06":"Hugh, in Undella Town, after the Elite Four.","Leftovers":"Castelia Sewers, an item ball.","Black Sludge":"Castelia Sewers, an item ball.","Twisted Spoon":"Castelia Sewers, an item ball.","Rocky Helmet":"Relic Passage, an item ball.","Hard Stone":"Relic Passage, an item ball.","Magnet":"Chargestone Cave, an item ball.","Never-Melt Ice":"Dragonspiral Tower, an item ball.","Poison Barb":"Route 22, an item ball.","Dragon Fang":"Victory Road, an item ball.","Black Glasses":"Castelia City, an item ball.","Silk Scarf":"Virbank Complex, an item ball.","Air Balloon":"Driftveil City, a gift from someone there.","Black Belt":"Icirrus City, a gift from someone there.","Soft Sand":"Desert Resort, a gift from someone there.","Sharp Beak":"Mistralton City, a gift from someone there.","Metal Coat":"Chargestone Cave or Clay Tunnel, an item ball.","Eviolite":"Castelia City, North Street: a gift from someone there.","Expert Belt":"Driftveil City, a gift; or hidden on Route 19 (find it with the Dowsing Machine).","Shell Bell":"Driftveil City, a gift; or an item ball in Humilau City.","Spell Tag":"Lentimas Town, a gift; or an item ball in the Strange House.","Charcoal":"Castelia City: an Ace Trainer gives it if your starter was Tepig; there is also an item ball in the city.","Mystic Water":"Castelia City: an Ace Trainer gives it if your starter was Oshawott; there is also an item ball on Route 4.","Miracle Seed":"Castelia City: an Ace Trainer gives it if your starter was Snivy; there is also an item ball in Castelia’s park.","Damp Rock":"Route 8: a Parasol Lady gives one weather rock per day; which one depends on the time and the day.","Heat Rock":"Route 8: a Parasol Lady gives one weather rock per day; which one depends on the time and the day.","Smooth Rock":"Route 8: a Parasol Lady gives one weather rock per day; which one depends on the time and the day.","Icy Rock":"Route 8: a Parasol Lady gives one weather rock per day; which one depends on the time and the day."},
  // items sold for BP (from 3 badges)
  bpItems: ['Life Orb','Choice Band','Choice Specs','Choice Scarf','Focus Sash','Muscle Band','Wise Glasses','Toxic Orb','Flame Orb','White Herb','Eject Button','Focus Band','Scope Lens','Wide Lens','Rare Candy'],
  /* Held items: original Black 2 locations (rankedboost B2W2 held-item list) as badge counts; BP-shop items from 3. */
  itemStage: {'Leftovers':2,'Eviolite':2,'Expert Belt':0,'Rocky Helmet':5,'Black Sludge':2,'Damp Rock':9,'Heat Rock':9,'Smooth Rock':9,'Icy Rock':9,'Air Balloon':4,'Shell Bell':4,'Charcoal':2,'Mystic Water':2,'Magnet':5,'Miracle Seed':2,'Never-Melt Ice':9,'Black Belt':9,'Poison Barb':7,'Soft Sand':3,'Sharp Beak':5,'Twisted Spoon':2,'Hard Stone':5,'Spell Tag':6,'Dragon Fang':8,'Black Glasses':2,'Metal Coat':5,'Silk Scarf':1},
  // move tutor towns: stage from which each is reachable
  tutorStage: {'Driftveil City':4,'Humilau City':7,'Nacrene City':9,'PWT':4,'Lentimas Town':6,'Blackthorn City':9,'Opelucid City':6},

  // hand-picked sets shown as presets on a Pokémon's card: [name, [[role, ability, nature, item, EVs, moves], ...]]
  presets: [
["Garchomp",[["Sweeper","Rough Skin","Jolly","Life Orb","252 Atk / 252 Spe","Outrage,Earthquake,Stone Edge,Swords Dance"],["Scarf Cleaner","Rough Skin","Jolly","Choice Scarf","252 Atk / 252 Spe","Outrage,Earthquake,Stone Edge,Fire Fang"]]],
["Excadrill",[["Sand Sweeper","Sand Rush","Jolly","Life Orb","252 Atk / 252 Spe","Earthquake,Iron Head,Rock Slide,Swords Dance"],["Spinner Lead","Mold Breaker","Jolly","Focus Sash","252 Atk / 252 Spe","Rapid Spin,Earthquake,Iron Head,Rock Slide"]]],
["Ferrothorn",[["Hazard Wall","Iron Barbs","Relaxed","Leftovers","252 HP / 128 Def / 128 SpD","Stealth Rock,Power Whip,Gyro Ball,Thunder Wave"],["Anti-Water Tank","Iron Barbs","Sassy","Leftovers","252 HP / 252 SpD","Protect,Power Whip,Gyro Ball,Toxic"]]],
["Gengar",[["Special Sweeper","Cursed Body","Timid","Life Orb","252 SpA / 252 Spe","Shadow Ball,Sludge Bomb,Focus Blast,Thunderbolt"],["Sash Lead","Cursed Body","Timid","Focus Sash","252 SpA / 252 Spe","Shadow Ball,Sludge Bomb,Destiny Bond,Will-O-Wisp"]]],
["Scizor",[["Band Pivot","Technician","Adamant","Choice Band","248 HP / 252 Atk","U-turn,Bullet Punch,Superpower,Pursuit"],["Swords Dance","Technician","Adamant","Leftovers","252 HP / 252 Atk","Swords Dance,Bullet Punch,Roost,Superpower"]]],
["Tyranitar",[["Rock Lead","Sand Stream","Adamant","Leftovers","252 HP / 252 Atk","Stealth Rock,Crunch,Earthquake,Superpower"],["Rock Polish","Sand Stream","Adamant","Life Orb","252 Atk / 252 Spe","Rock Polish,Stone Edge,Crunch,Earthquake"]]],
["Gyarados",[["Dragon Dance","Intimidate","Jolly","Lum Berry","252 Atk / 252 Spe","Dragon Dance,Waterfall,Earthquake,Stone Edge"],["Moxie Cleaner","Moxie","Adamant","Life Orb","252 Atk / 252 Spe","Dragon Dance,Waterfall,Earthquake,Ice Fang"]]],
["Salamence",[["Roost Attacker","Moxie","Jolly","Life Orb","252 Atk / 252 Spe","Outrage,Earthquake,Fire Fang,Roost"],["Scarf Cleaner","Intimidate","Jolly","Choice Scarf","252 Atk / 252 Spe","Outrage,Earthquake,Fire Fang,Stone Edge"]]],
["Metagross",[["Band Bruiser","Clear Body","Adamant","Choice Band","252 HP / 252 Atk","Meteor Mash,Earthquake,Zen Headbutt,Bullet Punch"],["Agility Sweeper","Clear Body","Jolly","Life Orb","252 Atk / 252 Spe","Meteor Mash,Earthquake,Zen Headbutt,Agility"]]],
["Lucario",[["Physical Sweeper","Justified","Jolly","Life Orb","252 Atk / 252 Spe","Swords Dance,Close Combat,ExtremeSpeed,Iron Tail"],["Calm Mind","Justified","Timid","Life Orb","252 SpA / 252 Spe","Calm Mind,Aura Sphere,Flash Cannon,Dark Pulse"]]],
["Blissey",[["Special Wall","Natural Cure","Bold","Leftovers","252 HP / 252 Def","Soft-Boiled,Ice Beam,Toxic,Heal Bell"],["Rocks Support","Natural Cure","Calm","Leftovers","252 HP / 252 SpD","Soft-Boiled,Flamethrower,Stealth Rock,Toxic"]]],
["Therian Landorus",[["Defensive Pivot","Intimidate","Impish","Leftovers","252 HP / 252 Def","Stealth Rock,Earthquake,U-turn,Knock Off"],["Scarf Attacker","Intimidate","Jolly","Choice Scarf","252 Atk / 252 Spe","Earthquake,Stone Edge,U-turn,Superpower"]]],
["Heatran",[["Specs Attacker","Flash Fire","Timid","Choice Specs","252 SpA / 252 Spe","Fire Blast,Flash Cannon,Earth Power,Dragon Pulse"],["Rock Wall","Flash Fire","Calm","Leftovers","252 HP / 252 SpD","Lava Plume,Stealth Rock,Toxic,Roar"]]],
["Hydreigon",[["Specs Attacker","Levitate","Timid","Choice Specs","252 SpA / 252 Spe","Dark Pulse,Draco Meteor,Flamethrower,U-turn"],["Life Orb Mixer","Levitate","Timid","Life Orb","252 SpA / 252 Spe","Dark Pulse,Draco Meteor,Fire Blast,Roost"]]],
["Volcarona",[["Quiver Dance","Flame Body","Timid","Leftovers","252 SpA / 252 Spe","Quiver Dance,Fire Blast,Bug Buzz,Giga Drain"],["Sash Lead","Flame Body","Timid","Focus Sash","252 SpA / 252 Spe","Quiver Dance,Fire Blast,Bug Buzz,Psychic"]]],
["Conkeldurr",[["Guts Bruiser","Guts","Adamant","Flame Orb","252 HP / 252 Atk","Drain Punch,Facade,Knock Off,Ice Punch"],["Bulk Up","Iron Fist","Adamant","Leftovers","252 HP / 252 Atk","Bulk Up,Drain Punch,Knock Off,Ice Punch"]]],
["Toxicroak",[["Swords Dance","Dry Skin","Adamant","Life Orb","252 Atk / 252 Spe","Swords Dance,Drain Punch,Gunk Shot,Sucker Punch"],["Sub Sweeper","Dry Skin","Adamant","Leftovers","252 Atk / 252 Spe","Substitute,Swords Dance,Drain Punch,Sucker Punch"]]],
["Politoed",[["Rain Support","Drizzle","Bold","Damp Rock","252 HP / 252 Def","Scald,Ice Beam,Perish Song,Toxic"],["Specs Lead","Drizzle","Modest","Choice Specs","252 HP / 252 SpA","Surf,Ice Beam,Focus Blast,Hyper Voice"]]],
["Gliscor",[["Toxic Stall","Poison Heal","Impish","Toxic Orb","252 HP / 252 Def","Earthquake,Protect,Roost,Substitute"],["Swords Dance","Poison Heal","Adamant","Toxic Orb","252 HP / 252 Atk","Swords Dance,Earthquake,Facade,Roost"]]],
["Skarmory",[["Hazard Wall","Sturdy","Impish","Leftovers","252 HP / 252 Def","Stealth Rock,Spikes,Roost,Iron Head"],["Phazer","Sturdy","Impish","Leftovers","252 HP / 252 Def","Roar,Roost,Spikes,Iron Head"]]]],
  // hand-picked sample teams (not shown on the page yet)
  teams: [
["Hyper Offense","Fast attackers that win on tempo: Gengar sashes the lead, the rest clean up.",[["Gengar",1],["Garchomp",0],["Volcarona",0],["Hydreigon",0],["Lucario",0],["Salamence",0]]],
["Balanced","Pivots, hazards and two walls so no single trainer ace can run you over.",[["Therian Landorus",0],["Ferrothorn",0],["Scizor",0],["Heatran",0],["Blissey",0],["Gyarados",0]]],
["Sand","Tyranitar sets the weather, Excadrill outspeeds everything under it.",[["Tyranitar",0],["Excadrill",0],["Garchomp",1],["Gliscor",0],["Skarmory",0],["Metagross",1]]],
["Rain","Politoed boosts Water attacks and heals Toxicroak; Ferrothorn covers the Water weaknesses.",[["Politoed",0],["Gyarados",1],["Conkeldurr",1],["Toxicroak",0],["Ferrothorn",1],["Hydreigon",1]]]],

  // "What's new" entries for this guide, newest first: [date, [[icon, text key, tab], ...], flag]
  news: [['2027-01-02', [['🆕', 'nw198', 'start'], ['🔧', 'nw199', 'start']], 'zzzu'], ['2027-01-01', [['🔧', 'nw197', 'start']], 'zzzt'], ['2027-01-01', [['🔧', 'nw196', 'start']], 'zzzs'], ['2027-01-01', [['⚔️', 'nw195', 'start']], 'zzzr'], ['2027-01-01', [['✨', 'nw194', 'start']], 'zzzq'], ['2026-12-31', [['🎤', 'nw192', 'start']], 'zzzp'], ['2026-12-31', [['🧴', 'nw191', 'start']], 'zzzo'], ['2026-12-31', [['🎒', 'nw190', 'start']], 'zzzn'], ['2026-12-31', [['⚔️', 'nw189', 'start']], 'zzzm'], ['2026-12-31', [['🪟', 'nw188', 'start']], 'zzzl'], ['2026-12-31', [['👁️', 'nw187', 'start']], 'zzzk'], ['2026-12-31', [['📷', 'nw186', 'start']], 'zzzj'], ['2026-12-31', [['📷', 'nw185', 'start']], 'zzzi'], ['2026-12-31', [['📷', 'nw184', 'start']], 'zzzh'], ['2026-12-30', [['📲', 'nw183', 'start']], 'zzzg'], ['2026-12-30', [['🎯', 'nw180', 'start']], 'zzzf'], ['2026-12-30', [['📂', 'nw179', 'start']], 'zzze'], ['2026-12-30', [['💥', 'nw178', 'start']], 'zzzd'], ['2026-12-30', [['🌸', 'nw177', 'start']], 'zzzc'], ['2026-12-30', [['🌧️', 'nw175', 'start'], ['✨', 'nw176', 'start']], 'zzzb'], ['2026-12-30', [['🍃', 'nw174', 'start']], 'zzza'], ['2026-12-30', [['🌗', 'nw169', 'start']], 'zzz'], ['2026-12-30', [['🌧️', 'nw168', 'start']], 'zzy'], ['2026-12-30', [['🏞️', 'nw167', 'start']], 'zzx'], ['2026-12-30', [['🏝️', 'nw166', 'start']], 'zzw'], ['2026-12-30', [['🔈', 'nw165', 'start']], 'zzv'], ['2026-12-30', [['🎨', 'nw164', 'start']], 'zzu'], ['2026-12-29', [['👆', 'nw163', 'start']], 'zzt'], ['2026-12-29', [['⚔️', 'nw162', 'start']], 'zzs'], ['2026-12-29', [['🔥', 'nw161', 'start']], 'zzr'], ['2026-12-29', [['🎡', 'nw160', 'start']], 'zzq'], ['2026-12-29', [['🔊', 'nw159', 'start']], 'zzp'], ['2026-12-29', [['🎓', 'nw157', 'start']], 'zzo'], ['2026-12-29', [['🏅', 'nw156', 'start']], 'zzn'], ['2026-12-29', [['🏠', 'nw155', 'start']], 'zzm'], ['2026-12-29', [['🎓', 'nw154', 'start']], 'zzl'], ['2026-12-29', [['🔈', 'nw153', 'start']], 'zzk'], ['2026-12-29', [['✨', 'nw151', 'start'], ['🧩', 'nw152', 'start']], 'zzj'], ['2026-12-29', [['🏅', 'nw148', 'start'], ['🎡', 'nw149', 'start']], 'zzi'], ['2026-12-29', [['🎨', 'nw143', 'start'], ['🚧', 'nw144', 'start'], ['🔈', 'nw145', 'start']], 'zzh'], ['2026-12-28', [['💬', 'nw142', 'start']], 'zzg'], ['2026-12-28', [['💬', 'nw140', 'start'], ['🎤', 'nw141', 'start']], 'zzf'], ['2026-12-28', [['💬', 'nw136', 'start']], 'zze'], ['2026-12-28', [['💻', 'nw135', 'start']], 'zzd'], ['2026-12-28', [['🧑', 'nw129', 'start'], ['🏃', 'nw130', 'start']], 'zzc'], ['2026-12-28', [['⭐', 'nw128', 'start'], ['📕', 'nw126', 'start']], 'zzb'], ['2026-12-27', [['📕', 'nw123', 'start'], ['🚧', 'nw124', 'start']], 'zz'], ['2026-12-27',[['🧩','nw121','start']],'zy'],['2026-12-27',[['🔧','nw120','start']],'zx'],['2026-12-26',[['🔎','nw119','start']],'zw'],['2026-12-26',[['🌏','nw118','start']],'zv'],['2026-12-26',[['✨','nw117','start']],'zu'],['2026-12-26',[['🎒','nw116','start']],'zt'],['2026-12-26',[['💚','nw115','start']],'zs'],['2026-12-26',[['🛡️','nw114','start']],'zr'],['2026-12-25',[['📍','nw113','start']],'zq'],['2026-12-25',[['🔊','nw112','dex']],'zp'],['2026-12-25',[['👾','nw111','dex']],'zo'],['2026-12-25',[['💙','nw110','start']],'zn'],['2026-12-25',[['📥','nw109','start']],'zm'],['2026-12-25',[['📖','nw107','dex'],['📥','nw108','rm']],'zl'],['2026-12-25',[['🖼️','nw106','start'],['🧩','nw105','start']],'zk'],['2026-12-25',[['📈','nw102','s'],['⚡','nw103','b'],['👑','nw104','x']],'zi'],['2026-12-25',[['🛡️','nw101','b']],'zh'],['2026-12-25',[['🔧','nw100','b']],'zg'],['2026-12-25',[['👑','nw97'],['💾','nw98','b'],['🔧','nw99']],'zf'],['2026-12-25',[['🧩','nw94','b'],['🔧','nw95']],'ze'],['2026-12-25',[['⚔️','nw93','sim']],'zd'],['2026-12-24',[['⭐','nw92','start']],'zc'],['2026-12-23',[['🗺️','nw90','b'],['🧠','nw91','sim']],'zb'],['2026-12-23',[['🌐','nw89']],'za'],['2026-12-23',[['🛡️','nw86','b'],['🔧','nw87','sim'],['🔍','nw88','x']],'z'],['2026-12-23',[['🌦️','nw85','sim']],'y'],['2026-12-23',[['🔧','nw83','sim'],['🧠','nw84','sim']],'x'],['2026-12-22',[['⚡','nw82','sim']],'w'],['2026-12-22',[['👎','nw81','sim']],'v'],['2026-12-22',[['🔍','nw80','world']],'u'],['2026-12-22',[['🏷️','nw79','x']],'t'],['2026-12-22',[['🎭','nw78','sim']],'s'],['2026-12-22',[['⚙️','nw77','sim']],'r'],['2026-12-21',[['⚔️','nw76','sim']],'q'],['2026-12-21',[['⚡','nw75','sim']],'p'],['2026-12-21',[['🐞','nw74','sim']],'o'],['2026-12-21',[['🎯','nw73','sim']],'n'],['2026-12-21',[['🧠','nw72','sim']],'m'],['2026-12-21',[['🧠','nw71','sim']],'l'],['2026-12-21',[['💬','nw70','sim']],'k'],['2026-12-21',[['🤖','nw69','sim']],'j'],['2026-12-21',[['📒','nw68','sim']],'i'],['2026-12-21',[['🔁','nw67','sim']],'h'],['2026-12-21',[['⭐','nw66','sim']],'g'],['2026-12-21',[['🧬','nw65','sim']],'f'],['2026-12-21',[['🎯','nw64','sim']],'e'],['2026-12-21',[['🧪','nw63','team']],'d'],['2026-12-21',[['🏆','nw62','team']],'c'],['2026-12-21',[['🎮','nw61','team']],'b'],['2026-12-21',[['🧠','nw60','sim']],'a'],['2026-12-20',[['🧑','nw59','x']],'v'],['2026-12-20',[['📍','nw58','b']],'u'],['2026-12-19',[['⭐','nw57','sim']],'t'],['2026-12-15',[['🧪','nw56','sim']],'s'],['2026-12-15',[['⭐','nw55','sim']],'r'],['2026-12-15',[['👀','nw54','sim']],'q'],['2026-12-15',[['🏆','nw53','sim']],'p'],['2026-12-14',[['🗑️','nw52','b']],'o'],['2026-12-14',[['⭐','nw51','sim']],'n'],['2026-12-14',[['🗓️','nw50','b']],'m'],['2026-12-13',[['📈','nw48','sim']],'k'],['2026-12-13',[['📊','nw46','sim']],'i'],['2026-12-13',[['⚔️','nw43','sim']],'f'],['2026-12-13',[['🎓','nw42','trainers']],'e'],['2026-12-13',[['🧑','nw40','trainers'],['🆕','nw41','x']],'d'],['2026-12-13',[['🌍','nw38','world'],['🔎','nw39','x']],'c'],['2026-12-13',[['📍','nw37','x']],'b'],['2026-12-13',[['🆕','nw35','trainers'],['💿','nw36','tms']]],['2026-12-12',[['🎒','nw34','rm']],'z'],['2026-12-12',[['⚔️','nw31','sim'],['🌿','nw32','areas']],'x'],['2026-12-12',[['🧑','nw28','trainers'],['🪪','nw29','party']],'v'],['2026-12-12',[['✅','nw25','x'],['🧮','nw26','x']],'w'],['2026-12-12',[['🎯','nw24','x']],'t'],['2026-12-12',[['📊','nw21','party'],['✨','nw22','party'],['🔁','nw23','party']],'p'],['2026-12-12',[['🎲','nw19','gear'],['⏳','nw20','team']],'r'],['2026-12-12',[['🆕','nw17','gear'],['📂','nw18','party']]],['2026-12-09',[['🥇','nw15','world'],['📜','nw16','sim'],['🤝','nw13','sim'],['🛠️','nw14','team']],'d'],['2026-12-09',[['⭐','nw10','presets'],['🥇','nw11','sim'],['📝','nw12','sim'],['👥','nw7','world'],['🧩','nw8','team'],['⚔️','nw9','sim']]],['2026-12-08',[['💎','nw1',''],['🤔','nw2','why'],['🥈','nw3','team'],['⭐','nw4','presets'],['📣','nw5','rp'],['🗾','nw6','gear']]]]
};
