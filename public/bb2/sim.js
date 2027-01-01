/* Practice battle for the Boundless Black 2 guide. Runs entirely in the page: no server, no Claude. */
window.SIM = function (X) {
'use strict';
const {tr, E, LP, LM, LI, LA, nf} = X, LT = t => X.LT(typeof t === 'string' ? X.TY.indexOf(t) : t);  // a type by name or number
const FX = {}; let fxP = null;
const loadFx = () => fxP || (fxP = fetch(window.GAME.files.fx).then(r => r.ok ? r.json() : {}).then(d => Object.assign(FX, d)).catch(() => {}));
const Z = [0,0,0,0,0,0,0,0,0,0,[],0,0,0,0];
const fx = mv => FX[mv.k] || mv.f || Z;
const T = n => X.TI[n];
/* game rules: BB2 uses the defaults; another game's pack can change them (window.GAME.rules), e.g. Pokémon Champions:
   par = chance to be fully paralysed, slp = sleep turns to pick from, frz = {thaw, max} (thaw chance, at most this many turns),
   snow = Snow instead of Hail (no chip damage, Ice types get 1.5× Defense), terrain = Grassy / Electric / Psychic / Misty Terrain,
   ppFixed = the data already holds each move's PP, noNext = no box-based "next team" after a battle, noTested = no precomputed boss teams (tested.json),
   foeDSW = the opponent's AI also switches out of a sure knock-out (AIV bit 512; off for game bosses whose real AI is not known to)
   and plans two turns ahead in real battles (bit 1024, see think),
   illum = Illuminate keeps accuracy from being lowered */
const RU = (window.GAME && window.GAME.rules) || {};
/* RU.gen: which generation's battle rules apply (main games). BB2 and Champions don't set it and keep their own rules */
const GN = RU.gen || 99;
let RNG = Math.random;
let AIV = [3839, RU.foeDSW ? 3839 : 255], AIK = {tw:0, tr:0, pr:0, p2:0, su:0, hh:0}; /* AIK: extra points per support move, only for tuning tests */ /* AI version per side: bits: 1 Tailwind, 2 Trick Room, 4 Protect, 8 setup, 16 Helping Hand judged on the whole field, 32 aims at the partner of a foe that will likely Protect; 64 switches out when stuck; 128 Choice-lock aware; 256 singles: expects a stuck foe to switch (off: in AI-vs-AI tests it reads the other side's switch rule perfectly and overstates bosses); 512 singles: switches out of a sure knock-out into a Pokémon that takes the hit well; 1024: plans two turns ahead in real battles (think); 0 = the older one-on-one scoring (kept for A/B tests) */
const rnd = n => Math.floor(RNG() * n);
const mulberry = a => { const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.s = () => a; return f; };
const EXTRA = {tripleaxel:['Triple Axel','Ice',1,20,90,10], firstimpression:['First Impression','Bug',1,90,100,10], stompingtantrum:['Stomping Tantrum','Ground',1,75,100,10], supercellslam:['Supercell Slam','Electric',1,100,95,15]};
let STR = null; const struggle = () => STR || (STR = {n:'Struggle', t:T('Normal'), c:1, p:50, a:101, pp:0, k:'struggle'});
const ALWAYSCRIT = new Set(['stormthrow','frostbreath','wickedblow','surgingstrikes','flowertrick','zippyzap']);
const getMv = x => { if (x == null) return null; if (typeof x === 'number' || /^\d+$/.test(x)) return X.MV[x] || null; const k = X.norm(x); if (X.MVN[k] != null) return X.MV[X.MVN[k]]; const e = EXTRA[k]; return e ? {n:e[0], t:T(e[1]), c:e[2], p:e[3], a:e[4], pp:e[5], k} : null; };
const TYPEITEM = {'Charcoal':'Fire','Mystic Water':'Water','Miracle Seed':'Grass','Magnet':'Electric','Never-Melt Ice':'Ice','NeverMeltIce':'Ice','Black Belt':'Fighting','Poison Barb':'Poison','Soft Sand':'Ground','Sharp Beak':'Flying','Twisted Spoon':'Psychic','TwistedSpoon':'Psychic','Silver Powder':'Bug','SilverPowder':'Bug','Hard Stone':'Rock','Spell Tag':'Ghost','Dragon Fang':'Dragon','Black Glasses':'Dark','BlackGlasses':'Dark','Metal Coat':'Steel','Silk Scarf':'Normal','Fairy Feather':'Fairy','Flame Plate':'Fire','Splash Plate':'Water','Meadow Plate':'Grass','Zap Plate':'Electric','Icicle Plate':'Ice','Fist Plate':'Fighting','Toxic Plate':'Poison','Earth Plate':'Ground','Sky Plate':'Flying','Mind Plate':'Psychic','Insect Plate':'Bug','Stone Plate':'Rock','Spooky Plate':'Ghost','Draco Plate':'Dragon','Dread Plate':'Dark','Iron Plate':'Steel','Pixie Plate':'Fairy','Sea Incense':'Water','Wave Incense':'Water','Rose Incense':'Grass','Odd Incense':'Psychic','Rock Incense':'Rock'};
const RESIST = {Occa:'Fire',Passho:'Water',Wacan:'Electric',Rindo:'Grass',Yache:'Ice',Chople:'Fighting',Kebia:'Poison',Shuca:'Ground',Coba:'Flying',Payapa:'Psychic',Tanga:'Bug',Charti:'Rock',Kasib:'Ghost',Haban:'Dragon',Colbur:'Dark',Babiri:'Steel',Roseli:'Fairy',Chilan:'Normal'};
const CURE = {'Cheri Berry':'par','Chesto Berry':'slp','Pecha Berry':'psn','Rawst Berry':'brn','Aspear Berry':'frz'};
const PINCH = new Set(['Figy Berry','Wiki Berry','Mago Berry','Aguav Berry','Iapapa Berry']);
const PROT = new Set(['protect','detect','kingsshield','spikyshield','banefulbunker','obstruct','silktrap','burningbulwark']);
const PIVOT = new Set(['uturn','voltswitch','flipturn']);
const SEMI = new Set(['fly','dig','dive','bounce','phantomforce','shadowforce','skydrop']);
const NOPROT = new Set(['feint','phantomforce','shadowforce','hyperspacefury','hyperspacehole','hyperdrill','mightycleave']);
/* moves that cost the user half its max HP */
const SELFHALF = new Set(['mindblown','steelbeam','chloroblast']);
const BOOM = new Set(['explosion','selfdestruct','mistyexplosion']);
const MB = new Set(['moldbreaker','teravolt','turboblaze']);
const NOCALL = new Set('metronome copycat mirrormove naturepower assist mefirst sketch mimic transform struggle sleeptalk snore protect detect endure kingsshield spikyshield banefulbunker obstruct silktrap burningbulwark maxguard counter mirrorcoat metalburst comeuppance destinybond followme ragepowder spotlight helpinghand allyswitch instruct afteryou quash focuspunch beakblast shelltrap trick switcheroo thief covet bestow snatch magiccoat feint celebrate holdhands chatter wideguard quickguard matblock craftyshield revivalblessing batonpass roar whirlwind dragontail circlethrow'.split(' '));
const HAZ = {stealthrock:'sr', spikes:'sp', toxicspikes:'ts', stickyweb:'web'};
const HAZMAX = {sr:1, sp:3, ts:2, web:1};
const WXM = {raindance:'rain', sunnyday:'sun', sandstorm:'sand', hail:'hail', snowscape:'hail', chillyreception:'hail'};
const WXAB = {drizzle:'rain', drought:'sun', sandstream:'sand', snowwarning:'hail', orichalcumpulse:'sun', quicksand:'sand'};
const WXROCK = {rain:'Damp Rock', sun:'Heat Rock', sand:'Smooth Rock', hail:'Icy Rock'};
/* terrains (only when the game's rules have them) */
const TERM = {grassyterrain:'grassy', electricterrain:'electric', electerrain:'electric', psychicterrain:'psychic', mistyterrain:'misty'};
const TERAB = {grassysurge:'grassy', electricsurge:'electric', psychicsurge:'psychic', mistysurge:'misty', hadronengine:'electric', canopy:'grassy'};
const TERN = {grassy:'Grassy Terrain', electric:'Electric Terrain', psychic:'Psychic Terrain', misty:'Misty Terrain'}, TERI = {grassy:'🌿', electric:'⚡', psychic:'🔮', misty:'🌫️'};
const TERSEED = {grassy:['Grassy Seed', 2], electric:['Electric Seed', 2], psychic:['Psychic Seed', 4], misty:['Misty Seed', 4]};
const SCR = new Set(['reflect','lightscreen','auroraveil']);
const FOEST = new Set(['toxicthread','topsyturvy','trickortreat','forestscurse','electrify','powerswap','guardswap','heartswap','powersplit','guardsplit','reflecttype','conversion2','roleplay','doodle','lockon','mindreader','foresight','odorsleuth','miracleeye','corrosivegas','psychoshift','mirrormove','quash','strengthsap','soak','magicpowder','speedswap','transform','meanlook','block','spiderweb','octolock','taunt','trick','switcheroo','painsplit','encore','disable','torment','leechseed','yawn','worryseed','gastroacid','skillswap','simplebeam','entrainment','memento','attract','spite','nightmare','roar','whirlwind']);
const DONE = new Set(['splash','celebrate','holdhands','toxicthread','decorate','aromaticmist','magneticflux','dragoncheer','acupressure','afteryou','allyswitch','skillswap','roleplay','doodle','gravity','topsyturvy','powerswap','guardswap','heartswap','powersplit','guardsplit','powertrick','powershift','torment','courtchange','corrosivegas','teatime','stuffcheeks','recycle','fairylock','trickortreat','forestscurse','conversion','conversion2','reflecttype','electrify','copycat','metronome','mirrormove','naturepower','magiccoat','foresight','odorsleuth','miracleeye','lockon','mindreader','mist','spite','nightmare','psychoshift','imprison','quash','instruct','luckychant','protect','detect','kingsshield','spikyshield','banefulbunker','obstruct','silktrap','burningbulwark','endure','stealthrock','spikes','toxicspikes','stickyweb','defog','tidyup','raindance','sunnyday','sandstorm','hail','snowscape','chillyreception','reflect','lightscreen','auroraveil','trickroom','tailwind','taunt','substitute','rest','bellydrum','painsplit','haze','healbell','aromatherapy','refresh','trick','switcheroo','memento','healingwish','lunardance','batonpass','partingshot','teleport','destinybond','encore','focusenergy','aquaring','ingrain','wish','curse','psychup','strengthsap','revivalblessing','coaching','transform','soak','magicpowder','disable','speedswap','stockpile','magnetrise','safeguard','healpulse','growth','noretreat','meanlook','block','spiderweb','worryseed','gastroacid','entrainment','shedtail','perishsong','electerrain','grassyterrain','electricterrain','psychicterrain','mistyterrain','simplebeam','charge','sleeptalk','roar','whirlwind','filletaway','clangoroussoul']);
const AIL = {1:'par', 2:'slp', 3:'frz', 4:'brn', 5:'psn'};
const isStone = it => !!it && Object.values(X.MS).includes(it);
let MSR = null; const MSREV = () => { if (MSR) return MSR; const r = {}; for (const [k, v] of Object.entries(X.MS)) (r[v] = r[v] || []).push(k); return MSR = r; };

/* ---------- battle state ---------- */
let SFMT = '';
const multiI = () => X.multiOf ? X.multiOf(OPP, VAR) : null;
const autoFmt = () => { const b = X.BOSS[OPP]; const f = b && X.fmtOf ? X.fmtOf(b.tag) : ''; if (f === 'm') { const M = multiI(); return M && M.partner ? 'm' : 'd'; } return f || 's'; };
const simFmt = () => SFMT || autoFmt();
let B = null, TEAM = null, OPP = -1, VAR = 0, LVL = 50, LEAD = 0, PPMAX = 0, SRC = 'gen', OPT = null, OPREAL = 1, NEED = null, BUSY = 0, RES = null, PROG = '';
const FAILK = new Set(['lgFail','lgImm','lgAlready','lgMaxUp','lgMaxDn','lgNoTgt','lgFullHP','lgNoCh','lgTauntB']);
const snapV = () => ({act:B.sides.map(sd => sd.act ? sd.act.slice() : null), hp:B.sides.map(sd => sd.mons.map(m => m.hp)), s:B.sides.map(sd => sd.mons.map(m => m.s)), b:B.sides.map(sd => sd.mons.map(m => m.b.slice())), v:B.sides.map(sd => sd.mons.map(m => (m.conf ? 1 : 0) | (m.seed ? 2 : 0) | (m.sub ? 4 : 0) | (m.taunt ? 8 : 0) | (m.chg ? 16 : 0) | (m.rech ? 32 : 0))), it:B.sides.map(sd => sd.mons.map(m => { const d = m.side === 1 && m.ill != null ? ilOn(m) : null; return d ? d.it : m.it; })), iq:B.pvp ? B.sides.map(sd => sd.mons.map(m => { const d = m.side === 0 && m.ill != null ? ilOn(m) : null; return d ? d.it : m.it; })) : undefined, g:FX._g ? B.sides.map(sd => sd.mons.map(m => m.tt != null ? 100 + m.tt : m.dx || 0)) : null, il:B.sides.map(sd => sd.mons.map(m => (m.side === 1 || B.pvp) && m.ill != null && ilOn(m) ? m.ill : -1)), a:B.sides.map(sd => sd.a), f:{wx:B.wx, wxT:B.wxT, ter:B.ter, terT:B.terT, tr:B.tr, grv:B.grv, s:B.sides.map(sd => ({tw:sd.tw, scr:Object.assign({}, sd.scr), haz:Object.assign({}, sd.haz)}))}});
/* a silent step after each hit of a multi-hit move, so the HP bar drains hit by hit */
const hitStep = () => { if (!B || B.quiet) return; const v = snapV(); if (v) B.log.push([B.turn, 'hit', [], v]); };
/* MIST: the AI mistake counter (tests only, off on the site): wasted moves per side, by result and move */
let MIST = null;
const mistAdd = (s, k) => { if (MIST && s >= 0) { const q = s + ':' + k; MIST.c[q] = (MIST.c[q] || 0) + 1; if (MIST.ex) { const L = MIST.ex[q] = MIST.ex[q] || []; if (L.length < 3) try { L.push(MIST.ex.f(s)); } catch (e) {} } } };
const log = (k, ...a) => { if (!B) return; if (FAILK.has(k)) { B.mvF = 1; if (B.actor === 0) B.pFail = 1; } if (MIST && FAILK.has(k) && B.actor >= 0) { let av = ''; try { const A = act(B.actor), D = act(1 - B.actor); if (!multi() && A && D && A.hp > 0 && D.hp > 0 && usable(A).some(m => m.k !== B.curMv && score(A, D, m) > -20)) av = '*'; } catch (e) {} mistAdd(B.actor, k + av + '|' + (B.curMv || '?')); } if (!B.quiet) B.log.push([B.turn, k, a, snapV()]); };
/* Illusion: a foe's disguise is what you see (name, picture, item) until it is hit; your own Pokémon always go by their real name */
const ilOn = m => m.ill != null && !m.illK && m.hp > 0 && B && !B.over ? B.sides[m.side].mons[m.ill] : null;
const ilN = m => { const d = m.side === 1 ? ilOn(m) : null; return d ? d.n : m.n; };
/* q (battles between two people): the name as the other side sees it */
const ilQ = m => { const d = m.side === 0 ? ilOn(m) : null; return d ? d.n : m.n; };
const M = m => B && B.pvp ? {m:1, s:m.side, n:ilN(m), q:ilQ(m)} : {m:1, s:m.side, n:ilN(m)};
const N = m => B && B.pvp ? {m:1, s:m.side, n:ilN(m), raw:1, q:ilQ(m)} : {m:1, s:m.side, n:ilN(m), raw:1};
const V = mv => B && !B.quiet ? {v:mv.n, w:[mv.k, mv.t, mv.c, targetsFoe(mv) ? 1 : 0, fx(mv)[12] & 1, mv.p]} : {v:mv.n}; // w: for the effects (bfx.js)
const I = it => ({i:it});
const Ab = a => ({a});
const S = i => ({st:i});
const SD = s => ({sd:s});
const act = s => { const sd = B.sides[s]; if (sd.act && sd.act.length > 1 && B.fmt !== 'r') { for (const i of sd.act) if (sd.mons[i].hp > 0) return sd.mons[i]; return sd.mons[sd.act[0]]; } return sd.mons[sd.a]; };
/* ---------- formats: singles, doubles, triples, rotation ---------- */
const FN = {s:1, d:2, t:3, r:3, m:2};
const KS = t => new Set(t.split(' '));
const SPRF = KS('acid aircutter blizzard bubble captivate clangingscales coreenforcer darkvoid dazzlinggleam diamondstorm disarmingvoice electroweb eruption glaciate growl heatwave hypervoice icywind incinerate leer makeitrain matchagotcha muddywater originpulse overdrive poisongas powdersnow precipiceblades razorleaf razorwind relicsong rockslide snarl stringshot strugglebug sweetscent swift tailwhip twister venomdrench waterspout bleakwindstorm sandsearstorm springtidestorm wildboltstorm mortalspin glaciallance astralbarrage fierywrath breakingswipe burningjealousy dragonenergy thousandarrows thousandwaves landswrath cottonspore splishysplash');
const SPRA = KS('earthquake magnitude bulldoze surf discharge explosion selfdestruct lavaplume sludgewave boomburst petalblizzard searingshot parabolicharge paraboliccharge mindblown brutalswing synchronoise mistyexplosion corrosivegas');
/* move families some abilities care about (slicing, bullets and bombs, wind); a game's rules can add slicing moves */
const SLICE = KS('aerialace aircutter airslash aquacutter behemothblade bitterblade ceaselessedge crosspoison cut furycutter kowtowcleave leafblade mightycleave nightslash populationbomb psyblade psychocut razorleaf razorshell sacredsword secretsword slash solarblade stoneaxe tachyoncutter xscissor ' + (RU.slice || ''));
const BULLET = KS('acidspray aurasphere barrage beakblast bulletseed eggbomb electroball energyball focusblast gyroball iceball magnetbomb mistball mudbomb octazooka pollenpuff pyroball rockblast rockwrecker searingshot seedbomb shadowball sludgebomb syrupbomb weatherball zapcannon');
const WIND = KS('aeroblast aircutter bleakwindstorm blizzard fairywind gust heatwave hurricane icywind petalblizzard sandsearstorm springtidestorm twister whirlwind wildboltstorm');
const RAGE = KS('outrage thrash petaldance ragingfury'), NODEF = KS('sacredsword darkestlariat chipaway'), ROLLS = KS('furycutter rollout iceball echoedvoice');
const NOGRV = new Set('fly bounce highjumpkick jumpkick flyingpress magnetrise splash telekinesis skydrop'.split(' ')), DAZ = new Set(['armortail','queenlymajesty','dazzling']), NOAB = KS('trace receiver powerofalchemy imposter illusion disguise stancechange zerotohero battlebond schooling shieldsdown powerconstruct multitype rkssystem commander iceface wonderguard flowergift forecast hungerswitch asone goodasgold neutralizinggas protosynthesis quarkdrive terashift terashell');
const everyone = () => multi() ? [...field(0), ...field(1)] : [act(0), act(1)].filter(m => m && m.hp > 0);
/* an ability that works on everyone on the field (Fairy Aura, Sword of Ruin...); B.fab says whether anyone in this battle has one */
const FAB = KS('fairyaura darkaura aurabreak swordofruin beadsofruin tabletsofruin vesselofruin');
const onF = (ab, not) => !!B.fab && everyone().some(m => m !== not && m.ab === ab);
const fabSet = () => { B.gas = B.sides.some(sd => sd.mons.some(m => m.ab === 'neutralizinggas')) ? 1 : 0; B.fab = B.sides.some(sd => sd.mons.some(m => FAB.has(m.ab) || (X.MS && MSREV()[m.it] || []).some(k => { const mm = X.BYK.get(k), a = mm && X.AB[mm.a[0]]; return a && FAB.has(X.norm(a.n)); }))) ? 1 : 0; };
const kgOf = m => { let w = (FX._w && FX._w[m.m.k]) || 60; if (m.ab === 'heavymetal') w *= 2; if (m.ab === 'lightmetal' || m.it === 'Float Stone') w /= 2; if (m.lite) w -= 100 * m.lite; return Math.max(.1, w); };
/* moves with rules of their own: Fling throws the held item, Natural Gift uses up the Berry and takes its type, some moves are physical or special, whichever hits harder */
const FLING = {70:['Dragon Fang', 'Poison Barb'], 80:['Assault Vest', 'Heavy-Duty Boots', 'Quick Claw', 'Razor Claw', 'Safety Goggles', 'Weakness Policy'], 60:['Damp Rock', 'Heat Rock', 'Leek', 'Rocky Helmet', 'Terrain Extender'], 100:['Hard Stone'], 40:['Icy Rock'], 130:['Iron Ball'], 50:['Sharp Beak'],
  30:['Adrenaline Orb', 'Black Belt', 'Black Glasses', 'Black Sludge', 'Booster Energy', 'Charcoal', 'Eject Button', 'Flame Orb', "King's Rock", 'Life Orb', 'Light Ball', 'Light Clay', 'Magnet', 'Metal Coat', 'Metronome', 'Miracle Seed', 'Mirror Herb', 'Mystic Water', 'Never-Melt Ice', 'Razor Fang', 'Scope Lens', 'Shell Bell', 'Spell Tag', 'Toxic Orb', 'Twisted Spoon']};
const flingP = it => { for (const p in FLING) if (FLING[p].includes(it)) return +p; return / Plate$/.test(it) ? 90 : 10; };
const GIFTT = {Aspear:'Ice', Babiri:'Steel', Charti:'Rock', Cheri:'Fire', Chesto:'Water', Chilan:'Normal', Chople:'Fighting', Coba:'Flying', Colbur:'Dark', Grepa:'Flying', Haban:'Dragon', Hondew:'Ground', Kasib:'Ghost', Kebia:'Poison', Kelpsy:'Fighting', Leppa:'Fighting', Lum:'Flying', Occa:'Fire', Oran:'Poison', Passho:'Water', Payapa:'Psychic', Pecha:'Electric', Persim:'Ground', Pomeg:'Ice', Qualot:'Poison', Rawst:'Grass', Rindo:'Grass', Roseli:'Fairy', Shuca:'Ground', Sitrus:'Psychic', Tamato:'Psychic', Tanga:'Bug', Wacan:'Electric', Yache:'Ice'};
const giftT = it => / Berry$/.test(it || '') ? GIFTT[it.replace(/ Berry$/, '')] : null;
const MINIH = KS('bodyslam dragonrush flyingpress heatcrash heavyslam steamroller stomp supercellslam maliciousmoonsault');
const isPhys = (A, D, mv) => { const k = mv.k; if (k !== 'photongeyser' && k !== 'terastarstorm' && k !== 'shellsidearm' && !(k === 'terablast' && A.tt != null)) return mv.c === 1; const v = (m, i) => m.st[i] * bm(m.b[i]); return k === 'shellsidearm' ? v(A, 1) / v(D, 2) > v(A, 3) / v(D, 4) : v(A, 1) > v(A, 3); };
/* moves that need something first: they fail without it (the AI knows it too) */
function cantDo(A, D, mv) {
  if (D && D.dx && (fx(mv)[13] === 9 || DXNO.has(mv.k))) return true;
  switch (mv.k) {
    case 'lastresort': return A.mv.length < 2 || A.mv.some(x => x.k !== 'lastresort' && !(A.usd || []).includes(x.k));
    case 'belch': return !A.ateE;
    case 'spitup': case 'swallow': return !A.stock;
    case 'fling': return !A.it || isStone(A.it);
    case 'naturalgift': return !giftT(A.it);
  }
  return false;
}
const isContact = (A, mv) => !!(fx(mv)[12] & 1) && A.ab !== 'longreach' && A.it !== 'Protective Pads' && !(A.it === 'Punching Glove' && fx(mv)[12] & 8);
/* Protosynthesis (sun) and Quark Drive (Electric Terrain), or Booster Energy: the best stat goes up */
const pdx = m => { if (!((m.ab === 'protosynthesis' && (m.pdxB || wx() === 'sun')) || (m.ab === 'quarkdrive' && (m.pdxB || (RU.terrain && B.ter === 'electric'))))) return 0; let bi = 1, bv = -1; for (let i = 1; i <= 5; i++) { const v = m.st[i] * bm(m.b[i]); if (v > bv) { bv = v; bi = i; } } return bi; };
const slow = m => m.ab === 'slowstart' && B.turn - (m.inT || 0) < 5;
/* moves with priority that can't reach their target: Psychic Terrain, Armor Tail, Queenly Majesty, Dazzling */
const prBlk = (A, D, mv) => D.side !== A.side && prio(A, mv) > 0 && (terOn(D, 'psychic') || (!ign(A) && [D, ...allies(D)].some(o => DAZ.has(o.ab)))) ? 1 : 0;
/* held in: can't be switched out by choice (Shadow Tag, Arena Trap, Magnet Pull, a binding move, Mean Look, a rampage) */
function trapped(m) {
  if (!m || m.hp <= 0) return 0;
  if (m.rage || m.cmd || m.cmdBy) return 1;
  if (B && B.flk && !(GN > 5 && has(m, 'Ghost')) && m.it !== 'Shed Shell') return 1;
  if ((GN > 5 && has(m, 'Ghost')) || m.it === 'Shed Shell' || (RU.runAway && m.ab === 'runaway')) return 0;
  if (m.bind || m.trp) return 1;
  return (multi() ? adjFoes(m) : [act(1 - m.side)]).some(o => o && o.hp > 0 && ((o.ab === 'shadowtag' && m.ab !== 'shadowtag') || ((o.ab === 'arenatrap' || o.ab === 'quicksand') && grounded(m)) || (o.ab === 'magnetpull' && has(m, 'Steel')))) ? 1 : 0;
}
/* the Pokémon you may switch to by choice */
const benchV = (s, slot) => { const m = slot != null && B.sides[s].act ? B.sides[s].mons[B.sides[s].act[slot]] : act(s); return trapped(m) ? [] : bench(s, slot); };
const multi = () => !!B && (B.fmt === 'd' || B.fmt === 't' || B.fmt === 'm');
const actsOf = s => { const sd = B.sides[s]; return (sd.act || [sd.a]).map(i => sd.mons[i]); };
const field = s => multi() ? actsOf(s).filter(m => m && m.hp > 0) : [act(s)].filter(m => m && m.hp > 0);
const slotOf = m => { const sd = B.sides[m.side]; return (sd.act || [sd.a]).indexOf(sd.mons.indexOf(m)); };
const adjFoes = m => { const F = field(1 - m.side).filter(o => !o.cmd); if (B.fmt !== 't') return F; const k = slotOf(m); return F.filter(o => Math.abs((2 - slotOf(o)) - k) <= 1); };
const allies = m => multi() ? field(m.side).filter(o => o !== m && (B.fmt !== 't' || Math.abs(slotOf(o) - slotOf(m)) <= 1)) : [];
const spreadMv = mv => SPRF.has(mv.k) || SPRA.has(mv.k) || (mv.k === 'expandingforce' && !!B && !!RU.terrain && B.ter === 'psychic');
const alive = sd => sd.mons.filter(x => x.hp > 0);
const bm = b => b >= 0 ? (2 + b) / 2 : 2 / (2 - b);
const am = b => b >= 0 ? (3 + b) / 3 : 3 / (3 - b);
const has = (m, ...t) => t.some(x => m.t.includes(T(x)));
const ign = A => MB.has(A.ab);

const maxPP = (mv, up) => { const b = mv.pp || 10; if (RU.ppFixed) return b; return up && b > 1 ? Math.floor(b * 8 / 5) : b; };
function mon(side, m, lv, nat, ev, ab, it, mv, up, iv) {
  const st = X.stats(m, lv, nat, ev, iv), ppm = mv.map(x => maxPP(x, up));
  const o = {side, m, n:m.n, lv, nat, ev, iv, t:m.t.slice(), abN:ab || '', ab:X.norm(ab || ''), it:it || '', st, max:st[0], hp:st[0], mv, ppm, pp:ppm.slice(),
    b:[0,0,0,0,0,0,0,0], s:'', sT:0, tox:0, conf:0, seed:0, sub:0, lock:null, rech:0, chg:null, semi:0, prot:0, protN:0, fresh:1,
    taunt:0, yawn:0, ff:0, fe:0, ring:0, curse:0, bind:0, enc:0, dbond:0, charged:0, endure:0, ko:0, abB:ab || '', itIn:it || '', it0:it || '', airB:it === 'Air Balloon', lastMv:null, lastBy:null, hitThis:null, moved:0};
  if (o.ab === 'stancechange') stance(o, 0);
  if (o.ab === 'klutz' && o.it && !isStone(o.it)) { o.itK = o.it; o.it = ''; o.itIn = ''; o.airB = false; }
  return o;
}
const mkP = (v, lv) => Object.assign(mon(0, v.m, v.lv || lv, v.nat, Array.isArray(v.ev) ? v.ev : X.evs(v.ev), v.ab.n, v.i, v.mv.map(x => getMv(x.n)).filter(Boolean), PPMAX, v.iv), { sh: !!v.sh }, GM() === 'tera' ? {tera:teraOf(v)} : null);
const mkA = f => mon(0, f.m, f.lv, f.nat, f.ev || [0,0,0,0,0,0], String(f.ab || '').split(' / ')[0], f.it, f.mv.map(getMv).filter(Boolean), undefined, f.iv || undefined);
const mkF = f => gimOf(f, mkF0(f)), mkF0 = f => mon(1, f.m, f.lv, f.nat, f.ev || [0,0,0,0,0,0], String(f.ab || '').split(' / ')[0], f.it, f.mv.map(getMv).filter(Boolean), undefined, f.iv || undefined);
const mkP0 = v => mkP(v, LVL);
const side = mons => ({mons, a:0, act:[0], haz:{sr:0, sp:0, ts:0, web:0}, scr:{reflect:0, lightscreen:0, auroraveil:0}, tw:0, lc:0, mega:0, hw:0, wish:null});

const wx = () => { if (!B.wx) return ''; for (const s of [0,1]) for (const m of (multi() ? actsOf(s) : [act(s)])) if (m && m.hp > 0 && (m.ab === 'cloudnine' || m.ab === 'airlock' || m.ab === 'canopy')) return ''; return B.wx; };
/* the weather as this Pokémon's own moves feel it (Mega Sol: always sunlight) */
const wxA = A => A && A.ab === 'megasol' ? 'sun' : wx();
const grounded = m => (B && B.grv > 0) || m.it === 'Iron Ball' || !!m.smk || (!has(m, 'Flying') && m.ab !== 'levitate' && m.ab !== 'eelevate' && !m.airB && !m.semi && !m.mgr);
function speed(m) {
  let s = m.st[5] * bm(m.b[5]); const w = wx();
  if (m.it === 'Choice Scarf' && !m.dx) s *= 1.5;
  if (m.s === 'par' && m.ab !== 'quickfeet') s *= GN < 7 ? .25 : .5;
  if (B.sides[m.side].tw) s *= 2;
  if ((w === 'rain' && m.ab === 'swiftswim') || (w === 'sun' && m.ab === 'chlorophyll') || (w === 'sand' && m.ab === 'sandrush') || (w === 'hail' && m.ab === 'slushrush')) s *= 2;
  if (m.ab === 'quickfeet' && m.s) s *= 1.5;
  if (m.ab === 'unburden' && m.itIn && !m.it) s *= 2;
  if (m.ab === 'surgesurfer' && RU.terrain && B.ter === 'electric') s *= 2;
  if (m.ab === 'rapidflow' && w === 'rain') s *= 2;
  if (slow(m)) s *= .5;
  if (pdx(m) === 5) s *= 1.5;
  if (m.it === 'Iron Ball') s *= .5;
  return Math.floor(s);
}
const faster = (a, b) => B.tr ? speed(a) < speed(b) : speed(a) > speed(b);
function prio(m, mv) {
  const f = fx(mv); let p = f[0];
  if (m.ab === 'prankster' && !mv.c) p++;
  if (m.ab === 'galewings' && mv.t === T('Flying') && (GN === 6 || m.hp === m.max)) p++;
  if (m.ab === 'triage' && (f[4] > 0 || f[3] > 0)) p += 3;
  if (mv.k === 'grassyglide' && B && terOn(m, 'grassy')) p++;
  if ((m.ab === 'myceliummight' && !mv.c) || m.ab === 'stall') p -= .1;
  return p;
}
function mtype(A, mv) {
  let t = mv.t; if (mv.z0 && GM() === 'z') return [t, 1]; if (mv.k === 'terablast' && A.tt != null) return [A.tt, 1];
  if (A.elec && mv.c) return [T('Electric'), 1];
  if (mv.k === 'weatherball') { const w = wxA(A); t = w === 'rain' ? T('Water') : w === 'sun' ? T('Fire') : w === 'sand' ? T('Rock') : w === 'hail' ? T('Ice') : T('Normal'); }
  if (mv.k === 'terrainpulse' && RU.terrain && B && B.ter && grounded(A)) t = T({grassy:'Grass', electric:'Electric', psychic:'Psychic', misty:'Fairy'}[B.ter]);
  if (mv.k === 'judgment' && TYPEITEM[A.it]) t = T(TYPEITEM[A.it]);
  if (mv.k === 'naturalgift' && giftT(A.it)) t = T(giftT(A.it));
  if (mv.k === 'multiattack' && /^Silvally/.test(A.m.n)) t = A.m.t[0];
  if (mv.k === 'technoblast') t = T({'Douse Drive':'Water', 'Shock Drive':'Electric', 'Burn Drive':'Fire', 'Chill Drive':'Ice'}[A.it] || 'Normal');
  if (mv.k === 'ivycudgel') t = T(/Wellspring/.test(A.m.n) ? 'Water' : /Hearthflame/.test(A.m.n) ? 'Fire' : /Cornerstone/.test(A.m.n) ? 'Rock' : 'Grass');
  if (mv.k === 'revelationdance' && A.t.length) t = A.t[0];
  if (mv.k === 'aurawheel' && !!A.hang !== /^Hangry/.test(A.n)) t = T('Dark');
  if (A.ab === 'liquidvoice' && fx(mv)[12] & 16) return [T('Water'), 1];
  if (mv.c && A.ab === 'normalize') return [T('Normal'), GN < 7 ? 1 : 1.2];
  if (mv.c && t === T('Normal') && !['weatherball','terrainpulse','judgment','revelationdance','multiattack','technoblast','naturalgift'].includes(mv.k)) { const a = {pixilate:'Fairy', aerilate:'Flying', refrigerate:'Ice', galvanize:'Electric', dragonize:'Dragon'}[A.ab]; if (a) return [T(a), GN === 6 ? 1.3 : 1.2]; }
  return [t, 1];
}
const secondary = mv => { const f = fx(mv); return (f[7] > 0 && f[6] > 0 && f[6] !== 8) || f[8] > 0 || (f[10].length && (f[13] === 6 || (f[13] === 7 && f[10].every(x => x[1] > 0)))); };
const beatL = A => B.sides[A.side].mons.filter(m => m === A || (m.hp > 0 && !m.s));
function power(A, D, mv) {
  let p = mv.p; const k = mv.k;
  switch (k) {
    case 'eruption': case 'waterspout': case 'dragonenergy': p = Math.max(1, Math.floor(150 * A.hp / A.max)); break;
    case 'wringout': case 'crushgrip': p = Math.max(1, Math.floor(120 * D.hp / D.max)); break;
    case 'flail': case 'reversal': { const r = Math.floor(48 * A.hp / A.max); p = r <= 1 ? 200 : r <= 4 ? 150 : r <= 9 ? 100 : r <= 16 ? 80 : r <= 32 ? 40 : 20; break; }
    case 'gyroball': p = Math.min(150, Math.floor(25 * speed(D) / Math.max(1, speed(A))) + 1); break;
    case 'electroball': { const r = speed(A) / Math.max(1, speed(D)); p = r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40; break; }
    case 'storedpower': case 'powertrip': p = 20 + 20 * A.b.slice(1).reduce((s, x) => s + Math.max(0, x), 0); break;
    case 'return': case 'frustration': p = 102; break;
    case 'grassknot': case 'lowkick': { const w = kgOf(D); p = w >= 200 ? 120 : w >= 100 ? 100 : w >= 50 ? 80 : w >= 25 ? 60 : w >= 10 ? 40 : 20; break; }
    case 'heavyslam': case 'heatcrash': { const r = kgOf(A) / kgOf(D); p = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; break; }
    case 'ragefist': p = 50 + 50 * Math.min(6, A.hitN || 0); break;
    case 'payback': if (D.moved || (!A.moved && !faster(A, D))) p *= 2; break;
    case 'assurance': if (D.hitThis) p *= 2; break;
    case 'retaliate': if (B.sides[A.side].mons.some(m => m.ko && m.koT === B.turn - 1)) p *= 2; break;
    case 'pursuit': if (B.purs) p *= 2; break;
    case 'furycutter': case 'rollout': case 'iceball': case 'echoedvoice': { const n = A.cons && A.cons.k === k ? A.cons.n : 0; if (A.curl && (k === 'rollout' || k === 'iceball')) p *= 2; p = k === 'furycutter' ? Math.min(160, p * 2 ** n) : k === 'echoedvoice' ? Math.min(200, p * (1 + n)) : p * 2 ** Math.min(4, n); break; }
    case 'wakeupslap': if (D.s === 'slp') p *= 2; break;
    case 'triplekick': p = 20; break;
    case 'ficklebeam': p *= 1.3; break;
    case 'psyblade': if (RU.terrain && B.ter === 'electric') p *= 1.5; break;
    case 'facade': if (A.s) p *= 2; break;
    case 'hex': case 'infernalparade': if (D.s) p *= 2; break;
    case 'venoshock': case 'barbbarrage': if (D.s === 'psn' || D.s === 'tox') p *= 2; break;
    case 'acrobatics': if (!A.it) p *= 2; break;
    case 'boltbeak': case 'fishiousrend': if (!D.moved) p *= 2; break;
    case 'lastrespects': p = 50 + 50 * B.sides[A.side].mons.filter(m => m.hp <= 0).length; break;
    case 'hardpress': p = Math.max(1, Math.floor(100 * D.hp / D.max)); break;
    case 'knockoff': if (GN > 5 && D.it && !isStone(D.it)) p = Math.floor(p * 1.5); break;
    case 'weatherball': if (wxA(A)) p = 100; break;
    case 'brine': if (D.hp * 2 <= D.max) p *= 2; break;
    case 'stompingtantrum': case 'temperflare': if (A.flT && A.flT === B.turn - 1) p *= 2; break;
    case 'lashout': if (A.lowT === B.turn && B.turn) p *= 2; break;
    case 'punishment': p = Math.min(200, 60 + 20 * D.b.slice(1).reduce((s, x) => s + Math.max(0, x), 0)); break;
    case 'trumpcard': { const i = A.mv.indexOf(mv), l = (A.pp ? A.pp[i] : 5) - (B.actor === A.side && B.curMv === k ? 0 : 1); p = l <= 0 ? 200 : l === 1 ? 80 : l === 2 ? 60 : l === 3 ? 50 : 40; break; }
    case 'spitup': p = 100 * (A.stock || 1); break;
    case 'fling': p = flingP(A.it); break;
    case 'naturalgift': p = 80; break;
    case 'beatup': { const L = beatL(A); p = L.reduce((s, m) => s + 5 + Math.floor((m.m.s ? m.m.s[1] : 80) / 10), 0) / L.length; break; }
    case 'fusionbolt': case 'fusionflare': if (B.lastU && B.lastUT === B.turn && B.lastU.k === (k === 'fusionbolt' ? 'fusionflare' : 'fusionbolt')) p *= 2; break;
    case 'gravapple': if (B.grv) p *= 1.5; break;
    case 'ivycudgel': if (/Mask Ogerpon/.test(A.m.n)) p *= 1.2; break;
    case 'avalanche': case 'revenge': if (A.hitThis) p *= 2; break;
    case 'solarbeam': case 'solarblade': { const w = wxA(A); if (w && w !== 'sun') p /= 2; break; }
    case 'hiddenpower': p = 60; break;
    case 'tripleaxel': p = 40; break;
  }
  if (!p || p <= 1) p = 60;
  if (RU.terrain && B.ter) {
    if (k === 'risingvoltage' && terOn(D, 'electric')) p *= 2;
    if (k === 'expandingforce' && terOn(A, 'psychic')) p *= 1.5;
    if (k === 'terrainpulse' && terOn(A, B.ter)) p *= 2;
    if (k === 'mistyexplosion' && terOn(A, 'misty')) p *= 1.5;
  }
  return p;
}
/* how effective the type itself is: Thick Fat, Heatproof and co. halve the damage but don't change that (Expert Belt, Tinted Lens, resist Berries) */
const teOf = (A, D, t, e) => { if (ign(A) || !e) return e; const a = X.dm(t, D.t, D.abN), b = X.dm(t, D.t, ''); return a && b && a !== b ? e * b / a : e; };
const bst = m => m.m.s ? m.m.s.reduce((a, b) => a + b, 0) : 0;
/* Parental Bond: single hits strike twice, the second at a quarter of the damage */
const pbond = (A, mv) => { const f = fx(mv); return A.ab === 'parentalbond' && mv.c && !(f[2] > 1) && !(f[12] & 2) && f[13] !== 9 && !BOOM.has(mv.k) && !['fling', 'finalgambit', 'endeavor', 'rollout', 'iceball', 'futuresight', 'doomdesire', 'struggle'].includes(mv.k); };
function calc(A, D, mv, o) {
  const [t, ate] = mtype(A, mv), ph = isPhys(A, D, mv), k = mv.k, f = fx(mv), fl = f[12], dab = ign(A) ? '' : D.ab;
  let p = power(A, D, mv) * ate;
  if (RU.terrain && B.ter) {
    if ((terOn(A, 'grassy') && t === T('Grass')) || (terOn(A, 'electric') && t === T('Electric')) || (terOn(A, 'psychic') && t === T('Psychic'))) p *= GN < 8 ? 1.5 : 1.3;
    if (terOn(D, 'misty') && t === T('Dragon')) p *= .5;
    if (terOn(D, 'grassy') && ['earthquake','bulldoze','magnitude'].includes(k)) p *= .5;
  }
  if (A.ab === 'technician' && p <= 60) p *= 1.5;
  if (A.ab === 'underdog' && bst(D) > bst(A)) p *= 1.3;
  if (A.ab === 'ironfist' && fl & 8) p *= 1.2;
  if (A.ab === 'strongjaw' && fl & 64) p *= 1.5;
  if (A.ab === 'megalauncher' && fl & 128) p *= 1.5;
  if (A.ab === 'toughclaws' && fl & 1) p *= 1.3;
  if (A.ab === 'sheerforce' && secondary(mv)) p *= 1.3;
  if (A.ab === 'reckless' && f[3] < 0) p *= 1.2;
  if (A.ab === 'punkrock' && fl & 16) p *= 1.3;
  if (A.ab === 'sandforce' && wx() === 'sand' && [T('Rock'), T('Ground'), T('Steel')].includes(t)) p *= 1.3;
  if (A.hp * 3 <= A.max && {overgrow:T('Grass'), blaze:T('Fire'), torrent:T('Water'), swarm:T('Bug')}[A.ab] === t) p *= 1.5;
  if (A.ab === 'sharpness' && SLICE.has(k)) p *= 1.5;
  if (A.ab === 'supremeoverlord') p *= 1 + .1 * Math.min(5, B.sides[A.side].mons.filter(m => m.hp <= 0).length);
  if (t === T('Steel')) { if (A.ab === 'steelyspirit') p *= 1.5; for (const o of allies(A)) if (o.ab === 'steelyspirit') p *= 1.5; }
  if (multi()) for (const o of allies(A)) { if (o.ab === 'powerspot' || (o.ab === 'battery' && !ph)) p *= 1.3; }
  if (A.ab === 'analytic' && (D.moved || (!A.moved && !faster(A, D) && prio(A, mv) <= 0))) p *= 1.3;
  if (A.ab === 'toxicboost' && ph && (A.s === 'psn' || A.s === 'tox')) p *= RU.toxBoost || 1.5;
  if (A.ab === 'flareboost' && !ph && A.s === 'brn') p *= 1.5;
  if (A.ab === 'stunshock' && fl & 16) p *= 1.3;
  if (A.ab === 'thunderfist' && fl & 8) p *= 1.2;
  if (A.ab === 'oneblow' && fl & 1) p *= 1.3;
  if (A.ab === 'stormcommander' && wx() === 'rain' && (t === T('Water') || t === T('Dragon'))) p *= 1.5;
  if (B.fab && ((t === T('Fairy') && onF('fairyaura')) || (t === T('Dark') && onF('darkaura')))) p *= onF('aurabreak') ? .75 : 1.33;
  if (A.it === 'Punching Glove' && fl & 8) p *= 1.1;
  if (A.it === 'Soul Dew' && /^Lati[ao]s/.test(A.m.n.replace(/^Mega /, '')) && (t === T('Psychic') || t === T('Dragon')) && GN > 6) p *= 1.2;
  if (A.it === 'Griseous Orb' && /Giratina/.test(A.m.n) && (t === T('Ghost') || t === T('Dragon')) || A.it === 'Adamant Crystal' && /Dialga/.test(A.m.n) && (t === T('Steel') || t === T('Dragon')) || A.it === 'Lustrous Globe' && /Palkia/.test(A.m.n) && (t === T('Water') || t === T('Dragon'))) p *= 1.2;
  if (A.it === 'Metronome' && A.cons && A.cons.k === k) p *= Math.min(2, 1 + .2 * A.cons.n);
  if (A.ff && t === T('Fire')) p *= 1.5;
  if (A.charged && t === T('Electric')) p *= 2;
  if (A.hh) p *= 1.5;
  const ti = TYPEITEM[A.it]; if (ti && T(ti) === t) p *= GN < 4 ? 1.1 : 1.2;
  if (o.gem) p *= GN === 5 ? 1.5 : 1.3;
  if ((A.it === 'Muscle Band' && ph) || (A.it === 'Wise Glasses' && !ph)) p *= 1.1;
  if (dab === 'dryskin' && t === T('Fire')) p *= 1.25;
  if (A.tt != null && t === A.tt && p < 60 && !(f[2] > 1) && f[0] <= 0) p = 60; /* weak moves of the Tera type */
  p = Math.max(1, Math.floor(p));
  const U = k === 'foulplay' ? D : A, si = k === 'bodypress' ? 2 : ph ? 1 : 3;
  let ab = U.b[si]; if (dab === 'unaware') ab = 0; if (o.crit && ab < 0) ab = 0;
  let a = Math.floor((U === A && A.stB ? A.stB : U.st)[si] * bm(ab));
  if (ph && (A.ab === 'hugepower' || A.ab === 'purepower')) a *= 2;
  if (ph && A.ab === 'hustle') a *= 1.5;
  if (ph && A.ab === 'guts' && A.s) a *= 1.5;
  if (!A.dx && ((A.it === 'Choice Band' && ph) || (A.it === 'Choice Specs' && !ph))) a *= 1.5;
  if (!ph && (A.ab === 'plus' || A.ab === 'minus') && allies(A).some(x => x.ab === 'plus' || x.ab === 'minus')) a *= 1.5;
  if (!ph && A.ab === 'solarpower' && wx() === 'sun') a *= 1.5;
  if (A.ab === 'waterbubble' && t === T('Water')) a *= 2;
  if ({dragonsmaw:T('Dragon'), rockypayload:T('Rock'), steelworker:T('Steel'), firemane:T('Fire')}[A.ab] === t) a *= 1.5;
  if (A.ab === 'transistor' && t === T('Electric')) a *= 1.3;
  if (ph && A.ab === 'gorillatactics') a *= 1.5;
  if (ph && A.ab === 'orichalcumpulse' && wx() === 'sun') a *= 1.33;
  if (!ph && A.ab === 'hadronengine' && RU.terrain && B.ter === 'electric') a *= 1.33;
  if (A.ab === 'defeatist' && A.hp * 2 <= A.max) a *= .5;
  if (ph && slow(A)) a *= .5;
  if (A.ab === 'stakeout' && D.inT === B.turn && B.turn) a *= 2;
  if (A.it === 'Light Ball' && /Pikachu/.test(A.m.n) && (GN > 3 || !ph)) a *= 2;
  if (GN < 7 && A.it === 'Soul Dew' && !ph && /Lati[ao]s/.test(A.m.n)) a *= 1.5;
  if (A.it === 'DeepSeaTooth' && !ph && A.m.n === 'Clamperl') a *= 2;
  if (A.it === 'Thick Club' && ph && /Cubone|Marowak/.test(A.m.n)) a *= 2;
  if (pdx(U) === si) a *= 1.3;
  if (B.fab && onF(ph ? 'tabletsofruin' : 'vesselofruin', A) && A.ab !== (ph ? 'tabletsofruin' : 'vesselofruin')) a *= .75;
  const di = (ph || ['psyshock','psystrike','secretsword'].includes(k)) ? 2 : 4;
  let db = D.b[di]; if (A.ab === 'unaware' || NODEF.has(k)) db = 0; if (o.crit && db > 0) db = 0;
  let d = Math.floor(D.st[di] * bm(db)); const w = wx();
  if (w === 'sand' && di === 4 && has(D, 'Rock') && GN > 3) d *= 1.5;
  if (GN < 7 && D.it === 'Soul Dew' && di === 4 && /Lati[ao]s/.test(D.m.n)) d *= 1.5;
  if (GN < 5 && BOOM.has(k)) d *= .5;
  if (RU.snow && w === 'hail' && di === 2 && has(D, 'Ice')) d *= 1.5;
  if (D.it === 'Eviolite' && D.m.nfe) d *= 1.5;
  if (D.it === 'DeepSeaScale' && di === 4 && D.m.n === 'Clamperl') d *= 2;
  if (D.it === 'Assault Vest' && di === 4) d *= 1.5;
  if (dab === 'grasspelt' && di === 2 && RU.terrain && B.ter === 'grassy') d *= 1.5;
  if (pdx(D) === di) d *= 1.3;
  if (B.fab && D.ab !== (di === 2 ? 'swordofruin' : 'beadsofruin') && onF(di === 2 ? 'swordofruin' : 'beadsofruin', D)) d *= .75;
  if (dab === 'furcoat' && di === 2) d *= 2;
  if (dab === 'marvelscale' && D.s && di === 2) d *= 1.5;
  a = Math.max(1, Math.floor(a)); d = Math.max(1, Math.floor(d));
  let x = Math.floor(Math.floor(Math.floor(2 * A.lv / 5 + 2) * p * a / d) / 50) + 2;
  if (o.spread) x = Math.floor(x * (GN === 3 ? .5 : .75));
  const w1 = A.ab === 'megasol' ? 'sun' : w;
  if (w1 === 'rain') { if (t === T('Water')) x *= 1.5; else if (t === T('Fire')) x *= .5; }
  if (w1 === 'sun') { if (t === T('Fire') || k === 'hydrosteam') x *= 1.5; else if (t === T('Water')) x *= .5; }
  x = Math.floor(x);
  if (o.crit) x = Math.floor(x * (GN < 6 ? (GN === 1 ? (2 * A.lv + 5) / (A.lv + 5) : A.ab === 'sniper' ? 3 : 2) : A.ab === 'sniper' || A.ab === 'deadeye' ? 2.25 : 1.5));
  x = Math.floor(x * o.roll / 100);
  if (A.tt != null) { if (k !== 'struggle') { const o0 = A.t0.includes(t); if (o0 || t === A.tt) x = Math.floor(x * (o0 && t === A.tt ? (A.ab === 'adaptability' ? 2.25 : 2) : t === A.tt && A.ab === 'adaptability' ? 2 : 1.5)); } }
  else if (k !== 'struggle' && (A.t.includes(t) || ((A.ab === 'protean' || A.ab === 'libero') && (GN < 9 || !A.prt)))) x = Math.floor(x * (A.ab === 'adaptability' ? 2 : 1.5));
  x = Math.floor(x * o.eff);
  if (ph && A.s === 'brn' && A.ab !== 'guts' && k !== 'facade') x = Math.floor(x / 2);
  const sd = B.sides[D.side];
  if (!o.crit && A.ab !== 'infiltrator' && !['brickbreak','psychicfangs','ragingbull'].includes(k) && (sd.scr.auroraveil || (ph ? sd.scr.reflect : sd.scr.lightscreen))) x = Math.floor(multi() ? x * 2732 / 4096 : x / 2);
  let m = 1; const te = teOf(A, D, t, o.eff);
  if (A.it === 'Life Orb') m *= 1.3;
  if (A.it === 'Expert Belt' && te > 1) m *= 1.2;
  if ((k === 'collisioncourse' || k === 'electrodrift') && te > 1) m *= 5461 / 4096;
  if (A.ab === 'tintedlens' && te < 1) m *= 2;
  if (te > 1 && ['filter','solidrock','prismarmor'].includes(dab)) m *= .75;
  if ((dab === 'multiscale' || D.ab === 'shadowshield') && D.hp === D.max) m *= .5;
  if (dab === 'fluffy') { if (isContact(A, mv)) m *= .5; if (t === T('Fire')) m *= 2; }
  if (dab === 'icescales' && !ph) m *= .5;
  if (dab === 'auraguard' && isContact(A, mv)) m *= .5;
  if (A.ab === 'neuroforce' && te > 1) m *= 1.25;
  if (D.gr) m *= 2;
  if (D.mini && MINIH.has(k)) m *= 2;
  if (o.pierce) m *= .25;
  if (o.pb) m *= GN === 6 ? .5 : .25;
  if (multi() && !ign(A)) for (const q of allies(D)) if (q !== A && q.ab === 'friendguard') m *= .75;
  if (dab === 'punkrock' && fl & 16) m *= .5;
  if (o.berry) m *= .5;
  if (D.dx) m *= .5;
  return Math.max(1, Math.floor(x * m));
}
function effOf(A, D, mv, t) {
  const mb = ign(A), k = mv.k;
  if (k === 'struggle') return 1;
  if (D.side === A.side && D !== A && D.ab === 'telepathy' && !mb) return 0;
  if ((k === 'poltergeist' && !D.it) || (k === 'dreameater' && D.s !== 'slp' && D.ab !== 'comatose') || (k === 'steelroller' && !B.ter) || (k === 'doubleshock' && !has(A, 'Electric')) || (k === 'burnup' && !has(A, 'Fire')) || (k === 'synchronoise' && !D.t.some(x => A.t.includes(x)))) return 0;
  if (!mb && ((D.ab === 'bulletproof' && BULLET.has(k)) || (D.ab === 'windrider' && WIND.has(k)))) return 0;
  if (BOOM.has(k) && everyone().some(o => o.ab === 'damp')) return 0;
  if (prBlk(A, D, mv)) return 0;
  let e = X.dm(t, D.t, mb ? '' : D.abN);
  if (k === 'flyingpress') e *= X.dm(T('Flying'), D.t, '');
  if (t === T('Ground')) {
    if (k === 'thousandarrows' && !grounded(D)) e = has(D, 'Flying') ? 1 : X.dm(t, D.t, '');
    else if ((D.smk || B.grv) && !e) e = X.dm(t, D.t.filter(x => x !== T('Flying')), '');
    else if (D.mgr && !D.smk) e = 0;
  }
  if (!e && D.mir && t === T('Psychic') && has(D, 'Dark')) e = X.dm(t, D.t.filter(x => x !== T('Dark')), mb ? '' : D.abN);
  if (!e && (A.ab === 'scrappy' || A.ab === 'mindseye' || D.fore) && (t === T('Normal') || t === T('Fighting')) && has(D, 'Ghost')) e = X.dm(t, D.t.filter(x => x !== T('Ghost')), mb ? '' : D.abN);
  if (k === 'freezedry' && has(D, 'Water')) e *= 4;
  if (t === T('Ground') && D.airB && !B.grv && k !== 'thousandarrows') e = 0; // an item: Mold Breaker doesn't go through it
  if (!mb && D.ab === 'moltencore' && (t === T('Fire') || t === T('Ground'))) e = 0;
  if (B.wxS && wx() && mv.c) { if ((B.wxS === 'primordialsea' && t === T('Fire')) || (B.wxS === 'desolateland' && t === T('Water'))) return 0; if (B.wxS === 'deltastream' && has(D, 'Flying') && X.dm(t, [T('Flying')], '') > 1) e /= 2; }
  if (!mb && D.ab === 'wonderguard' && e <= 1) e = 0;
  if (!mb && D.ab === 'soundproof' && fx(mv)[12] & 16) e = 0;
  if (!mb && D.ab === 'terashell' && D.hp === D.max && e >= 1) e = .5;
  if (A.ab === 'nihilcore' && t === T('Dragon') && !e && has(D, 'Fairy')) e = X.dm(t, D.t.filter(x => x !== T('Fairy')), '');
  return e;
}
const fixedDmg = (A, D, mv) => { const r = fixedDmg0(A, D, mv); return r && D.dx ? Math.max(1, r / 2) : r; };
function fixedDmg0(A, D, mv) {
  switch (mv.k) {
    case 'seismictoss': case 'nightshade': case 'psywave': return A.lv;
    case 'superfang': case 'naturesmadness': case 'ruination': return Math.max(1, Math.floor(D.hp / 2));
    case 'dragonrage': return 40;
    case 'sonicboom': return 20;
    case 'endeavor': return Math.max(0, D.hp - A.hp);
    case 'finalgambit': return A.hp;
    case 'counter': return A.hitThis && A.hitThis.c === 1 && A.hitThis.by.side !== A.side ? A.hitThis.d * 2 : 0;
    case 'mirrorcoat': return A.hitThis && A.hitThis.c === 2 && A.hitThis.by.side !== A.side ? A.hitThis.d * 2 : 0;
    case 'metalburst': case 'comeuppance': return A.hitThis && A.hitThis.by.side !== A.side ? Math.floor(A.hitThis.d * 1.5) : 0;
  }
  return null;
}
const sharpE = m => m.ab === 'keeneye' || m.ab === 'mindseye' || (RU.illum && m.ab === 'illuminate');
const accMul = (A, D) => { let st = Math.max(-6, Math.min(6, A.b[6] - (A.ab === 'unaware' || (sharpE(A) && D.b[7] > 0) ? 0 : D.b[7]))); let x = am(st); if (A.ab === 'compoundeyes') x *= 1.3; if (A.it === 'Wide Lens') x *= 1.1; if (D.it === 'Bright Powder') x *= .9; return x; };
/* the chance to hit (0 to 1), with weather, stat changes, items and abilities */
function accOf(A, D, mv) {
  const k = mv.k, w = wx();
  if (fx(mv)[13] === 9) return A.lv < D.lv ? 0 : Math.min(1, (30 + A.lv - D.lv) / 100);
  if (mv.a > 100 || A.ab === 'noguard' || D.ab === 'noguard' || D.gr || (D.mini && MINIH.has(k)) || (A.lko && A.lko.n === D.n && A.lko.t >= B.turn - 1)) return 1;
  let acc = mv.a;
  if (k === 'thunder' || k === 'hurricane') { if (w === 'rain') return 1; if (w === 'sun') acc = 50; }
  if (w === 'rain' && (k === 'bleakwindstorm' || k === 'wildboltstorm' || k === 'sandsearstorm')) return 1;
  if (k === 'blizzard' && w === 'hail' && GN > 3) return 1;
  if (k === 'toxic' && GN > 5 && has(A, 'Poison')) return 1;
  if (!mv.c && D.ab === 'wonderskin' && !ign(A)) acc = Math.min(50, acc);
  acc *= accMul(A, NODEF.has(k) ? {b:[0,0,0,0,0,0,0,0], ab:D.ab, it:D.it} : D);
  if (A.ab === 'hustle' && mv.c === 1) acc *= .8;
  if (B.grv) acc *= 5 / 3;
  if (A.it === 'Zoom Lens' && D.moved) acc *= 1.2;
  if (A.ab === 'victorystar' || allies(A).some(o => o.ab === 'victorystar')) acc *= 1.1;
  if ((w === 'sand' && D.ab === 'sandveil') || (w === 'hail' && D.ab === 'snowcloak')) acc *= .8;
  if (D.ab === 'tangledfeet' && D.conf) acc *= .5;
  return Math.min(1, acc / 100);
}
/* sound moves and Infiltrator go through a Substitute (since Gen 6) */
const subGo = (A, fl) => GN > 5 && (fl & 16 || A.ab === 'infiltrator');
function hits(A, D, mv) { const a = accOf(A, D, mv); return a >= 1 || RNG() < a; }
const CRIT_TABLE = GN < 6 ? [16, 8, 4, 3, 2] : GN === 6 ? [16, 8, 2, 1, 1] : [24, 8, 2, 1, 1];   // the game's critical-hit table: 1 in 24, 1 in 8, 1 in 2, always
function critChance(A, D, mv) {
  if (!mv || !mv.c) return 0;
  if ((['battlearmor','shellarmor'].includes(D.ab) && !ign(A)) || B.sides[D.side].lc) return 0;
  if (ALWAYSCRIT.has(mv.k) || (A.ab === 'merciless' && (D.s === 'psn' || D.s === 'tox'))) return 1;
  if (GN === 1) return Math.min(255 / 256, A.m.s[5] * (fx(mv)[5] ? 8 : 1) / 512);
  const st = fx(mv)[5] + (A.fe ? (GN === 2 ? 1 : 2) : A.dc || 0) + (A.ab === 'superluck' || A.ab === 'deadeye' ? 1 : 0) + (A.it === 'Scope Lens' || A.it === 'Razor Claw' ? 1 : 0)
    + ((A.it === 'Leek' || A.it === 'Stick') && /farfetch|sirfetch/i.test(A.m.n) ? 2 : 0) + (A.it === 'Lucky Punch' && /^Chansey$/.test(A.m.n) ? 2 : 0);
  return 1 / CRIT_TABLE[Math.min(4, st)];
}
const critRoll = (A, D, mv) => RNG() < critChance(A, D, mv);
/* expected number of hits of a multi-hit move */
const hitAvg = (A, mv) => { const f = fx(mv); if (!(f[2] > 1)) return 1; if (mv.k === 'beatup') return beatL(A).length; if (mv.k === 'populationbomb') return A.ab === 'skilllink' ? 10 : 5.9; return A.ab === 'skilllink' ? f[2] : f[1] === f[2] ? f[1] : f[2] === 5 ? (A.it === 'Loaded Dice' ? 4.5 : 3) : (f[1] + f[2]) / 2; };
const noBerry = m => (multi() ? field(1 - m.side) : [act(1 - m.side)]).some(o => o && o.hp > 0 && (o.ab === 'unnerve' || o.ab === 'asone'));
/* EK: what the estimate counts besides plain damage (switched off one by one only in A/B tests): a full-HP Focus Sash or Sturdy, damage-halving
   Berries and Gems, and the weaker hits of a move that strikes several Pokémon */
let EK = {sash:1, berry:1, spread:1, dis:[.6, 1], sub:[1, 1]};
/* raw = 1: the plain damage range for the buttons, without Focus Sash and Disguise */
/* damage estimates already worked out for one decision (nothing on the field changes while the AI thinks one through) */
let EMC = null;
function est(A, D, mv, raw) {
  if (!EMC || raw || !A || !D || !mv) return est0(A, D, mv, raw);
  let a = EMC.get(A); if (!a) EMC.set(A, a = new Map()); let d = a.get(D); if (!d) a.set(D, d = new Map()); let r = d.get(mv); if (!r) d.set(mv, r = est0(A, D, mv)); return r;
}
function est0(A, D, mv, raw) {
  const z = {min:0, max:0, avg:0, acc:1};
  if (!mv || !mv.c || !D || D.hp <= 0) return z;
  if (cantDo(A, D, mv)) return z;
  const [t] = mtype(A, mv), e = effOf(A, D, mv, t); if (!e) return z;
  const f = fx(mv), sp1 = multi() && spreadMv(mv) && field(1 - A.side).length + (SPRA.has(mv.k) ? allies(A).length : 0) > 1, pb = !sp1 && pbond(A, mv), n = pb ? 2 : hitAvg(A, mv);
  let lo, hi; const fd = fixedDmg(A, D, mv), dab = ign(A) ? '' : D.ab;
  if (f[13] === 9) { lo = hi = A.lv >= D.lv && dab !== 'sturdy' ? D.hp : 0; }
  else if (fd != null) { lo = hi = fd * (pb && A.lv === fd ? 2 : 1); }
  else {
    const crit = critChance(A, D, mv) >= 1 ? 1 : 0, o = {crit, eff:e};
    if (EK.spread && sp1) o.spread = 1;
    const c = (roll, x) => calc(A, D, mv, Object.assign({roll}, o, x));
    const n1 = pb ? 1.25 : n; lo = c(85) * n1; hi = c(100) * n1;
    if (EK.berry) {
      const rb = RESIST[(D.it || '').replace(/ Berry$/, '')], x = {};
      if (rb && T(rb) === t && (teOf(A, D, t, e) > 1 || rb === 'Normal') && !noBerry(D)) x.berry = 1;
      if (A.it === LT0(t) + ' Gem') x.gem = 1;
      if (x.berry || x.gem) { lo += c(85, x) - lo / n1; hi += c(100, x) - hi / n1; }
    }
  }
  /* an intact Disguise: the first hit only breaks it (1/8), further hits of the same move count in full. Breaking it is worth something too, so the average is higher (dz).
     Tested with Mimikyu teams: 55.6% wins in singles and 58.8% in doubles against the version that saw no point in it */
  let dz = 0; if (!raw && !D.bust && (dab === 'disguise' || (dab === 'iceface' && mv.c === 1))) { const q = pb ? .2 : n > 1 ? (n - 1) / n : 0; dz = (1 - q) * EK.dis[multi() ? 1 : 0] * Math.min((lo + hi) / 2, D.max); const br = dab === 'disguise' ? D.max / 8 : 0; lo = br + lo * q; hi = br + hi * q; }
  else if (!raw && EK.sub[A.side] && D.sub && !subGo(A, f[12])) { const a = (lo + hi) / 2, h = a / Math.max(1, n), k0 = Math.min(n, Math.ceil(D.sub / Math.max(1, h))), q = (n - k0) / n; dz = Math.min(a * (1 - q), D.sub) * EK.sub[A.side]; lo *= q; hi *= q; } /* a Substitute takes the first hits */
  else if (!raw && EK.sash && D.hp === D.max && n === 1 && (D.it === 'Focus Sash' || (GN > 4 && dab === 'sturdy'))) { lo = Math.min(lo, D.hp - 1); hi = Math.min(hi, D.hp - 1); }
  return {min:Math.floor(lo), max:Math.floor(hi), avg:(lo + hi) / 2 + dz, acc:accOf(A, D, mv)};
}

/* ---------- HP, status, stats ---------- */
function heal(m, x) { if (m.hp <= 0 || m.hp >= m.max || m.hb) return 0; if (m.dx) x /= 2; const h = Math.min(m.max - m.hp, Math.max(1, Math.floor(x))); m.hp += h; return h; }
function hurt(m, d, by) {
  if (m.hp <= 0) return 0; if (m.dx) d /= 2; d = Math.min(m.hp, Math.max(1, Math.floor(d))); m.hp -= d;
  if (!B.quiet) { m.tkn = (m.tkn || 0) + d / m.max * 100; if (by && by.side !== m.side && by.hp !== undefined) by.dlt = (by.dlt || 0) + d / m.max * 100; }
  if (by && by.side !== m.side) m.lastBy = by;
  if (m.hp <= 0) faint(m); else pinch(m);
  return d;
}
/* a held Berry is used up (Cheek Pouch heals, Harvest and Cud Chew remember it) */
function eat(m) { const it = m.it; m.ateE = 1; log('lgBerry', M(m), I(it)); m.it = ''; m.ate = it; m.ateT = B.turn; if (m.ab === 'cheekpouch') heal(m, m.max / 3); return it; }
function berryFx(m, it) {
  const r = m.ab === 'ripen' ? 2 : 1;
  if (it === 'Sitrus Berry') heal(m, GN < 4 ? 30 : m.max / 4 * r); else if (it === 'Oran Berry') heal(m, 10 * r); else if (PINCH.has(it)) heal(m, m.max / 3 * r);
  else if (it === 'Lum Berry' || CURE[it] || it === 'Persim Berry') { if (it === 'Lum Berry' || CURE[it] === m.s || (it === 'Pecha Berry' && m.s === 'tox')) m.s = ''; if (it === 'Lum Berry' || it === 'Persim Berry') m.conf = 0; }
}
function pinch(m) {
  if (!m.it || m.hp <= 0) return;
  if (m.it === 'Berry Juice') { if (m.hp * 2 <= m.max) { log('lgBerry', M(m), I(m.it)); m.it = ''; heal(m, 20); } return; }
  const half = m.it === 'Sitrus Berry' || m.it === 'Oran Berry' || (m.ab === 'gluttony' && PINCH.has(m.it));
  if ((half ? m.hp * 2 <= m.max : PINCH.has(m.it) && m.hp * 4 <= m.max) && !noBerry(m)) berryFx(m, eat(m));
}
function faint(m) {
  if (MIST && m.suT === B.turn) mistAdd(m.side, 'setupKO|' + m.n);
  if (m.ko) return; m.hp = 0; m.ko = 1; m.koT = B.turn; log('lgFaint', M(m));
  const k = m.lastBy;
  if (!B.quiet) { m.kby = k && k.side !== m.side ? k.n : null; if (k && k.side !== m.side) (k.kos = k.kos || []).push(m.n); }
  if (m.side === 0 && m.fT == null) { m.fT = B.turn; m.kb = k && k.side !== m.side ? k.n : ''; m.fK = B.koBy['0:' + m.n] || 0; }
  if (k && k.side !== m.side) { const kk = k.side + ':' + k.n; B.koBy[kk] = (B.koBy[kk] || 0) + 1; if (m.side === 0 && k.b[1] + k.b[3] + k.b[5] >= 2) B.sweep[k.n] = (B.sweep[k.n] || 0) + 1; }
  if (m.side === 0) B.fb[k ? k.n : '?'] = (B.fb[k ? k.n : '?'] || 0) + 1;
  if (k && k.hp > 0) {
    if (k.ab === 'moxie' || k.ab === 'chillingneigh' || (k.ab === 'asone' && /Ice/.test(k.n))) { log('lgAb', M(k), Ab(k.abN)); boost(k, [[1, 1]], null); }
    if (k.ab === 'grimneigh' || (k.ab === 'asone' && !/Ice/.test(k.n))) { log('lgAb', M(k), Ab(k.abN)); boost(k, [[3, 1]], null); }
    if (k.ab === 'battlebond' && k.side !== m.side && !k.bbond) { k.bbond = 1; log('lgAb', M(k), Ab(k.abN)); boost(k, [[1, 1], [3, 1], [5, 1]], null); }
    if (k.ab === 'beastboost' || k.ab === 'eelevate') { const i = [1,2,3,4,5].reduce((a, b) => k.st[b] > k.st[a] ? b : a, 1); log('lgAb', M(k), Ab(k.abN)); boost(k, [[i, 1]], null); }
    if (m.dbond && k.side !== m.side) { log('lgDBond', M(k)); k.lastBy = m; faint(k); }
  }
  for (const o of (multi() ? [...field(0), ...field(1)] : [act(0), act(1)])) if (o && o !== m && o.hp > 0) {
    if (o.ab === 'soulheart' || o.ab === 'soulengine') { log('lgAb', M(o), Ab(o.abN)); boost(o, [[3, 1]], null); }
    if ((o.ab === 'receiver' || o.ab === 'powerofalchemy') && o.side === m.side && m.ab && !NOAB.has(m.ab)) { log('lgAb', M(o), Ab(o.abN)); o.abN = m.abN; o.ab = m.ab; log('lgAbGot', M(o), Ab(o.abN)); }
    if (o.trp === m.n) o.trp = null;
  }
  m.ill = null; m.cmd = 0; if (m.ab === 'neutralizinggas' || WXS[m.ab] || m.cmdBy) leaves(m, m.ab);
}
function cureCheck(m) {
  if (!m.it) return;
  if ((m.it === 'Lum Berry' && (m.s || m.conf)) || (CURE[m.it] && CURE[m.it] === m.s) || (m.it === 'Pecha Berry' && m.s === 'tox') || (m.it === 'Persim Berry' && m.conf)) {
    if (noBerry(m)) return;
    eat(m); m.s = ''; m.conf = 0; log('lgCure', M(m));
  }
}
/* Gen 1: a damaging move can't give its side effect to a Pokémon of the move's own type */
const MV1 = k => { const m = X.MV[X.MVN[k]]; return m && m.c ? m.t : null; };
function canInflict(D, s, src, mvk) {
  if (D.hp <= 0 || D.s || (D.ab === 'shieldsdown' && D.fmH)) return 0;
  const mb = src && ign(src) && src !== D;
  if (!mb && (['comatose','purifyingsalt'].includes(D.ab) || (D.ab === 'leafguard' && wx() === 'sun'))) return 0;
  if (src && src !== D && src.side !== D.side && B.sides[D.side].sg && src.ab !== 'infiltrator') return 0;
  if (!mb && src !== D) { const pals = [D, ...allies(D)]; if (has(D, 'Grass') && pals.some(o => o.ab === 'flowerveil')) return 0; if (s === 'slp' && pals.some(o => o.ab === 'sweetveil')) return 0; if ((s === 'psn' || s === 'tox') && pals.some(o => o.ab === 'pastelveil')) return 0; }
  if (terOn(D, 'misty') || (s === 'slp' && terOn(D, 'electric'))) return 0;
  if (GN === 1 && mvk && src && MV1(mvk) != null && D.t.includes(MV1(mvk))) return 0;
  if (s === 'par' && ((GN > 5 && has(D, 'Electric')) || (!mb && D.ab === 'limber') || (mvk === 'thunderwave' && has(D, 'Ground')))) return 0;
  if (s === 'brn' && (has(D, 'Fire') || (!mb && ['waterveil','waterbubble','thermalexchange'].includes(D.ab)))) return 0;
  if ((s === 'psn' || s === 'tox') && (((has(D, 'Poison') || has(D, 'Steel')) && !(src && src.ab === 'corrosion')) || (!mb && ['immunity','pastelveil'].includes(D.ab)))) return 0;
  if (s === 'frz' && (has(D, 'Ice') || (!mb && D.ab === 'magmaarmor') || (wx() === 'sun' && GN > 1))) return 0;
  if (s === 'slp' && !mb && ['insomnia','vitalspirit','sweetveil'].includes(D.ab)) return 0;
  return 1;
}
function inflict(D, s, src, loud, mvk) {
  if (!canInflict(D, s, src, mvk)) { if (loud) log(D.s ? 'lgAlready' : 'lgImm', M(D)); return 0; }
  D.s = s;
  if (s === 'slp') D.sT = RU.slp ? RU.slp[rnd(RU.slp.length)] : 2 + rnd(3);
  if (s === 'frz') D.fzT = 0;
  if (s === 'tox') D.tox = 0;
  log({par:'lgPar', slp:'lgSlp', frz:'lgFrz', brn:'lgBrn', psn:'lgPsn', tox:'lgTox'}[s], M(D));
  if (D.ab === 'synchronize' && src && src !== D && src.side !== D.side && src.hp > 0 && ['par','brn','psn','tox'].includes(s) && canInflict(src, s, null)) { log('lgAb', M(D), Ab(D.abN)); inflict(src, s, null, 0); }
  if (src && src.ab === 'poisonpuppeteer' && (s === 'psn' || s === 'tox') && mvk) confuse(D, 0);
  cureCheck(D);
  return 1;
}
function confuse(D, loud) {
  if (D.hp <= 0) return 0;
  if (D.conf || D.ab === 'owntempo' || terOn(D, 'misty')) { if (loud) log('lgFail'); return 0; }
  D.conf = 2 + rnd(4); log('lgConf', M(D)); cureCheck(D); return 1;
}
function boost(Tm, ch, src, loud, cp) {
  if (Tm.hp <= 0) return 0; let any = 0; const ups = [];
  for (let [i, c] of ch) {
    if (Tm.ab === 'contrary') c = -c;
    if (Tm.ab === 'simple') c *= 2;
    if (c < 0 && src && src.side !== Tm.side && B.sides[Tm.side].mist && src.ab !== 'infiltrator') { log('lgNoCh', M(Tm)); continue; }
    if (c < 0 && src && src !== Tm) {
      if (['clearbody','whitesmoke','fullmetalbody'].includes(Tm.ab) && !ign(src)) { log('lgAb', M(Tm), Ab(Tm.abN)); log('lgNoCh', M(Tm)); continue; }
      if ((Tm.ab === 'hypercutter' && i === 1) || (sharpE(Tm) && i === 6) || (Tm.ab === 'bigpecks' && i === 2)) { log('lgAb', M(Tm), Ab(Tm.abN)); continue; }
      if (Tm.it === 'Clear Amulet') { log('lgNoCh', M(Tm)); continue; }
      if (Tm.ab === 'mirrorarmor' && src.b && !ign(src)) { log('lgAb', M(Tm), Ab(Tm.abN)); if (src.hp > 0 && src.ab !== 'mirrorarmor') boost(src, [[i, c]], null); continue; }
      if (has(Tm, 'Grass') && src.b && !ign(src) && [Tm, ...allies(Tm)].some(o => o.ab === 'flowerveil')) { log('lgNoCh', M(Tm)); continue; }
    }
    const o = Tm.b[i], n = Math.max(-6, Math.min(6, o + c));
    if (n === o) { if (loud) log(c > 0 ? 'lgMaxUp' : 'lgMaxDn', M(Tm), S(i)); continue; }
    if (n < o) Tm.lowT = B.turn;
    Tm.b[i] = n; any = 1; if (n > o) ups.push([i, n - o]);
    log(c >= 3 ? 'lgUp3' : c === 2 ? 'lgUp2' : c > 0 ? 'lgUp' : c <= -2 ? 'lgDown2' : 'lgDown', M(Tm), S(i));
    if (c < 0 && src && src.side !== Tm.side) {
      if (Tm.ab === 'defiant') { log('lgAb', M(Tm), Ab(Tm.abN)); boost(Tm, [[1, 2]], null); }
      if (Tm.ab === 'competitive') { log('lgAb', M(Tm), Ab(Tm.abN)); boost(Tm, [[3, 2]], null); }
    }
  }
  /* Opportunist and Mirror Herb copy what a foe gains */
  if (ups.length && !cp && B.sides[1 - Tm.side]) for (const o of (multi() ? field(1 - Tm.side) : [act(1 - Tm.side)])) if (o && o.hp > 0) {
    if (o.ab === 'opportunist') { log('lgAb', M(o), Ab(o.abN)); boost(o, ups, null, 0, 1); }
    if (o.it === 'Mirror Herb') { log('lgBerry', M(o), I(o.it)); o.it = ''; boost(o, ups, null, 0, 1); }
  }
  if (Tm.it === 'White Herb' && Tm.b.some(x => x < 0)) { log('lgBerry', M(Tm), I(Tm.it)); Tm.it = ''; Tm.b = Tm.b.map(x => Math.max(0, x)); log('lgRestore', M(Tm)); }
  return any;
}
const terOn = (m, t) => RU.terrain && B.ter === t && (!m || grounded(m));
function seedUse(m) { const sd = B.ter && TERSEED[B.ter]; if (!sd || m.it !== sd[0] || m.hp <= 0) return; log('lgBerry', M(m), I(m.it)); m.it = ''; boost(m, [[sd[1], 1]], null); }
function setTer(t, src) {
  if (!RU.terrain) return 0;
  if (B.ter === t) { if (!src || !src.fresh) log('lgFail'); return 0; }
  B.ter = t; B.terT = src && src.it === 'Terrain Extender' ? 8 : 5;
  log('lgTerr', V({n:TERN[t]}));
  for (const m of (multi() ? [...field(0), ...field(1)] : [act(0), act(1)])) if (m) seedUse(m);
  mimic();
  return 1;
}
function setWx(w, src) {
  if (B.wxS) { if (!src) log('lgFail'); return 0; }
  if (B.wx === w) { if (!src) log('lgFail'); return 0; }
  B.wx = w; B.wxT = src && src.it === WXROCK[w] ? 8 : 5;
  log({rain:'lgRain', sun:'lgSun', sand:'lgSand', hail:RU.snow ? 'lgSnow' : 'lgHail'}[w]); return 1;
}

/* ---------- switching ---------- */
/* Mega Evolution. The opponent's Pokémon change when they come in. Yours change only when you press 🧬 Mega Evolve
   (or the computer plays your turn): at the start of the turn, before anyone moves, once per battle.
   Quick test battles (lead finder, 100-battle runs) start your Megas already changed, as before. */
/* the forms it can Mega Evolve into: by its Mega Stone, or your Rayquaza by knowing Dragon Ascent (no stone needed) */
const megaKs = P => MSREV()[P.it] || (P.side === 0 && P.m.k === '384-0' && P.mv.some(x => x.k === 'dragonascent') ? ['384-1'] : null);
function canMega(P) {
  if (!B || !P || P.side !== 0 || B.sides[0].mega || P.hp <= 0) return false;
  const ks = megaKs(P); return !!ks && ks.some(k => { const mm = X.BYK.get(k); return mm && mm.d === P.m.d && mm.k !== P.m.k; });
}
/* a copy of P in its Mega form (same HP, PP, boosts), to judge it as it will fight: a Pokémon holding its Mega Stone always Mega Evolves */
function megaPrev(P) {
  const ks = megaKs(P), mm = ks && ks.map(k => X.BYK.get(k)).find(x => x && x.d === P.m.d && x.k !== P.m.k); if (!mm) return null;
  const a = X.AB[mm.a[0]]; return Object.assign({}, P, {m:mm, n:mm.n, t:mm.t.slice(), st:[P.st[0], ...X.stats(mm, P.lv, P.nat, P.ev, P.iv).slice(1)]}, a ? {abN:a.n, ab:X.norm(a.n)} : {});
}
/* would Mega Evolving this turn make a real difference? (a KO, moving first, surviving its best hit, or a much bigger hit) */
function megaHint(P, Fs) {
  try {
    Fs = (Array.isArray(Fs) ? Fs : [Fs]).filter(F => F && F.hp > 0);
    if (!canMega(P) || !Fs.length) return '';
    const Q = megaPrev(P); if (!Q) return '';
    const bestOf = (A, D) => A.mv.filter(mv => mv.c).map(mv => ({mv, e:est(A, D, mv)})).sort((x, y) => y.e.avg - x.e.avg)[0] || null;
    const why = [], worse = [];
    for (const F of Fs) {
      const b0 = bestOf(P, F), b1 = bestOf(Q, F), t0 = bestOf(F, P), t1 = bestOf(F, Q), w0 = why.length;
      if (b1 && b1.e.min >= F.hp && !(b0 && b0.e.min >= F.hp)) why.push(tr('mhKO', LP(F.n)));
      if (!B.tr && speed(Q) > speed(F) && speed(P) <= speed(F)) why.push(tr('mhSpd', LP(F.n)));
      if (t0 && t1 && t0.e.max >= P.hp && t1.e.max < P.hp) why.push(tr('mhSurv', LP(F.n)));
      if (why.length === w0 && b0 && b1 && (b1.e.avg - b0.e.avg) / F.max >= .15) why.push(tr('mhDmg', Math.round(b0.e.avg / F.max * 100) + '%', Math.round(b1.e.avg / F.max * 100) + '%'));
      if (t0 && t1 && t0.e.max < P.hp && t1.e.min >= P.hp) worse.push(tr('mhWorseKO', LP(F.n), LM(t1.mv.n)));
      if (!B.tr && speed(P) > speed(F) && speed(Q) <= speed(F)) worse.push(tr('mhWorseSpd', LP(F.n)));
    }
    /* what changes: stats that move, type, ability */
    const ch = [1, 2, 3, 4, 5].filter(i => P.st[i] !== Q.st[i]).map(i => `${statN(i)} ${nf(P.st[i])}→${nf(Q.st[i])}`);
    if (P.t.join() !== Q.t.join()) ch.push(`${P.t.map(t => LT(X.TY[t])).join("/")}→${Q.t.map(t => LT(X.TY[t])).join("/")}`);
    if (Q.abN && Q.abN !== P.abN) ch.push(`${LA(P.abN)}→${LA(Q.abN)}`);
    const v = why.length ? `<b>${E(tr('mhT'))}</b> ${E([...new Set(why)].join(' · '))}` : worse.length ? `<b>${E(tr('mhWait'))}</b> ${E([...new Set(worse)].join(' · '))}` : `<b>${E(tr('mhSame'))}</b>`;
    return `<p class="sm mgh">🧬 ${v}${ch.length ? `<br><span class="mu">${E(tr('mhCh'))} ${E(ch.join(' · '))}</span>` : ''}</p>`;
  } catch (e) { return ''; }
}
/* in-battle advice about Mega Evolving; shown with the other hints */
const advMega = (P, F) => canMega(P) ? megaHint(P, F) : '';
/* ---------- the power-up of a game: once per battle and side ----------
   Terastallization (Scarlet/Violet), Z-Moves (Sun/Moon, Ultra Sun/Ultra Moon), Dynamax (Sword/Shield). FX._g (tools/main/gim.js) says which one the game has; without it none of this does
   anything. A move action carries g: 1 when it comes with the power-up. m.tera = its Tera type, m.tt = Terastallized to, m.t0 = its own types; m.gm = d or g: a boss that Dynamaxes / Gigantamaxes it,
   m.dx = turns of Dynamax left, m.mv0 = its normal moves meanwhile. A Dynamaxed Pokémon has twice the HP: here its HP stay as they are and everything that takes or gives HP counts half */
const GM = () => FX._g ? FX._g.k : '', GIC = () => ({tera:'💎', z:'💥', dmax:'🔴'}[GM()] || '');
const DXNO = KS('lowkick grassknot heavyslam heatcrash'), GZC = new WeakMap();
/* what a Max Move does besides damage */
const DXS = {Flying:[5, 1], Dark:[4, -1], Bug:[3, -1], Fighting:[1, 1], Poison:[3, 1], Ghost:[2, -1], Ground:[4, 1], Steel:[2, 1], Normal:[5, -1], Dragon:[1, -1]}, DXW = {Fire:'sun', Water:'rain', Ice:'hail', Rock:'sand'}, DXT = {Electric:'electric', Grass:'grassy', Psychic:'psychic', Fairy:'misty'};
const zPow = mv => { const o = FX._g.p[mv.k]; if (o) return o; const p = mv.p; return !p ? 100 : p >= 140 ? 200 : p >= 130 ? 195 : p >= 120 ? 190 : p >= 110 ? 185 : p >= 100 ? 180 : p >= 90 ? 175 : p >= 80 ? 160 : p >= 70 ? 140 : p >= 60 ? 120 : 100; };
const dPow = mv => { const o = FX._g.p[mv.k]; if (o) return o; if (!mv.p) return 100; const i = [150, 110, 75, 65, 55, 45].findIndex(x => mv.p >= x); return ([T('Fighting'), T('Poison')].includes(mv.t) ? [100, 95, 90, 85, 80, 75, 70] : [150, 140, 130, 120, 110, 100, 90])[i < 0 ? 6 : i]; };
const gmaxOf = m => { const g = FX._g.g, n = m.m.n; return g[n] || g[{'Rapid Strike Urshifu':'Urshifu-Rapid-Strike', 'Low Key Toxtricity':'Toxtricity-Low-Key'}[n]] || null; };
/* the Z-Move or Max Move a move turns into on this Pokémon (null: it doesn't); the same object every time */
function gimMv(A, mv) {
  const g = FX._g, k = GM(); if (!mv || mv.z0 || mv.k === 'struggle' || (k !== 'z' && k !== 'dmax')) return null;
  const key = k === 'z' ? A.it + '|' + A.m.k : A.gm === 'g' ? A.m.k : 'd'; let c = GZC.get(mv); if (!c) GZC.set(mv, c = {}); if (key in c) return c[key];
  let o = null; const F0 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, [], 0, 0, 0, 0], ty = X.TY[mv.t];
  if (k === 'z') {
    const i = g.i[A.it];
    if (i && i.f) { if (mv.k === i.f && i.c && i.u.some(u => A.m.n.includes(u.split('-')[0]) && (!/Raichu/.test(u) || /Alola/.test(A.m.n)))) o = {n:i.n, t:T(i.t), c:i.c, p:i.p, k:'z' + X.norm(i.n)}; }
    else if (i && mv.t === T(i.t)) o = mv.c ? {n:g.n[i.t], t:mv.t, c:mv.c, p:zPow(mv), k:'zz' + mv.t} : g.s[mv.k] ? Object.assign({}, mv, {zs:g.s[mv.k]}) : null;
  } else if (!mv.c) o = {n:'Max Guard', t:T('Normal'), c:0, p:0, k:'protect'};
  else {
    const q = A.gm === 'g' && gmaxOf(A), G = q && T(q[1]) === mv.t ? q[0] : ''; const e = DXS[ty]; F0[13] = 0;
    if (!G && e) { F0[9] = 100; F0[10] = [e.slice()]; F0[11] = e[1] > 0 ? 1 : 0; F0[13] = e[1] > 0 ? 7 : 6; }
    o = {n:G || g.n[ty], t:mv.t, c:mv.c, p:/Drum Solo|Fireball|Hydrosnipe/.test(G) ? 160 : dPow(mv), k:'mx' + mv.t + (G ? 'g' : ''), wx:G ? '' : DXW[ty] || '', ter:G ? '' : DXT[ty] || '', gx:G};
  }
  if (o) { o.z0 = mv; if (mv.c || k === 'dmax') { o.a = 101; o.pp = mv.pp; if (o.k !== 'protect') o.f = F0; } } return c[key] = o;
}
/* boss data -> Pokémon; the Tera type of yours: chosen in its set, else the one of its own types its best attack has */
function gimOf(f, m) { const g = f.g; if (g && GM() === 'tera') m.tera = T(g); else if (g && GM() === 'dmax') m.gm = g; return m; }
function teraOf(v) {
  const q = X.teraP ? X.teraP(v.m.k) : null; if (q != null && T(q) >= 0) return T(q); if (v.tera != null && v.tera !== '') return T(v.tera) >= 0 ? T(v.tera) : v.m.t[0];
  let b = v.m.t[0], bv = -1; for (const x of v.mv) { const mv = getMv(x.n); if (!mv || !mv.c || !v.m.t.includes(mv.t)) continue; const q = (mv.p || 60) * Math.min(100, mv.a || 100) * v.m.s[mv.c === 1 ? 1 : 3]; if (q > bv) { bv = q; b = mv.t; } } return b;
}
/* may your side use it in this battle? Dynamax only where the boss does (a Power Spot), Tera once you have the Tera Orb */
const gimOk = foes => GM() === 'dmax' ? foes.some(m => m.gm) ? 1 : 0 : GM() === 'tera' ? !(OPP < (RU.gimAt || 0)) ? 1 : 0 : 1;
function canGim(P) {
  const k = GM(); if (!k || !B || !P || P.hp <= 0 || !B.sides[P.side] || B.sides[P.side].gim || P.rech || P.chg || P.rage) return false;
  if (k === 'tera') return P.tera != null && (P.side === 1 || !!B.gok);
  if (k === 'dmax') return P.side === 1 ? !!P.gm : !!B.gok && !/^(Zacian|Zamazenta|Eternatus)/.test(P.m.n);
  return !!FX._g.i[P.it] && P.mv.some((x, i) => P.pp[i] > 0 && gimMv(P, x));
}
/* what changes on the Pokémon; a copy with it, to judge it as it will fight */
const gimCh = P => GM() === 'tera' ? {t0:P.t.slice(), tt:P.tera, t:[P.tera]} : GM() === 'dmax' ? {dx:3, mv0:P.mv, mv:P.mv.map(x => gimMv(P, x) || x), lock:null, enc:0, dis:null, torm:0} : {mv:P.mv.map(x => gimMv(P, x) || x)};
const gimPrev = P => Object.assign({}, P, gimCh(P));
/* a boss that uses it this turn, as it will stand there */
const gimF = F => F && F.side === 1 && GM() && GM() !== 'z' && canGim(F) ? gimPrev(F) : F;
/* your attacks that are worth trying with it: of several that become the same move only the strongest */
function gimIx(P) { const o = [], S = {}; P.mv.forEach((mv, i) => { if (!mv.c || P.pp[i] <= 0) return; if (GM() === 'tera') { o.push(i); return; } const z = gimMv(P, mv); if (!z) return; const k = z.n + z.c; if (S[k] == null) { S[k] = o.length; o.push(i); } else if (gimMv(P, P.mv[o[S[k]]]).p < z.p) o[S[k]] = i; }); return o; }
/* use it now? Bosses Terastallize / Dynamax their Pokémon the moment it can. Else: when it turns the hit into a knock-out, when it saves the Pokémon, against the boss's own powered-up one, or for the last one standing */
function gimWant(P) {
  if (!canGim(P)) return 0; const k = GM(); if (P.side === 1 && k !== 'z') return 1;
  const L = (multi() ? adjFoes(P) : [act(1 - P.side)]).filter(x => x && x.hp > 0); if (!L.length) return 0; const Q = gimPrev(P), last = alive(B.sides[P.side]).length === 1; let w = 0;
  const wait = k !== 'z' && B.sides[1 - P.side].mons.some(m => m.hp > 0 && (m.gm || m.tera != null) && !L.includes(m)) && !last;
  for (const D0 of L) { const D = gimF(D0), a = bestEst(P, D), b = bestEst(Q, D), t0 = bestEst(D, P), t1 = bestEst(D, Q), ko = b.min >= D.hp && a.min < D.hp, sv = k !== 'z' && t0.max >= P.hp && t1.max < P.hp, gain = (b.avg - a.avg) / D.max;
    if (a.min >= D.hp && !sv) continue;
    if (wait ? ko && sv : ko || sv || k === 'z' && (gain >= .3 || last && gain > .1) || (last || D.dx || D.tt != null) && (gain > .05 || t1.avg < t0.avg * .8)) w = 1; }
  return w;
}
/* the computer picks its move as the powered-up Pokémon it will be this turn; a boss that powers up now is seen that way too */
function gimAI(s) {
  if (!GM()) return chooseAI0(s); const on = z => (multi() ? actsOf(z) : [act(z)]).filter(m => m && m.hp > 0), me = B.sides[s].gim ? null : on(s).find(m => gimWant(m)), fo = s === 0 ? on(1).find(m => GM() !== 'z' && canGim(m)) : null; if (!me && !fo) return chooseAI0(s);
  const K = [me, fo].filter(Boolean).map(m => { const c = gimCh(m), o = {}; for (const x in c) o[x] = m[x]; return [m, c, o]; }), E0 = EMC; EMC = E0 ? new Map() : E0; for (const [m, c] of K) Object.assign(m, c);
  let a; try { a = chooseAI0(s); } finally { for (const [m, , o] of K) Object.assign(m, o); EMC = E0 ? new Map() : E0; }
  if (me) { const L = Array.isArray(a) ? a : [a], x = Array.isArray(a) ? L[actsOf(s).indexOf(me)] : a; if (x && x.type === 'move' && x.mv) { if (x.mv.z0) { x.mv = x.mv.z0; x.g = 1; } else if (GM() === 'tera') x.g = 1; } }
  return a;
}
/* at the start of the turn: bosses follow the rule above, yours does what the action says */
function gimGo(m, a) {
  const k = GM(), sd = B.sides[m.side]; if (!canGim(m) || !(m.side === 1 && !B.pvp ? (k === 'z' ? !!gimMv(m, a.mv) && gimWant(m) : 1) : a.g)) return a.g ? Object.assign({}, a, {g:0}) : a;
  if (k === 'z') { const z = gimMv(m, a.mv); return z && sd.gimT !== B.turn ? (sd.gimT = B.turn, Object.assign({}, a, {mv:z})) : a; }
  const i = m.mv.indexOf(a.mv); Object.assign(m, gimCh(m)); sd.gim = 1; if (k === 'tera') { log('lgTera', N(m), {ty:X.TY[m.tt]}); return a; }
  log(m.gm === 'g' ? 'lgGmax' : 'lgDmax', N(m)); return i >= 0 ? Object.assign({}, a, {mv:m.mv[i]}) : a;
}
/* a Z-Move is used up when it is really used; status moves get their extra effect first */
function zUse(A, mv) {
  const sd = B.sides[A.side]; if (sd.gim) return 0; sd.gim = 1; log('lgZ', M(A)); const z = mv.zs;
  if (Array.isArray(z)) boost(A, z, null); else if (z === 'heal' || (z === 'curse' && has(A, 'Ghost'))) { if (heal(A, A.max)) log('lgHeal', M(A)); } else if (z === 'curse') boost(A, [[1, 1]], null); else if (z === 'crit2') A.fe = 1; else if (z === 'clearnegativeboost') A.b = A.b.map(x => Math.max(0, x)); else if (z === 'redirect') A.fm = 1;
  return 1;
}
const DXG = {Centiferno:(A, D) => { if (!D.bind) { D.bind = 4 + rnd(2); D.bindB = 0; log('lgBind', M(D)); } }, Sandblast:(A, D) => { if (!D.bind) { D.bind = 4 + rnd(2); D.bindB = 0; log('lgBind', M(D)); } }, Terror:(A, D) => { D.trp = A.n; }, Malodor:(A, D) => inflict(D, 'psn', A, 0), Smite:(A, D) => confuse(D, 0), Snooze:(A, D) => { if (!D.yawn && !D.s && RNG() < .5) D.yawn = 1; }, 'Stun Shock':(A, D) => inflict(D, RNG() < .5 ? 'par' : 'psn', A, 0), 'Volt Crash':(A, D) => inflict(D, 'par', A, 0), Tartness:(A, D) => boost(D, [[7, -1]], A), 'Foam Burst':(A, D) => boost(D, [[5, -2]], A), Depletion:(A, D) => { const i = D.lastMv ? D.mv.indexOf(D.lastMv) : -1; if (i >= 0) D.pp[i] = Math.max(0, D.pp[i] - 2); }};
/* after a hit: weather, terrain, the partner's share of a boost, Gigantamax effects */
function gimHit(A, D, mv, sub) {
  if (GM() === 'z') { if (mv.k === 'zstokedsparksurfer' && D.hp > 0 && !sub) inflict(D, 'par', A, 0); if (mv.k === 'zclangoroussoulblaze' && A.hp > 0) boost(A, [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]], null); if (mv.k === 'zgenesissupernova') setTer('psychic', A); if (mv.k === 'zsplinteredstormshards' && B.ter) { log('lgTerEnd', V({n:TERN[B.ter]})); B.ter = ''; } return; }
  if (mv.wx) setWx(mv.wx, A); if (mv.ter) setTer(mv.ter, A); if (mv.f && mv.f[11] && multi()) for (const o of allies(A)) if (o.hp > 0) boost(o, mv.f[10], null);
  const g = (mv.gx || '').replace(/^G-Max /, ''), s2 = B.sides[D.side], s1 = B.sides[A.side]; if (!g) return;
  if (DXG[g]) { if (D.hp > 0 && !sub) DXG[g](A, D); } else if (g === 'Chi Strike') { for (const o of [A, ...allies(A)]) o.fe = 1; } else if (g === 'Finale') { for (const o of [A, ...allies(A)]) if (o.hp > 0 && heal(o, o.max / 6)) log('lgHeal', M(o)); }
  else if (/^(Wildfire|Volcalith|Cannonade|Vine Lash)$/.test(g)) { if (!s2.gx) s2.gx = {t:4, ty:mv.t, n:mv.n}; } else if (g === 'Resonance') { if (!s1.scr.auroraveil) s1.scr.auroraveil = 5; } else if (g === 'Stonesurge') { if (!s2.haz.sr) setHaz('stealthrock', D.side); } else if (g === 'Steelsurge') { if (!s2.haz.sr) setHaz('stealthrock', D.side); } else if (g === 'Wind Rage') { s1.haz = {sr:0, sp:0, ts:0, web:0}; s2.scr = {reflect:0, lightscreen:0, auroraveil:0}; }
}
/* end of the turn: Gigantamax fields hurt (1/6), Dynamax runs out after three turns */
function gimTurn() {
  for (const sd of B.sides) if (sd.gx) { for (const i of sd.act || [sd.a]) { const m = sd.mons[i]; if (m && m.hp > 0 && !m.t.includes(sd.gx.ty) && m.ab !== 'magicguard') { log('lgHurtBy', M(m), V({n:sd.gx.n})); hurt(m, m.max / 6, null); } } if (--sd.gx.t <= 0) sd.gx = null; }
  for (const s of [0, 1]) for (const m of B.sides[s].mons) if (m.dx && --m.dx <= 0) gimEnd(m);
}
function gimEnd(m, q) { m.dx = 0; m.dxW = 0; if (m.mv0) { m.mv = m.mv0; m.mv0 = null; } m.lock = null; if (!q && m.hp > 0) log('lgDmaxEnd', M(m)); }
/* names: the button and hints */
const gimLab = P => GM() === 'tera' ? tr('gimTera', LT(X.TY[P.tera])) : tr(GM() === 'z' ? 'gimZ' : P && P.gm === 'g' ? 'gimG' : 'gimD');
const gimN = (P, mv) => { const z = gimMv(P, mv); return z ? z.n : mv.n; };
function megaCheck(m, force) {
  if ((m.side === 0 || B.pvp) && !B.quiet && !force) return;
  const sd = B.sides[m.side]; if (sd.mega) return;
  const ks = megaKs(m); if (!ks) return;
  for (const k of ks) {
    const mm = X.BYK.get(k);
    if (mm && mm.d === m.m.d && mm.k !== m.m.k) {
      const old = m.n; m.m = mm; m.n = mm.n; m.t = mm.t.slice();
      const a = X.AB[mm.a[0]]; if (a) { m.abN = a.n; m.ab = X.norm(a.n); m.abB = a.n; }
      const st = X.stats(mm, m.lv, m.nat, m.ev, m.iv); m.st = [m.st[0], ...st.slice(1)]; m.stO = null;
      sd.mega = 1; log('lgMega', {m:1, s:m.side, n:old}, N(m)); m.gs = null; if (B.gas) gasIn();
      /* the new ability starts working right away (Drought, Intimidate...); on the way in, sendIn does that */
      if (force) { if (B.wxS) wxsOut(); entry(m); } return;
    }
  }
}
/* while fn runs, side s's disguised Pokémon ARE their disguise: what the other side believes (AI choices, hints, play-outs) and what the screen shows */
const ILF = ['m','n','t','st','mv','pp','ppm','abN','ab','abB','it','itIn','max','hp','ill','sh','lv'];
function masked(s, fn, view) {
  const sd = B && B.sides[s]; if (!sd) return fn();
  const pb = view && VIEW, L = [];
  sd.mons.forEach((m, j) => { const k = pb ? (VIEW.snap.il && VIEW.snap.il[s] ? VIEW.snap.il[s][j] : -1) : m.ill != null && ilOn(m) ? m.ill : -1; if (k >= 0 && sd.mons[k]) L.push([m, sd.mons[k]]); });
  if (!L.length) return fn();
  const sv = L.map(([m]) => { const o = {}; for (const f of ILF) o[f] = m[f]; return o; });
  for (const [m, d] of L) { const h = m.hp / m.max; Object.assign(m, {m:d.m, n:d.n, t:d.t.slice(), st:d.st, mv:d.mv, pp:d.pp, ppm:d.ppm, abN:d.abB, ab:X.norm(d.abB || ''), abB:d.abB, it:d.it, itIn:d.it, ill:null, sh:d.sh, lv:d.lv}); if (!pb) { m.max = d.max; m.hp = m.hp > 0 ? Math.max(1, Math.round(h * d.max)) : 0; } }
  try { return fn(); } finally { L.forEach(([m], i) => Object.assign(m, sv[i])); }
}
/* who a Pokémon with Illusion looks like when it comes in at this slot: the last healthy one of the party (the party order changes with every switch, as in the games) */
function ilTarget(sd, i, slot) {
  const o = sd.ord.slice(), p = o.indexOf(i); [o[slot], o[p]] = [o[p], o[slot]];
  for (let j = o.length - 1; j > slot; j--) { const d = sd.mons[o[j]]; if (d.hp > 0) return (d.own || 0) === (sd.mons[i].own || 0) ? o[j] : null; }
  return null;
}
function ilSet(sd, i, slot) {
  if (!sd.ord) sd.ord = sd.mons.map((x, j) => j);
  const m = sd.mons[i]; m.ill = m.ab === 'illusion' && !gasOn() ? ilTarget(sd, i, slot) : null; m.illK = 0;
  /* the real one: could it be the disguise? (only for the ⚠️ note) */
  const z = sd.mons.findIndex((x, j) => j !== i && x.hp > 0 && x.ab === 'illusion' && !(sd.act || []).includes(j)); m.ilQ = z >= 0 && ilTarget(sd, z, slot) === i ? z : null;
  const p = sd.ord.indexOf(i); [sd.ord[slot], sd.ord[p]] = [sd.ord[p], sd.ord[slot]];
}
const ilBreak = m => { m.ilQ = null; if (m.ill == null) return; m.ill = null; m.illK = 0; log('lgIll', M(m)); };
/* Neutralizing Gas: every other ability on the field is off while it is out, and starts again when it leaves */
const GASX = KS('neutralizinggas comatose disguise gulpmissile iceface multitype powerconstruct rkssystem schooling shieldsdown stancechange terashift zenmode zerotohero battlebond asone commander');
const gasOn = not => !!B.gas && everyone().some(m => m !== not && m.ab === 'neutralizinggas');
function gasIn() { if (!gasOn()) return; for (const m of everyone()) if (m.ab && !m.gs && !GASX.has(m.ab) && m.it !== 'Ability Shield') { m.gs = [m.ab, m.abN]; m.ab = ''; m.abN = ''; } }
function gasOut(not) { if (!B.gas || gasOn(not)) return; const L = everyone().filter(m => m !== not && m.gs).sort((a, b) => speed(b) - speed(a)); log('lgGasEnd'); for (const m of L) { [m.ab, m.abN] = m.gs; m.gs = null; } for (const m of L) if (m.hp > 0) entry(m); }
/* the three weathers nothing can replace while their Pokémon is out: heavy rain (Fire moves fail), extreme sun (Water moves fail), strong winds */
const WXS = {primordialsea:'rain', desolateland:'sun', deltastream:'wind'};
function wxsOut(not) { if (!B.wxS || everyone().some(m => m !== not && WXS[m.ab] === B.wx)) return; B.wxS = ''; B.wx = ''; B.wxT = 0; log('lgWxEnd'); }
/* what ends when this Pokémon leaves the field (switched out or fainted) */
function leaves(m, ab) { if (ab === 'neutralizinggas') gasOut(m); if (B.wxS && WXS[ab]) wxsOut(m); if (m.cmdBy) { m.cmdBy = 0; for (const o of actsOf(m.side)) if (o) o.cmd = 0; } }
/* Commander: Tatsugiri hides in Dondozo's mouth: it can't act or be hit, Dondozo's stats rise by 2 and neither can leave */
function cmdCheck(s) {
  if (!multi()) return; const F = field(s), t = F.find(m => m.ab === 'commander' && !m.cmd); if (!t) return;
  const d = F.find(m => m !== t && /Dondozo/.test(m.n) && !m.cmdBy && !m.tf); if (!d) return;
  t.cmd = 1; d.cmdBy = 1; log('lgAb', M(t), Ab(t.abN)); log('lgCmd', M(t), M(d)); boost(d, [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2]], null);
}
/* forms that follow HP: Wishiwashi's school (level 20+, over a quarter of its HP), Minior's shell (over half) */
function hpForm(m) {
  if (m.hp <= 0 || m.tf) return;
  if (m.ab === 'schooling' && m.lv >= 20) { const on = m.hp * 4 > m.max, x = formOf(m, on ? /^School / : /^Wishiwashi$/); if (x && m.fmH !== on) { m.st = formSt(m, x); if (m.fmH !== undefined || !on) log('lgAb', M(m), Ab(m.abN)); m.fmH = on; } }
  if (m.ab === 'shieldsdown') { const on = m.hp * 2 > m.max; if (m.fmH !== on) { if (!m.stM) { m.stM = m.st; m.stC = formSt(m, Object.assign({}, m.m, {s:[60, 100, 60, 100, 60, 120]})); } m.st = on ? m.stM : m.stC; if (m.fmH !== undefined) log('lgAb', M(m), Ab(m.abN)); m.fmH = on; } }
}
/* Mimicry: the type follows the terrain */
function mimic() { if (RU.terrain) for (const m of everyone()) if (m.ab === 'mimicry') { const t = B.ter ? [T({grassy:'Grass', electric:'Electric', psychic:'Psychic', misty:'Fairy'}[B.ter])] : m.m.t.slice(); if (t.join() !== m.t.join()) { m.t = t; log('lgAb', M(m), Ab(m.abN)); if (t.length === 1) log('lgType', M(m), {ty:X.TY[t[0]]}); } } }
/* Mental Herb: shakes off Taunt, Encore, Disable (and a heal block) once */
function mental(m) { if (m.it !== 'Mental Herb' || m.hp <= 0 || !(m.taunt || m.enc || m.dis || m.hb)) return; log('lgBerry', M(m), I(m.it)); m.it = ''; m.taunt = 0; m.enc = 0; m.dis = null; m.hb = 0; log('lgCure', M(m)); }
/* Dancer: joins in right after someone else's dance */
const DANCE = KS('swordsdance dragondance quiverdance featherdance fierydance petaldance teeterdance revelationdance lunardance victorydance clangoroussoul aquastep');
async function dancers(A, D) {
  const mv = B.dnc; B.dnc = null; if (!mv) return;
  for (const d of everyone().filter(m => m !== A && m.ab === 'dancer').sort((a, b) => speed(a) - speed(b))) {
    if (d.hp <= 0 || d.cmd || checkOver()) continue; const keep = {lastMv:d.lastMv, lock:d.lock, moved:d.moved, protN:d.protN, cons:d.cons, rage:d.rage};
    let t = D && D.side !== d.side && D.hp > 0 ? D : A.side !== d.side && A.hp > 0 ? A : adjFoes(d)[0] || null; log('lgAb', M(d), Ab(d.abN)); await useMove(d, t, mv, {first:0, dance:1}); Object.assign(d, keep);
  }
  B.dnc = null;
}
function sendIn(s, i, quietAb, slot) {
  const sd = B.sides[s]; if (!sd.act) sd.act = [sd.a];
  if (slot == null) slot = Math.max(0, sd.act.indexOf(sd.a));
  sd.act[slot] = i; sd.a = i; const m = sd.mons[i]; ilSet(sd, i, slot);
  m.fresh = 1; m.moved = 0; m.loaf = 0; m.inT = B.turn; m.itIn = m.it;
  if ((s || B.pvp) && m.seenAt == null) m.seenAt = B.log.length;
  log(s ? 'lgSend' : 'lgGo', N(m));
  if (sd.hw) { sd.hw = 0; m.hp = m.max; m.s = ''; log('lgHW', M(m)); }
  megaCheck(m); if (B.gas) gasIn(); hpForm(m);
  if (m.it !== 'Heavy-Duty Boots' && m.ab !== 'magicguard') {
    if (sd.haz.sr) { log('lgSRHit', M(m)); const d = hurt(m, m.max * X.dm(T('Rock'), m.t, '') / 8, null); if (!s) B.hazD += d / m.max * 100; }
    if (grounded(m) && m.hp > 0) {
      if (sd.haz.sp) { log('lgSpHit', M(m)); const d = hurt(m, m.max * [0, 1/8, 1/6, 1/4][sd.haz.sp], null); if (!s) B.hazD += d / m.max * 100; }
      if (sd.haz.ts && m.hp > 0) { if (has(m, 'Poison')) { sd.haz.ts = 0; log('lgTSGone', SD(s)); } else inflict(m, sd.haz.ts > 1 ? 'tox' : 'psn', null, 0); }
      if (sd.haz.web && m.hp > 0) { log('lgWebHit', M(m)); boost(m, [[5, -1]], {side:1 - s, ab:''}); }
    }
  }
  if (!quietAb && m.hp > 0) entry(m);
}
function entry(m) {
  const foes = multi() ? adjFoes(m) : [act(1 - m.side)].filter(Boolean), o = foes[0];
  if (m.airB) log('lgBalloon', M(m));
  if (m.ab === 'neutralizinggas') { log('lgAb', M(m), Ab(m.abN)); log('lgGas'); gasIn(); }
  if (WXS[m.ab] && B.wxS !== m.ab) { log('lgAb', M(m), Ab(m.abN)); B.wxS = ''; if (WXS[m.ab] === 'wind') B.wx = 'wind'; else { B.wx = ''; setWx(WXS[m.ab], m); } B.wxS = m.ab; B.wxT = 99; }
  if (WXAB[m.ab]) { log('lgAb', M(m), Ab(m.abN)); if (setWx(WXAB[m.ab], m) && GN < 6) B.wxT = 99; }
  if (m.ab === 'trace') { const L = foes.filter(x => x.hp > 0 && x.ab && !NOAB.has(x.ab)); if (L.length) { const x = L[rnd(L.length)]; log('lgAb', M(m), Ab(m.abN)); m.abN = x.abN; m.ab = x.ab; log('lgAbGot', M(m), Ab(x.abN)); fabSet(); return entry(m); } }
  if (m.ab === 'imposter' && !m.tf && o && o.hp > 0) { log('lgAb', M(m), Ab(m.abN)); const x = foes.find(y => y.hp > 0); if (transform(m, x) && m.ab !== 'imposter') return entry(m); }
  if ((m.ab === 'intrepidsword' || m.ab === 'dauntlessshield') && !m.once) { m.once = 1; log('lgAb', M(m), Ab(m.abN)); boost(m, [[m.ab === 'intrepidsword' ? 1 : 2, 1]], null); }
  if (m.ab === 'supersweetsyrup' && !m.once) { m.once = 1; log('lgAb', M(m), Ab(m.abN)); for (const x of foes) if (x.hp > 0) boost(x, [[7, -1]], m); }
  if (m.ab === 'hospitality') for (const x of allies(m)) if (x.hp < x.max) { log('lgAb', M(m), Ab(m.abN)); if (heal(x, x.max / 4)) log('lgHeal', M(x)); }
  if (m.ab === 'windrider' && B.sides[m.side].tw) { log('lgAb', M(m), Ab(m.abN)); boost(m, [[1, 1]], null); }
  if (m.ab === 'screencleaner') { log('lgAb', M(m), Ab(m.abN)); for (const s of [0, 1]) B.sides[s].scr = {reflect:0, lightscreen:0, auroraveil:0}; }
  if ((m.ab === 'supremeoverlord' && B.sides[m.side].mons.some(x => x.hp <= 0)) || FAB.has(m.ab) || m.ab === 'slowstart' || m.ab === 'unnerve') log('lgAb', M(m), Ab(m.abN));
  if (RU.terrain && TERAB[m.ab]) { log('lgAb', M(m), Ab(m.abN)); setTer(TERAB[m.ab], m); }
  if (RU.terrain && B.ter) seedUse(m);
  if (m.it === 'Booster Energy' && !pdx(m) && (m.ab === 'protosynthesis' || m.ab === 'quarkdrive')) { log('lgBerry', M(m), I(m.it)); m.it = ''; m.pdxB = 1; log('lgAb', M(m), Ab(m.abN)); }
  if (m.ab === 'intimidate' && foes.some(x => x.hp > 0)) {
    log('lgAb', M(m), Ab(m.abN));
    for (const o of foes) { if (o.hp <= 0) continue; if (o.ab === 'guarddog' && !o.sub) { log('lgAb', M(o), Ab(o.abN)); boost(o, [[1, 1]], null); } else if (['innerfocus','oblivious','owntempo','scrappy'].includes(o.ab) || o.sub) log('lgNoCh', M(o)); else { const a0 = o.b[1]; boost(o, [[1, -1]], m); if (o.it === 'Adrenaline Orb' && o.b[1] < a0 && o.b[5] < 6) { log('lgBerry', M(o), I(o.it)); o.it = ''; boost(o, [[5, 1]], null); } if (B.mr && m.side === 1) B.mr.intim++; if (o.ab === 'rattled' && o.hp > 0) { log('lgAb', M(o), Ab(o.abN)); boost(o, [[5, 1]], null); } } }
  }
  if (m.ab === 'download' && o && o.hp > 0) { log('lgAb', M(m), Ab(m.abN)); boost(m, [[o.st[2] * bm(o.b[2]) < o.st[4] * bm(o.b[4]) ? 1 : 3, 1]], null); }
  if (m.ab === 'cloudnine' || m.ab === 'airlock') log('lgAb', M(m), Ab(m.abN));
  if (m.ab === 'specialorder') { log('lgAb', M(m), Ab(m.abN)); boost(m, [[3, 1]], null); }
  if (m.ab === 'curiousmedicine') { const L = allies(m).filter(x => x.b.some(Boolean)); if (L.length) { log('lgAb', M(m), Ab(m.abN)); for (const x of L) x.b = [0,0,0,0,0,0,0,0]; } }
  if (m.ab === 'costar') { const x = allies(m)[0]; if (x && x.b.some(Boolean)) { log('lgAb', M(m), Ab(m.abN)); m.b = x.b.slice(); log('lgPsych', M(m), M(x)); } }
  if (m.ab === 'teraformzero' && !m.once) { m.once = 1; if ((B.wx && !B.wxS) || B.ter) { log('lgAb', M(m), Ab(m.abN)); if (B.wx && !B.wxS) { B.wx = ''; log('lgWxEnd'); } if (B.ter) { log('lgTerEnd', V({n:TERN[B.ter]})); B.ter = ''; } } }
  if (m.ab === 'mimicry') mimic();
  cmdCheck(m.side);
}
/* another form of the same Pokémon (Aegislash's Blade Forme, Palafin's Hero Form): its stats from the data */
const formOf = (m, re) => { const L = X.formsOf ? X.formsOf(m.m.d) : [...X.BYK.values()].filter(x => x.d === m.m.d); return L.find(x => re.test(x.n)) || null; };
const formSt = (m, x) => [m.st[0], ...X.stats(x, m.lv, m.nat, m.ev, m.iv).slice(1)];
function heroForm(m) { const x = formOf(m, /^Hero /) || (m.n === 'Palafin' ? {n:'Palafin', s:[100, 160, 97, 106, 87, 100], d:m.m.d} : null); m.hero = 1; if (!x) return; try { const st = formSt(m, x); if (st.every(v => v > 0)) m.st = st; } catch (e) {} }
/* Stance Change: attacks with the Blade Forme's stats (stB), takes hits in the form it is in */
function stance(m, blade) { if (!m.stS) { const x = formOf(m, /^Blade /); if (!x) return; m.stS = m.st; m.stB = formSt(m, x); } m.st = blade ? m.stB : m.stS; }
function transform(m, o) {
  if (!o || o.hp <= 0 || o.sub || o.tf || m.tf || o.semi) return 0;
  m.tf = {st:m.st, mv:m.mv, pp:m.pp, ppm:m.ppm};
  m.t = o.t.slice(); m.st = [m.st[0], ...o.st.slice(1)]; if (!m.pp0) m.pp0 = m.pp.slice(); m.mv = o.mv.slice(); m.ppm = m.mv.map(() => 5); m.pp = m.ppm.slice(); m.b = o.b.slice(); m.abN = o.abN; m.ab = o.ab;
  log('lgTf', M(m), M(o)); return 1;
}
function switchOut(s, m0) {
  const m = m0 || act(s); if (!m || m.hp <= 0) return;
  if (m.dx) gimEnd(m, 1);
  if (m.ab === 'regenerator') heal(m, m.max / 3);
  if (m.ab === 'naturalcure') m.s = '';
  log('lgBack', M(m)); const ab0 = m.ab; m.ill = null; m.ilQ = null;
  for (const o of B.sides[1 - s].mons) if (o.trp === m.n) o.trp = null;
  if (m.stO) { m.st = m.stO; m.stO = null; } // Speed Swap, Power Split ... end when it leaves
  if (m.tf) { Object.assign(m, {st:m.tf.st, mv:m.tf.mv, pp:m.tf.pp, ppm:m.tf.ppm}); m.tf = null; }
  Object.assign(m, {b:[0,0,0,0,0,0,0,0], conf:0, seed:0, sub:0, lock:null, rech:0, chg:null, semi:0, prot:0, protN:0, taunt:0, yawn:0, ff:0, fe:0, ring:0, curse:0, bind:0, enc:0, dbond:0, charged:0, tox:0, flinch:0,
    lastMv:null, t:m.tt != null ? [m.tt] : m.m.t.slice(), abN:m.abB, ab:X.norm(m.abB || ''), dis:null, tc:0, hb:0, smk:0, gr:0, rage:null, salt:0, trp:null, prt:0, cons:null, pdxB:0, mgr:0, stock:0, hitThis:null, perish:0, gs:null, gulp:0, impr:0, quash:0, cmd:0, hang:0, dc:0, torm:0, fore:0, mir:0, lko:null, mcoat:0, elec:0, ay:0, ngt:0, spl:0, mini:0, curl:0, lite:0, usd:null, lowT:0, flT:0});
  if (ab0 === 'neutralizinggas' || WXS[ab0] || m.cmdBy) { leaves(m, ab0); m.b = [0,0,0,0,0,0,0,0]; }
  if (m.ab === 'zerotohero' && !m.hero) heroForm(m);
  if (m.ab === 'stancechange') stance(m, 0);
}
function bench(s, slot) { const sd = B.sides[s], on = sd.act || [sd.a], ow = sd.own && slot != null ? slot : null, L = sd.mons.map((m, i) => i).filter(i => (sd.own ? true : i !== sd.a) && !on.includes(i) && sd.mons[i].hp > 0 && (ow == null || (sd.mons[i].own || 0) === ow));
  if (s !== 1 || !FX._g || L.length < 2) return L; const K = L.filter(i => sd.mons[i].tera == null && !sd.mons[i].gm); return K.length ? K : L; } /* a boss keeps the Pokémon it Terastallizes / Dynamaxes for last */
async function pivot(s, keep, A) {
  if (!bench(s, A ? slotOf(A) : null).length) return 0;
  const m = A || act(s), k = slotOf(m), saved = keep ? {b:m.b.slice(), sub:m.sub} : null;
  const to = await ask(s, k);
  switchOut(s, m); sendIn(s, to, 0, k);
  if (saved) { const n = B.sides[s].mons[to]; n.b = saved.b; n.sub = saved.sub; }
  return 1;
}
function drag(s, D) {
  const opts = bench(s, D ? slotOf(D) : null); if (!opts.length) return 0;
  const m = D || act(s); if (m.cmdBy || m.cmd) return 0; if (m.dx) { log('lgFail'); return 0; } if (m.ab === 'suctioncups' || m.ab === 'guarddog') { log('lgAb', M(m), Ab(m.abN)); return 0; }
  const k = slotOf(m), to = opts[rnd(opts.length)]; switchOut(s, m); sendIn(s, to, 0, k); log('lgDrag', M(B.sides[s].mons[to])); return 1;
}

/* ---------- moves ---------- */
const targetsFoe = mv => { const f = fx(mv), c = f[13]; return mv.c > 0 || c === 1 || c === 5 || c === 12 || (c === 2 && !f[11] && f[10].length > 0) || FOEST.has(mv.k); };
/* only one move while it stays in: a Choice item or Gorilla Tactics */
const chL = A => !A.dx && ((!!A.it && A.it.startsWith('Choice')) || A.ab === 'gorillatactics');
/* does something keep this Pokémon from using its move (recharging, sleep, freeze, flinch, confusion, paralysis, Taunt ...)? */
function stopped(A, mv, ctx) {
  if (A.rech) { A.rech = 0; log('lgRech', M(A)); return 1; }
  if (A.s === 'slp') {
    A.sT -= A.ab === 'earlybird' ? 2 : 1;
    if (A.sT <= 0) { A.s = ''; log('lgWake', M(A)); }
    else if (mv.k !== 'sleeptalk' && mv.k !== 'snore') { log('lgAsleep', M(A)); A.chg = null; A.semi = 0; A.rage = null; return 1; }
  }
  if (A.s === 'frz') { A.fzT = (A.fzT || 0) + 1; if ((RU.frz ? A.fzT >= RU.frz.max || RNG() < RU.frz.thaw : RNG() < (GN === 1 ? 0 : GN === 2 ? .1 : .2)) || ['flamewheel','sacredfire','flareblitz','scald','steameruption','fusionflare','pyroball'].includes(mv.k)) { A.s = ''; log('lgThaw', M(A)); } else { log('lgFroz', M(A)); return 1; } }
  if (A.flinch) { if (A.ab === 'steadfast') boost(A, [[5, 1]], null); log('lgFlinch', M(A)); B.luck.fl[A.side]++; A.chg = null; A.semi = 0; return 1; }
  if (A.conf) {
    if (--A.conf <= 0) { A.conf = 0; log('lgSnap', M(A)); }
    else { log('lgConfd', M(A)); if (RNG() < (GN < 7 ? .5 : 1/3)) { log('lgSelf'); B.luck.self[A.side]++; const st = A.st; const dd = Math.floor(Math.floor(Math.floor(2 * A.lv / 5 + 2) * 40 * Math.floor(st[1] * bm(A.b[1])) / Math.max(1, Math.floor(st[2] * bm(A.b[2])))) / 50) + 2; hurt(A, dd * (85 + rnd(16)) / 100, null); A.chg = null; A.semi = 0; return 1; } }
  }
  if (A.s === 'par' && RNG() < (RU.par || .25)) { log('lgFull', M(A)); B.luck.para[A.side]++; A.chg = null; A.semi = 0; return 1; }
  if (A.ab === 'truant') { if (A.loaf) { A.loaf = 0; log('lgLoaf', M(A)); return 1; } A.loaf = 1; }
  if (A.taunt && !mv.c) { log('lgTauntB', M(A), V(mv)); return 1; }
  if ((!ctx.dance && mv.k !== 'struggle' && adjFoes(A).some(x => x.impr && x.mv.some(z => z.k === mv.k))) || (A.dis && A.dis.k === mv.k) || (A.tc && fx(mv)[12] & 16)) { log('lgDisB', M(A), V(mv)); return 1; }
  if (mv.k === 'focuspunch' && A.hitThis) { log('lgFocus', M(A)); return 1; }
  return 0;
}
async function useMove(A, D, mv, ctx) {
  A.moved = 1; A.gr = 0; B.curMv = mv.k; if (MIST) { MIST.act[A.side]++; const f = fx(mv); if (!mv.c && f[13] === 2 && f[11]) A.suT = B.turn; }
  B.mvF = 0; if (!ctx.called && stopped(A, mv, ctx)) { A.flT = B.turn; return; }
  if (mv.z0 && GM() === 'z' && !zUse(A, mv)) mv = mv.z0;
  if (A.usd) { if (!A.usd.includes(mv.k)) A.usd.push(mv.k); } else A.usd = [mv.k];
  if (!PROT.has(mv.k) && mv.k !== 'endure' && mv.k !== 'allyswitch') A.protN = 0;
  if (A.dbond && mv.k !== 'destinybond') A.dbond = 0;
  const pi = A.mv.indexOf(mv.z0 && GM() === 'z' ? mv.z0 : mv);
  if (pi >= 0 && !A.chg) { const pres = D && D.hp > 0 && D.side !== A.side && D.ab === 'pressure' && (targetsFoe(mv) || HAZ[mv.k]); A.pp[pi] = Math.max(0, A.pp[pi] - (pres ? 2 : 1)); if (!A.pp[pi] && A.it === 'Leppa Berry' && !noBerry(A)) { eat(A); A.pp[pi] = Math.min(10, A.ppm ? A.ppm[pi] : 10); } }
  if (mv.k === 'struggle') log('lgNoPP', M(A));
  if (mv.k === 'sleeptalk') {
    log('lgUse', M(A), V(mv));
    if (A.s !== 'slp') { log('lgFail'); return; }
    const o = A.mv.filter(x => x.k !== 'sleeptalk' && !(fx(x)[12] & 2)); if (!o.length) { log('lgFail'); return; }
    mv = o[rnd(o.length)];
  }
  const f = fx(mv);
  if (f[12] & 2 && !A.chg) {
    const skip = ((mv.k === 'solarbeam' || mv.k === 'solarblade') && wxA(A) === 'sun') || (mv.k === 'electroshot' && wx() === 'rain');
    if (!skip) {
      log('lgUse', M(A), V(mv));
      if (A.it === 'Power Herb') { log('lgBerry', M(A), I(A.it)); A.it = ''; }
      else {
        A.chg = mv.k; A.semi = SEMI.has(mv.k) ? 1 : 0; log('lgCharge', M(A));
        if (mv.k === 'meteorbeam' || mv.k === 'electroshot') boost(A, [[3, 1]], null);
        if (mv.k === 'skullbash') boost(A, [[2, 1]], null);
        A.lastMv = mv; return;
      }
    } else log('lgUse', M(A), V(mv));
  } else log('lgUse', M(A), V(mv));
  A.chg = null; A.semi = 0; A.lastMv = mv.z0 || mv;  if (DANCE.has(mv.k) && !ctx.dance) B.dnc = mv;
  /* a move its disguise doesn't have gives an Illusion away: from then on both sides know */
  if (A.ill != null && !A.illK && mv.k !== 'struggle') { const d = B.sides[A.side].mons[A.ill]; if (d && !d.mv.some(x => x.k === (mv.z0 || mv).k)) { const o = M(A); A.illK = 1; if (A.side === 1) log('lgIllK', o, M(A)); } }
  if (A.ab === 'stancechange') { if (mv.c && A.stB && A.st !== A.stB) { stance(A, 1); log('lgAb', M(A), Ab(A.abN)); } else if (mv.k === 'kingsshield') stance(A, 0); }
  if ((A.ab === 'protean' || A.ab === 'libero') && A.tt == null && (GN < 9 || !A.prt) && mv.k !== 'struggle') { const [pt] = mtype(A, mv); if (A.t.length !== 1 || A.t[0] !== pt) { A.prt = 1; A.t = [pt]; log('lgAb', M(A), Ab(A.abN)); log('lgType', M(A), {ty:X.TY[pt]}); } }
  if (A.side === 1) { B.fUsed = mv; const f0 = fx(mv); if (!mv.c && f0[11] && f0[10].some(x => x[1] > 0)) B.fsetup[A.n] = mv.n; } else { B.used.add(mv.k); if (B.smv && !mv.c) B.smv[A.n + '|' + mv.n] = 1; }
  if (chL(A) && !A.lock) A.lock = mv.k;
  const L = ctx.tgts ? ctx.tgts : null;
  if (L && (L.length > 1 || (L.length && spreadMv(mv)))) {
    const live = L.filter(x => x.hp > 0); if (!live.length) log('lgNoTgt');
    for (let j = 0; j < live.length; j++) {
      const D2 = live[j]; if (A.hp <= 0 && !BOOM.has(mv.k)) break;
      if (D2.side !== A.side && B.sides[D2.side].wg) { log('lgProtd', M(D2)); continue; }
      const c2 = Object.assign({}, ctx, {spread:live.length > 1 && mv.c > 0, notLast:j < live.length - 1, first:!D2.moved}), h0 = D2.hp, p0 = D2.prot;
      if (mv.c) { await attack(A, D2, mv, c2); if (B.mr) mrHit(A, D2, mv, h0, p0, c2.spread); } else await statusMove(A, D2, mv, c2);
    }
    if (BOOM.has(mv.k) && A.hp > 0) { A.lastBy = null; faint(A); }
  } else if (D && D.side !== A.side && B.sides[D.side].qg && prio(A, mv) > 0 && (mv.c || targetsFoe(mv))) log('lgProtd', M(D));
  else if (mv.c) { const h0 = D ? D.hp : 0, p0 = D ? D.prot : 0; await attack(A, D, mv, ctx); if (B.mr && D) mrHit(A, D, mv, h0, p0, false); } else await statusMove(A, D, mv, ctx);
  if (mv.k !== 'copycat') { B.lastU = mv; B.lastUT = B.turn; }
  if (B.mvF) A.flT = B.turn;
  if (A.charged && mv.c && mv.t === T('Electric')) A.charged = 0;
  A.cons = A.cons && A.cons.k === mv.k ? {k:mv.k, n:A.cons.n + 1} : {k:mv.k, n:1};
  /* Outrage and co.: locked in for two or three turns, then confused */
  if (RAGE.has(mv.k) && A.hp > 0) { if (!A.rage) A.rage = {k:mv.k, n:1 + rnd(2)}; else if (--A.rage.n <= 0) { A.rage = null; confuse(A, 0); } }
}
function protBlock(A, D, mv) {
  if (!D.prot || NOPROT.has(mv.k) || mv.z0 && mv.c && !D.dx) return 0; /* Z-Moves and Max Moves go through at a quarter */
  /* these four only stop attacks */
  if (!mv.c && ['kingsshield','obstruct','silktrap','burningbulwark'].includes(D.prot)) return 0;
  /* contact moves that go through protection: Unseen Fist and Piercing Drill at a quarter of the damage (see calc), the Urshifu Gigantamax abilities in full */
  if (mv.c && isContact(A, mv) && ['unseenfist','piercingdrill','oneblow','rapidflow'].includes(A.ab)) return 0;
  log('lgProtd', M(D));
  if (mv.c && isContact(A, mv) && A.hp > 0) {
    if (D.prot === 'obstruct') boost(A, [[2, -2]], D);
    if (D.prot === 'silktrap') boost(A, [[5, -1]], D);
    if (D.prot === 'burningbulwark') inflict(A, 'brn', D, 0);
    if (D.prot === 'spikyshield' && A.ab !== 'magicguard') { log('lgHurtBy', M(A), V({n:'Spiky Shield'})); hurt(A, A.max / 8, D); }
    if (D.prot === 'kingsshield') boost(A, [[1, -1]], D);
    if (D.prot === 'banefulbunker') inflict(A, 'psn', D, 0);
  }
  if (['hijumpkick','highjumpkick','jumpkick','supercellslam','axekick'].includes(mv.k) && A.ab !== 'magicguard') { log('lgCrash', M(A)); hurt(A, A.max / 2, null); }
  return 1;
}
function contact(A, D) {
  if (A.hp <= 0) return;
  if (D.it === 'Rocky Helmet' && A.ab !== 'magicguard') { log('lgHurtBy', M(A), I(D.it)); hurt(A, A.max / 6, D); }
  if ((D.ab === 'roughskin' || D.ab === 'ironbarbs') && A.ab !== 'magicguard' && A.hp > 0) { log('lgHurtBy', M(A), Ab(D.abN)); hurt(A, A.max / 8, D); }
  if (A.hp > 0 && RNG() < .3) {
    const s = {static:'par', flamebody:'brn', poisonpoint:'psn'}[D.ab] || (D.ab === 'effectspore' && !has(A, 'Grass') ? ['psn','par','slp'][rnd(3)] : '');
    if (s && canInflict(A, s, D)) { log('lgAb', M(D), Ab(D.abN)); inflict(A, s, D, 0); }
  }
  if ((D.ab === 'gooey' || D.ab === 'tanglinghair') && A.hp > 0) { log('lgAb', M(D), Ab(D.abN)); boost(A, [[5, -1]], D); }
  if ((D.ab === 'mummy' || D.ab === 'lingeringaroma') && A.hp > 0 && A.ab !== D.ab && !NOAB.has(A.ab)) { log('lgAb', M(D), Ab(D.abN)); A.abN = D.abN; A.ab = D.ab; log('lgAbGot', M(A), Ab(A.abN)); }
  if (D.ab === 'wanderingspirit' && A.hp > 0 && A.ab !== D.ab && !NOAB.has(A.ab)) { log('lgAb', M(D), Ab(D.abN)); [A.abN, D.abN] = [D.abN, A.abN]; [A.ab, D.ab] = [D.ab, A.ab]; log('lgAbGot', M(A), Ab(A.abN)); }
}
/* what the Pokémon that was hit does in return (its ability), once per hit; crits = how many of the hits were critical, h0 = its HP before the move */
function hitReact(A, D, mv, t, hitsN, crits, h0) {
  const a = D.ab, say = () => log('lgAb', M(D), Ab(D.abN)), up = c => { say(); boost(D, c, null); }, live = D.hp > 0, sA = B.sides[A.side];
  if (A.side === D.side && a !== 'justified' && a !== 'stamina') { if (!live) return; }
  if (live) {
    if (a === 'stamina') for (let i = 0; i < hitsN && D.b[2] < 6; i++) up([[2, 1]]);
    else if (a === 'weakarmor' && mv.c === 1) for (let i = 0; i < hitsN; i++) up([[2, -1], [5, 2]]);
    else if (a === 'justified' && t === T('Dark')) for (let i = 0; i < hitsN; i++) up([[1, 1]]);
    else if (a === 'rattled' && [T('Bug'), T('Dark'), T('Ghost')].includes(t)) up([[5, 1]]);
    else if (a === 'steamengine' && (t === T('Fire') || t === T('Water'))) up([[5, 6]]);
    else if (a === 'boiler' && (t === T('Fire') || t === T('Water'))) up([[5, 2]]);
    else if (a === 'watercompaction' && t === T('Water')) up([[2, 2]]);
    else if (a === 'thermalexchange' && t === T('Fire')) up([[1, 1]]);
    else if (a === 'colorchange' && D.tt == null && !D.t.includes(t) && mv.k !== 'struggle') { say(); D.t = [t]; log('lgType', M(D), {ty:X.TY[t]}); }
    else if (a === 'angerpoint' && crits && D.b[1] < 6) up([[1, 12]]);
    else if ((a === 'electromorphosis' || (a === 'windpower' && WIND.has(mv.k))) && !D.charged) { say(); D.charged = 1; log('lgChargeSet', M(D)); }
    else if ((a === 'berserk' || a === 'angershell') && h0 * 2 > D.max && D.hp * 2 <= D.max) up(a === 'berserk' ? [[3, 1]] : [[1, 1], [3, 1], [5, 1], [2, -1], [4, -1]]);
  }
  if (a === 'toxicdebris' && mv.c === 1 && A.side !== D.side && sA.haz.ts < 2) { say(); setHaz('toxicspikes', A.side); }
  if (a === 'sandspit' && B.wx !== 'sand') { say(); setWx('sand', D); }
  if (a === 'seedsower' && RU.terrain && B.ter !== 'grassy') { say(); setTer('grassy', D); }
  if (a === 'gulpmissile' && D.gulp && A.hp > 0) { say(); const g = D.gulp; D.gulp = 0; if (A.ab !== 'magicguard') hurt(A, A.max / 4, D); if (A.hp > 0) { if (g === 1) boost(A, [[2, -1]], D); else inflict(A, 'par', D, 0); } }
  if (a === 'cottondown') { say(); for (const o of everyone()) if (o !== D) boost(o, [[5, -1]], D); }
  if (a === 'spicyspray' && A.hp > 0 && canInflict(A, 'brn', D)) { say(); inflict(A, 'brn', D, 0); }
  if (a === 'cursedbody' && A.hp > 0 && !A.dis && mv.k !== 'struggle' && RNG() < .3) { say(); A.dis = {k:mv.k, n:4}; log('lgDis', M(A), V(mv)); }
  if (!live && A.hp > 0 && A.ab !== 'magicguard') {
    if (a === 'aftermath' && isContact(A, mv) && !everyone().some(o => o.ab === 'damp')) { say(); hurt(A, A.max / 4, D); }
    if (a === 'innardsout') { say(); hurt(A, h0, D); }
  }
}
function absorb(A, D, t) {
  if (ign(A)) return;
  const a = D.ab;
  if ((a === 'waterabsorb' || a === 'dryskin') && t === T('Water') || (a === 'voltabsorb' || a === 'thunderfist') && t === T('Electric') || a === 'eartheater' && t === T('Ground')) { log('lgAb', M(D), Ab(D.abN)); if (heal(D, D.max / 4)) log('lgHeal', M(D)); }
  else if ((a === 'flashfire' && t === T('Fire')) || (a === 'moltencore' && (t === T('Fire') || t === T('Ground')))) { log('lgAb', M(D), Ab(D.abN)); D.ff = 1; }
  else if (a === 'sapsipper' && t === T('Grass')) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[1, 1]], null); }
  else if ((a === 'lightningrod' && t === T('Electric')) || (a === 'stormdrain' && t === T('Water'))) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[3, 1]], null); }
  else if (a === 'stormcommander' && t === T('Water')) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[3, 1]], null); }
  else if (a === 'wellbakedbody' && t === T('Fire')) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[2, 2]], null); }
  else if (a === 'motordrive' && t === T('Electric')) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[5, 1]], null); }
}
const onNow = m => actsOf(m.side).includes(m) && (multi() || act(m.side) === m);
async function attack(A, D, mv, ctx) {
  const f = fx(mv), k = mv.k, fl = f[12];
  if (!D || D.hp <= 0) { log('lgNoTgt'); return; }
  if ((k === 'fakeout' || k === 'firstimpression') && !A.fresh) { log('lgFail'); return; }
  if ((k === 'suckerpunch' || k === 'thunderclap') && !(ctx.dAct && ctx.dAct.type === 'move' && ctx.dAct.mv.c > 0 && !D.moved)) { log('lgFail'); return; }
  if (protBlock(A, D, mv)) return;
  if (terOn(D, 'psychic') && D.side !== A.side && prio(A, mv) > 0) { log('lgPsyT', M(D)); return; }
  if (prBlk(A, D, mv)) { const o = [D, ...allies(D)].find(x => DAZ.has(x.ab)); log('lgAb', M(o), Ab(o.abN)); log('lgFail'); return; }
  if (cantDo(A, D, mv)) { log('lgFail'); return; }
  if (k === 'upperhand' && !(ctx.dAct && ctx.dAct.type === 'move' && ctx.dAct.mv && ctx.dAct.mv.c > 0 && !D.moved && prio(D, ctx.dAct.mv) > 0)) { log('lgFail'); return; }
  if (['counter','mirrorcoat','metalburst','comeuppance'].includes(k) && !fixedDmg(A, D, mv)) { log('lgFail'); return; }
  if (k === 'futuresight' || k === 'doomdesire') { const sf = B.sides[D.side]; if (sf.fs) { log('lgFail'); return; } sf.fs = {t:3, A, mv, k:Math.max(0, slotOf(D))}; log('lgFS', M(A)); return; }
  if (D.semi && A.ab !== 'noguard' && D.ab !== 'noguard') { log('lgMiss', M(A)); return; }
  const [t] = mtype(A, mv);
  const e = effOf(A, D, mv, t), ohko = f[13] === 9;
  if (!e) {
    absorb(A, D, t); if (!ign(A) && D.ab === 'windrider' && WIND.has(k)) { log('lgAb', M(D), Ab(D.abN)); boost(D, [[1, 1]], null); } if (D.ab === 'wonderguard' && !ign(A)) log('lgAb', M(D), Ab(D.abN));
    log('lgImm', M(D)); if (BOOM.has(k) && !ctx.notLast && !ctx.tgts) { A.lastBy = null; faint(A); } return;
  }
  if (ohko) {
    if (A.lv < D.lv || (D.ab === 'sturdy' && !ign(A))) { if (D.ab === 'sturdy') log('lgAb', M(D), Ab(D.abN)); log('lgImm', M(D)); return; }
    if (RNG() * 100 >= 30 + A.lv - D.lv) { log('lgMiss', M(A)); return; }
  } else if (!hits(A, D, mv)) {
    log('lgMiss', M(A)); B.luck.miss[A.side]++; if (A.side === 0) B.pMiss = 1;
    if (['hijumpkick','highjumpkick','jumpkick','supercellslam','axekick'].includes(k) && A.ab !== 'magicguard') { log('lgCrash', M(A)); hurt(A, A.max / 2, null); }
    if (BOOM.has(k) && !ctx.tgts) { A.lastBy = null; faint(A); }
    return;
  }
  let n = 1;
  if (f[2] > 1) {
    if (k === 'beatup') n = beatL(A).length;
    else if (A.ab === 'skilllink' || f[1] === f[2]) n = f[2] === f[1] ? f[1] : f[2];
    else if (f[2] === 5) { const r = RNG(); n = GN < 5 ? (r < .375 ? 2 : r < .75 ? 3 : r < .875 ? 4 : 5) : r < .35 ? 2 : r < .7 ? 3 : r < .85 ? 4 : 5; if (A.it === 'Loaded Dice') n = 4 + rnd(2); }
    else if (k === 'populationbomb') { const ac = accOf(A, D, mv); n = 1; while (n < 10 && RNG() < ac) n++; }
    else n = f[1] + rnd(f[2] - f[1] + 1);
  }
  const pb = !ctx.spread && pbond(A, mv); if (pb) n = 2;
  const rb = RESIST[(D.it || '').replace(/ Berry$/, '')];
  let berry = rb && D.it.endsWith('Berry') && T(rb) === t && (teOf(A, D, t, e) > 1 || rb === 'Normal') && !noBerry(D) && !(D.sub && !subGo(A, fl));
  const h00 = D.hp, pierce = D.prot && mv.z0 ? 1 : D.prot && (A.ab === 'unseenfist' ? !!RU.pierce : A.ab === 'piercingdrill') ? 1 : 0; let crits = 0, bust = 0;
  if (['brickbreak','psychicfangs','ragingbull'].includes(k)) { const sc = B.sides[D.side].scr; if (sc.reflect || sc.lightscreen || sc.auroraveil) { B.sides[D.side].scr = {reflect:0, lightscreen:0, auroraveil:0}; log('lgScrEnd', V({n:'Reflect / Light Screen'}), SD(D.side)); } }
  const gem = A.it === LT0(t) + ' Gem';
  const typeE = teOf(A, D, t, e);
  let total = 0, done = 0, subHit = 0, held = '', cHits = 0;
  for (let i = 0; i < n && D.hp > 0 && A.hp > 0; i++) {
    const crit = ohko ? 0 : critRoll(A, D, mv);
    let d; const fd = fixedDmg(A, D, mv);
    if (ohko) d = D.hp;
    else if (fd != null) d = fd;
    else d = calc(A, D, mv, {crit, roll:85 + rnd(16), eff:e, berry, gem:gem && i === 0, spread:ctx.spread, pierce, pb:pb && i === 1});
    if (berry) { eat(D); berry = 0; }
    if (gem && i === 0) { log('lgBerry', M(A), I(A.it)); A.it = ''; }
    if (D.sub && !subGo(A, fl)) {
      D.sub -= D.dx ? d * 2 : d; subHit = 1; done++; log('lgSubHit', M(D));
      if (D.sub <= 0) { D.sub = 0; log('lgSubEnd', M(D)); }
      continue;
    }
    if (!ign(A) && ((D.ab === 'disguise' && !D.bust) || (D.ab === 'iceface' && !D.bust && mv.c === 1))) { D.bust = 1; bust = 1; done++; log('lgAb', M(D), Ab(D.abN)); if (D.ab === 'disguise') hurt(D, D.max / 8, A); continue; }
    if (d >= D.hp && k === 'falseswipe') d = D.hp - 1;
    if (d >= D.hp && D.hp === D.max && D.max > 1) {
      if (GN > 4 && D.ab === 'sturdy' && !ign(A)) { d = D.hp - 1; held = 'ab'; }
      else if (D.it === 'Focus Sash') { d = D.hp - 1; held = 'sash'; }
    }
    if (d >= D.hp && !held && D.it === 'Focus Band' && RNG() < .1) { d = D.hp - 1; held = 'band'; }
    if (d >= D.hp && D.endure) { d = D.hp - 1; held = 'endure'; }
    D.hitThis = {d:Math.min(d, D.hp), c:mv.c, by:A}; D.hitN = (D.hitN || 0) + 1;
    if (D.airB) { D.airB = 0; log('lgPop', M(D)); }
    const dd = Math.min(d, D.hp);
    total += dd; done++;
    D.hp -= dd; if (D.side !== A.side) D.lastBy = A;
    if (!B.quiet) { D.tkn = (D.tkn || 0) + dd / D.max * 100; if (D.side !== A.side) A.dlt = (A.dlt || 0) + dd / D.max * 100; }
    if (n > 1) hitStep();
    if (crit) { crits++; log('lgCrit'); B.luck.crit[A.side]++; }
    if (isContact(A, mv)) cHits++;
    if (D.hp <= 0) break;
  }
  if ((!subHit || total) && !(bust && !total)) {
    if (ohko) log('lgOHKO');
    else if (fixedDmg(A, D, mv) == null && k !== 'struggle') { if (typeE > 1) log('lgSE'); else if (typeE < 1) log('lgNVE'); }
  }
  if (n > 1) log('lgHits', done);
  if (total) { ilBreak(D); log('lgDmg', M(D), Math.round(total / D.max * 1000) / 10); const dk = A.side + ':' + A.n; B.dmgBy[dk] = (B.dmgBy[dk] || 0) + total / D.max * 100; if (B.dmv && !A.side) { const mk = A.n + '|' + mv.n; B.dmv[mk] = (B.dmv[mk] || 0) + total / D.max * 100; } }
  if (held === 'ab') { log('lgAb', M(D), Ab(D.abN)); log('lgEndure', M(D)); }
  if (held === 'sash') { log('lgSash', M(D), I(D.it)); D.it = ''; }
  if (held === 'endure' || held === 'band') log('lgEndure', M(D));
  if (D.hp > 0) pinch(D);
  for (let i = 0; i < cHits && A.hp > 0; i++) contact(A, D);
  if (total) hitReact(A, D, mv, t, subHit ? 1 : done, crits, h00);
  if (total && D.hp > 0 && D.it === 'Weakness Policy' && typeE > 1) { log('lgBerry', M(D), I(D.it)); D.it = ''; boost(D, [[1, 2], [3, 2]], null); }
  if (total && D.s === 'frz' && (t === T('Fire') || k === 'scald')) { D.s = ''; log('lgThaw', M(D)); }
  if (A.hp > 0 && total) {
    if (f[3] > 0) { const h = Math.floor(total * (D.dx ? 2 : 1) * f[3] / 100 * (A.it === 'Big Root' ? 1.3 : 1)); if (D.ab === 'liquidooze') { log('lgAb', M(D), Ab(D.abN)); hurt(A, h, D); } else if (heal(A, h)) log('lgDrain', M(D)); }
    if (k === 'struggle' && A.ab !== 'magicguard') { log('lgRecoil', M(A)); hurt(A, A.max / 4, null); }
    else if (f[3] < 0 && A.ab !== 'rockhead' && A.ab !== 'magicguard') { log('lgRecoil', M(A)); hurt(A, Math.max(1, total * (D.dx ? 2 : 1) * -f[3] / 100), null); }
    if (A.hp > 0 && !ctx.notLast && SELFHALF.has(k) && A.ab !== 'magicguard') { log('lgRecoil', M(A)); hurt(A, Math.ceil(A.max / 2), null); }
    if (A.hp > 0 && A.it === 'Shell Bell') heal(A, total / 8);
    if (A.hp > 0 && !ctx.notLast && A.it === 'Life Orb' && A.ab !== 'magicguard' && !(A.ab === 'sheerforce' && secondary(mv))) { log('lgHurtBy', M(A), I(A.it)); hurt(A, A.max / 10, null); }
  }
  if (A.hp > 0 && (total || subHit) && !(A.ab === 'sheerforce' && secondary(mv))) {
    const ch = x => !x || x >= 100 || RNG() * 100 < x * (A.ab === 'serenegrace' ? 2 : 1);
    const shield = D.ab === 'shielddust' || D.it === 'Covert Cloak';
    if (f[6] && D.hp > 0 && !subHit && !shield && ch(f[7])) {
      if (f[6] === 6) confuse(D, 0);
      else if (AIL[f[6]]) inflict(D, (k === 'poisonfang' || k === 'malignantchain') ? 'tox' : k === 'direclaw' ? ['par','psn','slp'][rnd(3)] : AIL[f[6]], A, 0, k);
      else if (f[6] === 8 && !D.bind) { D.bind = A.it === 'Grip Claw' ? 7 : 4 + rnd(2); D.bindB = A.it === 'Binding Band' ? 1 : 0; log('lgBind', M(D)); }
    }
    if (k === 'triattack' && D.hp > 0 && !subHit && !shield && RNG() < .2) inflict(D, ['par','brn','frz'][rnd(3)], A, 0);
    if (D.hp > 0 && !subHit && !shield && total && ((A.ab === 'poisontouch' && isContact(A, mv)) || (A.ab === 'stunshock' && isContact(A, mv)) || A.ab === 'toxicchain') && !D.s && RNG() < .3 && canInflict(D, 'psn', A)) { log('lgAb', M(A), Ab(A.abN)); inflict(D, A.ab === 'toxicchain' ? 'tox' : 'psn', A, 0); }
    if (D.hp > 0 && !subHit && total && !shield) {
      if (k === 'throatchop') D.tc = 3; if (k === 'psychicnoise') { D.hb = 2; mental(D); }
      if (k === 'saltcure' && !D.salt) { D.salt = 1; log('lgHurtBy', M(D), V(mv)); }
      if (['anchorshot','spiritshackle','jawlock','thousandwaves'].includes(k)) D.trp = A.n;
    }
    if (D.hp > 0 && !subHit && total) {
      if (k === 'smackdown' || k === 'thousandarrows') D.smk = 1;
      if (k === 'sparklingaria' && D.s === 'brn') { D.s = ''; log('lgCure', M(D)); }
    }
    if (k === 'glaiverush') A.gr = 1;
    if (k === 'scaleshot') boost(A, [[2, -1], [5, 1]], null);
    if ((k === 'doubleshock' || k === 'burnup') && !ctx.notLast && A.tt == null) A.t = A.t.filter(x => x !== T(k === 'burnup' ? 'Fire' : 'Electric'));
    if ((k === 'icespinner' || k === 'steelroller') && B.ter) { log('lgTerEnd', V({n:TERN[B.ter]})); B.ter = ''; }
    if (!f[8] && (A.it === "King's Rock" || A.it === 'Razor Fang' || A.ab === 'stench') && D.hp > 0 && !subHit && !shield && ctx.first && !D.dx && D.ab !== 'innerfocus' && RNG() < .1) D.flinch = 1;
    if (f[8] && D.hp > 0 && !subHit && !shield && ctx.first && !D.dx && D.ab !== 'innerfocus' && ch(f[8])) { D.flinch = 1; if (B.mr && k === 'fakeout' && !D.moved && A.side !== D.side) B.mr.fo[D.side]++; }
    if (f[10].length) {
      if (f[11]) { if (ch(f[9])) boost(A, f[10], null); }
      else if (D.hp > 0 && !subHit && !shield && ch(f[9])) boost(D, f[10], A);
    }
  }
  if (mv.z0 && total) gimHit(A, D, mv, subHit);
  if (A.ab === 'gulpmissile' && (k === 'surf' || k === 'dive') && A.hp > 0 && !A.gulp) A.gulp = A.hp * 2 > A.max ? 1 : 2;
  if (k === 'spitup' || k === 'fling' || k === 'naturalgift') {
    if (k === 'spitup') { const n0 = A.stock || 0; A.stock = 0; if (A.hp > 0 && n0) boost(A, [[2, -n0], [4, -n0]], null); }
    else { const it = A.it; if (k === 'fling' && D.hp > 0 && !subHit && total) { if (it === 'Flame Orb') inflict(D, 'brn', A, 0); else if (it === 'Toxic Orb') inflict(D, 'tox', A, 0); else if (it === 'Light Ball') inflict(D, 'par', A, 0); else if ((it === "King's Rock" || it === 'Razor Fang') && ctx.first) D.flinch = 1; else if (/ Berry$/.test(it)) berryFx(D, it); } log('lgBerry', M(A), I(it)); A.it = ''; }
  }
  if (k === 'secretpower' && total && D.hp > 0 && !subHit && !D.s && RNG() < .3) inflict(D, 'par', A, 0);
  if (k === 'flameburst' && total && multi()) for (const o of allies(D)) if (o.ab !== 'magicguard' && o.hp > 0) hurt(o, o.max / 16, A);
  if (k === 'orderup' && total && A.cmdBy && A.hp > 0) { const o = actsOf(A.side).find(x => x && x.cmd); if (o) boost(A, [[/Droopy/.test(o.m.n) ? 2 : /Stretchy/.test(o.m.n) ? 5 : 1, 1]], null); }
  if (k === 'fellstinger' && D.hp <= 0 && A.hp > 0 && total) boost(A, [[1, 3]], null);
  if ((k === 'stoneaxe' || k === 'ceaselessedge') && total && A.hp > 0) { const hk = k === 'stoneaxe' ? 'stealthrock' : 'spikes', h = B.sides[D.side].haz; if (h[HAZ[hk]] < HAZMAX[HAZ[hk]]) setHaz(hk, D.side); }
  if (D.hp <= 0) faint(D);
  if (k === 'clearsmog' && D.hp > 0 && total) { D.b = [0,0,0,0,0,0,0,0]; log('lgHaze'); }
  if (k === 'knockoff' && D.hp >= 0 && total && D.it && !isStone(D.it) && D.ab !== 'stickyhold') { log('lgKnock', M(A), M(D), I(D.it)); D.it = ''; }
  if ((k === 'bugbite' || k === 'pluck') && total && A.hp > 0 && / Berry$/.test(D.it) && D.ab !== 'stickyhold') { const it = D.it; D.it = ''; log('lgSteal', M(A), M(D), I(it)); berryFx(A, it); }
  const steal = (P, Q) => { if (P.hp > 0 && !P.it && Q.it && !isStone(Q.it) && Q.ab !== 'stickyhold' && !(Q.it === 'Booster Energy')) { log('lgSteal', M(P), M(Q), I(Q.it)); P.it = Q.it; Q.it = ''; if (P.it.startsWith('Choice')) P.lock = null; } };
  if (total && !subHit && (k === 'thief' || k === 'covet' || A.ab === 'magician')) steal(A, D);
  if (total && cHits && D.hp > 0 && D.ab === 'pickpocket') steal(D, A);
  if ((k === 'rapidspin' || k === 'mortalspin') && total && A.hp > 0) { const h = B.sides[A.side].haz; if (h.sr || h.sp || h.ts || h.web) { B.sides[A.side].haz = {sr:0, sp:0, ts:0, web:0}; log('lgHazClr', SD(A.side)); } A.seed = 0; A.bind = 0; }
  if (fl & 4 && total && !(GN === 1 && D.hp <= 0)) A.rech = 1;
  if ((BOOM.has(k) && !ctx.tgts) || k === 'finalgambit') { A.lastBy = null; if (A.hp > 0) faint(A); }
  /* Emergency Exit, Eject Button: the target leaves first, then the attacker's U-turn doesn't switch */
  const exits = total && D.hp > 0 && !subHit && D.side !== A.side && onNow(D) && bench(D.side, slotOf(D)).length ? ((D.ab === 'emergencyexit' || D.ab === 'wimpout') && h00 * 2 > D.max && D.hp * 2 <= D.max ? 1 : D.it === 'Eject Button' ? 2 : 0) : 0;
  if (A.hp > 0 && PIVOT.has(k) && total && !exits && bench(A.side).length && alive(B.sides[D.side]).length) await pivot(A.side, 0, A);
  if ((k === 'dragontail' || k === 'circlethrow') && total && D.hp > 0 && !subHit) { drag(D.side, D); return; }
  if (exits) { if (exits === 1) log('lgAb', M(D), Ab(D.abN)); else { log('lgBerry', M(D), I(D.it)); D.it = ''; } await pivot(D.side, 0, D); }
  else if (total && D.hp > 0 && !subHit && D.side !== A.side && D.it === 'Red Card' && A.hp > 0 && onNow(A) && bench(A.side, slotOf(A)).length) { log('lgBerry', M(D), I(D.it)); D.it = ''; drag(A.side, A); }
}
const ONONE = KS('speedswap painsplit quash psychup topsyturvy powerswap guardswap heartswap powersplit guardsplit conversion2 reflecttype electrify foresight odorsleuth miracleeye lockon mindreader spite nightmare soak magicpowder worryseed gastroacid entrainment simplebeam trickortreat forestscurse meanlook block spiderweb octolock disable encore taunt torment strengthsap roar whirlwind');
async function statusMove(A, D, mv, ctx) {
  const f = fx(mv), k = mv.k, cat = f[13], sdA = B.sides[A.side];
  let foe = targetsFoe(mv), Tg = D;
  if (foe || HAZ[k]) {
    if (foe && (!D || D.hp <= 0)) { log('lgNoTgt'); return; }
    if (D && D.hp > 0 && ((D.ab === 'magicbounce' && !ign(A)) || D.mcoat) && D !== A && k !== 'skillswap') { if (!D.mcoat) log('lgAb', M(D), Ab(D.abN)); log('lgBounce', M(D), V(mv)); if (HAZ[k]) return setHaz(k, A.side); Tg = A; }
    else if (foe) {
      if (protBlock(A, D, mv)) return;
      if (D.ab === 'goodasgold' && D !== A && !ign(A)) { log('lgAb', M(D), Ab(D.abN)); log('lgImm', M(D)); return; }
      if (D.side !== A.side && prBlk(A, D, mv)) { log(terOn(D, 'psychic') ? 'lgPsyT' : 'lgImm', M(D)); return; }
      if (['taunt','encore','disable','torment','attract'].includes(k) && [D, ...allies(D)].some(o => o.ab === 'aromaveil')) { log('lgImm', M(D)); return; }
      if (GN > 6 && A.ab === 'prankster' && has(D, 'Dark')) { log('lgImm', M(D)); return; }
      if (D.semi) { log('lgMiss', M(A)); return; }
      if (D.sub && !(f[12] & 16) && A.ab !== 'infiltrator' && k !== 'roar' && k !== 'whirlwind') { log('lgFail'); return; }
      if (mv.a <= 100 && A.ab !== 'noguard' && !hits(A, D, mv)) { log('lgMiss', M(A)); return; }
      if (GN > 5 && f[12] & 32 && (has(D, 'Grass') || D.ab === 'overcoat' || D.it === 'Safety Goggles')) { log('lgImm', M(D)); return; }
      if (f[12] & 16 && D.ab === 'soundproof') { log('lgAb', M(D), Ab(D.abN)); log('lgImm', M(D)); return; }
    }
  }
  if (HAZ[k]) return setHaz(k, 1 - A.side);
  if (!Tg && (k === 'curse' ? has(A, 'Ghost') : ONONE.has(k))) { log('lgNoTgt'); return; } // everyone it could aim at has fainted
  if (PROT.has(k) || k === 'endure') {
    if (ctx.last || RNG() >= Math.pow(1/3, A.protN)) { A.protN = 0; log('lgFail'); return; }
    A.protN++; if (k === 'endure') { A.endure = 1; log('lgEndureSet', M(A)); } else { A.prot = k; log('lgProt', M(A)); } return;
  }
  if (TERM[k] && RU.terrain) { setTer(TERM[k], A); return; }
  if (WXM[k]) { setWx(WXM[k], A); if (k === 'chillyreception') await pivot(A.side, 0, A); return; }
  if (k === 'helpinghand') { const al = allies(A).find(x => !x.moved); if (!al) { log('lgFail'); return; } al.hh = 1; log('lgHH', M(A), M(al)); return; }
  if (k === 'followme' || k === 'ragepowder' || k === 'spotlight') { if (!multi()) { log('lgFail'); return; } A.fm = 1; log('lgFM', M(A)); return; }
  if (k === 'wideguard' || k === 'quickguard') { if (!multi() || sdA[k === 'wideguard' ? 'wg' : 'qg']) { log('lgFail'); return; } sdA[k === 'wideguard' ? 'wg' : 'qg'] = 1; log('lgScr', V(mv), SD(A.side)); return; }
  if (SCR.has(k)) {
    if (sdA.scr[k] || (k === 'auroraveil' && wx() !== 'hail')) { log('lgFail'); return; }
    sdA.scr[k] = A.it === 'Light Clay' ? 8 : 5; log('lgScr', V(mv), SD(A.side)); return;
  }
  switch (k) {
    case 'defog': case 'tidyup': {
      for (const s of k === 'defog' ? (GN < 6 ? [1 - A.side] : [0, 1]) : [A.side]) { const h = B.sides[s].haz; if (h.sr || h.sp || h.ts || h.web) { B.sides[s].haz = {sr:0, sp:0, ts:0, web:0}; log('lgHazClr', SD(s)); } }
      if (k === 'defog') { B.sides[1 - A.side].scr = {reflect:0, lightscreen:0, auroraveil:0}; if (D && D.hp > 0) boost(D, [[7, -1]], A); }
      else boost(A, [[1, 1], [5, 1]], null);
      return;
    }
    case 'trickroom': B.tr = B.tr ? 0 : 5; log(B.tr ? 'lgTR' : 'lgTREnd'); return;
    case 'tailwind': if (sdA.tw) { log('lgFail'); return; } sdA.tw = 4; log('lgTW', SD(A.side)); for (const o of field(A.side)) { if (o.ab === 'windrider') { log('lgAb', M(o), Ab(o.abN)); boost(o, [[1, 1]], null); } if (o.ab === 'windpower') { log('lgAb', M(o), Ab(o.abN)); o.charged = 1; } } return;
    case 'strengthsap': { if (Tg.b[1] <= -6) { log('lgFail'); return; } const h = Math.floor(Tg.st[1] * bm(Tg.b[1])); boost(Tg, [[1, -1]], A); if (Tg.ab === 'liquidooze') hurt(A, h, Tg); else if (heal(A, h)) log('lgHeal', M(A)); return; }
    case 'revivalblessing': { const L = sdA.mons.filter(m => m.hp <= 0 && !sdA.act.includes(sdA.mons.indexOf(m))); if (!L.length) { log('lgFail'); return; } const O = field(1 - A.side)[0]; const m = L.map(x => { x.hp = Math.floor(x.max / 2); const v = O ? swScore(x, O) : 0; x.hp = 0; return [v, x]; }).sort((x, y) => y[0] - x[0])[0][1]; Object.assign(m, {hp:Math.floor(m.max / 2), ko:0, s:'', lastBy:null, dbond:0}); log('lgRevive', M(m)); return; }
    case 'coaching': { const L = allies(A); if (!L.length) { log('lgFail'); return; } for (const o of L) boost(o, [[1, 1], [2, 1]], null); return; }
    case 'transform': if (!transform(A, D)) log('lgFail'); return;
    case 'soak': case 'magicpowder': { const ty = T(k === 'soak' ? 'Water' : 'Psychic'); if (Tg.tt != null || Tg.t.length === 1 && Tg.t[0] === ty) { log('lgFail'); return; } Tg.t = [ty]; log('lgType', M(Tg), {ty:X.TY[ty]}); return; }
    case 'disable': if (Tg.dis || !Tg.lastMv || Tg.lastMv.k === 'struggle') { log('lgFail'); return; } Tg.dis = {k:Tg.lastMv.k, n:4}; log('lgDis', M(Tg), V(Tg.lastMv)); mental(Tg); return;
    case 'speedswap': { for (const o of [A, Tg]) o.stO = o.stO || o.st; const x = A.st[5]; A.st = A.st.slice(); Tg.st = Tg.st.slice(); A.st[5] = Tg.st[5]; Tg.st[5] = x; log('lgPsych', M(A), M(Tg)); return; }
    case 'swallow': { const n0 = A.stock || 0; if (!n0) { log('lgFail'); return; } A.stock = 0; if (heal(A, A.max * [0, .25, .5, 1][n0])) log('lgHeal', M(A)); boost(A, [[2, -n0], [4, -n0]], null); return; }
    case 'minimize': A.mini = 1; boost(A, [[7, 2]], null, 1); return;
    case 'defensecurl': A.curl = 1; boost(A, [[2, 1]], null, 1); return;
    case 'autotomize': if (boost(A, [[5, 2]], null, 1)) A.lite = (A.lite || 0) + 1; return;
    case 'stockpile': if ((A.stock || 0) >= 3) { log('lgFail'); return; } A.stock = (A.stock || 0) + 1; boost(A, [[2, 1], [4, 1]], null); return;
    case 'magnetrise': if (A.mgr || !grounded(A)) { log('lgFail'); return; } A.mgr = 5; log('lgAbGot', M(A), Ab('Levitate')); return;
    case 'safeguard': if (sdA.sg) { log('lgFail'); return; } sdA.sg = 5; log('lgScr', V(mv), SD(A.side)); return;
    case 'healpulse': { const o = multi() ? allies(A).sort((x, y) => x.hp / x.max - y.hp / y.max)[0] : Tg; if (o && heal(o, o.max * (A.ab === 'megalauncher' ? .75 : .5))) log('lgHeal', M(o)); else log('lgFail'); return; }
    case 'lifedew': case 'junglehealing': case 'lunarblessing': { let any = 0; for (const o of [A, ...allies(A)]) { if (k !== 'lifedew' && o.s) { o.s = ''; log('lgCure', M(o)); any = 1; } if (o.hp < o.max && heal(o, o.max / 4)) { log('lgHeal', M(o)); any = 1; } } if (!any) log('lgFail'); return; }
    case 'howl': for (const o of [A, ...(RU.snow ? allies(A) : [])]) boost(o, f[10], null, o === A); return;
    case 'growth': { const c = wxA(A) === 'sun' ? 2 : 1; boost(A, [[1, c], [3, c]], null, 1); return; }
    case 'noretreat': if (A.trp) { log('lgFail'); return; } A.trp = 'self'; boost(A, f[10].length ? f[10] : [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]], null, 1); return;
    case 'meanlook': case 'block': case 'spiderweb': case 'octolock': if (Tg.trp || has(Tg, 'Ghost')) { log('lgFail'); return; } Tg.trp = A.n; log('lgTrap', M(Tg)); return;
    case 'worryseed': case 'gastroacid': case 'entrainment': { if (NOAB.has(Tg.ab) || Tg.ab === 'truant') { log('lgFail'); return; } const nm = k === 'worryseed' ? 'Insomnia' : k === 'gastroacid' ? '' : A.abN; Tg.abN = nm; Tg.ab = X.norm(nm); if (nm) log('lgAbGot', M(Tg), Ab(nm)); else log('lgNoCh', M(Tg)); if (k === 'worryseed' && Tg.s === 'slp') Tg.s = ''; return; }
    case 'shedtail': { if (A.sub || A.hp * 2 <= A.max || !bench(A.side, slotOf(A)).length) { log('lgFail'); return; } A.hp -= Math.ceil(A.max / 2); const hp = Math.floor(A.max / 4), kk = slotOf(A), sd2 = A.side; await pivot(sd2, 0, A); const n = B.sides[sd2].mons[(B.sides[sd2].act || [B.sides[sd2].a])[kk]]; if (n && n.hp > 0) { n.sub = hp; log('lgSub', M(n)); } return; }
    case 'taunt': if (Tg.taunt || Tg.ab === 'oblivious') { log('lgFail'); return; } Tg.taunt = Tg.moved ? 3 : 4; log('lgTaunt', M(Tg)); mental(Tg); return;
    case 'substitute': if (A.sub || A.hp * 4 <= A.max) { log('lgFail'); return; } A.hp -= Math.floor(A.max / 4); A.sub = Math.floor(A.max / 4); log('lgSub', M(A)); return;
    case 'rest': if (A.hp === A.max || A.s === 'slp' || ['insomnia','vitalspirit'].includes(A.ab)) { log('lgFail'); return; } A.s = 'slp'; A.sT = 3; A.hp = A.max; log('lgRest', M(A)); cureCheck(A); return;
    case 'bellydrum': if (A.hp * 2 <= A.max || A.b[1] >= 6) { log('lgFail'); return; } A.hp -= Math.floor(A.max / 2); A.b[1] = 6; log('lgBelly', M(A)); pinch(A); return;
    case 'filletaway': case 'clangoroussoul': { const c = k === 'filletaway' ? 2 : 3; if (A.hp * c <= A.max) { log('lgFail'); return; } if (!boost(A, f[10], null, 1)) return; A.hp -= Math.floor(A.max / c); pinch(A); return; }
    case 'painsplit': { const av = Math.floor((A.hp + Tg.hp) / 2); A.hp = Math.min(A.max, av); Tg.hp = Math.min(Tg.max, av); log('lgPain'); return; }
    case 'perishsong': { const L = everyone().filter(m => m.ab !== 'soundproof' && !m.perish); if (!L.length) { log('lgFail'); return; } for (const m of L) m.perish = 4; log('lgPer'); return; }
    case 'haze': for (const s of [0, 1]) for (const m of (multi() ? actsOf(s) : [act(s)])) if (m) m.b = [0,0,0,0,0,0,0,0]; log('lgHaze'); return;
    case 'healbell': case 'aromatherapy': sdA.mons.forEach(m => { if (m.hp > 0) m.s = ''; }); log('lgBell'); return;
    case 'refresh': if (!['par','brn','psn','tox'].includes(A.s)) { log('lgFail'); return; } A.s = ''; log('lgCure', M(A)); return;
    case 'trick': case 'switcheroo':
      for (const q of [A, Tg]) if (q.itK && !q.it) { q.it = q.itK; q.itK = ''; }
      if ((!A.it && !Tg.it) || isStone(A.it) || isStone(Tg.it) || Tg.ab === 'stickyhold') { log('lgFail'); return; }
      [A.it, Tg.it] = [Tg.it, A.it]; A.lock = null; Tg.lock = Tg.it && Tg.it.startsWith('Choice') && Tg.lastMv ? Tg.lastMv.k : null; A.itIn = A.itIn || A.it; Tg.itIn = Tg.itIn || Tg.it; log('lgTrick', M(A)); return;
    case 'memento': boost(Tg, [[1, -2], [3, -2]], A); A.lastBy = null; faint(A); return;
    case 'healingwish': case 'lunardance': if (!bench(A.side).length) { log('lgFail'); return; } sdA.hw = 1; A.lastBy = null; faint(A); return;
    case 'batonpass': if (!(await pivot(A.side, 1, A))) log('lgFail'); return;
    case 'teleport': if (!(await pivot(A.side, 0, A))) log('lgFail'); return;
    case 'partingshot': boost(Tg, [[1, -1], [3, -1]], A); await pivot(A.side, 0, A); return;
    case 'destinybond': A.dbond = 1; log('lgDBondSet', M(A)); return;
    case 'encore': if (!Tg.lastMv || Tg.enc) { log('lgFail'); return; } Tg.enc = 3; log('lgEncore', M(Tg)); mental(Tg); return;
    case 'imprison': if (A.impr) { log('lgFail'); return; } A.impr = 1; log('lgImpr', M(A)); return;
    case 'quash': if (!multi() || Tg.moved) { log('lgFail'); return; } Tg.quash = 1; log('lgQuash', M(Tg)); return;
    case 'instruct': { const o = allies(A).find(x => !x.cmd && x.lastMv), m2 = o && o.lastMv; if (!o || o.rage || o.chg || o.rech || fx(m2)[12] & 6 || ['instruct','struggle','sleeptalk','transform','focuspunch'].includes(m2.k) || PROT.has(m2.k) || !(o.pp[o.mv.indexOf(m2)] > 0)) { log('lgFail'); return; } log('lgInstr', M(A), M(o)); const tg = pickTargets(o, m2, null); await useMove(o, tg[0] || null, m2, {first:0, tgts:tg}); return; }
    case 'luckychant': if (sdA.lc) { log('lgFail'); return; } sdA.lc = 5; log('lgLC', SD(A.side), V(mv)); return;
    case 'focusenergy': if (A.fe) { log('lgFail'); return; } A.fe = 1; log('lgPump', M(A)); return;
    case 'aquaring': case 'ingrain': if (A.ring) { log('lgFail'); return; } A.ring = 1; log('lgRing', M(A)); return;
    case 'wish': if (sdA.wish) { log('lgFail'); return; } sdA.wish = {t:2, hp:Math.floor(A.max / 2), n:A.n}; log('lgWishSet', M(A)); return;
    case 'curse': if (has(A, 'Ghost')) { if (Tg.curse) { log('lgFail'); return; } hurt(A, A.max / 2, null); Tg.curse = 1; log('lgCurse', M(A), M(Tg)); return; } boost(A, [[1, 1], [2, 1], [5, -1]], null); return;
    case 'psychup': A.b = Tg.b.slice(); log('lgPsych', M(A), M(Tg)); return;
    case 'simplebeam': if (Tg.ab === 'simple') { log('lgFail'); return; } Tg.ab = 'simple'; Tg.abN = 'Simple'; log('lgAbGot', M(Tg), Ab('Simple')); return;
    case 'splash': case 'celebrate': case 'holdhands': log('lgNothing'); return;
    case 'toxicthread': { const a = boost(Tg, f[10], A), b = canInflict(Tg, 'psn', A, k); if (b) inflict(Tg, 'psn', A, 1, k); else if (!a) log('lgFail'); return; }
    case 'decorate': case 'aromaticmist': { const o = allies(A)[0]; if (!o) { log('lgFail'); return; } boost(o, k === 'decorate' ? [[1, 2], [3, 2]] : [[4, 1]], null, 1); return; }
    case 'magneticflux': { const L = [A, ...allies(A)].filter(o => o.ab === 'plus' || o.ab === 'minus'); if (!L.length) { log('lgFail'); return; } for (const o of L) boost(o, [[2, 1], [4, 1]], null, 1); return; }
    case 'dragoncheer': { const L = allies(A).filter(o => !o.fe && !o.dc); if (!L.length) { log('lgFail'); return; } for (const o of L) { o.dc = has(o, 'Dragon') ? 2 : 1; log('lgPump', M(o)); } return; }
    case 'acupressure': { const L = [1, 2, 3, 4, 5, 6, 7].filter(i => A.b[i] < 6); if (!L.length) { log('lgFail'); return; } boost(A, [[L[rnd(L.length)], 2]], null, 1); return; }
    case 'afteryou': { const o = allies(A).find(x => !x.moved); if (!o) { log('lgFail'); return; } o.ay = 1; log('lgAfterY', M(o)); return; }
    case 'allyswitch': { const o = allies(A)[0], a = sdA.act; if (!o || o.cmd || (B.fmt === 't' && slotOf(A) === 1) || RNG() >= Math.pow(1/3, A.protN || 0)) { A.protN = 0; log('lgFail'); return; } A.protN = (A.protN || 0) + 1; const i = slotOf(A), j = B.fmt === 't' ? 2 - i : slotOf(o), p = sdA.mons[a[j]]; [a[i], a[j]] = [a[j], a[i]]; if (sdA.a === a[j]) sdA.a = a[i]; B.asw = [A, p]; log('lgAllySw', M(A), M(p)); return; }
    case 'skillswap': case 'roleplay': case 'doodle': {
      const no = x => NOAB.has(x.ab) && !['commander', 'goodasgold'].includes(x.ab), L = k === 'doodle' ? [A, ...allies(A)] : [A];
      if (Tg === A || no(Tg) || !Tg.ab || (k === 'skillswap' ? no(A) : L.every(o => no(o) || o.ab === Tg.ab))) { log('lgFail'); return; }
      const n = Tg.abN; if (k === 'skillswap') { Tg.abN = A.abN; Tg.ab = X.norm(A.abN || ''); A.abN = n; A.ab = X.norm(n || ''); log('lgSkSw', M(A), M(Tg)); } else for (const o of L) if (!no(o)) { o.abN = n; o.ab = X.norm(n); log('lgAbGot', M(o), Ab(n)); }
      fabSet(); for (const o of k === 'skillswap' ? [A, Tg] : L) if (o.hp > 0 && (WXAB[o.ab] || (RU.terrain && TERAB[o.ab]) || o.ab === 'intimidate')) entry(o); return; }
    case 'gravity': if (B.grv) { log('lgFail'); return; } B.grv = 5; for (const o of everyone()) { o.mgr = 0; if (o.semi) { o.semi = 0; o.chg = null; } } log('lgGrav'); return;
    case 'topsyturvy': if (!Tg.b.some(Boolean)) { log('lgFail'); return; } Tg.b = Tg.b.map(x => -x); log('lgInv', M(Tg)); return;
    case 'powerswap': case 'guardswap': case 'heartswap': for (const i of k === 'powerswap' ? [1, 3] : k === 'guardswap' ? [2, 4] : [1, 2, 3, 4, 5, 6, 7]) [A.b[i], Tg.b[i]] = [Tg.b[i], A.b[i]]; log('lgStSw', M(A), M(Tg)); return;
    case 'powersplit': case 'guardsplit': { for (const o of [A, Tg]) o.stO = o.stO || o.st; A.st = A.st.slice(); Tg.st = Tg.st.slice(); for (const i of k === 'powersplit' ? [1, 3] : [2, 4]) A.st[i] = Tg.st[i] = Math.floor((A.st[i] + Tg.st[i]) / 2); A.spl = 1; log('lgStSw', M(A), M(Tg)); return; }
    case 'powertrick': case 'powershift': A.stO = A.stO || A.st; A.st = A.st.slice(); [A.st[1], A.st[2]] = [A.st[2], A.st[1]]; log('lgInvS', M(A)); return;
    case 'torment': if (Tg.torm) { log('lgFail'); return; } Tg.torm = 1; log('lgTorm', M(Tg)); mental(Tg); return;
    case 'courtchange': { const o = B.sides[1 - A.side]; for (const q of ['haz', 'scr', 'tw', 'sg', 'lc', 'mist']) [sdA[q], o[q]] = [o[q], sdA[q]]; log('lgCourt'); return; }
    case 'corrosivegas': { const L = multi() ? [...adjFoes(A), ...allies(A)] : [Tg]; let any = 0; for (const o of L) if (o.it && !isStone(o.it) && o.ab !== 'stickyhold') { log('lgKnock', M(A), M(o), I(o.it)); o.it = ''; any = 1; } if (!any) log('lgFail'); return; }
    case 'teatime': { let any = 0; for (const o of everyone()) if (/ Berry$/.test(o.it)) { berryFx(o, eat(o)); any = 1; } if (!any) log('lgFail'); return; }
    case 'stuffcheeks': if (!/ Berry$/.test(A.it)) { log('lgFail'); return; } berryFx(A, eat(A)); boost(A, [[2, 2]], null, 1); return;
    case 'recycle': if (A.it || !A.ate) { log('lgFail'); return; } A.it = A.ate; A.ate = ''; log('lgRecyc', M(A), I(A.it)); pinch(A); return;
    case 'fairylock': if (B.flk) { log('lgFail'); return; } B.flk = 2; log('lgFairyL'); return;
    case 'trickortreat': case 'forestscurse': { const ty = T(k === 'trickortreat' ? 'Ghost' : 'Grass'); if (Tg.tt != null || Tg.t.includes(ty)) { log('lgFail'); return; } Tg.t = [...Tg.t.slice(0, 2), ty]; log('lgTypeA', M(Tg), {ty:X.TY[ty]}); return; }
    case 'conversion': { const ty = A.mv[0] && A.mv[0].t; if (ty == null || A.tt != null || (A.t.length === 1 && A.t[0] === ty)) { log('lgFail'); return; } A.t = [ty]; log('lgType', M(A), {ty:X.TY[ty]}); return; }
    case 'conversion2': { const q = Tg.lastMv; if (!q) { log('lgFail'); return; } const L = X.TY.map((_, i) => i).filter(i => X.dm(q.t, [i], '') < 1 && !A.t.includes(i)); if (!L.length) { log('lgFail'); return; } A.t = [L[rnd(L.length)]]; log('lgType', M(A), {ty:X.TY[A.t[0]]}); return; }
    case 'reflecttype': if (A.tt != null) { log('lgFail'); return; } A.t = Tg.t.slice(); log('lgType', M(A), {ty:X.TY[A.t[0]]}); return;
    case 'electrify': if (Tg.moved) { log('lgFail'); return; } Tg.elec = 1; log('lgType', M(Tg), {ty:'Electric'}); return;
    case 'magiccoat': A.mcoat = 1; log('lgProt', M(A)); return;
    case 'foresight': case 'odorsleuth': case 'miracleeye': Tg[k === 'miracleeye' ? 'mir' : 'fore'] = 1; Tg.b[7] = Math.min(0, Tg.b[7]); log('lgLock', M(A), M(Tg)); return;
    case 'lockon': case 'mindreader': A.lko = {n:Tg.n, t:B.turn}; log('lgLock', M(A), M(Tg)); return;
    case 'mist': if (sdA.mist) { log('lgFail'); return; } sdA.mist = 5; log('lgScr', V(mv), SD(A.side)); return;
    case 'spite': { const i = Tg.lastMv ? Tg.mv.indexOf(Tg.lastMv) : -1; if (i < 0 || !(Tg.pp[i] > 0)) { log('lgFail'); return; } Tg.pp[i] = Math.max(0, Tg.pp[i] - 4); log('lgTorm2', M(Tg), V(Tg.lastMv)); return; }
    case 'nightmare': if (Tg.s !== 'slp' || Tg.ngt) { log('lgFail'); return; } Tg.ngt = 1; log('lgCurseD', M(Tg)); return;
    case 'psychoshift': { const q = A.s; if (!q || !canInflict(Tg, q, A, k)) { log('lgFail'); return; } inflict(Tg, q, A, 1, k); A.s = ''; log('lgCure', M(A)); return; }
    case 'copycat': case 'mirrormove': case 'metronome': case 'naturepower': {
      let q = k === 'naturepower' ? X.MV[X.MVN[!RU.terrain || !B.ter ? 'triattack' : {grassy:'energyball', electric:'thunderbolt', psychic:'psychic', misty:'moonblast'}[B.ter]]] : k === 'mirrormove' ? Tg.lastMv : k === 'copycat' ? B.lastU : null;
      if (k === 'metronome') { const L = Object.values(X.MV).filter(m => m.k && fx(m) && !NOCALL.has(m.k) && !(fx(m)[12] & 6)); q = L[rnd(L.length)]; }
      if (!q || NOCALL.has(q.k)) { log('lgFail'); return; }
      const tg = multi() ? pickTargets(A, q, D) : null; await useMove(A, tg ? tg[0] || null : act(1 - A.side), q, tg ? {first:0, called:1, tgts:tg} : {first:0, called:1}); return; }
    case 'charge': A.charged = 1; log('lgChargeSet', M(A)); boost(A, [[4, 1]], null); return;
    case 'roar': case 'whirlwind': if (Tg.sub && false) return; if (!drag(Tg.side, Tg)) log('lgFail'); return;
  }
  if (cat === 1 || cat === 5) {
    if (cat === 5) boost(Tg, f[10], A);
    if (f[6] === 18) { if (Tg.seed || has(Tg, 'Grass')) { log('lgImm', M(Tg)); return; } Tg.seed = 1; log('lgSeed', M(Tg)); return; }
    if (f[6] === 14) { if (Tg.yawn || Tg.s || !canInflict(Tg, 'slp', A)) { log('lgFail'); return; } Tg.yawn = 2; log('lgYawn', M(Tg)); return; }
    if (f[6] === 6) { confuse(Tg, 1); return; }
    if (AIL[f[6]]) { inflict(Tg, k === 'toxic' ? 'tox' : AIL[f[6]], A, 1, k); return; }
    log('lgNotSim', V(mv)); return;
  }
  if (cat === 2 || (cat === 13 && f[10].length)) {
    const self = f[11];
    if (!boost(self ? A : Tg, f[10], self ? null : A, 1) && !self) log('lgFail');
    return;
  }
  if (cat === 3) {
    let h = f[4] || 50; const w = wx();
    if (['moonlight','morningsun','synthesis'].includes(k)) h = wxA(A) === 'sun' ? 66.7 : w ? 25 : 50;
    if (k === 'shoreup' && w === 'sand') h = 66.7;
    if (A.hp >= A.max) { log('lgFullHP', M(A)); return; }
    heal(A, A.max * h / 100); log('lgHeal', M(A)); return;
  }
  if (cat === 12) { if (!drag(Tg.side, Tg)) log('lgFail'); return; }
  log('lgNotSim', V(mv));
}
function setHaz(k, s) {
  const h = B.sides[s].haz, key = HAZ[k];
  if (h[key] >= HAZMAX[key]) { log('lgFail'); return; }
  h[key]++; log({sr:'lgSRSet', sp:'lgSpSet', ts:'lgTSSet', web:'lgWebSet'}[key], SD(s));
}

/* ---------- AI ---------- */
function usable(A) {
  let o = A.mv.filter((x, i) => !A.pp || A.pp[i] > 0);
  if (A.rage && A.mv.some(x => x.k === A.rage.k)) return A.mv.filter(x => x.k === A.rage.k);
  if (A.dis) o = o.filter(x => x.k !== A.dis.k);
  { const F = B ? adjFoes(A).filter(x => x.impr) : []; if (F.length) o = o.filter(x => !F.some(y => y.mv.some(z => z.k === x.k))); }
  if (A.tc) o = o.filter(x => !(fx(x)[12] & 16));
  if (A.torm && A.lastMv) o = o.filter(x => x.k !== A.lastMv.k);
  if (B && B.grv) o = o.filter(x => !NOGRV.has(x.k));
  if (A.lastMv && (A.lastMv.k === 'gigatonhammer' || A.lastMv.k === 'bloodmoon')) o = o.filter(x => x !== A.lastMv);
  if (A.enc && A.lastMv && o.some(x => x.k === A.lastMv.k)) return o.filter(x => x.k === A.lastMv.k);
  if (A.lock && chL(A) && A.mv.some(x => x.k === A.lock)) { o = o.filter(x => x.k === A.lock); return o.length ? o : [struggle()]; }
  if (A.taunt) o = o.filter(x => x.c);
  if (A.it === 'Assault Vest') o = o.filter(x => x.c);
  return o.length ? o : [struggle()];
}
const bestEst = (A, D) => { let b = {min:0, max:0, avg:0}; if (!A || !D) return b; for (const mv of usable(A)) { const e = est(A, D, mv); if (e.avg * e.acc > b.avg) b = {min:e.min, max:e.max, avg:e.avg * e.acc}; } return b; };
const choiceFree = A => chL(A) && !A.lock;
function score(A, D, mv) {
  const f = fx(mv), k = mv.k, cat = f[13], hpA = A.hp / A.max, fast = faster(A, D);
  const th = bestEst(D, A), threat = th.max >= A.hp, sureDie = th.min >= A.hp;
  const sdD = B.sides[D.side];
  if (mv.c) {
    /* Counter and co. pay back what was taken: worth it when the foe's best move is of that kind and doesn't knock out */
    if (['counter','mirrorcoat','metalburst','comeuppance'].includes(k)) { if (!effOf(A, D, mv, mv.t)) return -100; let bm1 = null, bv = 0; for (const x of usable(D)) { if (!x.c) continue; const y = est(D, A, x); if (y.avg > bv) { bv = y.avg; bm1 = x; } } const fit = bm1 && (k === 'counter' ? bm1.c === 1 : k === 'mirrorcoat' ? bm1.c === 2 : 1); return fit && !sureDie ? Math.min(5 + bv * (k === 'counter' || k === 'mirrorcoat' ? 2 : 1.5) / D.max * 55, 70) : -20; }
    const e = est(A, D, mv); if (!e.max) return -100;
    let v = Math.min(e.avg, D.hp) / D.max * 100 * e.acc;
    const pr = prio(A, mv) > 0;
    if (e.min >= D.hp) v += 80 + ((fast || pr) ? 45 : 0) * e.acc;
    else if (e.max >= D.hp) v += 30 * e.acc;
    if (sureDie && !fast && pr && e.max >= D.hp) v += 50;
    if (k === 'fakeout' || k === 'firstimpression') v = A.fresh ? v + 35 : -100;
    if (k === 'suckerpunch' || k === 'thunderclap') v -= 12;
    if (f[3] < 0) v -= 4;
    if (f[12] & 4) v -= 25;
    if (f[12] & 2 && !((k === 'solarbeam' || k === 'solarblade') && wxA(A) === 'sun') && !(k === 'electroshot' && wx() === 'rain') && A.it !== 'Power Herb') v -= 25;
    if (BOOM.has(k) || k === 'finalgambit') v = hpA < .25 ? v : v - 70;
    if (cat === 7 && f[11] && f[10].some(x => x[1] < 0) && e.min < D.hp) v -= 4;
    if (PIVOT.has(k) && bench(A.side).length) v += 3;
    if (D.sub) v *= .7;
    if (k === 'focuspunch') v -= 30;
    if (RAGE.has(k) && e.min < D.hp) v -= 6;
    if (k === 'futuresight' || k === 'doomdesire') return sdD.fs ? -50 : 14;
    
    /* a Choice item locks the move in: an attack that the foe's bench walls (no effect or a scratch) is a worse pick, unless it knocks out now */
    if (AIV[A.side] & 128 && choiceFree(A) && e.min < D.hp) { let w = 0; for (const i of bench(D.side)) { const m = sdD.mons[i], x = est(A, m, mv); if (!x.max || x.avg < m.max * .15) w++; } v -= Math.min(16, w * 6); }
    return v;
  }
  if (AIV[A.side] & 128 && choiceFree(A) && k !== 'trick' && k !== 'switcheroo') return -60; /* never lock a Choice item into a status move */
  if (!mv.c && targetsFoe(mv) && ((D.ab === 'goodasgold' && !ign(A)) || prBlk(A, D, mv))) return -50;
  if (!DONE.has(k) && ![1, 2, 3, 5, 12].includes(cat) && !HAZ[k] && !WXM[k] && !SCR.has(k) && !PROT.has(k) && !(cat === 13 && f[10].length)) return -5;
  const foe = targetsFoe(mv);
  if (foe && (D.sub || D.ab === 'magicbounce')) return -30;
  if (GN > 6 && A.ab === 'prankster' && foe && has(D, 'Dark')) return -50;
  if (GN > 5 && foe && f[12] & 32 && (has(D, 'Grass') || D.ab === 'overcoat')) return -50;
  if (k === 'imprison') { const n = A.impr ? -1 : adjFoes(A).reduce((t, o) => t + o.mv.filter(x => A.mv.some(y => y.k === x.k)).length, 0); return n > 0 ? n * 12 : -50; }
  if (k === 'quash' || k === 'instruct') return -50; /* only in doubles (see chooseAIm) */
  const busy = (sureDie && !fast) ? -45 : 0;
  if (AIV[A.side]) { const v = sup2(A, D, mv, k, f, cat, busy, hpA, threat); if (v !== undefined) return v; }
  if (HAZ[k]) { const n = sdD.haz[HAZ[k]]; if (n >= HAZMAX[HAZ[k]] || alive(sdD).length < 2) return -50; return busy + (k === 'stealthrock' ? 42 : k === 'stickyweb' ? 30 : 26 - n * 6); }
  if (PROT.has(k)) return A.protN ? -60 : (D.s === 'tox' || D.seed || D.curse ? 22 : 4);
  if (k === 'endure') return A.protN ? -60 : (hpA > .9 && threat ? 10 : -20);
  if (TERM[k]) { const w = TERM[k]; return !RU.terrain ? -5 : B.ter === w ? -50 : busy + (w !== 'misty' && A.mv.some(x => x.c && x.t === T({grassy:'Grass', electric:'Electric', psychic:'Psychic'}[w])) ? 26 : 8); }
  if (WXM[k]) { const w = WXM[k]; if (B.wx === w) return -50; const good = (w === 'rain' && (has(A, 'Water') || A.ab === 'swiftswim')) || (w === 'sun' && (has(A, 'Fire') || A.ab === 'chlorophyll')) || (w === 'sand' && has(A, 'Rock', 'Ground', 'Steel')) || (w === 'hail' && has(A, 'Ice')); return busy + (good ? 34 : 14); }
  if (SCR.has(k)) return B.sides[A.side].scr[k] || (k === 'auroraveil' && wx() !== 'hail') ? -50 : busy + 30;
  switch (k) {
    case 'strengthsap': return D.b[1] <= -6 ? -50 : hpA < .4 ? 68 : hpA < .65 ? 46 : hpA < .85 ? 14 : -10;
    case 'revivalblessing': return B.sides[A.side].mons.some(m => m.hp <= 0) ? busy + 60 : -50;
    case 'perishsong': { if (D.perish || A.perish) return -50; if (!bench(A.side).length) return -60; const F = multi() ? adjFoes(A) : [D]; const held = F.filter(o => trapped(o)).length; return held ? busy + 30 + 14 * held : F.some(o => o.b.reduce((t, x) => t + Math.max(0, x), 0) >= 2) || !bench(1 - A.side).length ? 32 : -20; }
    case 'coaching': return allies(A).some(o => o.mv.some(x => x.c === 1)) ? busy + 24 : -50;
    case 'transform': return A.tf || D.sub || D.tf ? -50 : 60;
    case 'soak': case 'magicpowder': return -5;
    case 'disable': return !D.dis && D.lastMv && D.lastMv.c && fast ? busy + 18 : -20;
    case 'safeguard': return B.sides[A.side].sg ? -50 : busy + 6;
    case 'healpulse': return -50; /* only in doubles (see chooseAIm) */
    case 'splash': case 'celebrate': case 'holdhands': case 'decorate': case 'aromaticmist': case 'dragoncheer': case 'afteryou': case 'allyswitch': return -50;
    case 'magneticflux': return A.ab === 'plus' || A.ab === 'minus' ? busy + 24 : -50;
    case 'toxicthread': return busy + (D.b[5] <= -4 ? -20 : 14 + (fast ? 0 : 12)) + (canInflict(D, 'psn', A, k) ? 14 : 0);
    case 'topsyturvy': return D.b.reduce((s, x) => s + x, 0) >= 2 ? 52 : -50;
    case 'powerswap': return D.b[1] + D.b[3] - A.b[1] - A.b[3] >= 2 ? 42 : -45;
    case 'guardswap': return D.b[2] + D.b[4] - A.b[2] - A.b[4] >= 2 ? 34 : -45;
    case 'heartswap': return D.b.reduce((s, x) => s + x, 0) - A.b.reduce((s, x) => s + x, 0) >= 2 ? 45 : -45;
    case 'powersplit': return !A.spl && D.st[1] + D.st[3] > (A.st[1] + A.st[3]) * 1.3 ? busy + 16 : -40;
    case 'guardsplit': return !A.spl && D.st[2] + D.st[4] > (A.st[2] + A.st[4]) * 1.3 ? busy + 14 : -40;
    case 'torment': return D.torm ? -50 : busy + 6;
    case 'courtchange': { const w = x => x.haz.sr * 2 + x.haz.sp + x.haz.ts + x.haz.web * 2 - (x.tw ? 3 : 0) - (x.scr.reflect || x.scr.lightscreen || x.scr.auroraveil ? 2 : 0), g = w(B.sides[A.side]) - w(B.sides[D.side]); return g > 1 ? 20 + g * 6 : -45; }
    case 'skillswap': return -30;
    case 'gravity': return B.grv ? -50 : busy + (field(A.side).some(o => o.mv.some(x => x.c && x.t === T('Ground'))) && adjFoes(A).some(o => !grounded(o)) ? 20 : field(A.side).some(o => o.mv.some(x => x.c && x.a < 80)) ? 10 : -30);
    case 'recycle': return A.it || !A.ate ? -50 : busy + 16;
    case 'stuffcheeks': return / Berry$/.test(A.it) ? busy + 18 : -50;
    case 'teatime': return -20;
    case 'fairylock': case 'conversion2': case 'magiccoat': case 'spite': case 'electrify': case 'foresight': case 'odorsleuth': case 'miracleeye': return -8;
    case 'conversion': return A.t.length === 1 && A.mv[0] && A.t[0] === A.mv[0].t ? -50 : 2;
    case 'mist': return B.sides[A.side].mist ? -50 : 0;
    case 'nightmare': return D.s === 'slp' && !D.ngt ? 35 : -50;
    case 'psychoshift': return A.s && canInflict(D, A.s, A, k) ? 40 : -50;
    case 'lockon': case 'mindreader': return A.lko && A.lko.t >= B.turn - 1 ? -50 : A.mv.some(x => x.c && x.a < 60) ? 20 : -20;
    case 'acupressure': return busy + 12 - Math.max(...A.b) * 4;
    case 'metronome': return busy + 14;
    case 'naturepower': return busy + 20;
    case 'copycat': case 'mirrormove': return (k === 'copycat' ? B.lastU : D.lastMv) && !NOCALL.has((k === 'copycat' ? B.lastU : D.lastMv).k) ? busy + 12 : -50;
    case 'lifedew': return multi() ? -50 : hpA < .5 ? 40 : hpA < .75 ? 14 : -50;
    case 'magnetrise': return A.mgr ? -50 : D.mv.some(x => x.c && x.t === T('Ground')) && grounded(A) ? busy + 18 : -20;
    case 'meanlook': case 'block': case 'spiderweb': return -5;
    case 'worryseed': case 'gastroacid': case 'entrainment': return -5;
    case 'shedtail': return !A.sub && hpA > .55 && bench(A.side).length ? busy + 30 : -50;
    case 'noretreat': if (A.trp) return -50; break;
    case 'trickroom': return B.tr ? -60 : (speed(A) < speed(D) ? 48 : -30);
    case 'tailwind': return B.sides[A.side].tw ? -50 : busy + (fast ? 8 : 38);
    case 'taunt': return D.taunt ? -50 : busy + (D.mv.some(x => !x.c) ? 22 : 3);
    case 'substitute': return A.sub || hpA < .5 ? -50 : busy + 20;
    case 'rest': return (hpA < .4 || (A.s && hpA < .7)) && A.s !== 'slp' ? 58 : -50;
    case 'bellydrum': return hpA > .75 && A.b[1] < 6 && !threat ? 48 : -50;
    case 'painsplit': return D.hp / D.max > hpA + .2 ? 40 : -30;
    case 'haze': return D.b.reduce((s, x) => s + Math.max(0, x), 0) >= 2 ? 55 : -50;
    case 'healbell': case 'aromatherapy': return B.sides[A.side].mons.some(m => m.hp > 0 && m.s) ? 35 : -50;
    case 'refresh': return ['par','brn','psn','tox'].includes(A.s) ? 35 : -50;
    case 'trick': case 'switcheroo': return A.it && A.it.startsWith('Choice') && !(D.it || '').startsWith('Choice') ? 35 : -30;
    case 'destinybond': return hpA < .35 && !fast && threat ? 55 : -25;
    case 'memento': return hpA < .3 ? 25 : -60;
    case 'healingwish': case 'lunardance': return hpA < .25 && bench(A.side).length ? 35 : -60;
    case 'batonpass': return A.b.reduce((s, x) => s + Math.max(0, x), 0) >= 2 && bench(A.side).length ? 40 : -40;
    case 'partingshot': case 'teleport': return bench(A.side).length ? 10 : -50;
    case 'encore': return D.lastMv && !D.lastMv.c && !D.enc ? 35 : -20;
    case 'focusenergy': return A.fe ? -50 : busy + 12;
    case 'luckychant': return B.sides[A.side].lc ? -50 : busy + 4;
    case 'aquaring': case 'ingrain': return A.ring ? -50 : busy + 14;
    case 'wish': return B.sides[A.side].wish ? -50 : hpA < .7 ? 30 : 5;
    case 'psychup': return D.b.reduce((s, x) => s + x, 0) > 1 ? 40 : -40;
    case 'simplebeam': return D.ab === 'simple' ? -50 : 8;
    case 'charge': return A.charged ? -40 : busy + 15;
    case 'curse': if (has(A, 'Ghost')) return D.curse || hpA < .55 ? -50 : 25; break;
    case 'roar': case 'whirlwind': return D.b.reduce((s, x) => s + Math.max(0, x), 0) >= 2 || (B.sides[D.side].haz.sr && bench(D.side).length) ? 30 : 3;
  }
  if (cat === 1 || cat === 5) {
    const a = f[6];
    if (a === 18) return D.seed || has(D, 'Grass') ? -40 : busy + 28;
    if (a === 14) return D.yawn || D.s || !canInflict(D, 'slp', A) ? -40 : busy + 26;
    if (a === 6) return D.conf || D.ab === 'owntempo' ? -40 : busy + 14;
    if (AIL[a]) {
      const s = k === 'toxic' ? 'tox' : AIL[a];
      if (!canInflict(D, s, A, k)) return -40;
      const phys = D.st[1] * bm(D.b[1]) > D.st[3] * bm(D.b[3]);
      return busy + ({par:30 + (fast ? 0 : 25), slp:56, brn:phys ? 50 : 16, psn:22, tox:38, frz:30})[s] * Math.min(1, (mv.a > 100 ? 100 : mv.a) / 100);
    }
    return -5;
  }
  if (cat === 2 || (cat === 13 && f[10].length)) {
    const self = f[11];
    if (self) {
      if (f[10].every(([i, c]) => c > 0 && A.b[i] >= 6)) return -50;
      const cur = f[10].reduce((s, [i, c]) => s + (c > 0 ? Math.max(0, A.b[i]) : 0), 0);
      const useful = f[10].some(([i, c]) => c > 0 && (i === 5 || i === 2 || i === 4 || (i === 1 && A.mv.some(x => x.c === 1)) || (i === 3 && A.mv.some(x => x.c === 2))));
      if (!useful) return -20;
      let v = 40 - cur * 13; if (hpA < .5) v -= 25; if (threat) v -= fast ? 15 : 40;
      return v;
    }
    if (['clearbody','whitesmoke','fullmetalbody'].includes(D.ab)) return -40;
    const [i] = f[10][0];
    return busy + (D.b[i] <= -2 ? -20 : 10);
  }
  if (cat === 3) return hpA < .35 ? 70 : hpA < .55 ? 46 : hpA < .8 ? 6 : -50;
  if (cat === 12) return 3;
  return -5;
}
/* support moves judged on the whole field: who gets faster or slower, who is in danger, whether a boost is worth a turn */
const SPAIR = (s, fn) => { let n = 0; for (const m of field(s)) for (const o of field(1 - s)) n += fn(m, o); return n; };
const dangerOf = A => { let mx = 0, sum = 0; for (const o of (multi() ? adjFoes(A) : [act(1 - A.side)])) { if (!o || o.hp <= 0) continue; const e = bestEst(o, A); mx = Math.max(mx, e.max); sum += e.avg; } return {mx, sum}; };
function sup2(A, D, mv, k, f, cat, busy, hpA, threat) {
  const sd = B.sides[A.side], M = multi(), bsy = M ? Math.max(busy, -20) : busy;
  const V = AIV[A.side];
  if (k === 'tailwind' && V & 1) {
    if (sd.tw) return -50;
    if (B.tr) return -40;
    const flip = (m, o) => speed(m) <= speed(o) && speed(m) * 2 > speed(o) ? 1 : 0;
    const n = SPAIR(A.side, flip), nb = bench(A.side).reduce((t, i) => t + (field(1 - A.side).some(o => flip(sd.mons[i], o)) ? 1 : 0), 0);
    return AIK.tw + (n ? Math.min(75, bsy + 22 + 13 * n + 3 * nb) : (nb ? bsy + 6 : -25));
  }
  if (k === 'trickroom' && V & 2) {
    if (B.tr) return -60;
    const net = SPAIR(A.side, (m, o) => speed(m) < speed(o) ? 1 : speed(m) > speed(o) ? -1 : 0) + bench(A.side).reduce((t, i) => t + (field(1 - A.side).every(o => speed(sd.mons[i]) < speed(o)) ? .5 : 0), 0);
    return net > 0 ? AIK.tr + Math.min(80, bsy + 26 + 13 * net) : -30;
  }
  if (PROT.has(k) && V & 4) {
    if (A.protN) return -60;
    if (!M) return D.s === 'tox' || D.seed || D.curse ? 22 : 4;
    const F = adjFoes(A);
    if (A.fresh && F.some(o => o.fresh && o.mv.some(x => x.k === 'fakeout') && !has(A, 'Ghost') && A.ab !== 'innerfocus')) return 100 + AIK.pr; /* A/B tested: protecting more often wins clearly more (+6% for teams with Protect) */
    const dg = dangerOf(A), fastFoe = F.some(o => !faster(A, o) && bestEst(o, A).max >= A.hp);
    if (dg.mx >= A.hp && fastFoe && allies(A).length) return 100 + AIK.pr;
    if (dg.sum >= A.hp * 1.2 && allies(A).length) return 18 + (AIK.p2 || 0);
    return F.some(o => o.s === 'tox' || o.seed || o.curse) ? 20 : 2;
  }
  if (cat === 2 && f[11] && f[10].some(([i, c]) => c > 0) && V & 8) {
    if (f[10].every(([i, c]) => c > 0 && A.b[i] >= 6)) return -50;
    const useful = f[10].some(([i, c]) => c > 0 && (i === 5 || i === 2 || i === 4 || (i === 1 && A.mv.some(x => x.c === 1)) || (i === 3 && A.mv.some(x => x.c === 2))));
    if (!useful) return -20;
    const foes = M ? adjFoes(A) : [D];
    if (foes.length && foes.every(o => usable(A).some(x => x.c && est(A, o, x).min >= o.hp))) return -15;
    const dg = dangerOf(A), turns = dg.sum > 0 ? A.hp / dg.sum : 9, cur = f[10].reduce((t, [i, c]) => t + (c > 0 ? Math.max(0, A.b[i]) : 0), 0);
    if (turns < 1.2) return -30;
    let v = (turns >= 3 ? 52 : turns >= 2 ? 42 : 22) - cur * 14 - (hpA < .5 ? 20 : 0);
    if (sd.tw || (B.tr && field(1 - A.side).every(o => speed(A) < speed(o)))) v += 6;
    return v + AIK.su;
  }
  return undefined;
}
/* your Pokémon that still holds its Mega Stone is judged as its Mega: it changes the moment it moves. (Judged as the weaker normal form it was held back or
   pulled out: against Red a tested team won 95% of the quick tests, where Megas start changed, and only 49% of real battles.)
   The Pokémon in battle first; else the ones on the bench, as only one can change per battle */
const MGC = new WeakMap();
function asMega(s, fn) {
  if (s !== 0 || !B || B.sides[0].mega || PNP.nomg) return fn(); const sd = B.sides[0], on = sd.act || [sd.a], can = sd.mons.filter(m => !m.ally && canMega(m)); if (!can.length) return fn();
  const a = can.filter(m => on.includes(sd.mons.indexOf(m))), L = (a.length ? a : can).map(m => { let c = MGC.get(m); if (!c || c.k !== m.m.k) { const q = megaPrev(m); if (!q) return null; MGC.set(m, c = {k:m.m.k, f:{m:q.m, t:q.t, st:q.st, abN:q.abN, ab:q.ab}}); } return [m, {m:m.m, t:m.t, st:m.st, abN:m.abN, ab:m.ab}, c.f]; }).filter(Boolean);
  L.forEach(([m, , f]) => Object.assign(m, f)); try { return fn(); } finally { L.forEach(([m, o]) => Object.assign(m, o)); }
}
/* a choice is made on what this side can see: a foe hiding behind Illusion counts as its disguise */
const chooseAI = s => { const k = EMC; EMC = PNP.noc ? null : new Map(); try { return masked(1 - s, () => asMega(s, () => gimAI(s))); } finally { EMC = k; } };
function chooseAI0(s) {
  if (multi()) return chooseAIm(s);
  if (B.fmt === 'r') return chooseAIr(s);
  const A = act(s), D = act(1 - s);
  if (A.rech || A.chg) return {type:'move', mv:A.mv.find(x => x.k === A.chg) || A.lastMv || A.mv[0]};
  /* expects the foe to switch out when it is stuck (the same test this AI uses for itself): then the move is also judged on the likely switch-in */
  let M = null;
  if (AIV[s] & 256 && D.hp > 0) { let bv = -1e9; for (const m of usable(D)) bv = Math.max(bv, score(D, A, m)); const to = stuckSw(1 - s, D, [A], bv); if (to >= 0) M = B.sides[1 - s].mons[to]; }
  const o = usable(A).map(mv => { const r = score(A, D, mv), r2 = M ? (mv.c ? score(A, M, mv) : r) : r, q = M ? r * .4 + r2 * .6 : r; return {mv, r, v:q + RNG() * 8}; }).sort((a, b) => b.v - a.v);
  if (polOn(s) && D.hp > 0) { const c = polPick(s, A, o.map(x => ({mv:x.mv, tg:D, v:x.r})), null); if (c) return c.sw != null ? {type:'switch', to:c.sw, vs:4} : {type:'move', mv:c.mv}; }
  if (AIV[s] & 64) { const to = stuckSw(s, A, [D], Math.max(...o.map(x => x.r))); if (to >= 0) return {type:'switch', to, vs:1}; }
  if (AIV[s] & 512) { const to = dangerSw(s, A, D, o[0].mv); if (to >= 0) return {type:'switch', to, vs:2}; }
  return {type:'move', mv:o[0].mv};
}
/* switch out when nothing this Pokémon can do is worth a turn (its attacks barely scratch the foe, no useful status move) and a
   benched one clearly does better. Like the games' trainer AI, which switches a Pokémon that can't hurt its foe.
   At most 4 such switches per side per battle, and a Pokémon brought in this way stays in for two turns, so two stuck Pokémon can't ping-pong. */
const vswMark = (s, to, m, vk) => { const sd = B.sides[s]; sd.vsw = (sd.vsw || 0) + 1; if (sd.mons[to]) sd.mons[to].vin = B.turn;
  /* kept for the battle review: when the opponent switched out a Pokémon that could barely hurt yours */
  if (!B.quiet && s === 1 && m && sd.mons[to]) { const o = multi() ? adjFoes(m)[0] : act(0); if (o) (B.vswL = B.vswL || []).push([B.turn, N(m), N(sd.mons[to]), N(o), vk || 1]); } };
function stuckSw(s, A, foes, bestV, taken, slot) {
  const sd = B.sides[s]; foes = foes.filter(D => D && D.hp > 0);
  if (!foes.length || bestV >= 12 || (sd.vsw || 0) >= 4 || (A.vin && B.turn - A.vin < 3) || trapped(A) || A.rech || A.chg) return -1;
  const hurt = m => foes.reduce((t, D) => t + bestEst(m, D).avg / D.max, 0) / foes.length;
  if (hurt(A) >= .12) return -1;
  /* a wall wearing the foe down with poison, a burn, Leech Seed or Curse while taking little: staying in is the plan */
  const heal = usable(A).some(m => !m.c && (fx(m)[13] === 3 || m.k === 'rest'));
  if (foes.some(D => (['tox', 'psn', 'brn'].includes(D.s) || D.seed || D.curse) && bestEst(D, A).avg / A.max < (heal ? .45 : .3))) return -1;
  const sc = m => foes.reduce((t, D) => t + swScore(m, D), 0) / foes.length, base = sc(A);
  let best = -1, bv = -1e9;
  for (const i of bench(s, slot)) { if (taken && taken.has(i)) continue; const m = sd.mons[i], v = sc(m); if (v > bv && hurt(m) >= .25) { bv = v; best = i; } }
  if (best < 0 || bv - base < 30) return -1;
  return best;
}
/* singles: switch out of a sure knock-out. The foe moves first and knocks this Pokémon out for sure whatever it does, and a benched one
   takes the foe's best hit well (under half its HP) and hits back or outspeeds it: switching saves a Pokémon for later.
   Not when its own move would knock the foe out first (priority) or it is the last one able to fight. Shares the 4-switch limit. */
let DSW = {take:.5, hit:.3, hp:.6};
function dangerSw(s, A, D, mv) {
  const sd = B.sides[s];
  if (!D || D.hp <= 0 || (sd.vsw || 0) >= 4 || (A.vin && B.turn - A.vin < 2) || trapped(A) || A.rech || A.chg) return -1;
  if (A.hp / A.max < DSW.hp || faster(A, D)) return -1; { const e = bestEst(D, A); if ((DSW.avg ? e.avg : e.min) < A.hp) return -1; }
  if (mv && mv.c && prio(A, mv) > 0 && est(A, D, mv).min >= D.hp) return -1;
  let best = -1, bv = -1e9;
  for (const i of bench(s)) { const m = sd.mons[i], tk = bestEst(D, m).max / m.hp; if (tk >= DSW.take) continue;
    const off = bestEst(m, D).avg / D.max; if (off < DSW.hit && !(faster(m, D) && bestEst(m, D).min >= D.hp)) continue;
    const v = swScore(m, D) - tk * 60; if (v > bv) { bv = v; best = i; } }
  if (DSW.log && best >= 0) DSW.log.push([B.turn, A.n, Math.round(A.hp / A.max * 100), D.n, Math.round(D.hp / D.max * 100), sd.mons[best].n, Math.round(bestEst(D, sd.mons[best]).max / sd.mons[best].hp * 100), A.b.join(''), D.b.join('')]);
  return best;
}
/* doubles / triples: one action per active slot, with a target */
/* will this foe most likely Protect this turn? (the same judgement our side uses: a faster foe could knock it out) - then aim at its partner */
let WPC = null;
function willProt(D, A) {
  if (!WPC || WPC.t !== B.turn || WPC.b !== B) WPC = {t:B.turn, b:B, m:new Map()};
  if (WPC.m.has(D)) return WPC.m.get(D);
  let r = false;
  if (!D.protN && D.hp > 0) { const pm = usable(D).find(x => PROT.has(x.k)); if (pm) { const keep = AIV[D.side]; AIV[D.side] = AIV[A.side]; try { r = score(D, A, pm) >= 60; } finally { AIV[D.side] = keep; } } }
  WPC.m.set(D, r); return r;
}
function chooseAIm(s, all) {
  const sd = B.sides[s], out = [], planned = new Map();
  sd.act.forEach((i, slot) => {
    const A = sd.mons[i]; if (!A || A.hp <= 0 || A.cmd) { out.push(null); return; }
    const foes = adjFoes(A), al = allies(A);
    if (A.rech || A.chg) { out.push({type:'move', mv:A.mv.find(x => x.k === A.chg) || A.lastMv || A.mv[0], tg:foes[0] || null}); return; }
    let best = null; const pol = polOn(s) && foes.length ? [] : null;
    const consider = (mv, tg, v) => { if (all) (all[slot] = all[slot] || []).push({mv, tg, v}); if (pol) pol.push({mv, tg, v}); v += RNG() * 8; if (!best || v > best.v) best = {mv, tg, v}; };
    const foeSpread = field(1 - s).some(m => m.mv.some(spreadMv));
    for (const mv of usable(A)) {
      const k = mv.k;
      if (!foes.length) { consider(mv, null, mv.c ? -50 : 0); continue; }
      if (k === 'helpinghand') { let v = al.some(x => x.mv.some(y => y.c)) ? 16 : -40; if (AIV[s] & 16 && v > 0) { const mine = foes.some(D => usable(A).some(y => y.c && est(A, D, y).max >= D.hp)); if (!mine && al.some(x => foes.some(D => usable(x).some(y => { if (!y.c) return false; const e = est(x, D, y); return e.max < D.hp && e.avg * 1.5 >= D.hp; })))) v = 44 + AIK.hh; } consider(mv, null, v); continue; }
      if (k === 'followme' || k === 'ragepowder') { consider(mv, null, al.length ? (al.some(x => x.hp / x.max < .5 || x.mv.some(y => !y.c && fx(y)[11])) ? 28 : 10) : -40); continue; }
      if (k === 'instruct') { const o = al.find(x => !x.cmd && x.mv.some(y => y.c)); consider(mv, null, o ? (faster(o, A) ? 24 : 8) : -45); continue; }
      if (k === 'healpulse') { const o = al.sort((x, y) => x.hp / x.max - y.hp / y.max)[0], h = o ? o.hp / o.max : 1; consider(mv, null, o ? (h < .35 ? 48 : h < .6 ? 34 : h < .8 ? 8 : -45) : -50); continue; }
      if (k === 'lifedew' || k === 'junglehealing') { const m = [A, ...al].reduce((t, o) => t + Math.min(.25, 1 - o.hp / o.max) + (k !== 'lifedew' && o.s ? .15 : 0), 0); consider(mv, null, m > .2 ? m * 85 : -50); continue; }
      if (k === 'decorate' || k === 'aromaticmist') { const o = al[0]; consider(mv, null, o ? k === 'decorate' ? (o.mv.some(x => x.c) && o.b[1] + o.b[3] < 4 ? 32 : -30) : (o.b[4] < 2 ? 6 : -40) : -50); continue; }
      if (k === 'dragoncheer') { consider(mv, null, al.some(o => !o.fe && !o.dc && o.mv.some(x => x.c)) ? (al.some(o => has(o, 'Dragon')) ? 20 : 9) : -50); continue; }
      if (k === 'afteryou') { const o = al[0]; consider(mv, null, o && o.mv.some(x => x.c) && faster(A, o) ? foes.filter(D => faster(D, o) && faster(A, D)).length * 17 - 4 : -45); continue; }
      if (k === 'allyswitch') { const o = al[0], hit = m => Math.max(0, ...foes.map(D => bestEst(D, m).max / m.hp)); consider(mv, null, o && !A.protN && !o.cmd && hit(A) >= .8 && hit(o) < .5 ? 30 : -45); continue; }
      if (k === 'skillswap') { const o = al[0]; if (o && ['truant', 'slowstart', 'defeatist', 'klutz', 'stall'].includes(o.ab) && !NOAB.has(A.ab)) { consider(mv, o, 46); continue; } }
      if (k === 'quash') { for (const D of foes) consider(mv, D, foes.length > 1 && faster(A, D) ? 8 : -45); continue; }
      if (k === 'wideguard') { consider(mv, null, foeSpread && !sd.wg ? 30 : -30); continue; }
      if (k === 'quickguard') { consider(mv, null, field(1 - s).some(m => m.mv.some(y => y.c && fx(y)[0] > 0)) && !sd.qg ? 22 : -30); continue; }
      if (spreadMv(mv)) {
        const tg = SPRA.has(k) ? foes.concat(al) : foes, sp = tg.length > 1 && !EK.spread ? .75 : 1;
        let v = 0; for (const D of foes) v += score(A, D, mv) * (mv.c ? sp : 1);
        if (SPRA.has(k) && mv.c) for (const F of al) { const e = est(A, F, mv); v -= Math.min(e.avg * sp, F.hp) / F.max * 130; }
        consider(mv, foes[0], v); continue;
      }
      if (mv.c || targetsFoe(mv)) { for (const D of foes) { let v = score(A, D, mv); if (mv.c && (planned.get(D) || 0) >= D.hp) v *= .35; if (AIV[s] & 32 && foes.length > 1 && !NOPROT.has(k) && willProt(D, A)) v *= .4; consider(mv, D, v); } continue; }
      consider(mv, foes[0], score(A, foes[0], mv));
    }
    if (pol) { const j = out.findIndex(Boolean), q = out[j]; PMATE = q ? {m:sd.mons[sd.act[j]], mv:q.mv, tg:q.tg, sw:q.type === 'switch' ? q.to : null} : null; let c; try { c = polPick(s, A, pol, sd.own ? A.own || 0 : null, new Set(out.filter(a => a && a.type === 'switch').map(a => a.to))); } finally { PMATE = null; } if (c && c.sw != null) { out.push({type:'switch', to:c.sw, vs:4}); return; } if (c) best = c; }
    else if (AIV[s] & 64) { const tk = new Set(out.filter(a => a && a.type === 'switch').map(a => a.to)); const to = stuckSw(s, A, foes, best.v - 4, tk, sd.own ? A.own || 0 : null); if (to >= 0) { out.push({type:'switch', to, vs:1}); return; } }
    if (best.mv.c && best.tg && !spreadMv(best.mv)) planned.set(best.tg, (planned.get(best.tg) || 0) + est(A, best.tg, best.mv).avg);
    out.push({type:'move', mv:best.mv, tg:best.tg});
  });
  return out;
}
/* ---------- the network that knows how people play ----------
   Learned from thousands of public Pokémon Showdown battles (tools/champions/people): given the situation and one possible choice in 81 numbers (singles 70; 20 of them about the field, 11 about the partner)
   (damage, speed, who threatens whom, HP, Protect, switching ...) it says how likely a good player takes it. The numbers don't depend on the game,
   so it works in every guide. It runs in the page, offline. */
const NETB = {"d":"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","s":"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","bd":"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","ms":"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"};
/* the smaller networks from before: just as good for the play-outs of planning, and a third faster */
const NETQ = {"d":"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","s":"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","bd":"awAyAbQAlf6UANgAVv90AFsAdACq/9UADAASAGT/UwAiAFf/jP/2/8EAbABBAXoADf69/p8Adv9OALX/sgFo/93/8wDn/xgAUP9DAE8Anf8j/33/ov92/2cAQwD//7X//v9SAL//g//UAGYApQC1/x0BOgCo/x4AzAD2/+P+Cf/Z/yf/mv/j/8j+nP5SAVb/Z//HAL8A+gBG/hcAhf8gACYA5AB//87/q/5sAI7/TACIAHgBGgEt/j//if+vAFf/3P88AHj+BwDy/lEBsf56AGAAef86/3D/AwG6/8r/Pv/p/9kABgFnAOj/EQBC/zcBsQHz/3AALwDiAmsAn/55/2QAB//z/zIAOQAc/2cAd/9x/wv/CgHP/40Ac/9BAFT/DwEG/wgC3gAg/zAAmQDV/07/yACz/pwASP6UAOD8VP4iAYAALv+KANsBoAEDAQD/wf3s/38AdwGd/3H/E/4RACT+fP+v/5AAJQAR/wsAYgIVAIz/L/+X/9z/6P6V//AA2QBY/Vb+df+TAQ8Bkf+1/t//+QB7AOoAvv8ZAH7/qQHb/ub/8v8C/83/Df9mAIj/oP+GAL//HQDs/2MAxv8JAB8AGP9n/+//jv81AOX/KABx/zz+cwCEAC7/LQAk/1H/0/9O/yIBov4OAUH/rP5CAEv/KwB1/2oAsf8YAD0AXf8Z/7IAqwA/AMP+BgDX/2z/xP+X/7T/KQADAXQAWf9PAAj/oQDO/7//WQARAN3//f+8AC8ADgAaAFD/TwAjAdv+kf9VAAQAkgCS/w8Bu//6/w0AbACYAXL/vwCP/wMA6P9rANL/mQBwAHv/3wBg/0IA2P9AAM7/wP+c/p0ANv+hAJ/+xgD0/1AA3v8SAOj/rP/U/rwAGgFsAB//FP8hAez+GQBeAGn+7P9L/ygAhP/b/zoArwB1APj/pABDAJ3/Rf/g/0//RwHI/6//1f62AJX/nQAlAN3+8/4vAIAA9QBx/7kAGgCmAQn/Ov9NAUv/Kf7pAH8AD//W/9T/KQJIAJEAof6lAHkAAQEqAVL/TwCsACIAy//W/mT+ef9wALv/kQD5/uz+pP+mAcr+HwENAVUAcwGI/4n+MAE1/zX/Y/9sAPP/7/8QABwBpwAuATL/hgDB/6H+oQHK/gP/Y/9GAlf+cwEVABf/uf96/8kAnv4HAKT/DwCOATgB0AExAMT/Sv8NAVgA5v8nACUAggArAK8A7wDAAVb/zf+Y/5z/igHwAAkA6v+S/+X+AgClAJ7/b/+qAPP/1f47//T/agAjAD0BJwCQAH8A0v8YAZIAQAALAEMAfv7J/zkB0wAHACEAEwAu/xYAmwDE/ggAx/9q/1IAhADQ/ykAJwC4AGr/2P8+/p0BGACgACkAngBlADwA2wBHAJT/Wv58ARcBXf4HAeT/Of9QAMH/bv9IAA4BC//LAAEAMgA8AKUAHQCx/wf/CABM/loBnf6P/87/nv8DAHYDAf8F/pcA1wAVAC8Ar/4h/ugANAB4APYACACd/4z/awIiAxD9RQEJAaEBAP97AhT+CwBP/8f/OAA7AD7/RQDXAMX/rACa/+n/8/4XAZ3+OgDd/y//tP8f/7T/KQDu/9f+K/8HAE8Bt/4pAB4ARgAiAAkAxf5QAeD/gf9k/hoAggD9/2sAEQDd//L/OAAPAI7/XwD8/4oARgH4AB4Ae//3/2L+lf9J/8/+v/4yAVv/LwHFAeP/1P9qAIwAFP7V/rT+VP/eAa3/df8VAIb/qf/p/5P+rv8cAF/+dP/Y/uz/i/+A/gT/sADM/7IACwAW/r7/xf48APcAIQDQ/y4A9P+uABf/EQGL/24Bxf7l/+z/Wv/0/5v90f7mACgAYQH6AFIB3/10/9D+0v1dAKIA0/xK/nkB2ABZ/q7+z/8/AVP/VQCoADgBTgAp/7n9eP/AAfz/6P8cAfL/wADm/nr/Dv4cAC8A6wB+Abj+yQDo/nL9AQGIALb/tQHe/1f/4v/L/8/+JwDY/x4CcgAuAN0BEgARAdD/of/P/ir/iAAc/e3/R/7y/kf/igCL/6sAsABcAJYAvP9D//UA6wDm/4j+9v/s/lT/8v7+/3X+sv/GAJQAdQD2/t79u/3uAOj/kAE1/7n/v/6dAO8AH/8KAEP/3QAu/0z/OQAz/0n/ogBCACgAo//K/30Bjf83AHX/GgGiAFAA4f69/+3/CAA5/w0ALwCJ/7EAM/8/AOcAWQGTADr/bP97Adv/u/4H/oMAVf+f/1z//v+0ACwAvgDwAB4CUgBg/i8Ao/6WAM7/1P+KAPQASf8e/xUBpf+6/1wBjP8SAo3/8wDi/5wAyAAHAOEA2gBH/5f/tP/S/xoBGv/8/0AAwQAAADL/PAB5/xYASgFnAAUA0//BAHkAzP9u/+sAggIZAEv/J/2M/yEA0f/YAC37LAEMATT/yf+9/37/xADD//YBq/+y+t3+rAGB/BMAUP81Ab7/SP5VAPf9lwBpABAAVQCY/1D/XwAkAMv+8v3s/xkApgBXATgAv/4sAr7/UP9iAWIAdv8jAKwBoQCmAAT/Yf9mABMAQgHG/+X/FAD9/tT/3gB+AMwBzv8QAQD/rP6vAEv/4v2K/z/+fv8X/iYBEgA7/nD/1wKw/ab+Lv9//7sAQQGxAEgCY/+1/eABaQK5APX+OQAz/3gAQv0SAYP/Zv/F/4MAQgCAAZP+aP+PASP/gP/9ADL/agD4/0X+p/9f/ZT/ewD2AIT/lgK4/zL/iwAg/zv9NQDfALcARwEUAID/TwLpAL//NQGGAQj/B/+L/z4AVf4B/6H+FQDXAD/+V/7MAH/9Gv7t/x7/3wCNADv7T/4eAIgAOQBu/1YA5wB8ADgB4AEPAG8Buf81AGwA6v0bAAr+UgBMAIkAdP+T/4//n/95/oL/WgDOAAcAPQHD/yP/xQB3/xT/Hf9ZAIv+LwC5AKAAnv8JAAAB1v7p/9f/dgK7/wMA1/+1AIYBywFc/6AAIwGjAN3/8v/Y/ncB2/+lAOoBcQCL/3QCHv/JAlsCzwC1/gT9q/1VASL/pgACAOwBTP1u/iQBqQGg+53/WwBXASf/yAGK/nsBp/36AN//Hv+L/mwBW/03AbH/nf6o/tb+LQG3/gwApP1ZAlj+yQB/AHf/YwFqARX+QwB+/7wAOwCZAIH/hP9kAIwAfwAYANz/3v1XAZz87P9g/0QAgACXAKcBVwHk/rj/9P2v/DYA9v/C/o8CE/+P/1IB6vy4/7oAhP4TAJgAIf6j/s//Lf/XAOAAxv1c/+IAyQBIAKkBtgA3/5D+3v6GAB0CrwAm/hABuQDb/2MAGwGB/3EALf+g/1IAjv8GAMj+z/+CAOgALP9uAPIAnv8PAJ8ASf/0ADUCJwAdAVAAgAGl/0f/8f/GAH3/JwEkABMAXQDf/+3+oAD2AJ0D9P0DACsBwQCD/yIByP+2/pT/Bv9R//X/ZADTAR4A9/8PALQBDAEzALX/NQEhAJMB7QAcAKn/iACd/5kA2/8MAq7+dv/+/28A/gCK/9T/AP54AkIAWQD8AET/h/+CAIj/p/xF/0AAUwDv//T/SQESAFkBGP90/ov9yv0W/+gAmAABAXYAAwLP/9n/XP9ZAP7+HAFMAF0Bof8MAMQAhgAB/2gAXgCx/38AQABbAQgAiQHg/8/+TgAvAIr/i/8oAN0AuQC5AGIAmABTAA4AaP/h/oz++//8/i3/JQC8/4UAPAAPAKD/DgGV/rz/tv9E/2f/Jf9E/3oA9wF8/sAAiQCdAT8ArwBn/TcAUgBSA1f+AABQALr+gwFSAVYArAC0/iD/PgHH/i39e/0AAGoA1P4J/vcBZP8RAQz+p/8NAHn9rv9x/tf/wALh/1T+Nv9c/wUAVAFz/24AMAEF/ocAOgKB//kBJf4BAXf9LgAdAVP+4QAcArsBOgBO/S0AbgCL/8z9egDcAPcAlP0uApD9zP9h/rv9n/+1/2X/HP4l/17+h/6EABH/AwEM/10AqQCm/sL+3AClARwB9wA3AK0A5ADA/tT/RABX/0QBkQJxAI3/9f7zAMIA7wAAApP/dgIPAYcATgINAUj/vQBXApYAP//k/joBXgFD/xUA4v6h/V8AFQG1/swA5wBJAe3/Mv/T/m//vP7z/gYCwQCHAfb+7P4bAK4BKwGtAB791gI6A3sCEv+a/9UA2wB3/zYA5ACO/8f+xwA5As7/ev7vAdz98P9fAej8UwDhAHv/gAALAsMAaP0a//X+QwC7AD8AkgFR/9L/sf5hAYP/tf8MAIwAuf4A/2ECwQDP/of/HwAnAI8AcwCY/+D/gQDA/wAAEwA5AKT/aQCeADIAw//c/xoAkf8nACoAwACkAEAAsf8oADUAwwDI/yQAif8OAEMAcgBj/x7+rv4rAHD/aP7zANoBKgFkAVQBI//B/cH9J/88/lYBZALK/z4BCv8WAIj9+QAJAiQB9//6ASkBk//8AYn+eQGI/y0AzP+p/5X+0P4P/mj9+P4b/9QAzv6dAMsAdgANA1UBWgLX/1j/Hv9v/Wb93/4ZACwA2f/SAEQADADQACgA5/+i/7X++/69ALoCIgEoAFsCGAGN/wz/9v4GANkArAAwAXoBdQLhAHwAMAAXARD+uv9o/4n+bgEiAV//7fugAC8B8AH8/zX+A/yh/XIAtQK1/vj+WQNwAyECXv8lAIH9jwDHADD9sv0QAZ4BhwFzAAoAPwD8ADz/DABCAb0Al/2v/kwAp/71ACgC5/9Q/4/+hf2xAO/9dgDH/hD9oQGr/hz+rf4j//7+igAZ/wj+tf+x/6YAXP7y/33/PAAm/jMA7/+nAd8APP+G/hsBkP4jAWH+4QGmAOIBdgGxAOP9bwLiAPv+xQHjAxn+XgC5/18CNv/7ANv+awC6AHH+BQA6/rD/Q/6a/3kAwAGtAHkBiP9YAFEA0f4s/6v+Bv7Z/qYBSP9AAeAB4f8q/SIAGgF6AIf+8P+z/bgBeQEeAjD/mf9+AkUChADH/48AyP4Z/7MAnv4aAOX/nwF8Abz/Nf/zAM8AM//j/+YAxP9g/hkAHP5V/7j+3v9cAr4AJAFkAS7/SACB/6f/8fwuAl4DSwHh/9L++//c/pX+OP/x/rz/sf9S/U//+PzfAPUCl//ZAoUB7gJAAW7+7f6n/kL+xP8PASj/ZgGy/v/+7Pw7AH0AJP8PAVL/a/9eAUAD0AHWAZH+5v40AJb/fP+u/9v/XABjAMj/QAHr/nz+fwDn/lr/fwDTAaIB+gE7/8v+LP4n/p8Azv/k/aoBlAIRAPMAawO9/5z+3vw9/l3/KgJ6AbABIf6S/o8EAwApAKL+rP+X/jUB6gDtAJ0C//8YACz/jP90ASb+g/9gAV0AEgCaAWgCTP+E//D+jAA/AOEBJABTAH3+xwEIAZEAoP+//9r+kAFG/1r/mP4h/xb/7AELAdf/6Px3AUr/TgCJ/6AASgDO/gQBKwDp/yoBR/7K/lD+nv4AAjIAHAAdAnMBsgG9/wMBrwK4/87/l//m/6IA9QHU/zz+Uf82AAYCHAEX/ygCZAF1AM7/UQBk/+P/+gHL/jYAUv+w/RYA2/7HACkAKgDhAE4BoQGyAVoBfwAaAM3/xf/y/1f+WgADAQb/5gCcAJn+lAFeAQkB6/8c/Sz+4P6o/zQAjAH4/TH/CgFVAgD+uQDRAHT/Gv+c/mL/iP8eArv+uwDS/0IB7/3q/dMAA/8kAFUAdQHHANoAGv/VAJIArf9M/YT/9f4ZAkoBGgGWAMz/iACrAGsA7//3AOX/FgC4/+3/uv+VAtr/VwDiAG8A/gEx/uD9g/7+/eD96wH6AYkBMAIGAvcAKP3f/Uj+O/6N/w==","ms":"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"};
const netOf = (b, D) => { if (!b) return null; const t = atob(b), n = t.length / 2, v = new Float64Array(n); for (let i = 0; i < n; i++) { const x = t.charCodeAt(2 * i) | t.charCodeAt(2 * i + 1) << 8; v[i] = (x > 32767 ? x - 65536 : x) / 1000; } let p = 0; return {w:(D || [t.length / 2 - 577, 32, 512, 16, 16, 1]).map(k => v.slice(p, p += k))}; };
/* only for teams built around the field, see fldPlan: w = weather, t = Trick Room, p = Psychic Terrain, bw/bt/bp = against a game's own trainers */
const NETX = {"w":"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","t":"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","p":"LQC0AHIARv/cAJYAaP/SAKIAngBmAMoAr/+g/xAApgBi/xsA//9vAM3/qP8SAWEAW/5s/8z/cgATACcAjwHx/oD//QDm/yAAgQDK/5oA8AGi/4D//P9nAEkAvf9tACMBU/9jANkAOABoAMMA1wCS/ywBSwBN/3wA5f9AAHr/0f6s//z/4P4VACUAbQBaANX/rv8jAaT/CgGIACMAAgAYADcAg/9x//n/jwBmAa//fv/9/6b/XQBPAGEAJ/+oAAn/HQDc/+v/gABLAIkAHAAEATQBggDp/wL/NQGu/yIArwCD/zwAkADc/4n/awEDANz/NAIiAE3/sgCcAPT+zv8DAOH/Xv8OAMcAHwH5AFEA5gAQADX/rP9TAAsBVwDc/1MBlv9b/v8APAGuALX/+gCC/rL7eP+z//7/6f+r/xH/cwFSAMUAlP+J/6YBif90AWMAGf5yAAf/9f8k/2f/Pv6kAGH/V/5ZAWUCWP/X/2T/QQLQAGH/XP7sAOz94gCp/7IA1QBZ/yoAF/9nAQQAVAAJAAH/BAHa/gYAqv4DAJL+GgGm/9r+VwEl/5b/w/8QAMT+3P9e/8D+fwAV/wMAPwFGAK7/sv+x/0cAgP/x/s4A/P/I/4b+0AABAGf/1/9f/z4AKf8JAJ8A4v5RAeD+Rv6DAPP/AQC8/+8A4f98/xcAPwBM/6IA1v/Q/2f/of9i/9b+d/9s/wsAlP8jAf3+1v/LAJj/bwGt/44AagCG/6T+qQCc/wwABgBsAAIAYwDx/2IAsf/8/wYA+QCQAJsA4/9+AHgADgHyAAEAOQCmAdD/mP/I/4r/WQBAALcA2wAcAIL/Cv8RADEAegCa/6EAlf/5AGP+5f86AD0AaQHK/+L+UgCr/3EAnQDT/37/6v/1/yAAkgFOAML/ygE9AL8AG/9O/+D/ygDQ//7/sv+vAGkAlQBs/rj/RwHTABwAQgBp/7L/+wDB/5AABQCFAF0COQCe/rX+1f56/6T+SQB+AHf+sv5z/1AA8/8IAF4BQwBX/6gAtf8ZAGn/VAB2AEAA8f+B/0cAlABZAPP+MAAbAdv/fwCAAA4A4v7nAbn/RgD+ANz/dQAHALr++gC3/zQBpf8GAXIA8/8rAKwAqAA/AJr/UADcABMAawCt/oEAFgDFAcAADgI4AIwA0f85AbIAWv7T/xoAXgBDALAB4ACI/5X+Mv8tAKoAcABKANL+GQCA/xsAX//QABEAjv9fAbcAPgGK/3n/vf+j/9T//f9RAKT/Wv+S/7j/NgDkAOMArACKAGv/+P9QAKkAmf87AQEA3wBJAF8Av//k/xwARv9u/rn/PwCG/y4ArgA/AM0AMgDj/uoAUgCb//T/mACz/67//f/r//b/s/87ACkALAEd/wYA/QDPAI7/owBUAKkA3f7EAIEBk/40/0r/i//j/v7/Gv9pARcAn/9VAGMAlP8XAB8AL//nAE7/dP/s/+r86P9IANH8QgGy/iYCQgC8AO7/j//9AIwAMgQPAFr+NgHFABoAogI7Ajb/wwB2AWkAQgBz/kH+hv/z/woA8/8BAHj/QAAgAG0Ax/+b/+P/zv6x/zX/mQCc/1wAMv+u/vD+Wf9+/2b/FADk//gA5v9W/xAC0wGH/zT/y/92AHQAdf9d/1j/zv8TAC8Arf+J/yAB0QBq/9n+UP/R/x0AkQCa/9v+h/+XAKD+UwBiALcAowBuAMUAMwBPAaX/JgDmAEYA5P7e/yX9zf8qALj/Yv9f/lwAQQB7ABX+jgCe/rn/ef8F/2//gP/q/rT/NwAlAOj/nwB9/u8A8f1g/jgB9f/l/wUAPQAwAO//MgD+/poABABRASUAmQAoALz/1/5sAaEA9v99/1MA3f++/6D+mf5d/6b/5/4j/aIAFwHg/XD/cf6YAbQA2gFpAE4AEgBiADD/zgDBANUA+v94AUz/5ADS/9n/YwAj/6v/xQC9/y4AqwD7/wP++wDiAez+fQHzAIj+FQCR/rn9zQH5AVQC6/8n/5n+AwGJ/jD/qAFY/v7+SwEeAFwAqP8a/6gASQBgAO/95P+NAWkBjv85/v8A4wDt/2r+twDx/QsA7f67/9X+Yf+GAQoAwQAc/xsAzP1YARQAQQFL/4H/EgC5AFUAMP+y/on/egHd/3H/f/4L/7b/fgA9AHEAdv1nARwBX//F/9L+JAD5ADMAbf5oAQH+NgDH/4AACv9S/7gAFAB0/xEBh//7/04A6/63AYoBkv9w/6L/PP8XAL7/Jf3GAO0ARwArAD0A7AAA/ycAo/9yAFT/wQCM/6n/EQFXAIMA2wFNAGMACwAR/zUBgAGGAYz/uAB7AOwASgHG/37/Ef9BABMAPADv/2L+eAAIAIz/pQGGAJb/YAHp/2UAB/9NACQA+/+E/4wAMQFoABwAxvnJAfr/7f79AFIBzQAzALX/qv/z/SEAswCv/9IA5AAA/iIA+gDc/fv8uP+5AGYA6v5hAA8AeP/GAXUAoQAS/7v/EQBhAC0AvAAg/4j/+AA4ASgAQv8nAW4Apf/F/t7/lf8p/wcAjADr/9b/IP/p/7H/FgFZ/8UA5gFl/5MAWgF6/kQBbQBd/4cAQQHU/vQAvv+e/4/+cf7e/A8BLwET/wkAHQI7/iv/jP51ABYB4gFdASoA7gDW/c4Bs/9s/Vf/ZQCw//r/Af8IAPf+7wAJAGgBOwBRASj+sf4fARz++/6mAC8A4AAn/0X+s/5A/rr+XgA3AOj/bAGx/6QAFgBKAGb9FAEOAa//NwEE/3f+iAFe/97+tP6xAVYAFwGm/lkAIP5m/xn+HgDJAHMBEP+HAI78TgBs/xMAKAGb/wQAMQDZAQIBV/+PADQAqP/j/9H/rgCv/sr/KP/T/xwBhf+S/zn/wv+m/33/Jf9nAUf/FQDC/uz/dQDDAFUA/P/j/4D/1wBO/nj+EgHcATP+cf8wAcv/MgDS/+kAtwAT/9n+EAGr/5sAlP/r/z0AYwKLAB4AlgBWAaD+xwEdAaT/MAB7ATYBP/6z/ykB7AEjAwoBQ//+ApAB4v9yAJYAKQK6/3cAogDr/JIDCAMr/m//RwDn/yQAtgDj/+kA1ACq/7ABGv9f+T8Bm/+Z/4v/L/8Q/uv+LwDZ/RwBOwDyAeb/jwEqAmABnP4EA7T+sgBoAY8Avv97AIT/ogBrAUn/VgBk/SAAx/tsAN77Fv5mACD/sf7z/1H+nwBT/pX/lv/S+tIAqwALAAIAMP+E/qIAawEkAF8AO/72/+//XwAlAP79hf5XAIEAd/+w/0L/QQAcAd4ACAAq/87/IgBvANkAZAFCAPz/w/9u/un/XwC5/1L/nQHA/2YA+f/QAB4AIgDD/wMARgDD/54AZgB+AOwALwDt/xgCXQDFACQBQAF7AKf+Lv4gAIoAuf/zAPQA6P8lACcA4wAHAQ8CyP6fANgAWAD3AJIBYwBz/zX/m//z//sA5gCLARcArABH/3QBnACb/0n8n/91AJUANgCBAGX/XADh/18A4/8UAi7/iQBj/5wA8gBkAcv/Y/+YAjUAgP+p/xwA0f9LAMX/Ef95/8L/DgAN/jYA0/+TACMAlf4BAKT/ff9m//4AUABgAVAAc/9OAPP+gP/J/3H/jACtAJcAIf+k/ygAMABG/9kA4P8VAAYAwv4MAHABpQBKAcf+DgFUAKAAJP8QAH4BXf9XAcL/1/+nAIX/w/+z/p3+YQDq/9H+v//j/oAA9gDLAJ//7gAh/1T99f6+/83+zv70/kf/s/9c/4//yQBQAYT/AgFt/zwAef+IAG3+ngGdADf/owBOAKn/awACALABbv/lAIf/aQCF/2AAhADV/oP+AgA1/1L9wfzf/rv9vwDF/xIAfv0o/SsAtv1//gkDj/+6/67/Ov8D/zsBvv/I/10A1gCwALb/ff9FA80C4QCF/+sDWgIaAdH+gP5pAFL+1wAtAK3/uwC9/yj+8QAFARQASgCXAbn+s/+E/54BFwBzAaUANwDdAE0ArgCPAPH/cQAOAW7//QBq/6z/GwEF/+D+qQDh/9cBZQEyAGP/4P64/1r+VwKm/30AJQEQArf/0/9sAFMAqP/y/icAUP9LANoA+v/K/s8B3P49/yP/JACK/poAWgCzATD/Vv1R/8L/zfydAZj/q/zNACb/v/8IAZMAoAI8AbL9UACGAXsAAAD5/tUAxAEQAPL8XgBR/Zf/U/5zA+P+jgDF/vz+2v/R/5n9LQCY/0//nP9IABn9Bf8QAPT/FgEwAv//UQH+/yv+1P/mAJf/4wD7/6D/nQCZ/3IBOADz/2r/YAKi/toA/P+BAMAAM//X/s0AjgDt/9kAa/8tAJ//rgCKAKT/ugHyAPH/Nf+Q/+z/CQGCAHv/QwAM/98AHQGA/zP/qwBNAO7/VP+PAfH9nf+9/x8A0/+DAVr/lAGZ/0f/zgAgADIBOABZ//v+of8cAPn+Cv+w/xQB7P8QAND+pwAEAP7+tP+u//P/HP7s/y8APwF0/3oADQEV/+n/wQC2/7T/LQC2/xAAyQAuATUAtv+8ALQA2P7F/9D/7v9YAbn/0v+q/3n/MP/K//n+ff80/0X/JQHnAEoAGgCtADcAFP9I//n/mf+0/0YAagCR//b/WQFqAd7/TQADAOsA5P9nAAIB7f7P//f/4ADk/vYCkABn/1v/CADM/zIB9/9JAbT/Av+vAAP+IAAx/nz+Bv/MAun+Xv1m//oAXgCM/+f/lQEi/SQBwgDxABMDbgB5AQP/ogGzAN4Buf///qsAiQDZ/bD97/70/t3/PgGiAsr+ygCc/rP+VgIlAqD+jwFOANX/PgCd/xYARP9H/0sA7QCO/23/MwBF/8oAf/9MANAAN//q/xn/BAAq/ywBCAEfAFT/ZgDdADUA2ACF/1UAYwApATcBn/9D//sATAA+AIQApADU/nr/n//+/+kAKwCjAKj/FQHV//v/HACZ/i4Amv4kAqf/8f/9AIT+6/4h/gMBRAAI/38AWgDV/lv9JwJv/4QBAABP/7L9Mf7P/zYCvwCg/5YBbgGvAIT+6P9z/b0DUgJNAqwCvP6T/+r+jAF/AAX+3gDw//4A/P9xAFABvv+MADcBCAJ0AB8BzQDNANAAbv8AAYkBPwCzABj/qP7a/yf//v9PAKP+EwAx/7wBLf8vAPz8XwCv/x8A6P+OAS8A3f7Q/tb/R/+a/7f/kwAeAWb/nwCv/woAx/6x/53+cgEAAOEAwgA0/3/+2QHF/zoASv9wAb7+KgFM/m3+bQAqAXj//v5v/3QAVgDF/uj9fwApAVz+SQFz/6r9of9y//wA7gLJ/fL+XQGK/wQBo/6y/27+2AD4AYMAy/5rAMH+hP1sAJ0AcP5h/toAbv5r/hoAWgEQ/5//PwEWAWv+ugCf/xD/MP9C/QgCfv+lAZgANAC8ADwA3P71AZwCuf/6AJr/VACwAYX/Uf71/9sAagKoAJv/OwCAAQYAzP2bAHMB4/4WAZD+CQCe/48Ar/0rAWL/cACD/zsBMwKUAGwABABd/6P/KgDM//z/J//EABUAoP90AVQA8f80AAUAqwD//s/7hf+cAKX/hQA4ADL/qP9jAAIBaQERAtEAHv/K/vz/E/8s/4EC4QH7AyH+NgA0Ac7+s/+QAD3+Vv3P/6YAlf0/++QBNQLOAWMAVQEb++gDNwK3AJj9kAK//mP8dP9KAC0Bv//JAEX+5gCi/qL/MP/U/1z+tQHa/+r+2v8TApP+c/8eAKIAD/+n/on9LwCT/loBTv9N/0sAp/4DAWUAhgDy/nf/F/4j/nYASgDQ/3AAFgBkAB4Bsf9EAG7/qwCw/9j/YgCX/63+uf8K/4X/O/+3ADAAV//B/ir/2wAaACv/LQFQAXv+TQGkANQAIf9pAGIA1v5d/2gA4wD7/Vj+YAHo/lf/Pf8m/u3+TgH1/7z+kv9Z/7X/Q/72/1L9Zf1CAXH+v/yZ/kQA1f88/tcAnABBAdMAIwCMAb4BDQESAj3+SQFXAn8Aff/yAPT+fwBP/zQBZgCGAawAWgA+AHP+QADx//r/GQFvAP//XwCi/9X/Wv+n/zMAw//Y/8//z/8pAIgAOAC5//L/4wAGACQB5QDS/+3/d/+M/3QAA/8SAKD9SgDKACf/AwD2/3oCfv+JAOv9PQDNAPwAOwJMABwAtf67AB8BIgGFAYj+AgE/AJX/Ov/d/pL+hf9rAHf+Gv+VAWsBHQA+Aav/FP7nAMD/cwAMAU0BTQPo/vz+NP50AF7+df8/AjABFgAv/mP+4QAQ/nkB1v10/sf+pv4jAIwCtP7NAGH7if9GAeL/6ADBAOoBRAApAyEA9wBR//D9tv+iAYQBp/8v/qX/NwEwABD/UAPU/6kBx/6G/u4ALQPmAoL+AwGB/iUAKQSLAVcAqP/7/2j/EAPJ/SYBZQH5AD8AfQIUAGUAdgHl/5v+HwL5/n8B/wBtAJr+pQB8AAX/Rf9e//cAqwDD/44AJgCL/2L/3f7d/aYAlgCY/jIBwAD8/2//I/+b/w8BCwFF/zwAs/6K/3kAbQCN/jYAVAB0/2oAxQAYADgAXv8OAK3/rf87/6n/2/5e/o0AAQGgAaH/1f8eAKb/cf7D/8H/ef9N/4r/gf5b/r4AxwH2/+f+JwGCAqYA6/6a/6X/5P+GABMAkwFD/3kAPgLv/1YArP4uAdX/O/9+/47+xgDM/+X8iwBOAFz/p//ZAMsAlP+b/z4A6wBDAG4BjADbAGMBc//GAGn/iQCoACX/UQCJ/13/bwDHAND/TwBuAdcBJQDE/moBjP9sAFQB2/+K/9oAWQGm/2gADv78/sEAj//uAPT/+P+wASIBrP9yAHYA9P+PAO3+JP++AJ8AxwEFAIT/wf7M/zUA3//o/zQArADGANYAmf93AvP9mADM+8T/9/8b/l8C+v/cAIsBfAEF//kBnQF7+0P/fACG/1oBOQFYAQkAHwA+AHUAjwCv/gb/9/80AD8AEQBPAFEAvP94AGoAcQBiAHUAIgC6/1oASQBb/0kAegCYAMz/0/9JAMT/AwCUAOf/tQDy/wUARQCe/5gC2P8RALr+Of8R/nb+WgCWABMA9f7M/zgB6v9OALoDe/28/GX+wgJcAMMCfv2o/PD80QKBAvUBVf7b/AMCyfwUANb/n//pAdEB+gFeAHr+0/+v/MsAGwB+AKP/9vy8/t39tv7V+xwCpgO6AVMAXQE1AXX+ev7XAb3+j/3W/mL8RQGKASABdwGU/gYASf9wAM8Baf8kAeH/IwER/7oBTv6EAOH/SgCX/x8AhAAdACcAWv9V/rAB4gD+/m4CA/woAV0CDQCaANf84v6S/qX+DAE6/g7+AP+u/RMCxAHWAIQC3//x/xUArAJS/mwB5v8zAmf9nAApAuD/VP/b/hz/qv/rAEcAogCQAIgBzf5iAEsA0/xZ/ZIARwCb/kMCIv53AN3+KgFt//EB0f+aAfH+mf4qAeT9MADy/6n/FQHw/bgAh//SAYMBa/8n/wMBfQAtACL+j/5LABkCof6K/wEACgEI/4b/Av39AZ4AVAHz/db+pv59/xUAeQHB/2gANQDb/oABEwHZAYn9hQCb/0P/egBV/uUBLv3n/joA2gCwAaQAXQEBAecAgv5fAKb/dv/s/bIBqP9E/SsAIwFu/6f/6f96/Qj+rf7q/jIA7gL9Asj+AAAM/6AB/AH5/2/9vP8I/44CswAm/yUA/f8LAMgB8v+C/47+7P8i/77/v/4lAi8BJgGUAhQDAf/GABb+4/3g/d0Cb/9M/j3+QQP4/icCewBz/kr+eQDr/UkAMQIaAQEBvv57/1gCOQEK/xz/XP7iAE//Mv6A/vMAJwKn/7P/9Ptx/ToARgKLAN3/zf9+AVv/mwA/AFr/6wBz/08AGP9BAMMCTv9UAMECXQKfAHD/JgCxASICWwCl/7QCawEWAT8AVQASAZcBLgE4ADMBr/4uALoAdgB5AwP96wCO/lgA7//3/hUBbAF//4AB+wG9ADn9KgC3AVwCTv9C/4P/LgCiACAArP69AeL/NP7fASP8GwDLAXr+qwDF/kz+wv5s//UAb/7QAL/+IQEjAVEA6AA6BD8DTwAhATIA3v41/kD/+wDN/0UB1QB7/oUB0ABRAqsBZf0Q/Sv+jQL1AAEB0AI5/nsANQHVAiwBaP6R/egAFf4JAe//tgDc/x4AcP6K/m0C8v43/b3+lv7a/uAAyv2YAlL+cv4l/3/+UQHi/9wAef4JAXQANwFgALgAFP9gATX/aQF9AFABu/8r/rL+Tv+3/2/+3wBB/pL/JgCOAr8Amf86AAEB+wBN/gYAJgI1/DMABwE1AAMAN/2aARwA0f+bAZf9+P9UAEQB6//wApj/IQCn/xz/c/+5Aoz+FwD7/lj/RgBxATsD4f6x/9n/df5mAT8Cxv9M/oP8aAIOATYBJwDK/7IAVP++AFL/PQGR/1H/WwDO/44AswCk/xUAcgB3AMoDbgIvAjj90v3m/Wv99wGSAhkDLP4//m8CpgECAx0CQ/Y="};
const netXs = b => { const o = {}; for (const k of 'wtp') { const v = NETX[b + k]; if (v) o[k] = netOf(NETX[v] || v); } return o; };
/* against people d/s; against a game's own trainers (simple rules, so other habits win) bd in doubles only: in singles a trained one was no better than the
   normal engine with full teams (91.9% each), so none is used there */
let NET = RU.foeDSW ? {d:netOf(NETB.d), s:netOf(NETB.s), dq:netOf(NETQ.d), sq:netOf(NETQ.s), x:netXs('')} : Object.assign({d:netOf(NETB.bd), dq:netOf(NETQ.bd), x:netXs('b')}, RU.gen && NETB.ms && {s:netOf(NETB.ms), sq:netOf(NETQ.ms)}) /* ms = single battles of the main games (rl_main.js) */, PNP = {b:.7, sw:0, k:1, g:[0, 0], no:[1, 1]};
const cl3 = (x, a, b) => x < a ? a : x > b ? b : x, c01 = (x, a) => x > a ? a : x > 0 ? x : 0, bSum = m => m.b[1] + m.b[2] + m.b[3] + m.b[4] + m.b[5];
function netRun(N, x) {
  let a = x; const w = N.w;
  for (let l = 0; l < w.length; l += 2) { const W = w[l], b = w[l + 1], m = b.length, n = Math.min(a.length, W.length / m), o = Float64Array.from(b); for (let i = 0; i < n; i++) { const v = a[i]; if (v) for (let j = 0, q = i * m; j < m; j++) o[j] += v * W[q + j]; } if (l + 2 < w.length) for (let j = 0; j < m; j++) if (o[j] < 0) o[j] = 0; a = o; }
  return a[0];
}
/* the situation of one Pokémon (20 numbers) */
function polCtx(s, A) {
  const M = multi(), F = M ? adjFoes(A) : [act(1 - s)].filter(m => m && m.hp > 0), P = M ? allies(A)[0] || null : null, sd = B.sides[s], so = B.sides[1 - s];
  const r = F.map(D => { const a = bestEst(A, D), b = bestEst(D, A), p = P ? bestEst(D, P) : null, q = P ? bestEst(P, D) : null; return {D, out:c01(a.avg / D.hp, 1.5), inn:c01(b.avg / A.hp, 1.5), f:faster(A, D) ? 1 : 0, pin:p ? c01(p.avg / P.hp, 1.5) : 0, pout:q ? c01(q.avg / D.hp, 1.5) : 0, pf:P && faster(P, D) ? 1 : 0}; });
  const sum = k => r.reduce((t, x) => t + x[k], 0);
  return {A, r, F, v:[M ? 1 : 0, A.hp / A.max, B.turn <= 1 ? 1 : 0, A.fresh ? 1 : 0, A.protN ? 1 : 0, sum('inn') / 2, r.some(x => !x.f && x.inn >= 1) ? 1 : 0, r.reduce((t, x) => Math.max(t, x.out), 0), r.some(x => x.f && x.out >= 1) ? 1 : 0, P ? P.hp / P.max : 0, sum('pin') / 2, r.some(x => x.pf && x.pout >= 1) ? 1 : 0,
    alive(sd).length / 4, alive(so).length / 4, sd.tw ? 1 : 0, so.tw ? 1 : 0, B.tr ? 1 : 0, cl3(bSum(A) / 4, -1, 1.5), cl3(F.reduce((t, D) => t + bSum(D), 0) / 4, -1, 1.5), A.s ? 1 : 0]};
}
/* one choice (30 numbers): a move at a target with the engine's own points v, or a switch */
function polCand(s, A, C, o, best) {
  const w = new Array(30).fill(0), F = C.F;
  if (o.sw != null) { const m = B.sides[s].mons[o.sw], n = Math.max(1, F.length); w[0] = 1; w[1] = cl3(F.reduce((t, D) => t + swScore(m, D), 0) / n / 100, -1.5, 2); w[2] = C.own == null ? C.own = cl3(F.reduce((t, D) => t + swScore(A, D), 0) / n / 100, -1.5, 2) : C.own; w[3] = F.reduce((t, D) => t + c01(bestEst(D, m).avg / m.hp, 1.5), 0) / 2; w[4] = F.reduce((t, D) => Math.max(t, c01(bestEst(m, D).avg / D.hp, 1.5)), 0); w[5] = m.hp / m.max; w[6] = m.ab === 'intimidate' ? 1 : 0; w[7] = m.s ? 1 : 0; return w; }
  const mv = o.mv, k = mv.k, f = fx(mv), x = C.r.find(q => q.D === o.tg) || C.r[0], D = x && x.D;
  w[8] = cl3(o.v / 100, -1, 2); w[9] = cl3((o.v - best) / 100, -2, 0);
  if (PROT.has(k)) { w[10] = 1; return w; }
  if (mv.c && D) {
    w[11] = 1; const e = est(A, D, mv); w[12] = c01(e.avg / D.hp, 1.5); w[13] = e.min >= D.hp ? 1 : 0; w[14] = e.acc; w[15] = prio(A, mv) > 0 ? 1 : 0; w[16] = spreadMv(mv) ? 1 : 0;
    if (w[16] && C.r.length > 1) for (const q of C.r) if (q.D !== D) w[17] += c01(est(A, q.D, mv).avg / q.D.hp, 1.5);
    w[18] = x.f || w[15] ? 1 : 0; w[19] = x.inn; w[20] = x.pin; w[21] = x.pout; w[22] = D.protN ? 1 : 0; w[23] = D.hp / D.max; w[24] = (k === 'fakeout' || k === 'firstimpression') && A.fresh ? 1 : 0; w[25] = PIVOT.has(k) ? 1 : 0; return w; }
  if (k === 'tailwind' || k === 'trickroom') w[26] = 1; else if (targetsFoe(mv)) { w[27] = 1; if (x) { w[19] = x.inn; w[20] = x.pin; } } else if ((f[10] && f[10].length) || k === 'bellydrum' || k === 'shellsmash') w[28] = 1; else w[29] = 1;
  return w;
}
/* What the field is worth: how well both teams match up (who knocks out whom first, 0 to 1 for side 0) as things are, and with other weather, terrain, Trick Room or Tailwind.
   Damage is only worked out again when weather or terrain differ; the speed effects are cheap */
/* damage tables of the last positions: both sides (and planning) ask for the same ones many times */
const FLT = new Map(), fkey = m => { if (m.fk && m.fk[0] === m.mv && m.fk[1] === m.st) return m.fk[2]; const v = m.mv.map(x => x.k) + '' + m.st; m.fk = [m.mv, m.st, v]; return v; }, fsig = m => fkey(m) + m.n + m.hp + m.it + m.ab + m.s + m.b + (m.lock || '') + (m.fresh ? 'f' : '') + (m.taunt ? 't' : '') + (m.enc ? 'e' : '') + (m.dis ? m.dis.k : '') + m.t;
/* does weather / terrain change what a does to d? (most pairs don't care, so their numbers can stay) */
const WXK = new Set(['weatherball', 'solarbeam', 'solarblade', 'thunder', 'hurricane', 'blizzard', 'electroshot', 'bleakwindstorm', 'wildboltstorm', 'sandsearstorm', 'hydrosteam']), WXB = new Set(['solarpower', 'sandforce', 'orichalcumpulse', 'protosynthesis', 'flowergift', 'forecast', 'dryskin', 'sandveil', 'snowcloak']), TEK = new Set(['earthquake', 'bulldoze', 'magnitude', 'terrainpulse', 'expandingforce', 'risingvoltage', 'psyblade', 'mistyexplosion']), TEB = new Set(['hadronengine', 'quarkdrive', 'grasspelt', 'mimicry']);
const wxCare = (a, d) => WXB.has(a.ab) || WXB.has(d.ab) || d.t.includes(T('Ice')) || d.t.includes(T('Rock')) || a.mv.some(m => { if (!m.c) return false; if (WXK.has(m.k)) return true; const t = mtype(a, m)[0]; return t === T('Fire') || t === T('Water'); });
const teCare = (a, d) => TEB.has(a.ab) || TEB.has(d.ab) || a.mv.some(m => { if (!m.c) return false; if (TEK.has(m.k) || prio(a, m) > 0) return true; const t = mtype(a, m)[0]; return t === T('Grass') || t === T('Electric') || t === T('Psychic') || t === T('Dragon'); });
function fldLook() {
  if (EMC && EMC.fld) return EMC.fld;
  const M = multi(), L = [0, 1].map(z => { const r = alive(B.sides[z]); if (r.length < 5) return r; const on = (M ? field(z) : [act(z)]).filter(m => m && m.hp > 0); return on.concat(r.filter(m => !on.includes(m))).slice(0, 4); }), now = [B.wx || '', B.ter || '', B.tr, B.sides[0].tw, B.sides[1].tw], base = now[0] + '|' + now[1], scr = z => { const c = B.sides[z].scr || {}; return (c.reflect ? 'r' : '') + (c.lightscreen ? 'l' : '') + (c.auroraveil ? 'v' : ''); }, sig = L[0].map(fsig).join() + '/' + L[1].map(fsig).join() + scr(0) + '/' + scr(1) + (B.wxS || '') + field(0).length + field(1).length + '#';
  const val = c => {
    const wx = c.wx != null ? c.wx : now[0], ter = c.ter != null ? c.ter : now[1], tr = c.tr != null ? c.tr : now[2], key = wx + '|' + ter, em = EMC; if (!L[0].length || !L[1].length) return .5;
    B.wx = wx; B.ter = ter; B.sides[0].tw = c.t0 != null ? c.t0 : now[3]; B.sides[1].tw = c.t1 != null ? c.t1 : now[4]; if (key !== base) EMC = null;
    try {
      let D = FLT.get(sig + key); if (!D) { const D0 = key !== base && FLT.get(sig + base), cw = wx !== now[0], ct = ter !== now[1], hold = (a, b) => D0 && !(cw && wxCare(a, b)) && !(ct && teCare(a, b)); D = L[0].map((a, i) => L[1].map((b, j) => { const x = hold(a, b) ? D0[i][j][0] : bestEst(a, b).avg / b.hp, y = hold(b, a) ? D0[i][j][1] : bestEst(b, a).avg / a.hp; return [x, y, 1.2 * ((y > .15 ? Math.ceil(1 / y) : 7) - (x > .15 ? Math.ceil(1 / x) : 7))]; })); if (FLT.size > 400) FLT.clear(); FLT.set(sig + key, D); }
      const v = L.map(l => l.map(speed)); let t = 0;
      for (let i = 0; i < L[0].length; i++) for (let j = 0; j < L[1].length; j++) t += 1 / (1 + Math.exp(-D[i][j][2] - ((tr ? v[0][i] < v[1][j] : v[0][i] > v[1][j]) ? .6 : -.6)));
      return t / L[0].length / L[1].length;
    } finally { EMC = em; B.wx = now[0]; B.ter = now[1]; B.sides[0].tw = now[3]; B.sides[1].tw = now[4]; } };
  const o = {val, now:val({}), L, m:new Map()}; o.of = c => { const k = JSON.stringify(c); let v = o.m.get(k); if (v == null) o.m.set(k, v = val(c)); return v; };
  if (EMC) EMC.fld = o; return o;
}
/* how a choice changes the field: {wx} | {ter} | {tr} | {t0 / t1} or null */
function fldChg(s, o) {
  if (o.sw != null) { const m = B.sides[s].mons[o.sw], w = WXAB[m.ab], t = RU.terrain && TERAB[m.ab]; return w && !B.wxS && B.wx !== w ? {wx:w} : t && B.ter !== t ? {ter:t} : null; }
  const k = o.mv.k; return WXM[k] ? !B.wxS && B.wx !== WXM[k] ? {wx:WXM[k]} : null : TERM[k] && RU.terrain ? B.ter !== TERM[k] ? {ter:TERM[k]} : null : k === 'trickroom' ? {tr:B.tr ? 0 : 5} : k === 'tailwind' ? B.sides[s].tw ? null : {['t' + s]:4} : null;
}
/* more about the situation: the field, how long it stays and who it helps (8 numbers) */
function polCtx2(s) {
  const f = fldLook(), g = s ? -3 : 3, sd = B.sides[s], so = B.sides[1 - s], sc = z => { let t = 0; for (const k in z.scr || {}) if (z.scr[k] > 0) t += z.scr[k] / 5; return t; };
  return [B.tr / 5, g * (f.of({tr:5}) - f.of({tr:0})), (sd.tw || 0) / 4, (so.tw || 0) / 4, B.wx ? Math.min(B.wxT || 5, 5) / 5 * g * (f.now - f.of({wx:''})) : 0, B.ter ? Math.min(B.terT || 5, 5) / 5 * g * (f.now - f.of({ter:''})) : 0, (f.now - .5) * g, sc(sd) - sc(so)];
}
const REDIR = new Set(['followme', 'ragepowder', 'spotlight']), SCRM = new Set(['reflect', 'lightscreen', 'auroraveil']), BLOCKM = new Set(['encore', 'disable', 'taunt', 'imprison']), HEALM = new Set(['recover', 'roost', 'softboiled', 'slackoff', 'moonlight', 'morningsun', 'synthesis', 'shoreup', 'milkdrink', 'strengthsap', 'wish', 'rest', 'lifedew', 'healpulse', 'junglehealing', 'lunarblessing']), OUTM = new Set(['partingshot', 'teleport', 'chillyreception', 'shedtail', 'batonpass']);
/* more about one choice (12 numbers) */
function polCand2(s, A, C, o) {
  const w = new Array(12).fill(0), c = fldChg(s, o); if (c) { const f = fldLook(); w[0] = (s ? -3 : 3) * (f.of(c) - f.now); w[c.tr != null ? 1 : c.t0 != null || c.t1 != null ? 11 : 2] = 1; }
  if (o.sw != null) { const m = B.sides[s].mons[o.sw]; for (const D of C.F) w[9] += (faster(m, D) ? 1 : 0) / C.F.length; w[10] = m.mv.some(x => x.k === 'fakeout') ? 1 : 0; const z = WXAB[A.ab]; w[8] = z && B.wx !== z ? 1 : 0; return w; }
  const k = o.mv.k; if (REDIR.has(k)) w[3] = 1; else if (k === 'helpinghand') w[4] = 1; else if (SCRM.has(k)) w[5] = 1; else if (BLOCKM.has(k)) w[6] = 1; else if (HEALM.has(k)) w[7] = 1; else if (OUTM.has(k)) w[8] = 1; else if (k === 'fakeout') w[10] = A.fresh ? 1 : 0; return w;
}
/* doubles: how a choice fits what the partner is already set to do (11 numbers). PMATE = {m, mv, tg} or {m, sw} while the second place is chosen */
let PMATE = null;
function polCand3(o, C) {
  const w = new Array(11).fill(0), P = PMATE; if (!P) return w; w[0] = 1; if (P.sw != null) { w[1] = 1; return w; }
  const k = P.mv.k; if (PROT.has(k)) w[2] = 1; else if (REDIR.has(k)) w[3] = 1; else if (k === 'helpinghand') w[4] = 1; else if (k === 'trickroom' || k === 'tailwind') w[5] = 1; if (P.mv.c && spreadMv(P.mv)) w[6] = 1;
  if (o.sw != null || !P.mv.c) return w; const hit = D => P.tg === D || spreadMv(P.mv) ? c01(est(P.m, D, P.mv).avg / D.hp, 1.5) : 0;
  if (o.mv.c && o.tg && o.tg.hp > 0) { const a = hit(o.tg), b = c01(est(C.A, o.tg, o.mv).avg / o.tg.hp, 1.5); w[7] = a; w[8] = a < 1 && b < 1 && a + b >= 1 ? 1 : 0; w[9] = a >= 1 && !spreadMv(o.mv) ? 1 : 0; w[10] = k === 'fakeout' && P.tg === o.tg ? 1 : 0; } else for (const D of C.F) w[7] += hit(D) / C.F.length;
  return w;
}
/* a team built around the field plays by its own network (NETX), trained only on such teams: w = weather (rain, sun, sand), t = Trick Room, p = Psychic Terrain */
const FPA = {drizzle:'w', drought:'w', orichalcumpulse:'w', sandstream:'s', psychicsurge:'p'}, FPM = {raindance:'w', sunnyday:'w', sandstorm:'s', trickroom:'t', psychicterrain:'p'};
function fldPlan(s) {
  const sd = B.sides[s]; if (sd.fpl !== undefined) return sd.fpl; const h = new Set();
  for (const m of sd.mons) { if (m.ally) continue; const g = X.MS && MSREV()[m.it], M = g && [].concat(g).map(k => X.BYK.get(k)).find(q => q && m.m && q.d === m.m.d), a = M && X.AB[M.a[0]]; for (const x of [m.abB && X.norm(m.abB), m.ab, a && X.norm(a.n)]) if (FPA[x]) h.add(FPA[x]); for (const v of m.mv || []) if (FPM[v.k]) h.add(FPM[v.k]); }
  /* two plans at once: what won the most in the tests (tools/champions/people/ab_fx.js, NEED); rain or sun with Trick Room is played best by the normal network */
  return sd.fpl = h.has('w') ? h.has('t') ? '' : 'w' : h.has('p') ? 'p' : h.has('t') ? 't' : h.has('s') ? 'w' : '';
}
/* how likely a good player takes each of these choices (adds up to 1) */
function polRate(s, A, L) {
  const N = PNP.n && PNP.n[s] || PLD && PLN.qn !== 0 && NET && NET[(multi() ? 'd' : 's') + 'q'] || NET && NET.x && multi() && NET.x[fldPlan(s)] || NET && NET[multi() ? 'd' : 's']; if (!N || !L.length) return null;
  const C = polCtx(s, A), big = N.w[0].length > 1600, C2 = big ? polCtx2(s) : [], co = N.w[0].length > 2240, best = L.reduce((t, o) => o.mv && o.v > t ? o.v : t, -1e9), R = L.map(o => C.v.concat(polCand(s, A, C, o, best), C2, big ? polCand2(s, A, C, o) : [], co ? polCand3(o, C) : [])), z = R.map(x => netRun(N, x)), mx = Math.max(...z), e = z.map(v => Math.exp(v - mx)), t = e.reduce((a, b) => a + b, 0);
  const p = e.map(v => v / t); if (PNP.rec) p.X = R; return p;
}
/* the choices in order: how people play and the engine's own points together. PNP.b = weight of the points, sw = extra for switches */
function polSort(s, A, L, slot, taken) {
  const sd = B.sides[s], M = L.slice(), stay = trapped(A) || (A.vin && B.turn - A.vin < 2) || (sd.vsw || 0) >= 6;
  if (!stay) for (const i of bench(s, slot)) if (!taken || !taken.has(i)) M.push({sw:i});
  const p = polRate(s, A, M); if (!p) return null;
  if (PNP.rec && (PNP.rs == null || PNP.rs === s)) return [PNP.rec(s, M, p)]; /* only while it is being trained */
  const best = L.reduce((t, o) => o.v > t ? o.v : t, -1e9);
  M.forEach((o, i) => { o.u = PNP.k * Math.log(p[i] + 1e-6) + (o.sw != null ? PNP.sw : PNP.b * (o.v - best + RNG() * 8) / 100); if (PNP.g[s]) o.u -= PNP.g[s] * Math.log(-Math.log(RNG() * .999998 + 1e-6)); });
  /* a status move that would do nothing (a stat already at +6, healing at full HP) is never better than simply attacking */
  if (PNP.no[s]) { let h = null; for (const o of M) if (o.mv && o.mv.c && o.v > -20 && !PIVOT.has(o.mv.k) && (!h || o.u > h.u)) h = o; if (h) for (const o of M) if (o.mv && !o.mv.c && o.v <= -45 && o.u > h.u) { const u = o.u; o.u = h.u; h.u = u; } }
  return M.sort((a, b) => b.u - a.u);
}
const polPick = (...a) => { const L = polSort(...a); return L && L[0]; }, polOn = s => AIV[s] & 2048 && NET && NET[multi() ? 'd' : 's'] && B.fmt !== 't';

/* Planning ahead: every sensible choice is played out for two turns on copies of the battle, against what the other side would most likely do,
   and the one that leads to the best position wins (instead of judging only this turn). Setup, status, weather, switching and spread moves are
   all covered, because the copies use the real battle rules. It only knows what the normal AI knows: the other side's choice is guessed, never read. */
let PLN = {R:[[99, 2], [8, 3], [4, 5]], ms:900, t:2, mg:.03, k:3, st:.12, bo:.05, mu:.25, hz:.04, al:.35, cap:27, all:0, vn:0, pr:0, os:0}, PLD = 0, PFO = null;
function posVal(s) {
  if (B.over || !alive(B.sides[0]).length || !alive(B.sides[1]).length) { const a = alive(B.sides[s]).length, b = alive(B.sides[1 - s]).length; return a && !b ? 9 : b && !a ? -9 : 0; }
  const M = multi(), one = z => { const sd = B.sides[z], on = M ? field(z) : [act(z)]; let v = 0;
    for (const m of sd.mons) { if (m.hp <= 0) continue; const h = m.hp / m.max; v += PLN.al + (1 - PLN.al) * h;
      if (m.s) v -= PLN.st * (m.s === 'slp' || m.s === 'frz' ? 1.6 : m.s === 'psn' ? .5 : m.s === 'brn' && m.st[3] > m.st[1] ? .5 : 1) * (.4 + .6 * h); }
    for (const m of on) { if (!m || m.hp <= 0) continue; let b = 0; for (let i = 1; i < 6; i++) { const w = i === 1 ? (m.mv.some(x => x.c === 1) ? 1 : 0) : i === 3 ? (m.mv.some(x => x.c === 2) ? 1 : 0) : i === 5 ? 1 : .6; b += w * Math.max(-3, Math.min(4, m.b[i])); }
      v += PLN.bo * b * m.hp / m.max; if (m.sub) v += .1; if (m.seed) v -= .1; if (m.conf) v -= .05; if (m.perish) v -= .1; if (m.rech) v -= .15; }
    const nb = bench(z).length, hz = sd.haz; if (hz) v -= PLN.hz * nb * ((hz.sr ? 1 : 0) + (hz.sp || 0) * .5 + (hz.ts ? .7 : 0) + (hz.web ? .7 : 0));
    if (sd.tw) v += .05 * sd.tw * on.length; for (const k in sd.scr || {}) if (sd.scr[k] > 0) v += .02 * sd.scr[k];
    return v; };
  let v = one(s) - one(1 - s);
  /* who is about to knock out whom */
  const duel = (a, b) => { if (!a || !b || a.hp <= 0 || b.hp <= 0) return 0; return Math.min(1, bestEst(a, b).avg / b.hp); };
  const F = M ? field(s) : [act(s)], G = M ? field(1 - s) : [act(1 - s)]; let d = 0, n = 0;
  for (const a of F) for (const b of G) { if (!a || !b || a.hp <= 0 || b.hp <= 0) continue; const x = duel(a, b), y = duel(b, a), f = faster(a, b); d += (x >= 1 && f ? 1 : x * (y >= 1 && !f ? .3 : .75)) - (y >= 1 && !f ? 1 : y * (x >= 1 && f ? .3 : .75)); n++; }
  return v + (n ? PLN.mu * d / n * Math.min(F.length, G.length) : 0);
}
/* what decides who wins, for both sides: 20 numbers each (Pokémon left, HP, boosts, and above all who beats whom, the ones on the bench included) and 5 about the field */
/* few = 1: without the field's extra numbers (the network in use was trained without them; one with them was no better in planning) */
function valX(few) { const k = EMC; if (!k) EMC = new Map(); try { return valX0(few); } finally { EMC = k; } }
function valX0(few) {
  const M = multi(), L = [0, 1].map(z => alive(B.sides[z])), on = [0, 1].map(z => M ? field(z) : [act(z)].filter(m => m && m.hp > 0));
  const T = L[0].map(a => L[1].map(b => { const x = bestEst(a, b).avg / b.hp, y = bestEst(b, a).avg / a.hp, f = faster(a, b) ? 1 : 0, ta = x > .15 ? Math.ceil(1 / x) : 7, tb = y > .15 ? Math.ceil(1 / y) : 7; return {x:c01(x, 1), y:c01(y, 1), f, p:1 / (1 + Math.exp(-1.2 * (tb - ta + (f ? .5 : -.5))))}; }));
  const one = z => {
    const sd = B.sides[z], A = L[z], O = L[1 - z], w = (i, j) => z ? 1 - T[j][i].p : T[i][j].p, d = (i, j) => z ? T[j][i].y : T[i][j].x, f = (i, j) => z ? 1 - T[j][i].f : T[i][j].f, v = new Array(20).fill(0), n = A.length, k = O.length;
    v[0] = n / 4; for (const m of A) { const h = m.hp / m.max; v[1] += h / 4; if (m.s) v[2] += (m.s === 'slp' || m.s === 'frz' ? 1.6 : m.s === 'psn' ? .5 : m.s === 'brn' && m.st[3] > m.st[1] ? .5 : 1) * h / 2; }
    for (const m of on[z]) { const h = m.hp / m.max; for (let i = 1; i < 6; i++) v[3] += (i === 1 ? (m.mv.some(x => x.c === 1) ? 1 : 0) : i === 3 ? (m.mv.some(x => x.c === 2) ? 1 : 0) : i === 5 ? 1 : .6) * cl3(m.b[i], -3, 4) * h / 4; if (m.sub) v[4] += 1; v[5] += (m.seed ? 1 : 0) + (m.conf ? .5 : 0) + (m.perish ? 1 : 0) + (m.rech ? 1 : 0); if (m.protN) v[6] += .5;
      const i = A.indexOf(m); let b = 0, r = 0, q = 0; for (const D of on[1 - z]) { const j = O.indexOf(D); b = Math.max(b, d(i, j)); if (d(i, j) >= 1 && f(i, j)) r = 1; q += w(i, j) / on[1 - z].length; } v[7] += b / 2; v[8] += r / 2; v[9] += q / 2; }
    const hz = sd.haz; if (hz) v[10] = ((hz.sr ? 1 : 0) + (hz.sp || 0) * .5 + (hz.ts ? .7 : 0) + (hz.web ? .7 : 0)) * (n - on[z].length) / 4; v[11] = (sd.tw || 0) / 4; for (const c in sd.scr || {}) if (sd.scr[c] > 0) v[12] += sd.scr[c] / 5;
    if (n && k) { let mx = 0, all = 0, sp = 0, dm = 0; for (let i = 0; i < n; i++) { let q = 0; for (let j = 0; j < k; j++) { q += w(i, j); sp += f(i, j); dm += d(i, j); } all += q; if (q / k > mx) mx = q / k; } v[13] = all / n / k; v[14] = mx; v[17] = sp / n / k; v[18] = dm / n / k;
      let mn = 1, av = 0; for (let j = 0; j < k; j++) { let q = 0; for (let i = 0; i < n; i++) q = Math.max(q, w(i, j)); av += q / k; if (q < mn) mn = q; } v[15] = av; v[16] = mn; }
    v[19] = !sd.mega && A.some(m => canMega(m)) ? 1 : 0; return v; };
  /* what the field adds to that and for how long (5 numbers each): the match-up once it is all over, Trick Room, weather and terrain now, and what the side could still set up */
  const G5 = [M ? 1 : 0, B.tr ? 1 : 0, Math.min(B.turn, 12) / 12, (L[0].length + L[1].length) / 8, B.wx ? 1 : 0]; if (few) return [one(0), one(1), G5, [], []];
  const f = fldLook(), q = f.now, wxg = B.wx && !B.wxS ? Math.min(B.wxT || 5, 5) / 5 * (q - f.of({wx:''})) : 0, teg = B.ter ? Math.min(B.terT || 5, 5) / 5 * (q - f.of({ter:''})) : 0, trg = f.of({tr:5}) - f.of({tr:0}), end = f.of({wx:B.wxS ? B.wx : '', ter:'', tr:0, t0:0, t1:0});
  const more = z => { const g = z ? -3 : 3, A = L[z]; let u = 0; if (A.some(m => m.mv.some(x => x.k === 'trickroom'))) u = Math.max(u, g * (B.tr ? -trg : trg)); if (!B.sides[z].tw && A.some(m => m.mv.some(x => x.k === 'tailwind'))) u = Math.max(u, g * (f.of({['t' + z]:4}) - q)); return [g * (end - .5), B.tr / 5 * g * trg, g * wxg, g * teg, u]; };
  return [one(0), one(1), G5, more(0), more(1)];
}
/* how likely side s wins from here, 0 to 1. Learned from tens of thousands of whole battles the engine played against itself (tools/champions/people/val_rec.js, train_val.py) */
const VNB = {"d":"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","s":"wgCt/wAAO/+nAXkAfwAAAD8BbgC+AAAA7f5vAMD+3/9sAHT/jP8OAFX/qP5CAQoC9f4S/gAA1AAdAUsAxQEAAPz/vf4EAgAAlf8T/nUAzQCU/9H+QQEtABQArf5J/x8AWACqAAAAhf/CAAYAWgAAANYB4/6IAAAAyv/A/0kAGf/w/3z7BgBrAXP+wwDyAD7+j/9KAQAAVQE7AEMALv8AAOIAIv9a/QAAHgE6/xL/gf7s/40BoAF3AJAAa/93/4b+BAAyAAAA7P9EAcf/AQAAACv/of+8AAAAGwHYAH//S/7p/9AAdQHb/9n/JgEE/egBVgE9/wAA7QDEAeP/6P8AAJIAt//b/wAALABA/tD/VP7P/3cAL/9+/QIADgBhAGIAbgCu/wAAggAiABwAXAAAADQAcACfAAAAk//o/5j+QABIAHoAJ/9UAX0ALgDR/x8Aev5B/wAAAwD9/0cAmf8AALH9xAC0AAAAyf8HAbr+pwHMAC8A0QDT/+v+8P/W/lkBWADl/gAAl/99AToA1/8AAI8A5/9C/wAAmf99AHD/fwB//+3/jwB3AJUAyv8AAQr/OP+y/wAAfwBW/ykArv8AAKD/R/+F/gAAIP8p/yYBsv/Q/wL/nQDy/+f+eADU/lAAZf/I/gAAPP6WAdn/nQEAAGX/ewEZ/wAAC/+oAa3/Nv1lACr/LAJD/hr/FAGS/nwA7f+8/wAA/v/T/gAAHQAAAFAAdv/+/wAAHwD//2L/YgAQAKL/3v8DAJr/GgDSAO3/awBGAAAAxwAJAF0AtP8AABD/6gAHAQAAsf9q/wQAtf/t/0sAPwFQ/0QAnQAXAOoAr/9A/wAAQQD2/Y3/3f4AAJP/TwAi/wAAw/9y//v/d/8KAMIA+ADi/4UAM/83AMH/ngAmAQAAjwC7/ikA7v4AAN//JAAtAAAAcP/eAKgAtv7OAFIAogCj/4UAYv8qAQkAiQBEAQAArwCLAEgAEgAAADYAqwDJAQAAx/89AQcAnf5hAK0AYP97AFkAqwE8AJQAwv+9/wAAdgE4AXL+mQAAAKAAJQBbAAAAKgAgAAIAfgA//3cA0f/SAZ7+rwBhAKIA0wFW/wAA7wCQ/hsAav8AAOQAKf/gAAAAEwCzAHr/TwF7AEL/SwCu/0sAUgCfAZAA3QFC/wAAm/81AJT/N/8AAMz+PwChAQAAQQA4Aan+hv/6AK8BjAHq/3z/sP7u/Zn/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASP7TAQAA7QAzAdz/gAAAABr+hwBF/gAAoQGwAMYBCADc/4n+uf+V/rH/NAPe/vL86/9PAgAAXgARAef/0f0AAAMBtwGl/wAABAGcARsBJgBnAA4AfP6LAIoCUgHj/pP/qQCx/wAAAgCyAEIA+P8AAF/++fypAAAA3/+4AEf/UwBTAGb/+P/R/9T/0P/1/uwAov4y/QAAdACu/9v/JAEAACz/NAGgAAAAA/9CAc3/kwJeAE7+Cf94Acn/5wCrAHX+TP1h/gAAkwCwANn/xgAAAAsA6v///wAAn/9LAL79dwC//3n9NP/2/rH/iwCUAAH9Qf/T/wAA+P/kABEAIwAAAE0CwQDfAAAAuP+R/5D/ZAAfAKMAHgDjAGIAhP/i/icAfwAHAAAArQExAN//Hf8AANb/gf8YAQAAzP+6/0QARgAQAN//5ABmAcD/0/7jAHz/B/9dAQAAWgBd/2gAwf8AAFj91gCP/wAAlQBe/vf/Wf9z/uMAVAKf/5gBHAAm/WcA6gBa/wAASQCm/nMAyf8AAAYAxAB5/wAARwCBAFv/HQBiAFz+iv8zAFwAbgDMAVUAqwDS/gAA1f/1/6L/wf0AAIb/qgAcAAAAXf5hAc7+FQL7AI0AFf/RACr/RQDhAB0AtwJOAgAAVwFf/j8AJgEAAD8AYP5aAgAAAwEo/lsAHP9s/6n+JAHa/3UACgCi/5wBAwEOAAAAAQCIAAQAbP8AALz/BQA0AAAADgDh/u3/KAD0/xMArgCcAMn/2////yEBawAdAAAAmwBUAP//IgAAAGT/WgEjAAAAgv9lAMX/WgAQAEQA3P81AcD/twDP/nsAyQCaAAAA7/+r/w3/kgEAAEgANv8c/gAA0AC1/+3/1v8vAAkC2P4CAcD/1v8EAOkAl/7A/wAANACr/48A8/8AAGAAu/+P/gAAbgDd/zQAif8PAG0BlP+3/l4AV/9lABcAr/6JAAAAnAC+/+YAswEAABAAo//D/wAAoABKAVH/+wAaABUBQQDn/+gC7/9j/7MAvAAUAAAASQEG/x8BvgEAAIX/zgD3/wAANwB//+3/ywH+/iAAFQBfAO//HAEuAOcACP9hAQAA7f/p/0r/EwIAAIX/dABmAAAACv/A/yoAnADtANf/VAAH/yoAmwCr/EYBeQAl/wAA0gF8AP3/Df4AAM3/c/9hAAAAJAGeAaL/RwHL/4sAWAD/AF0Ah/9U/63+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+gFYAAAA9v/oAO7/KAAAAP3/HAEXAAAArv5O/gIArP8KAOUABgALAqr+H/9h/3cA+f9vAAAA9QAj/8n+CgEAAEMBlv9rAAAAbQF7/9P/2P8TABH/IP/lAfj/zf/Y/8oACgEcAAAAIwEmAVH/GgAAACn/AQA3AAAAtwA+ATsB8P6ZADz/ov6N/rP/zwC6AMz9cP+rAQAAkQA+ABYAtP8AAOL/qgASAQAABAAiAGMAyf6+/zkADQBKASMArv/9/94AiQCR/9v/tQDN/8H/eQDS//H/yf/2/wAA3f/o/yQAdQBOAH0A2v9LAMD//f/T/8AA1P7i/7cAAACjAhP+5AF9/1z+y//3/w7+//8y/oX9AADA/nMAHgA7/4YAugAbAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdwFxAJ8AAABZABkB9f+d/zQAuwEHAOMAMAFA/+r9AAAo/zgBWgAMAZcCDAHy/24B4/44ADsBAABsAET/jwD8/6b/7/7//2v/dP0UAcsCAABNAcb+Nv+KAJ3+cADt/3QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG/2bAnYBAABwBJP8oQEF/jT+of0OAAf/9gHL/+L9AAB3AKABfP6FAIsBYAH4/5YCtf4XACcBAADq/2P/QwAiACf/bv7o/6r+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAE8/zv/AAA5AKgCWwF5/qsA/f4DALkAZwER/4kCAACv/iAAuwBAAJr/LwDy/1n/mP60/tf/AAAd/8cBif/k/6wCfwH+/3wCOALb/+H9AAALAboBWf92ANMAUwL3/94AbgBPALQCAADM/wkBVgAFAIcBO//2/9kAdf2z/hQCAAD/AUT+gwDp/r7/kf8PAJ78n//3ArYCAAA6AV/+GwHlAdb+y/5AAMP97f5cAB0CAADDAcf/vv9OAr3/Rf8OAJ7+tACh/6z/AABI/4IAWgDj/moAHQHy/3oBsP1x/hH/AADl/EsBLgFV/8wBTwD6/14ANQNMAUP8AADdAPACfv3V/TgCTgMAABMEfP/7ATsCAAB6AkwBvQAXAY/+rf/1/6j+qQDyAHAAzv+mAIABH/9BAEED6gDP/1oAV/6hAmYBAADOAWn/dQBQAUb//P65/8b+AAA=","ms":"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"};
const VND = b => [atob(b).length / 2 - 337, 24, 288, 12, 12, 1]; let VNET = Object.fromEntries(Object.entries(VNB).map(([k, b]) => [k, netOf(b, VND(b))]));
function winVal(s) {
  const f = multi() ? 'd' : 's', N = VNET[(PLN.vk != null ? PLN.vk : RU.gen ? 'm' : '') + f] || VNET[f]; if (!PLN.vn || !N || B.fmt === 't') return null;
  const a = alive(B.sides[0]).length, b = alive(B.sides[1]).length; if (B.over || !a || !b) return a && !b ? 1 - s : b && !a ? s : .5;
  const [x, y, g, a2, b2] = valX(N.w[0].length < 1100), z = netRun(N, x.concat(y, g, a2, b2)) - netRun(N, y.concat(x, g, b2, a2)), p = 1 / (1 + Math.exp(-z)); return s ? 1 - p : p;
}
/* the choices worth planning: as plain indexes, so they mean the same in a copy */
function planOpts(s) {
  const sd = B.sides[s];
  if (!multi()) { const A = act(s), us = usable(A); if (A.rech || A.chg) return [];
    if (polOn(s)) { const L = polSort(s, A, us.map(mv => ({mv, tg:act(1 - s), v:score(A, act(1 - s), mv)})), null); if (L) return L.slice(0, 5).map(x => x.sw != null ? {type:'switch', to:x.sw, vs:3, v:x.u} : {type:'move', mv:x.mv, v:x.u}); }
    const o = us.map(mv => ({mv, v:score(A, act(1 - s), mv)})).filter(x => x.v > -30 || us.length === 1).sort((a, b) => b.v - a.v).slice(0, 4).map(x => ({type:'move', mv:x.mv}));
    if (!trapped(A) && !(A.vin && B.turn - A.vin < 2) && (sd.vsw || 0) < 6) bench(s).map(i => ({i, v:swScore(sd.mons[i], act(1 - s))})).sort((a, b) => b.v - a.v).slice(0, 2).forEach(x => o.push({type:'switch', to:x.i, vs:3}));
    return o; }
  const all = [], foes = field(1 - s); chooseAIm(s, all);
  const per = sd.act.map((i, k) => { const A = sd.mons[i]; if (!A || A.hp <= 0 || A.cmd) return [null]; if (!all[k]) return null;
    if (polOn(s)) { const L = polSort(s, A, all[k], sd.own ? A.own || 0 : k); if (L && L.length) return L.slice(0, PLN.k + 1).map(x => x.sw != null ? {type:'switch', to:x.sw, vs:3, v:x.u} : {type:'move', mv:x.mv, tg:x.tg, v:x.u}); }
    const L = all[k].filter(x => x.v > -30).sort((a, b) => b.v - a.v).slice(0, PLN.k).map(x => ({type:'move', mv:x.mv, tg:x.tg, v:x.v}));
    const pm = all[k].find(x => PROT.has(x.mv.k)); if (pm && !A.protN && !L.some(x => x.mv === pm.mv)) L.push({type:'move', mv:pm.mv, tg:pm.tg, v:pm.v});
    if (!trapped(A) && !(A.vin && B.turn - A.vin < 2) && (sd.vsw || 0) < 6 && !A.rech && !A.chg) { const c = bench(s, k).map(i2 => ({i:i2, v:foes.reduce((t, D) => t + swScore(sd.mons[i2], D), 0)})).sort((a, b) => b.v - a.v)[0]; if (c) L.push({type:'switch', to:c.i, vs:3, v:10}); }
    return L.length ? L : [null]; });
  if (per.some(x => !x)) return [];
  let out = [[]]; for (const L of per) out = out.flatMap(o => L.filter(a => !(a && a.type === 'switch' && o.some(b => b && b.type === 'switch' && b.to === a.to))).map(a => [...o, a]));
  if (out.length > PLN.cap) { const v = o => o.reduce((t, a) => t + (a ? a.v : 0), 0); out = out.map(o => [v(o), o]).sort((a, b) => b[0] - a[0]).slice(0, PLN.cap).map(x => x[1]); }
  return out;
}
const actIx = (a, L) => !a ? null : Array.isArray(a) ? a.map(x => actIx(x, L)) : a.type === 'switch' ? {sw:a.to, vs:a.vs} : {mv:a.mv, g:a.g, t:a.tg ? [a.tg.side, B.sides[a.tg.side].mons.indexOf(a.tg)] : null};
const ixAct = a => !a ? null : Array.isArray(a) ? a.map(ixAct) : a.sw != null ? {type:'switch', to:a.sw, vs:a.vs} : {type:'move', mv:a.mv, g:a.g, tg:a.t ? B.sides[a.t[0]].mons[a.t[1]] || null : null};
const ixKey = a => !a ? '-' : Array.isArray(a) ? a.map(ixKey).join('/') : a.sw != null ? 's' + a.sw : a.mv.k + (a.t ? a.t.join('') : '');
/* the opponent's choices are kept with the battle, so going back a turn or a shared replay plays out the same on any device */
const faEnc = a => !a ? 0 : Array.isArray(a) ? a.map(faEnc) : a.sw != null ? {w:a.sw, v:a.vs} : {k:a.mv.k, t:a.t || undefined};
const faDec = (c, s, k) => !c ? null : c.w != null ? {type:'switch', to:c.w, vs:c.v} : (m => { const mv = m && m.mv.find(x => x.k === c.k); return mv ? {type:'move', mv, tg:c.t ? B.sides[c.t[0]].mons[c.t[1]] || null : null} : 0; })(multi() ? B.sides[s].mons[B.sides[s].act[k]] : act(s));
async function think(s) {
  if (B.pvp && s === 1) return PVP.fa;
  if (s !== 1 || PFO || PLD || B.quiet || !B.fa) return think0(s);
  if (REPLAY) { const c = REPLAY.f && REPLAY.f[B.turn - 1], def = chooseAI(s); if (c == null || B.fmt === 'r') { B.fa.push(faEnc(actIx(def))); return def; } B.fa.push(c); const a = Array.isArray(c) ? c.map((x, k) => faDec(x, s, k)) : faDec(c, s); return a === 0 || (Array.isArray(a) && a.includes(0)) ? def : a; }
  const a = await think0(s); B.fa.push(B.fmt === 'r' ? null : faEnc(actIx(a))); return a;
}
/* planning per format: positions judged by the network that learned from real battles (winVal), the other side's choices drawn as its AI might make them.
   Against the old planning (posVal): 66.5% / 60.5% in Champions; against BB2's bosses 83 -> 86% and 57 -> 61% (tools/champions/people, ab_plan.js and ab_plan_bb2.js) */
const PLP = {d:{vn:1, os:1, t:2, R:[[99, 3], [10, 5], [4, 10]]}, s:{vn:1, os:1, t:4, R:[[99, 6], [5, 10], [3, 20]]}};
if (!RU.foeDSW) { PLP.s.t = 7; PLP.d.t = 4; } /* BB2 and the main games: looking further ahead wins more against bosses (singles +2, doubles +1.5 points); no difference in Champions */
async function think0(s) {
  if (s === 1 && PFO) { const a = PFO; PFO = null; return ixAct(a); }
  const def = chooseAI(s);
  if (PLD || !(AIV[s] & 1024) || (B.quiet && !PLN.all) || B.fmt === 'r' || B.over) return def;
  if (!PLN.all) await null; /* let the screen draw the real battle before the copies take its place */
  const live = B, keepR = RNG, keepV = AIV.slice(), keepL = PLN, keepG = PNP.g; PLD = 1; PLN = Object.assign({}, PLN, PLP[multi() ? 'd' : 's'], PLN.by && PLN.by[s]); if (PLN.mod != null) AIV[1 - s] = PLN.mod;
  try {
    const seed = ((B.seed || 0) ^ (B.turn * 7793 + 4217 + s * 131)) >>> 0; RNG = mulberry(seed);
    const opts = masked(1 - s, () => planOpts(s)); if (opts.length < 2) return def;
    const d0 = actIx(def), dk = ixKey(d0), uo = o => [].concat(o).reduce((t, a) => t + (a && a.v || 0), 0), um = Math.max(...opts.map(uo)), C = opts.map(o => ({a:actIx(o), q:Math.max(-5, uo(o) - um)})); let me = C.find(c => ixKey(c.a) === dk); if (!me) { me = {a:d0, q:0}; C.push(me); }
    for (const c of C) { c.v = []; }
    if (PLN.os) { PNP.g = [0, 0]; PNP.g[1 - s] = PLN.os; }
    const base = simCopy(1 - s);
    const run = async (c, i) => {
      B = base; B = simCopy(); RNG = mulberry(seed + 1 + i * 7919);
      if (s === 0) { await doTurn(ixAct(c.a)); } else { const p = chooseAI(0); PFO = c.a; await doTurn(p); PFO = null; }
      for (let t = 1; t < PLN.t && !B.over; t++) await doTurn(chooseAI(0));
      const w = winVal(s); c.v.push(w == null ? posVal(s) : w);
    };
    const mean = c => c.v.reduce((a, b) => a + b, 0) / c.v.length + PLN.pr * c.q;
    /* a few looks at everything, then more at the ones that did best; on a slow phone it stops after PLN.ms and takes the best so far */
    let top = C; const t0 = performance.now(), late = () => !PLN.all && performance.now() - t0 > PLN.ms;
    plan: for (const [k, n] of PLN.R) {
      top = top.slice().sort((a, b) => b.v.length && a.v.length ? mean(b) - mean(a) : 0).slice(0, k); if (!top.includes(me)) top.push(me);
      const i0 = me.v.length; for (let i = i0; i < i0 + n; i++) { for (const c of top) await run(c, i); if (late()) break plan; }
    }
    top.sort((a, b) => mean(b) - mean(a)); const best = top[0];
    B = live;
    if (PLN.log) PLN.log.push([ixKey(best.a), dk, mean(best) - mean(me)]);
    return best === me || mean(best) - mean(me) < PLN.mg ? def : ixAct(best.a);
  } catch (e) { console.warn('think', e); B = live; return def; } finally { B = live; RNG = keepR; AIV = keepV; PLN = keepL; PNP.g = keepG; PLD = 0; PFO = null; }
}
/* ---------- judging one turn of a battle that was really played (a Showdown replay) ----------
   d = the position as plain data, your side first: {f, turn, wx, ter, tr, s:[{a, tw, hz, scr, mega, m:[{v: set, hp in %, st, b, pr, sub, lk, fr, itg, un}]}]} */
function fromPos(d) {
  const sides = d.s.map((Q, s) => { const ms = Q.m.map(q => { const m = mkP(q.v, q.v.lv); m.side = s; if (q.un) { m.un = 1; return m; }
      m.hp = q.hp <= 0 ? 0 : Math.max(1, Math.round(m.max * q.hp / 100)); m.s = q.st || ''; if (q.b) m.b = q.b.slice(); m.protN = q.pr ? 1 : 0; if (q.sub) m.sub = Math.floor(m.max / 4); m.fresh = q.fr ? 1 : 0; if (q.itg) m.it = ''; if (q.dis) m.dis = {k:q.dis, n:2}; if (q.tnt) m.taunt = 2; if (q.cf) m.conf = 2; if (q.ps) m.perish = q.ps; if (q.cm) m.cmd = 1; if (q.enc) m.enc = 2;
      if (q.lk) { m.lastMv = m.mv.find(x => x.k === q.lk) || null; if ((m.it || '').startsWith('Choice') && m.lastMv) m.lock = q.lk; } return m; });
    const sd = side(ms); sd.act = Q.a.slice(); sd.a = sd.act[0]; sd.tw = Q.tw || 0; Object.assign(sd.haz, Q.hz || {}); sd.scr = Object.assign({}, Q.scr); if (Q.mega) sd.mega = 1; return sd; });
  B = {sides, fmt:d.f, wx:d.wx || '', wxT:d.wx ? d.wxT || 3 : 0, ter:d.ter || '', terT:d.ter ? d.terT || 3 : 0, tr:d.tr || 0, turn:d.turn, log:[], quiet:1, autoP:1, over:0, win:0, fb:{}, opp:0, rec:[], reps:[], luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, hazD:0, used:new Set(), actor:-1, pMiss:0, pFail:0, fUsed:null, lead:0, firsts:[], review:null, dmv:{}, smv:{}};
  fabSet(); return B;
}
const JDG = {R:[[99, 4], [8, 12], [3, 28]], t:1, last:60}; /* one turn, then winVal: longer play-outs fitted real battles worse (tools/champions/people/check_judge.js) */
/* mine: what you did, one entry per place: {m: move key, t: [side, index]} or {w: index} or null (not known: it never got to move).
   Answer: v = your chances before the turn, L = [{a, p}] the choices tried, best first, me / best = both played on the same fresh dice, se = how sure that is */
async function judge0(mine, seed) {
  const live = B, keepR = RNG, keepL = PLN, keepG = PNP.g; PLD = 1; PLN = Object.assign({}, PLN, {by:null, vn:1}); PNP.g = [0, 1];
  try {
    RNG = mulberry(seed); const M = multi(), foeS = 1, v0 = winVal(0), base = simCopy(foeS), one = a => { const x = actIx(a); return M ? x : [x]; };
    const same = (c, a) => !c || (!!a && (c.w != null ? a.sw === c.w : a.mv != null && a.mv.k === c.m && (!c.t || !a.t || spreadMv(a.mv) || !(a.mv.c || targetsFoe(a.mv)) || (c.t[0] === a.t[0] && c.t[1] === a.t[1]))));
    let O = masked(foeS, () => planOpts(0)).map(one); const def = one(chooseAI(0)); if (!O.some(o => ixKey(o) === ixKey(def))) O.push(def);
    const known = mine.some(c => c), fit = o => mine.every((c, i) => same(c, o[i]));
    if (known && !O.some(fit)) { const mk = (c, i) => { if (!c) return def[i] || null; if (c.w != null) return {sw:c.w, vs:3}; const A = M ? B.sides[0].mons[B.sides[0].act[i]] : act(0), mv = A && A.mv.find(x => x.k === c.m); return mv ? {mv, t:c.t && B.sides[c.t[0]].mons[c.t[1]] ? c.t : def[i] && def[i].t || [1, M ? B.sides[1].act[0] : B.sides[1].a]} : null; }; const o = mine.map(mk); if (o.some((a, i) => mine[i] && !a)) return {v:v0, L:[]}; O.push(o); }
    const C = O.map(o => ({o, v:[]})), mean = c => c.v.reduce((a, b) => a + b, 0) / c.v.length;
    const run = async (c, i) => { B = base; B = simCopy(); RNG = mulberry(seed + 1 + i * 7919); await doTurn(ixAct(M ? c.o : c.o[0])); for (let t = 1; t < JDG.t && !B.over; t++) await doTurn(chooseAI(0)); return winVal(0); };
    let top = C, i0 = 0; for (const [k, n] of JDG.R) { if (i0) { const my = top.filter(c => known && fit(c.o)).sort((a, b) => mean(b) - mean(a))[0]; top = top.slice().sort((a, b) => mean(b) - mean(a)).slice(0, k); if (my && !top.includes(my)) top.push(my); } for (let i = i0; i < i0 + n; i++) for (const c of top) c.v.push(await run(c, i)); i0 += n; }
    top.sort((a, b) => mean(b) - mean(a)); const enc = o => o.map(a => !a ? 0 : a.sw != null ? {w:a.sw} : {m:a.mv.k, t:a.t}), out = {v:v0, L:top.map(c => ({a:enc(c.o), p:mean(c)}))};
    if (known) { const my = top.find(c => fit(c.o)), best = top[0]; out.my = enc(my.o); out.same = my === best ? 1 : 0; let a = 0, b = 0, q = 0; for (let i = 0; i < JDG.last; i++) { const x = await run(my, 9000 + i), y = my === best ? x : await run(best, 9000 + i); a += x; b += y; q += (y - x) * (y - x); } const n = JDG.last, d = (b - a) / n; out.me = a / n; out.best = b / n; out.se = Math.sqrt(Math.max(0, q / n - d * d) / n); }
    return out;
  } finally { B = live; RNG = keepR; PLN = keepL; PNP.g = keepG; PLD = 0; PFO = null; }
}
/* the position is set up here and judged in a worker (several turns at the same time), or in the page without workers */
async function judge(d, mine, seed) {
  await loadFx(); const kb = B, kr = RNG; let w; try { RNG = mulberry(seed); fromPos(d); w = wireB(); } finally { B = kb; RNG = kr; }
  const P = poolGet(), r = P ? await P.run({t:'judge', one:w, mine, seed, v:AIV}) : null; if (r) return r;
  while (B && !B.quiet && !B.over) await new Promise(q => setTimeout(q, 200)); /* a battle is being played: it goes first */
  const k2 = B, r2 = RNG; try { B = unwire(w.B, new Set()); return await judge0(mine, seed); } finally { B = k2; RNG = r2; }
}
/* rotation: rotate to whichever of the three has the best matchup, then pick its move */
function chooseAIr(s) {
  const sd = B.sides[s], D = act(1 - s), cur = act(s);
  if (cur.rech || cur.chg) return {type:'move', mv:cur.mv.find(x => x.k === cur.chg) || cur.lastMv || cur.mv[0]};
  let bk = sd.act.indexOf(sd.a), bv = -1e9;
  sd.act.forEach((i, k) => { const m = sd.mons[i]; if (!m || m.hp <= 0) return; const v = swScore(m, D) + (m === cur ? 18 : 0); if (v > bv) { bv = v; bk = k; } });
  const keep = sd.a; sd.a = sd.act[bk];
  try { const A = act(s), o = usable(A).map(mv => ({mv, v:score(A, D, mv) + RNG() * 8})).sort((a, b) => b.v - a.v); return {type:'move', mv:o[0].mv, rot:bk}; } finally { sd.a = keep; }
}
function swScore(m, O) {
  const off = O && O.hp > 0 ? bestEst(m, O).avg / O.hp : 0, def = O && O.hp > 0 ? bestEst(O, m).avg / m.hp : 0, fast = O ? faster(m, O) : true;
  return Math.min(off, 1.2) * 100 - Math.min(def, 1.2) * 70 + (fast ? 15 : 0) + (off >= 1 && fast ? 60 : 0) + (def >= 1 && !(off >= 1 && fast) ? -50 : 0) + m.hp / m.max * 10;
}
const pickSwitch = (s, slot) => masked(1 - s, () => asMega(s, () => pickSwitch0(s, slot)));
function pickSwitch0(s, slot) {
  const sd = B.sides[s], O = act(1 - s), ok = new Set(bench(s, slot)); let best = -1, bv = -1e9;
  sd.mons.forEach((m, i) => {
    if (m.hp <= 0 || !ok.has(i)) return;
    const v = swScore(m, O);
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}
const ask = (s, slot) => B.pvp ? pvAsk(s, slot) : (s === 1 || B.autoP || (B.fmt === 'm' && slot === 1)) ? Promise.resolve(pickSwitch(s, slot)) : new Promise(res => { const ctx = B.fmt === 's' || !B.fmt ? repSnap() : null, done = i => { if (ctx) { ctx.ch = i; ctx.sim = B.repSim && B.repSim[B.turn] || null; B.reps.push(ctx); } if (B.picks) B.picks.push(i); if (!AUTO) fbNote({rep:slot == null ? -1 : slot, a:{t:'s', to:i}}); res(i); };
  if ((REPLAY && !(REPLAY.stop && REPLAY.i >= REPLAY.picks.length)) || AUTO) { const i = REPLAY ? REPLAY.picks[REPLAY.i++] : null; done(i != null && B.sides[0].mons[i] && B.sides[0].mons[i].hp > 0 ? i : withDice(() => pickSwitch(s, slot))); return; }
  holdView(); replay().then(() => { NEED = {slot, res:done}; render(); }); });


/* ---------- past battles (kept on this device only) ---------- */
const HK = window.GAME.id + 'hist'; let HOPEN = 0, HCLR = 0;
const histGet = () => { try { const v = JSON.parse(localStorage.getItem(HK) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const histSet = L => { try { localStorage.setItem(HK, JSON.stringify(L.slice(0, 50))); } catch (e) {} };
function histRec() {
  if (!B || B.quiet || B.hr || REPLAY || B.pvp) return; B.hr = 1;
  const b = X.BOSS[B.opp] || {}, L = histGet(), M = multiI(), e = {d:Date.now(), bc:b.bc || '', bn:b.bn || '', c:b.cap || '', f:B.fmt || 's', w:B.win ? 1 : 0, t:B.turn, l:B.ld || [], k:alive(B.sides[0]).filter(m => !m.ally).length, a:B.autoP ? 1 : 0};
  if (M && M.partner && M.fo) { e.o = M.fo; e.p = M.partner.n; }
  L.unshift(e);
  histSet(L);
  if (X.onEnd) try { X.onEnd({opp:B.opp, win:B.win, auto:B.autoP, turn:B.turn, left:e.k, lead:B.lead, ko:Object.entries(B.koBy).filter(([k]) => k[0] === '0').map(([k, v]) => [k.slice(2), v])}); } catch (er) { console.warn(er); }
}
const hName = h => h.o ? h.o.map(x => X.BT(x)).join(' + ') : X.BT({bc:h.bc, bn:h.bn});
const hSame = (h, b) => !!b && h.bc === (b.bc || '') && h.bn === (b.bn || '') && h.c === (b.cap || '');
function histRecH(b) {
  if (!b || !b.bn) return '';
  const L = histGet().filter(h => hSame(h, b)); if (!L.length) return '';
  const w = L.filter(h => h.w).length;
  return `<p class="sm mu hrec">📜 ${E(tr('hsRec', hName(L[0]), w, L.length - w))}</p>`;
}
function histH() {
  const L = histGet(), dl = document.documentElement.lang || undefined;
  const dd = t => { try { return new Date(t).toLocaleDateString(dl, {day:'numeric', month:'short'}); } catch (e) { return ''; } };
  const row = h => `<li><b>${h.w ? '✅' : '❌'} ${E(hName(h))}</b>${h.p ? ` <span class="mu">· 🤝 ${E(X.LTN ? X.LTN(h.p) : h.p)}</span>` : ''} <span class="mu">· ${E(dd(h.d))}${h.a ? ' · 🤖' : ''}</span><br><span class="mu">${E([fmtLbl(h.f), h.l.length ? tr('hsLead', h.l.map(LP).join(' + ')) : '', tr('hsTurns', h.t), tr('hsLeft', h.k)].filter(Boolean).join(' · '))}</span></li>`;
  return `<details class="hist c"${HOPEN ? ' open' : ''}><summary>📜 ${E(tr('hsT', L.length))}</summary>${L.length ? histRecH(X.BOSS[OPP]) + `<ul class="hsl sm">${L.slice(0, 12).map(row).join('')}</ul><div class="tb"><button data-q="hclr">${E(tr(HCLR ? 'hsClr2' : 'hsClr'))}</button></div>` : `<p class="sm mu">${E(tr('hsNone'))}</p>`}</details>`;
}
document.addEventListener('toggle', e => { const c = e.target && e.target.classList; if (!c) return; if (c.contains('hist')) HOPEN = e.target.open ? 1 : 0;  }, true);

/* ---------- turn loop ---------- */
function checkEnd() {
  const a0 = alive(B.sides[0]).length, a1 = alive(B.sides[1]).length;
  if (a0 && a1) return false;
  B.over = 1; B.win = !a1 && a0 ? 1 : 0; if (B.pvp && !a0 && !a1) B.draw = 1; else log(B.win ? 'lgWin' : 'lgLose'); histRec(); return true;
}
const checkOver = () => !alive(B.sides[0]).length || !alive(B.sides[1]).length;
function residual() {
  const ord = (multi() ? [...field(0), ...field(1)] : [0, 1].map(act)).filter(m => m && m.hp > 0).sort((a, b) => speed(b) - speed(a));
  for (const s of [0, 1]) { const sd = B.sides[s], q = sd.fs; if (q && --q.t <= 0) { sd.fs = null; const D = sd.mons[(sd.act || [sd.a])[Math.min(q.k, (sd.act || [sd.a]).length - 1)]]; if (D && D.hp > 0) { const [t] = mtype(q.A, q.mv), e = effOf(q.A, D, q.mv, t); log('lgHurtBy', M(D), V(q.mv)); if (!e) log('lgImm', M(D)); else { const h0 = D.hp; hurt(D, calc(q.A, D, q.mv, {crit:0, roll:85 + rnd(16), eff:e}), q.A); log('lgDmg', M(D), Math.round((h0 - D.hp) / D.max * 1000) / 10); } } } }
  if (checkOver()) return;
  if (B.wx && !B.wxS && --B.wxT <= 0) { B.wx = ''; log('lgWxEnd'); }
  if (B.ter && --B.terT <= 0) { log('lgTerEnd', V({n:TERN[B.ter]})); B.ter = ''; }
  const w = wx();
  for (const m of ord) {
    if (m.hp <= 0) continue;
    if (terOn(m, 'grassy') && m.hp < m.max && heal(m, m.max / 16)) log('lgGrassH', M(m));
    if (w === 'sand' && !has(m, 'Rock', 'Ground', 'Steel') && !['sandveil','sandrush','sandforce','overcoat','magicguard'].includes(m.ab) && m.it !== 'Safety Goggles') { log('lgSandD', M(m)); hurt(m, m.max / (GN === 2 ? 8 : 16), null); }
    if (w === 'hail' && !RU.snow && !has(m, 'Ice') && !['icebody','snowcloak','slushrush','overcoat','magicguard'].includes(m.ab) && m.it !== 'Safety Goggles') { log('lgHailD', M(m)); hurt(m, m.max / 16, null); }
    if (m.hp > 0 && ((w === 'hail' && m.ab === 'icebody') || (w === 'rain' && m.ab === 'raindish')) && heal(m, m.max / 16)) log('lgAbHeal', M(m), Ab(m.abN));
    if (m.hp > 0 && m.ab === 'dryskin' && w === 'rain' && heal(m, m.max / 8)) log('lgAbHeal', M(m), Ab(m.abN));
    if (m.hp > 0 && (m.ab === 'dryskin' || m.ab === 'solarpower') && w === 'sun' && m.ab !== 'magicguard') { log('lgAb', M(m), Ab(m.abN)); hurt(m, m.max / 8, null); }
  }
  for (const s of [0, 1]) { const sd = B.sides[s], m = act(s); if (sd.wish && --sd.wish.t <= 0) { if (m && m.hp > 0 && heal(m, sd.wish.hp)) log('lgWish', {m:1, s, n:sd.wish.n}); sd.wish = null; } }
  for (const m of ord) {
    if (m.hp <= 0) continue;
    if (m.it === 'Leftovers' && heal(m, m.max / 16)) log('lgItemHeal', M(m), I(m.it));
    if (m.it === 'Black Sludge') { if (has(m, 'Poison')) { if (heal(m, m.max / 16)) log('lgItemHeal', M(m), I(m.it)); } else if (m.ab !== 'magicguard') { log('lgHurtBy', M(m), I(m.it)); hurt(m, m.max / 8, null); } }
    if (m.hp > 0 && m.ring && heal(m, m.max / 16)) log('lgRingHeal', M(m));
    const o = multi() ? field(1 - m.side)[0] : act(1 - m.side);
    if (m.hp > 0 && m.seed && o && o.hp > 0 && m.ab !== 'magicguard') { log('lgSeedD', M(m)); const d = hurt(m, m.max / (GN === 1 ? 16 : 8), o); if (o.hp > 0) heal(o, d); }
    if (m.hp > 0 && m.ab !== 'magicguard') {
      if (m.s === 'brn') { log('lgBrnD', M(m)); hurt(m, m.max / (GN > 1 && GN < 7 ? 8 : 16), m.lastBy); }
      else if (m.s === 'psn' || m.s === 'tox') {
        if (m.ab === 'poisonheal') { if (heal(m, m.max / 8)) log('lgAbHeal', M(m), Ab(m.abN)); }
        else { m.tox = m.s === 'tox' ? Math.min(15, m.tox + 1) : 0; log('lgPsnD', M(m)); hurt(m, m.s === 'tox' ? m.max * m.tox / 16 : m.max / (GN === 1 ? 16 : 8), m.lastBy); }
      }
    }
    if (m.hp > 0 && m.salt && m.ab !== 'magicguard') { log('lgHurtBy', M(m), V({n:'Salt Cure'})); hurt(m, m.max / (has(m, 'Water', 'Steel') ? (RU.salt ? 8 : 4) : (RU.salt ? 16 : 8)), o); }
    if (m.hp > 0 && m.s === 'slp' && (multi() ? field(1 - m.side) : [o]).some(x => x && x.hp > 0 && x.ab === 'baddreams') && m.ab !== 'magicguard') { log('lgHurtBy', M(m), Ab('Bad Dreams')); hurt(m, m.max / 8, o); }
    if (m.hp > 0 && m.ab !== 'magicguard' && (multi() ? field(1 - m.side) : [o]).some(x => x && x.hp > 0 && x.ab === 'endlessnightmare')) { log('lgHurtBy', M(m), Ab('Endless Nightmare')); hurt(m, m.max / (m.s === 'slp' ? 8 : 16), o); }
    if (m.ngt && m.s !== 'slp') m.ngt = 0; if (m.hp > 0 && m.ngt && m.ab !== 'magicguard') { log('lgCurseD', M(m)); hurt(m, m.max / 4, o); }
    if (m.hp > 0 && m.curse) { log('lgCurseD', M(m)); hurt(m, m.max / 4, o); }
    if (m.hp > 0 && m.bind) { if (--m.bind <= 0) log('lgBindEnd', M(m)); else if (m.ab !== 'magicguard') { log('lgBindD', M(m)); hurt(m, m.max / (GN < 6 ? (m.bindB ? 8 : 16) : m.bindB ? 6 : 8), o); } }
    if (m.hp > 0 && m.yawn && --m.yawn <= 0) inflict(m, 'slp', null, 0);
    if (m.taunt && --m.taunt <= 0) log('lgTauntEnd', M(m));
    if (m.enc && --m.enc <= 0) log('lgEncEnd', M(m));
    if (m.hp > 0 && m.perish) { m.perish--; log('lgPerN', M(m), m.perish); if (!m.perish) { m.lastBy = null; m.hp = 0; faint(m); continue; } }
    if (m.dis && --m.dis.n <= 0) m.dis = null;
    if (m.tc) m.tc--; if (m.hb) m.hb--; if (m.mgr) m.mgr--;
    if (m.hp > 0 && m.s && ((m.ab === 'shedskin' && RNG() < 1 / 3) || (m.ab === 'hydration' && wx() === 'rain'))) { log('lgAb', M(m), Ab(m.abN)); m.s = ''; log('lgCure', M(m)); }
    if (m.hp > 0 && m.ab === 'healer') for (const x of allies(m)) if (x.s && RNG() < (RU.healer || .3)) { log('lgAb', M(m), Ab(m.abN)); x.s = ''; log('lgCure', M(x)); }
    if (m.hp > 0 && m.ab === 'harvest' && !m.it && m.ate && (wx() === 'sun' || RNG() < .5)) { m.it = m.ate; m.ate = ''; log('lgAb', M(m), Ab(m.abN)); pinch(m); }
    if (m.hp > 0 && m.ab === 'cudchew' && m.ate && m.ateT === B.turn - 1) { const it = m.ate; m.ate = ''; log('lgAb', M(m), Ab(m.abN)); berryFx(m, it); }
    if (m.hp > 0 && m.ab === 'moody') { const u = [1,2,3,4,5].filter(i => m.b[i] < 6), up = u.length ? u[rnd(u.length)] : 0, d = [1,2,3,4,5].filter(i => i !== up && m.b[i] > -6), dn = d.length ? d[rnd(d.length)] : 0; log('lgAb', M(m), Ab(m.abN)); boost(m, [...(up ? [[up, 2]] : []), ...(dn ? [[dn, -1]] : [])], null); }
    if (m.hp > 0 && m.ab === 'speedboost' && !m.fresh) { log('lgAb', M(m), Ab(m.abN)); boost(m, [[5, 1]], null); }
    if (m.hp > 0 && !m.s && m.it === 'Flame Orb') inflict(m, 'brn', null, 0);
    if (m.hp > 0 && !m.s && m.it === 'Toxic Orb') inflict(m, 'tox', null, 0);
  }
  for (const s of [0, 1]) {
    const sd = B.sides[s];
    for (const k of ['reflect','lightscreen','auroraveil']) if (sd.scr[k] && --sd.scr[k] <= 0) log('lgScrEnd', V({n:{reflect:'Reflect', lightscreen:'Light Screen', auroraveil:'Aurora Veil'}[k]}), SD(s));
    if (sd.tw && --sd.tw <= 0) log('lgTWEnd', SD(s));
    if (sd.lc && --sd.lc <= 0) log('lgLCEnd', SD(s));
    if (sd.sg) sd.sg--; if (sd.mist) sd.mist--;
  }
  if (B.grv && --B.grv <= 0) log('lgGravEnd');
  if (B.flk) B.flk--;
  if (GM() === 'dmax') gimTurn();
  if (B.tr && --B.tr <= 0) log('lgTREnd');
  mimic();
  for (const s of [0, 1]) { B.sides[s].wg = 0; B.sides[s].qg = 0; for (const m of (B.fmt && B.fmt !== 's' ? actsOf(s) : [act(s)])) if (m) { m.prot = 0; m.endure = 0; m.flinch = 0; m.hitThis = null; m.fresh = 0; m.moved = 0; m.hh = 0; m.fm = 0; m.quash = 0; m.mcoat = 0; m.elec = 0; m.ay = 0; if (m.hp > 0 && m.ab === 'hungerswitch') m.hang = m.hang ? 0 : 1; if (m.fmH !== undefined || m.ab === 'schooling' || m.ab === 'shieldsdown') hpForm(m); } }
}
async function replace() {
  if (B.pvp) return pvReplace();
  if (multi()) {
    for (const s of [0, 1]) { const sd = B.sides[s]; for (let k = 0; k < sd.act.length; k++) { if (sd.mons[sd.act[k]].hp > 0 || !bench(s, k).length) continue; const to = await ask(s, k); sendIn(s, to, 1, k); } }
    if (B.fmt === 't') for (const s of [0, 1]) { const sd = B.sides[s], F = field(s); if (F.length === 1 && sd.act.length === 3) { const k = slotOf(F[0]); if (k !== 1) { [sd.act[1], sd.act[k]] = [sd.act[k], sd.act[1]]; log('lgShift', M(F[0])); } } }
    for (const m of [...field(0), ...field(1)].filter(m => m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
    return;
  }
  if (B.fmt === 'r') {
    for (const s of [0, 1]) { const sd = B.sides[s]; if (sd.mons[sd.a].hp > 0) continue; const k = sd.act.indexOf(sd.a);
      if (bench(s).length) { const to = await ask(s, k); sendIn(s, to, 1, k); }
      else { const i = sd.act.find(j => sd.mons[j].hp > 0); if (i != null) { sd.a = i; log('lgRot', M(sd.mons[i])); } } }
    for (const m of [0, 1].map(act).filter(m => m.hp > 0 && m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
    return;
  }
  for (let g = 0; g < 12; g++) {
    let any = 0;
    for (const s of [0, 1]) {
      if (act(s).hp > 0 || !alive(B.sides[s]).length) continue;
      const to = await ask(s); sendIn(s, to, 1); any = 1;
      if (s === 1 && B.reps && B.reps.length) { const c = B.reps[B.reps.length - 1]; if (c.dko && !c.F && c.t === B.turn) { c.F = act(1); c.vs = c.opts.map(o => ({i:o.i, off:bestEst(o.m, c.F), def:bestEst(c.F, o.m)})); } }
    }
    if (!any) break;
  }
  const ms = [0, 1].map(act).filter(m => m.hp > 0 && m.fresh).sort((a, b) => speed(b) - speed(a));
  for (const m of ms) entry(m);
}
/* the player's choice in a form that still means the same thing in a rebuilt battle */
const actEnc1 = (a, P) => !a ? null : a.type === 'switch' ? {t:'s', to:a.to} : {t:'m', i:P && a.mv ? P.mv.indexOf(a.mv) : -1, k:a.mv ? a.mv.k : '', mega:a.mega ? 1 : 0, g:a.g ? 1 : 0, ai:a.ai ? 1 : 0, tg:a.tg ? [a.tg.side, B.sides[a.tg.side].mons.indexOf(a.tg)] : null, rot:a.rot};
function actEnc(a) { const sd = B.sides[0]; if (Array.isArray(a)) return {t:'M', L:a.map((x, k) => actEnc1(x, sd.mons[sd.act[k]]))}; return actEnc1(a, B.fmt === 'r' && a.rot != null ? sd.mons[sd.act[a.rot]] : act(0)); }
function actDec1(c, P) {
  if (!c) return null; if (c.t === 's') return {type:'switch', to:c.to};
  const mv = P && c.i >= 0 && P.mv[c.i] ? P.mv[c.i] : c.k === 'struggle' ? struggle() : P && (P.mv.find(x => x.k === c.k) || P.lastMv || P.mv[0]);
  const o = {type:'move', mv, mega:c.mega, ai:c.ai}; if (c.g) o.g = 1; if (c.tg) o.tg = B.sides[c.tg[0]].mons[c.tg[1]] || null; if (c.rot != null) o.rot = c.rot; return o;
}
function actDec(c) { const sd = B.sides[0]; if (c.t === 'M') return c.L.map((x, k) => actDec1(x, sd.mons[sd.act[k]])); return actDec1(c, B.fmt === 'r' && c.rot != null ? sd.mons[sd.act[c.rot]] : act(0)); }
/* the AI choosing for you uses its own dice, so rebuilt battles stay the same */
function withDice(f) { const keep = RNG; try { RNG = Math.random; return f(); } finally { RNG = keep; } }
/* your side's turn as the computer plays it, Mega Evolution included */
async function aiActs() {
  const sd = B.sides[0], a = await withDiceA(() => think(0)), mk = (x, P) => x && x.type === 'move' ? Object.assign(x, {ai:1, mega:P && canMega(P) ? 1 : 0}) : x;
  return Array.isArray(a) ? a.map((x, k) => mk(x, sd.mons[sd.act[k]])) : mk(a, B.fmt === 'r' && a.rot != null ? sd.mons[sd.act[a.rot]] : act(0));
}
async function playToEnd() {
  AUTO = 1; PSEL = null; RSEL = null; NEED = null; MEGA = 1; GIMU = 0;
  try {
    for (let i = 0; i < 400 && B && !B.over; i++) {
      await doTurn(await aiActs());
    }
  } finally { AUTO = 0; }
  if (B) { faintOrder(B.log, B.pl || 0); B.pl = B.log.length; HPV = new WeakMap(); }
}
const withDiceA = async fn => { const keep = RNG; RNG = Math.random; try { return await fn(); } finally { RNG = keep; } };
function pickAI(s, i) { const keep = RNG; try { RNG = Math.random; const a = chooseAI(s); return i == null ? a : a[i]; } finally { RNG = keep; } }
async function doTurn(pAct) {
  if (B.pvp && !await pvTurn(pAct)) return;
  if (B.acts && !B.quiet) B.acts.push(actEnc(pAct));
  if (!B.quiet && !B.pvp && !B.autoP && !AUTO && pAct) fbNote({a:actEnc(pAct)});
  const r = B.quiet || B.pvp || (B.fmt && B.fmt !== 's') ? null : snap(pAct);
  B.fUsed = null; B.pMiss = 0; B.pFail = 0;
  await turnCore(pAct);
  B.actor = -1;
  if (B.pvp) return pvSync();
  if (r) { finish(r); B.rec.push(r); }
  if (B.over && !B.quiet && !B.review) B.review = B.fmt && B.fmt !== 's' ? reviewM() : review();
}
/* Quick Claw and Quick Draw: sometimes first within the same priority */
const qClaw = m => (m.it === 'Quick Claw' && RNG() < .2) || (m.ab === 'quickdraw' && RNG() < .3) ? .5 : 0;
async function turnCore(pAct) {
  if (multi()) return turnMulti(pAct);
  B.turn++; log('lgTurn', B.turn);
  let fAct = await think(1); const acts = [[0, pAct], [1, fAct]];
  if (B.fmt === 'r') for (const [s, a] of acts) if (a && a.rot != null && a.type === 'move') { const sd = B.sides[s], i = sd.act[a.rot]; if (i != null && i !== sd.a && sd.mons[i].hp > 0) { sd.a = i; log('lgRot', M(sd.mons[i])); } }
  const done = new Set();
  for (const [s, a] of acts) if (a.type === 'switch') {
    /* Pursuit catches a Pokémon that is switching out, at double power */
    const q = acts[1 - s][1], Q = act(1 - s), me = act(s);
    if (q.type === 'move' && q.mv.k === 'pursuit' && Q.hp > 0 && me.hp > 0 && !done.has(q)) { done.add(q); B.purs = 1; B.actor = 1 - s; await useMove(Q, me, q.mv, {first:1, dAct:a}); B.purs = 0; B.actor = -1; if (checkEnd()) return; if (me.hp <= 0) continue; }
    if (s === 0) swMark(a.to); if (a.vs) vswMark(s, a.to, act(s), a.vs); switchOut(s); sendIn(s, a.to); }
  /* something from the bag (only in the test battles of Live, watch): {hp, cure}, comes before every move */
  if (pAct && pAct.type === 'bag') { const m = act(0), g = pAct.bag; if (m && m.hp > 0) { if (g.hp) m.hp = Math.min(m.max, m.hp + g.hp); if (g.cure) { m.s = ''; m.sT = 0; } } }
  if (B.pSw && B.pSw.t === B.turn) B.pSw.fa = B.sides[1].a;
  if (B.pvp) acts.filter(([s, a]) => a && a.type === 'move' && a.mega && canMega(act(s))).map(x => act(x[0])).sort((a, b) => speed(b) - speed(a)).forEach(m => megaCheck(m, 1));
  else if (pAct && pAct.type === 'move' && (pAct.mega || B.autoP || pAct.ai) && canMega(act(0))) megaCheck(act(0), 1);
  if (GM()) for (const x of acts) if (x[1].type === 'move' && !done.has(x[1])) x[1] = gimGo(act(x[0]), x[1]);
  const ms = acts.filter(x => x[1].type === 'move' && !done.has(x[1])).map(([s, a]) => ({s, a, m:act(s), pr:prio(act(s), a.mv) + qClaw(act(s)), sp:speed(act(s))}));
  ms.sort((x, y) => y.pr - x.pr || (B.tr ? x.sp - y.sp : y.sp - x.sp) || RNG() - .5);
  for (let i = 0; i < ms.length; i++) {
    const o = ms[i], A = act(o.s);
    if (A !== o.m || A.hp <= 0) continue;
    const D = act(1 - o.s), other = acts[1 - o.s][1];
    B.actor = o.s;
    B.dnc = null; await useMove(A, D, o.a.mv, {first:i === 0, dAct:other, last:i === ms.length - 1 && ms.length > 1}); if (B.dnc) await dancers(A, D);
    B.actor = -1;
    if (checkEnd()) return;
  }
  residual();
  if (checkEnd()) return;
  await replace();
  if (B.turn >= 150) { B.over = 1; B.win = 0; if (B.pvp) B.draw = 1; log('lgLong'); histRec(); }
}
/* the move's targets on the field, after redirection */
function pickTargets(A, mv, tg) {
  const foes = adjFoes(A);
  if (tg && tg !== A && tg.side === A.side && tg.hp > 0 && mv.k === 'skillswap') return [tg];
  if (SPRF.has(mv.k) || (mv.k === 'expandingforce' && terOn(A, 'psychic'))) return foes;
  if (SPRA.has(mv.k)) return foes.concat(allies(A).filter(o => !o.cmd));
  if (mv.c || targetsFoe(mv)) {
    let D = tg && tg.hp > 0 && foes.includes(tg) ? tg : null;
    if (RAGE.has(mv.k) && foes.length) D = foes[rnd(foes.length)];
    if (['counter','mirrorcoat','metalburst','comeuppance'].includes(mv.k) && A.hitThis && foes.includes(A.hitThis.by)) D = A.hitThis.by;
    const fm = A.ab === 'stalwart' || A.ab === 'propellertail' ? null : foes.find(o => o.fm);
    if (fm) D = fm;
    else if (mv.c && !ign(A)) { const [t] = mtype(A, mv); const rod = foes.find(o => (o.ab === 'lightningrod' && t === T('Electric')) || ((o.ab === 'stormdrain' || o.ab === 'stormcommander') && t === T('Water'))); if (rod) D = rod; }
    if (B.mr && A.side === 0 && tg) { if (tg.hp <= 0 && foes.length) B.mr.waste++; else if (D && D !== tg && foes.includes(tg)) B.mr.redir[D.n] = (B.mr.redir[D.n] || 0) + 1; }
    if (!D) D = foes[0] || null;
    return D ? [D] : [];
  }
  return foes.slice(0, 1);
}
async function turnMulti(pAct, fAct) {
  B.turn++; log('lgTurn', B.turn);
  const P = Array.isArray(pAct) ? pAct : chooseAI(0), F = fAct || await think(1), all = [];
  for (const [s, L] of [[0, P], [1, F]]) { const sd = B.sides[s]; L.forEach((a, k) => { const m = sd.mons[sd.act[k]]; if (a && m && m.hp > 0) all.push({s, k, m, a, ts:a.tg && slotOf(a.tg) >= 0 ? [a.tg.side, slotOf(a.tg)] : null}); }); }
  for (const o of all.filter(o => o.a.type === 'switch').sort((x, y) => speed(y.m) - speed(x.m))) { const sd = B.sides[o.s]; if (o.m.hp <= 0 || !sd.mons[o.a.to] || sd.mons[o.a.to].hp <= 0 || sd.act.includes(o.a.to)) continue; if (o.a.vs) vswMark(o.s, o.a.to, o.m, o.a.vs); switchOut(o.s, o.m); sendIn(o.s, o.a.to, 0, o.k); }
  if (B.pvp) all.filter(o => o.a.type === 'move' && o.a.mega && o.m.hp > 0 && canMega(o.m)).sort((x, y) => speed(y.m) - speed(x.m)).forEach(o => megaCheck(o.m, 1));
  else for (const o of all) if (o.s === 0 && o.a.type === 'move' && o.m.hp > 0 && (o.a.mega || B.autoP || !Array.isArray(pAct)) && canMega(o.m)) megaCheck(o.m, 1);
  if (GM()) for (const o of all) if (o.a.type === 'move' && o.m.hp > 0) o.a = gimGo(o.m, o.a);
  const ms = all.filter(o => o.a.type === 'move').map(o => { const qc = qClaw(o.m); return Object.assign(o, {qc, pr:prio(o.m, o.a.mv) + qc, sp:speed(o.m)}); });
  ms.sort((x, y) => y.pr - x.pr || (B.tr ? x.sp - y.sp : y.sp - x.sp) || RNG() - .5);
  const byMon = new Map(ms.map(o => [o.m, o.a]));
  for (let i = 0; i < ms.length; i++) {
    /* newer games: speed changes during the turn (Tailwind, Icy Wind, weather ...) count at once for everyone still to act */
    if (i && RU.dynSpeed && ms.length - i > 1) { const L = ms.splice(i); for (const x of L) { x.pr = prio(x.m, x.a.mv) + x.qc; x.sp = speed(x.m); } L.sort((x, y) => (x.m.quash || 0) - (y.m.quash || 0) || y.pr - x.pr || (B.tr ? x.sp - y.sp : y.sp - x.sp) || RNG() - .5); ms.push(...L); }
    { const j = ms.findIndex((x, n) => n >= i && x.m.ay); if (j >= 0) { ms[j].m.ay = 0; if (j > i) ms.splice(i, 0, ms.splice(j, 1)[0]); } } /* After You */
    if (ms[i].m.quash && !ms[i].q) { const q = ms[i]; if (ms.slice(i + 1).some(x => !x.m.quash && x.m.hp > 0)) { ms.splice(i, 1); q.q = 1; ms.push(q); i--; continue; } }
    const o = ms[i], A = o.m, sd = B.sides[o.s];
    if (A.hp <= 0 || A.cmd || sd.mons[sd.act[o.k]] !== A) continue;
    /* a move goes to the spot it was aimed at: whoever stands there now (after a switch, U-turn or Ally Switch) */
    const aim = o.ts ? actsOf(o.ts[0])[o.ts[1]] || null : o.a.tg, tg = pickTargets(A, o.a.mv, aim), D = tg[0] || null;
    B.actor = o.s;
    B.dnc = null; await useMove(A, D, o.a.mv, {first:D ? !D.moved : true, dAct:D ? byMon.get(D) : null, last:i === ms.length - 1 && ms.length > 1, tgts:tg}); if (B.dnc) await dancers(A, D);
    if (B.asw) { const L = B.asw; B.asw = null; for (const x of ms) if (L.includes(x.m)) x.k = slotOf(x.m); } /* Ally Switch: moves hit the spot, so now the partner */
    if (B.mr && o.s === 1 && (o.a.mv.k === 'tailwind' || o.a.mv.k === 'trickroom') && !B.mr.spd.includes(o.a.mv.n)) B.mr.spd.push(o.a.mv.n);
    B.actor = -1;
    if (checkEnd()) return;
  }
  residual();
  if (checkEnd()) return;
  await replace();
  if (B.turn >= 150) { B.over = 1; B.win = 0; if (B.pvp) B.draw = 1; log('lgLong'); histRec(); }
}
const LT0 = t => X.TY[t];

/* ---------- tested teams: for every boss, a team the simulator tested (no save, Pokémon you can have by then, level cap) ---------- */
let TT = null;
function ttLoad() { if (TT) return; TT = {}; if (RU.noTested) return; try { fetch('tested.json').then(r => r.ok ? r.json() : null).then(d => { if (d && d.T) { TT = d.T; render(); if (X.ttReady) X.ttReady(); } }).catch(() => {}); } catch (e) {} }
/* games without tested.json: the guide builds and tests the team right here when a boss is looked at (40 battles, once per visit), one boss after the other */
const LTT = new Map(); let LTB = 0;
function liveFor(bi, vi) {
  const k = bi + ':' + (vi || 0) + (X.mono ? X.mono() : ''), e = LTT.get(k); if (e) return e; if (e === 0 || !X.BOSS[bi]) return null;
  LTT.set(k, 0); setTimeout(() => liveRun(bi, vi || 0, k), 400); return null;
}
async function liveRun(bi, vi, k) {
  const busy = () => LTB || BG || BUSY || PROG || B && !B.quiet && !B.over; if (busy()) { setTimeout(() => liveRun(bi, vi, k), 1500); return; } if (X.mono && !k.endsWith(X.mono())) { LTT.delete(k); return; } LTB = 1;
  try {
    const q = await quick(X.availPool(bi), bi, vi, X.capFor(bi)); if (!q || !q.sets.length) return;
    const r = await faints(bi, vi, q.sets, q.lead, 40, 8123, () => B && !B.quiet && !B.over); if (!r) { LTT.delete(k); return; }
    const b = X.BOSS[bi]; LTT.set(k, {sets:q.sets, lead:q.lead, wr:r.w / r.n, n:r.n, sty:'safe', two:false, base:0, fmt:X.fmtOf ? X.fmtOf(b.tag) || 's' : 's', def:[], dl:null, how:await howFor(bi, vi, q.sets, q.lead, 20)});
    if (X.ttReady) X.ttReady(); if (OPP === bi && !(B && !B.quiet) && !BG && !PROG && document.getElementById('sbo') && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#sv input,#sv select'))) render();
  } catch (e) { console.warn(e); } finally { LTB = 0; }
}
function testedFor(bi, vi) {
  if (RU.live || X.mono && X.mono()) return liveFor(bi, vi); /* a mono-type run: tested.json's teams have every type */
  ttLoad(); const e = TT && TT[bi + ':' + (vi || 0)], b = X.BOSS[bi]; if (!e || !b || e.bn !== b.bn) return null;
  if (!e.S) e.S = e.sets.map(v => { const m = X.BYK.get(v.k); return m ? {m, mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1} : null; });
  if (e.S.some(x => !x)) return null;
  /* the risky team, where one was tested: the same shape, its own numbers */
  const f = STY() === 'fast' && e.f; if (f) { if (!f.S) f.S = f.sets.map(v => { const m = X.BYK.get(v.k); return m ? {m, mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1} : null; }); if (f.S.every(Boolean)) return {sets:f.S, lead:f.lead, wr:f.wr, tn:f.tn, h:f.h, sty:'fast', two:true, base:e.base, fmt:e.fmt, def:e.def || [], dl:e.dl || null, how:f.how || null}; }
  return {sets:e.S, lead:e.lead, wr:e.wr, tn:e.tn, h:e.h, sty:'safe', two:!!e.f, base:e.base, fmt:e.fmt, def:e.def || [], dl:e.dl || null, how:e.how || null};
}
/* how a team plays against a boss, from quiet test battles: its main damage moves, the support moves it really uses, the boss's biggest threat
   (also used by tools/bb2/tested_how.js for tested.json). Keeps the battle on screen as it was; yields to the page every 10 battles. */
async function howFor(bi, vi, sets, lead, n) {
  let keep = null; const put = () => { if (keep) { B = keep.B; RNG = keep.RNG; OPP = keep.OPP; VAR = keep.VAR; SFMT = keep.SFMT; LVL = keep.LVL; keep = null; } };
  const dm = {}, sm = {}, ko = {}; let w = 0, N = 0;
  try {
    for (let i = 0; i < n; i++) {
      keep = {B, RNG, OPP, VAR, SFMT, LVL};
      try {
        OPP = bi; VAR = vi || 0; SFMT = ''; LVL = X.capFor(bi); RNG = mulberry(7000 + i);
        await newBattle(1, 1, sets, lead); const b = B; if (!b) break;
        const kOf = (s, nm) => { const m = b.sides[s].mons.find(x => x.n === nm); return m && m.m ? m.m.k : null; };
        let t = 0; while (!b.over && t < 150) { await doTurn(chooseAI(0)); t++; }
        N++; if (b.win) w++;
        for (const [x, v] of Object.entries(b.dmv || {})) { const [a, mv] = x.split('|'), k = kOf(0, a); if (k && mv !== 'Struggle') dm[k + '|' + mv] = (dm[k + '|' + mv] || 0) + v; }
        for (const x in b.smv || {}) { const [a, mv] = x.split('|'), k = kOf(0, a); if (k) sm[k + '|' + mv] = (sm[k + '|' + mv] || 0) + 1; }
        for (const [x, v] of Object.entries(b.koBy || {})) if (x[0] === '1') { const k = kOf(1, x.slice(2)); if (k) ko[k] = (ko[k] || 0) + v; }
      } finally { put(); }
      if (i % 10 === 9) await new Promise(r => setTimeout(r, 0));
    }
  } finally { put(); }
  if (!N) return null;
  const th = Object.entries(ko).sort((a, b) => b[1] - a[1])[0];
  return {dm:Object.entries(dm).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k.split('|')),
    sp:Object.entries(sm).sort((a, b) => b[1] - a[1]).map(([k, v]) => [...k.split('|'), Math.round(v / N * 100)]).filter(z => z[2] >= 25).slice(0, 2),
    th:th && th[1] / N >= .3 ? [th[0], Math.round(th[1] / N * 10) / 10] : null, w:Math.round(w / N * 100) / 100};
}
/* which lead wins most against a boss: n quiet battles per lead, the same dice for every lead so the numbers compare fairly.
   Returns the win rate for each lead (null = not tested). Keeps the battle on screen as it was; yields to the page every 5 battles. */
async function leadTest(bi, vi, sets, n, only) {
  /* the state is saved right before each battle (not once at the start): a battle you start meanwhile is kept as it is */
  let keep = null; const put = () => { if (keep) { B = keep.B; RNG = keep.RNG; OPP = keep.OPP; VAR = keep.VAR; SFMT = keep.SFMT; LVL = keep.LVL; keep = null; } };
  const out = sets.map(() => null); out.ef = [];
  try {
    for (let L = 0; L < sets.length; L++) {
      if (only && !only.includes(L)) continue;
      let w = 0, N = 0, ef = 0;
      for (let i = 0; i < n; i++) {
        keep = {B, RNG, OPP, VAR, SFMT, LVL};
        try {
          OPP = bi; VAR = vi || 0; SFMT = ''; LVL = X.capFor(bi); RNG = mulberry(9100 + i);
          await newBattle(1, 1, sets, L); const b = B; if (!b) break;
          let t = 0; while (!b.over && t < 150) { await doTurn(chooseAI(0)); t++; }
          N++; if (b.win) w++; ef += leadGone(b);
        } finally { put(); }
        if (i % 5 === 4) await new Promise(r => setTimeout(r, 0));
      }
      out[L] = N ? w / N : null; out.ef[L] = N ? ef / N : 0;
    }
  } finally { put(); }
  return out;
}
/* one lineup (lead = its place in the team, or a list of places in doubles and triples) against a boss: n quiet battles, the win rate.
   Like leadTest, but for any format; off() stops it. The battle on screen stays as it is */
async function bossVs(bi, vi, sets, lead, n, sd, off, o) {
  let w = 0, N = 0, ef = 0;
  for (let i = 0; i < n; i++) {
    if (off && off()) return null; const keep = {B, RNG, OPP, VAR, SFMT, LVL};
    try {
      OPP = bi; VAR = vi || 0; SFMT = ''; LVL = X.capFor(bi); RNG = mulberry(sd + i); await loadFx(); newBattleS(1, 1, sets, lead); const b = B; if (!b) return null;
      let t = 0; while (!b.over && t < 150) { await doTurn(chooseAI(0)); t++; }
      N++; if (b.win) w++; ef += leadGone(b);
    } finally { ({B, RNG, OPP, VAR, SFMT, LVL} = keep); }
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
  if (o) o.ef = N ? ef / N : 0; return N ? w / N : null;
}
/* who of a team faints against a boss (Nuzlocke): n quiet battles with fixed dice, how often each one fainted and to whom, and the hardest single hit
   it can take from full HP, with and without a critical hit. Rows are in the order of sets. off() stops it */
async function faints(bi, vi, sets, lead, n, sd, off, sf) {
  await loadFx(); const L = sets.map(v => ({k:v.m.k, f:0, by:{}, hit:null, crit:null})); let w = 0, N = 0, dead = 0, any = 0;
  for (let i = 0; i < n; i++) {
    if (off && off()) return null; const keep = {B, RNG, OPP, VAR, SFMT, LVL};
    try {
      OPP = bi; VAR = vi || 0; SFMT = ''; LVL = X.capFor(bi); RNG = mulberry(sd + i * 7919); newBattleS(1, 1, sets, lead); const b = B; if (!b) return null;
      let t = 0; while (!b.over && t < 150) { await doTurn(sf && careful() || chooseAI(0)); t++; }
      N++; if (b.win) w++; if (b.sides[0].mons.some(m => !m.ally && m.hp <= 0)) any++;
      for (const m of b.sides[0].mons) { if (m.ally || m.hp > 0) continue; const r = L.find((x, j) => sets[j].m.d === m.m.d); if (!r) continue; r.f++; dead++; if (m.kb) r.by[m.kb] = (r.by[m.kb] || 0) + 1; }
    } finally { ({B, RNG, OPP, VAR, SFMT, LVL} = keep); }
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
  if (!N && n) return null; const Q = []; /* Q: the hardest hit of each opponent (route.js) */
  const keep = B, lvl = X.capFor(bi), F = X.bossFoes(bi, vi || 0).filter(f => f.m).map(mkF), P = sets.map(v => mkP(v, lvl));
  try {
    B = {sides:[side(P), side(F)], fmt:'s', wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
    const alone = (X.BOSS[bi] || {}).wild; /* wild ones come one at a time */
    P.forEach((p, j) => { for (const q of F) for (const mv of q.mv) { if (alone) B.sides[1].mons = [q]; if (!mv || !mv.c) continue; const e = est(q, p, mv, 1); if (!e.max) continue; const r = L[j], h = e.max / p.max, z = F.indexOf(q); if (!Q[z] || h > Q[z].hit.p) Q[z] = {hit:{j, mv:mv.n, p:h}}; if (!r.hit || h > r.hit.p) r.hit = {n:q.n, mv:mv.n, p:h};
      const ch = critChance(q, p, mv); if (!ch || fx(mv)[13] === 9 || fixedDmg(q, p, mv) != null) continue; const [t] = mtype(q, mv), ef = effOf(q, p, mv, t), c = calc(q, p, mv, {crit:1, roll:100, eff:ef}) * hitAvg(q, mv) / p.max; if (!r.crit || c > r.crit.p) r.crit = {n:q.n, mv:mv.n, p:c, ch}; } });
  } finally { B = keep; }
  return {n:N, w, any, dead:N ? dead / N : 0, L, Q};
}
/* potions before a big battle: the same n quiet battles with 0, 1, 2 … (cnt) healing items of this size (hp). One is used when the Pokémon that is out could faint next turn, lives on with it, and can't win first.
   -> [{c, w: share won, s: share of your Pokémon still standing, u: used on average}] or null (off() stops it) */
async function heals(bi, vi, sets, lead, hp, cnt, n, sd, off) {
  await loadFx(); const out = [];
  for (const c of cnt) {
    let w = 0, st = 0, u = 0; for (let i = 0; i < n; i++) {
      if (off && off()) return null; const keep = {B, RNG, OPP, VAR, SFMT, LVL};
      try {
        OPP = bi; VAR = vi || 0; SFMT = ''; LVL = X.capFor(bi); RNG = mulberry(sd + i * 7919); newBattleS(1, 1, sets, lead); const b = B; if (!b) return null; let t = 0, left = c;
        const need = () => { const P = act(0), F = act(1); if (!left || !P || !F || P.hp <= 0 || F.hp <= 0 || P.ally || P.rech || P.chg || P.hp > P.max * .6) return 0; const e = bestEst(F, P), h = Math.min(P.max, P.hp + hp); if (e.max < P.hp || h <= e.max || e.avg > hp * .85) return 0; for (const mv of usable(P)) if (mv.c && mv.a >= 95) { const q = est(P, F, mv), pr = prio(P, mv); if (q.min >= F.hp && (pr > 0 || !pr && faster(P, F))) return 0; } return 1; };
        while (!b.over && t < 150) { const h = need(); if (h) left--; await doTurn(h ? {type:'bag', bag:{hp}} : chooseAI(0)); t++; }
        const M = b.sides[0].mons.filter(m => !m.ally); if (b.win) { w++; st += M.filter(m => m.hp > 0).length / M.length; } u += c - left;
      } finally { ({B, RNG, OPP, VAR, SFMT, LVL} = keep); }
      if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
    }
    out.push({c, w:w / n, s:st / n, u:u / n});
  }
  return out;
}
/* open the simulator with this team against this boss */
function useVs(bi, vi, sets, lead, wr, ag) { OPT = {sets, lead:Array.isArray(lead) ? lead[0] : lead, wr, opp:bi, vr:vi || 0, base:null, ag /* 1 = a battle lost in the game, once more (engine/hist.js) */}; bgEdit(() => { SRC = 'opt'; LEAD = OPT.lead; OPP = bi; VAR = vi || 0; SFMT = ''; B = null; LEADM = null; leadIx(OPT.lead, Array.isArray(lead) ? lead : null); }); if (ag) LMAN = teamKey(); RES = null; NEED = null; NX = null; VIEW = null; loadFx(); }
const sameTeam = (a, b) => a.length === b.length && a.every(v => b.some(w => w.m.k === v.m.k));
function ttSetupH(sets) {
  const t = OPP >= 0 ? testedFor(OPP, VAR) : null; if (!t) return ''; const pc = w => Math.round(w * 100);
  if (SRC === 'opt' && OPT && OPT.tested) return `<p class="adv">🏆 ${E(tr('ttUsing', pc(t.wr)))}</p>`;
  if (sameTeam(t.sets, sets)) return TEAM && TEAM.fit && SRC === 'gen' ? '' : `<p class="adv">🏆 ${E(tr('ttSame', pc(t.wr)))}</p>`;
  const isDef = t.def.length === sets.length && sets.every(v => t.def.includes(v.m.k));
  if (isDef && t.wr < t.base + .05) return `<p class="adv">🏆 ${E(tr('ttGuide', pc(t.base)))}</p>`;
  return `<div class="adv"><p>🏆 ${E(isDef ? tr('ttTeam2', pc(t.wr), pc(t.base)) : tr('ttTeam', pc(t.wr)))} ${t.sets.map(v => E(LP(v.m.n))).join(', ')}.</p><div class="bar"><button class="on" data-q="ttuse">${E(tr('opUse'))}</button></div></div>`;
}
function ttUse(bi, vi) { const t = testedFor(bi, vi); if (!t) return; OPT = {sets:t.sets, lead:t.lead, wr:t.wr, opp:bi, vr:vi || 0, base:null, tested:1}; bgEdit(() => { SRC = 'opt'; LEAD = t.lead; OPP = bi; VAR = vi || 0; B = null; leadIx(t.lead); }); RES = null; NEED = null; NX = null; VIEW = null; loadFx(); render(); window.scrollTo(0, 0); }
const teamSets = () => SRC === 'real' ? X.real() : SRC === 'opt' && OPT ? OPT.sets : TEAM ? TEAM.all : [];
async function newBattle(quiet, autoP, sets, lead) { await loadFx(); return newBattleS(quiet, autoP, sets, lead); }
/* the battle setup itself, all at once (no waiting), so a quick check can build a battle without another test running in between */
function newBattleS(quiet, autoP, sets, lead) {
  let seed = null; if (!quiet) { seed = SEEDNEXT != null ? SEEDNEXT : (Math.random() * 4294967296) >>> 0; SEEDNEXT = null; RNG = mulberry(seed); }
  sets = sets || teamSets(); lead = lead == null ? (simFmt() !== 's' ? curLead(sets) : LEAD) : lead; if (!Array.isArray(lead) && lead >= sets.length) lead = 0;
  const pv = !quiet && PVP && PVP.ph === 'fight' ? PVP : null; if (pv) { sets = pv.mine.map(v => Object.assign({}, v, {lv:pv.lv})); lead = pv.f === 's' ? 0 : [0, 1]; }
  let raw = pv ? [] : X.bossFoes(OPP, VAR).filter(f => f.m);
  // a game pack may vary the opponent's lead from battle to battle (Champions: team preview, so no fixed lead)
  if (X.foeLead && !pv) raw = X.foeLead(raw, quiet ? FLN++ : seed);
  let foes = pv ? pv.fs.map(v => Object.assign(mkP(Object.assign({}, v, {lv:pv.lv}), pv.lv), {side:1})) : raw.map(mkF); if (!quiet) BFO = {s:seed, L:raw}; /* for the report and the replay: the enemy exactly as it came */
  const L0 = Array.isArray(lead) ? lead.filter(i => i < sets.length) : [lead], order = [...L0, ...sets.map((v, i) => i).filter(i => !L0.includes(i))];
  let me = order.map(i => Object.assign(mkP(sets[i], LVL), {si:i})); /* si: its slot in the team (the AI coach numbers Pokémon by it) */
  // a real battle: your Megas start in their normal form, holding the Mega Stone, ready for 🧬 Mega Evolve;
  // a quick test battle keeps only the first Mega in its Mega form (one Mega per battle)
  const mg1 = quiet ? me.findIndex(m => X.MS[m.m.k]) : -1;
  const toBase = (m, j, L) => {
    if (j === mg1) return;
    const st0 = X.MS[m.m.k]; if (!st0) return;
    const all = [...X.BYK.values()], base = X.BYK.get(m.m.hb) || all.find(x => x.d === m.m.d && !x.tag && x.k.endsWith('-0')) || all.find(x => x.d === m.m.d && !x.tag); if (!base) return;
    const v = L ? L[j] : sets[order[j]], ra = v && v._real && v._real.ab && v._real.ab.n, a = ra ? {n:ra} : X.AB[base.a[0]];
    const st = X.stats(base, m.lv, m.nat, m.ev, m.iv);
    Object.assign(m, {m:base, n:base.n, t:base.t.slice(), st, max:st[0], hp:st[0], it:st0, it0:st0});
    if (a) { m.abN = a.n; m.ab = X.norm(a.n); m.abB = a.n; }
  };
  me.forEach((m, j) => toBase(m, j)); if (pv) foes.forEach((m, j) => toBase(m, j, pv.fs));
  /* a whole place in a row (GNT): HP, PP, status and used items as they were after the last trainer; the fainted ones stand at the back */
  const gn = !quiet && GNT && GNT.i && gntOn() ? GNT.c : null; if (gn) { for (const m of me) { const c = gn[m.si]; if (!c) continue; m.hp = c.h <= 0 ? 0 : Math.max(1, Math.round(m.max * c.h)); m.s = c.s; m.sT = c.sT; m.pp = m.ppm.map((x, i) => Math.min(x, c.pp[i] == null ? x : c.pp[i])); if (c.it) { m.it = ''; m.itIn = ''; m.airB = false; } } me = me.filter(m => m.hp > 0).concat(me.filter(m => m.hp <= 0)); }
  const MI = !pv && !SFMT && (simFmt() === 'm' || simFmt() === 'd') ? multiI() : null;
  if (MI) { const A = MI.foes[0].filter(f => f.m).map(mkF), Bt = (MI.foes[1] || []).filter(f => f.m).map(mkF); A.forEach(m => m.own = 0); Bt.forEach(m => m.own = 1); foes = A.concat(Bt); if (simFmt() === 'm' && MI.partner) { me.forEach(m => m.own = 0); const pm = MI.partner.mons.filter(f => f.m).map(mkA); pm.forEach(m => { m.own = 1; m.ally = MI.partner.n; }); me = me.concat(pm); } }
  if (!quiet) WIB = null;
  const fmt = pv ? pv.f : simFmt(), n = FN[fmt] || 1;
  B = {pvp:pv ? 1 : undefined, msim:!quiet && fmt !== 's' ? [] : null, mr:!quiet && fmt !== 's' ? {ally:{}, fo:[0, 0], blk:0, prot:0, redir:{}, waste:0, spr:{}, intim:0, spd:[]} : null, sides:[side(me), side(foes)], fmt, wx:'', wxT:0, tr:0, turn:0, log:[], quiet, autoP, over:0, win:0, fb:{}, opp:OPP, rec:[], reps:[], luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, hazD:0, used:new Set(), actor:-1, pMiss:0, pFail:0, fUsed:null, lead, firsts:[me[0], foes[0]], review:null, dmv:quiet ? {} : null, smv:quiet ? {} : null};
  if (GM()) B.gok = pv ? 1 : gimOk(foes);
  if (quiet && me.some(m => X.MS[m.m.k])) B.sides[0].mega = 1;
  if (foes.some(m => m.m && m.m.tag === 'Mega' && X.MS[m.m.k])) B.sides[1].mega = 1;
  if (!quiet) { B.seed = seed; B.acts = []; B.picks = []; B.fa = []; }
  MEGA = 1; GIMU = 0; fabSet();
  log('lgVs', {bt:pv ? 'pv' : OPP});
  if (n > 1) {
    for (const s of [0, 1]) { const sd = B.sides[s], ow = sd.mons.some(m => m.own === 1); if (ow && n === 2) { sd.own = 1; const a = sd.mons.findIndex(m => (m.own || 0) === 0), b2 = sd.mons.findIndex(m => m.own === 1); sd.act = [a, b2]; sendIn(s, a, 1, 0); sendIn(s, b2, 1, 1); sd.a = a; continue; } const k = Math.min(n, alive(sd).length); sd.act = Array.from({length:k}, (x, j) => j); for (let j = 0; j < k; j++) sendIn(s, j, 1, j); sd.a = sd.act[0]; }
    (fmt === 'r' ? [act(0), act(1)] : [...field(0), ...field(1)]).sort((a, b) => speed(b) - speed(a)).forEach(m => m.hp > 0 && entry(m));
  } else {
    sendIn(0, 0, 1); sendIn(1, 0, 1);
    [act(0), act(1)].sort((a, b) => speed(b) - speed(a)).forEach(m => m.hp > 0 && entry(m));
  }
  B.ld = (n > 1 ? actsOf(0) : [act(0)]).filter(m => m && !m.ally).map(m => m.n);
  checkEnd();
  return B;
}
/* lead (optional): a fixed lead for every battle (an index, or an array of indices in doubles) */
async function autoRun(n, lead, show) {
  const res = {n, w:0, ef:0, ew:0, tw:0, h:0, left:0, fb:{}, turns:0, ko:{}, dm:{}, sm:{}, ld:{}};
  const B0n = teamSets().length, add = (r, ld) => {
    if (r.win) { res.w++; res.left += r.left; res.h += r.h / Math.max(1, B0n); res.ew += r.ef; res.tw += r.turn; }
    res.turns += r.turn; res.ef += r.ef;
    for (const [k, v] of Object.entries(r.fb)) res.fb[k] = (res.fb[k] || 0) + v;
    for (const [k, v] of Object.entries(r.koBy)) if (k[0] === '1') res.ko[k.slice(2)] = (res.ko[k.slice(2)] || 0) + v;
    for (const [k, v] of Object.entries(r.dmv)) res.dm[k] = (res.dm[k] || 0) + v;
    for (const k in r.smv) res.sm[k] = (res.sm[k] || 0) + 1;
    if (ld) { const lk = ld.join('+'), q = res.ld[lk] || (res.ld[lk] = [0, 0]); q[0] += r.win; q[1]++; } };
  if (!PLN.all && poolGet()) { let d = 0; await Promise.all(batMany(n, () => newBattleS(1, 1, undefined, lead)).map(async x => { add(await x.p, x.ld); if (show && ++d % 10 === 0) { const el = document.querySelector('#sv [role=status]'); if (PROG && el) el.textContent = PROG = tr('sProg', d, n); } })); if (show) PROG = ''; return res; } /* show: only the button's own test may touch PROG; a background test would switch Start back on in the middle of a lead search */
  for (let i = 0; i < n; i++) {
    await newBattle(1, 1, undefined, lead);
    while (!B.over) await doTurn(PLN.all ? await think(0) : chooseAI(0));
    add(batRes(), B.ld);
    if (i % 10 === 9) { PROG = tr('sProg', i + 1, n); render(); await new Promise(r => setTimeout(r, 0)); }
  }
  B = null; PROG = ''; return res;
}


/* ---------- battle review (rule-based, runs in the page) ---------- */
const pct1 = (x, mx) => Math.round(Math.min(999, x / mx * 100) * 10) / 10;
const PR = (e, mx) => ({pr:[pct1(e.min, mx), pct1(e.max, mx)]});
const ANTISETUP = ['haze','clearsmog','roar','whirlwind','dragontail','circlethrow','taunt','encore','yawn','perishsong','spectralthief','topsyturvy'];
const SPIN = ['rapidspin','defog','mortalspin','tidyup'];
function snap(pAct) {
  const P = act(0), F = act(1), forced = !!(P.rech || P.chg);
  const fo = usable(F).filter(mv => mv.c).map(mv => ({mv, e:est(F, P, mv)}));
  const fMax = fo.reduce((a, b) => b.e.max > (a ? a.e.max : -1) ? b : a, null), fMin = fo.reduce((a, b) => b.e.min > (a ? a.e.min : -1) ? b : a, null);
  const opts = usable(P).map(mv => ({mv, e:est(P, F, mv), pr:prio(P, mv), sc:score(P, F, mv), wn:mv.c ? null : whyNot(P, F, mv)}));
  const bn = benchV(0).map(i => { const m = B.sides[0].mons[i], take = {}; for (const mv of usable(F)) if (mv.c) take[mv.k] = est(F, m, mv); return {i, m, hp:m.hp, take, off:bestEst(m, F), fast:faster(m, F)}; });
  const ch = pAct.type === 'move' ? opts.find(o => o.mv === pAct.mv) || {mv:pAct.mv, e:est(P, F, pAct.mv), pr:prio(P, pAct.mv), sc:score(P, F, pAct.mv)} : null;
  const fl = foeLikely(F, P).map(mv => mv.k); let hint = null; { const keep = RNG; RNG = Math.random; try { const c = coach(P, F); hint = c ? {mi:c.mi, sw:c.sw} : null; } catch (e) { hint = null; } finally { RNG = keep; } }
  return {fo, fl, hint, lp:bench(0).filter(swLoop), sim:B.actSim && B.actSim[B.turn] || null, t:B.turn + 1, ai:!!pAct.ai, forced, sw:pAct.type === 'switch' ? pAct.to : null, P, F, pHp:P.hp, fHp:F.hp, pf:faster(P, F), fMax, fMin, opts, ch, bn, why:ch && !ch.mv.c ? whyNot(P, F, ch.mv) : null, sashed:(P.it === 'Focus Sash' || P.ab === 'sturdy') && P.hp === P.max};
}
function finish(r) { r.pFaint = r.P.hp <= 0 && r.P.koT === B.turn; r.fFaint = r.F.hp <= 0; r.fUsed = B.fUsed; r.pMiss = B.pMiss; r.pFail = B.pFail; }
function repSnap() {
  const F = act(1); if (!F || F.hp <= 0) { const fb = dkoFoes(); return fb.length && bench(0).length ? {t:B.turn, dko:1, F:null, opts:dkoScores(undefined, fb)} : null; }
  return {t:B.turn, F, opts:bench(0).map(i => { const m = B.sides[0].mons[i]; return {i, m, sc:swScore(m, F), off:bestEst(m, F), def:bestEst(F, m), dealt:B.dmgBy['0:' + m.n] || 0}; })};
}
function whyNot(P, F, mv) {
  const f = fx(mv), k = mv.k, cat = f[13];
  if (PROT.has(k) && P.protN) return ['rvR_prot2'];
  if (HAZ[k]) return B.sides[1].haz[HAZ[k]] >= HAZMAX[HAZ[k]] ? ['rvR_haz'] : null;
  if (SCR.has(k)) return B.sides[0].scr[k] ? ['rvR_scr'] : null;
  if (targetsFoe(mv) && F.sub) return ['rvR_sub', M(F)];
  if (cat === 1 || cat === 5) {
    if (AIL[f[6]]) { if (F.s) return ['rvR_st', M(F)]; if (!canInflict(F, k === 'toxic' ? 'tox' : AIL[f[6]], P, k)) return ['rvR_imm', M(F)]; }
    if (f[6] === 18 && (F.seed || has(F, 'Grass'))) return ['rvR_imm', M(F)];
  }
  if (cat === 3 && P.hp >= P.max) return ['rvR_hp', M(P)];
  if ((cat === 2 || cat === 13) && f[11] && f[10].length && f[10].every(([i, c]) => c <= 0 || P.b[i] >= 6)) return ['rvR_max'];
  return null;
}
const sureKO = (o, hp) => o && o.mv.c && o.e.min >= hp && o.e.acc >= .99;
function answer(fname) {
  const fo = B.sides[1].mons.find(m => m.n === fname); if (!fo || !TEAM) return null;
  const keep = B, ps = teamSets().map(mkP0), fm = mon(1, fo.m, fo.lv, fo.nat, fo.ev, fo.abN, fo.it0, fo.mv, undefined, fo.iv);
  B = {sides:[side(ps), side([fm])], wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:keep.luck, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1};
  let best = null;
  try {
    for (const p of ps) {
      const off = bestEst(p, fm), def = bestEst(fm, p), fast = faster(p, fm), win = off.min >= fm.max && fast, dies = def.min >= p.max;
      const v = Math.min(off.avg / fm.max, 1.2) * 100 - Math.min(def.avg / p.max, 1.2) * 70 + (fast ? 15 : 0) + (win ? 60 : 0) + (dies && !win ? -50 : 0);
      if (!best || v > best.v) best = {v, p, off, def, fast, ok:(!dies || win) && off.max >= fm.max * .35};
    }
  } finally { B = keep; }
  return best && {p:best.p, off:PR(best.off, fm.max), def:PR(best.def, best.p.max), fast:best.fast, ok:best.ok, f:fm};
}
function review() {
  const bad = [], good = [], tips = [];
  const add = (w, t, k, ...a) => bad.push({w, t, k, a}), mi0 = m => B.sides[0].mons.indexOf(m), sug = d => { if (bad.length) bad[bad.length - 1].do = d; };
  const judged = B.rec.filter(r => !r.ai && !r.forced), aiN = B.rec.filter(r => r.ai).length;
  let koChances = 0, koTaken = 0;
  const pcw = o => Math.round(o.w / Math.max(1, o.n) * 100) + '%';
  for (const r of judged) {
    const {P, F, ch} = r, first = o => o.pr > 0 || (o.pr === 0 && r.pf), pSafe = !r.fMax || r.fMax.e.max < r.pHp;
    /* tested before you chose: judged by the same play-outs as the ⭐, nothing else */
    if (r.sim && r.sim.length > 1) {
      const pick = r.sw != null ? r.sim.find(o => o.sw === r.sw) : r.sim.find(o => o.sw == null && ch && (o.st ? ch.mv.k === 'struggle' : P.mv[o.mi] === ch.mv)), best = r.sim.find(o => o.sw == null || !(r.lp || []).includes(o.sw));
      if (pick && best && pick !== best && best.w / best.n - pick.w / pick.n >= .15) {
        const lab = o => o.sw != null ? tr('simSw', LP(B.sides[0].mons[o.sw].n)) : o.st ? LM('Struggle') : LM(P.mv[o.mi].n);
        add(best.w / best.n - pick.w / pick.n >= .3 ? 2.5 : 1.5, r.t, 'rvSim', r.t, lab(pick), pcw(pick), lab(best), pcw(best)); sug(best.sw != null ? {sw:best.sw} : {mv:P.mv[best.mi] ? P.mv[best.mi].k : ''});
      }
      continue;
    }
    const safe = r.opts.filter(o => sureKO(o, r.fHp) && (first(o) || pSafe)).sort((a, b) => b.e.acc - a.e.acc || b.pr - a.pr)[0];
    const bestDmg = r.opts.filter(o => o.mv.c && o.e.max > 0).sort((a, b) => b.e.avg * b.e.acc - a.e.avg * a.e.acc)[0];
    if (safe) koChances++;
    if (r.sw != null) {
      const b = r.bn.find(x => x.i === r.sw), u = r.fUsed;
      if (safe) { add(2, r.t, 'rvSwKO', r.t, M(P), V(safe.mv), M(F)), sug({mv:safe.mv.k}); continue; }
      if (b && u && u.c && b.take[u.k]) {
        const FL = r.fl || [u.k], tk = b.take[u.k], alt = r.bn.filter(x => x !== b && x.take[u.k] && FL.every(k => !x.take[k] || x.take[k].max < x.hp * .25)).sort((x, y) => x.take[u.k].max / x.hp - y.take[u.k].max / y.hp)[0];
        if (tk.max >= b.hp * .5 && alt) add(1.8 + (b.m.koT === r.t ? 1 : 0), r.t, 'rvSwitch', r.t, N(b.m), PR(tk, b.m.max), V(u), N(alt.m), PR(alt.take[u.k], alt.m.max)), sug({sw:mi0(alt.m)});
        else if (tk.max < b.m.max * .2) good.push({w:1, k:'rvGoodSw', a:[r.t, N(b.m), PR(tk, b.m.max), V(u)]});
      }
      continue;
    }
    if (!ch) continue;
    const chKO = sureKO(ch, r.fHp);
    if (safe && chKO) { koTaken++; continue; }
    const noBetter = !r.bn.length && !r.opts.some(o => o.mv !== ch.mv && (o.mv.c ? o.e.max > 0 : !o.wn));
    if (ch.mv.c && !ch.e.max) {
      if (noBetter) continue;
      if (bestDmg) add(3, r.t, 'rvImm', r.t, V(ch.mv), M(F), V(bestDmg.mv), PR(bestDmg.e, F.max)), sug({mv:bestDmg.mv.k}); else add(3, r.t, 'rvImm1', r.t, V(ch.mv), M(F));
      continue;
    }
    if (safe && !chKO) { add(3 + (r.pFaint ? 1 : 0), r.t, r.pFaint ? 'rvMissKO2' : 'rvMissKO', r.t, V(safe.mv), M(F), PR(safe.e, F.max), V(ch.mv), Math.round(r.fHp / F.max * 100), N(P)), sug({mv:safe.mv.k}); continue; }
    const ue = r.fUsed && r.fUsed.c ? r.fo.find(x => x.mv === r.fUsed) : null;
    if (ue && ue.e.min >= r.pHp && !r.sashed && r.pFaint && !(chKO && first(ch)) && (!r.fl || r.fl.includes(ue.mv.k))) {
      const u = r.fUsed, FL = r.fl || [u.k], safeV = x => FL.every(k => !x.take[k] || x.take[k].max < x.hp * .65) && x.take[u.k];
      const alt = r.bn.filter(safeV).sort((x, y) => x.take[u.k].max / x.hp - y.take[u.k].max / y.hp)[0];
      const hinted = r.hint && r.hint.mi != null && ch && P.mv[r.hint.mi] === ch.mv;
      if (alt && sacOK(r.pHp / P.max, alt.take[u.k].max / alt.m.max)) continue;
      if (alt) { add(r.pHp / P.max >= .3 ? 2.5 : 1.2, r.t, hinted ? 'rvStayH' : 'rvStay', r.t, M(F), N(P), V(u), PR(ue.e, P.max), N(alt.m), PR(alt.take[u.k], alt.m.max), Math.max(1, Math.round(r.pHp / P.max * 100)), V(ch.mv)), sug({sw:mi0(alt.m)}); continue; }
    }
    const f = fx(ch.mv);
    if (!ch.mv.c && f[11] && f[10].some(x => x[1] > 0) && r.fMax && r.fMax.e.max >= r.pHp) { add(2 + (r.pFaint ? 1 : 0), r.t, 'rvSetup', r.t, V(ch.mv), M(F), N(P), V(r.fMax.mv), PR(r.fMax.e, P.max)); continue; }
    if (!ch.mv.c && r.pFail && r.why && !noBetter) { add(1.5, r.t, 'rvUseless', r.t, V(ch.mv), {rs:r.why}); continue; }
    if (r.pMiss && ch.mv.a < 100) {
      const alt = r.opts.filter(o => o !== ch && o.mv.c && o.e.acc >= .99 && (sureKO(o, r.fHp) || o.e.avg >= ch.e.avg * .75)).sort((a, b) => b.e.avg - a.e.avg)[0];
      if (alt) { add(1 + (r.pFaint ? .5 : 0), r.t, 'rvAcc', r.t, V(ch.mv), ch.mv.a, V(alt.mv), PR(alt.e, F.max)), sug({mv:alt.mv.k}); continue; }
    }
    if (ch.mv.c && bestDmg && bestDmg !== ch && !PIVOT.has(ch.mv.k) && !['fakeout','knockoff','rapidspin','mortalspin','dragontail','circlethrow','firstimpression'].includes(ch.mv.k) && !(f[6] && f[7] >= 30) && ch.pr <= bestDmg.pr
      && (bestDmg.e.avg * bestDmg.e.acc - ch.e.avg * ch.e.acc) / F.max >= .2) add(1.2, r.t, 'rvWeak', r.t, V(ch.mv), PR(ch.e, F.max), M(F), V(bestDmg.mv), PR(bestDmg.e, F.max)), sug({mv:bestDmg.mv.k});
  }
  for (const c of B.reps) {
    if (c.sim && c.sim.length > 1) {
      const pick = c.sim.find(o => o.i === c.ch), best = c.sim.find(o => !o.out) || c.sim[0];
      if (pick && best && pick !== best && best.w / best.n - pick.w / pick.n >= .15) { const nm = o => LP(B.sides[0].mons[o.i].n); add(2, c.t, 'rvSimRep', c.t, nm(pick), pcw(pick), nm(best), pcw(best)); sug({rep:best.i}); }
      continue;
    }
    if (c.dko) {
      const chosen = c.opts.find(o => o.i === c.ch), best = c.opts[0], F = c.F;
      if (!chosen || !best || !F || best === chosen || best.sc - chosen.sc < 30) continue;
      const m = chosen.m, quick = m.koT && m.koT <= c.t + 1 && (B.dmgBy['0:' + m.n] || 0) - chosen.dealt < 35, v = (c.vs || []).find(x => x.i === best.i);
      if (quick && v) add(2, c.t, 'rvDko', c.t, N(m), M(F), N(best.m), PR(v.def, best.m.max), PR(v.off, F.max)), sug({rep:best.i});
      continue;
    }
    const chosen = c.opts.find(o => o.i === c.ch), best = c.opts.slice().sort((a, b) => b.sc - a.sc)[0];
    if (!chosen || !best || best === chosen || best.sc - chosen.sc < 30) continue;
    const m = chosen.m, quick = m.koT && m.koT <= c.t + 1 && (B.dmgBy['0:' + m.n] || 0) - chosen.dealt < 35;
    if (quick) add(2, c.t, 'rvRep', c.t, N(m), M(c.F), N(best.m), PR(best.off, c.F.max), PR(best.def, best.m.max)), sug({rep:best.i});
  }
  for (const [n, cnt] of Object.entries(B.sweep)) {
    if (cnt < 2) continue;
    const fm = B.sides[1].mons.find(m => m.n === n), tool = teamSets().map(mkP0).map(p => ({p, mv:p.mv.find(x => ANTISETUP.includes(x.k))})).find(x => x.mv);
    const sm = B.fsetup[n], a = [fm ? M(fm) : n, sm ? V({n:sm}) : '', cnt];
    if (sm && tool) add(2.5, 999, 'rvSweepT', ...a, N(tool.p), V(tool.mv)); else if (sm) add(2.5, 999, 'rvSweep', ...a); else add(2.5, 999, 'rvSweepA', a[0], cnt);
  }
  const [p0, f0] = B.firsts;
  if (SRC === 'gen' && TEAM && TEAM.lead != null && B.lead !== TEAM.lead && p0.koT && (!f0.koT || p0.koT < f0.koT)) add(1.5, 0, 'rvLead', N(p0), M(f0), {m:1, s:0, n:teamSets()[TEAM.lead].m.n, raw:1});
  if (B.hazD >= 50) {
    const sp = teamSets().map(mkP0).map(p => ({p, mv:p.mv.find(x => SPIN.includes(x.k))})).find(x => x.mv);
    if (sp && !B.used.has(sp.mv.k)) add(1.2, 998, 'rvHaz', Math.round(B.hazD), N(sp.p), V(sp.mv));
    else if (!sp && B.hazD >= 75) tips.push({k:'rvHazTip', a:[Math.round(B.hazD)]});
  }
  bad.sort((a, b) => b.w - a.w || a.t - b.t);
  const top = bad.slice(0, 5).sort((a, b) => a.t - b.t);
  // what went well
  const mine = B.sides[0].mons.map(m => ({m, ko:B.koBy['0:' + m.n] || 0, d:B.dmgBy['0:' + m.n] || 0})).sort((a, b) => b.ko * 100 + b.d - (a.ko * 100 + a.d));
  if (mine[0] && mine[0].d > 0) good.unshift({w:3, k:mine[0].ko ? 'rvMvp' : 'rvMvp0', a:[N(mine[0].m), mine[0].ko, Math.round(mine[0].d)]});
  if (koChances) good.push({w:2, k:'rvKOs', a:[koTaken, koChances]});
  good.sort((a, b) => b.w - a.w);
  // threat + answer
  const th = Object.entries(B.fb).filter(([k]) => k !== '?').sort((a, b) => b[1] - a[1])[0];
  if (th && th[1] >= 2) {
    const an = answer(th[0]), fm = B.sides[1].mons.find(m => m.n === th[0]);
    if (an && an.ok) tips.push({k:an.fast ? 'rvAns' : 'rvAns2', a:[fm ? M(fm) : th[0], th[1], N(an.p), an.off, an.def]});
    else if (an) tips.push({k:'rvNoAns', a:[fm ? M(fm) : th[0], th[1]]});
  }
  const L = B.luck, badLuck = L.crit[1] + L.miss[0] + L.para[0] + L.fl[0] + L.self[0];
  const luck = {a:[L.crit[0], L.crit[1], L.miss[0], L.miss[1], L.para[0] + L.fl[0] + L.self[0], L.para[1] + L.fl[1] + L.self[1]], bad:!B.win && badLuck >= 3 && badLuck > L.crit[0] + L.miss[1] + L.para[1] + L.fl[1] + L.self[1]};
  const kF = B.sides[1].mons.filter(m => m.hp <= 0).length, kP = B.sides[0].mons.filter(m => m.hp <= 0).length;
  for (const x of (B.vswL || []).slice(0, 2)) tips.push({k:x[4] === 2 ? 'rvBossSw2' : 'rvBossSw', a:x.slice(0, 4)});
  return {bad:top, more:Math.max(0, bad.length - 5), good:good.slice(0, 3), tips, luck, aiN, jN:judged.length, sum:[kF, B.sides[1].mons.length, kP, B.sides[0].mons.length, B.turn]};
}

/* ---------- rendering ---------- */
const capF = s => s ? s.replace(/^([¡¿\[(«"']*)(\S)/u, (m, p, c) => p + c.toUpperCase()) : s;
const statN = i => i <= 5 ? tr('n' + i) : tr(i === 6 ? 'sAcc' : 'sEva');
function tok(x) {
  if (x && typeof x === 'object') {
    if (x.m) return x.s && !x.raw ? tr('lgFoe', LP(x.n)) : LP(x.n);
    if (x.v) return LM(x.v);
    if (x.i) return LI(x.i);
    if (x.a) return LA(x.a);
    if (x.ty) return LT(x.ty);
    if (x.st != null) return statN(x.st);
    if (x.sd != null) return tr(x.sd ? 'sideF' : 'sideP');
    if (x.bt != null) return x.bt === 'pv' ? window.NET.foe() : X.BT(X.BOSS[x.bt]);
    if (x.pr) return x.pr[1] <= 0 ? tr('rvImmP') : nf(x.pr[0]) + '–' + nf(x.pr[1]) + '%';
    if (x.rs) return tr(x.rs[0], ...x.rs.slice(1).map(tok));
    return '';
  }
  return typeof x === 'number' ? nf(x) : String(x);
}
const line = e => capF(tr(e[1], ...e[2].map(tok)));
const stTxt = s => s ? tr('st_' + s) : '';
function hpBar(m) {
  const hp = vHp(m), p = Math.max(0, hp / m.max), c = p > .5 ? '#2e9e5b' : p > .2 ? '#e0a100' : '#d64545', to = +(p * 100).toFixed(1);
  const was = HPV.has(m) && ANIM() ? HPV.get(m) : null; HPV.set(m, {w:to, hp}); HPF = was ? was.hp : hp;
  const w0 = was ? was.w : to, c0 = w0 > 50 ? '#2e9e5b' : w0 > 20 ? '#e0a100' : '#d64545';
  return `<div class="hp" role="img" aria-label="${E(tr('sHPa', Math.round(p * 100)))}"><i style="width:${w0}%;background:${c0}" data-to="${to}" data-c="${c}"></i></div>`;
}
/* one Pokémon on the battle screen: picture, name, HP; the same card for one, two or three on a side */
function monF(m, me, front) {
  if (!m) return '';
  const gx = vG(m), k2 = gx > 0 && gx < 100 ? 2 : 1, ty = gx > 99 ? [gx - 100] : m.tt != null ? m.t0 : m.t, hp = vHp(m) * k2, mx = m.max * k2, ko = hp <= 0, st = vSt(m), vf = vV(m), it = vIt(m), bs = vB(m).map((x, i) => x ? `${statN(i)} ${x > 0 ? '+' : ''}${x}` : '').filter(Boolean).join(' · ');
  const vol = [vf & 1 ? tr('v_conf') : '', vf & 2 ? LM('Leech Seed') : '', vf & 4 ? LM('Substitute') : '', vf & 8 ? LM('Taunt') : '', vf & 16 ? tr('v_chg') : '', vf & 32 ? tr('v_rech') : '', k2 > 1 ? '🔴 ' + tr(m.gm === 'g' ? 'gimG' : 'gimD') + ' ' + gx : gx > 99 ? '💎 ' + tr('gimTeraN', LT(X.TY[gx - 100])) : !VIEW && !B.pvp && !me && !ko && GM() !== 'z' && canGim(m) && act(1) ? '⚠️ ' + tr('gimSoon', GIC() + ' ' + gimLab(m)) : ''].filter(Boolean).join(' · ');
  const im0 = X.bspr ? X.bspr(m.m.k, m.sh, LP(m.n), me, MOVE(), ko) : X.spr ? X.spr(m.m.k, m.sh, 'bsp', LP(m.n)) : '', im = im0 && m.sh ? `<span class="bspw">${im0}${shinyB()}</span>` : im0;
  const one = !B.fmt || B.fmt === 's', dm = me ? one ? 1 : 2 : 0, extra = !one ? '' : [it && (me || pvSeen(m, 'i', it)) ? LI(it) : '', m.abN && m.abN !== '—' && (me || pvSeen(m, 'a', m.abN)) ? LA(m.abN) : ''].filter(Boolean).join(' · '), ix = B.sides[m.side].mons.indexOf(m);
  return `<div class="fmon bmi ${me ? 'me' : 'fo'}${ko ? ' ko' : ''}${front ? ' fr' : ''}${!VIEW && HC && !me && HC.tg === ix ? ' aim' : ''}" data-m="${m.side}-${ix}">${im}<div class="fmi">${m.ally ? `<div class="ally sm">🤝 ${E(X.LTN ? X.LTN(m.ally) : m.ally)}</div>` : ''}<div class="bn"><b>${E(LP(m.n))}</b> <span class="mu sm">${E(tr('srcLv', m.lv))}</span>${st && !ko ? `<span class="sts s-${st}">${E(stTxt(st))}</span>` : ''}</div>${X.tb(ty)}${hpBar(m)}<div class="stat">${ko ? E(tr('sKO')) : `<span data-hpn="${hp}" data-hpf="${HPF * k2}" data-hpm="${mx}" data-me="${dm}">${E(hpTxt(HPF * k2, mx, dm))}</span>`}${extra && !ko ? ` <span class="fx">· ${E(extra)}</span>` : ''}</div>${!ko && (bs || vol) ? `<div class="stat">${E([bs, vol].filter(Boolean).join(' · '))}</div>` : ''}</div></div>`;
}
function rowF(s) {
  const L = B.fmt && B.fmt !== 's' ? vActs(s) : [vAct(s)], fr = B.fmt === 'r' ? vAct(s) : null, me = !s;
  /* the one you are choosing for is marked; ⚠️ on yours if it could go down this turn */
  const cur = m => fr ? m === fr : me && !VIEW && !B.over && multi() && PSEL && B.sides[0].mons[B.sides[0].act[PSEL.k]] === m;
  return `<div class="frow n${L.length}" role="group" aria-label="${E(capF(tr(s ? 'sideF' : 'sideP')))}">${(s === 1 && B.fmt === 't' ? L.slice().reverse() : L).map(m => monF(m, me, cur(m))).join('')}</div>`;
}
/* weather, Trick Room, screens and hazards as small icons, as shown (they follow the messages during playback) */
const vF = () => VIEW && VIEW.snap.f ? VIEW.snap.f : {wx:B.wx, wxT:B.wxT, ter:B.ter, terT:B.terT, tr:B.tr, grv:B.grv, s:B.sides.map(sd => ({tw:sd.tw, scr:sd.scr, haz:sd.haz}))};
const fch = (ic, txt, n, ttl) => `<span class="fch" title="${E(ttl || txt)}">${ic} ${E(txt)}${n ? ` <b>${E(String(n))}</b>` : ''}</span>`;
function fieldH() {
  const f = vF(), c = [];
  const wn = w => tr(RU.snow && w === 'hail' ? 'w_snow' : 'w_' + w);
  if (f.wx === 'wind') c.push(fch('🌪️', LA('Delta Stream')));
  else if (f.wx) c.push(fch({sun:'☀️', rain:'🌧️', sand:'🏜️', hail:RU.snow ? '❄️' : '🌨️'}[f.wx] || '🌤️', wn(f.wx), f.wxT > 90 ? 0 : f.wxT, f.wxT > 90 ? '' : tr('fTurns', wn(f.wx), f.wxT)));
  if (f.ter) c.push(fch(TERI[f.ter], LM(TERN[f.ter]), f.terT, tr('fTurns', LM(TERN[f.ter]), f.terT)));
  if (f.tr) c.push(fch('🔀', LM('Trick Room'), f.tr, tr('fTurns', LM('Trick Room'), f.tr)));
  if (f.grv) c.push(fch('🪐', LM('Gravity'), f.grv, tr('fTurns', LM('Gravity'), f.grv)));
  return c.length ? `<div class="fld">${c.join('')}</div>` : '';
}
function sideFH(s) {
  const f = vF().s[s], c = []; if (!f) return '';
  if (f.tw) c.push(fch('🌬️', LM('Tailwind'), f.tw, tr('fTurns', LM('Tailwind'), f.tw)));
  for (const [k, n, ic] of [['reflect', 'Reflect', '🛡️'], ['lightscreen', 'Light Screen', '✨'], ['auroraveil', 'Aurora Veil', '🌌']]) if (f.scr[k]) c.push(fch(ic, LM(n), f.scr[k], tr('fTurns', LM(n), f.scr[k])));
  if (f.haz.sr) c.push(fch('🪨', LM('Stealth Rock')));
  if (f.haz.sp) c.push(fch('📌', LM('Spikes'), '×' + f.haz.sp));
  if (f.haz.ts) c.push(fch('☠️', LM('Toxic Spikes'), f.haz.ts > 1 ? '×2' : ''));
  if (f.haz.web) c.push(fch('🕸️', LM('Sticky Web')));
  return c.length ? `<div class="fld sf" aria-label="${E(capF(tr(s ? 'sideF' : 'sideP')))}">${c.join('')}</div>` : '';
}

const LGL = () => (VIEW ? B.log.slice(0, VIEW.n) : B.log).filter(e => e[1] !== 'hit');
const logUl = L => `<ul class="lg">${L.map(e => e[1] === 'lgTurn' ? `<li class="tn">${E(line(e))}</li>` : `<li>${E(line(e))}</li>`).join('')}</ul>`;
/* the message line: while the turn plays, the message shown now; afterwards the last ones of the turn. Tap = the whole log */
function msgH() {
  const L = LGL(); if (!L.length) return '';
  const t = L[L.length - 1][0], cur = L.filter(e => e[0] === t && e[1] !== 'lgTurn'), S = VIEW ? [L[L.length - 1]] : cur.slice(-2);
  return `<div class="fmsg" aria-live="polite"><button data-q="sheet:log" title="${E(tr('sLog'))}"><span>${S.map(e => E(line(e))).join(' ')}</span><i aria-hidden="true">📜</i></button></div>`;
}
const trapH = P => trapped(P) && bench(0).length ? `<p class="mu sm">🔒 ${E(tr('trapN', LP(P.n)))}</p>` : '';
/* after the battle: the result and what to do next */
function overH() {
  if (B.pvp) return pvOverH();
  if (gntOn()) return gntOverH();
  return `<div class="res ${B.win ? 'w' : 'l'}"><b>${E(tr(B.win ? 'sWin' : 'sLose'))}</b> ${E(tr('sLeftNow', alive(B.sides[0]).filter(m => !m.ally).length, B.turn))}</div>${(B.wc || []).length > 2 ? `<details class="lgd" open><summary>📈 ${E(tr('wcT'))}</summary>${wcChart([...B.wc.filter(o => o.t < B.turn), {t:B.turn, p:B.win ? 1 : 0}])}</details>` : ''}${histRecH(X.BOSS[B.opp])}${X.endH ? X.endH(B.opp, B.win) : ''}${B.acts && B.seed != null && B.turn > 1 ? `<div class="bar rtpick"><label for="rtsel" class="sm">↩ ${E(tr('rtFrom'))}</label><select id="rtsel">${Array.from({length:B.turn}, (_, i) => `<option value="${i + 1}"${i + 1 === B.turn ? ' selected' : ''}>${E(tr('lgTurn', i + 1))}</option>`).join('')}</select><button data-q="rtgo">${E(tr('rtGo'))}</button></div>` : ''}<div class="bar">${B.review ? `<button data-q="rvgo">📋 ${E(tr('sRvGo'))}</button>` : ''}${fbBtn()}<button data-q="rw">🎬 ${E(tr('rwBtn'))}</button><button class="on" data-q="start">${E(tr('sAgain'))}</button><button data-q="close">${E(tr('sClose'))}</button></div>`;
}
/* ---------- the hint in plain words: one goal, one sentence, "Do it"; the numbers are behind "Why?" ---------- */
/* HI: which idea of this decision is shown (0 = the ⭐ one); HC: the choice shown now, also marked on its button and target */
let HI = {key:'', i:0}, HC = null, SHEET = '';
const HWX = new Set(['hail', 'snowscape', 'raindance', 'sunnyday', 'sandstorm', 'chillyreception']);
/* what an option does, from the same damage numbers the simulator uses: {g: the goal, t: the sentence} */
function sayOpt(o, P, sure) {
  const sd = B.sides[0], rep = !!NEED, foes = (rep ? field(1) : multi() ? adjFoes(P) : [act(1)]).filter(F => F && F.hp > 0), pct = x => nf(Math.round(Math.min(.99, x) * 100)) + '%', best = tr(sure ? 'hwrBest' : 'hwrOk'), nm = m => LP(m.n);
  const take = m => { let w = 0, by = null; for (const F of foes) for (const mv of usable(F)) { if (!mv.c) continue; const e = est(F, m, mv).max / Math.max(1, m.hp); if (e > w) { w = e; by = F; } } return {w, by:by || foes[0]}; };
  const give = m => { let w = 0, on = null; for (const F of foes) { const e = bestEst(m, F).avg / F.hp; if (e > w) { w = e; on = F; } } return {w, on:on || foes[0]}; };
  if (o.sw != null) {
    const S = sd.mons[o.sw], a = foes.length ? take(S) : null, g = foes.length ? give(S) : null, d = !rep && P ? thrOf(P, foes) : null; let r = best;
    if (a) {
      if (d && a.w < 1) r = tr('hwrSwD', nm(P), LM(d.mv.n));
      else if (a.w <= .12) r = tr('hwrImm', nm(a.by));
      else if (!rep && P && a.w < take(P).w - .15) r = tr('hwrLess', nm(a.by));
      else if (g.w >= (rep ? .45 : give(P).w + .15)) r = tr('hwrHard', nm(g.on));
    }
    return {g:tr(rep ? 'hwgSend' : 'hwgSw', nm(S)), t:tr(rep ? 'hwSend' : 'hwSw', nm(S), r)};
  }
  if (!P) return null;
  const F0 = gimF(o.tg >= 0 && B.sides[1].mons[o.tg] ? B.sides[1].mons[o.tg] : foes[0]), gp = o.g && canGim(P) ? gimPrev(P) : null, mv = o.st ? struggle() : (gp || P).mv[o.mi]; if (!mv || !F0) return null;
  const mg = canMega(P) && (multi() ? !PSEL || PSEL.mega !== 0 : MEGA), Q = mg && megaPrev(P) || gp || P, N = LM(mv.n), f = fx(mv), pre = (o.rot != null && sd.act[o.rot] !== sd.a ? tr('hwFront', nm(P)) + ' ' : '') + (mg ? '🧬 ' + tr('hwMega') + ' ' : '') + (gp && GM() !== 'z' ? GIC() + ' ' + tr('gimFirst', gimLab(P)) + ' ' : '');
  const out = (g, r) => ({g:tr(...g), t:pre + tr('hwUse', N, r)});
  if (mv.c) {
    const al = SPRA.has(mv.k) ? allies(P).filter(x => effOf(Q, x, mv, mtype(Q, mv)[0]) > 0) : [], ally = al.length ? ' ⚠️ ' + tr('hwrAlly') : '';
    if (spreadMv(mv) && foes.length > 1) { const ko = foes.filter(F => est(Q, F, mv).min * .75 >= F.hp); return out(ko.length ? ['hwgKo', ko.map(nm).join(' + ')] : ['hwgAll'], tr('hwrAll') + ally); }
    const e = est(Q, F0, mv), pr = prio(Q, mv), first = pr > 0 || (pr === 0 && faster(Q, F0)), acc = mv.a < 85 ? ` (${tr('sAccS', mv.a)})` : '', on = (g, r) => ({g:tr(...g), t:pre + (foes.length > 1 ? tr('hwOn', N, nm(F0), r) : tr('hwUse', N, r)) + acc});
    if (!e.max) return on(['hwgHit', nm(F0)], best);
    if (e.min >= F0.hp) return Object.assign(on(['hwgKo', nm(F0)], tr(first ? 'hwrKo1' : 'hwrKo')), {safe:first && foes.length < 2 && mv.a >= 100});
    if (f[8] >= 100 && first && !['innerfocus', 'shielddust'].includes(F0.ab) && F0.it !== 'Covert Cloak') return on(['hwgStop', nm(F0)], tr('hwrFl', nm(F0)));
    if (e.max >= F0.hp) return on(['hwgTry', nm(F0)], tr('hwrMay'));
    return on(['hwgHit', nm(F0)], tr(effOf(Q, F0, mv, mtype(Q, mv)[0]) > 1 ? 'hwrHitS' : 'hwrHit', pct(e.avg / F0.hp)));
  }
  const k = mv.k, b = f[10] || [], up = i => b.some(([s, c]) => s === i && c > 0), sl = AIL[f[6]];
  if (PROT.has(k)) { const d = thrOf(P, foes); return out(['hwgProt'], d ? tr('hwrProtD', nm(d.F), LM(d.mv.n)) : tr('hwrProt', nm(P))); }
  if (HAZ[k]) return out(['hwgHaz'], tr(k === 'stickyweb' ? 'hwrWeb' : k === 'toxicspikes' ? 'hwrTs' : 'hwrHaz'));
  if (k === 'tailwind') return out(['hwgFast'], tr('hwrTail'));
  if (k === 'trickroom') return out(B.tr ? ['hwgHelp'] : ['hwgFast'], B.tr ? best : tr('hwrTr'));
  if (SCRM.has(k)) return out(['hwgHelp'], tr('hwrScr'));
  if (REDIR.has(k)) return out(['hwgHelp'], tr('hwrRed', nm(P)));
  if (k === 'helpinghand') return out(['hwgHelp'], tr('hwrHh'));
  if (k === 'taunt') return out(['hwgStop', nm(F0)], tr('hwrTau', nm(F0)));
  if (HWX.has(k) || TERM[k]) return out(['hwgHelp'], tr('hwrFld'));
  if (HEALM.has(k) || f[4] > 0) return out(['hwgHeal'], tr('hwrHeal', nm(P)));
  if (targetsFoe(mv)) {
    if (sl || f[6] === 18) return {g:tr(sl === 'slp' || sl === 'frz' ? 'hwgStop' : 'hwgWeak', nm(F0)), t:pre + tr(foes.length > 1 ? 'hwOn' : 'hwUse', ...(foes.length > 1 ? [N, nm(F0)] : [N]), tr({par:'hwrPar', slp:'hwrSlp', brn:'hwrBrn'}[sl] || 'hwrPsn', nm(F0)))};
    if (b.some(x => x[1] < 0)) return {g:tr('hwgWeak', nm(F0)), t:pre + tr(foes.length > 1 ? 'hwOn' : 'hwUse', ...(foes.length > 1 ? [N, nm(F0)] : [N]), tr('hwrLow', nm(F0)))};
    return out(['hwgHelp'], best);
  }
  if (b.some(x => x[1] > 0)) return out(['hwgUp', nm(P)], tr((up(1) || up(3)) ? up(5) ? 'hwrAsp' : 'hwrAtk' : up(2) || up(4) ? 'hwrDef' : up(5) ? 'hwrSpe' : 'hwrAtk', nm(P)));
  return out(['hwgHelp'], best);
}
/* the hint for the choice in front of you: c = the tested (or quick) pick, with the other ideas in c.L */
function hintNow() {
  const sd = B.sides[0], rt = rtAdv(); let c = rt;
  if (!c && HINTS()) c = NEED ? repHint(multi() ? coachRepM(NEED.slot) : act(1) && act(1).hp > 0 ? coachRep(act(1)) : coachRep2()) : actHint(B.fmt === 'r' ? coachRot() : multi() ? coachM(PSEL.k, sd.mons[sd.act[PSEL.k]]) : coach(act(0), act(1)));
  if (!c || c.pend) return c;
  const key = B.turn + ':' + B.log.length + ':' + (NEED ? 'n' + NEED.slot : PSEL ? PSEL.k : ''); if (HI.key !== key) HI = {key, i:0};
  const L = rt || !c.L ? [c] : c.L, o = L[HI.i % L.length];
  return Object.assign({}, c, HI.i % L.length ? {mi:o.sw == null && !o.st ? o.mi : null, sw:o.sw, st:o.st, rot:o.rot, tg:o.tg != null ? o.tg : -1, mega:o.mega, g:o.g} : {}, {n:L.length, i:HI.i % L.length, rt:!!rt});
}
function hintH(c, P) {
  if (!c) return '';
  if (c.pend) return `<div class="hw adv cb pend" role="status"><span id="${c.pend}">${E(c.pt)}</span><span class="pbar"><i id="${c.pend}b" style="width:${c.pp}%"></i></span></div>`;
  let s = null; if (!c.rt) try { s = sayOpt(c, P, !!c.L && !c.i); } catch (e) { console.warn(e); } if (s) c.safe = s.safe;
  return `<div class="hw adv cb cbin">${s ? `<b>${c.i ? '💡' : SAFE() ? '🛡️' : '🎯'} ${E(s.g)}</b><p>${E(s.t)}</p>` : `<p>⭐ ${E(c.t)}</p>`}<div class="hwb"><button class="on" data-q="do">✓ ${E(tr('hwDo'))}</button><button data-q="sheet:why">${E(tr('hwWhy'))}</button>${c.n > 1 ? `<button data-q="alt">${E(tr('hwAlt'))}</button>` : ''}</div></div>`;
}
/* "Do it": taps the marked button for you (and the target), so it is exactly the same as doing it by hand */
function doHint() {
  const c = HC; if (!c) return; const hit = q => { const b = document.querySelector(`#sbt [data-q="${q}"]`); if (!b || b.disabled) return 0; b.click(); return 1; };
  if (c.sw != null) return hit('sw:' + c.sw);
  if (B.fmt === 'r' && c.rot != null && c.rot !== RSEL) { RSEL = c.rot; render(); }
  if (GM() && c.mi != null && !!c.g !== !!GIMU) hit('gim');
  if (!hit(c.st ? 'st' : 'mv:' + c.mi)) return hit('st');
  if (PSEL && PSEL.mv) return hit('tg:' + c.tg) || hit('tg:' + B.sides[1].mons.indexOf(adjFoes(B.sides[0].mons[B.sides[0].act[PSEL.k]])[0]));
}
/* a move as a tile: what it does in one line; every number (range, crit, PP) only if you switched that on under ☰ */
const DET = () => !(B && B.pvp) && !!X.LS.g('sdet', 0);
function mvT(q, mv, P0, ok, pp) {
  /* with the power-up switched on: what the move will be then */
  const gq = gimOn(P0) ? gimPrev(P0) : null, PP = gq || P0, P = PP; if (gq) mv = gq.mv[P0.mv.indexOf(mv)] || mv;
  const [t] = mtype(P, mv), foes = (multi() ? adjFoes(P0) : [act(1)]).filter(Boolean).map(gimF), sp = spreadMv(mv), al = sp && SPRA.has(mv.k) ? allies(P) : [], mul = sp && foes.length + al.length > 1 ? .75 : 1, det = DET();
  const mg = canMega(P) && (multi() ? !PSEL || PSEL.mega !== 0 : MEGA), Q = !det && mg && megaPrev(P) || PP;
  const one = F => { if (B.pvp) { const x = effOf(P, F, mv, t); return x === 0 ? tr('sNoEff') : x > 1 ? '▲ ×' + nf(x) : x < 1 ? '▼ ×' + nf(x) : '×1'; } const e = est(Q, F, mv), r = x => nf(Math.round(x * mul / F.max * 1000) / 10); return !e.max ? tr('sNoEff') : det ? `${r(e.min)}–${r(e.max)}%` : e.min * mul >= F.hp ? '💥 KO' : `${nf(Math.round(e.avg * mul / F.max * 100))}%`; };
  const d = !mv.c ? tr('sStatus') : foes.length > 1 ? foes.map(F => LP(F.n).replace(/^Mega[- ]/, '') + ' ' + one(F)).join(' · ') : foes.length ? one(foes[0]) : '';
  const L2 = [mv.a < 100 && mv.c ? tr('sAccS', mv.a) : ''];
  if (det) {
    L2.push(pp); const F = foes[0], pr = Math.round(prio(P, mv)); if (pr) L2.push(tr('spdPr', (pr > 0 ? '+' : '') + pr));
    if (foes.length === 1 && mv.c && est(P, F, mv).max && fixedDmg(P, F, mv) == null && fx(mv)[13] !== 9) {
      const ch = critChance(P, F, mv);
      if (!ch) L2.push(tr('sCritNo'));
      else { const f = fx(mv), ef = effOf(P, F, mv, t), n = f[2] > 1 ? (P.ab === 'skilllink' ? f[2] : f[1] === f[2] ? f[1] : f[2] === 5 ? 3.1 : (f[1] + f[2]) / 2) : 1, r = x => nf(Math.round(x / F.max * 1000) / 10), cr = r(calc(P, F, mv, {crit:1, roll:85, eff:ef}) * n) + '–' + r(calc(P, F, mv, {crit:1, roll:100, eff:ef}) * n) + '%'; L2.push(ch >= 1 ? tr('sCritAll', cr) : tr('sCritD', nf(Math.round(ch * 1000) / 10) + '%', cr)); }
    }
  }
  const fw = ok && !mv.z0 ? failWhy(P, mv) : '', wa = al.filter(x => effOf(P, x, mv, t) > 0), l2 = L2.filter(Boolean).join(' · ');
  const st = HC && (q === 'st' ? HC.st : HC.mi != null && q === 'mv:' + HC.mi) && (HC.rot == null || HC.rot === RSEL);
  return `<button data-q="${q}" class="mvb${st ? ' best' : ''}${fw ? ' dead' : ''}" style="--ty:${X.TC[t]}"${ok ? '' : ' disabled'}><span class="mvn">${typeImg(t, 'tym')}${st ? '⭐ ' : ''}${E(LM(mv.n))}</span><small>${E(d)}</small>${l2 ? `<small>${E(l2)}</small>` : ''}${wa.length ? `<small class="bad">⚠️ ${E(tr('sHitsAlly', wa.map(x => LP(x.n)).join(', ')))}</small>` : ''}${fw ? `<small class="bad">⛔ ${E(tr(fw))}</small>` : ''}</button>`;
}
const benchT = L => L.length ? `<div class="fb">${L.map(i => { const m = B.sides[0].mons[i], st = HC && HC.sw === i, p = m.hp / m.max; return `<button data-q="sw:${i}" class="swb${st ? ' best' : ''}"><span>${st ? '⭐ ' : NEED ? '' : '🔄 '}${E(LP(m.n))}</span><i class="hp"><i style="width:${Math.round(p * 100)}%;background:${p > .5 ? '#2e9e5b' : p > .2 ? '#e0a100' : '#d64545'}"></i></i><small>${nf(Math.round(p * 100))}%${m.s ? ' · ' + E(stTxt(m.s)) : ''}${E(hazIn(m))}</small></button>`; }).join('')}</div>` : '';
const rtNoteH = () => B.retryT && B.turn + 1 === B.retryT && !NEED ? `<p class="adv rtn">↩ ${E(tr(!B.retryOk ? 'rtDiff' : RTA && RTA.t === B.retryT && RTA.rep != null ? 'rtNoteS' : 'rtNote', B.retryT))}</p>` : '';
/* the controls below the field. HP: the Pokémon the choice is for (for the hint and "Why?") */
let HP0 = null;
function ctlF() {
  if (B.pvp && !VIEW && pvWait()) return `<div class="net"><i class="nspin" aria-hidden="true"></i><p role="status" style="text-align:center">${E(window.NET.t('turn'))}</p></div>`;
  const sd = B.sides[0]; HC = null; HP0 = null;
  if (VIEW) return `<div class="bar">${RW ? `<button data-q="rwn">⏭ ${E(tr('rwNext'))}</button><button data-q="skip">⏹ ${E(tr('rwStop'))}</button>` : `<button data-q="skip">⏩ ${E(tr('sSkip'))}</button>`}</div>`;
  if (BUSY && !NEED) return `<p class="mu">…</p>`;
  if (NEED) {
    const gone = NEED.slot != null ? sd.mons[sd.act[NEED.slot]] : act(0); HC = hintNow();
    return `${hintH(HC, null)}<p class="fq"><b>${E(multi() ? tr('sChooseFor', LP(gone.n)) : tr('sChoose'))}</b></p>${benchT(bench(0, NEED.slot))}`;
  }
  const go = `<div class="bar"><button class="on" data-q="go">${E(tr('sCont'))}</button></div>`, mvs = P => { const us = usable(P), u = new Set(us.map(x => x.k)); return `<div class="mvg">${us.length === 1 && us[0].k === 'struggle' ? mvT('st', us[0], P, 1, tr('sNoPPLeft')) : P.mv.map((mv, i) => mvT('mv:' + i, mv, P, u.has(mv.k) && P.pp[i] > 0, tr('sPP', P.pp[i], P.ppm[i]))).join('')}</div>`; };
  if (B.fmt === 'r') {
    const fr = act(0); if (fr.rech || fr.chg) return go;
    if (RSEL == null || !sd.mons[sd.act[RSEL]] || sd.mons[sd.act[RSEL]].hp <= 0) RSEL = sd.act.indexOf(sd.a);
    HC = hintNow(); const P = sd.mons[sd.act[RSEL]]; HP0 = HC && HC.rot != null ? sd.mons[sd.act[HC.rot]] : P;
    const rot = sd.act.map((i, k) => { const m = sd.mons[i], st = HC && HC.rot === k; return m.hp > 0 ? `<button data-q="rot:${k}" class="${k === RSEL ? 'on' : ''}${st ? ' best' : ''}">${st ? '⭐ ' : ''}${k === sd.act.indexOf(sd.a) ? '★ ' : '🔄 '}${E(LP(m.n))}</button>` : ''; }).join('');
    return `${rtNoteH()}${hintH(HC, HP0)}<div class="tb frot">${rot}</div>${mvs(P)}${trapH(P)}${benchT(benchV(0))}`;
  }
  if (multi()) {
    if (!PSEL) PSEL = {k:0, acts:[], mv:null};
    if (pselNext()) return go;
    const P = HP0 = sd.mons[sd.act[PSEL.k]], back = PSEL.k > 0 && PSEL.acts.some(Boolean) ? `<button data-q="back" class="sm">↩ ${E(tr('sBack'))}</button>` : ''; HC = hintNow();
    if (PSEL.mv) return `<p class="fq"><b>${E(tr('sTgt', LM(PSEL.mv.n), LP(P.n)))}</b></p><div class="fb">${adjFoes(P).map(F => { const fi = B.sides[1].mons.indexOf(F), st = HC && HC.mi != null && P.mv[HC.mi] === PSEL.mv && HC.tg === fi; return `<button data-q="tg:${fi}" class="swb${st ? ' best' : ''}"><span>${st ? '⭐ ' : ''}${E(LP(F.n))}</span><small>${nf(Math.round(F.hp / F.max * 100))}%</small></button>`; }).join('')}</div><div class="bar"><button data-q="tgx">↩ ${E(tr('sBack'))}</button></div>`;
    const taken = new Set(PSEL.acts.filter(a => a && a.type === 'switch').map(a => a.to)), mgOk = canMega(P) && !PSEL.acts.some(a => a && a.mega);
    return `${PSEL.k === 0 ? rtNoteH() : ''}${hintH(HC, P)}<p class="fq"><b>${E(tr('sWhat', LP(P.n)))}</b>${sd.act.length > 1 ? ` <span class="mu sm">${PSEL.k + 1}/${sd.act.length}</span>` : ''}${back}</p>${mgOk ? megaBtn(PSEL.mega !== 0, HC && HC.mega) : ''}${gimBtn(P)}${mvs(P)}${trapH(P)}${benchT(benchV(0, PSEL.k).filter(i => !taken.has(i)))}`;
  }
  const P = HP0 = act(0); if (P.rech || P.chg) return go;
  HC = hintNow();
  return `${rtNoteH()}${hintH(HC, P)}${canMega(P) ? megaBtn(MEGA, HC && HC.mega) : ''}${gimBtn(P)}${mvs(P)}${trapH(P)}${benchT(benchV(0))}`;
}
/* the panel over the battle: 'why' (the tested numbers, the danger, who moves first), 'log', 'menu' (settings and everything rarely needed) */
function sheetH() {
  if (!SHEET) return '';
  const seg = (ic, lab, q, cur) => segH(ic, lab, q, cur, [[0, 'sOff'], [1, 'sOn']]), P = HP0; let t, h;
  if (SHEET === 'log') { t = tr('sLog'); h = logUl(LGL()); }
  else if (SHEET === 'wc') { const L = B.wc || [], x = L[L.length - 1]; t = tr('wcT') + (x ? ': ' + Math.round(x.p * 100) + '%' : ''); h = wcChart(L) + `<p class="mu sm">${E(tr('wcP'))}</p>` + seg('📈', 'wcT', 'wc', WCON()); }
  else if (SHEET === 'why') {
    if (!HC || HC.pend) { SHEET = ''; return ''; }
    const F = act(1), nx = !multi() && !NEED && F && F.hp > 0 && bench(1).length ? nextFoe() : null, foes = multi() ? P ? adjFoes(P) : [] : [F];
    t = tr('hwWhy'); h = `<p class="cb1">⭐ ${E(HC.t)}</p>${SAFE() ? `<p class="mu sm">🛡️ ${E(tr('sfWhy'))}</p>` : ''}${HC.o ? `<p class="mu sm">${E(HC.o)}</p>` : ''}${NEED || !P ? '' : thrH(P, foes) + spdH() + (canMega(P) ? advMega(P, foes[0]) : '')}${nx && nx.m.n !== F.n ? `<p class="mu sm">👀 ${E(nx.alt ? tr('tlNext2', LP(F.n), X.BT(X.BOSS[B.opp]), LP(nx.m.n), LP(nx.alt.n)) : tr('tlNext', LP(F.n), X.BT(X.BOSS[B.opp]), LP(nx.m.n)))}</p>` : ''}`;
  } else {
    t = tr('hwMore'); const run1 = !VIEW && !BUSY && !NEED;
    if (B.pvp) h = `${bsetH()}<p class="mu sm">${E(window.NET.t('fair'))}</p><div class="fmn"><button data-q="pvgu">🏳️ ${E(window.NET.t('give'))}</button></div>`;
    else h = `${run1 ? `<div class="fmn"><button data-q="ai">🤖 ${E(tr('sAutoT'))}</button><button data-q="auto">⏩ ${E(tr('sToEnd'))}</button></div>` : ''}${bsetH()}${seg('📈', 'wcT', 'wc', WCON())}${seg('🔢', 'hwNum', 'det', DET() ? 1 : 0)}${VIEW ? '' : wiBattleH()}${VIEW ? '' : bugH()}<div class="fmn"><button data-q="close">🏳️ ${E(tr('sGiveUp'))}</button></div>`;
  }
  return `<button class="shx" data-q="sheet:" tabindex="-1" aria-hidden="true"></button><div class="sht" role="dialog" aria-modal="true" aria-label="${E(t)}"><div class="shh"><b>${E(t)}</b><button data-q="sheet:" aria-label="${E(tr('hwX'))}">✕</button></div>${h}</div>`;
}
/* ---------- doubles / triples / rotation screen ---------- */
/* MEGA: Mega Evolve this turn; on by default (a Pokémon holding its Mega Stone is meant to Mega Evolve), you can turn it off */
let PSEL = null, RSEL = null, MEGA = 1, GIMU = 0;
/* the power-up of the game (Tera, Z-Move, Dynamax): off until you tap it, then for this one choice; the hint marks it when it is worth it */
const gimMay = P => !!GM() && canGim(P) && !(PSEL && PSEL.acts.some(a => a && a.g)), gimOn = P => !!GIMU && P && P.side === 0 && gimMay(P);
const gimBtn = P => gimMay(P) ? `<div class="bar"><button type="button" data-q="gim" class="megab${GIMU ? ' on' : ''}" aria-pressed="${!!GIMU}">${HC && HC.g && HINTS() ? '⭐ ' : ''}${GIC()} ${E(gimLab(P))}${GIMU ? ' ✓' : ''}</button></div>` : '';
const gimTake = (P, mv) => { const g = gimOn(P) && (GM() !== 'z' || gimMv(P, mv)) ? 1 : 0; GIMU = 0; return g; };
/* turn playback (single battles): the turn's messages appear one by one and HP bars drain at game speed.
   VIEW = what is shown right now (lines and HP); PLAYED = log lines already shown; settings: animation on/off, log open, hints */
let FLN = 0, BFO = null;
let VIEW = null, SKIP = 0, HPF = null, SEEDNEXT = null, REPLAY = null, RW = null, AUTO = 0;
const MOVE = () => !!X.LS.g('smove', 1), MOVEV = () => { const v = X.LS.g('smove', 1); return v === 0 || v === '0' ? 0 : v === 'slow' || v === 'fast' ? v : 1; };
const SPD = () => { const v = X.LS.g('sspd', null); return v || (X.LS.g('sanim', 1) ? 'norm' : 'off'); }, SPF = () => ({slow:1.7, norm:1, fast:.45})[SPD()] || 1;
const SND = () => !!(X.cryOn && X.cryOn() && X.LS.g('ssnd', 1));
/* a Pokémon's cry when it comes out (lower when it faints), like the games */
const cryOf = e => { if (!SND() || !B || !e || !e[2] || !e[2][0]) return; const k = e[1], t = e[2][0]; if (k !== 'lgGo' && k !== 'lgSend' && k !== 'lgFaint') return; const sd = B.sides[t.s], m = sd && sd.mons.find(x => x.n === t.n); if (m && m.m) X.cry(m.m.k, k === 'lgFaint' ? .78 : 1); };
/* the commentator (cast.js) in practice battles: says what just happened, and at the start of a turn what to look out for (that part belongs to the hints) */
const CTB = {b:null, t:0, u:0}, ctOn = () => !!(window.CAST && CAST.on && B && !B.quiet && !B.pvp && !RW && !AUTO && !REPLAY), ctN = x => LP(x.n);
function castE(e) {
  if (!ctOn()) return; const k = e[1], a = e[2] || [], s = a[0] && a[0].s;
  if (CTB.b !== B) { CTB.b = B; CTB.t = 0; if (B.turn < 2) CAST.ev('kSt', [], 2); }
  if (k === 'lgUse') CTB.u = s; else if (k === 'lgCrit') CAST.ev(CTB.u ? 'kCf' : 'kCm', [], 2); else if (k === 'lgSE') CAST.ev(CTB.u ? 'kSf' : 'kSm', [], 1);
  else if (k === 'lgMiss') CAST.ev(s ? 'kMf' : 'kMm', [], 2); else if (k === 'lgImm' && s && !CTB.u) CAST.ev('kIm', [], 2);
  else if (k === 'lgFaint') CAST.ev(s ? 'kFo' : 'kMo', [ctN(a[0])], 4); else if (k === 'lgWin') CAST.ev('kWi', [], 9); else if (k === 'lgLose' || k === 'lgLong') CAST.ev('kLo', [], 9);
}
/* the effects (bfx.js) for the message shown now: the move flies over, hits land when the HP drop (pv = as shown before) */
let UM = null;
const BXD = {lgBrnD:9, lgPsnD:3, lgSandD:5, lgHailD:14, lgSeedD:11, lgSRHit:5, lgSpHit:4, lgCurseD:7};
function bfxE(e, pv, L, i) {
  if (!window.BFX || !BFX.any || !B) return; const k = e[1], a = e[2] || [], f = SPF(), one = !multi();
  const el = m => m && document.querySelector(`#sbt .fmon[data-m="${m.side}-${vIdx(m)}"] :is(.bspw,.bsp)`), who = t => t && t.m ? one ? vAct(t.s) : vActs(t.s).find(m => m && (m.n === t.n || ilN(m) === t.n)) : null;
  const drop = (p, q) => { const o = []; for (const s of [0, 1]) if (p && p.hp[s] && q.hp[s]) B.sides[s].mons.forEach((m, j) => { const d = q.hp[s][j] - p.hp[s][j]; if (d) o.push([m, d]); }); return o; };
  if (k === 'lgTurn') UM = null;
  if (k === 'lgUse' && a[1] && a[1].w) {
    const A = who(a[0]), w = a[1].w; if (!A) return; let T = []; const n = L[i + 1] && L[i + 1][1];
    if (n !== 'lgCharge' && (w[2] || w[3])) { if (one) T = [vAct(1 - A.side)]; else { for (let j = i + 1; j < L.length && L[j][1] !== 'lgUse' && L[j][1] !== 'lgTurn' && (!T.length || SPRF.has(w[0]) || SPRA.has(w[0])); j++) { if (/^lg(Protd|Imm|Up|Down)/.test(L[j][1])) { const m = who(L[j][2][0]); if (m && m !== A && !T.includes(m)) T.push(m); } if (w[2] && L[j][3]) for (const [m, d] of drop(L[j - 1][3], L[j][3])) if (d < 0 && m !== A && !T.includes(m)) T.push(m); } if (!T.length) T = vActs(1 - A.side).filter(m => m && vHp(m) > 0).slice(0, 1); } }
    UM = {A, w, T}; BFX.use({k:w[0], t:w[1], c:T.length ? w[2] : 0, con:w[4], a:el(A), ts:T.length ? T.map(el) : [], f}); return;
  }
  for (const [m, d] of drop(pv, e[3])) {
    if (d > 0) { BFX.heal(el(m), f); continue; } const mine = UM && UM.w[2] && UM.T.includes(m) && BXD[k] == null; let big = 0;
    if (mine) for (let j = Math.max(0, i - 1); j < Math.min(L.length, i + 7) && (j <= i || L[j][1] !== 'lgUse' && L[j][1] !== 'lgTurn'); j++) if (L[j][1] === 'lgCrit' || L[j][1] === 'lgSE') big = 1;
    BFX.hit(el(m), mine ? UM.w[1] : BXD[k] || 0, big, f); if (mine && BFX.mark) setTimeout(() => BFX.mark(el(m), {k:UM.w[0], t:UM.w[1], c:UM.w[2], con:UM.w[4], p:UM.w[5], big, d:-d / m.max}), 120 * f);
  }
  if (k === 'lgProtd') BFX.guard(el(who(a[0])), f); else if (k === 'lgMiss' && UM) UM.T.forEach(m => BFX.dodge(el(m), f)); else if (/^lg(Up|Down)\d?$/.test(k)) BFX.stat(el(who(a[0])), k[2] === 'U', f);
  else if (k === 'lgFaint') BFX.faint(el(who(a[0])), f); else if (k === 'lgGo' || k === 'lgSend' || k === 'lgDrag') BFX.come(el(who(a[0])), f);
  else if (k === 'lgMega') BFX.glow(el(who(a[1])), undefined, f); else if (k === 'lgTera') BFX.glow(el(who(a[0])), ['#e8fbff', '#8fd8ff', '#ffc9f0', '#fff'], f); else if (k === 'lgDmax' || k === 'lgGmax') BFX.glow(el(who(a[0])), ['#ff2f5e', '#ff8aa5', '#a3123c'], f); else if (k === 'lgZ') BFX.glow(el(who(a[0])), ['#ffe45c', '#fff', '#ffb52a'], f);
}
function castT() {
  if (!ctOn() || B.over || NEED || CTB.b !== B || CTB.t === B.turn) return; const t0 = CTB.t; CTB.t = B.turn; const mine = field(0), foes = field(1); if (!mine.length || !foes.length) return;
  const L = [0, 1].map(s => alive(B.sides[s])); if (L[1].length === 1 && B.sides[1].mons.length > 1 && CTB.l1 !== B) { CTB.l1 = B; return CAST.ev('kLf', [ctN(foes[0])], 3); } if (L[0].length === 1 && B.sides[0].mons.length > 1 && CTB.l0 !== B) { CTB.l0 = B; return CAST.ev('kLm', [ctN(mine[0])], 3); }
  if (!HINTS()) return; let fin = null, dg = null;
  for (const P of mine) { for (const F of foes) if (!fin) for (const mv of usable(P)) { if (!mv.c) continue; const x = est(P, F, mv); if (x.min >= F.hp && x.acc >= .85 && (prio(P, mv) > 0 || faster(P, F))) { fin = F; break; } } const b = thrOf(P, foes); if (b && (!dg || b.v > dg.b.v)) dg = {b, P}; }
  if (fin) CAST.ev('kFi', [ctN(fin)], 3); else if (dg && (dg.b.first || dg.b.sure)) CAST.ev(dg.b.first ? 'kKo' : 'kLt', [ctN(dg.b.F), ctN(dg.P)], 3); else if (!multi() && (!t0 || CTB.f !== foes[0]) && faster(foes[0], mine[0])) CAST.ev('kFa', [ctN(foes[0])], 1);
  CTB.f = foes[0];
}
const ANIM = () => SPD() !== 'off', HINTS = () => !(B && B.pvp) && !!X.LS.g('shint', 1);
let HPV = new WeakMap();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tokEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* "X fainted!" is written while the hit is worked out, before "critical hit" / "lost n%": show it after them, like the games */
function faintOrder(L, from) {
  for (let i = Math.max(0, from); i < L.length; i++) {
    if (L[i][1] !== 'lgFaint') continue;
    for (let j = i + 1; j < Math.min(L.length, i + 8); j++) {
      if (L[j][1] === 'lgUse' || L[j][1] === 'lgTurn' || L[j][1] === 'lgFaint') break;
      if (L[j][1] === 'lgDmg' && tokEq(L[j][2][0], L[i][2][0])) { const f = L.splice(i, 1)[0]; L.splice(j, 0, f); i--; break; }
    }
  }
}
/* rebuild the finished battle up to the start of turn t, with the same dice and the same choices */
/* what the review suggested for the turn you went back to: starred at that turn (move or switch), or at the replacement after a faint in it */
let RTA = null;
function rtAdv() {
  if (!RTA || !B || B.over || B.retryT !== RTA.t) return null;
  const sd = B.sides[0], ok = i => i != null && i >= 0 && sd.mons[i] && sd.mons[i].hp > 0;
  if (NEED) return RTA.rep != null && B.turn === RTA.t && ok(RTA.rep) && bench(0).includes(RTA.rep) ? {sw:RTA.rep, t:tr('rtAdvRep', LP(sd.mons[RTA.rep].n))} : null;
  if (B.turn + 1 !== RTA.t) return null;
  /* a better pick after a faint in this turn: play the turn the same way first (the battle repeats exactly), then the pick has the ⭐ */
  if (RTA.rep != null && RTA.same && !Array.isArray(RTA.same.L)) { const c = RTA.same, rn = sd.mons[RTA.rep] ? LP(sd.mons[RTA.rep].n) : '?';
    if (c.t === 's' && ok(c.to)) return {sw:c.to, t:tr('rtAdvSameSw', LP(sd.mons[c.to].n), rn)};
    const P = act(0), mi = c.i >= 0 && P.mv[c.i] ? c.i : P.mv.findIndex(x => x.k === c.k); if (mi >= 0) return {mi, t:tr('rtAdvSame', LM(P.mv[mi].n), rn)}; }
  if (RTA.sw != null && ok(RTA.sw) && bench(0).includes(RTA.sw)) return {sw:RTA.sw, t:tr('rtAdvSw', LP(sd.mons[RTA.sw].n))};
  if (RTA.mv) { const P = act(0), mi = P.mv.findIndex(x => x.k === RTA.mv); if (mi >= 0 && P.pp[mi] > 0) return {mi, t:tr('rtAdvMv', LM(P.mv[mi].n))}; }
  return null;
}
async function retryFrom(t) {
  const old = B; if (!old || old.seed == null || !old.acts) return;
  REPLAY = {picks:old.picks.slice(), i:0, f:old.fa}; SEEDNEXT = old.seed; NEED = null; VIEW = null;
  try {
    await newBattle(0, 0);
    for (const c of old.acts.slice(0, Math.max(0, t - 1))) { if (B.over) break; await doTurn(actDec(c)); }
  } finally { REPLAY = null; }
  faintOrder(B.log, 0); B.pl = B.log.length; HPV = new WeakMap();
  const same = B.log.every((e, i) => old.log[i] && old.log[i][1] === e[1] && JSON.stringify(old.log[i][2]) === JSON.stringify(e[2]));
  B.retryT = t; B.retryOk = same && !B.over; PSEL = null; RSEL = null; CBM = null;
  setTimeout(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); }, 0);
}
async function replay() {
  if (!B || B.quiet) return;
  const L = B.log, from = B.pl || 0;
  if (!RW) faintOrder(L, from);
  if (!ANIM() && !RW) { for (let i = from; i < L.length; i++) castE(L[i]); if (!AUTO && !SKIP) { for (let i = L.length - 1; i >= from; i--) if (L[i][1] === 'lgGo' || L[i][1] === 'lgSend') { cryOf(L[i]); break; } } B.pl = L.length; SKIP = 0; return; }
  for (let i = from; i < L.length; i++) {
    if (SKIP || !B || B.log !== L) break;
    const e = L[i]; if (!e[3]) continue;
    if (RW && RW.next) { if (e[1] !== 'lgTurn' || i === from) { VIEW = {n:i + 1, snap:e[3]}; continue; } RW.next = 0; }
    const pv = VIEW ? VIEW.snap : (i ? L[i - 1][3] : null); VIEW = {n:i + 1, snap:e[3]}; render(); cryOf(e); castE(e); bfxE(e, pv, L, i);
    let dh = 0; if (pv && pv.hp) for (const s of [0, 1]) B.sides[s].mons.forEach((m, j) => { if (pv.hp[s] && e[3].hp[s]) dh = Math.max(dh, Math.abs(pv.hp[s][j] - e[3].hp[s][j]) / m.max); });
    await sleep(SPF() * (e[1] === 'lgTurn' ? 250 : e[1] === 'hit' ? 280 + Math.round(Math.min(1, dh) * 1300) : 750 + Math.round(Math.min(1, dh) * 1300)));
  }
  if (SKIP) HPV = new WeakMap();
  VIEW = null; SKIP = 0; RW = null; if (B && B.log === L) B.pl = L.length;
}
/* watch a finished battle again from the start, at the chosen speed */
async function rewatch() { if (!B || !B.over || !B.log.length) return; RW = {next:0}; SKIP = 0; B.pl = 0; HPV = new WeakMap(); const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); await replay(); }
/* a turn is worked out in one go: until it is played back, keep showing the state as of the last message shown */
function holdView() {
  if (!B || B.quiet || !ANIM() || VIEW) return;
  const n = B.pl || 0; if (n > 0 && n < B.log.length && B.log[n - 1][3]) VIEW = {n, snap:B.log[n - 1][3]};
}
/* who is out, their HP and status, as shown (during playback: as of the message shown) */
const vAct = s => VIEW ? B.sides[s].mons[VIEW.snap.a[s]] : act(s);
const vActs = s => VIEW && VIEW.snap.act && VIEW.snap.act[s] ? VIEW.snap.act[s].map(i => B.sides[s].mons[i]) : actsOf(s);
const vIdx = m => B.sides[m.side].mons.indexOf(m);
const vHp = m => VIEW && VIEW.snap.hp[m.side] && vIdx(m) >= 0 ? VIEW.snap.hp[m.side][vIdx(m)] : m.hp;
const vB = m => VIEW && VIEW.snap.b && vIdx(m) >= 0 ? VIEW.snap.b[m.side][vIdx(m)] : m.b;
const vV = m => VIEW && VIEW.snap.v && vIdx(m) >= 0 ? VIEW.snap.v[m.side][vIdx(m)] : (m.conf ? 1 : 0) | (m.seed ? 2 : 0) | (m.sub ? 4 : 0) | (m.taunt ? 8 : 0) | (m.chg ? 16 : 0) | (m.rech ? 32 : 0);
const vG = m => !GM() ? 0 : VIEW && VIEW.snap.g && vIdx(m) >= 0 ? VIEW.snap.g[m.side][vIdx(m)] : m.tt != null ? 100 + m.tt : m.dx || 0;
const vIt = m => VIEW && VIEW.snap.it && vIdx(m) >= 0 ? VIEW.snap.it[m.side][vIdx(m)] : m.it;
const vSt = m => VIEW && VIEW.snap.s && VIEW.snap.s[m.side] && vIdx(m) >= 0 ? VIEW.snap.s[m.side][vIdx(m)] : m.s;
const hpTxt = (v, mx, me) => me === 2 ? `${nf(v)}/${nf(mx)} ${tr('n0')}` : (me ? `${nf(v)}/${nf(mx)} ${tr('n0')} · ` : '') + nf(Math.round(v / mx * 1000) / 10) + '%';
/* after each draw the bars (and the HP numbers) run from what was shown before to now: about 1.5 s for a full bar */
function hpAnim() {
  const bars = document.querySelectorAll('#sbt .hp i[data-to]'); if (!bars.length) return;
  requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach(i => {
    const to = +i.dataset.to, fr = parseFloat(i.style.width), dd = Math.abs(to - fr);
    if (!(dd > .05)) { i.style.background = i.dataset.c; return; }
    const d = Math.max(.3, dd / 100 * 1.5) * SPF();
    i.style.transition = `width ${d}s linear, background-color ${d}s linear`; i.style.width = to + '%'; i.style.background = i.dataset.c;
    const box = i.closest('.bmi,.bmc'), t = box && box.querySelector('[data-hpn]');
    if (!t) return;
    const a = +t.dataset.hpf, b = +t.dataset.hpn, mx = +t.dataset.hpm, me = +t.dataset.me, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / (d * 1000)); t.textContent = hpTxt(Math.round(a + (b - a) * k), mx, me); if (k < 1 && t.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  })));
}
/* ---------- best move this turn (single battles): the same checks the after-battle review uses ---------- */
/* the moves the opponent's AI can pick against the Pokémon in front of it: it takes the best score plus up to 8 random points,
   so anything within 8 of the top is possible. It picks before it sees a switch, so a Pokémon you switch in takes one of these */
function foeLikely(F, P) { const o = usable(F).map(mv => ({mv, v:score(F, P, mv)})); if (!o.length) return []; const top = Math.max(...o.map(x => x.v)); return o.filter(x => x.v >= top - 8).map(x => x.mv); }
/* the worst a switch-in takes (share of its HP) from those moves; the move and its damage */
function swTake(F, m, L) { let w = null; for (const mv of L) { if (!mv.c) continue; const e = est(F, m, mv); if (!w || e.max > w.e.max) w = {mv, e}; } return w ? {mv:w.mv, e:w.e, t:w.e.max / Math.max(1, m.hp)} : {mv:null, e:null, t:0}; }
/* the best Pokémon to switch in against F: one that barely gets hurt by the moves F may use comes first, then how hard it hits back */
function pickSw(F, FL, maxT) { let sw = null; if (trapped(act(0))) return null; for (const i of bench(0)) { if (swLoop(i)) continue; const m = B.sides[0].mons[i], tk = swTake(F, m, FL), oo = bestEst(m, F), sc = -tk.t + .3 * Math.min(1, oo.avg / F.hp) + (tk.t < .25 ? 10 : 0); if (tk.t < maxT && (!sw || sc > sw.sc)) sw = {i, m, dd:tk.e || bestEst(F, m), oo, sc, t:tk.t}; } return sw; }
/* back-and-forth switching: the Pokémon you just switched out doesn't get switched straight back in, and after two switches in a row the
   hint stays in and fights, so it never loops while the foe hits for free */
function swMark(to) { const sd = B.sides[0]; B.pSwN = B.pSw && B.pSw.t === B.turn - 1 ? (B.pSwN || 1) + 1 : 1; B.pSw = {t:B.turn, from:sd.a, to}; }
function swLoop(i) { const p = B && B.pSw; return !!p && p.t === B.turn && B.sides[0].a === p.to && B.sides[1].a === p.fa && (i === p.from || (B.pSwN || 0) >= 2); }
/* letting a doomed Pokémon go instead of switching: when it has less HP left (share) than the switch-in would lose, and at most half.
   After the faint the next one comes in for free */
const sacOK = (left, cost) => left <= .5 && cost >= .15 && left < cost;
function coach(P, F) {
  if (!P || !F || P.hp <= 0 || F.hp <= 0 || P.rech || P.chg) return null;
  /* it can still Mega Evolve: judge it as the Mega it will be this turn (faster, stronger, other ability), not its base form */
  if (canMega(P)) { const Q = megaPrev(P); if (Q) { const c = coach1(Q, F); if (c && c.sw == null) { c.mega = 1; c.t = '🧬 ' + tr('sMegaB') + ' → ' + c.t; } return c; } }
  if (GM()) { F = gimF(F); if (canGim(P) && gimWant(P)) { const Q = gimPrev(P), c = coach1(Q, F); if (c && c.sw == null && c.mi != null) { const z = Q.mv[c.mi]; if (z && (z.z0 || GM() === 'tera')) { c.g = 1; c.k = P.mv[c.mi].k; c.t = GIC() + ' ' + gimLab(P) + ' → ' + c.t; } } if (c) return c; } }
  return coach1(P, F);
}
function coach1(P, F) {
  const u = new Set(usable(P).map(x => x.k));
  const opts = P.mv.map((mv, i) => ({mv, i})).filter(o => u.has(o.mv.k) && P.pp[o.i] > 0).map(o => Object.assign(o, {e:est(P, F, o.mv), pr:prio(P, o.mv), sc:score(P, F, o.mv)}));
  if (!opts.length) return null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', rg = (e, mx) => { const a = pc(e.min / mx), b = pc(e.max / mx); return a === b ? a : a + '–' + b; };
  const fast = faster(P, F), first = o => o.pr > 0 || (o.pr === 0 && fast);
  const fo = usable(F).filter(mv => mv.c).map(mv => ({mv, e:est(F, P, mv)})), FL = foeLikely(F, P), foL = fo.filter(x => FL.includes(x.mv));
  const fMax = fo.reduce((a, b) => !a || b.e.max > a.e.max ? b : a, null), fMin = foL.reduce((a, b) => !a || b.e.min > a.e.min ? b : a, null);
  const pSafe = !fMax || fMax.e.max < P.hp, sash = (P.it === 'Focus Sash' || (GN > 4 && P.ab === 'sturdy')) && P.hp === P.max;
  const dmg = opts.filter(o => o.mv.c && o.e.max > 0), bestDmg = dmg.slice().sort((a, b) => b.e.avg * b.e.acc - a.e.avg * a.e.acc || b.pr - a.pr)[0];
  /* 1. a KO that lands before the foe can hit back */
  const risky = o => (o.mv.k === 'suckerpunch' || o.mv.k === 'thunderclap') && fast ? 1 : 0; /* fails if the foe uses a status move: not needed when you're faster anyway */
  const ko = dmg.filter(o => o.e.min >= F.hp && o.e.acc >= .7 && (first(o) || pSafe)).sort((a, b) => b.e.acc - a.e.acc || risky(a) - risky(b) || b.pr - a.pr)[0];
  if (ko) return {mi:ko.i, t:tr(ko.e.acc >= .99 ? 'cbKO' : 'cbKOa', LM(ko.mv.n), LP(F.n), Math.round(ko.e.acc * 100))};
  /* 2. the foe KOs you this turn for sure */
  if (fMin && fMin.e.min >= P.hp && !sash) {
    /* a chance to knock it out first (you move first); worth it over a safe switch only when it usually works */
    const kp = o => (o.e.max - o.e.min ? Math.min(1, (o.e.max - F.hp) / (o.e.max - o.e.min)) : 1) * o.e.acc;
    const race = fast ? dmg.filter(o => o.pr >= 0 && o.e.max >= F.hp && o.e.acc >= .7).sort((a, b) => kp(b) - kp(a))[0] : null;
    if (race && kp(race) >= .6) return {mi:race.i, t:tr('cbRace', LM(race.mv.n), LP(F.n), rg(race.e, F.max))};
    const sw = pickSw(F, FL, .65), sac = sw && bestDmg && sacOK(P.hp / P.max, sw.dd ? sw.dd.max / sw.m.max : 0);
    if (sw && !sac) return {sw:sw.i, t:tr('advSw', LP(F.n), LP(P.n), LM(fMin.mv.n), LP(sw.m.n), rg(sw.dd, sw.m.max), rg(sw.oo, F.max))};
    if (race) return {mi:race.i, t:tr('cbRace', LM(race.mv.n), LP(F.n), rg(race.e, F.max))};
    if (sac) return {mi:bestDmg.i, t:tr('cbSac', LP(P.n), LP(F.n), LM(fMin.mv.n), LP(sw.m.n), rg(sw.dd, sw.m.max), LM(bestDmg.mv.n))};
    if (bestDmg) return {mi:bestDmg.i, t:tr('advNo', LP(F.n), LP(P.n), LM(fMin.mv.n), LM(bestDmg.mv.n))};
  }
  /* nothing this Pokémon has can hurt or hinder the foe (immune, hazards already full, ...): bring in someone who can */
  const useful = opts.filter(o => o.mv.c ? o.e.max > 0 : !whyNot(P, F, o.mv));
  if (!useful.length) { const b = bench(0).length ? pickSw(F, FL, Infinity) : null; if (b) return {sw:b.i, t:tr('cbStuck', LP(P.n), LP(F.n), LP(b.m.n))}; const any = opts.slice().sort((a, b) => b.sc - a.sc)[0]; return {mi:any.i, t:tr('cbStuck0', LP(P.n), LP(F.n))}; }
  /* 3. hazards on your side, a move that clears them, the foe can't knock you out this turn and you still have Pokémon to switch in */
  const hz = B.sides[0].haz && Object.values(B.sides[0].haz).some(v => v > 0), spin = opts.find(o => SPIN.includes(o.mv.k));
  if (hz && spin && pSafe && bench(0).length && !whyNot(P, F, spin.mv)) return {mi:spin.i, t:tr('cbSpin', LM(spin.mv.n))};
  /* 4. otherwise the strongest play by the auto-battle's scoring (leaving out moves that can't work here); for attacks, the hardest-hitting one */
  const top = (opts.filter(o => o.mv.c || !whyNot(P, F, o.mv)).length ? opts.filter(o => o.mv.c || !whyNot(P, F, o.mv)) : opts).slice().sort((a, b) => b.sc - a.sc)[0];
  if (top.mv.c && bestDmg) return {mi:bestDmg.i, t:tr('cbDmg', LM(bestDmg.mv.n), rg(bestDmg.e, F.max), LP(F.n))};
  return {mi:top.i, t:tr(pSafe ? 'cbStSafe' : 'cbSt', LM(top.mv.n), LP(F.n))};
}
/* would the quick ⭐ switch this Pokémon right back out once it is sent in after a faint? Then it only takes a hit for nothing:
   the one it would switch to should come in instead (singles; a copy of the battle, nothing changes) */
function repOut(i, slot) {
  if (B.fmt && B.fmt !== 's') return false;
  const keepB = B, keepR = RNG; let out = false;
  try { B = simCopy(); RNG = mulberry(4242 + i); sendIn(0, i, 1, slot); replRest(); const P = act(0), F = act(1);
    if (!B.over && P && F && P.hp > 0 && F.hp > 0) { const c = coach(P, F); out = !!(c && c.sw != null); } }
  catch (e) { out = false; } finally { B = keepB; RNG = keepR; }
  return out;
}
/* who to send in after a faint */
const coachRep = F => asMega(0, () => coachRepA(F)), coachRep2 = slot => asMega(0, () => coachRep2A(slot));
function coachRepA(F) {
  if (!F || F.hp <= 0) return null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', rg = (e, mx) => { const a = pc(e.min / mx), b = pc(e.max / mx); return a === b ? a : a + '–' + b; };
  const L = bench(0).map(i => ({i, m:B.sides[0].mons[i]})).map(o => Object.assign(o, {sc:swScore(o.m, F)})).sort((a, b) => b.sc - a.sc), best = L.find(o => !repOut(o.i)) || L[0];
  if (!best) return null;
  return {sw:best.i, t:tr('cbRep', LP(best.m.n), rg(bestEst(F, best.m), best.m.max), LP(F.n), rg(bestEst(best.m, F), F.max))};
}
/* both fainted at once: you pick first and the opponent picks after seeing yours (its AI sends in what does best against it).
   Safest pick: the one that does best against that reply, and still holds up against anything else they have left */
function dkoScores(slot, fb) {
  return bench(0, slot).map(i => { const m = B.sides[0].mons[i], r = fb.slice().sort((a, b) => swScore(b, m) - swScore(a, m))[0], worst = Math.min(...fb.map(f => swScore(m, f)));
    return {i, m, r, worst, sc:.6 * swScore(m, r) + .4 * worst, dealt:B.dmgBy['0:' + m.n] || 0}; }).sort((a, b) => b.sc - a.sc);
}
const dkoFoes = () => alive(B.sides[1]).filter(m => !B.sides[1].act.some(i => B.sides[1].mons[i] === m && m.hp > 0));
function coachRep2A(slot) {
  const fb = dkoFoes(); if (!fb.length) return null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', rg = (e, mx) => { const a = pc(e.min / mx), b = pc(e.max / mx); return a === b ? a : a + '–' + b; };
  const L = dkoScores(slot, fb), c = L[0];
  if (!c) return null;
  const all = fb.length > 1 && L.every(x => x.worst <= c.worst);
  return {sw:c.i, t:tr('cbRep2', LP(c.m.n), LP(c.r.n), rg(bestEst(c.r, c.m), c.m.max), rg(bestEst(c.m, c.r), c.r.max)) + (all ? ' ' + tr('cbRep2W') : '')};
}
/* who to send in, tested: from the battle exactly as it is now, play it out many times with each pick (the AI plays both sides)
   and star the one that wins most. Runs in the background while you choose; the quick estimate shows until it is done */
let REPSIM = null;
/* rounds after the first: [play-outs, starting from, only if it took less than this many ms so far] */
const simRounds = (a, b) => [[b, a, 4000], ...(poolGet() ? [[80, a + b, 1500], [120, a + b + 80, 2200]] : [])];
/* a copy of the battle that keeps who-points-to-whom, but shares what never changes (dex entries and moves): many times faster than a full copy */
function fastCopy(o, seen) {
  if (o === null || typeof o !== 'object') return o;
  const h = seen.get(o); if (h) return h;
  let c;
  if (Array.isArray(o)) { c = new Array(o.length); seen.set(o, c); for (let i = 0; i < o.length; i++) { const v = o[i]; c[i] = v !== null && typeof v === 'object' ? fastCopy(v, seen) : v; } return c; }
  if (o instanceof Set) { c = new Set(); seen.set(o, c); for (const v of o) c.add(fastCopy(v, seen)); return c; }
  if (o instanceof Map) { c = new Map(); seen.set(o, c); for (const [k, v] of o) c.set(fastCopy(k, seen), fastCopy(v, seen)); return c; }
  c = {}; seen.set(o, c);
  for (const k in o) { const v = o[k]; c[k] = v === null || typeof v !== 'object' ? v : (k === 'm' && v.hp === undefined) || k === 'lastMv' ? v : k === 'mv' || k === 'mv0' ? (Array.isArray(v) ? v.slice() : v) : fastCopy(v, seen); }
  return c;
}
function simCopy(v) {
  const keep = {fa:B.fa, log:B.log, rec:B.rec, reps:B.reps, acts:B.acts, picks:B.picks, review:B.review, repSim:B.repSim, actSim:B.actSim, simC:B.simC, msim:B.msim, hs:B.hs}; let C;
  B.log = []; B.rec = []; B.reps = []; B.acts = null; B.picks = null; B.fa = null; B.review = null; B.repSim = null; B.actSim = null; B.simC = null; B.msim = null; B.hs = null;
  try { C = masked(v == null ? 1 : v, () => fastCopy(B, new Map())); } finally { Object.assign(B, keep); }
  C.quiet = 1; C.autoP = 1; return C;
}
/* the other replacements after yours, as the auto-battle makes them (without waiting), then entry abilities */
function replRest() {
  if (multi()) {
    for (const s of [0, 1]) { const sd = B.sides[s]; for (let k = 0; k < sd.act.length; k++) { if (sd.mons[sd.act[k]].hp > 0 || !bench(s, k).length) continue; sendIn(s, pickSwitch(s, k), 1, k); } }
    if (B.fmt === 't') for (const s of [0, 1]) { const sd = B.sides[s], F = field(s); if (F.length === 1 && sd.act.length === 3) { const k = slotOf(F[0]); if (k !== 1) [sd.act[1], sd.act[k]] = [sd.act[k], sd.act[1]]; } }
    for (const m of [...field(0), ...field(1)].filter(m => m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
  } else if (B.fmt === 'r') {
    for (const s of [0, 1]) { const sd = B.sides[s]; if (sd.mons[sd.a].hp > 0) continue; const k = sd.act.indexOf(sd.a);
      if (bench(s).length) sendIn(s, pickSwitch(s, k), 1, k); else { const i = sd.act.find(j => sd.mons[j].hp > 0); if (i != null) sd.a = i; } }
    for (const m of [0, 1].map(act).filter(m => m.hp > 0 && m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
  } else {
    if (act(1).hp <= 0 && bench(1).length) sendIn(1, pickSwitch(1), 1);
    for (const m of [0, 1].map(act).filter(m => m.hp > 0 && m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
  }
  checkEnd();
}
async function rollRep(base, c, slot, n, seed0, k0) { return roll(base, () => { sendIn(0, c, 1, slot); replRest(); return null; }, n, seed0, k0); }
/* a tested option <-> the battle action it stands for (by index, so it means the same in a copied battle) */
function optAct(o, m) {
  if (!o) return null;
  if (o.sw != null) return {type:'switch', to:o.sw}; if (o.bag) return {type:'bag', bag:o.bag};
  const mv = o.st ? struggle() : (o.k && m.mv.find(x => x.k === o.k)) || m.mv[o.mi] || struggle(), a = {type:'move', mv, mega:o.mega ? 1 : 0}; if (o.g) a.g = 1;
  if (o.rot != null) a.rot = o.rot;
  if (multi()) a.tg = o.tg >= 0 ? B.sides[1].mons[o.tg] : adjFoes(m)[0] || null;
  return a;
}
/* ---------- win chance ----------
   How often you win from here: with hints on it is the tested ⭐ itself (so both say the same number), else quiet play-outs with the computer on both sides.
   One value per turn is kept for the arrow and the curve (B.wc: [{t: turn, p}]) */
const WCON = () => !(B && B.pvp) && X.LS.g('swc', 1) ? 1 : 0; let WCA = null;
const wcKey = () => NEED ? repSimKey() : actSimKey();
function wcSet(p, key) { if (!B || B.quiet || B.over || !key) return; const L = B.wc = B.wc || [], x = L.find(o => o.t === B.turn), v = Math.max(.01, Math.min(.99, p)); if (x) x.p = v; else L.push({t:B.turn, p:v}); B.wcK = key; }
function wcRun() {
  const key = wcKey(), base = B; if (!key || NEED || (WCA && WCA.key === key) || (B.wcK === key) || (multi() && PSEL && PSEL.k)) return; const me = WCA = {key};
  setTimeout(async () => { const live = () => B === base && WCA === me && wcKey() === key, o = {w:0, n:0, s:0}, seed = 9090 + base.turn * 31, q = {auto:1}, ctx = multi() ? {k:0, prev:[]} : null; if (!live()) return;
    if (await rollMany(base, live, [{o, n:64, k0:0}], (a, c, k) => rollAct(base, q, c, seed, k, ctx), () => ({o:q, seed, ctx}), () => {}) && live() && o.n) { wcSet(o.w / o.n, key); render(); } }, 0);
}
function wcH() {
  if (!WCON() || REPLAY || !B || B.quiet || B.over) return ''; const L = B.wc || [], x = L[L.length - 1], y = L[L.length - 2], key = VIEW ? '' : wcKey();
  if (!VIEW && !BUSY && key && B.wcK !== key && (!HINTS() || (ACTSIM && ACTSIM.key === key && ACTSIM.skip))) wcRun();
  const p = x ? Math.round(x.p * 100) : 0, d = x && y ? p - Math.round(y.p * 100) : 0, old = !x || VIEW || (BUSY && !NEED) || B.wcK !== key;
  return `<button class="wcb${old ? ' old' : ''}" data-q="sheet:wc" aria-label="${E(tr('wcT'))}${x ? ' ' + p + '%' : ''}"><span>${E(tr('wcS'))}</span><i aria-hidden="true"><b style="width:${p}%"></b></i><strong>${x ? p + '%' : '…'}</strong>${Math.abs(d) >= 5 ? `<small>${d > 0 ? '▲' : '▼'} ${Math.abs(d)}</small>` : ''}</button>`;
}
/* the curve: one line, the even line at 50%, every turn can be tapped; the biggest change in words */
function wcChart(L) {
  if (!L || L.length < 2) return ''; const W = 320, H = 110, x0 = 30, x1 = W - 42, y0 = 10, y1 = H - 20, t0 = L[0].t, t1 = L[L.length - 1].t, X0 = t => x0 + (t - t0) / Math.max(1, t1 - t0) * (x1 - x0), Y = p => y1 - p * (y1 - y0), pc = p => Math.round(p * 100) + '%';
  let big = null; for (let i = 1; i < L.length; i++) { const d = (Math.round(L[i].p * 100) - Math.round(L[i - 1].p * 100)) / 100; if (!big || Math.abs(d) > Math.abs(big.d)) big = {d, t:L[i].t}; }
  const e = L[L.length - 1], w = (x1 - x0) / Math.max(1, L.length - 1), tn = t => t ? tr('lgTurn', t) : tr('wcSt');
  return `<div class="wcc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(L.map(o => tn(o.t) + ' ' + pc(o.p)).join(', '))}">${[0, .5, 1].map(v => `<line class="g${v === .5 ? ' m' : ''}" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 5}" y="${Y(v) + 3.5}" text-anchor="end">${v * 100}%</text>`).join('')}<polyline points="${L.map(o => X0(o.t).toFixed(1) + ',' + Y(o.p).toFixed(1)).join(' ')}"/><circle cx="${X0(e.t)}" cy="${Y(e.p)}" r="4.5"/><text class="v" x="${x1 + 7}" y="${Y(e.p) + 4}">${pc(e.p)}</text><text x="${x0}" y="${H - 5}">${E(tn(t0))}</text><text x="${x1}" y="${H - 5}" text-anchor="end">${E(tn(t1))}</text>${L.map(o => `<rect data-wct="${E(tn(o.t) + ': ' + pc(o.p))}" x="${X0(o.t) - w / 2}" y="0" width="${w}" height="${H}"/>`).join('')}</svg><p class="sm" role="status">${big && Math.abs(big.d) >= .1 ? E(tr(big.d < 0 ? 'wcDrop' : 'wcUp', tn(big.t), Math.round(Math.abs(big.d) * 100))) : ''}</p></div>`;
}
const actOpt = (a, m) => !a ? null : a.type === 'switch' ? {sw:a.to} : {mi:m && a.mv ? m.mv.indexOf(a.mv) : -1, k:a.mv ? a.mv.k : '', st:a.mv && a.mv.k === 'struggle' ? 1 : 0, tg:a.tg && a.tg.side === 1 ? B.sides[1].mons.indexOf(a.tg) : -1, mega:a.mega ? 1 : 0, g:a.g ? 1 : 0, rot:a.rot};
/* a turn choice, then both sides played to the end. Doubles / triples: the Pokémon being chosen for gets the option, the ones before it
   what you already picked, the ones after it what the auto-battle would do */
async function rollAct(base, o, n, seed0, k0, ctx) { return roll(base, () => {
  const sd = B.sides[0]; if (o.auto) return null;
  if (!B.fmt || B.fmt === 's') return optAct(o, act(0));
  if (B.fmt === 'r') return optAct(o, o.rot != null ? sd.mons[sd.act[o.rot]] : act(0));
  const ai = chooseAIm(0);
  return sd.act.map((i, j) => { const m = sd.mons[i]; if (!m || m.hp <= 0) return null; return j < ctx.k ? optAct(ctx.prev[j], m) : j === ctx.k ? optAct(o, m) : ai[j]; });
}, n, seed0, k0); }
/* ---------- keep everyone alive (Nuzlocke) ----------
   The hints then rank a choice by how many of your Pokémon are still standing at the end (a lost battle = nobody), not by wins alone. SFP: this play-out is played carefully too:
   a Pokémon that could be knocked out this turn makes room for one that takes the hit well, instead of trading itself */
const SAFE = () => X.nzOn ? +(X.LS.g('ssafe', null) == null ? X.nzOn() : X.LS.g('ssafe', 0)) ? 1 : 0 : 0; let SFP = 0;
function careful() {
  const one = (P, foes, slot, taken) => {
    if (!P || P.hp <= 0 || P.ally || P.rech || P.chg || P.dx || trapped(P) || (P.vin && B.turn - P.vin < 2)) return null;
    let mx = 0; for (const F of foes) mx += bestEst(F, P).max; if (mx < P.hp) return null;
    for (const F of foes) if (foes.length === 1) for (const mv of usable(P)) if (mv.c && mv.a >= 95) { const e = est(P, F, mv), pr = prio(P, mv); if (e.min >= F.hp && e.acc >= .95 && (pr > 0 || (!pr && faster(P, F)))) return null; }
    let b = -1, bv = SFK.take; for (const i of bench(0, slot)) { if (taken.has(i)) continue; const m = B.sides[0].mons[i]; let t = 0, o = 0; for (const F of foes) { t += bestEst(F, m).max / m.hp; o = Math.max(o, Math.min(1, bestEst(m, F).avg / F.hp)); } if (t >= SFK.take) continue; const v = t - SFK.off * o; if (v < bv) { bv = v; b = i; } }
    return b < 0 ? null : {type:'switch', to:b, vs:1};
  };
  if (B.fmt === 'r') return null;
  if (!multi()) return one(act(0), [act(1)].filter(F => F && F.hp > 0), null, new Set());
  const sd = B.sides[0], ai = chooseAI(0), T = new Set(); if (!Array.isArray(ai)) return null; ai.forEach(a => { if (a && a.type === 'switch') T.add(a.to); });
  return ai.map((a, k) => { const P = sd.mons[sd.act[k]]; if (!a || a.type === 'switch' || !P) return a; const c = one(P, adjFoes(P).filter(F => F.hp > 0), k, T); if (c) T.add(c.to); return c || a; });
}
let SFK = {take:.5, off:.3};
/* how many of yours are still standing, for the hint text */
const sfOn = () => { SFP = B && !B.quiet ? SAFE() : 0; return SFP; }, sfN = o => nf((Math.round(o.v / Math.max(1, o.n) * alive(B.sides[0]).filter(m => !m.ally).length * 10) / 10).toFixed(1).replace(/\.0$/, '') * 1), sfT = (o, lab) => tr('sfBest', lab, sfN(o), alive(B.sides[0]).filter(m => !m.ally).length, Math.round(o.w / Math.max(1, o.n) * 100) + '%');
/* your side in a play-out follows the quick ⭐ (it also switches out of bad match-ups), so a choice is tested the way you'd go on playing;
   the opponent plays as it always does */
function playP() {
  if (SFP) { const a = careful(); if (a) return a; }
  if (B.fmt && B.fmt !== 's') return chooseAI(0);
  const P = act(0), F = act(1);
  if (!P || !F || P.hp <= 0 || F.hp <= 0 || P.rech || P.chg) return chooseAI(0);
  let c = null; try { c = coach(P, F); } catch (e) { c = null; }
  if (c && c.sw != null && bench(0).includes(c.sw)) return {type:'switch', to:c.sw};
  if (c && c.mi != null && P.mv[c.mi] && P.pp[c.mi] > 0) return {type:'move', mv:P.mv[c.mi]};
  return chooseAI(0);
}
async function roll(base, first, n, seed0, k0) {
  k0 = k0 || 0; let w = 0, sc = 0, sv = 0; const keepR = RNG, live = B, own = base.sides[0].mons.filter(m => !m.ally && m.hp > 0).length || 1;
  for (let k = k0; k < k0 + n; k++) {
    if (B !== live) return null;
    const keepB = B; B = base; let C; try { C = simCopy(); } finally { B = keepB; }
    B = C; RNG = mulberry(seed0 + k * 7919);
    try {
      const a = first(); if (a) await doTurn(a);
      let t = 0; while (!B.over && t++ < 150) await doTurn(playP());
      const mine = B.sides[0].mons.filter(m => !m.ally), foes = B.sides[1].mons;
      if (B.win) { w++; sv += mine.filter(m => m.hp > 0).length / own; sc += 1 + .5 * mine.reduce((a, m) => a + Math.max(0, m.hp) / m.max, 0) / mine.length; }
      else sc += .5 * foes.reduce((a, m) => a + 1 - Math.max(0, m.hp) / m.max, 0) / foes.length;
    } catch (e) { console.warn('roll', e); } finally { B = keepB; RNG = keepR; }
    if (k % 4 === 3 && !WORKER) await new Promise(r => setTimeout(r, 0));
  }
  return {w, n, s:sc, v:sv};
}
/* ---------- several cores ----------
   Test battles run in background workers, one per spare core, so hints and team tests are ready sooner and the page stays smooth.
   A worker runs this very file's code (its source is handed over, so page and worker can never be different versions), gets the same battle and the
   same dice, and so gives the same result as the page itself. Without workers (old browser, blocked, an error) everything runs in the page as before. */
let POOL = null, POOLX = 0, BID = 0;
const WORKER = !!X._wk;
/* a battle as plain data: Pokémon and moves from the data files travel as their keys */
function wire(o, seen) {
  if (o === null || typeof o !== 'object') return o;
  const h = seen.get(o); if (h) return h; let c;
  if (Array.isArray(o)) { c = new Array(o.length); seen.set(o, c); for (let i = 0; i < o.length; i++) c[i] = wire(o[i], seen); return c; }
  if (o instanceof Set) { c = new Set(); seen.set(o, c); for (const v of o) c.add(wire(v, seen)); return c; }
  if (o instanceof Map) { c = new Map(); seen.set(o, c); for (const [k, v] of o) c.set(wire(k, seen), wire(v, seen)); return c; }
  c = {}; seen.set(o, c); const mvw = v => v && X.MVN[v.k] != null && X.MV[X.MVN[v.k]] === v ? {$v:v.k} : v;
  for (const k in o) { const v = o[k]; if (typeof v === 'function') continue; c[k] = v === null || typeof v !== 'object' ? v : k === 'm' && v.hp === undefined ? (X.BYK.get(v.k) === v ? {$m:v.k} : v) : k === 'lastMv' ? mvw(v) : k === 'mv' ? (Array.isArray(v) ? v.map(mvw) : mvw(v)) : wire(v, seen); }
  return c;
}
function unwire(o, seen) {
  if (o === null || typeof o !== 'object' || seen.has(o)) return o; seen.add(o);
  const r = v => v && typeof v === 'object' ? (v.$m != null ? X.BYK.get(v.$m) : v.$v != null ? X.MV[X.MVN[v.$v]] : unwire(v, seen)) : v;
  if (Array.isArray(o)) for (let i = 0; i < o.length; i++) o[i] = r(o[i]);
  else if (o instanceof Set) o.forEach(v => unwire(v, seen)); else if (o instanceof Map) o.forEach((v, k) => { unwire(k, seen); unwire(v, seen); });
  else for (const k in o) o[k] = r(o[k]);
  return o;
}
/* the stats every form of these Pokémon can have in battle (Mega Evolution, form changes): worked out here, because each game has its own formula */
const STK = (m, lv, nat, ev, iv) => m.k + '|' + lv + '|' + nat + '|' + ev + '|' + (iv || ''); let BYD = null;
function statTab() {
  if (!BYD) { BYD = new Map(); for (const m of X.BYK.values()) { if (!BYD.has(m.d)) BYD.set(m.d, []); BYD.get(m.d).push(m); } }
  const T = {}; for (const sd of B.sides) for (const p of sd.mons) for (const m of new Set([p.m, ...(BYD.get(p.m.d) || [])])) T[STK(m, p.lv, p.nat, p.ev, p.iv)] = X.stats(m, p.lv, p.nat, p.ev, p.iv);
  return T;
}
function wireB() {
  const nul = ['fa', 'acts', 'picks', 'review', 'repSim', 'actSim', 'simC', 'msim'], keep = {}; for (const k of [...nul, 'log', 'rec', 'reps']) keep[k] = B[k];
  for (const k of nul) B[k] = null; B.log = []; B.rec = []; B.reps = [];
  try { return {B:wire(B, new Map()), ST:statTab()}; } finally { Object.assign(B, keep); }
}
const poolOff = () => { POOLX = 1; const P = POOL; POOL = null; if (!P) return; clearTimeout(P.tm); P.W.forEach(w => { try { w.w.terminate(); } catch (e) {} }); [...P.Q.splice(0), ...P.W.flatMap(w => w.job)].forEach(j => j && j.res(null)); };
const poolN = () => { const c = navigator.hardwareConcurrency || 1; return c < 3 ? 0 : Math.min(6, c - 1); };
function poolGet() {
  if (POOL || POOLX || WORKER) return POOL;
  const n = poolN(); if (n < 2 || typeof Worker !== 'function' || typeof window.SIM !== 'function' || !Object.keys(FX).length) return null;
  try {
    const dt = {}, E1 = X.TY.map((x, a) => X.TY.map((y, t) => X.dm(a, [t], '')));
    for (const a of Object.values(X.AB)) { const k = X.norm(a.n), r = {}; let any = 0; X.TY.forEach((x, i) => { const t = E1[i].findIndex(v => v === 1), f = X.dm(i, [t], a.n); if (f !== 1) { r[i] = f; any = 1; } }); if (any) dt[k] = r; }
    const slim = o => { const c = {}; for (const k in o) if (k !== 'raw' && k !== 'wh') c[k] = o[k]; return c; };
    const init = {t:'init', g:{id:window.GAME.id, rules:JSON.parse(JSON.stringify(RU)), files:{}}, fx:FX, x:{TI:X.TI, TY:X.TY, MV:X.MV, MVN:X.MVN, MS:X.MS, AB:Object.fromEntries(Object.entries(X.AB).map(([k, a]) => [k, {id:a.id, n:a.n}])), BYK:[...X.BYK].map(([k, m]) => [k, slim(m)])}, E1, dt};
    const src = `self.window=self;const N=()=>null;self.document={addEventListener:N,getElementById:N,querySelector:N,querySelectorAll:()=>[],documentElement:{}};self.localStorage={getItem:N,setItem:N};const S=(${window.SIM.toString()});let M,q=Promise.resolve();/* one job after the other: the page takes the answers in the order it asked */onmessage=e=>{q=q.then(()=>H(e.data))};const H=async d=>{try{if(d.t==='init'){self.GAME=d.g;const x=d.x,nm=n=>String(n),T=new Map();x._wk=T;x.BYK=new Map(x.BYK);x.nm=new Map();x.norm=s=>{let r=x.nm.get(s);if(r===undefined)x.nm.set(s,r=String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,''));return r};x.dm=(a,ts,ab)=>{const r=d.dt[x.norm(ab||'')],f=r?r[a]:undefined;if(f===0)return 0;const v=ts.reduce((p,t)=>p*d.E1[a][t],1);return f===undefined?v:v*f};x.LS={g:(k,v)=>v,s:N};x.tr=nm;x.E=x.LP=x.LM=x.LI=x.LA=x.LT=x.nf=nm;x.BOSS={};x.evs=v=>v;M=S(x)._w;M.init(d.fx);postMessage({t:'ready'});return}postMessage({t:'r',r:await M.job(d)})}catch(err){postMessage({t:'r',r:null,e:String(err&&err.stack||err).slice(0,300)})}}`;
    const url = URL.createObjectURL(new Blob([src], {type:'text/javascript'})), P = POOL = {W:[], Q:[], n, bad:0, jobs:0};
    P.go = () => { for (let k = 0; k < 12; k++) for (const w of P.W) { if (!w.ok || w.job.length > k) continue; if (!P.Q.length || (k > 2 && P.Q[0].m.t === 'roll')) return; const j = P.Q.shift(); w.job.push(j); const m = j.m; /* a few jobs wait at each worker, so it never idles while the page is busy */ if (j.b) { m.bid = j.b.id; if (w.bid !== j.b.id) { m.base = j.b.d; w.bid = j.b.id; } else delete m.base; } w.w.postMessage(m); } };
    P.run = (m, b) => new Promise(res => { P.Q.push({m, b, res}); P.go(); });
    P.drop = id => { P.Q = P.Q.filter(j => { if (j.b && j.b.id === id) { j.res(undefined); return false; } return true; }); };
    for (let i = 0; i < n; i++) { const w = {w:new Worker(url), ok:0, job:[], bid:0}; P.W.push(w);
      w.w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); poolOff(); };
      w.w.onmessage = e => { if (e.data.t === 'ready') { w.ok = 1; } else { const j = w.job.shift(); if (e.data.e) { console.warn('worker', e.data.e); if (++P.bad > 5) { if (j) j.res(null); poolOff(); return; } } P.jobs++; if (j) j.res(e.data.r); } P.go(); };
      w.w.postMessage(init); }
    P.tm = setTimeout(() => { if (POOL === P && !P.W.some(w => w.ok)) poolOff(); }, 12000);
  } catch (e) { console.warn('workers', e); poolOff(); }
  return POOL;
}
/* the worker's side: one job = a few play-outs of a choice, or one whole battle */
let WB = null;
const WK = {
  init(f) { Object.assign(FX, f); fxP = Promise.resolve(); },
  async job(d) {
    if (d.base) { unwire(d.base.B, new Set()); WB = d.base.B; } const src = d.base || d.one; if (src) for (const k in src.ST) X._wk.set(k, src.ST[k]);
    if (d.v) AIV = d.v; SFP = d.sf || 0;
    if (d.t === 'roll') { B = WB; const r = d.sw != null ? await rollRep(WB, d.sw, d.slot, d.n, d.seed, d.k0) : await rollAct(WB, d.o, d.n, d.seed, d.k0, d.ctx); B = null; return r; }
    if (d.t === 'judge') { B = unwire(d.one.B, new Set()); try { return await judge0(d.mine, d.seed); } finally { B = null; } }
    B = unwire(d.one.B, new Set()); RNG = d.rs == null ? Math.random : mulberry(d.rs);
    while (!B.over) await doTurn(chooseAI(0));
    const r = batRes(); B = null; return r;
  }
};
if (WORKER) X.stats = (m, lv, nat, ev, iv) => { const v = X._wk.get(STK(m, lv, nat, ev, iv)); if (!v) throw new Error('no stats for ' + m.k); return v.slice(); };
/* your lead (in doubles and triples: which part of them) was down by the end of turn 2. The tests used to count wins only, so a lead that is thrown away at once
   looked as good as one that fights on: LDP is what that costs in the score (a lead that at least took one with it: a little less) */
const LDP = .1;
/* how teams and leads are chosen, the player's choice: safe = fewest losses (wins, then HP left; a lead that is lost at once costs), fast ("risky") = as many wins
   in fewer turns, a lead may be given up for it. HP, lead and turns only count in battles that are won: a hopeless start must first of all find wins (with the lead
   counted always, the search stayed at 0% against Hilda with a box that can win 69%). x: per battle {w wins, h HP left, dl damage done, ew lead lost early, tw turns} */
let STYT = null; const STY = () => STYT || (X.LS && X.LS.g('tsty', 'safe') === 'fast' ? 'fast' : 'safe');
const STW = {safe:{h:.05, t:0, e:LDP, d:.05}, fast:{h:0, t:.02, e:.03, d:.05}};
const teamSc = (x, sty) => { const q = STW[sty || STY()]; return x.w + q.h * (x.h || 0) + q.d * (x.dl || 0) - q.e * (x.ew || 0) - q.t * (x.tw || 0); };
const leadGone = b => { const L = b.sides[0].mons.slice(0, FN[b.fmt] || 1).filter(m => !m.ally); return L.length ? L.filter(m => m.fT != null && m.fT <= 2).reduce((a, m) => a + (m.fT === 2 && m.fK ? .7 : 1), 0) / L.length : 0; };
const batRes = () => ({ef:leadGone(B), win:B.win ? 1 : 0, turn:B.turn, left:alive(B.sides[0]).filter(m => !m.ally).length, h:alive(B.sides[0]).filter(m => !m.ally).reduce((a, m) => a + m.hp / m.max, 0), dl:B.sides[1].mons.reduce((a, m) => a + 1 - Math.max(0, m.hp) / m.max, 0) / B.sides[1].mons.length, fb:B.fb, koBy:B.koBy, dmv:B.dmv || {}, smv:B.smv || {}});
/* n battles, all set up right away (so the caller can put its setup back at once), then played in the workers. rs: the dice, per battle */
function batMany(n, make) {
  const P = poolGet(), keep = B, keepR = RNG, L = [];
  try { for (let i = 0; i < n; i++) { make(i); L.push({one:wireB(), rs:RNG.s ? Math.floor(RNG() * 4294967296) : null, ld:B.ld}); } } finally { B = keep; RNG = keepR; }
  return L.map(x => ({ld:x.ld, p:P.run({t:'bat', one:x.one, rs:x.rs, v:AIV}).then(async r => { if (r) return r; /* the worker failed: play it here */
    while (B && B.quiet) await new Promise(q => setTimeout(q, 20)); const k = B, kr = RNG; try { B = unwire(x.one.B, new Set()); RNG = x.rs == null ? Math.random : mulberry(x.rs); while (!B.over) await doTurn(chooseAI(0)); return batRes(); } finally { B = k; RNG = kr; } })}));
}
/* play-outs of several choices of the turn on screen. T: [{o, n, k0}]; one = the same in the page; wk = what a worker needs to know */
async function rollMany(base, live, T, one, wk, prog) {
  const P = poolGet(), add = (o, r) => { o.w += r.w; o.n += r.n; o.s += r.s; o.v = (o.v || 0) + (r.v || 0); o.sc = o.s / o.n; }, sf = SFP;
  if (!P) { for (const t of T) { const r = await one(t.o, t.n, t.k0); if (!r || !live()) return false; add(t.o, r); prog(t.n); } return true; }
  const kB = B; let d0; B = base; try { d0 = wireB(); } finally { B = kB; } const b = {id:++BID, d:d0}, C = []; for (const t of T) for (let k = 0; k < t.n; k += 4) C.push({o:t.o, n:Math.min(4, t.n - k), k0:t.k0 + k});
  let ok = true;
  await Promise.all(C.map(async c => { const r = await P.run(Object.assign({t:'roll', n:c.n, k0:c.k0, v:AIV, sf}, wk(c.o)), b); if (!ok) return; if (!live()) { ok = false; P.drop(b.id); return; } c.r = r; if (r) prog(c.n); }));
  if (!ok) return false;
  for (const c of C) { if (!c.r) { c.r = await one(c.o, c.n, c.k0); if (!c.r || !live()) return false; prog(c.n); } add(c.o, c.r); }
  return true;
}
/* order of tested options: how often they win (a little caution for few play-outs), then how far they get */
const simRank = o => (((o.sf ? o.v : o.w) || 0) + 1) / (o.n + 2) + .02 * (o.sc || 0), simSort = (a, b) => simRank(b) - simRank(a);
/* is this tested option the one the quick ⭐ picked? */
function sameOpt(o, q) {
  if (!o || !q) return false;
  if (o.i != null) return q.sw === o.i;
  if (q.sw != null || o.sw != null) return q.sw != null && o.sw === q.sw;
  if (q.rot != null && o.rot != null && q.rot !== o.rot || !!o.g !== !!q.g && o.sw == null) return false;
  return !o.st && o.mi === q.mi && (q.tg == null || q.tg < 0 || o.tg == null || o.tg < 0 || o.tg === q.tg);
}
/* the ⭐ after testing: the quick pick stays unless another option does better (5 points more wins: a pick that wins less than another reads wrong; when everything wins or
   everything loses, clearly more HP left or damage done), so close calls don't jump around on play-out luck */
function simPick(R, q) {
  /* somebody who would faint right away is only sent in if that wins clearly more often (and never in careful runs) */
  const top = f => Math.max(0, ...R.filter(f).map(o => o.w / Math.max(1, o.n))); if (R.some(o => o.out) && R.some(o => !o.out) && (R[0].sf || R[0].n < 24 || top(o => o.out) - top(o => !o.out) < .15)) R = R.filter(o => !o.out);
  if (R.some(o => o.sw != null && swLoop(o.sw)) && R.some(o => o.sw == null || !swLoop(o.sw))) R = R.filter(o => o.sw == null || !swLoop(o.sw));
  const b = R[0], qo = q ? (R.find(o => sameOpt(o, q) && !!o.mega === !!q.mega) || R.find(o => sameOpt(o, q))) : null;
  if (!qo || qo === b) return {o:b, kept:0};
  if (b.sf) return simRank(b) - simRank(qo) > .015 ? {o:b, kept:0} : {o:qo, kept:1};
  const pw = o => o.w / Math.max(1, o.n), allL = R.every(o => !o.w), allW = R.every(o => o.w === o.n);
  return (allL || allW ? (b.sc || 0) - (qo.sc || 0) >= (RU.easy || .05) : pw(b) - pw(qo) > .045) ? {o:b, kept:0} : {o:qo, kept:1};
}
function repSimKey() { return B && NEED && !B.over ? B.turn + ':' + B.log.length + ':' + (NEED.slot == null ? '' : NEED.slot) : ''; }
async function repSimRun() {
  const key = repSimKey(), base = B; if (!key) return;
  const sf = sfOn(), slot = NEED.slot, cands = bench(0, slot), M = !!(B.fmt && B.fmt !== 's'), N1 = cands.length < 2 && WCON() ? 48 : M ? 12 : 16, N2 = M ? 24 : 32, seed = 2024 + base.turn * 31 + (slot || 0) * 101;
  const quick = REPSIM && REPSIM.key === key ? REPSIM.q : null;
  const me = REPSIM = {key, busy:1, i:0, n:cands.length * N1 + Math.min(3, cands.length) * N2, R:cands.map(i => ({i, w:0, n:0, s:0, v:0, sf, out:repOut(i, slot) ? 1 : 0})), q:quick};
  const live = () => { const y = B === base && repSimKey() === key && REPSIM === me; if (!y && REPSIM === me) REPSIM = null; return y; };
  const go = (L, n, k0) => rollMany(base, live, L.map(o => ({o, n, k0})), (o, c, k) => rollRep(base, o.i, slot, c, seed, k), o => ({sw:o.i, slot, seed}), c => { me.i += c; simProg('rsp', 'repTest', me.i, me.n); });
  const T0 = Date.now();
  if (!(await go(me.R, N1, 0))) return;
  /* the best two (and the quick pick) get more; with several cores, more again while it is quick */
  if (cands.length > 1) for (const [n, k0, ms] of simRounds(N1, N2)) { if (Date.now() - T0 > ms) break; const ext = (me.R.some(o => !o.out) ? me.R.filter(o => !o.out) : me.R).slice().sort(simSort).slice(0, 2), qo = me.R.find(o => sameOpt(o, quick)); if (qo && !ext.includes(qo)) ext.push(qo); if (k0 > N1) { if (ext.every(o => sf ? o.v > o.n - .5 : o.w === o.n) || ext.every(o => !o.w)) break; me.n += n * ext.length; } if (!(await go(ext, n, k0))) return; }
  me.busy = 0; me.R.sort(simSort);
  const rows = me.R.map(x => ({i:x.i, w:x.w, n:x.n, sc:x.sc, v:x.v, sf, out:x.out}));
  (base.simC = base.simC || {})[key] = rows; (base.repSim = base.repSim || {})[M ? base.turn + ':' + slot : base.turn] = rows;
  render();
}
/* every move and every switch, tested: from the battle exactly as it is now, each is played out many times (your side then follows the
   quick ⭐, the opponent plays with its usual random picks); the one that wins most gets the ⭐. Runs while you choose; the quick estimate
   shows until done. Doubles / triples: for the Pokémon you are choosing for, every move at every target and every switch */
let ACTSIM = null;
function actSimKey() {
  if (!B || NEED || B.over || VIEW) return '';
  const b = B.turn + ':' + B.log.length;
  if (!B.fmt || B.fmt === 's') return b;
  if (B.fmt === 'r') return b + ':r';
  if (!PSEL || PSEL.k >= B.sides[0].act.length) return '';
  const sd = B.sides[0];
  return b + ':' + PSEL.k + ':' + JSON.stringify(PSEL.acts.map((a, j) => actOpt(a, sd.mons[sd.act[j]])));
}
function actOpts() {
  const sd = B.sides[0], o = [];
  const movesOf = (m, extra) => { const us = usable(m), mg = canMega(m) && !(PSEL && PSEL.acts.some(a => a && a.mega)) ? 1 : 0;
    if (us.length === 1 && us[0].k === 'struggle') { o.push(Object.assign({st:1}, extra(null))); return; }
    /* a status move the AI knows will fail or backfire (Stealth Rock already up, weather already set, a stat already at +6...) is not tested:
       in a few play-outs a wasted turn can come out on top by luck */
    const dead = mv => !!failWhy(m, mv);
    const ok = m.mv.map((mv, i) => m.pp[i] > 0 && us.some(x => x.k === mv.k)), live = ok.map((x, i) => x && !dead(m.mv[i])), keep = live.some(Boolean) ? live : ok;
    m.mv.forEach((mv, i) => { if (keep[i]) for (const e of [].concat(extra(mv))) o.push(Object.assign({mi:i, mega:mg}, e)); });
    /* the same attacks with the power-up of the game (Tera, Z-Move, Dynamax) */
    if (canGim(m) && !(PSEL && PSEL.acts.some(a => a && a.g))) for (const i of gimIx(m)) if (keep[i]) for (const e of [].concat(extra(gimMv(m, m.mv[i]) || m.mv[i]))) o.push(Object.assign({mi:i, mega:mg, g:1}, e)); };
  if (!B.fmt || B.fmt === 's') {
    const P = act(0); if (!P || P.rech || P.chg) return o;
    movesOf(P, () => ({}));
    for (const i of benchV(0)) o.push({sw:i});
    return o;
  }
  if (B.fmt === 'r') {
    const fr = act(0); if (!fr || fr.rech || fr.chg) return o;
    sd.act.forEach((i, j) => { const m = sd.mons[i]; if (m && m.hp > 0) movesOf(m, () => ({rot:j})); });
    for (const i of benchV(0)) o.push({sw:i});
    return o;
  }
  const k = PSEL.k, P = sd.mons[sd.act[k]]; if (!P || P.hp <= 0 || P.ally || P.rech || P.chg) return o;
  const foes = adjFoes(P), fi = F => B.sides[1].mons.indexOf(F);
  movesOf(P, mv => mv && !spreadMv(mv) && (mv.c || targetsFoe(mv)) && foes.length > 1 ? foes.map(F => ({tg:fi(F)})) : {tg:mv && (mv.c || targetsFoe(mv)) && foes.length ? fi(foes[0]) : -1});
  const taken = new Set(PSEL.acts.filter(a => a && a.type === 'switch').map(a => a.to));
  for (const i of benchV(0, k)) if (!taken.has(i)) o.push({sw:i});
  return o;
}
async function actSimRun() {
  const key = actSimKey(), base = B; if (!key) return;
  const sf = sfOn(), M = multi(), sd = B.sides[0], ctx = M ? {k:PSEL.k, prev:PSEL.acts.map((a, j) => actOpt(a, sd.mons[sd.act[j]]))} : null;
  const quick = ACTSIM && ACTSIM.key === key ? ACTSIM.q : null;
  const R = actOpts().map(o => Object.assign(o, {w:0, n:0, s:0, v:0, sf})), N1 = M ? 12 : 20, N2 = M ? 24 : 40, seed = 3030 + base.turn * 31 + (ctx ? ctx.k * 101 : 0), T0 = Date.now();
  const me = ACTSIM = {key, busy:1, i:0, n:R.length * N1 + Math.min(4, R.length) * N2, R, q:quick};
  if (R.length < 2) { me.busy = 0; me.skip = 1; render(); return; }
  const live = () => { const y = B === base && actSimKey() === key && ACTSIM === me; if (!y && ACTSIM === me) ACTSIM = null; return y; };
  const go = (L, n, k0) => rollMany(base, live, L.map(o => ({o, n, k0})), (o, c, k) => rollAct(base, o, c, seed, k, ctx), o => ({o:{mi:o.mi, k:o.k, sw:o.sw, st:o.st, mega:o.mega, g:o.g, rot:o.rot, tg:o.tg}, seed, ctx}), c => { me.i += c; simProg('asp', 'actTest', me.i, me.n); });
  if (!(await go(R, N1, 0))) return;
  /* the closest few (and the quick pick) get many more play-outs, skipped on a slow phone if the first round already took long; with several cores, more again while it is quick */
  for (const [n, k0, ms] of simRounds(N1, N2)) { if (Date.now() - T0 > ms) break; const ext = R.slice().sort(simSort).slice(0, k0 === N1 && poolGet() ? 6 : 3), qo = R.find(o => sameOpt(o, quick)); if (qo && !ext.includes(qo)) ext.push(qo); if (k0 > N1) { if (ext.every(o => sf ? o.v > o.n - .5 : o.w === o.n) || ext.every(o => !o.w)) break; me.n += n * ext.length; } if (!(await go(ext, n, k0))) return; }
  me.busy = 0; R.sort(simSort);
  const rows = R.map(o => ({mi:o.mi, sw:o.sw, st:o.st, mega:o.mega, g:o.g, rot:o.rot, tg:o.tg, w:o.w, n:o.n, sc:o.sc, v:o.v, sf}));
  (base.simC = base.simC || {})[key] = rows;
  if (!base.fmt || base.fmt === 's') (base.actSim = base.actSim || {})[base.turn] = rows;
  render();
}
/* the Pokémon an option is for, and how it reads */
function optMon(o) { const sd = B.sides[0]; return o.rot != null ? sd.mons[sd.act[o.rot]] : multi() && PSEL ? sd.mons[sd.act[PSEL.k]] : act(0); }
function optLab(o) {
  const sd = B.sides[0], m = optMon(o);
  if (o.sw != null) return tr('simSw', LP(sd.mons[o.sw].n));
  const mv = o.st ? null : m.mv[o.mi];
  let s = (o.mega ? '🧬 ' : '') + (o.g ? GIC() + ' ' : '') + (mv ? LM(o.g ? gimN(m, mv) : mv.n) : LM('Struggle'));
  if (o.rot != null && sd.act[o.rot] !== sd.a) s = '🔄 ' + LP(m.n) + ': ' + s;
  if (multi() && o.tg >= 0 && mv && !spreadMv(mv) && adjFoes(m).length > 1 && B.sides[1].mons[o.tg]) s += ' → ' + LP(B.sides[1].mons[o.tg].n);
  return s;
}
const simLab = (P, o) => optLab(o);
/* the pick first, then up to three others that hold up nearly as well in the test play-outs */
function ideas(R, b) { const w = o => (o.sf ? o.v : o.w) / Math.max(1, o.n), z = R.find(o => o === b || (o.i != null && o.i === b.i)) || b; return [z, ...R.filter(o => o !== z && w(o) >= w(z) - .3 && w(o) > 0).slice(0, 3)]; }
function actHint(quick) {
  const key = actSimKey(); if (!key) return quick;
  const done = B.simC && B.simC[key];
  if (!done && (!ACTSIM || ACTSIM.key !== key)) { ACTSIM = {key, busy:1, i:0, n:1, R:[], q:quick}; setTimeout(actSimRun, 0); }
  const S = done ? {R:done} : ACTSIM;
  if (S.skip) { const o = S.R && S.R[0]; return quick || (o ? {mi:o.sw == null && !o.st ? o.mi : null, sw:o.sw, st:o.st, rot:o.rot, tg:o.tg != null ? o.tg : -1, k:"", t:optLab(o), mega:o.mega, g:o.g} : null); }
  if (S.busy) return simPend('asp', 'actTest', S);
  const R = S.R; if (!R || !R.length) return quick;
  const {o:b, kept} = simPick(R, quick), pc = o => Math.round(o.w / Math.max(1, o.n) * 100) + '%'; wcSet(b.w / Math.max(1, b.n), key);
  const sf = b.sf && R.some(o => o.w), rest = R.filter(o => o !== b).slice(0, 3).map(o => optLab(o) + ' ' + (sf ? sfN(o) : pc(o))).join(' · ');
  const t = sf ? sfT(b, optLab(b)) : (R.every(o => !o.w) ? tr(kept ? 'actLostK' : 'actLost', optLab(b)) : R.every(o => o.w === o.n) ? tr(kept ? 'actWinK' : 'actWin', optLab(b)) : tr(kept ? 'actKeep' : 'actBest', optLab(b), pc(b), b.n)) , o = rest ? tr('simOthers', rest) : '';
  /* the other kind of choice, side by side: why not switch (or why not stay in) */
  let why = '';
  if (!sf && !multi() && b.rot == null && !R.every(o => !o.w) && !R.every(o => o.w === o.n)) {
    const alt = R.filter(o => (o.sw != null) !== (b.sw != null))[0];
    if (alt) why = b.sw == null ? tr('whySw', LP(B.sides[0].mons[alt.sw].n), pc(alt), pc(b)) : tr('whyStay', optLab(alt), pc(alt), pc(b));
  }
  const m = optMon(b), mv = b.sw == null && !b.st ? m.mv[b.mi] : null;
  return {mi:mv ? b.mi : null, sw:b.sw, rot:b.rot, tg:b.tg != null ? b.tg : -1, k:mv ? mv.k : '', st:b.st, t, o:[o, why].filter(Boolean).join(' '), mega:b.mega, g:b.g, L:ideas(R, b)};
}
/* "let the AI choose" (singles) takes the tested ⭐ when it is ready */
function actBest() {
  const key = actSimKey(); if (!key || (B.fmt && B.fmt !== 's')) return null;
  const R = B.simC && B.simC[key]; if (!R || !R.length) return null;
  let q = null; try { q = coach(act(0), act(1)); } catch (e) { q = null; }
  return optAct(simPick(R, q).o, act(0));
}
/* the tested pick after a faint as a hint; until the test is done, the quick estimate with a note */
function repHint(quick) {
  const key = repSimKey(); if (!key) return quick;
  const done = B.simC && B.simC[key];
  if (!done && (!REPSIM || REPSIM.key !== key)) { REPSIM = {key, busy:1, i:0, n:1, R:[], q:quick}; setTimeout(repSimRun, 0); }
  const S = done ? {R:done} : REPSIM;
  if (S.busy) return simPend('rsp', 'repTest', S);
  const R = S.R, sd = B.sides[0]; if (R && R.length === 1 && R[0].n) wcSet(R[0].w / R[0].n, key); if (!R || R.length < 2) return quick;
  const {o:b, kept} = simPick(R, quick); wcSet(b.w / Math.max(1, b.n), key); const nm = i => LP(sd.mons[i].n), pc = o => Math.round(o.w / Math.max(1, o.n) * 100) + '%';
  const sf = b.sf && R.some(o => o.w), rest = R.filter(o => o !== b).slice(0, 3).map(o => nm(o.i) + ' ' + (sf ? sfN(o) : pc(o))).join(' · ');
  return {sw:b.i, t:(sf ? sfT(b, nm(b.i)) : R.every(o => !o.w) ? tr('repBest0', nm(b.i)) : tr(kept ? 'repKeep' : 'repBest', nm(b.i), pc(b), b.n)), o:rest ? tr('simOthers', rest) : '', L:ideas(R.map(o => Object.assign({sw:o.i}, o)), b)};
}
/* doubles / triples / rotation: your choice next to its test results, kept for the review (only when another option did clearly better) */
function msimRec(o, mon) {
  if (!B || B.quiet || !B.msim || !o) return;
  const key = actSimKey(), R = key && B.simC && B.simC[key]; if (!R || R.length < 2) return;
  const pick = R.find(x => x.sw != null || o.sw != null ? x.sw === o.sw : x.st ? o.st : !o.st && x.mi === o.mi && (x.rot == null || x.rot === o.rot) && (x.tg == null || x.tg < 0 || o.tg < 0 || x.tg === o.tg)), best = R[0];
  if (!pick || pick === best) return;
  const pw = x => x.w / Math.max(1, x.n), gap = pw(best) - pw(pick); if (gap < .15) return;
  const pc = x => Math.round(pw(x) * 100) + '%';
  B.msim.push({t:B.turn + 1, k:PSEL ? PSEL.k : null, mon:mon ? mon.n : null, gap, pick:optLab(pick), pp:pc(pick), best:optLab(best), bp:pc(best)});
}
function msimRep(slot, i) {
  if (!B || B.quiet || !B.msim) return;
  const R = B.simC && B.simC[repSimKey()]; if (!R || R.length < 2) return;
  const pick = R.find(x => x.i === i), best = R[0]; if (!pick || pick === best) return;
  const pw = x => x.w / Math.max(1, x.n), gap = pw(best) - pw(pick); if (gap < .15) return;
  const pc = x => Math.round(pw(x) * 100) + '%', sd = B.sides[0];
  B.msim.push({t:B.turn, rep:1, gap, pick:sd.mons[i].n, pp:pc(pick), best:sd.mons[best.i].n, bp:pc(best)});
}
/* a status move that is sure to fail or backfire right now (the AI's own scoring rates it -40 or lower): '' or the reason's text key.
   The hint's play-outs skip such a move, and its button is greyed out with the reason. */
function failWhy(m, mv) {
  if (!mv || !B || !m || m.hp <= 0) return '';
  const D = adjFoes(m).find(x => x && x.hp > 0); if (!D) return '';
  /* an attack the foe (every foe it can reach, in doubles) is immune to: by type or ability */
  if (mv.c) { const fs = adjFoes(m).filter(x => x && x.hp > 0); try { const [t] = mtype(m, mv); return fs.length && fs.every(x => effOf(m, x, mv, t) === 0) ? 'mfImm' : ''; } catch (e) { return ''; } }
  let v; try { v = score(m, D, mv); } catch (e) { return ''; } if (v > -40) return '';
  const k = mv.k, f = fx(mv), sd = B.sides[m.side], h = HAZ[k];
  if ((h && B.sides[D.side].haz[h] >= HAZMAX[h]) || (WXM[k] && B.wx === WXM[k]) || (k === 'tailwind' && sd.tw) || sd.scr[k]) return 'mfUp';
  if ((f[4] > 0 || k === 'rest') && m.hp >= m.max) return 'mfFull';
  if (f[11] && f[10].length && f[10].every(([i, c]) => c > 0 && m.b[i] >= 6)) return 'mfMax';
  if ((AIL[f[6]] || f[6] === 14) && D.s) return 'mfSt';
  return 'mfNo';
}
/* what the hazards on your side do to a Pokémon switching in: ' · 🪨 −12%' and so on ('' if nothing) */
function hazIn(m) {
  const h = B.sides[m.side].haz; if (m.it === 'Heavy-Duty Boots' || m.ab === 'magicguard' || m.hp <= 0) return '';
  const g = grounded(m); let d = 0; const ic = [];
  if (h.sr) { d += X.dm(T('Rock'), m.t, '') / 8; ic.push('🪨'); }
  if (g && h.sp) { d += [0, 1/8, 1/6, 1/4][h.sp]; ic.push('📌'); }
  let t = d ? ` · ${ic.join('')} −${nf(Math.round(d * 1000) / 10)}%${d * m.max >= m.hp ? ' 💀' : ''}` : '';
  if (g && h.ts && !m.s && !has(m, 'Poison') && !has(m, 'Steel')) t += ' · ☠️';
  if (g && h.web) t += ' · 🕸️';
  return t;
}
/* ⚡ who moves first: singles, both Speeds and the result; doubles and more, everyone on the field fastest first (🔵 yours, 🔴 the foe's).
   Then any priority attack the foe has. */
function spdH() {
  if (!B || B.over) return '';
  const me = field(0), fo = field(1); if (!me.length || !fo.length) return '';
  let t;
  if (!multi()) { const P = me[0], F = fo[0], a = speed(P), b = speed(F); t = tr('spdL', LP(P.n), a, LP(F.n), b, tr(a === b ? 'spdTie' : faster(P, F) ? 'spdYou' : 'spdFoe')); }
  else t = tr('spdOrd', me.concat(fo).sort((x, y) => faster(x, y) ? -1 : faster(y, x) ? 1 : 0).map(m => (m.side ? '🔴 ' : '🔵 ') + LP(m.n) + ' ' + speed(m)).join(' › '));
  if (B.tr) t += ' ' + tr('spdTR', LM('Trick Room'));
  const pq = []; for (const F of fo) for (const mv of usable(F)) if (mv.c && prio(F, mv) > 0) pq.push(LP(F.n) + ': ' + LM(mv.n) + ' (+' + prio(F, mv) + ')');
  return `<p class="mu sm spd">⚡ ${E(t)}${pq.length ? `<br>${E(tr('spdFP', pq.join(', ')))}` : ''}</p>`;
}
/* 💬 questions about this very turn (public/ask.js opens the chat, window.ASKB answers): "Why not Earthquake?", "Should I switch?", "What can they do to me?".
   The numbers are the test battles of the ⭐ hint, the reasons the same damage and speed figures. Not in battles against another person */
const bcOn = () => !!(B && !B.quiet && !B.over && !B.pvp && FS()), bcWr = o => o.w / Math.max(1, o.n), bcV = o => (o.sf ? o.v : o.w) / Math.max(1, o.n);
/* the tested choices of this moment; waits for the animation and the test. null: the moment is gone, []: nothing to choose */
async function bcRows() {
  const w = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(); while (bcOn() && (VIEW || (BUSY && !NEED)) && Date.now() - T0 < 20000) await w(150);
  for (;;) {
    if (!bcOn() || VIEW) return null; const k = wcKey(); if (!k) return []; const R = B.simC && B.simC[k];
    if (R && R.length) return R.map(o => o.i != null ? Object.assign({sw:o.i}, o) : o);
    if (!NEED && !actOpts().length) return []; if (!NEED && ACTSIM && ACTSIM.key === k && ACTSIM.skip) return ACTSIM.R.slice(0, 1);
    if (Date.now() - T0 > 45000) return null; if (NEED) repHint(null); else actHint(null); await w(150);
  }
}
const bcBest = R => { const h = HC && !HC.pend ? HC.rt ? HC : HC.L && HC.L[0] : null; return h && R.find(o => sameOpt(o, h) && !!o.mega === !!h.mega) || h && R.find(o => sameOpt(o, h)) || simPick(R, null).o; };
const bcPct = x => nf(Math.round(Math.max(0, Math.min(1, x)) * 100)) + '%', bcP = () => NEED ? null : multi() && PSEL ? B.sides[0].mons[B.sides[0].act[PSEL.k]] : B.fmt === 'r' && RSEL != null ? B.sides[0].mons[B.sides[0].act[RSEL]] || act(0) : act(0);
const bcF = P => (P && multi() ? adjFoes(P) : field(1)).filter(F => F && F.hp > 0), bcLab = o => o.sw != null ? LP(B.sides[0].mons[o.sw].n) : optLab(o);
/* the numbers side by side: the choice asked about, the best one and what else is close */
function bcList(R, me, b) { const L = [me, b, ...R].filter((o, i, a) => o && o.n && a.indexOf(o) === i).slice(0, 4).sort((x, y) => bcV(y) - bcV(x)); return L.length > 1 ? `<p class="mu sm">${E(ASK.t('bTest'))}</p>` + ASK.bars(L.map(o => [E(optLab(o)), bcWr(o), o.sf ? `🛡️ ${sfN(o)}/${alive(B.sides[0]).filter(m => !m.ally).length}` : '']), L.indexOf(me)) : ''; }
function bcMv(o, P) { const Q = (o.g && canGim(P) ? gimPrev(P) : null) || (o.mega && canMega(P) ? megaPrev(P) : null) || P; return {Q, mv:o.st ? null : Q.mv[o.mi]}; }
const bcSay = (o, P, sure) => { try { const s = sayOpt(o, o.sw != null ? P : optMon(o), sure); return s ? s.t : ''; } catch (e) { return ''; } };
/* a choice next to the best one, with the reasons */
function bcCmp(o, R, b, P) {
  const A = ASK, same = o === b, L = [], foes = bcF(P); let h = o.n ? A.verdict(bcLab(o), bcLab(b), same, bcV(o), bcV(b)) : `<p><b>✅ ${E(A.t('bYes', bcLab(o)))}</b></p>`;
  if (o.sw != null) {
    const m = B.sides[0].mons[o.sw]; let w = 0, by = null; for (const F of foes) for (const mv of usable(F)) { if (!mv.c) continue; const e = est(F, m, mv).max / m.hp; if (e > w) { w = e; by = F; } }
    if (by) L.push(A.t('bIn', LP(m.n), bcPct(w), LP(by.n))); const hz = hazIn(m); if (hz) L.push(LP(m.n) + hz);
  } else if (!o.st) {
    const M = optMon(o), {Q, mv} = bcMv(o, M), F = o.tg >= 0 && B.sides[1].mons[o.tg] ? B.sides[1].mons[o.tg] : foes[0];
    if (mv && mv.c && F && !same) {
      const e = est(Q, F, mv), y = b.sw == null && !b.st ? bcMv(b, optMon(b)) : null, F2 = b.tg >= 0 && B.sides[1].mons[b.tg] ? B.sides[1].mons[b.tg] : foes[0], e2 = y && y.mv && y.mv.c && F2 === F ? est(y.Q, F, y.mv) : null;
      if (e.max) L.push(e2 && e2.max ? A.t('bDmg', LM(mv.n), bcPct(e.avg / F.hp), LP(F.n), LM(y.mv.n), bcPct(e2.avg / F.hp)) : A.t('bDm1', LM(mv.n), bcPct(e.avg / F.hp), LP(F.n)));
      if (effOf(Q, F, mv, mtype(Q, mv)[0]) < 1) L.push(A.t('bWeak', LM(mv.n), LP(F.n))); if (mv.a > 0 && mv.a < 90) L.push(LM(mv.n) + ': ' + tr('sAccS', mv.a));
    }
  }
  h += L.map(x => `<p>${E(x)}</p>`).join(''); const s = bcSay(same ? o : b, P, true); if (s) h += `<p>⭐ ${E(s)}</p>`;
  return h + (o.sw == null && P ? thrH(P, foes) : '') + bcList(R, o, b);
}
/* everything the foes on the field can do to this Pokémon */
function bcFoe(P) {
  let h = ''; if (!P) return h; const F1 = bcF(P);
  for (const F of F1) {
    const L = usable(F).map(mv => ({mv, e:mv.c ? est(F, P, mv) : null})).sort((a, b) => (b.e ? b.e.max : -1) - (a.e ? a.e.max : -1)); if (!L.length) continue;
    h += `<p><b>${E(ASK.t('bCan', LP(F.n), LP(P.n)))}</b></p><ul>${L.map(({mv, e}) => `<li>${E(LM(mv.n))}${e ? `: <b>${e.max ? [...new Set([bcPct(e.min / P.hp), bcPct(e.max / P.hp)])].join('–') : '0%'}</b>${e.max >= P.hp ? ' 💀' : ''}` : ''}</li>`).join('')}</ul>`;
  }
  return h + (thrH(P, F1) || (h ? `<p>🙂 ${E(ASK.t('bSafe', LP(P.n)))}</p>` : ''));
}
async function bcAnswer(q) {
  const A = ASK, sd = B.sides[0], P0 = bcP(), own = P0 ? P0.mv.map((mv, i) => [[mv.n, LM(mv.n), ...(canGim(P0) ? [gimN(P0, mv)] : [])], {mi:i, n:LM(mv.n)}]) : [];
  const N = A.near(q.raw, own.concat(sd.mons.map((m, i) => [[m.n, LP(m.n)], {mon:i, n:LP(m.n)}]), field(1).map(F => [[F.n, LP(F.n)], {foe:F, n:LP(F.n)}]))), k = N.k, G = q.k;
  let x = N.L.find(o => o.mi != null) || N.L.find(o => o.mon != null && !(sd.act ? sd.act.includes(o.mon) : sd.a === o.mon)); const foe = N.L.find(o => o.foe);
  if (!k.why && (G.where || G.catch || G.evolve || G.set && !x && !k.act && !k.foe && !k.first && !k.sw || G.what && (x && x.mi != null || !(k.sw || k.first || k.foe || k.act || foe)))) return null;
  if (!x && !foe && !N.L.length && !(k.why && (!q.spans.length || q.prev)) && !k.sw && !k.first && !k.foe && !k.act && !k.win) { const o = q.all('move')[0]; return o != null && k.why ? `<p>${E(A.t('bNot', q.spans[0].hits[0].n))}</p>` : null; }
  if (k.why && q.spans.length && !q.prev && !N.L.length && !k.sw && !k.first && !k.foe) return `<p><b>${E(A.t('bNot', q.spans[0].hits[0].n))}</b></p>`;
  const R = await bcRows(); return masked(1, () => {
    if (!R) return `<p>${E(A.t('bWait'))}</p>`; const P = bcP(), foes = bcF(P), b = R.length ? bcBest(R) : null;
    if (k.first && !x) return spdH() || null;
    if (x && b) {
      const o = x.mi != null ? R.filter(y => y.mi === x.mi && y.sw == null).sort((a, c) => foe && foe.foe ? (B.sides[1].mons[c.tg] === foe.foe) - (B.sides[1].mons[a.tg] === foe.foe) : 0)[0] : R.find(y => y.sw === x.mon);
      if (o) return bcCmp(o, R, b, P);
      const f = x.mi != null && P && P.mv[x.mi] ? failWhy(P, P.mv[x.mi]) : '', s = bcSay(b, P, true);
      return `<p><b>⛔ ${E(f ? A.t('bFail', x.n) + (f === 'mfNo' ? '' : ' (' + tr(f) + ')') : A.t('bNot', x.n))}</b></p>${s ? `<p>⭐ ${E(s)}</p>` : ''}` + bcList(R, null, b);
    }
    if (k.sw && b && !NEED) {
      const sw = R.filter(o => o.sw != null).sort(simSort)[0], st = R.filter(o => o.sw == null).sort(simSort)[0]; if (!sw) return `<p><b>${E(A.t('bStay'))}</b></p>${P ? trapH(P) : ''}<p>⭐ ${E(bcSay(b, P, true))}</p>`;
      const c = b.sw != null ? b : sw; return `<p><b>${E(b.sw != null ? A.t('bSwi', bcLab(b)) : bcV(b) - bcV(sw) <= .045 && bcV(b) > .015 ? A.cap1(A.t(bcV(sw) > .985 ? 'bAll' : 'bSame', optLab(sw), bcLab(b))) : A.t('bStay'))}</b></p><p>⭐ ${E(bcSay(b, P, true))}</p>${b.sw == null ? bcCmp(c, R, b, P).replace(/^<p>.*?<\/p>/, '').replace(/<p>⭐.*?<\/p>/, '') : thrH(P, foes) + bcList(R, null, b)}`;
    }
    if (k.foe || foe && !k.why && !k.act && !G.beat) { const M = P || b && b.sw != null && sd.mons[b.sw]; return bcFoe(M) || null; }
    if (!b) return `<p>${E(A.t('bWait'))}</p>`;
    return `<p><b>⭐ ${E(bcSay(b, P, true) || bcLab(b))}</b></p>` + (NEED || !P ? '' : thrH(P, foes) + spdH()) + bcList(R, b, b);
  }, 1);
}
/* examples for the buttons: a move and a switch the hint doesn't pick, then the usual questions */
function bcChips() {
  const t = ASK.t; if (!bcOn()) return []; const P = bcP(), R = B.simC && B.simC[wcKey()], h = HC && !HC.pend ? HC : null, o = [];
  if (P && P.hp > 0) { const L = P.mv.map((mv, i) => ({mv, i})).filter(({mv, i}) => P.pp[i] > 0 && !(h && h.sw == null && h.mi === i)), v = i => { const x = R && R.find(y => y.mi === i && y.sw == null); return x ? bcV(x) : -1; }; L.sort((a, b) => v(b.i) - v(a.i) || (b.mv.p || 0) - (a.mv.p || 0)); L.slice(0, 2).forEach(x => o.push(t('qWhyN', LM(x.mv.n)))); }
  if (NEED) { bench(0, NEED.slot).filter(i => !(h && h.sw === i)).slice(0, 2).forEach(i => o.push(t('qWhyN', LP(B.sides[0].mons[i].n)))); o.push(t('qDo')); return o; }
  if (bench(0).length) o.push(t('qSw')); return o.concat(t('qFoe'), t('qFst'), t('qDo'));
}
/* ---------- 💬 questions about a finished battle (window.ASKE, answered in public/ask.js) ----------
   Every own choice of a practice battle is kept with the battle as it was (B.hs; online battles: PVP.H). "What if I had used X on turn 5?" is then played out with fresh dice, your choice against the other one */
function fbNote(o) { if (!B || B.quiet || B.pvp || B.over || !window.ASK) return; try { const L = B.hs = B.hs || []; L.push(Object.assign({t:B.turn, b:simCopy()}, o)); if (L.length > 90) L.shift(); } catch (e) { console.warn('note', e); } }
/* one kept choice -> the decisions in it: [{t: turn, rep, slot, k, mon, ctx, O: the options, c: the one taken, lab, b: the battle}]. at: f looks at battle b as if it were on screen (never across an await) */
function fbDec(b, h) {
  const at = (b, k, prev, f) => { const o = [B, NEED, PSEL, VIEW, HC]; B = b; NEED = null; VIEW = null; PSEL = k == null ? null : {k, acts:prev, mv:null}; try { return f(); } finally { [B, NEED, PSEL, VIEW, HC] = o; } };
  b.pvp = undefined; b.log = []; b.quiet = 1; b.simC = null; b.wc = null; const D = [], add = (b, x) => { if (x.O.length > 1 && x.c) D.push(Object.assign(x, {b})); };
  const M = b.fmt && b.fmt !== 's', ch = (O, c) => { if (!c) return null; let y = O.find(o => sameOpt(o, c) && !!o.mega === !!c.mega); if (!y) O.unshift(y = c); return y; }, Z = O => O.map(o => Object.assign(o, {w:0, n:0, s:0, v:0}));
  try {
    if (h.rep != null) { const slot = h.rep < 0 ? undefined : h.rep; at(b, null, null, () => { const O = Z(bench(0, slot).map(i => ({sw:i}))), c = O.find(o => o.sw === h.a.to); add(b, {t:h.t, rep:1, slot, O, c, lab:O.map(o => LP(b.sides[0].mons[o.sw].n))}); }); }
    else if (!M) at(b, null, null, () => { const P = act(0), a = actDec(h.a); if (!P || P.rech || P.chg) return; const c0 = actOpt(a, P), O = actOpts(), c = ch(O, c0); Z(O); add(b, {t:h.t + 1, O, c, lab:O.map(optLab)}); });
    else if (b.fmt === 'r') at(b, null, null, () => { const a = actDec(h.a); if (!a) return; const sd = b.sides[0], c0 = actOpt(a, a.rot != null ? sd.mons[sd.act[a.rot]] : act(0)), O = actOpts(), c = ch(O, c0); Z(O); add(b, {t:h.t + 1, O, c, lab:O.map(optLab)}); });
    else { const A = at(b, null, null, () => actDec(h.a)), sd = b.sides[0]; for (let k = 0; k < sd.act.length; k++) { const P = sd.mons[sd.act[k]]; if (!P || P.hp <= 0 || P.ally || P.rech || P.chg || !A[k]) continue; const pv = A.slice(0, k); at(b, k, pv, () => { const c0 = actOpt(A[k], P), O = actOpts(), c = ch(O, c0); Z(O); add(b, {t:h.t + 1, k, mon:P.n, ctx:{k, prev:pv.map((a, j) => actOpt(a, sd.mons[sd.act[j]]))}, O, c, lab:O.map(optLab)}); }); } }
  } catch (e) { console.warn('review', e); }
  return D;
}
const fbPlay = (x, live, L, n, k0, seed, prog) => rollMany(x.b, live, L.map(o => ({o, n, k0})), (o, c, k) => x.rep ? rollRep(x.b, o.sw, x.slot, c, seed, k) : rollAct(x.b, o, c, seed, k, x.ctx || null), o => x.rep ? {sw:o.sw, slot:x.slot, seed} : {o:{mi:o.mi, k:o.k, sw:o.sw, st:o.st, mega:o.mega, g:o.g, rot:o.rot, tg:o.tg}, seed, ctx:x.ctx || null}, prog || (() => {}));
/* what the chat gets to know about the battle on screen; kept with the battle, so a second question is quick */
function fbData() {
  const fin = B; if (!fin || !fin.over || fin.quiet) return null; if (fin.fbD && !fin.fbD.wait && fin.fbL === ASK.t('ttl')) return fin.fbD; fin.fbL = ASK.t('ttl');
  const live = () => B === fin, pw = o => o.w / Math.max(1, o.n), P = () => !!poolGet(), T = fin.turn, sd = fin.sides, R = fin.review, V = fin.rvp, pv = fin.pvp, txt = x => E(capF(tr(x.k, ...x.a.map(tok)))); let DD = null;
  const decs = () => { if (DD) return DD; DD = []; for (const h of pv ? PVP && PVP.H || [] : fin.hs || []) { try { DD.push(...fbDec(h.b || unwire(pvUnpack(JSON.parse(h.S)), new Set()), h)); } catch (e) { console.warn('ask', e); } } return DD; };
  const lab = (x, o) => x.lab[x.O.indexOf(o)] || optLab(o), Z = o => Object.assign({}, o, {w:0, n:0, s:0, v:0});
  /* all options a few times, then yours against the best two with new dice */
  const test = async x => { if (x.r) return x.r; await loadFx(); const n1 = P() ? 12 : 4, n2 = P() ? 72 : 24; if (!await fbPlay(x, live, x.O, n1, 0, 7177 + x.t * 31)) return null; const S = x.O.filter(o => o !== x.c).sort(simSort).slice(0, 2), A = [x.c, ...S].map(Z); if (!await fbPlay(x, live, A, n2, 0, 90210 + x.t * 77)) return null; const L = A.map((o, i) => [lab(x, i ? S[i - 1] : x.c), pw(o)]), b = L.slice(1).sort((p, q) => q[1] - p[1])[0], ok = L[0][1] >= b[1];
    return x.r = {mon:x.mon ? LP(x.mon) : '', pick:L[0][0], pp:L[0][1], best:ok ? L[0][0] : b[0], bp:ok ? L[0][1] : b[1], same:ok, L:L.sort((p, q) => q[1] - p[1])}; };
  const is = (o, v) => v.mon != null ? o.sw === v.mon : o.sw == null && !o.st && (o.k === v.k), dl = L => L[0] === undefined ? null : L[0];
  const mvs = new Map(); sd[0].mons.filter(m => !m.ally).forEach(m => m.mv.forEach(mv => mvs.set(mv.k, mv.n)));
  /* your slot numbers change during the battle, the kept battles know their own order: a Pokémon is found by its name */
  const D = {won:fin.draw ? null : fin.win ? 1 : 0, T, nm:[...[...mvs].map(([k, n]) => [[n, LM(n)], {k, n:LM(n)}]), ...sd[0].mons.map(m => [[m.n, LP(m.n)], {mon:m.n, m, n:LP(m.n)}]), ...sd[1].mons.map(m => [[m.n, LP(m.n)], {mon:m.n, m, foe:1, n:LP(m.n)}])]};
  D.wait = pv && V && !V.L ? 1 : 0;
  const end = {t:T, p:D.won == null ? .5 : D.won}; D.C = pv ? V && V.C.length > 1 ? [...V.C.slice(0, -1).map(o => ({t:o.t - 1, p:o.p})).filter(o => o.t < T), end] : [] : [...(fin.wc || []).filter(o => o.t < T), end];
  /* the win chance bar was off: a few test battles for every own choice */
  D.prep = async () => { if (D.C.length > 2 || D.pd) return; D.pd = 1; await loadFx(); const got = new Map(D.C.slice(0, -1).map(o => [o.t, o.p])), T0 = Date.now(); for (const x of decs()) { const t = x.rep ? x.t : x.t - 1; if (got.has(t) || Date.now() - T0 > 15000) continue; const o = Z(x.c); if (!await fbPlay(x, live, [o], P() ? 24 : 8, 0, 31337 + t)) return; got.set(t, pw(o)); } D.C = [...[...got].map(([t, p]) => ({t, p})).sort((a, b) => a.t - b.t).filter(o => o.t < T), end]; };
  D.L = pv ? (V && V.L || []).map(x => ({t:x.t, h:E(capF(x.rep ? tr('rvSimRep', x.t, x.pick, x.pp, x.best, x.bp) : x.mon ? tr('rvSimM', x.t, LP(x.mon), x.pick, x.pp, x.best, x.bp) : tr('rvSim', x.t, x.pick, x.pp, x.best, x.bp)))}))
    : !R ? [] : R.m ? (fin.msim || []).slice().sort((a, b) => b.gap - a.gap).slice(0, 5).map(x => ({t:x.t, h:txt(x.rep ? {k:'rvSimRep', a:[x.t, {m:1, s:0, n:x.pick, raw:1}, x.pp, {m:1, s:0, n:x.best, raw:1}, x.bp]} : x.mon ? {k:'rvSimM', a:[x.t, {m:1, s:0, n:x.mon, raw:1}, x.pick, x.pp, x.best, x.bp]} : {k:'rvSim', a:[x.t, x.pick, x.pp, x.best, x.bp]})})) : R.bad.slice().sort((a, b) => b.w - a.w).map(x => ({t:x.t < 998 ? x.t : 0, h:txt(x)}));
  D.ev = t => fin.log.filter(e => e[0] === t && e[1] !== 'hit' && e[1] !== 'lgTurn').map(e => E(line(e)));
  D.own = async t => { const o = []; for (const x of decs().filter(x => x.t === t).slice(0, 3)) { const r = await test(x); if (r) o.push(r); } return o; };
  D.what = async (v, t) => {
    if (v.foe) return null; const V2 = x => v.mon != null ? Object.assign({}, v, {mon:x.b.sides[0].mons.findIndex(m => m.n === v.mon)}) : v, A = decs(), has = x => x.O.find(o => is(o, V2(x)));
    if (t != null) { const L = A.filter(x => x.t === t), x = L.find(x => has(x) && !is(x.c, V2(x))) || L.find(has); if (!x) return {not:1, t, own:await D.own(t)}; if (is(x.c, V2(x))) { const own = await test(x); return own && {used:1, t, name:own.pick, own}; } return D.duel(x, has(x)); }
    const L = A.filter(x => has(x) && !is(x.c, V2(x))); if (!L.length) { const x = A.find(x => is(x.c, V2(x))); if (!x) return null; const own = await test(x); return own && {used:1, t:x.t, name:own.pick, own}; }
    await loadFx(); let b = null; const T0 = Date.now(); for (const x of L) { if (b && Date.now() - T0 > 15000) break; const p = Z(has(x)), c = Z(x.c); if (!await fbPlay(x, live, [p, c], P() ? 16 : 6, 0, 4711 + x.t)) return null; const d = pw(p) - pw(c); if (!b || d > b.d) b = {d, x}; } return D.duel(b.x, has(b.x));
  };
  D.duel = async (x, o) => { await loadFx(); const p = Z(o), c = Z(x.c); if (!await fbPlay(x, live, [p, c], P() ? 96 : 24, 0, 60606 + x.t * 13)) return null; return {t:x.t, name:lab(x, o), me:lab(x, x.c), pn:pw(p), pm:pw(c)}; };
  if (!pv) { const L = fin.luck, g = L.crit[0] + L.miss[1] + L.para[1] + L.fl[1] + L.self[1], w = L.crit[1] + L.miss[0] + L.para[0] + L.fl[0] + L.self[0]; D.luck = {d:w - g >= 2 ? -1 : g - w >= 2 ? 1 : 0, h:E(tr('rvLuck', L.crit[0], L.crit[1], L.miss[0], L.miss[1], L.para[0] + L.fl[0] + L.self[0], L.para[1] + L.fl[1] + L.self[1])) + (R && R.luck && R.luck.bad ? ' ' + E(tr('rvBadLuck')) : '')}; }
  const pc = x => nf(Math.round(x)) + '%', how = m => [m.dlt >= 1 ? tr('dmDealtT', LP(m.n), pc(m.dlt)) : '', m.tkn >= 1 ? tr('dmTakenT', LP(m.n), pc(m.tkn)) : '', m.kos && m.kos.length ? '💥 ' + tr('dmKO', m.kos.map(n => LP(n)).join(', ')) : '', m.hp <= 0 ? '✝ ' + (m.kby ? tr('dmKOby', LP(m.kby)) : tr('dmKOself')) : ''].filter(Boolean).map(E), val = m => (m.kos ? m.kos.length : 0) * 100 + (m.dlt || 0), top = s => sd[s].mons.filter(m => !m.ally && val(m) > 0).sort((a, b) => val(b) - val(a))[0];
  const one = m => m ? `${E(LP(m.n))}</b></p><ul>${how(m).map(x => `<li>${x}</li>`).join('')}</ul><p><b>` : '';
  D.mvp = one(top(0)); D.foe = one(top(1)); D.mon = v => { const h = how(v.m); return h.length ? `<p><b>${E(v.n)}</b></p><ul>${h.map(x => `<li>${x}</li>`).join('')}</ul>` : ''; }; D.tips = R ? [...(R.m ? R.bad.filter(x => !/^rvSim/.test(x.k)) : []), ...R.tips].map(txt) : [];
  D.go = t => !pv && fin.acts && fin.seed != null && t >= 1 && t <= T ? `<button data-q="rt:${t}">↩ ${E(tr('rtTry', t))}</button>` : '';
  /* the example: the turn of the costliest choice and another move that was there */
  D.ifq = (() => { const t = D.L[0] && D.L[0].t || Math.max(1, T - 2), x = decs().filter(x => !x.rep).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]; if (!x) return null; const o = x.O.find(o => o !== x.c && o.sw == null && o.k !== x.c.k && mvs.has(o.k)) || x.O.find(o => o !== x.c && o.sw != null); return o ? [o.sw != null ? LP(x.b.sides[0].mons[o.sw].n) : LM(mvs.get(o.k)), x.t] : null; })();
  return fin.fbD = D;
}
window.ASKE = {on:() => !!(B && B.over && !B.quiet && !VIEW), D:fbData};
window.ASKB = {on:bcOn, chips:() => masked(1, bcChips, 1) || [], answer:bcAnswer};
/* 🐞 a plain-text snapshot of the battle and the hint, copied so it can be pasted into a bug report */
function bugTxtS() {
  /* setup screen: the team (sets), the boss and format, the lead box and the matchup check */
  const sets = teamSets(), q = sel => { const e = document.querySelector('#sv ' + sel); return e ? e.innerText.replace(/\s*\n+\s*/g, ' · ').trim() : '-'; };
  return [`Challenge Guides setup report (${location.pathname})`, `vs ${X.BOSS[OPP] ? X.BT(X.BOSS[OPP]) : '-'} (${OPP}:${VAR}) · ${fmtLbl(simFmt())} · team: ${SRC} · lead: ${sets[LEAD] ? sets[LEAD].m.n : '-'} · level ${LVL}`,
    'team:', ...sets.map(v => `  ${v.m.n}${v.lv ? ' L' + v.lv : ''} @${v.i || '-'} | ${v.ab ? v.ab.n || v.ab : '-'} | ${v.nat || '-'} | ${v.mv.map(x => x.n).join(', ')}`),
    `lead box: ${q('.lds')}`, `matchup check: ${q('section.cch')}`].join('\n');
}
function bugTxtR() {
  /* battle review: the result, the review's text and the whole log */
  const e = document.querySelector('#sv #srv'), w = B.win ? 'won' : 'lost';
  return [`Challenge Guides review report (${location.pathname})`, `vs ${X.BT(X.BOSS[B.opp])} (${B.opp}:${VAR}) · ${fmtLbl(B.fmt)} · ${w} after ${B.turn} turns`,
    `review: ${e ? e.innerText.replace(/\s*\n+\s*/g, ' · ').trim() : '-'}`, 'log:', ...B.log.filter(x => x[1] !== 'hit').slice(-60).map(x => '  ' + line(x))].join('\n');
}
function bugTxt() {
  const mon = m => `${m.n} ${Math.round(m.hp / m.max * 100)}%${m.s ? ' ' + m.s : ''}${m.b.some(Boolean) ? ' boosts[' + m.b.join(',') + ']' : ''}${m.it ? ' @' + m.it : ''} | ${m.mv.map((mv, i) => mv.n + (m.pp ? ' ' + m.pp[i] + 'pp' : '')).join(', ')}`;
  const sd = j => { const x = B.sides[j], H = Object.entries(x.haz).filter(([, v]) => v).map(([k, v]) => k + v).join(' '), S = Object.entries(x.scr).filter(([, v]) => v).map(([k, v]) => k + v).join(' ');
    return `${j ? 'FOE' : 'YOU'} active: ${(multi() ? actsOf(j) : [act(j)]).filter(Boolean).map(mon).join(' || ')}\n${j ? 'FOE' : 'YOU'} bench: ${bench(j).map(i => mon(x.mons[i])).join(' || ') || '-'}\n${j ? 'FOE' : 'YOU'} field: ${[H, S, x.tw ? 'tailwind' + x.tw : ''].filter(Boolean).join(' ') || '-'}`; };
  const q = sel => { const e = document.querySelector('#sv ' + sel); return e ? e.innerText.replace(/\s*\n+\s*/g, ' · ').trim() : '-'; };
  return [`Challenge Guides hint report (${location.pathname})`, `vs ${X.BT(X.BOSS[B.opp])} (${B.opp}:${VAR}) · ${fmtLbl(B.fmt)} · turn ${B.turn}`, `hint: ${q('.hw')} ${HC && HC.t ? '| ' + HC.t + ' ' + (HC.o || '') : ''}`, `danger: ${(() => { const e = document.createElement('p'); e.innerHTML = HP0 ? thrH(HP0, multi() ? adjFoes(HP0) : [act(1)]) : ''; return e.textContent || '-'; })()}`,
    sd(0), sd(1), `weather: ${B.wx || '-'} · trick room: ${B.tr || 0}`, 'log:', ...B.log.filter(e => e[1] !== 'hit').slice(-14).map(e => '  ' + line(e))].join('\n');
}
/* the report also carries the whole battle as a code (teams, seed, every choice so far), so tools/bb2/replay_turn.js can rebuild exactly this turn */
const repKey = () => !B || B.quiet ? '' : B.seed + ':' + B.turn + ':' + B.over + ':' + (NEED ? 'n' + NEED.slot : PSEL ? PSEL.k : '');
const repCk = () => B.sides.map(x => x.mons.map(m => m.hp).join('.')).join('/');
function repData() {
  if (!B || B.quiet || B.seed == null || !B.acts) return null;
  const sd = B.sides[0], st = v => v && typeof v === 'object' ? v.n : v, F0 = X.bossFoes(B.opp, VAR).filter(x => x.m), FO = BFO && BFO.s === B.seed ? BFO.L : X.foeLead ? X.foeLead(F0, B.seed) : F0;  /* in the order they really came */
  return {v:1, g:window.GAME.id, o:B.opp, r:VAR, F:SFMT, lv:LVL, pp:PPMAX, s:B.seed, ld:B.lead,
    me:teamSets().map(v => ({k:v.m.k, mv:v.mv.map(x => x.n), nat:v.nat, ev:Array.isArray(v.ev) ? v.ev : X.evs(v.ev), ab:st(v.ab), i:v.i, lv:v.lv, iv:v.iv, ra:v._real && v._real.ab ? st(v._real.ab) : undefined})),
    fo:FO.map(x => ({k:x.m.k, lv:x.lv, ab:x.ab, it:x.it, mv:x.mv, nat:x.nat, ev:x.ev, iv:x.iv || undefined, g:x.g || undefined})),
    a:B.acts, p:B.picks, f:B.fa, t:B.turn, ov:B.over ? 1 : 0, need:NEED ? {slot:NEED.slot == null ? null : NEED.slot} : undefined, ck:repCk(),
    ps:PSEL && multi() ? {k:PSEL.k, L:PSEL.acts.map((a, q) => actOpt(a, sd.mons[sd.act[q]]))} : undefined};
}
async function repPack(o) {
  let u = new TextEncoder().encode(JSON.stringify(o)), z = '0';
  try { u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = '1'; } catch (e) {}
  let t = ''; for (const x of u) t += String.fromCharCode(x);
  return 'CG' + z + '.' + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/* the report panel: what was wrong, what you'd have done; copy it now or keep it and copy all of them later */
const REPK = window.GAME.id + 'rep', repGet = () => { try { const v = JSON.parse(localStorage.getItem(REPK) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const repSet = L => { try { localStorage.setItem(REPK, JSON.stringify(L.slice(-15))); } catch (e) {} };
const REPT = ['repHint', 'repFoe', 'repRule', 'repElse']; let REP = null;
/* what you could have done this turn, as the simulator's own options */
function repOpts() {
  if (!B || B.quiet || B.over || VIEW) return [];
  try { return NEED ? bench(0, NEED.slot).map(i => ({o:{sw:i}, t:tr('simSw', LP(B.sides[0].mons[i].n))})) : B.fmt && B.fmt !== 's' && B.fmt !== 'r' && !PSEL ? [] : actOpts().map(o => ({o, t:optLab(o)})); } catch (e) { return []; }
}
async function repText() {
  const base = !B || B.quiet ? bugTxtS() : B.over ? bugTxtR() : bugTxt(), d = repData(), O = repOpts(), my = O[REP.my], tm = {repHint:'bad hint', repFoe:'opponent played badly', repRule:'a rule is wrong', repElse:'something else'}[REP.k];
  if (d) { d.k = REP.k; if (my) d.my = my.o; if (B.over && REP.t) d.at = REP.t; const K = NEED ? repSimKey() : actSimKey(); if (K && B.simC && B.simC[K]) d.R = B.simC[K].map(o => [o.sw != null ? o.sw : o.i != null ? o.i : null, o.mi == null ? null : o.mi, o.tg == null ? null : o.tg, o.w, o.n]); }
  return [`problem: ${tm}${B && !B.quiet && B.over && REP.t ? ' (turn ' + REP.t + ')' : ''}`, my ? `I would have: ${my.t}` : '', REP.x ? `note: ${REP.x}` : '', base, d ? 'code: ' + await repPack(d) : ''].filter(Boolean).join('\n');
}
async function bugRep(how) {
  if (how === 'copyall' || how === 'clear') { const L = repGet(); if (how === 'clear') { repSet([]); REP = null; render(); return; } return repSend(L.join('\n\n----------\n\n')); }
  if (!REP) return; const t = await repText();
  if (how === 'keep') { repSet(repGet().concat(t)); REP = {done:1, key:repKey(), msg:'repKept'}; render(); return; }
  return repSend(t);
}
async function repSend(t) { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {} REP = {done:1, key:repKey(), msg:ok ? 'bugOk' : 'bugNo', txt:ok ? '' : t}; render(); }
function bugH() {
  if (REP && REP.key !== repKey()) REP = null;
  const n = repGet().length, all = n ? `<div class="bar"><button class="sm" data-q="rep:copyall">📋 ${E(tr('repAll', n))}</button><button class="sm" data-q="rep:clear">🗑️ ${E(tr('repClr'))}</button></div>` : '';
  if (!REP || REP.done) return `<div class="bar"><button class="sm" data-q="bug">👎 ${E(tr('repBtn'))}</button></div><div id="bugo" aria-live="polite">${REP ? `<p class="${REP.txt ? 'mu sm' : 'adv'}">${REP.txt ? '' : '✅ '}${E(tr(REP.msg))}</p>${REP.txt ? `<textarea readonly rows="8" style="width:100%">${E(REP.txt)}</textarea>` : ''}` : ''}</div>${all}`;
  const O = repOpts(), fight = B && !B.quiet;
  return `<div class="adv" id="bugo"><p><b>👎 ${E(tr('repT'))}</b></p><div class="tb">${REPT.map(k => `<button class="sm${REP.k === k ? ' on' : ''}" aria-pressed="${REP.k === k}" data-q="rep:k:${k}">${E(tr(k))}</button>`).join('')}</div>
${O.length ? `<p class="sm"><label>${E(tr('repMy'))} <select id="repmy"><option value="">–</option>${O.map((x, i) => `<option value="${i}"${REP.my === i ? ' selected' : ''}>${E(x.t)}</option>`).join('')}</select></label></p>` : ''}${fight && B.over ? `<p class="sm"><label>${E(tr('repTurn'))} <select id="reptn"><option value="0">–</option>${Array.from({length:B.turn}, (x, i) => `<option${REP.t === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label></p>` : ''}
<p class="sm"><label>${E(tr('repNote'))}<br><input id="reptx" type="text" maxlength="300" style="width:100%;box-sizing:border-box;padding:9px 10px;font:inherit;color:inherit;background:var(--bg);border:1px solid var(--bd);border-radius:10px;margin-top:4px" value="${E(REP.x || '')}"></label></p>
<div class="bar"><button class="sm on" data-q="rep:copy">📋 ${E(tr('repCopy'))}</button><button class="sm" data-q="rep:keep">📌 ${E(tr('repKeepB'))}</button><button class="sm" data-q="bug" aria-label="${E(tr('repX'))}">✖</button></div><p class="mu sm">${E(tr('repP'))}</p></div>`;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SHEET && B && !B.quiet) { SHEET = ''; render(); } });
document.addEventListener('input', e => { if (e.target.id === 'reptx' && REP) REP.x = e.target.value; });
/* under the ⭐ hint: the biggest danger this turn, from the foe's side (who moves first, and whether it knocks you out) */
function thrOf(P, foes) {
  if (!P || P.hp <= 0) return null; let b = null;
  for (const F of foes) { if (!F || F.hp <= 0) continue;
    for (const mv of usable(F)) { if (!mv.c) continue; const e = est(F, P, mv); if (!e.max || e.max < P.hp) continue;
      const first = prio(F, mv) > 0 || (prio(F, mv) === 0 && faster(F, P)), sure = e.min >= P.hp, v = (first ? 2 : 0) + (sure ? 1 : 0) + e.acc / 10;
      if (!b || v > b.v) b = {v, F, mv, first, sure}; } }
  return b;
}
function thrH(P, foes) {
  const b = thrOf(P, foes); if (!b) return '';
  const L = x => LM ? LM(x) : x, k = b.first ? (b.sure ? 'thrKO' : 'thrKO2') : 'thrLate';
  return `<p class="adv thr">⚠️ ${E(tr(k, LP(b.F.n), LP(P.n), L(b.mv.n)))}</p>`;
}
/* while the play-outs run: a progress line and bar in the hint's place (no ⭐ yet, so it doesn't jump once the test is done) */
function simPend(id, k, S) { const p = Math.round(S.i / Math.max(1, S.n) * 100); return {pend:id, pt:tr(k, p), pp:p}; }
function simProg(id, k, i, n) { const p = Math.min(100, Math.round(i / Math.max(1, n) * 100)), el = document.getElementById(id), b = document.getElementById(id + 'b'); if (el) el.textContent = tr(k, p); if (b) b.style.width = p + '%'; }
/* doubles / triples / rotation: the best Pokémon to send in after one fainted, against every foe on the field */
function coachRepM(slot) {
  if (!B || !HINTS()) return null;
  let foes = B.sides[1].act.map(i => B.sides[1].mons[i]).filter(F => F && F.hp > 0); if (!foes.length) foes = alive(B.sides[1]); if (!foes.length) return null;
  const c = bench(0, slot).map(i => ({i, m:B.sides[0].mons[i]})).map(o => Object.assign(o, {sc:foes.reduce((a, F) => a + swScore(o.m, F), 0) / foes.length})).sort((a, b) => b.sc - a.sc)[0];
  if (!c) return null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', worst = foes.map(F => ({F, e:bestEst(F, c.m)})).sort((a, b) => b.e.max - a.e.max)[0], hit = foes.map(F => ({F, e:bestEst(c.m, F)})).sort((a, b) => b.e.max / b.F.max - a.e.max / a.F.max)[0];
  return {sw:c.i, t:tr('cbRepM', LP(c.m.n), foes.map(F => LP(F.n)).join(', '), pc(worst.e.max / c.m.max), LP(worst.F.n), pc(hit.e.max / hit.F.max), LP(hit.F.n))};
}
/* rotation: which of your three to rotate to the front, and which move (what the AI would do, without touching the battle's dice) */
let CBRo = null;
function coachRot() {
  if (!B || B.over || B.fmt !== 'r' || !HINTS() || NEED) return null;
  const key = B.turn + ':' + B.log.length;
  if (!CBRo || CBRo.key !== key) { const keep = RNG; let a = null; try { RNG = () => .5; a = pickAI(0); } catch (e) { a = null; } finally { RNG = keep; } CBRo = {key, a}; }
  const a = CBRo.a, sd = B.sides[0], F = act(1); if (!a || !F) return null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', rg = (e, mx) => { const lo = pc(e.min / mx), hi = pc(e.max / mx); return lo === hi ? lo : lo + '–' + hi; };
  if (a.type === 'switch') return {sw:a.to, t:tr('cbRotSw', LP(sd.mons[a.to].n), LP(F.n))};
  if (a.type !== 'move' || !a.mv) return null;
  const k = a.rot != null ? a.rot : sd.act.indexOf(sd.a), P = sd.mons[sd.act[k]]; if (!P) return null;
  const mi = P.mv.findIndex(x => x.k === a.mv.k), mv = a.mv, front = k === sd.act.indexOf(sd.a);
  let t;
  if (mv.c) { const e = est(P, F, mv); t = e.min >= F.hp && e.acc >= .99 ? tr('cbKO', LM(mv.n), LP(F.n)) : tr('cbDmg', LM(mv.n), rg(e, F.max), LP(F.n)); }
  else t = tr('cbStM', LM(mv.n));
  return {rot:k, mi, t:front ? t : tr('cbRot', LP(P.n)) + ' ' + t};
}
/* doubles / triples: what the AI would do with each of your Pokémon, worked out once per turn without touching the battle's dice */
let CBM = null;
function coachM(k, P) {
  if (!B || B.over || B.fmt === 'r' || !HINTS() || !P || P.hp <= 0) return null;
  const key = B.turn + ':' + B.log.length;
  if (!CBM || CBM.key !== key) { const keep = RNG; let out = null; try { RNG = () => .5; out = chooseAIm(0); } catch (e) { out = null; } finally { RNG = keep; } CBM = {key, out}; }
  const a = CBM.out && CBM.out[k]; if (!a || a.type !== 'move' || !a.mv) return null;
  const mi = P.mv.findIndex(x => x.k === a.mv.k), mv = a.mv, tg = a.tg && a.tg.hp > 0 ? a.tg : null;
  const pc = x => Math.round(Math.min(1, x) * 100) + '%', rg = (e, mx) => { const lo = pc(e.min / mx), hi = pc(e.max / mx); return lo === hi ? lo : lo + '–' + hi; };
  let t;
  if (mv.c && spreadMv(mv)) t = tr('cbSpread', LM(mv.n));
  else if (mv.c && tg) { const e = est(P, tg, mv); t = e.min >= tg.hp && e.acc >= .99 ? tr('cbKO', LM(mv.n), LP(tg.n)) : tr('cbDmg', LM(mv.n), rg(e, tg.max), LP(tg.n)); }
  else t = tr('cbStM', LM(mv.n));
  return {mi, k:mv.k, tg:tg && !spreadMv(mv) ? B.sides[1].mons.indexOf(tg) : -1, t};
}
/* battle settings: best-move hints, HP animation */
const segH = (ic, lab, q, cur, opts) => `<span class="spdw"><span class="mu sm">${ic} ${E(tr(lab))}</span><span class="tb sspd">${opts.map(([v, l]) => `<button data-q="${q}:${v}" class="sm${String(cur) === String(v) ? ' on' : ''}" aria-pressed="${String(cur) === String(v)}">${E(tr(l))}</button>`).join('')}</span></span>`;
const bsetH = () => `<div class="bset">${B && B.pvp ? '' : segH('⭐', 'sHintL', 'hint', HINTS() ? 1 : 0, [[0, 'sOff'], [1, 'sOn']])}${X.nzOn && HINTS() ? segH('🛡️', 'sfL', 'safe', SAFE(), [[0, 'sfW'], [1, 'sfA']]) : ''}${X.picBtn && X.picBtn() ? `<span class="spdw"><span class="mu sm">🖼️ ${E(tr('picL'))}</span>${X.picBtn()}</span>` : ''}${segH('🎞️', 'sSpdL', 'spd', SPD(), [['off', 'sSpd_off'], ['slow', 'sSpd_slow'], ['norm', 'sSpd_norm'], ['fast', 'sSpd_fast']])}${X.aniOn && X.aniOn() ? segH('🐾', 'sMoveL', 'move', MOVEV(), X.aniOn() === 2 ? [[0, 'sOff'], [1, 'sOn']] : [[0, 'sOff'], ['slow', 'sSpd_slow'], [1, 'sSpd_norm'], ['fast', 'sSpd_fast']]) : ''}${window.BFX ? segH('✨', 'sBfx', 'bfx', BFX.on, [[0, 'sOff'], [1, 'sOn']]) : ''}${window.SCENE ? segH('🌗', 'sLgt', 'lgt', SCENE.light, [['c', 'sLgtC'], ['d', 'sLgtD'], ['n', 'sLgtN']]) + (rndP() ? segH('🏞️', 'sPlc', 'plc', PLC() ? 1 : 0, [[1, 'sPlcR'], [0, 'sPlcM']]) : '') : ''}${window.BFX ? segH('🎵', 'sBsn', 'bsn', BFX.snd, [[0, 'sOff'], [1, 'sOn']]) + segH('🍃', 'sAmb', 'amb', BFX.bg, [[0, 'sOff'], [1, 'sOn']]) : ''}${X.cryOn && X.cryOn() ? segH('🔊', 'sSndL', 'snd', SND() ? 1 : 0, [[0, 'sOff'], [1, 'sOn']]) : ''}${window.CAST && CAST.lab() && !(B && B.pvp) ? `<span class="spdw"><span class="mu sm">${CAST.lab()}</span><span class="tb sspd">${CAST.btns('sm', E(tr('sOff')), E(tr('sOn')))}</span></span>` : ''}</div>`;

/* on by default; ⭐ when the hint's pick includes Mega Evolving; turned off: a warning that it stays in its normal form */
const megaBtn = (on, star) => `<div class="bar"><button type="button" data-q="mega" class="megab${on ? ' on' : ''}" aria-pressed="${!!on}">${star && HINTS() ? '⭐ ' : ''}🧬 ${E(tr('sMegaB'))}${on ? ' ✓' : ''}</button></div>${on ? '' : `<p class="sm mgoff" role="note">⚠️ ${E(tr('mgOff'))}</p>`}`;
const fmtLbl = f => tr({s:'fmS', d:'fmDd', t:'fmTt', r:'fmRr', m:'fmM'}[f] || 'fmS');
/* who the opponent sends in if the one in front faints: its AI picks what does best against your Pokémon at that moment,
   so this looks at your HP as it will likely be then (lower if it hits you first); a close second choice is named too */
function nextFoe() {
  const P = act(0), F = act(1); if (!P || !F || P.hp <= 0) return null;
  let hp = P.hp; const L = foeLikely(F, P).filter(mv => mv.c), top = L.map(mv => ({mv, e:est(F, P, mv)})).sort((a, b) => score(F, P, b.mv) - score(F, P, a.mv))[0];
  if (top && faster(F, P)) hp = Math.max(1, Math.round(P.hp - top.e.avg));
  /* the move you'll likely use (the ⭐ one, else your strongest) can lower your own stats, e.g. Draco Meteor */
  let mv = null; try { const c = coach(P, F); if (c && c.mi != null) mv = P.mv[c.mi]; } catch (e) {}
  if (!mv) { let b = -1; for (const x of usable(P)) { if (!x.c) continue; const e = est(P, F, x), v = e.avg * e.acc; if (v > b) { b = v; mv = x; } } }
  const keep = P.hp, kb = P.b.slice(); P.hp = hp;
  if (mv && mv.k) { const f = fx(mv); if (f[11] && f[10].length && (!f[9] || f[9] >= 100)) for (const [i, c] of f[10]) P.b[i] = Math.max(-6, Math.min(6, P.b[i] + c)); }
  let r;
  try { r = bench(1).map(i => ({m:B.sides[1].mons[i], v:swScore(B.sides[1].mons[i], P)})).sort((a, b) => b.v - a.v); } finally { P.hp = keep; P.b = kb; }
  if (!r.length) return null; return {m:r[0].m, alt:r[1] && r[0].v - r[1].v < 15 ? r[1].m : null};
}
function leftH() {
  const sd = B.sides[1], fr = vAct(1), seen = m => m.seenAt != null && (!VIEW || m.seenAt < VIEW.n);
  const chips = sd.mons.map(m => { const hp = vHp(m), ko = hp <= 0, on = sd.act && sd.act.some(i => sd.mons[i] === m) && !ko && (m === fr || B.fmt && B.fmt !== 's');
    return seen(m) ? `<span class="tlc${ko ? ' ko' : ''}${on ? ' on' : ''}">${E(LP(m.n))}${ko ? ' ✝' : ` ${nf(Math.round(hp / m.max * 100))}%`}</span>` : `<span class="tlc unk" title="${E(tr('tlUnk'))}">?</span>`; }).join('');
  return `<div class="tl sm"><span class="mu">${E(tr('tlT'))}</span> ${chips}</div>`;
}
function pselNext() {
  const sd = B.sides[0];
  while (PSEL.k < sd.act.length) {
    const m = sd.mons[sd.act[PSEL.k]];
    if (!m || m.hp <= 0 || m.cmd) { PSEL.acts.push(null); PSEL.k++; continue; }
    if (m.ally) { PSEL.acts.push(pickAI(0, PSEL.k)); PSEL.k++; continue; }
    if (m.rech || m.chg) { PSEL.acts.push({type:'move', mv:m.mv.find(x => x.k === m.chg) || m.lastMv || m.mv[0], tg:adjFoes(m)[0] || null}); PSEL.k++; continue; }
    return false;
  }
  return true;
}
function pselPush(a) {
  if (a && GM()) { const m = B.sides[0].mons[B.sides[0].act[PSEL.k]]; const g = a.type === 'move' && m ? gimTake(m, a.mv) : 0; GIMU = 0; if (g) a.g = 1; }
  if (a && a.type === 'move' && PSEL.mega !== 0) { const m = B.sides[0].mons[B.sides[0].act[PSEL.k]]; if (m && canMega(m)) a.mega = 1; } PSEL.mega = undefined;
  PSEL.acts.push(a); PSEL.k++; PSEL.mv = null;
  if (pselNext()) { const acts = PSEL.acts; PSEL = null; run(doTurn(acts)); return; }
  render();
}
function clickM(q, v) {
  const sd = B.sides[0];
  if (B.fmt === 'r') {
    if (q === 'rot') { RSEL = +v; render(); return 1; }
    if (q === 'mv') { const k = RSEL == null ? sd.act.indexOf(sd.a) : RSEL, P = sd.mons[sd.act[k]], mv = P.mv[+v]; if (mv && P.pp[+v] > 0) { msimRec({mi:+v, rot:k, tg:-1}); RSEL = null; run(doTurn({type:'move', mv, rot:k})); } return 1; }
    if (q === 'st') { const k = RSEL == null ? sd.act.indexOf(sd.a) : RSEL; msimRec({st:1, rot:k, tg:-1}); RSEL = null; run(doTurn({type:'move', mv:struggle(), rot:k})); return 1; }
    if (q === 'sw') { msimRec({sw:+v}); RSEL = null; run(doTurn({type:'switch', to:+v})); return 1; }
    if (q === 'ai' || q === 'go') { RSEL = null; run(doTurn(Object.assign(pickAI(0), {ai:q === 'ai'}))); return 1; }
    return 0;
  }
  if (!PSEL) PSEL = {k:0, acts:[], mv:null};
  if (pselNext()) { if (q !== 'go') return 0; const acts = PSEL.acts; PSEL = null; run(doTurn(acts)); return 1; }
  const P = sd.mons[sd.act[PSEL.k]];
  if (q === 'mv' || q === 'st') {
    const mv = q === 'st' ? struggle() : P.mv[+v]; if (!mv || (q === 'mv' && P.pp[+v] <= 0)) return 1;
    const foes = adjFoes(P);
    if (!spreadMv(gimOn(P) && gimMv(P, mv) || mv) && (mv.c || targetsFoe(mv)) && foes.length > 1) { PSEL.mv = mv; render(); return 1; }
    pselPush({type:'move', mv, tg:foes[0] || null}); return 1;
  }
  if (q === 'tg' && PSEL.mv) { pselPush({type:'move', mv:PSEL.mv, tg:B.sides[1].mons[+v]}); return 1; }
  if (q === 'tgx') { PSEL.mv = null; render(); return 1; }
  if (q === 'sw') { pselPush({type:'switch', to:+v}); return 1; }
  if (q === 'back') { while (PSEL.k > 0) { PSEL.k--; const a = PSEL.acts.pop(); const m = sd.mons[sd.act[PSEL.k]]; if (a && m && m.hp > 0 && !(m.rech || m.chg)) break; } if (B.msim) B.msim = B.msim.filter(x => !(x.t === B.turn + 1 && x.k != null && x.k >= PSEL.k)); PSEL.mv = null; render(); return 1; }
  if (q === 'ai' || q === 'go') { PSEL = null; run(aiActs().then(doTurn)); return 1; }
  return 0;
}
/* ---------- doubles / triples / rotation: review ---------- */
function mrHit(A, D, mv, h0, p0, spread) {
  const R = B.mr, dd = Math.max(0, h0 - Math.max(0, D.hp));
  if (A.side === 0 && D.side === 0 && A !== D && dd > 0) { const k = A.n + '|' + mv.n + '|' + D.n, r = R.ally[k] || (R.ally[k] = {a:A.n, mv:mv.n, d:D.n, n:0, p:0}); r.n++; r.p += dd / D.max * 100; }
  if (A.side !== D.side && p0 && dd === 0) { if (A.side === 0) R.blk++; else R.prot++; }
  if (spread && A.side === 0 && D.side === 1 && dd > 0) R.spr[mv.n] = (R.spr[mv.n] || 0) + 1;
}
function reviewM() {
  const R = B.mr || {ally:{}, fo:[0, 0], redir:{}, spr:{}, spd:[]}, bad = [], good = [], tips = [], P = n => ({m:1, s:0, n, raw:1}), F = n => ({m:1, s:1, n});
  /* choices the play-out tests showed clearly worse than another option (the same tests as the ⭐) */
  for (const x of (B.msim || []).slice().sort((a, b) => b.gap - a.gap).slice(0, 3).sort((a, b) => a.t - b.t)) bad.push(x.rep ? {k:'rvSimRep', a:[x.t, P(x.pick), x.pp, P(x.best), x.bp]} : x.mon ? {k:'rvSimM', a:[x.t, P(x.mon), x.pick, x.pp, x.best, x.bp]} : {k:'rvSim', a:[x.t, x.pick, x.pp, x.best, x.bp]});
  for (const r of Object.values(R.ally).sort((a, b) => b.p - a.p).slice(0, 2)) { bad.push({k:'rvmAlly', a:[P(r.a), {v:r.mv}, P(r.d), r.n, Math.round(r.p)]}); tips.push({k:'rvmAllyT', a:[P(r.a), {v:r.mv}]}); }
  if (R.fo[0]) { bad.push({k:'rvmFoIn', a:[R.fo[0], {v:'Fake Out'}]}); tips.push({k:'rvmFoT', a:[{v:'Fake Out'}, {a:'Inner Focus'}, {v:'Protect'}]}); }
  if (R.blk >= 2) { bad.push({k:'rvmBlk', a:[R.blk, {v:'Protect'}]}); tips.push({k:'rvmBlkT', a:[{v:'Protect'}]}); }
  const rd = Object.entries(R.redir).sort((a, b) => b[1] - a[1])[0]; if (rd) { bad.push({k:'rvmRedir', a:[F(rd[0]), rd[1]]}); tips.push({k:'rvmRedirT', a:[F(rd[0])]}); }
  if (R.waste) { bad.push({k:'rvmWaste', a:[R.waste]}); tips.push({k:'rvmWasteT', a:[]}); }
  if (R.intim >= 2) { bad.push({k:'rvmInt', a:[R.intim, {a:'Intimidate'}]}); tips.push({k:'rvmIntT', a:[{a:'Intimidate'}]}); }
  if (R.spd.length) { bad.push({k:'rvmSpd', a:[R.spd.map(n => LM(n)).join(', ')]}); tips.push({k:'rvmSpdT', a:[]}); }
  const th = Object.entries(B.koBy).filter(([k]) => k[0] === '1').sort((a, b) => b[1] - a[1])[0]; if (th && th[1] >= 2) bad.push({k:'rvmThreat', a:[F(th[0].slice(2)), th[1]]});
  const mine = B.sides[0].mons.map(m => ({m, ko:B.koBy['0:' + m.n] || 0, d:B.dmgBy['0:' + m.n] || 0})).sort((a, b) => b.ko * 100 + b.d - (a.ko * 100 + a.d));
  if (mine[0] && mine[0].d > 0) good.push({k:mine[0].ko ? 'rvMvp' : 'rvMvp0', a:[N(mine[0].m), mine[0].ko, Math.round(mine[0].d)]});
  const sp = Object.entries(R.spr).sort((a, b) => b[1] - a[1])[0]; if (sp && sp[1] >= 2) good.push({k:'rvmSpread', a:[{v:sp[0]}, sp[1]]});
  if (R.fo[1]) good.push({k:'rvmFoOut', a:[R.fo[1], {v:'Fake Out'}]});
  if (R.prot) good.push({k:'rvmProt', a:[R.prot, {v:'Protect'}]});
  const sets = teamSets(), key = teamKey();
  if (LAUTO2 && LAUTO2.key === key && LAUTO2.ix && Array.isArray(B.lead) && B.lead.join() !== LAUTO2.ix.join() && sets.length) tips.push({k:'rvmLead', a:[LAUTO2.ix.map(i => sets[i] ? LP(sets[i].m.n) : '').join(' + '), LAUTO2.wins, LAUTO2.n]});
  for (const x of (B.vswL || []).slice(0, 2)) tips.push({k:x[4] === 2 ? 'rvBossSw2' : 'rvBossSw', a:x.slice(0, 4)});
  return {m:1, bad:bad.slice(0, 6), good, tips:tips.slice(0, 6)};
}
function reviewHm() {
  const R = B.review; if (!R) return '';
  const li = x => `<li>${E(capF(tr(x.k, ...x.a.map(tok))))}</li>`;
  return `<section class="rv" id="srv"><h3>${E(tr('rvT'))}</h3><h4>${E(tr('rvBad'))}</h4>${R.bad.length ? `<ol class="rvl">${R.bad.map(li).join('')}</ol>` : `<p>${E(tr('rvmClean'))}</p>`}${R.good.length ? `<h4>${E(tr('rvGood'))}</h4><ul class="rvl">${R.good.map(li).join('')}</ul>` : ''}${R.tips.length ? `<h4>${E(tr('rvTips'))}</h4><ul class="rvl">${R.tips.map(li).join('')}</ul>` : ''}${cchRevH()}</section>`;
}
/* ---------- doubles / triples / rotation: best lead pair or trio ---------- */
let LAUTO2 = null, LCALC2 = '', LEADM = null;
const range = n => Array.from({length:n}, (x, i) => i);
function curLead(sets) {
  const n = Math.min(simFmt() === 'm' ? 1 : FN[simFmt()] || 1, sets.length), key = teamKey();
  if (LEADM && LEADM.key === key && LEADM.ix.every(i => i < sets.length) && LEADM.ix.length) return LEADM.ix.slice(0, n);
  if (LAUTO2 && LAUTO2.key === key && LAUTO2.ix) return LAUTO2.ix.slice();
  return range(n);
}
/* Background searches (best lead, best team, 100 test battles) borrow the boss, level and team of the setup screen.
   bg() runs one and puts the setup back afterwards; what you change meanwhile (another boss, another team) goes through bgEdit() and is kept. */
let BG = null;
const stGet = () => [OPP, VAR, LVL, B, SFMT, RNG, TEAM, SRC, LEAD], stSet = o => { [OPP, VAR, LVL, B, SFMT, RNG, TEAM, SRC, LEAD] = o; };
async function bg(fn) { const me = BG = {o:stGet(), chg:0}; try { return await fn(); } finally { const nb = B && !B.quiet && B !== me.o[3] ? [B, RNG] : null; stSet(me.o); if (nb) [B, RNG] = nb; /* never drop a real battle that started meanwhile */ if (BG === me) BG = null; } }
function bgEdit(fn) { if (!BG) return fn(); const run = stGet(); stSet(BG.o); try { return fn(); } finally { BG.o = stGet(); BG.chg = 1; stSet(run); } }
/* doubles, triples, rotation: start with this one (or exactly these), then the others in team order, as it was tested */
function leadIx(k, ix) { if (simFmt() === 's') return; const s = teamSets(), n = Math.min(simFmt() === 'm' ? 1 : FN[simFmt()] || 1, s.length); LEADM = {key:teamKey(), ix:(ix || [k, ...range(s.length).filter(i => i !== k)]).slice(0, n), man:0}; }
async function leadPick2(sets, cb) {
  await loadFx();
  const f = simFmt(), n = f === 'm' ? 1 : FN[f], foes = X.bossFoes(OPP, VAR).filter(x => x.m); if (!foes.length || sets.length <= n) return null;
  const combos = [], rec = (st, acc) => { if (acc.length === n) { combos.push(acc.slice()); return; } for (let i = st; i < sets.length; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); } }; rec(0, []);
  if (f === 't') combos.forEach((c, j) => { const sp = i => (sets[i].mv || []).filter(x => spreadMv({k:X.norm(x.n)})).length, mid = c.slice().sort((a, b) => sp(b) - sp(a))[0], o = c.filter(i => i !== mid); combos[j] = [o[0], mid, o[1]]; });
  const N = f === 'd' ? 12 : 8, res = [];
  for (let j = 0; j < combos.length; j++) {
    PROG = tr('ldpProg', j + 1, combos.length); if (cb) cb(j + 1, combos.length); else { const el = document.querySelector('#sv [role=status]'); if (el) el.textContent = PROG; }
    const x = await evalTeam(sets, combos[j], N, 4242, 2); res.push({ix:combos[j], w:x.s, wins:Math.round(x.w * N), ef:x.ef}); await new Promise(r => setTimeout(r, 0));
  }
  const order = res.slice().sort((a, b) => b.w - a.w);
  return {ix:order[0].ix, wins:order[0].wins, n:N, next:order[1] || null, all:res};
}
async function leadFor2(sets, bi, vi, fo, cb) {
  if (PROG || LCALC || LCALC2 || BUSY || NEED) return 'busy';
  if (!sets || !sets.length) return null;
  let res = null, fU = ''; PROG = tr('ldsCalc');
  try { res = await bg(() => { OPP = bi; VAR = vi; LVL = X.capFor(bi); SFMT = fo || ''; fU = simFmt(); return leadPick2(sets, cb); }); return res; } finally {
    PROG = '';
    /* the team builder tested the same team the battle tab holds: use its lead there too (unless you picked one yourself) */
    try { const T = teamSets(); if (res && res.ix && OPP === bi && VAR === (vi || 0) && simFmt() === fU && T.length === sets.length && T.every((v, i) => v.m.k === sets[i].m.k)) { const key = teamKey(); LAUTO2 = Object.assign({key}, res); if (!(LEADM && LEADM.key === key && LEADM.man)) LEADM = {key, ix:res.ix.slice(), man:0}; } } catch (e) {}
    const el = document.getElementById('sv'); if (el && !el.hidden) render(); }
}
function startLead2(key) {
  LCALC2 = key; PROG = tr('ldsCalc'); render();
  bg(() => leadPick2(teamSets())).then(info => {
    if (LCALC2 !== key) return;
    LCALC2 = ''; PROG = '';
    LAUTO2 = info ? Object.assign({key}, info) : {key, ix:null};
    if (info && !(LEADM && LEADM.key === key && LEADM.man)) LEADM = {key, ix:info.ix.slice(), man:0};
    render();
  }).catch(e => { console.error(e); LCALC2 = ''; PROG = ''; LAUTO2 = {key, ix:null}; render(); });
}
function leadChipsH(sets) {
  const f = simFmt(), n = Math.min(f === 'm' ? 1 : FN[f], sets.length), cur = curLead(sets);
  return `<p class="mu sm"><b>${E(tr('ldpPick', n))}</b>${f === 't' ? ' ' + E(tr('ldpPos')) : f === 'r' ? ' ' + E(tr('ldpPosR')) : ''}</p><div class="tb ldm">${sets.map((v, i) => { const p = cur.indexOf(i); return `<button data-q="ldm:${i}" class="${p >= 0 ? 'on' : ''}" aria-pressed="${p >= 0}"${PROG ? ' disabled' : ''}>${p >= 0 ? `<b class="ldn">${p + 1}</b> ` : ''}${E(LP(v.m.n))}</button>`; }).join('')}</div>`;
}
function leadH2(L, sets) {
  if (!L || !L.ix) return '';
  const nm = ix => ix.map(i => sets[i] ? LP(sets[i].m.n) : '?').join(' + '), cur = curLead(sets), same = cur.join() === L.ix.join();
  let h = `<div class="lds"><p><b>★ ${E(tr('ldpT', nm(L.ix)))}</b></p><ul class="rvl"><li>${E(L.wins ? tr('ldpWr', L.wins, L.n) : tr('ldpLow', L.n))}</li>`;
  if (L.next && L.wins) h += `<li>${E(tr('ldpNext', nm(L.next.ix), L.next.wins, L.n))}</li>`;
  const c = L.all.find(r => r.ix.slice().sort().join() === cur.slice().sort().join());
  if (!same && c) h += `<li>${E(tr('ldpCur', nm(cur), c.wins, L.n))}</li>`;
  return h + `</ul>${same ? '' : `<button data-q="lbest2">${E(tr('ldsUse', nm(L.ix)))}</button>`}</div>`;
}
/* after the battle: HP left at the end of each turn, as lines (both teams, or each Pokémon of one side) */
let HPGV = 'team', HPG = null;
function hpgData() {
  const T = B.turn, at = []; let last = null, k = 0; const L = B.log;
  for (let t = 0; t <= T; t++) { while (k < L.length && L[k][0] <= t) { if (L[k][3] && L[k][3].hp) last = L[k][3]; k++; } at.push(last); }
  const own = s => B.sides[s].mons.map((m, j) => [m, j]).filter(([m]) => !m.ally);
  const hpAt = (v, s, j, m) => v && v.hp && v.hp[s] && v.hp[s][j] != null ? Math.max(0, v.hp[s][j]) : m.max;
  const team = s => { const O = own(s), mx = O.reduce((a, [m]) => a + m.max, 0) || 1; return at.map(v => O.reduce((a, [m, j]) => a + hpAt(v, s, j, m), 0) / mx); };
  if (HPGV === 'team') return {T, ser:[{n:tr('hpgYou'), c:1, v:team(0)}, {n:tr('hpgFoe'), c:2, v:team(1)}], end:1};
  const s = HPGV === 'foe' ? 1 : 0;
  return {T, ser:own(s).slice(0, 6).map(([m, j], i) => ({n:LP(m.n), c:i + 1, v:at.map(v => hpAt(v, s, j, m) / m.max)})), end:0};
}
function hpgH() {
  if (!B || !B.over || !B.log.length || B.turn < 1) return '';
  const D = hpgData(), T = D.T, W = 340, H = 168, ml = 34, mr = D.end ? 74 : 10, mt = 10, mb = 24, pw = W - ml - mr, ph = H - mt - mb;
  const x = t => ml + (T ? t / T : 0) * pw, y = p => mt + (1 - p) * ph, pc = p => Math.round(p * 100) + '%';
  HPG = {T, ser:D.ser, ml, pw, W};
  const grid = [0, .5, 1].map(p => `<line x1="${ml}" x2="${ml + pw}" y1="${y(p)}" y2="${y(p)}" class="hpgg"/><text x="${ml - 6}" y="${y(p) + 3.5}" text-anchor="end" class="hpgl">${pc(p)}</text>`).join('');
  const st = Math.max(1, Math.ceil(T / 7)), ticks = []; for (let t = 0; t <= T; t += st) ticks.push(t); if (ticks[ticks.length - 1] !== T) { if (T - ticks[ticks.length - 1] < st / 2) ticks.pop(); ticks.push(T); }
  const xt = ticks.map(t => `<text x="${x(t)}" y="${H - 8}" text-anchor="middle" class="hpgl">${t}</text>`).join('');
  const lines = D.ser.map(S => `<path d="${S.v.map((p, t) => (t ? 'L' : 'M') + x(t).toFixed(1) + ' ' + y(p).toFixed(1)).join('')}" class="hpgp" style="stroke:var(--hs${S.c})"/>`).join('');
  /* names at the line ends (two lines): pushed apart so they never overlap */
  let ends = '';
  if (D.end) { const ys = D.ser.map(S => y(S.v[T])), o = ys.map((v, i) => i).sort((a, b) => ys[a] - ys[b]), ly = ys.slice(); for (let q = 1; q < o.length; q++) if (ly[o[q]] - ly[o[q - 1]] < 13) ly[o[q]] = ly[o[q - 1]] + 13;
    ends = D.ser.map((S, i) => `<circle cx="${x(T)}" cy="${ys[i]}" r="4" class="hpgm" style="fill:var(--hs${S.c})"/><text x="${x(T) + 9}" y="${ly[i] + 4}" class="hpge">${E(S.n)} ${pc(S.v[T])}</text>`).join(''); }
  const legend = `<div class="hpgk sm">${D.ser.map(S => `<span><i style="background:var(--hs${S.c})"></i>${E(S.n)}</span>`).join('')}</div>`;
  const table = `<details class="sm hpgtb"><summary>${E(tr('hpgTable'))}</summary><div class="hpgsc"><table><thead><tr><th>${E(tr('hpgTurn'))}</th>${D.ser.map(S => `<th>${E(S.n)}</th>`).join('')}</tr></thead><tbody>${Array.from({length:T + 1}, (_, t) => `<tr><th>${t}</th>${D.ser.map(S => `<td>${pc(S.v[t])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="hpg"><h4>📈 ${E(tr('hpgT'))}</h4>${segH('', 'hpgShow', 'hpg', HPGV, [['team', 'hpgTeams'], ['me', 'hpgMine'], ['foe', 'hpgTheirs']])}${legend}<div class="hpgw"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(tr('hpgAria', T))}">${grid}${xt}${lines}${ends}<line class="hpgx" x1="0" x2="0" y1="${mt}" y2="${mt + ph}" visibility="hidden"/><g class="hpgd"></g><rect class="hpgr" x="${ml - 6}" y="0" width="${pw + 12}" height="${H}" fill="transparent"/></svg><div class="hpgt" hidden></div></div><p class="mu sm">${E(tr('hpgNote'))}</p>${table}</div>`;
}
/* touch or point at the chart: the turn under the finger, with each line's HP */
function hpgAt(ev) {
  const r = ev.target.closest && ev.target.closest('.hpgw'); if (!r || !HPG) return; const sv = r.querySelector('svg'), bx = sv.getBoundingClientRect(), sc = bx.width / HPG.W;
  const t = Math.max(0, Math.min(HPG.T, Math.round(((ev.clientX - bx.left) / sc - HPG.ml) / HPG.pw * HPG.T)));
  const X0 = HPG.ml + (HPG.T ? t / HPG.T : 0) * HPG.pw, vb = sv.viewBox.baseVal, yy = p => 10 + (1 - p) * (vb.height - 34);
  const ln = sv.querySelector('.hpgx'); ln.setAttribute('x1', X0); ln.setAttribute('x2', X0); ln.setAttribute('visibility', 'visible');
  sv.querySelector('.hpgd').innerHTML = HPG.ser.map(S => `<circle cx="${X0}" cy="${yy(S.v[t])}" r="4.5" class="hpgm" style="fill:var(--hs${S.c})"/>`).join('');
  const tt = r.querySelector('.hpgt'); tt.hidden = false;
  tt.innerHTML = `<b>${E(tr('lgTurn', t))}</b>` + HPG.ser.map(S => `<div><i style="background:var(--hs${S.c})"></i>${E(S.n)} <b>${Math.round(S.v[t] * 100)}%</b></div>`).join('');
  const px = X0 * sc, w = tt.offsetWidth; tt.style.left = Math.max(0, Math.min(bx.width - w, px > bx.width / 2 ? px - w - 10 : px + 10)) + 'px';
}
document.addEventListener('pointermove', hpgAt); document.addEventListener('pointerdown', hpgAt);
document.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; const r = e.target.closest && e.target.closest('.hpgw'); if (!r) return; r.querySelector('.hpgt').hidden = true; r.querySelector('.hpgx').setAttribute('visibility', 'hidden'); r.querySelector('.hpgd').innerHTML = ''; }, true);
/* after the battle: how much each of your Pokémon dealt and took, in % of a Pokémon's HP (100% = one full HP bar) */
function dmgH() {
  const L = B.sides[0].mons.filter(m => !m.ally && ((m.dlt || 0) > 0 || (m.tkn || 0) > 0 || m.hp < m.max));
  if (!L.length) return '';
  const mx = Math.max(100, ...L.map(m => Math.max(m.dlt || 0, m.tkn || 0)));
  const pc = v => nf(Math.round(v)) + '%', bar = (v, c, lab) => `<div class="dmr" title="${E(lab)}"><span class="dmk"><span class="dmb ${c}" style="width:${(v / mx * 100).toFixed(1)}%"></span></span><span class="dmv">${pc(v)}</span></div>`;
  const kol = m => { const t = []; if (m.kos && m.kos.length) t.push('💥 ' + tr('dmKO', m.kos.map(n => LP(n)).join(', '))); if (m.hp <= 0) t.push('✝ ' + (m.kby ? tr('dmKOby', LP(m.kby)) : tr('dmKOself'))); return t.length ? `<div class="dmko mu sm">${E(t.join(' · '))}</div>` : ''; };
  const rows = L.map(m => `<div class="dmrow" role="row"><div class="dmn" role="rowheader">${E(LP(m.n))}${m.hp <= 0 ? ' <span class="mu">✝</span>' : ''}</div><div role="cell">${bar(m.dlt || 0, 'dmd', tr('dmDealtT', LP(m.n), pc(m.dlt || 0)))}${bar(m.tkn || 0, 'dmt', tr('dmTakenT', LP(m.n), pc(m.tkn || 0)))}${kol(m)}</div></div>`).join('');
  return `<div class="dmg"><h4>📊 ${E(tr('dmT'))}</h4><p class="mu sm dmleg"><span><i class="dmd"></i>${E(tr('dmDealt'))}</span><span><i class="dmt"></i>${E(tr('dmTaken'))}</span> · ${E(tr('dmNote'))}</p><div role="table" aria-label="${E(tr('dmT'))}">${rows}</div></div>`;
}
function reviewH() {
  const R = B.review; if (!R) return '';
  const rt = B.acts && B.seed != null, li = (x, i) => `<li>${E(capF(tr(x.k, ...x.a.map(tok))))}${rt && x.t && x.t < 998 ? ` <button data-q="${x.do && R.bad[i] === x ? 'rta:' + i : 'rt:' + x.t}" class="sm rtb">↩ ${E(tr('rtTry', x.t))}</button>` : ''}</li>`;
  let h = `<section class="rv" id="srv"><h3>${E(tr('rvT'))}</h3><p>${E(tr('rvSum', ...R.sum))}</p>`;
  if (!R.jN) h += `<p class="mu">${E(tr('rvAllAi'))}</p>`;
  else h += `<h4>${E(tr('rvBad'))}</h4>` + (R.bad.length ? `<ol class="rvl">${R.bad.map(li).join('')}</ol>${R.more ? `<p class="mu sm">${E(tr('rvMore', R.more))}</p>` : ''}` : `<p>${E(B.win ? tr('rvClean') : cleanLossT())}</p>`);
  if (R.good.length) h += `<h4>${E(tr('rvGood'))}</h4><ul class="rvl">${R.good.map(li).join('')}</ul>`;
  h += `<h4>${E(tr('rvTips'))}</h4><ul class="rvl">${R.tips.map(li).join('')}<li>${E(tr('rvLuck', ...R.luck.a))}${R.luck.bad ? ' ' + E(tr('rvBadLuck')) : ''}</li>${R.aiN ? `<li>${E(tr('rvAiN', R.aiN))}</li>` : ''}</ul>${cchRevH()}</section>`;
  return h;
}
/* Illusion notes: a foe that could be a disguise, and what your own one looks like to the other side */
let ILW = '';
function ilWarn() {
  if (VIEW || B.over) return '';
  const o = [], sd = B.sides[1];
  if (!B.pvp) for (const m of field(1)) { const z = ilOn(m) ? m : m.ilQ != null && sd.mons[m.ilQ].hp > 0 ? sd.mons[m.ilQ] : null; if (z) o.push(tr('ilW', LP(ilN(m)), LP(z.n))); }
  for (const m of field(0)) { const d = ilOn(m); if (d) o.push(tr('ilMe', LP(m.n), LP(d.n))); }
  return o.map(t => `<p class="mu sm">🎭 ${E(t)}</p>`).join('');
}
let FCH = 0;
/* during a battle the screen belongs to the battle (no page around it); once it is over: the result, the review and what to try next */
const FS = () => !!(B && !B.quiet && (!B.over || VIEW));
/* the place behind the battle (scene.js): where this trainer stands in the game; in Champions the reader's own field from "My team" */
/* Champions, and online battles in every game: a new place for every battle; online the phone that opened the room picks it for both */
const PLC = () => X.LS.g('plc', 1), rndP = () => X.rndP || !!(B && B.pvp), plkSet = () => { if (window.SCENE && rndP() && PLC() && B && !B.plk && (!B.pvp || PVP && PVP.host)) B.plk = SCENE.any(); };
function scnH() {
  if (!window.SCENE) return ''; const b = X.BOSS[B.opp]; const w = b && (b.plc || b.w); plkSet(); const k = rndP() && PLC() && B.plk || (B.pvp || !w ? LOOK.place() : '');
  let gc = ''; if (k === 'gy' || !k && / Gym$/.test(w)) { if (!B.gc) { const n = {}; for (const m of B.sides[1].mons) for (const t of m.t0 || m.t || []) n[t] = (n[t] || 0) + 1; const t = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; B.gc = t != null && X.TC && X.TC[t] || '#e2574c'; } gc = B.gc; }
  if (k) return SCENE.html('', {k, gc}); return SCENE.html(w, {grp: X.GRP || 'bb2', gc});
}
function battleH() {
  const nm = B.pvp ? window.NET.foe() : X.BT(X.BOSS[B.opp]), pic = B.pvp ? '👤 ' : X.trPicH ? X.trPicH(X.BOSS[B.opp] && X.BOSS[B.opp].p, 'trb') : '';
  if (!FS()) return `<section class="c bt" id="sbt"><h3>${pic}${E(tr('sVs', nm))}</h3>${overH()}${B.pvp ? '' : B.fmt && B.fmt !== 's' ? reviewHm() : reviewH()}${B.pvp || gntOn() || RU.noNext && (!B.fmt || B.fmt === 's') ? '' : nextH()}${dmgH()}${hpgH()}<details class="lgd"><summary>📜 ${E(tr('sLog'))}</summary>${logUl(LGL())}</details>${B.pvp ? '' : bugH()}</section>`;
  const c = ctlF(), tn = VIEW ? B.log[VIEW.n - 1][0] || 1 : B.over || NEED ? B.turn || 1 : B.turn + 1, d = !VIEW && !(HC && HC.safe) && !NEED && HP0 && HINTS() ? thrOf(HP0, multi() ? adjFoes(HP0) : [act(1)]) : null;
  const wc = wcH();
  return `<section class="bt fs" id="sbt"><div class="fsi"><div class="fh"><button data-q="home" aria-label="${E(tr('lkTab'))}">‹</button><div class="fht">${pic}<div><h3><span>${E(tr('sVs', nm))} ${wc ? '</span>' : ''}<small>${B.fmt && B.fmt !== 's' ? E(fmtLbl(B.fmt)) + ' · ' : ''}${E(tr('lgTurn', tn))}</small>${wc ? '' : '</span>'}</h3>${wc}</div></div>${window.ASK ? ASK.btn() : ''}<button data-q="sheet:menu" aria-label="${E(tr('hwMore'))}">☰</button></div>
${B.pvp ? window.NET.bar() : ''}<div class="ff">${scnH()}${fieldH()}<div>${leftH()}${rowF(1)}${sideFH(1)}${ILW}</div>${msgH()}<div>${rowF(0)}${d ? `<p class="fdng">⚠️ ${E(LP(HP0.n))}: ${E(tr('hwDng'))}</p>` : ''}${sideFH(0)}</div></div>
<div class="fc"${VIEW || (BUSY && !NEED) ? ` style="min-height:${FCH || Math.round(innerHeight * .42)}px"` : ''}>${c}</div></div>${sheetH()}</section>`;
}
function fmtSetH() {
  const af = autoFmt(), cur = simFmt(), b = X.BOSS[OPP], tagF = b && X.fmtOf ? X.fmtOf(b.tag) : '';
  const MI0 = multiI(), note = cur !== 's' && cur !== af ? tr('sFmtOwn') : cur === 'm' && MI0 && MI0.partner ? tr('sMultiP', X.LTN ? X.LTN(MI0.partner.n) : MI0.partner.n, MI0.fn.join(' + ')) : tagF === 'm' && cur === 'd' ? (MI0 ? tr('sMultiS', MI0.fn.join(' + ')) : tr('sMultiN')) : tagF && cur === af ? tr('sFmtThis', X.FMT(b.tag)) : '';
  const MI = multiI(), FL = (MI && MI.partner ? ['m'] : []).concat(RU.fmts || ['s', 'd', 't', 'r']); if (FL.length < 2) return '';
  return `<p class="mu sm"><b>${E(tr('fmtL'))}</b></p><div class="tb sfmt">${FL.map(f => `<button data-q="sfmt:${f}" class="${cur === f ? 'on' : ''}" aria-pressed="${cur === f}">${E(fmtLbl(f))}</button>`).join('')}</div>${note ? `<p class="mu sm">${E(note)}</p>` : ''}`;
}
/* a game pack with its own opponents and team preview (Pokémon Champions): X.oppH draws the format and opponent choice,
   X.pickH which of your six you bring; the lead choice, the matchup preview and the start buttons are the simulator's own */
function setupC() {
  const sets = teamSets(), f = simFmt();
  const lead = f !== 's' ? leadChipsH(sets) + (LAUTO2 && LAUTO2.key === teamKey() ? leadH2(LAUTO2, sets) : '')
    : `<div class="sg"><label><b>${E(tr('sLead'))}</b><select id="sld"${PROG ? ' disabled' : ''}>${sets.map((v, i) => `<option value="${i}"${i == LEAD ? ' selected' : ''}>${E(LP(v.m.n))}</option>`).join('')}</select></label></div>${LAUTO && LAUTO.key === teamKey() && LAUTO.k >= 0 ? leadH(LAUTO, sets) : ''}`;
  return `${pvBtn()}<section class="c"><h3>${E(tr('sT'))}</h3>${X.oppH()}${X.pickH()}${sets.length ? lead + (PROG ? '' : wiSetupH()) : ''}
<div class="bar"><button class="on" data-q="start"${PROG || !sets.length ? ' disabled' : ''}>${E(tr('sStart'))}</button><button data-q="auto"${PROG || !sets.length ? ' disabled' : ''}>${E(tr('sAuto100'))}</button></div>
${PROG ? `<p class="mu" role="status">${E(PROG)}</p>` : ''}</section>`;
}
/* the team has to fit the opponent's place in the game: a team built for the first fight is no use against the Champion (and the other way round).
   Without a save, a box or picks of your own a new one is built right away; your own team stays, with a button to get one.
   TEAM.st: the stage it was built for, TEAM.own: picks of your own in it, TEAM.fit: built here, TEAM0: the last one from the team builder */
let TEAM0 = null, FITK = '';
const stgOf = bi => { const b = X.BOSS[bi]; return b ? b.st : null; }, fitCan = () => !X.oppH && OPP >= 0 && !!X.BOSS[OPP];
const fitOwn = () => X.real().length > 0 || X.boxN() >= 3 || !!(TEAM && TEAM.own);
const fitOff = () => { if (!fitCan() || SRC === 'opt') return 0; const n = stgOf(OPP), h = SRC === 'real' ? X.st() : TEAM ? TEAM.st : null; return h == null ? 1 : n === h ? 0 : n > h ? 1 : -1; };
async function fitTeam() {
  const bi = OPP, vi = VAR, cap = X.capFor(bi), t = testedFor(bi, vi); let q = null;
  try { q = t ? {sets:t.sets, lead:t.lead} : await quick(X.availPool(bi), bi, vi, cap); } catch (e) { console.warn(e); } if (!q || !q.sets.length) return 0;
  bgEdit(() => { if (OPP !== bi || VAR !== vi || B && !B.quiet || SRC === 'opt' && OPT && OPT.ag) return; TEAM = {all:q.sets.map(v => { const c = Object.assign({}, v); delete c.lv; return c; }), PL:cap, bi, lead:q.lead, st:stgOf(bi), fit:1}; SRC = 'gen'; LVL = cap; LEAD = q.lead; RES = null; });
  return 1;
}
/* before the setup screen is drawn: the right team for this opponent */
function fitAuto() {
  if (BG || PROG || BUSY || B && !B.quiet || !fitCan() || fitOwn()) return;
  if (SRC === 'opt' && OPT && stgOf(OPT.opp) !== stgOf(OPP)) SRC = 'gen';
  if (SRC !== 'gen' || !fitOff()) return;
  if (TEAM0 && TEAM0.st === stgOf(OPP)) { TEAM = TEAM0; LVL = Math.max(1, Math.min(100, TEAM.PL)); LEAD = TEAM.lead; return; }
  const k = OPP + ':' + VAR; if (FITK === k) return; FITK = k; fitTeam().then(r => { FITK = ''; if (r) render(); else FITK = k; });
}
function fitH() {
  if (!fitCan()) return ''; const back = TEAM0 && TEAM0.own || X.real().length;
  if (SRC === 'gen' && TEAM && TEAM.fit && !fitOff()) { const t = testedFor(OPP, VAR); return `<div class="adv"><p>🧩 ${E(tr('fitA', LVL))}${t && sameTeam(t.sets, TEAM.all) ? ' 🏆 ' + E(tr('ttWin', Math.round(t.wr * 100))) : ''}</p><div class="bar"><button data-q="fitload">${E(tr('fitE'))}</button>${back ? `<button data-q="fitback">↩ ${E(tr('fitR'))}</button>` : ''}</div></div>`; }
  return fitOff() > 0 && fitOwn() ? `<div class="adv"><p>⚠️ ${E(tr('fitW'))}</p><div class="bar"><button class="on" data-q="fit"${PROG ? ' disabled' : ''}>🧩 ${E(tr('fitB'))}</button></div></div>` : '';
}
function setupH() {
  if (X.oppH) return setupC();
  const opts = (OPP === X.CI && X.BOSS[OPP] ? `<option value="${X.CI}">🧑 ${E(X.BT(X.BOSS[OPP]))}</option>` : '') + document.getElementById('tgt').innerHTML.replace(/^<option value="">[\s\S]*?<\/option>/, '');
  const b = X.BOSS[OPP], sets = teamSets(), real = X.real(), hasReal = real.length > 0;
  const vs = b && b.v.length > 1 ? `<div class="bar">${b.v.map((x, j) => `<button data-q="var:${j}" class="${j == VAR ? 'on' : ''}">${E(X.vLab ? X.vLab(b, j) : X.LV(x[0]))}</button>`).join('')}</div>` : '';
  const src = (hasReal || OPT) ? `<p class="mu sm"><b>${E(tr('sSrc'))}</b></p><div class="tb">${TEAM ? `<button data-q="src:gen" class="${SRC === 'gen' ? 'on' : ''}">${E(tr('sSrcGen'))}</button>` : ''}${hasReal ? `<button data-q="src:real" class="${SRC === 'real' ? 'on' : ''}">${E(tr('sSrcReal'))}</button>` : ''}${OPT ? `<button data-q="src:opt" class="${SRC === 'opt' ? 'on' : ''}">${E(tr('sSrcOpt'))}</button>` : ''}</div>` : '';
  const lead = sets.map((v, i) => `<option value="${i}"${i == LEAD ? ' selected' : ''}>${E(LP(v.m.n))}${v.lv && SRC !== 'gen' ? ' · ' + E(tr('srcLv', v.lv)) : ''}${SRC === 'gen' && TEAM && i === TEAM.lead ? ' ★' : ''}${SRC === 'opt' && OPT && i === OPT.lead ? ' ★' : ''}</option>`).join('');
  const mega = sets.some(v => X.MS[v.m.k]);
  const diff = SRC === 'gen' && TEAM && TEAM.bi >= 0 && TEAM.bi !== OPP && !fitOff();
  const lvBox = SRC === 'gen' ? `<label><b>${E(tr('sLv'))}</b><input id="slv" type="number" min="1" max="100" inputmode="numeric" value="${LVL}"></label>` : `<p class="mu sm">${E(tr('sLvReal'))}</p>`;
  const bn = X.boxN();
  if (GNT && !gntOn()) GNT = null;
  return `${gntSetH()}${pvBtn()}<section class="c"><h3>${E(tr('sT'))}</h3><p${SRC === 'opt' && OPT && OPT.ag && OPT.opp === OPP ? `>🔁 <b>${E(tr('hyRs'))}</b>` : ` class="mu">${E(tr('sIntro'))}`}</p>
<label for="sbo"><b>${E(tr('sOpp'))}</b></label><div class="oprw">${X.trPicH && X.BOSS[OPP] ? X.trPicH(X.BOSS[OPP].p) : ''}<select id="sbo">${opts}</select></div>${vs}${fitH()}${fmtSetH()}${src}
${simFmt() !== 's' ? `<div class="sg">${lvBox}</div>${leadChipsH(sets)}${LAUTO2 && LAUTO2.key === teamKey() ? leadH2(LAUTO2, sets) : ''}` : `<div class="sg">${lvBox}<label><b>${E(tr('sLead'))}</b><select id="sld"${PROG ? ' disabled' : ''}>${lead}</select></label></div>${SRC !== 'gen' && LAUTO && LAUTO.key === teamKey() && LAUTO.k >= 0 ? leadH(LAUTO, sets) : ''}`}${PROG ? '' : wiSetupH()}
<label class="chk"><input type="checkbox" id="spp"${PPMAX ? ' checked' : ''}> ${E(tr('sPPMax', LI('PP Max')))}</label>
${ttSetupH(sets)}${SRC !== 'real' && X.avWarn ? X.avWarn(sets.map(v => v.m), OPP) : ''}${diff ? `<p class="mu sm">${E(tr('sDiff'))}</p>` : ''}<p class="mu sm">${GN < 7 ? E(tr(GN === 1 ? 'crOld1' : 'crOld', CRIT_TABLE[0], nf(GN < 6 ? 2 : 1.5))) : E(tr('sCritInfo', LI('Scope Lens'), LI('Razor Claw'), LA('Super Luck'), LM('Focus Energy')))}</p>${mega ? `<p class="mu sm">${E(tr('sMega'))}</p>` : ''}
<div class="bar"><button class="on" data-q="start"${PROG || !sets.length ? ' disabled' : ''}>${E(tr('sStart'))}</button><button data-q="auto"${PROG || !sets.length ? ' disabled' : ''}>${E(tr('sAuto100'))}</button></div>
${wsH(sets)}<h3 class="oph">${E(tr('opT'))}</h3>${styH()}<p class="mu sm">${E(tr('opP'))}</p>${X.hasMine() ? `<label class="chk"><input type="checkbox" id="sopr"${OPREAL ? ' checked' : ''}> ${E(tr('opReal'))}</label>` : ''}
${bn >= 3 ? `<div class="bar"><button data-q="opt"${PROG ? ' disabled' : ''}>🏆 ${E(tr('opBtn', bn))}</button></div>` : ''}${bn < 3 || stgOf(OPP) > X.st() ? `<div class="bar"><button data-q="optall"${PROG ? ' disabled' : ''}>🏆 ${E(tr('fitL'))}</button></div>` : ''}
${PROG ? `<p class="mu" role="status">${E(PROG)}</p>` : ''}</section>`;
}
/* ---------- a whole place: all its trainers one after the other without healing (World tab) ---------- */
/* {t: the place, L: [{t trainer, v team}], mk(i): makes trainer i the opponent, i, c: per team slot {h share of HP, s, sT, pp, it used up}, key: the team, ld: who goes first, healed} */
let GNT = null;
const gntKey = () => SRC + '|' + teamSets().map(v => v.m.k + ':' + (v.lv || LVL)).join(','), gntOn = () => !!(GNT && OPP === X.CI && X.BOSS[OPP] && X.BOSS[OPP].src === GNT.L[GNT.i].t && (!GNT.i || GNT.key === gntKey()));
const gntN = x => X.BT({bc:x.t.c, bn:x.t.n, title:x.t.c === 'Pokémon Trainer' ? x.t.n : x.t.c + ' ' + x.t.n, cust:1});
/* how everyone comes out of this battle */
function gntCarry() {
  const used = new Set(B.log.filter(e => (e[1] === 'lgBerry' || e[1] === 'lgSash') && e[2] && e[2][0] && e[2][0].s === 0).map(e => e[2][0].n)), c = {};
  for (const m of B.sides[0].mons) if (m.si != null && !m.ally) c[m.si] = {h:m.hp <= 0 ? 0 : m.hp / m.max, s:m.hp <= 0 || m.ab === 'naturalcure' ? '' : m.s, sT:m.sT, pp:m.pp0 || m.pp.slice(), it:(GNT.c && GNT.c[m.si] || {}).it || (m.it0 && !m.it && used.has(m.n)) ? 1 : 0};
  return c;
}
const gntBar = (c, i, v, on, tap) => { const h = c ? c.h : 1, p = Math.round(h * 100); return `<button type="button" class="gnm${on ? ' on' : ''}"${tap && h > 0 ? ` data-q="gnld:${i}"` : ' disabled'} aria-pressed="${!!on}">${X.spr(v.m.k, v.sh, LP(v.m.n))}<span><b>${E(LP(v.m.n))}</b><i class="gnb"><i style="width:${p}%;background:${p > 50 ? '#2e9e5b' : p > 20 ? '#d9a200' : '#c0392b'}"></i></i><small>${h > 0 ? nf(p) + '%' : '✖'}${c && c.s ? ' · ' + E(stTxt(c.s)) : ''}</small></span></button>`; };
function gntSetH() {
  if (!gntOn() || GNT.i) return ''; const n = GNT.L.length;
  return `<section class="c gnt"><h3>🏃 ${E(tr('gnT', GNT.t, n))}</h3><p>${E(tr('gnP'))}</p><p class="mu sm">${GNT.L.map((x, i) => `${i + 1}. ${E(gntN(x))}`).join(' · ')}</p><div class="bar"><button class="on" data-q="start"${PROG || !teamSets().length ? ' disabled' : ''}>▶ ${E(tr('gnGo'))}</button><button data-q="gnx">${E(tr('gnX'))}</button></div></section>`;
}
function gntOverH() {
  const n = GNT.L.length, i = GNT.i, last = i + 1 >= n, sets = teamSets(), c = gntCarry(), left = sets.filter((v, k) => c[k] && c[k].h > 0).length, heal = GNT.nh ? ' ' + tr(GNT.nh === 1 ? 'gnHn1' : 'gnHn', GNT.nh) : '';
  const h = `<div class="res ${B.win ? 'w' : 'l'}"><b>${E(tr(!B.win ? 'gnLose' : last ? 'gnWin' : 'gnOf', nf(i + 1), nf(n)))}</b> ${E(tr('gnLeft', nf(left), nf(sets.length)) + heal)}</div>`;
  let rv; const team = `<div class="gnl">${sets.map((v, k) => gntBar(GNT.hl ? null : c[k], k, v, B.win && !last && k === gntLead(c), B.win && !last)).join('')}</div>`; rv = B.review ? `<button data-q="rvgo">📋 ${E(tr('sRvGo'))}</button>` : ''; rv += fbBtn();
  if (!B.win || last) return `${h}${team}<div class="bar"><button class="on" data-q="gnre">↻ ${E(tr('gnRe'))}</button>${rv}<button data-q="gnx">${E(tr('gnX'))}</button></div>`;
  return `${h}<p class="sm"><b>${E(tr('gnLd'))}</b></p>${team}<div class="bar"><button class="on" data-q="gnn">▶ ${E(tr('gnN', gntN(GNT.L[i + 1])))}</button>${GNT.hl ? '' : `<button data-q="gnh">🏥 ${E(tr('gnH'))}</button>`}${rv}<button data-q="gnx">${E(tr('gnX'))}</button></div>`;
}
/* who goes first: your pick, else the one from last time while it stands with some HP, else the healthiest */
function gntLead(c) { const ok = k => GNT.hl || c[k] && c[k].h > 0, n = teamSets().length; if (GNT.ld != null && ok(GNT.ld)) return GNT.ld; if (ok(LEAD) && (GNT.hl || c[LEAD].h > .4)) return LEAD; return range(n).sort((a, b) => (c[b] ? c[b].h : 0) - (c[a] ? c[a].h : 0))[0]; }
function gntStart(i, c) {
  GNT.i = i; GNT.c = c; GNT.key = gntKey(); GNT.ld = null; if (!i) GNT.nh = 0; const lv = LVL; GNT.mk(i); OPP = X.CI; VAR = X.BV[OPP] || 0; SFMT = ''; LVL = lv; leadIx(LEAD); GNT.hl = 0;
  RES = null; NEED = null; VIEW = null; SKIP = 0; PSEL = null; RSEL = null; NX = null; SHEET = ''; run(newBattle(0, 0)).then(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); });
}
/* ---------- after a battle: test every lead with the AI playing both sides; build a stronger team from what happened ---------- */
let NX = null;
const nxKey = () => teamSets().map(v => v.m.k).join(',') + '|' + OPP + '|' + VAR + '|' + LVL;
/* the foes that hurt you most in this battle count more when picking a new team */
/* battle memory: every battle you finish against this boss counts, also on later visits (saved on this device): knock-outs and sweeps
   per foe weight the team builder, and the real record per team is shown after a battle. Reset when the boss's team changes. */
const NXH = new Map();
function nxMem() {
  const hk = OPP + ':' + VAR, fk = X.bossFoes(OPP, VAR).filter(f => f.m).map(f => f.m.n).join(',');
  let h = NXH.get(hk);
  if (!h) { h = X.LS.g('nxm:' + hk, null); if (!h || h.f !== fk) h = {f:fk, n:0, w:0, ko:{}, sw:{}, t:{}}; NXH.set(hk, h); }
  return h;
}
const nxSave = () => X.LS.s('nxm:' + OPP + ':' + VAR, nxMem());
function nxWeights(b) {
  const foes = X.bossFoes(OPP, VAR).filter(f => f.m), h = nxMem();
  if (b && b.over && !b.nxSeen) { b.nxSeen = 1; h.n++; if (b.win) h.w++;
    for (const f of foes) { const n = f.m.n; h.ko[n] = (h.ko[n] || 0) + (b.koBy['1:' + n] || 0) + (LP(n) !== n ? b.koBy['1:' + LP(n)] || 0 : 0); if (b.sweep && b.sweep[n]) h.sw[n] = (h.sw[n] || 0) + 1; }
    const tk = teamSets().map(v => v.m.k).join(','), r = h.t[tk] || [0, 0, 0]; r[0] += b.win ? 1 : 0; r[1]++; r[2] = Date.now(); h.t[tk] = r;
    const ks = Object.keys(h.t); if (ks.length > 12) { ks.sort((x, y) => h.t[x][2] - h.t[y][2]); delete h.t[ks[0]]; }
    nxSave(); }
  const N = Math.max(1, h.n); return foes.map(f => 1 + .75 * (h.ko[f.m.n] || 0) / N + .5 * (h.sw[f.m.n] || 0) / N);
}
const nxBattles = () => nxMem().n;
/* what the memory says, in one line: battles and wins, the foes that knock out the most, this team's own record */
function nxMemH() {
  const h = nxMem(); if (h.n < 2) return '';
  const top = Object.entries(h.ko).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, v]) => `${LP(n)} (${(v / h.n).toFixed(1)})`);
  const r = h.t[teamSets().map(v => v.m.k).join(',')];
  return `<p class="sm">📒 ${E(tr('ntMem', h.n, h.w))}${top.length ? ' ' + E(tr('ntMemKO', top.join(', '))) : ''}${r && r[1] > 1 ? ' ' + E(tr('ntMemT', r[0], r[1])) : ''} <button class="lnk" data-q="nxforget">${E(tr('ntForget'))}</button></p>`;
}
async function nxRun() {
  const sets = teamSets(), keepB = B, key = nxKey(); if (!sets.length) return;
  NX = {b:keepB, key, busy:1, i:0, n:sets.length, L:[], won:!!(keepB && keepB.win), lead:simFmt() !== 's' ? curLead(sets)[0] : Math.min(LEAD, sets.length - 1), W:nxWeights(keepB)}; render();
  for (let k = 0; k < sets.length; k++) {
    let x = {w:0, s:0, ef:0}; try { x = await evalTeam(sets, k, 40, 4242, 2); } catch (e) { console.warn(e); }
    if (!NX || NX.key !== key) return; NX.L.push(Object.assign({k}, x)); NX.i = k + 1; render(); await new Promise(r => setTimeout(r, 0));
    if (B !== keepB) { if (NX && NX.b === keepB) NX.busy = 0; return; }
  }
  NX.busy = 0; render();
}
async function nxOpt() {
  if (!NX || NX.obusy) return; const keepB = B, cur = teamSets(), lvl = X.capFor(OPP); let stopped = false;
  let pool = []; try { if (X.real().length) pool = X.pool(OPP, true); else if (X.boxN() >= 6) pool = X.pool(OPP, false); if (pool.length < 6 || X.st && !X.real().length && stgOf(OPP) > X.st()) pool = X.availPool(OPP); } catch (e) { console.warn(e); }
  for (const v of cur) if (!pool.some(x => x.m.k === v.m.k)) pool.push(v);
  const start = cur.map(v => pool.findIndex(x => x.m.k === v.m.k));
  NX.obusy = 1; NX.op = [0, 1]; render();
  try {
    const r = await optimize(pool, lvl, (a, b) => { if (NX) NX.op = [a, b]; const el = document.getElementById('nxp'); if (el) el.textContent = tr('ntBuilding', Math.round(a / b * 100)); }, NX.W, 12, start, {N:16, passes:2, stop:() => (stopped = stopped || B !== keepB)});
    /* the builder keeps the luckiest of many short tests, so its number runs high: check the new team and yours again on the same fresh battles */
    if (r && NX && !stopped) {
      if (NX) NX.op = [1, 1]; const VN = 100, vs = 31337, bl = NX.best ? NX.best.k : 0;
      let nw = r.wr, cw = NX.best ? NX.best.w : 0;
      const x = await evalTeam(r.sets, r.ix || r.lead, VN, vs, 2); nw = x.w; cw = await evalTeam(cur, bl, VN, vs); stopped = stopped || B !== keepB;
      if (!stopped) { r.wr = nw; r.ef = x.ef; r.tn = x.tn; r.h = x.w ? x.h / x.w : 0; r.cw = cw; r.vn = VN; NX.opt = Object.assign(r, {opp:OPP, vr:VAR}); OPT = Object.assign({}, r, {opp:OPP, vr:VAR, base:cw}); }
    }
  } catch (e) { console.warn(e); } finally { if (NX) NX.obusy = 0; }
  if (stopped) return;
  render(); const x = document.getElementById('nxo'); if (x) x.scrollIntoView({block:'center', behavior:'smooth'});
}
/* no mistakes but lost: what the lead test (below) says to change */
function cleanLossT() {
  if (!NX || NX.b !== B || NX.busy || !NX.L.length) return tr('rvCleanW');
  const sets = teamSets(), L = NX.L.slice().sort((a, b) => b.s - a.s), best = L[0], cur = NX.L.find(x => x.k === NX.lead) || best, pc = w => Math.round(w * 100), nm = k => sets[k] ? LP(sets[k].m.n) : '?';
  if (best.w < .5) return tr('rvCleanT', pc(best.w));
  if (best.k !== cur.k && best.w >= cur.w + .1) return tr('rvCleanLd', nm(best.k), pc(best.w), nm(cur.k), pc(cur.w));
  return tr('rvCleanLk', pc(best.w), nm(best.k));
}
function nextH() {
  if (!B || !B.over || VIEW || REPLAY || RW) return '';
  if (!NX || NX.b !== B) { if (!PROG) setTimeout(() => { if (B && B.over && (!NX || NX.b !== B)) nxRun(); }, 0); return `<section class="c ntry"><h3>🧪 ${E(tr('ntT'))}</h3><p class="mu sm" role="status">${E(tr('ntTest', 0, teamSets().length))}</p></section>`; }
  const sets = teamSets(), pc = w => Math.round(w * 100);
  if (NX.busy) return `<section class="c ntry"><h3>🧪 ${E(tr('ntT'))}</h3><p class="mu sm" role="status">${E(tr('ntTest', NX.i, NX.n))}</p></section>`;
  const L = NX.L.slice().sort((a, b) => b.s - a.s), best = L[0], cur = NX.L.find(x => x.k === NX.lead) || best; NX.best = best;
  const nm = k => sets[k] ? LP(sets[k].m.n) : '?';
  let h = nxMemH() + `<p>${E(tr('ntCur', nm(cur.k), pc(cur.w)))}</p><div class="tb ntl">${L.map(x => `<span class="pill${x === best ? ' on' : ''}">${x === best ? '★ ' : ''}${E(nm(x.k))} ${pc(x.w)}%</span>`).join('')}</div>`;
  /* a lead that is down at once is worth changing too, if another wins as often */
  const thrown = best.k !== cur.k && cur.ef - best.ef >= .4 && best.w >= cur.w - .05, better = best.k !== cur.k && (best.w >= cur.w + .1 || thrown);
  if (thrown) h += `<p>⚠️ ${E(tr('ldEf', nm(cur.k), pc(cur.ef) + '%'))}</p>`;
  if (better) h += `<p>👉 ${E(tr('ntLead', nm(best.k), pc(best.w)))}</p><div class="bar"><button class="on" data-q="nxlead:${best.k}">↩ ${E(tr('ntAgain', nm(best.k)))}</button></div>`;
  if (best.w < .5) h += `<p>${E(tr(NX.won ? 'ntLuck' : 'ntWeak', pc(best.w)))}</p>`;
  else if (!better) h += `<p>${E(tr(NX.won ? 'ntGood' : 'ntOk', nm(best.k), pc(best.w)))}</p>`;
  /* B: a fight-again button with the best lead even when it is only a little better (or the same lead) */
  if (!better) h += `<div class="bar"><button data-q="nxlead:${best.k}">↩ ${E(tr('ntAgain', nm(best.k)))}</button></div>`;
  const tt = testedFor(OPP, VAR);
  if (tt && tt.wr >= best.w + .1 && !sameTeam(tt.sets, sets)) h += `<div class="nto"><p><b>🏆 ${E(tr('ttBetter', pc(tt.wr), pc(best.w)))}</b></p><div class="tb">${tt.sets.map((v, i) => `<span class="pill">${i === tt.lead ? '★ ' : ''}${E(LP(v.m.n))}</span>`).join('')}</div><div class="bar"><button class="on" data-q="ttuse">${E(tr('opUse'))}</button><button data-q="ttload">${E(tr('opLoad'))}</button></div><p class="mu sm">${E(tr('ttNote', tt.n || 1000))}</p></div>`;
  if ((best.w < .5 || (!NX.won && best.w < .85)) && !NX.opt && !NX.obusy && !NX.auto && !(tt && tt.wr >= .7 && tt.wr >= best.w + .1)) { NX.auto = 1; setTimeout(() => { if (NX && NX.b === B && !NX.opt && !NX.obusy) nxOpt(); }, 0); }
  /* the builder is always there (again after a new battle: it learns from every battle against this boss so far) */
  if (NX.obusy) h += `<p class="mu sm" role="status" id="nxp">${E(tr('ntBuilding', NX.op ? Math.round(NX.op[0] / NX.op[1] * 100) : 0))}</p>`;
  else if (!NX.opt) h += `${styH()}<div class="bar"><button class="${best.w < .5 ? 'on' : ''}" data-q="nxopt">🧪 ${E(tr('ntBuild'))}</button></div><p class="mu sm">${E(tr('ntBuildP'))}${nxBattles() > 1 ? ' ' + E(tr('ntBuildN', nxBattles())) : ''}</p>`;
  if (NX.opt) { const o = NX.opt, cw = o.cw != null ? o.cw : best.w, gain = o.wr - cw;
    h += `<div id="nxo" class="nto"><p><b>${E(tr(gain > .05 ? 'ntNew' : 'ntSame', pc(o.wr), pc(cw)))}</b></p>${o.vn ? `<p class="mu sm">${E(tr('ntVal', o.vn))}</p>` : ''}<div class="tb">${o.sets.map((v, i) => `<span class="pill">${optLd(o).includes(i) ? '★ ' : ''}${E(LP(v.m.n))}</span>`).join('')}</div>${optLdH(o)}${gain > .05 ? `<div class="bar"><button class="on" data-q="optfight">⚔️ ${E(tr('ntFight', LP(o.sets[o.lead].m.n)))}</button><button data-q="optload">${E(tr('opLoad'))}</button></div>` : `<div class="bar"><button data-q="optfight">⚔️ ${E(tr('ntTry'))}</button><button data-q="optload">${E(tr('opLoad'))}</button><button data-q="nxopt2">🔄 ${E(tr('ntBuild'))}</button></div>`}</div>`; }
  return `<section class="c ntry"><h3>🧪 ${E(tr('ntT'))}</h3>${h}<p class="mu sm">${E(tr('ntNote'))}</p></section>`;
}
const optLd = o => o.ix || [o.lead], optLdH = o => `<p class="mu sm">${E(tr('opLead', optLd(o).map(i => LP(o.sets[i].m.n)).join(' + ')))}${o.ef != null ? ' ' + E(tr(o.ef < .3 ? 'ldStay' : 'ldTrade', Math.round((1 - o.ef) * 100) + '%')) : ''}${styRes(o)}</p>${o.no ? `<p class="mu sm">🛡️ ${E(tr('styNo'))}</p>` : ''}`;
/* the switch: safe or risky. It shows where a team is suggested; a tap sorts or tests again */
const styH = () => { const s = X.LS.g('tsty', 'safe') === 'fast' ? 'fast' : 'safe'; return `<div class="sty" role="group" aria-label="${E(tr('styT'))}"><b>${E(tr('styT'))}</b><div class="tb">${[['safe', '🛡️', 'stySafe'], ['fast', '⚡', 'styFast']].map(([k, ic, t]) => `<button type="button" data-sty="${k}" class="${s === k ? 'on' : ''}" aria-pressed="${s === k}">${ic} ${E(tr(t))} <small>${E(tr(t + 'P'))}</small></button>`).join('')}</div></div>`; };
const styRes = o => (o.same ? ' ' + E(tr('stySame')) : '') + (o.tn ? ' ' + E(tr('styRes', nf(Math.round(o.tn)), Math.round((o.h || 0) * 100) + '%')) : '');
function stySet(s) {
  if (PROG || (NX && NX.obusy)) return; X.LS.s('tsty', s === 'fast' ? 'fast' : 'safe'); if (OPT && !OPT.tested && OPT.sty && OPT.sty !== s && SRC !== 'opt') OPT = null;
  if (NX) { NX.L.forEach(x => { x.s = teamSc(x); }); NX.opt = null; } LAUTO = null; LAUTO2 = null; WSO = null; render(); if (X.styCh) X.styCh();
}
if (!WORKER) document.addEventListener('pointerdown', e => { const r = e.target.closest && e.target.closest('[data-wct]'); if (!r) return; const p = r.closest('.wcc').querySelector('p'); if (p) p.textContent = r.dataset.wct; r.parentNode.querySelectorAll('rect.on').forEach(x => x.classList.remove('on')); r.classList.add('on'); });
if (!WORKER) document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sty]'); if (b) stySet(b.dataset.sty); });
function optH() {
  if (OPT && OPT.ag) return '';
  const o = OPT; if (!o) return '';
  return `<section class="c" id="sopt"><h3>🏆 ${E(tr(o.all ? 'opResT2' : 'opResT'))}</h3><p><b>${E(tr('opRes', X.BT(X.BOSS[o.opp]), Math.round(o.wr * 100)))}</b></p>${o.base != null ? `<p>${E(tr('opBase', Math.round(o.base * 100)))}</p>` : ''}<div class="tb">${o.sets.map((v, i) => `<span class="pill">${optLd(o).includes(i) ? '★ ' : ''}${E(LP(v.m.n))}${v.real ? ' · ' + E(tr('srcLv', v.lv)) : ''}</span>`).join('')}</div>${optLdH(o)}<div class="bar"><button class="on" data-q="optuse">${E(tr('opUse'))}</button><button data-q="optload">${E(tr('opLoad'))}</button></div><p class="mu sm">${E(tr('opNote'))}</p></section>`;
}
function resH() {
  const r = RES, th = Object.entries(r.fb).filter(([k]) => k !== '?').sort((a, b) => b[1] - a[1])[0];
  return `<section class="c" id="sres"><h3>${E(tr('sResT'))}</h3><p><b>${E(tr('sRes', r.w, r.n, Math.round(r.w / r.n * 100)))}</b></p>${r.w ? `<p>${E(tr('sLeft', nf(Math.round(r.left / r.w * 10) / 10)))}</p>` : ''}${th ? `<p>${E(tr('sThreat', LP(th[0]), nf(Math.round(th[1] / r.n * 10) / 10)))}</p>` : ''}<p class="mu sm">${E(tr('sAutoNote'))}</p></section>`;
}
/* drawing never rolls the battle's dice (hints and what-ifs use their own), so a battle can be rebuilt exactly */
/* Engine coach: the simulator explains matchups itself, so it is unlimited, instant, offline and exact (no AI service).
   For every foe: which of your Pokémon beats it one-on-one (from full HP: hits it needs vs hits it survives, who moves first),
   or, if none does, the attack types that hit it super effectively. Shown on the setup screen and in the battle review. */
const CCH = new Map(); let CCHB = '';
function cchCalc() {
  const me = B.sides[0].mons, op = B.sides[1].mons, rows = [];
  const best = (A, D) => { let b = null; for (const mv of A.mv) { if (!mv.c) continue; const e = est(A, D, mv), v = e.avg * e.acc; if (!b || v > b.v) b = {mv, e, v}; } return b && b.e.min > 0 ? b : null; };
  const foes = X.bossFoes(OPP, VAR).filter(f => f.m);
  /* the foe's own stat-boosting move (Swords Dance, Dragon Dance, Quiver Dance...) that raises Attack, Sp. Atk or Speed */
  const boostMv = D => D.mv.find(mv => { if (mv.c) return false; const f = fx(mv); return f[11] && f[10].some(x => x[1] > 0 && (x[0] === 1 || x[0] === 3 || x[0] === 5)); });
  const wins = (need, live, first) => need < live || (need === live && first);
  for (const D of op) {
    let top = null; const wn = [];
    for (const A of me) {
      const o = best(A, D), d = best(D, A); if (!o) continue;
      const need = Math.ceil(D.max / o.e.min), live = d ? Math.ceil(A.max / d.e.max) : 99, first = faster(A, D);
      const v = live - need + (first ? .5 : 0); if (need > 4) continue;
      if (wins(need, live, first)) wn.push(A.n);
      /* sw: still wins after taking one hit on the way in */
      if (!top || v > top.v) top = {v, A, o, first, win:wins(need, live, first), need, sw:wins(need, live - 1, first)};
    }
    /* su: the foe's boosting move that turns the matchup around (it boosts once while taking a hit, then fights boosted) */
    let su = null;
    if (top && top.win && top.need > 1) { const bm = boostMv(D); if (bm) { const keep = D.b.slice(); for (const [i, c] of fx(bm)[10]) if (c > 0) D.b[i] = Math.min(6, D.b[i] + c);
      const d2 = best(D, top.A), live2 = d2 ? Math.ceil(top.A.max / d2.e.max) : 99; if (!wins(top.need - 1, live2, faster(top.A, D))) su = bm.n; D.b.splice(0, D.b.length, ...keep); } }
    let types = [];
    if (!top || !top.win) { for (let t = 0; t < X.TY.length; t++) if (X.dm(t, D.t, D.abN) >= 2) types.push(LT(X.TY[t])); }
    rows.push({D:D.n, fi:foes.findIndex(f => f.m.k === D.m.k), top:top && top.win ? {A:top.A.n, mv:top.o.mv.n, lo:Math.round(top.o.e.min / D.max * 100), hi:Math.round(top.o.e.max / D.max * 100), first:top.first, need:top.need, sw:top.sw, su} : null, types, wn});
  }
  return rows;
}
async function cchGet(key) {
  if (CCH.has(key) || CCHB === key) return; CCHB = key;
  await loadFx(); if (teamKey() !== key) { CCHB = ''; return; }
  const keepB = B, keepR = RNG; let rows = null;
  try { newBattleS(1, 1); RNG = Math.random; B.wx = ''; B.tr = 0; for (const sd of B.sides) for (const m of sd.mons) { m.b.fill(0); m.hp = m.max; } rows = cchCalc(); } catch (e) { console.warn(e); } finally { B = keepB; RNG = keepR; CCHB = ''; }
  if (rows) { CCH.set(key, rows); if (CCH.size > 30) CCH.delete(CCH.keys().next().value); render(); }
}
function cchH(koBy) {
  const key = teamKey(); if (!teamSets().length) return '';
  const rows = CCH.get(key); if (!rows) { setTimeout(() => cchGet(key), 0); return ''; }
  const L = x => LM ? LM(x) : x, won = rows.filter(r => r.top).length;
  const row = r => r.top ? tr('cchBeat', LP(r.D), LP(r.top.A), L(r.top.mv), r.top.lo, r.top.hi, tr(r.top.need === 1 ? 'cchOHKO' : 'cchNHits', r.top.need), tr(r.top.first ? 'cchFirst' : 'cchSecond')) + (r.top.sw != null ? ' ' + tr(r.top.sw ? 'cchSwY' : 'cchSwN') : '') + (r.top.su ? ' ⚡ ' + tr('cchSU', LP(r.D), L(r.top.su), LP(r.top.A)) : '') : tr('cchNone', LP(r.D), r.types.join(', ') || '—');
  /* on the setup screen a ⚠️ foe gets a button: build a team that counts that foe three times */
  const fb = r => !koBy && !r.top && r.fi >= 0 && X.availPool ? ` <button class="sm" data-q="cchopt:${r.fi}"${PROG ? ' disabled' : ''}>🛠 ${E(tr('cchOpt'))}</button>` : '';
  let h = '';
  if (koBy) { const k = Object.entries(koBy).filter(([x]) => x[0] === '1').sort((a, b) => b[1] - a[1])[0]; if (k && k[1] >= 2) { const n = k[0].slice(2), r = rows.find(x => x.D === n || LP(x.D) === LP(n)); h += `<p>${E(tr('cchKO', LP(n), k[1]))}${r ? ' ' + E(row(r)) : ''}</p>`; } }
  /* a Pokémon that is the only answer to two or more foes: if it falls, the team usually does too */
  const only = new Map(); for (const r of rows) if (r.wn && r.wn.length === 1) only.set(r.wn[0], (only.get(r.wn[0]) || []).concat(r.D));
  for (const [m, fs] of only) if (fs.length >= 2) h += `<p class="cchx">⚠️ ${E(tr('cchOnly', LP(m), fs.map(LP).join(', ')))}</p>`;
  h += `<p class="sm">${E(tr('cchSum', won, rows.length))}</p><ul class="rvl">${rows.map(r => `<li${r.top ? '' : ' class="cchx"'}>${r.top ? '✅' : '⚠️'} ${E(row(r))}${fb(r)}</li>`).join('')}</ul>`;
  return h;
}
const cchSetupH = () => { const h = cchH(null); return h ? `<section class="c cch"><h3>🧠 ${E(tr('cchT', X.BT(X.BOSS[OPP])))}</h3>${h}<p class="mu sm">${E(tr('cchNote'))}</p>${bugH()}</section>` : ''; };
const cchRevH = () => { const h = cchH(B.koBy || {}); return (h ? `<div class="cch"><h4>🧠 ${E(tr('cchT', X.BT(X.BOSS[B.opp])))}</h4>${h}</div>` : '') + bugH(); };
/* the old AI chat saved an optional Gemini key on the device: remove it */
/* ---------- battles against another person (net.js connects the two phones; Champions and main games: X.pv) ----------
   The phone that opened the room works out the battle. The other one sends its choices and gets the whole battle back after every step, turned round, so that everybody sees their own side as "you".
   No ⭐ hints and no exact numbers here; items and abilities of the other side show up once the battle has shown them. */
let PVP = null; const PVK = 'pvb';
const PN = () => window.NET, pvEnc = v => ({k:v.m.k, mv:v.mv.map(x => x.n), nat:v.nat, ev:v.ev, ab:v.ab.n, i:v.i || '', iv:v.iv || null, sh:v.sh ? 1 : 0, ra:v._real && v._real.ab ? v._real.ab.n : null});
function pvDecT(L) {
  const num = (a, hi) => Array.isArray(a) && a.length === 6 ? a.map(x => Math.max(0, Math.min(hi, Math.round(+x || 0)))) : null, str = x => String(x == null ? '' : x).slice(0, 60);
  return (Array.isArray(L) ? L : []).slice(0, 6).map(v => { const m = v && X.BYK.get(v.k); if (!m) return null; const mv = (Array.isArray(v.mv) ? v.mv : []).slice(0, 4).map(str).filter(n => getMv(n)); if (!mv.length) return null;
    const o = {m, mv:mv.map(n => ({n})), nat:str(v.nat), ev:num(v.ev, 255) || (typeof v.ev === 'string' ? str(v.ev) : [0, 0, 0, 0, 0, 0]), ab:{n:str(v.ab)}, i:str(v.i), sh:v.sh ? 1 : 0}; const iv = num(v.iv, 31); if (iv) o.iv = iv; if (v.ra) o._real = {ab:{n:str(v.ra)}}; return o; }).filter(Boolean);
}
/* a battle as text: objects that point at each other (who hit whom ...) keep doing so */
function pvPack(o) {
  const ix = new Map(), L = [], ref = v => { if (v === undefined) return {u:1}; if (typeof v === 'number' && !isFinite(v)) return {x:String(v)}; if (v === null || typeof v !== 'object') return v;
    if (!ix.has(v)) { const i = L.length; ix.set(v, i); L.push(0); if (Array.isArray(v)) L[i] = v.map(ref); else if (v instanceof Set) L[i] = {s:[...v].map(ref)}; else if (v instanceof Map) L[i] = {p:[...v].map(([a, b]) => [ref(a), ref(b)])}; else { const c = {}; for (const k in v) if (v[k] !== undefined && typeof v[k] !== 'function') c[k] = ref(v[k]); L[i] = {o:c}; } } return {r:ix.get(v)}; };
  ref(o); return L;
}
function pvUnpack(L) {
  const O = L.map(x => Array.isArray(x) ? [] : x.s ? new Set() : x.p ? new Map() : {}), un = v => v && typeof v === 'object' ? v.r != null ? O[v.r] : v.x ? +v.x : undefined : v;
  L.forEach((x, i) => { if (Array.isArray(x)) x.forEach(v => O[i].push(un(v))); else if (x.s) x.s.forEach(v => O[i].add(un(v))); else if (x.p) x.p.forEach(([a, b]) => O[i].set(un(a), un(b))); else for (const k in x.o) O[i][k] = un(x.o[k]); }); return O[0];
}
/* the same battle, seen from the other side */
const pvTok = x => { if (!x || typeof x !== 'object') return x; if (x.m) return Object.assign({}, x, {s:1 - x.s, n:x.q || x.n, q:x.n}); if (x.sd != null) return Object.assign({}, x, {sd:1 - x.sd}); if (x.rs) return Object.assign({}, x, {rs:x.rs.map(pvTok)}); return x; };
const PVL = {lgWin:'lgLose', lgLose:'lgWin', lgSend:'lgGo', lgGo:'lgSend'};
const pvLog = ([t, k, a, v]) => { const w = x => x ? [x[1], x[0]] : x; return [t, PVL[k] || k, a.map(pvTok), v ? Object.assign({}, v, {act:w(v.act), hp:w(v.hp), s:w(v.s), b:w(v.b), v:w(v.v), it:w(v.iq), iq:w(v.it), g:w(v.g), il:w(v.il), a:w(v.a), f:Object.assign({}, v.f, {s:w(v.f.s)})}) : v]; };
function pvFlip(b) {
  b.sides.reverse(); b.sides.forEach((sd, s) => sd.mons.forEach(m => { m.side = s; })); if (b.actor >= 0) b.actor = 1 - b.actor;
  for (const k of ['dmgBy', 'koBy']) { const o = {}; for (const [q, v] of Object.entries(b[k] || {})) o[/^[01]:/.test(q) ? (1 - q[0]) + q.slice(1) : q] = v; b[k] = o; } for (const k in b.luck) b.luck[k].reverse(); return b;
}
/* what the battle has already shown of a foe: item or ability named in a message about it */
const pvSeen = (m, k, n) => { if (!B.pvp) return true; const nm = ilN(m); return LGL().some(e => { const a = e[2]; return a && a.some(x => x && x[k] === n) && a.some(x => x && x.m && x.s === 1 && (x.n === nm || x.n === m.n)); }); };
/* which team goes online in the main games: your own party, the one built for your progress, or (for everyone without a party) the best of the whole game */
let PVSRC = '', PVALL = null;
const pvSrcs = () => [['all', PVALL], ['gen', TEAM && TEAM.all], ['real', X.real()], ['opt', OPT && OPT.sets]].filter(x => x[1] && x[1].length), pvSrc = () => { const L = pvSrcs(); return L.find(x => x[0] === (PVSRC || (X.real().length ? 'real' : 'all'))) || L[0]; };
async function pvAll() {
  if (X.pv.team || PVALL) return; try { await loadFx(); let bi = 0; X.BOSS.forEach((b, i) => { if (X.capFor(i) >= X.capFor(bi)) bi = i; }); const q = await quick(X.availPool(bi), bi, 0, X.capFor(bi)); PVALL = q ? q.sets.slice(0, 6) : []; } catch (e) { console.warn(e); PVALL = []; } if (PVP) render();
}
/* mono-type battles (X.pv.mono = {types(), has(v, y), team(y)}): both teams have one type. The one who opens the room decides that it is one (PVP.mo); for "Find an opponent" they wait in a line of their own.
   PVP.own = the own team (my / gen / real / opt) if it has one type, '' = a strong ready team of type PVP.y (PVMT keeps them). Nobody sees the other team before both have chosen (PVP.mc = my choice is made),
   otherwise the last one would just take the type that beats it. Both phones check the other team (pvFoeT) */
const PVMT = new Map(), pvMx = () => X.pv && X.pv.mono, pvTy = L => { const M = pvMx(); return M && L && L.length ? X.TY.findIndex((n, y) => L.every(v => M.has(v, y))) : -1; };
const pvOwn = () => (X.pv.team ? [['my', X.pv.team()]] : pvSrcs().filter(x => x[0] !== 'all')).map(x => [x[0], x[1].slice(0, 6)]).filter(x => pvTy(x[1]) >= 0);
const pvMT = () => { const L = pvOwn(), o = PVP.own && (L.find(x => x[0] === PVP.own) || L[0]); return o ? o[1] : PVMT.get(PVP.y) || []; };
const pvFoeT = L => { const T = pvDecT(L); return PVP.mo && pvTy(T) < 0 ? [] : T; }, pvRK = () => X.pv.g + (PVP && PVP.mo ? '-m' : '');
const pvMSes = () => { try { sessionStorage.setItem('pvm', JSON.stringify({c:PN().code, mo:PVP.mo ? 1 : 0, mc:PVP.mc ? 1 : 0})); } catch (e) {} };
function pvMoSet(o) {
  const M = pvMx(); if (!M) return; const s = X.LS.g('pvmt', null) || {}, T = M.types(); PVP.mo = 1; if (PVP.y == null) PVP.y = T.includes(s.y) ? s.y : T[Math.floor(Math.random() * T.length)]; if (PVP.own == null) PVP.own = s.own != null ? s.own : (pvOwn()[0] || [''])[0];
  if (o) { Object.assign(PVP, o); X.LS.s('pvmt', {y:PVP.y, own:PVP.own}); } if (!pvOwn().length || !PVP.own) pvMoLoad(PVP.y);
}
function pvMoLoad(y) { if (PVMT.has(y)) return; PVMT.set(y, []); pvMx().team(y).then(L => { PVMT.set(y, (L || []).slice(0, 6)); if (!L || !L.length) throw Error('no team'); }).catch(e => { console.warn(e); setTimeout(() => PVMT.delete(y), 3000); }).then(() => { if (PVP && !(B && B.pvp)) render(); }); }
const pvTeam = () => PVP && PVP.lk && PVP.lk.length && PN().series && (!PVP.mo || PVP.mc) ? PVP.lk : PVP && PVP.mo ? pvMT() : X.pv.team ? X.pv.team() : ((pvSrc() || [])[1] || []).slice(0, 6), pvCap = () => Math.min(pvTeam().length, X.pv.n ? X.pv.n(PVP.f) : PVP.f === 'd' ? 2 : 1), pvKey = () => JSON.stringify(PVP.mo && !PVP.mc ? [] : pvTeam().map(pvEnc));
const pvOK = () => !!(X.pv && PN() && window.NETT), pvBtn = () => pvOK() && !WORKER ? `<div class="bar pvb"><button data-q="pvopen">👥 ${E(PN().t('btn'))}</button></div>` : '';
function pvOpen(room, y) {
  if (!pvOK() || PVP) return; loadFx(); PVP = {ph:'lobby', room:room || '', f:X.pv.f ? X.pv.f() : 's', lv:X.pv.lv || 50, ix:[]}; B = null; NEED = null; VIEW = null; RES = null; SHEET = ''; pvAll(); if (pvMx() && (y != null || (room ? PN().inv(1) : X.LS.g('pvmo', 0)))) pvMoSet(y != null ? {y, own:pvOwn().some(x => pvTy(x[1]) === y) ? 'my' : ''} : null);
  PN().on({state:pvState, msg:pvMsg, fast:null, left:null, busy:() => !!(PVP && B && B.pvp && !B.over), again() { if (!PVP) return; if (PVP.host && B && B.pvp) pvSync(PVP.cur, 1); else { pvHello(); if (PVP.rd) PN().send({t:'rd', ix:PVP.ix}); } }});
  /* the page was loaded again in the middle (phones do that when you go to another app) */
  const s = PN().saved(); if (s && s.g.split('_')[0] === X.pv.g && (!room || room === s.c)) { PVP.back = 1; try { const h = JSON.parse(sessionStorage.getItem('pvh') || 'null'); if (h && h.c === s.c) PVP.H = h.H; } catch (e) {} let k = null; try { k = JSON.parse(sessionStorage.getItem(PVK) || 'null'); } catch (e) {} if (k && k.c === s.c) Object.assign(PVP, k.p); let mk = null; try { mk = JSON.parse(sessionStorage.getItem('pvm') || 'null'); } catch (e) {} PVP.mo = 0; if (mk && mk.c === s.c && mk.mo) { pvMoSet(); PVP.mc = mk.mc; } PN().join(s.g, s.c); if (k && k.c === s.c && k.st) loadFx().then(() => { if (!PVP) return; const b = unwire(pvUnpack(k.st.B), new Set()); b.log = k.st.L; b.pl = b.log.length; PVP.ph = 'fight'; PVP.lg = b.log.length; B = b; fabSet(); if (PN().st === 'on') pvSync({}, 1); render(); }); }
  render();
}
const pvSave = () => { if (!PVP.host) return; try { const {f, lv, mine, fs, cnt} = PVP; sessionStorage.setItem(PVK, JSON.stringify({c:PN().code, p:{f, lv, cnt}, st:B && B.pvp && !B.over ? {B:pvPack(wireB().B), L:B.log} : null})); } catch (e) {} };
function pvLeave(q) { if (!PVP) return; if (PN().st === 'on') PN().send({t:'by'}); PVP = null; if (B && B.pvp) { B = null; NEED = null; VIEW = null; BUSY = 0; SKIP = 1; } try { sessionStorage.removeItem(PVK); } catch (e) {} PN().leave(1); PN().clean(); }
function pvState(st) {
  if (!PVP) return; if (st === 'on') { PVP.host = PN().seat === 0; if (!PVP.met) { if (PVP.mo && (PVP.host || PN().line)) PVP.mc = 1; pvMSes(); PVP.met = 1; if (PVP.host && B && B.pvp) pvSync({}, 1); else pvHello(); } }
  if (st === 'bad' && B && B.pvp && !B.over && PN().why !== 'bye') { B.over = 1; B.win = 0; B.brk = PN().why; setTimeout(() => pvReview().catch(e => console.error(e)), 900); NEED = null; BUSY = 0; VIEW = null; }
  if (!VIEW) render();
}
const pvHello = () => { const T0 = pvTeam(); PVP.lk = T0; PVP.tk = pvKey(); PN().send(Object.assign({t:'hi', T:JSON.parse(PVP.tk)}, PVP.host ? {f:PVP.f, lv:PVP.lv, mo:PVP.mo ? 1 : 0} : {})); };
function pvMsg(d) {
  if (!PVP || !d) return; const fight = B && B.pvp && !B.over;
  if (d.t === 'hi') { if (fight) return; if (!PVP.host && !!d.mo !== !!PVP.mo) { PVP.mo = PVP.mc = 0; PVP.ix = []; PVP.rd = 0; if (d.mo) pvMoSet(); pvMSes(); } PVP.foe = pvFoeT(d.T); if (d.f && !PVP.host) { const c = PVP.f + PVP.lv; PVP.f = d.f === 'd' ? 'd' : 's'; PVP.lv = Math.max(1, Math.min(100, +d.lv || 50)); if (c !== PVP.f + PVP.lv) { PVP.ix = []; PVP.rd = 0; } } PVP.fix = null; if (PVP.ph === 'lobby') PVP.ph = 'pick'; render(); }
  else if (d.t === 'rd') { PVP.fix = Array.isArray(d.ix) ? d.ix.map(Number) : []; pvTry(); }
  else if (d.t === 'st' && !PVP.host) PVP.qp = (PVP.qp || Promise.resolve()).then(() => pvApply(d)).catch(e => console.error(e));
  else if (d.t === 'ac' && PVP.host) { PVP.ga = d; if (PVP.wa) PVP.wa(); }
  else if (d.t === 'pk' && PVP.pk) { const f = PVP.pk; PVP.pk = null; f(+d.i); }
  else if (d.t === 'sy' && PVP.host && B && B.pvp) pvSync(PVP.cur, 1);
  else if (d.t === 'gu' && fight) pvEnd(1, 1);
  else if (d.t === 're') { PVP.fre = 1; if (PVP.re) pvAgain(); else render(); }
  else if (d.t === 'by') { const o = B && B.pvp; if (o && !B.over) pvEnd(1, 1); PN().stop('bye'); render(); }
}
function pvTry() {
  if (!PVP.host || !PVP.rd || !PVP.fix || !PVP.foe) return; const ord = (T, ix) => { const a = [...new Set(ix)].filter(i => T[i]), c = X.pv.n ? X.pv.n(PVP.f) : 6; return a.concat(T.map((x, i) => i).filter(i => !a.includes(i))).slice(0, X.pv.n ? Math.max(1, Math.min(c, X.pv.n ? a.length || c : 6)) : 6).map(i => T[i]); };
  PVP.mine = ord(pvDecT(JSON.parse(PVP.tk)), PVP.ix); PVP.fs = ord(PVP.foe, PVP.fix); if (!PVP.mine.length || !PVP.fs.length) return; PVP.ph = 'fight'; PVP.ga = PVP.wa = PVP.pk = null; PVP.cnt = 0; PVP.rd = 0; PVP.fix = null; PVP.lg = 0; PVP.H = []; PN().begin();
  RES = null; NEED = null; VIEW = null; SKIP = 0; PSEL = null; RSEL = null; run(newBattle(0, 0).then(() => { pvSync({}, 1); pvSave(); })).then(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); });
}
/* need = the other side has to send somebody in (slot, or -1), mid = the turn isn't over yet */
function pvSync(o, full) {
  plkSet();
  o = o || {}; PVP.cur = o; const from = full ? 0 : PVP.lg || 0; PN().send(Object.assign({t:'st', from, full:full ? 1 : 0, L:B.log.slice(from), B:pvPack(wireB().B), w:B.over ? B.draw ? 2 : B.win ? 1 : 0 : null}, o)); PVP.lg = B.log.length; if (!o.mid && o.need == null) pvSave(); if (B.over) pvDone();
}
const pvDone = () => { if (PVP.cnt) return; PVP.cnt = 1; if (B.over && !B.draw) PN().rec(pvRK(), B.win ? 1 : 0); setTimeout(() => pvReview().catch(e => console.error(e)), 900); };
async function pvApply(d) {
  if (!PVP) return; await loadFx(); const old = B && B.pvp ? B : null; if (d.from && (!old || old.log.length !== d.from)) { PN().send({t:'sy'}); return; }
  const b = pvFlip(unwire(pvUnpack(d.B), new Set())), L = d.L.map(pvLog); b.log = (d.from ? old.log : []).concat(L); b.pl = d.from ? old.pl : PVP.ph === 'fight' || d.B.length && b.turn > 0 ? b.log.length : 0; b.pvp = 1;
  if (d.w != null) { b.over = 1; b.draw = d.w === 2 ? 1 : 0; b.win = d.w === 0 ? 1 : 0; } if (d.from) b.sides.forEach((sd, s) => sd.mons.forEach((m, i) => { const x = old.sides[s].mons[i]; if (x && HPV.has(x)) HPV.set(m, HPV.get(x)); }));
  if (!b.over) { PN().begin(); if (PVP.H && PVP.H.length && PVP.H[PVP.H.length - 1].t > b.turn) PVP.H = []; }
  if (PVP.ph !== 'fight') { PVP.ph = 'fight'; PVP.cnt = 0; PVP.rd = 0; PVP.fix = null; }
  B = b; PVP.sent = 0; NEED = null; PSEL = null; RSEL = null; MEGA = 1; GIMU = 0; SHEET = ''; VIEW = null; SKIP = 0; fabSet(); await run(Promise.resolve()); if (B !== b || !PVP) return;
  if (b.over) pvDone(); else if (d.need != null) NEED = {slot:d.need < 0 ? undefined : d.need, res:i => { pvNote({rep:d.need, a:{t:'s', to:i}}); PVP.sent = 1; PN().send({t:'pk', i}); render(); }}; else if (d.mid) PVP.sent = 1; render();
}
/* true = go on with the turn here; the guest only sends its choice */
async function pvTurn(a) {
  pvNote({a:actEnc(a)});
  if (!PVP.host) { PVP.sent = 1; PN().send({t:'ac', n:B.turn, a:actEnc(a)}); return false; }
  const b = B; if (!PVP.ga || PVP.ga.n !== B.turn) { PVP.ga = null; PVP.wait = 1; render(); await new Promise(r => { PVP.wa = () => { if (PVP.ga && PVP.ga.n === b.turn) { PVP.wa = null; r(); } }; }); PVP.wait = 0; }
  if (B !== b || b.over) return false; const c = PVP.ga.a; PVP.ga = null; try { PVP.fa = pvFoeAct(c); } catch (e) { console.error(e); PVP.fa = chooseAI(1); } return true;
}
function pvFoeAct(c) {
  const sd = B.sides[1], def = chooseAI(1), one = (x, k, taken) => {
    const P = multi() ? sd.mons[sd.act[k]] : act(1), d = Array.isArray(def) ? def[k] : def; if (!x || !P || P.hp <= 0) return multi() ? null : d;
    if (P.rech || P.chg) return Object.assign({}, d, {mega:0, g:0}); if (x.t === 's') return benchV(1, multi() ? k : undefined).includes(x.to) && !taken.has(x.to) ? (taken.add(x.to), {type:'switch', to:x.to}) : d;
    const us = usable(P), mv = us.find(m => m.k === x.k); if (!mv) return Object.assign({}, d, {mega:0, g:0}); const o = {type:'move', mv, mega:x.mega ? 1 : 0}; if (x.g) o.g = 1; if (x.tg) o.tg = B.sides[1 - x.tg[0]].mons[x.tg[1]] || null; return o; };
  if (!multi()) return one(c && c.t === 'M' ? c.L[0] : c, 0, new Set()); const t = new Set(), L = sd.act.map((i, k) => one(c && c.L && c.L[k], k, t)); let mg = 0, g = 0; L.forEach(a => { if (!a) return; if (a.mega && mg++) a.mega = 0; if (a.g && g++) a.g = 0; }); return L;
}
function pvAsk(s, slot, both) {
  if (s === 1) { if (!both) { pvSync({need:slot == null ? -1 : slot}); holdView(); replay().then(() => { if (!VIEW) render(); }); } return new Promise(r => { PVP.pk = i => r(bench(1, slot).includes(i) ? i : pickSwitch(1, slot)); }); }
  if (!both) pvSync({mid:1}); return new Promise(res => { holdView(); replay().then(() => { if (!B || B.over) return; NEED = {slot, res:i => { pvNote({rep:slot == null ? -1 : slot, a:{t:'s', to:i}}); res(i); }}; render(); }); });
}
/* after a faint both choose at the same time, without seeing the other choice */
async function pvReplace() {
  for (let g = 0; g < 12; g++) {
    const L = []; for (const s of [0, 1]) { const sd = B.sides[s], A = multi() ? sd.act.map((x, k) => k) : [undefined], k = A.findIndex(k => (k == null ? act(s) : sd.mons[sd.act[k]]).hp <= 0 && bench(s, k).length); if (k >= 0) L.push([s, A[k]]); }
    if (!L.length) break; const w = L.find(x => x[0] === 1), m = L.find(x => x[0] === 0); if (w && m) pvSync({need:w[1] == null ? -1 : w[1]});
    const R = await Promise.all(L.map(([s, k]) => pvAsk(s, k, w && m ? 1 : 0))); L.forEach(([s, k], i) => sendIn(s, R[i], 1, k)); if (checkOver()) break;
  }
  for (const m of [...field(0), ...field(1)].filter(m => m.fresh).sort((a, b) => speed(b) - speed(a))) entry(m);
}
/* somebody gave up or left */
function pvEnd(win, gu) { if (!B || !B.pvp || B.over) return; B.over = 1; B.win = win; B.gu = gu && win ? 1 : 0; NEED = null; PSEL = null; VIEW = null; BUSY = 0; SKIP = 1; PVP.wa = PVP.pk = null; PVP.wait = PVP.sent = 0; pvDone(); try { sessionStorage.removeItem(PVK); } catch (e) {} render(); }
const pvWait = () => !B.over && !NEED && (PVP.wait || PVP.sent || BUSY);
function pvAgain() { PVP.re = PVP.fre = 0; PVP.ph = 'pick'; PVP.rd = 0; PVP.fix = null; PVP.ix = []; PVP.sent = 0; if (PVP.mo && !PN().series) { PVP.mc = 0; PVP.foe = []; pvMSes(); } B = null; NEED = null; VIEW = null; pvHello(); render(); }
function pvClick(q, v) {
  if (q === 'pvopen') { readSetup(); pvOpen(''); window.scrollTo(0, 0); return; } if (!PVP) return;
  if (q === 'pvmo') { if (PVP.mo) PVP.mo = 0; else pvMoSet(); X.LS.s('pvmo', PVP.mo); } else if (q === 'pvmy') pvMoSet({own:v || ''}); else if (q === 'pvmw') { typeWheel(pvMx().types().map(i => ({v:i, n:X.LT(i), c:X.TC[i], y:i})), tr, y => { if (PVP && !(PVP.ph !== 'lobby' && PVP.mc)) { pvMoSet({y, own:''}); render(); } }); return; }
  else if (q === 'pvmk') { if (!pvTeam().length) return; PVP.mc = 1; PVP.lk = null; pvMSes(); }
  else if (q === 'pvf') { PVP.f = v; PVP.ix = []; } else if (q === 'pvl') PVP.lv = +v; else if (q === 'pvoff') { pvLeave(); }
  else if (q === 'pvs') PVSRC = v; else if (q === 'pvi') { const i = +v, p = PVP.ix.indexOf(i); if (p >= 0) PVP.ix.splice(p, 1); else { if (PVP.ix.length >= pvCap()) PVP.ix.pop(); PVP.ix.push(i); } }
  else if (q === 'pvrd') { if (PVP.ix.length < pvCap() || !PVP.foe || !PVP.foe.length) return; PVP.rd = 1; PN().send({t:'rd', ix:PVP.ix}); pvTry(); } else if (q === 'pvgu') { SHEET = ''; PN().send({t:'gu'}); pvEnd(0); return; }
  else if (q === 'pvre') { PVP.re = 1; PN().send({t:'re'}); if (PVP.fre) { pvAgain(); return; } } render();
}
/* ---------- after a battle against a person: which of your turns cost the most ----------
   Every own choice is kept with the battle as it was (pvNote). Afterwards each option of those turns is played out like the ⭐ does it in practice battles, now that both teams are
   known anyway; the biggest differences are tested once more with new dice, only your choice against the better one, because the first look overrates the best option */
function pvNote(o) {
  if (!PVP || !B || !B.pvp || B.over) return; try { (PVP.H = PVP.H || []).push(Object.assign({t:B.turn, S:JSON.stringify(pvPack(wireB().B))}, o)); if (PVP.H.length > 60) PVP.H.shift(); sessionStorage.setItem('pvh', JSON.stringify({c:PN().code, H:PVP.H})); } catch (e) {}
}
async function pvReview() {
  const fin = B, H = PVP && PVP.H || []; if (!fin || !fin.pvp || !fin.over || fin.rvp || !H.length) return; const R = fin.rvp = {i:0, n:1, L:null, C:[]}, live = () => B === fin; await loadFx(); if (!live()) return;
  const pw = o => o.w / Math.max(1, o.n), se2 = o => pw(o) * (1 - pw(o)) / Math.max(1, o.n) + .0004;
  const D = []; for (const h of H) { let b; try { b = unwire(pvUnpack(JSON.parse(h.S)), new Set()); } catch (e) { continue; } D.push(...fbDec(b, h)); }
  const P = poolGet(), n1 = P ? 8 : 4, n2 = P ? 72 : 24, T0 = Date.now(), prog = c => { R.i += c; const e = document.querySelector('#pvrv .rvpb i'); if (e) e.style.width = Math.min(100, R.i / R.n * 100) + '%'; }, play = (x, L, n, k0, seed) => fbPlay(x, live, L, n, k0, seed, prog);
  R.n = D.reduce((a, x) => a + (x.O.length + 2) * n1, 0); R.n += 6 * 2 * n2; pvRevDraw(); const seen = [];
  for (const x of D) { if (Date.now() - T0 > (P ? 45000 : 30000)) break; if (!(await play(x, x.O, n1, 0, 5150 + x.t * 31)) || !(await play(x, [x.c], n1 * 2, n1, 5150 + x.t * 31))) return; seen.push(x); if (!R.C.some(o => o.t === x.t)) R.C.push({t:x.t, p:pw(x.c)}); }
  const K = seen.map(x => { const L = x.O.filter(o => o !== x.c).sort((a, b) => b.w - a.w || b.sc - a.sc); return {x, b:L[0], d:pw(L[0]) - pw(x.c)}; }).filter(y => y.d > .08).sort((a, b) => b.d - a.d).slice(0, 6); R.n = R.i + K.length * 2 * n2;
  for (const y of K) { const a = Object.assign({}, y.x.c, {w:0, n:0, s:0, v:0}), b = Object.assign({}, y.b, {w:0, n:0, s:0, v:0}); if (!(await play(y.x, [a, b], n2, 0, 90210 + y.x.t * 77))) return; y.a = a; y.b2 = b; y.d2 = pw(b) - pw(a); y.s = Math.sqrt(se2(a) + se2(b)); }
  const pc = o => Math.round(pw(o) * 100) + '%', got = new Set(); R.C.sort((a, b) => a.t - b.t); R.C.push({t:fin.turn + (R.C.length && R.C[R.C.length - 1].t >= fin.turn ? 1 : 0), p:fin.draw || fin.brk ? R.C.length ? R.C[R.C.length - 1].p : .5 : fin.win ? 1 : 0});
  R.L = K.filter(y => y.d2 >= .08 && y.d2 > 1.6 * y.s).sort((a, b) => b.d2 - a.d2).filter(y => { const k = y.x.t + ':' + (y.x.rep ? 'r' : ''); return !got.has(k) && got.add(k); }).slice(0, 3).map(({x, b, a, b2, d2}) => ({t:x.t, rep:x.rep, mon:x.mon, pick:x.lab[x.O.indexOf(x.c)], best:x.lab[x.O.indexOf(b)], pp:pc(a), bp:pc(b2), d:Math.round(d2 * 100)}));
  if (live()) pvRevDraw();
}
const pvRevDraw = () => { const e = document.getElementById('pvrv'); if (e) e.innerHTML = pvRevH(); };
function pvRevH() {
  const R = B && B.rvp, T = PN().t; if (!R) return ''; const h = `<h3>📋 ${E(T('rvT'))}</h3>`; if (!R.L) return `<section class="rv">${h}<p class="mu" role="status">${E(T('rvB'))}</p><div class="rvpb"><i style="width:${Math.min(100, R.i / R.n * 100)}%"></i></div></section>`;
  const li = x => E(capF(x.rep ? tr('rvSimRep', x.t, x.pick, x.pp, x.best, x.bp) : x.mon ? tr('rvSimM', x.t, LP(x.mon), x.pick, x.pp, x.best, x.bp) : tr('rvSim', x.t, x.pick, x.pp, x.best, x.bp))), w = R.L[0], O = R.L.slice(1).sort((a, b) => a.t - b.t);
  return `<section class="rv">${h}${w ? `<div class="adv"><p><b>${E(T('rvC'))}</b></p><p>${li(w)}</p></div>${O.length ? `<ul class="rvl">${O.map(x => `<li>${li(x)}</li>`).join('')}</ul>` : ''}` : `<p>👍 ${E(T('rvN'))}</p>`}${R.C.length > 2 ? `<h4>📈 ${E(tr('wcT'))}</h4>${wcChart(R.C)}` : ''}<p class="mu sm">${E(T('rvP'))}</p></section>`;
}
const fbBtn = () => window.ASK && ASK.btnE ? ASK.btnE() : '';
function pvOverH() {
  const T = PN().t, st = PN().st, off = st === 'off' || st === 'bad';
  return `<div class="res ${B.win ? 'w' : 'l'}"><b>${E(B.brk ? T('b' + (B.brk === 'again' ? 'again' : 'net')) : B.draw ? T('draw') : tr(B.win ? 'sWin' : 'sLose'))}</b> ${B.gu ? E(T('gu')) : E(tr('sLeftNow', alive(B.sides[0]).length, B.turn))}</div>${off && !B.brk ? `<p class="mu">${E(T('bbye'))}</p>` : PVP.re ? `<p class="mu" role="status">⏳ ${E(T('turn'))}</p>` : ''}${PN().card(pvRK())}<div class="bar">${off || PVP.re ? '' : `<button class="on" data-q="pvre">🔁 ${E(PN().nextT())}${PVP.fre ? ' ✓' : ''}</button>`}${fbBtn()}<button data-q="rw">🎬 ${E(tr('rwBtn'))}</button><button data-q="pvoff">${E(T('leave'))}</button></div><div id="pvrv">${pvRevH()}</div>`;
}
function pvH() {
  const T = PN().t, team = pvTeam(), P = PVP, pic = v => X.spr(v.m.k, v.sh, X.pv.cls || 'bsp', LP(v.m.n)), NM = {all:'💪 ' + T('all'), gen:tr('sSrcGen'), real:tr('sSrcReal'), opt:tr('sSrcOpt')}, sl = P.mo && (team.length || pvMoLoad(P.y), 1) || X.pv.team || P.rd || PN().series ? [] : pvSrcs(), sb = sl.length > 1 ? `<div class="tb">${sl.map(([k]) => `<button data-q="pvs:${k}" class="${pvSrc()[0] === k ? 'on' : ''}" aria-pressed="${pvSrc()[0] === k}">${E(NM[k])}</button>`).join('')}</div>` : '', tyT = L => { const y = P.mo ? pvTy(L) : -1; return y < 0 ? '' : ' ' + X.tb([y]); }, row = L => `<div class="pvt pvf">${L.map(v => `<span class="pvm">${pic(v)}<small>${E(LP(v.m.n))}</small></span>`).join('')}</div>`; let h;
  /* which team for a mono-type battle: the own one if it has one type, or a strong one of a chosen type (list or wheel) */
  const moH = () => { const O = pvOwn(), own = P.own && O.length ? (O.find(x => x[0] === P.own) || O[0])[0] : ''; return `${O.length ? `<div class="tb">${O.map(([k]) => `<button data-q="pvmy:${k}" class="${own === k ? 'on' : ''}" aria-pressed="${own === k}">${E(NM[k] || T('myT'))}</button>`).join('')}<button data-q="pvmy:" class="${own ? '' : 'on'}" aria-pressed="${!own}">💪 ${E(T('all'))}</button></div>` : ''}${own ? '' : `<div class="pvy"><label><b>${E(T('moY'))}</b><select data-pvy>${pvMx().types().map(i => [i, X.LT(i)]).sort((a, b) => a[1].localeCompare(b[1])).map(([i, n]) => `<option value="${i}"${i === P.y ? ' selected' : ''}>${E(n)}</option>`).join('')}</select></label><button data-q="pvmw">🎡 ${E(tr('whB'))}</button></div>`}<p class="mu sm"><b>${E(T('myT'))}</b>${tyT(team)}</p>${team.length ? row(team) : `<p role="status">⏳</p>`}`; };
  if (P.ph === 'lobby' || !P.foe || PN().st === 'off' || PN().st === 'bad') {
    const F = X.pv.fm ? X.pv.fm() : ['s'], moBt = pvMx() ? `<div class="tb"><button data-q="pvmo" class="${P.mo ? 'on' : ''}" aria-pressed="${!!P.mo}">🎨 ${E(T('moB'))}</button></div>` : '', opt = `${F.length > 1 ? `<div class="tb">${F.map(f => `<button data-q="pvf:${f}" class="${P.f === f ? 'on' : ''}" aria-pressed="${P.f === f}">${E(fmtLbl(f))}</button>`).join('')}</div>` : ''}${X.pv.lv ? '' : `<p class="mu sm"><b>${E(T('lv'))}</b></p><div class="tb">${[50, 100].map(n => `<button data-q="pvl:${n}" class="${P.lv === n ? 'on' : ''}" aria-pressed="${P.lv === n}">${E(tr('srcLv', n))}</button>`).join('')}</div>`}${pvMx() ? `${moBt}${P.mo ? `<p class="mu sm">${E(T('moP'))}</p>` : ''}` : ''}${P.mo ? moH() : team.length ? `<p class="mu sm"><b>${E(T('myT'))}</b></p>${sb}${row(team)}` : ''}`;
    h = PN().html({g:X.pv.g, q:X.pv.g + '_' + P.f + P.lv + (P.mo ? 'm' : ''), mo:P.mo ? 1 : 0, n:X.pv.name(), opt, room:P.room, can:P.mo || team.length ? 1 : 0, no:!X.pv.team && !PVALL ? `<p role="status">⏳</p>` : `<p>${E(tr(X.pv.no || 'sNoTeam'))}</p>${X.pv.go || ''}${P.room ? '' : moBt}`, rk:pvRK(), draw:render, off() { PVP = null; B = null; render(); }});
  } else if (P.mo && !P.mc) {
    if (P.tk !== pvKey()) pvHello(); h = `<div class="net"><p>🎨 <b>${E(T('moB'))}</b></p><p>${E(T('moIn'))}</p>${moH()}<button class="on" data-q="pvmk"${team.length ? '' : ' disabled'}>✓ ${E(T('moOk'))}</button><button data-q="pvoff">${E(T('leave'))}</button></div>`;
  } else {
    const cap = pvCap(); if (!P.rd && P.tk !== pvKey()) { P.ix = []; pvHello(); }
    h = `${PN().serH()}<p class="mu sm">${E(fmtLbl(P.f))} · ${E(tr('srcLv', P.lv))}${P.mo ? ' · 🎨 ' + E(T('moB')) : ''}</p><p><b>${E(T('foeT'))}</b>${tyT(P.foe)}</p>${P.foe.length ? row(P.foe) : `<p role="status">⏳ ${E(T(P.mo ? 'moW' : 'turn'))}</p>`}<p><b>${E(T('myT'))}</b>${tyT(team)}</p>${sb}<p>${E(X.pv.n || cap > 1 ? T('pick', cap) : T('first'))}</p>
<div class="pvt">${team.map((v, i) => { const p = P.ix.indexOf(i); return `<button data-q="pvi:${i}" class="pvm${p >= 0 ? ' on' : ''}" aria-pressed="${p >= 0}"${P.rd ? ' disabled' : ''}>${p >= 0 ? `<b class="pvn">${p + 1}</b>` : ''}${pic(v)}<small>${E(LP(v.m.n))}</small></button>`; }).join('')}</div>
${P.rd ? `<p role="status">⏳ ${E(T('turn'))}</p>` : `<div class="bar"><button class="on" data-q="pvrd"${P.ix.length < cap || !P.foe.length ? ' disabled' : ''}>✓ ${E(T('ready'))}</button></div>`}<p class="mu sm">${E(T('fair'))}</p><div class="bar"><button data-q="pvoff">${E(T('leave'))}</button></div>`;
  }
  return `<section class="c">${PN().bar()}<h3>👥 ${E(T('btn'))}</h3>${h}</section>`;
}
try { if (X.LS.g('aikey', '')) X.LS.s('aikey', ''); } catch (e) {}
function render() { const keep = RNG; RNG = Math.random; try { render0(); } finally { RNG = keep; } }
function render0() {
  const el = document.getElementById('sv'); if (!el) return;
  if (PVP && !(B && B.pvp)) { el.innerHTML = pvH(); return; }
  if (!TEAM && !X.real().length && !(OPT && OPT.sets.length) && X.boxN() < 3 && !X.oppH && !X.BOSS.length) { el.innerHTML = `<section class="c"><h3>${E(tr('sT'))}</h3><p class="mu">${E(tr('sIntro'))}</p><p>${E(tr('sNoTeam'))}</p><button class="on" data-t="b">${E(tr('sGoB'))}</button></section>`; return; }
  if (OPP < 0) { OPP = X.defBoss(); VAR = X.BV[OPP] || 0; }
  { const b = X.BOSS[OPP]; if (b && b.v && !b.v[VAR]) VAR = b.v[X.BV[OPP]] ? X.BV[OPP] : 0; } // a version this boss doesn't have
  if (SRC === 'gen' && !TEAM) SRC = X.real().length ? 'real' : OPT ? 'opt' : 'gen';
  if (SRC === 'real' && !X.real().length) SRC = TEAM ? 'gen' : 'opt';
  fitAuto();
  const y = window.scrollY, bt = document.getElementById('sbt'), wasF = bt && bt.classList.contains('fs'), sc = wasF ? [bt.scrollTop, (bt.querySelector('.sht') || {}).scrollTop || 0] : null, fo = document.activeElement, tx = fo && fo.id === 'reptx' ? [fo.selectionStart, fo.selectionEnd] : null;
  const wr = () => el.innerHTML = (B && !B.quiet ? '' : (X.setupH ? X.setupH() : setupH()) + cchSetupH()) + (B && !B.quiet ? (ILW = ilWarn(), masked(1, battleH, 1)) : '') + (RES && !(B && !B.quiet) ? resH() : '') + (OPT && !(B && !B.quiet) ? optH() : '') + (B && !B.quiet ? '' : histH());
  if (window.SCENE) SCENE.keep(el, wr); else wr();
  if (window.BFX && B && !B.quiet) BFX.field(el.querySelector('.scn'), vF(), RU.snow, B, B.turn), BFX.amb();
  if (tx) { const i = document.getElementById('reptx'); if (i) { i.focus({preventScroll:true}); i.setSelectionRange(tx[0], tx[1]); } }
  const s = document.getElementById('sbo'); if (s) s.value = String(OPP);
  if (B && !B.quiet) {
    const b2 = document.getElementById('sbt'), f2 = b2 && b2.classList.contains('fs'), fc = f2 && b2.querySelector('.fc'); window.scrollTo(0, y);
    /* everything must fit without scrolling: only if this turn shows more than fits, the tight layout (look.css) */
    if (f2) for (const c of ['tight', 'tight2']) if (b2.scrollHeight > b2.clientHeight + 1) b2.classList.add(c);
    if (window.BFX && b2) { const ff = b2.querySelector('.ff'); BFX.sides(ff, vF().s, B); if (ff) BFX.state(ff, [...ff.querySelectorAll('.fmon[data-m]')].map(e => { const [i, j] = e.dataset.m.split('-'), m = B.sides[i].mons[j]; return [e.dataset.m, e.querySelector('.bspw,.bsp'), m && vHp(m) > 0 ? [vSt(m), vV(m) & 1 ? 'conf' : ''].filter(Boolean) : []]; }), B); }
    if (f2 && sc) { b2.scrollTop = sc[0]; const x = b2.querySelector('.sht'); if (x) x.scrollTop = sc[1]; }
    if (fc && !VIEW && !(BUSY && !NEED)) FCH = fc.offsetHeight;
    if (wasF && !f2 && b2) b2.scrollIntoView({block:'start'});
    hpAnim();
  }
  if (!(B && !B.quiet) && !PROG && !BUSY && simFmt() !== 's' && teamSets().length > (FN[simFmt()] || 1)) { const key = teamKey(); if ((!LAUTO2 || LAUTO2.key !== key) && LCALC2 !== key) setTimeout(() => { if (!PROG && teamKey() === key && !(B && !B.quiet)) startLead2(key); }, 0); }
  else if (!(B && !B.quiet) && !PROG && !BUSY && SRC !== 'gen' && teamSets().length > 1) { const key = teamKey(); if ((!LAUTO || LAUTO.key !== key) && LCALC !== key) setTimeout(() => { if (!PROG && teamKey() === key && !(B && !B.quiet)) startLead(key); }, 0); }
}
async function run(p) { BUSY = 1; holdView(); render(); try { await p; await replay(); } catch (e) { console.error(e); VIEW = null; } BUSY = 0; render(); castT(); }
function readSetup() {
  if (BG) return bgEdit(() => { const b = BG; BG = null; try { readSetup(); } finally { BG = b; } });
  const lv = document.getElementById('slv'), ld = document.getElementById('sld');
  if (lv) LVL = Math.max(1, Math.min(100, Math.round(+lv.value || LVL)));
  if (ld) { LEAD = +ld.value || 0; if (LAUTO && LAUTO.key === teamKey() && LEAD !== LAUTO.k) LMAN = LAUTO.key; }
  const pp = document.getElementById('spp'); if (pp) PPMAX = pp.checked ? 1 : 0;
  const orl = document.getElementById('sopr'); if (orl) OPREAL = orl.checked ? 1 : 0;
  const n = teamSets().length; if (LEAD >= n) LEAD = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-q]'); if (!b) return;
  const [q, v] = b.dataset.q.split(':');
  if (q === 'hclr') { if (HCLR) { histSet([]); HCLR = 0; } else { HCLR = 1; setTimeout(() => { if (HCLR) { HCLR = 0; render(); } }, 4000); } render(); return; }
  if (q.startsWith('pv')) { pvClick(q, v); return; }
  if (q === 'sfmt') { readSetup(); bgEdit(() => { SFMT = v === autoFmt() ? '' : v; }); RES = null; render(); return; }
  if (q === 'src') { readSetup(); bgEdit(() => { SRC = v; LEAD = SRC === 'gen' && TEAM ? TEAM.lead : SRC === 'opt' && OPT ? OPT.lead : 0; }); RES = null; render(); return; }
  if (q === 'opt') { readSetup(); runOpt(); return; }
  if (q === 'optall') { readSetup(); runOpt(null, X.availPool(OPP), 1); return; }
  if (q === 'fit') { if (TEAM && !TEAM.fit) TEAM0 = TEAM; fitTeam().then(render); return; }
  if (q === 'fitback') { bgEdit(() => { if (TEAM0) { TEAM = TEAM0; SRC = 'gen'; LVL = Math.max(1, Math.min(100, Math.max(TEAM.PL, X.capFor(OPP)))); LEAD = TEAM.lead; } else SRC = 'real'; }); RES = null; render(); return; }
  if (q === 'fitload' && TEAM) { X.BV[OPP] = VAR; X.loadTM(TEAM.all.map(v => v.m.k), OPP, {sets:TEAM.all, lead:TEAM.lead, vi:VAR}); return; }
  if (q === 'cchopt') { readSetup(); const n = X.bossFoes(OPP, VAR).filter(f => f.m).length, i = +v;
    /* your box (or save) if it has enough, else everything you can have at this point, like the after-battle builder */
    let pool = [], all = 0; try { pool = X.pool(OPP, OPREAL); if (pool.length < 6 && X.availPool) { pool = X.availPool(OPP); all = 1; } } catch (e) { console.warn(e); }
    runOpt(Array.from({length:n}, (x, j) => j === i ? 3 : 1), pool, all); return; }
  if (q === 'wi') { const i = +v; if (B && !B.quiet && !B.over) WIB = WIB === i ? null : i; else WI = WI === i ? null : i; render(); return; }
  if (q === 'skip') { SKIP = 1; return; }
  if (q === 'auto' && B && !B.over && !BUSY) { run(playToEnd()); return; }
  if (q === 'safe') { X.LS.s('ssafe', +v); if (B && B.simC) B.simC = null; ACTSIM = null; REPSIM = null; render(); return; }
  if (q === 'hint') { X.LS.s('shint', +v); CBM = null; render(); return; }
  if (q === 'hpg') { HPGV = v === 'me' || v === 'foe' ? v : 'team'; render(); return; }
  if (q === 'snd') { X.LS.s('ssnd', +v); render(); return; }
  if (q === 'bfx') { BFX.on = +v; render(); return; }
  if (q === 'bsn' || q === 'amb') { BFX[q === 'amb' ? 'bg' : 'snd'] = +v; render(); return; } if (q === 'lgt') { SCENE.light = v; render(); return; } if (q === 'plc') { X.LS.s('plc', +v); render(); return; }
  if (q === 'wc') { X.LS.s('swc', +v); if (SHEET === 'wc' && !+v) SHEET = ''; render(); return; }
  if (q === 'move') { X.LS.s('smove', v === 'slow' || v === 'fast' ? v : +v); if (X.aniSpeed) X.aniSpeed(); render(); return; }
  if (q === 'rw' && B && B.over) { run(rewatch()); return; }
  if (q === 'rwn') { if (RW) RW.next = 1; return; }
  if (q === 'rtgo' && B && B.over && B.acts) { const el = document.getElementById('rtsel'); if (el) run(retryFrom(+el.value)); return; }
  if (q === 'spd') { X.LS.s('sspd', v); if (v === 'off' && VIEW && !RW) SKIP = 1; render(); return; }
  if (q === 'rt' && B && B.over && B.acts) { RTA = null; run(retryFrom(+v)); return; }
  if (q === 'rta' && B && B.over && B.acts) { const it = B.review && B.review.bad[+v]; RTA = it && it.do ? Object.assign({t:it.t, same:B.acts[it.t - 1] || null}, it.do) : null; run(retryFrom(it ? it.t : 1)); return; }
  if (q === 'sheet') { SHEET = SHEET === v ? '' : v; render(); const x = document.querySelector('#sbt .sht button'); if (x && SHEET) x.focus({preventScroll:true}); return; }
  if (q === 'det') { X.LS.s('sdet', +v); render(); return; }
  if (q === 'alt') { HI.i++; render(); return; }
  if (q === 'home') { SHEET = ''; render(); const x = document.querySelector('#nav [data-t="h"],#nav [data-c="tab:start"]'); if (x) x.click(); window.scrollTo(0, 0); return; }
  if (q === 'ai' || q === 'auto' || q === 'close' || q === 'start') SHEET = '';
  if (q === 'do') { SHEET = ''; doHint(); return; }
  if (q === 'gnx') { GNT = null; B = null; NEED = null; VIEW = null; render(); if (X.gntEnd) X.gntEnd(); return; }
  if (GNT && B && B.over && gntOn()) {
    if (q === 'gnld') { GNT.ld = +v; render(); return; }
    if (q === 'gnh') { GNT.hl = 1; GNT.nh = (GNT.nh || 0) + 1; render(); return; }
    if (q === 'gnn') { const c = gntCarry(); LEAD = gntLead(c); gntStart(GNT.i + 1, GNT.hl ? {} : c); return; }
    if (q === 'gnre') { gntStart(0, null); return; }
  }
  if (q === 'rvgo') { const x = document.getElementById('srv'); if (x) { x.scrollIntoView({block:'start', behavior:'smooth'}); x.classList.add('hit'); setTimeout(() => x.classList.remove('hit'), 1600); } return; }
  if (q === 'lbest' && LAUTO) { LEAD = LAUTO.k; LMAN = ''; render(); return; }
  if (q === 'lbest2' && LAUTO2 && LAUTO2.ix) { LEADM = {key:teamKey(), ix:LAUTO2.ix.slice(), man:0}; render(); return; }
  if (q === 'ldm') { readSetup(); const sets = teamSets(), n = Math.min(simFmt() === 'm' ? 1 : FN[simFmt()] || 1, sets.length), ix = curLead(sets), i = +v, p = ix.indexOf(i); if (p >= 0) ix.splice(p, 1); else if (ix.length < n) ix.push(i); else ix[ix.length - 1] = i; LEADM = {key:teamKey(), ix, man:1}; render(); return; }
  if (q === 'nxopt') { nxOpt(); return; }
  if (q === 'nxforget') { const hk = OPP + ':' + VAR; NXH.set(hk, {f:nxMem().f, n:0, w:0, ko:{}, sw:{}, t:{}}); nxSave(); render(); return; }
  if (q === 'nxopt2' && NX) { NX.opt = null; nxOpt(); return; }
  if (q === 'ttuse') { ttUse(OPP, VAR); return; }
  if (q === 'ttload') { const t = testedFor(OPP, VAR); if (t) { X.BV[OPP] = VAR; X.loadTM(t.sets.map(v => v.m.k), OPP, {sets:t.sets, lead:t.lead, vi:VAR}); } return; }
  if (q === 'nxlead') { LEAD = Math.max(0, Math.min(teamSets().length - 1, +v || 0)); leadIx(LEAD); RES = null; NEED = null; VIEW = null; SKIP = 0; PSEL = null; RSEL = null; NX = null; run(newBattle(0, 0)).then(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); }); return; }
  if (q === 'wsgo') { readSetup(); wsRun(); return; }
  if (q === 'wsok' && WSO && WSO.L[+v]) { const x = WSO.L[+v], ld = simFmt() === 's' ? null : curLead(teamSets()).slice(); OPT = {sets:x.sets, lead:simFmt() === 's' ? Math.min(LEAD, x.sets.length - 1) : 0, wr:x.w, opp:OPP, vr:VAR, base:WSO.base}; SRC = 'opt'; LEAD = OPT.lead; if (ld) leadIx(0, ld); RES = null; render(); const e = document.getElementById('wsx'); if (e) e.scrollIntoView({block:'center'}); return; }
  if (q === 'optuse' && OPT) { SRC = 'opt'; LEAD = OPT.lead; OPP = OPT.opp; VAR = OPT.vr; leadIx(OPT.lead, OPT.ix); RES = null; render(); window.scrollTo(0, 0); return; }
  /* after a battle: fight right away with the new team and its tested lead */
  if (q === 'optfight' && OPT) { SRC = 'opt'; LEAD = OPT.lead; OPP = OPT.opp; VAR = OPT.vr; leadIx(OPT.lead, OPT.ix); RES = null; NEED = null; VIEW = null; SKIP = 0; PSEL = null; RSEL = null; NX = null; run(newBattle(0, 0)).then(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); }); return; }
  if (q === 'optload' && OPT) { const ex = OPT.tested || OPT.all || !(OPREAL && X.hasMine && X.hasMine()); if (ex) X.BV[OPT.opp] = OPT.vr || 0; X.loadTM(OPT.sets.map(v => v.m.k), OPT.opp, ex ? {sets:OPT.sets, lead:OPT.lead, vi:OPT.vr || 0} : null); return; }
  if (!teamSets().length && (q === 'start' || q === 'auto')) return;
  if (q === 'start') { readSetup(); RES = null; NEED = null; VIEW = null; SKIP = 0; PSEL = null; RSEL = null; run(newBattle(0, 0)).then(() => { const x = document.getElementById('sbt'); if (x) x.scrollIntoView({block:'start'}); }); }
  else if (q === 'auto') { readSetup(); RES = null; PROG = tr('sProg', 0, 100); render(); let same = 1; bg(() => autoRun(100, undefined, 1).then(r => { same = !BG || !BG.chg; return r; })).then(r => { RES = same ? r : null; render(); const x = document.getElementById('sres'); if (x) x.scrollIntoView({block:'start', behavior:'smooth'}); }); }
  else if (q === 'var') { bgEdit(() => { VAR = +v; }); render(); }
  else if (q === 'bug') { REP = REP && !REP.done ? null : {key:repKey(), k:'repHint', my:null, x:'', t:0}; render(); }
  else if (q === 'rep') { if (v === 'k') { if (REP) { REP.k = b.dataset.q.split(':')[2]; render(); } } else bugRep(v); }
  else if (q === 'close' && B && B.pvp) return;
  else if (q === 'close') { if (window.CAST) CAST.off(); SKIP = 1; VIEW = null; B = null; NEED = null; PSEL = null; RSEL = null; BUSY = 0; render(); }
  else if (!B || B.over) return;
  else if (q === 'sw' && NEED) { msimRep(NEED.slot, +v); const r = NEED.res; NEED = null; r(+v); }
  else if (BUSY) return;
  else if (q === 'gim') { GIMU = GIMU ? 0 : 1; render(); }
  else if (q === 'mega') { if (B.fmt && B.fmt !== 's') { if (!PSEL) PSEL = {k:0, acts:[], mv:null}; PSEL.mega = PSEL.mega === 0 ? 1 : 0; } else MEGA = MEGA ? 0 : 1; render(); }
  else if (B.fmt && B.fmt !== 's' && clickM(q, v)) return;
  else if (q === 'mv') { const P = act(0), mv = P.mv[+v], mg = MEGA && canMega(P) ? 1 : 0; MEGA = 1; if (mv && P.pp[+v] > 0) run(doTurn({type:'move', mv, mega:mg, g:gimTake(P, mv)})); }
  else if (q === 'st') { const mg = MEGA && canMega(act(0)) ? 1 : 0; MEGA = 1; run(doTurn({type:'move', mv:struggle(), mega:mg})); }
  else if (q === 'sw') run(doTurn({type:'switch', to:+v}));
  else if (q === 'ai' || q === 'go') { const a = q === 'ai' ? actBest() : pickAI(0); run(a ? doTurn(Object.assign(a, {ai:q === 'ai'})) : aiActs().then(doTurn)); }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.pvy != null && PVP) { pvMoSet({y:+e.target.value, own:''}); render(); return; }
  if (e.target.id === 'repmy') { if (REP) REP.my = e.target.value === '' ? null : +e.target.value; return; }
  if (e.target.id === 'reptn') { if (REP) REP.t = +e.target.value || 0; return; }
  if (e.target.id === 'sbo') { readSetup(); WI = null; bgEdit(() => { OPP = +e.target.value; VAR = X.BV[OPP] || 0; SFMT = ''; if (SRC === 'gen' && !X.oppH) LVL = X.capFor(OPP); }); render(); }
  else if (e.target.id === 'sld') { readSetup(); render(); }
  else if (e.target.id === 'slv' || e.target.id === 'spp' || e.target.id === 'sopr') readSetup();
});
/* one-on-one between two guide sets at the same level: n battles with fixed dice, both sides played by the AI */
const mkQ = (v, lv) => mon(1, v.m, v.lv || lv, v.nat, Array.isArray(v.ev) ? v.ev : X.evs(v.ev), v.ab.n, v.i, v.mv.map(x => getMv(x.n)).filter(Boolean), PPMAX, v.iv);
/* foe = 1: the second one is a boss's Pokémon as the boss really has it */
async function duel(va, vb, lvl, n, foe) {
  await loadFx(); n = n || 40;
  const keepB = B, keepR = RNG, r = {n, a:0, b:0, d:0, hpA:0, hpB:0, t:0, lv:lvl};
  try {
    for (let i = 0; i < n; i++) {
      RNG = mulberry(7771 + i * 7919);
      const p = mkP(va, lvl), q = foe ? mkF(vb) : mkQ(vb, lvl);
      B = {mr:null, sides:[side([p]), side([q])], fmt:'s', wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, autoP:1, over:0, win:0, fb:{}, opp:-1, rec:[], reps:[], luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, hazD:0, used:new Set(), actor:-1, pMiss:0, pFail:0, fUsed:null, lead:0, firsts:[p, q], review:null};
      sendIn(0, 0, 1); sendIn(1, 0, 1); [p, q].sort((x, y) => speed(y) - speed(x)).forEach(m => m.hp > 0 && entry(m)); B.ld = [p.n]; checkEnd();
      while (!B.over) await doTurn(chooseAI(0));
      const ap = p.hp > 0, bq = q.hp > 0;
      if (ap && !bq) { r.a++; r.hpA += p.hp / p.max; } else if (bq && !ap) { r.b++; r.hpB += q.hp / q.max; } else r.d++;
      r.t += B.turn;
    }
  } finally { B = keepB; RNG = keepR; }
  return r;
}
/* two Pokémon compared for a job: each of them one-on-one against every foe, 12 battles each: [{f, a, b}] with the share of battles won */
async function duelVs(va, vb, foes, lvl, foe, off) {
  const R = []; for (const f of foes) { const o = {f:f.m}; for (const [k, v] of [['a', va], ['b', vb]]) { if (off && off()) return null; const q = await duel(v, f, lvl, 12, foe); o[k] = q.a / q.n; await new Promise(r => setTimeout(r, 0)); } R.push(o); } return R;
}
function duelVsH(A, D, R, who, pic) {
  const sum = k => R.reduce((s, r) => s + r[k], 0), n = k => R.filter(r => r[k] >= .5).length, a = sum('a'), b = sum('b'), d = a - b, W = d > 0 ? A : D, w = d > 0 ? 'a' : 'b', l = d > 0 ? 'b' : 'a', pc = x => `<td class="${x >= .5 ? 'cw' : 'cl'}">${x >= .5 ? '✅' : x > .15 ? '➖' : '❌'} ${Math.round(x * 100)}%</td>`;
  return `<p class="sm"><b>👑 ${E(tr('cvT', who))}</b></p><p>${E(Math.abs(d) < .06 * R.length ? tr('cvEven') : tr('cvWin', LP(W.n), n(w), R.length, LP(W === A ? D.n : A.n), n(l)))}</p><table class="cmpt cvt sm"><thead><tr><th></th><th>${E(LP(A.n))}</th><th>${E(LP(D.n))}</th></tr></thead><tbody>${R.map(r => `<tr><th>${pic(r.f)}${E(LP(r.f.n))}</th>${pc(r.a)}${pc(r.b)}</tr>`).join('')}</tbody></table><p class="mu sm">${E(tr('cvP'))}</p>`;
}
function matchup(v, f, lvl) {
  const keep = B, p = mkP(v, lvl), q = mkF(f);
  B = {sides:[side([p]), side([q])], wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
  try { const off = bestEst(p, q), def = bestEst(q, p), fast = faster(p, q), win = off.min >= q.max && fast, dies = def.min >= p.max;
    return Math.min(off.avg / q.max, 1.2) * 100 - Math.min(def.avg / p.max, 1.2) * 70 + (fast ? 15 : 0) + (win ? 60 : 0) + (dies && !win ? -50 : 0); } finally { B = keep; }
}
/* damage both ways between one of your sets and a foe (share of HP, min–max), for a game pack's damage calc */
/* o (optional): wx/ter = weather and terrain, spread = spread moves hit two foes (×0.75), hh/int = Helping Hand / Intimidate (bit 1 = your side, bit 2 = theirs) */
function calcVs(v, f, lvl, o) {
  o = o || {};
  const keep = B, p = mkP(v, lvl || LVL), q = mkF(f);
  B = {sides:[side([p]), side([q])], fmt:o.spread ? 'd' : '', wx:o.wx || '', wxT:o.wx ? 5 : 0, ter:o.ter || '', terT:o.ter ? 5 : 0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
  if (o.hh & 1) p.hh = 1; if (o.hh & 2) q.hh = 1;
  if (o.int & 1) p.b[1] = Math.max(-6, p.b[1] - 1); if (o.int & 2) q.b[1] = Math.max(-6, q.b[1] - 1);
  const L = (A, D) => A.mv.map(mv => { if (!mv.c) return {n:mv.n, t:mtype(A, mv)[0], st:1}; const e = est(A, D, mv), sp = o.spread && spreadMv(mv) ? .75 : 1, lo = Math.floor(e.min * sp), hi = Math.floor(e.max * sp); return {n:mv.n, t:mtype(A, mv)[0], min:lo / D.max, max:hi / D.max, acc:e.acc, ko:lo >= D.hp ? 1 : hi >= D.hp ? .5 : 0, sp:sp < 1}; });
  try { return {mine:L(p, q), theirs:L(q, p), sp:[speed(p), speed(q)], hp:[p.max, q.max]}; } finally { B = keep; }
}
let LAUTO = null, LCALC = '', LMAN = '';
const teamKey = () => SRC + '|' + simFmt() + '|' + OPP + '|' + VAR + '|' + PPMAX + '|' + teamSets().map(v => v.m.k + ':' + (v.lv || LVL)).join(',');
/* pref: the lead the team came with (Team tab, team optimizer, tested team). Each lead test is only a few dozen quick battles, so two tests
   often disagree by luck; the team's own lead is kept unless another clearly wins more (4+ wins out of 40) */
async function leadPick(sets, pref) {
  await loadFx();
  const foes = X.bossFoes(OPP, VAR).filter(f => f.m); if (!foes.length || sets.length < 2) return null;
  const N = 40, res = [];
  for (let k = 0; k < sets.length; k++) { const x = await evalTeam(sets, k, N, 4242, 2); res.push({k, w:x.s, wins:Math.round(x.w * N), ef:x.ef}); await new Promise(r => setTimeout(r, 0)); }
  let order = res.slice().sort((a, b) => b.w - a.w), best = order[0], kept = 0;
  const pr = pref != null && pref >= 0 ? res[pref] : null;
  if (pr && pr !== best && best.w - pr.w < .1 && pr.ef - best.ef < .3) { best = pr; kept = 1; order = [pr, ...order.filter(x => x !== pr)]; }
  const lvl = X.capFor(OPP), keep = B, p = mkP(sets[best.k], lvl), q = mkF(foes[0]);
  B = {sides:[side([p]), side([q])], wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
  const bm = (A, D) => { let b = null; for (const mv of usable(A)) { if (!mv.c) continue; const e = est(A, D, mv), sc = e.avg * e.acc; if (!b || sc > b.sc) b = {mv:mv.n, min:e.min / D.max, max:e.max / D.max, sc}; } return b; };
  let o, d, fast;
  try { o = bm(p, q); d = bm(q, p); fast = speed(p) > speed(q); } finally { B = keep; }
  return {k:best.k, wins:best.wins, n:N, next:order[1], first:res[0], foe:foes[0].m.n, o, d, fast, kept, ef:best.ef, efs:res.map(x => x.ef), pref:pr ? pr.k : -1, prefW:pr ? pr.wins : 0};
}
async function leadFor(sets, bi, vi) {
  if (PROG || LCALC || BUSY || NEED || !sets || sets.length < 2) return null;
  PROG = tr('ldsCalc');
  try { return await bg(() => { OPP = bi; VAR = vi; LVL = X.capFor(bi); return leadPick(sets); }); } finally { PROG = ''; const el = document.getElementById('sv'); if (el && !el.hidden) render(); }
}
function advH() {
  if (!B || B.over || NEED) return '';
  const P = act(0), F = act(1); if (!P || !F || P.hp <= 0 || F.hp <= 0 || P.rech || P.chg) return '';
  const bm = (A, D) => { let b = null; for (const mv of usable(A)) { if (!mv.c) continue; const e = est(A, D, mv), sc = e.avg * e.acc; if (!b || sc > b.sc) b = {mv, min:e.min, max:e.max, sc, acc:e.acc}; } return b; };
  const pc = x => Math.round(x * 100) + '%', rg = (lo, hi, m) => { const a = pc(Math.min(1, lo / m)), b = pc(Math.min(1, hi / m)); return a === b ? a : a + '–' + b; };
  const o = bm(P, F), d = bm(F, P), fast = faster(P, F), hint = t => `<p class="adv">💡 ${E(t)}</p>`;
  if (o && fast && o.min >= F.hp && o.acc >= .9) return hint(tr('advKO', LP(P.n), LM(o.mv.n)));
  if (!d || d.min < P.hp || (o && fast && o.min >= F.hp)) return '';
  let best = null;
  for (const m of B.sides[0].mons) {
    if (m === P || m.hp <= 0) continue;
    const dd = bm(F, m), oo = bm(m, F), take = dd ? dd.max / m.hp : 0, off = oo ? Math.min(1, oo.avg / F.hp) : 0, sc = -take + .3 * off;
    if (take < .65 && (!best || sc > best.sc)) best = {m, dd, oo, sc};
  }
  if (best) return hint(tr('advSw', LP(F.n), LP(P.n), LM(d.mv.n), LP(best.m.n), best.dd ? rg(best.dd.min, best.dd.max, best.m.max) : '0%', best.oo ? rg(best.oo.min, best.oo.max, F.max) : '0%'));
  return o ? hint(tr('advNo', LP(F.n), LP(P.n), LM(d.mv.n), LM(o.mv.n))) : '';
}
async function scores(sets, bi, vi, lvl) {
  await loadFx();
  const foes = X.bossFoes(bi, vi).filter(f => f.m), out = [];
  for (let i = 0; i < sets.length; i++) { out.push(foes.map(f => matchup(sets[i], f, lvl))); if (i % 25 === 24) await new Promise(r => setTimeout(r, 0)); }
  return {foes:foes.map(f => f.m.n), S:out};
}
let WI = null, WIB = null;
function wiH(i, live) {
  const keep = B, pc = x => Math.round(Math.min(1, x) * 100) + '%', rr = (a, b) => pc(a) === pc(b) ? pc(a) : pc(a) + '–' + pc(b);
  let mine, F, rows;
  try {
    if (live) { mine = B.sides[0].mons.filter(m => m.hp > 0); F = B.sides[1].mons[i]; }
    else {
      const sets = teamSets(), foes = X.bossFoes(OPP, VAR).filter(f => f.m).map(mkF);
      mine = sets.map(v => mkP(v, LVL)); F = foes[i];
      B = {sides:[side(mine), side(foes)], wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
    }
    if (!F) return '';
    if (F.hp <= 0) return `<p class="mu sm">${E(tr('wiGone', LP(F.n)))}</p>`;
    const bm = (A, D) => { let b = null; for (const mv of usable(A)) { if (!mv.c) continue; const e = est(A, D, mv), sc = e.avg * e.acc; if (!b || sc > b.sc) b = {mv, min:e.min, max:e.max, avg:e.avg, sc}; } return b; };
    rows = mine.map(p => {
      const o = bm(p, F), d = bm(F, p), fast = speed(p) > speed(F), win = o && fast && o.min >= F.hp, dies = d && d.min >= p.hp;
      const sc = (o ? Math.min(o.avg / F.hp, 1.2) * 100 : 0) - (d ? Math.min(d.avg / p.hp, 1.2) * 70 : 0) + (fast ? 15 : 0) + (win ? 60 : 0) + (dies && !win ? -50 : 0);
      return {p, o, d, fast, sc, ko:o && o.min >= F.hp, dies};
    }).sort((a, b) => b.sc - a.sc);
  } finally { B = keep; }
  const li = (r, j) => `<li><b>${E(LP(r.p.n))}</b>${j === 0 ? ' ★' : ''} · <span class="mu">${E(r.fast ? tr('wiFast') : tr('wiSlow'))}</span><br>${E(r.o ? tr('wiHit', rr(r.o.min / F.max, r.o.max / F.max), LM(r.o.mv.n)) : tr('wiNoHit'))}${r.ko ? ' <b>KO</b>' : ''} · ${E(r.d && r.d.max / r.p.max > .05 ? tr('wiTake', rr(r.d.min / r.p.max, r.d.max / r.p.max), LM(r.d.mv.n)) : tr('wiSafe'))}${r.dies ? ' <b class="bad">KO</b>' : ''}</li>`;
  return `<div class="wir"><p class="sm"><b>${E(tr('wiHead', LP(F.n)))}</b></p><ol class="rvl">${rows.map(li).join('')}</ol></div>`;
}
function wiSetupH() {
  const foes = X.bossFoes(OPP, VAR).filter(f => f.m); if (!foes.length || !teamSets().length) return '';
  if (WI != null && WI >= foes.length) WI = null;
  return `<details class="wi"${WI != null ? ' open' : ''}><summary>🔍 ${E(tr('wiT'))}</summary><div class="tb">${foes.map((f, i) => `<button data-q="wi:${i}" class="${WI === i ? 'on' : ''}">${E(LP(f.m.n))}</button>`).join('')}</div>${WI != null ? wiH(WI, false) : ''}</details>`;
}
function wiBattleH() {
  if (!B || B.over) return '';
  const F = B.sides[1].mons;
  return `<details class="wi"${WIB != null ? ' open' : ''}><summary>🔍 ${E(tr('wiB'))}</summary><div class="tb">${F.map((m, i) => `<button data-q="wi:${i}" class="${WIB === i ? 'on' : ''}"${m.hp <= 0 ? ' disabled' : ''}>${E(LP(m.n))}</button>`).join('')}</div>${WIB != null ? wiH(WIB, true) : ''}</details>`;
}
function startLead(key) {
  LCALC = key; PROG = tr('ldsCalc'); render();
  const pref = SRC === 'opt' && OPT ? OPT.lead : SRC === 'gen' && TEAM ? TEAM.lead : -1;
  bg(() => leadPick(teamSets(), pref)).then(info => {
    if (LCALC !== key) return;
    LCALC = ''; PROG = '';
    if (info) { LAUTO = Object.assign({key}, info); if (teamKey() === key) { if (LMAN !== key) LEAD = info.k; if (SRC === 'opt' && OPT && !OPT.ag) OPT.lead = info.k; if (SRC === 'gen' && TEAM) TEAM.lead = info.k; } }
    else LAUTO = {key, k:-1};
    render();
  }).catch(e => { console.error(e); LCALC = ''; PROG = ''; LAUTO = {key, k:-1}; render(); });
}
function leadH(L, sets) {
  const v = sets[L.k]; if (!v) return '';
  const nm = LP(v.m.n), fo = LP(L.foe), pc = x => Math.round(x * 100) + '%', li = t => `<li>${E(t)}</li>`;
  let h = `<div class="lds"><p><b>★ ${E(tr('ldsT', nm))}</b></p><ul class="rvl">` + li(L.wins ? tr('ldsWr', L.wins, L.n) : tr('ldsLow', L.n));
  if (L.kept && L.next) h += li(tr('ldsKept', nm, LP(sets[L.next.k].m.n), L.next.wins, L.n));
  else if (L.pref >= 0 && L.pref !== L.k && sets[L.pref]) h += li(tr('ldsChg', LP(sets[L.pref].m.n), L.prefW, L.n));
  else if (L.next && L.wins) h += li(tr('ldsNext', LP(sets[L.next.k].m.n), L.next.wins, L.n));
  if (L.k !== 0 && L.first && L.wins) h += li(tr('ldsFirst', LP(sets[0].m.n), L.first.wins, L.n));
  if (L.efs) { const z = [L.pref, L.next && L.next.k, 0].find(k => k != null && k >= 0 && k !== L.k && sets[k] && L.efs[k] - L.ef >= .3); if (z != null) h += li(tr('ldEf', LP(sets[z].m.n), pc(L.efs[z]))); }
  if (L.o && L.o.min >= 1) h += li(tr('ldsHitKO', fo, LM(L.o.mv))); else if (L.o && L.o.max > 0) h += li(tr('ldsHit', fo, pc(L.o.min) === pc(Math.min(1, L.o.max)) ? pc(L.o.min) : pc(L.o.min) + '–' + pc(Math.min(1, L.o.max)), LM(L.o.mv))); else h += li(tr('ldsNoHit', fo));
  h += li(L.d && L.d.min >= 1 ? tr('ldsTakeKO', LM(L.d.mv)) : L.d && L.d.max > .05 ? tr('ldsTake', pc(Math.min(1, L.d.max)), LM(L.d.mv)) : tr('ldsTakeNone'));
  h += li(L.fast ? tr('ldsFast', fo) : tr('ldsSlow', fo));
  const why = X.ldWhy ? X.ldWhy(v) : []; if (why.length) h += li(tr('ldGen', nm) + ' ' + why[0] + '.');
  return h + `</ul>${LEAD !== L.k ? `<button data-q="lbest">${E(tr('ldsUse', nm))}</button>` : ''}</div>`;
}
/* leaves the battle on screen and its dice alone. With several cores the results come in while you play on, so whoever calls this must never put back an older battle or dice */
async function evalTeam(sets, lead, n, seed, sc) {
  let w = 0, h = 0, dl = 0, ef = 0, ew = 0, tw = 0; await loadFx(); const av = () => ({w:w / n, h:h / n, dl:dl / n, ef:ef / n, ew:ew / n, tw:tw / n, tn:w ? tw / w : 0}), out = () => { if (!sc) return w / n; const a = av(); a.s = teamSc(a); return sc === 2 ? a : a.s; };
  if (poolGet()) { for (const x of await Promise.all(batMany(n, i => { RNG = mulberry(seed + i * 7919); newBattleS(1, 1, sets, lead); }).map(x => x.p))) { if (x.win) { w++; h += x.h / sets.length; ew += x.ef; tw += x.turn; } dl += x.dl; ef += x.ef; } return out(); }
  const kb = B, kr = RNG;
  for (let i = 0; i < n; i++) {
    RNG = mulberry(seed + i * 7919);
    try { await newBattle(1, 1, sets, lead); while (!B.over) await doTurn(chooseAI(0)); if (B.win) { w++; h += alive(B.sides[0]).filter(m => !m.ally).reduce((a, m) => a + m.hp / m.max, 0) / sets.length; } if (sc) { const F = B.sides[1].mons; dl += F.reduce((a, m) => a + 1 - Math.max(0, m.hp) / m.max, 0) / F.length; const g = leadGone(B); ef += g; if (B.win) { ew += g; tw += B.turn; } } } finally { B = kb; RNG = kr; }
  }
  return out();
}
function greedy(pool, foes, lvl, W) {
  const S = pool.map(v => foes.map(f => matchup(v, f, lvl))), w = foes.map((f, j) => W && W[j] > 0 ? W[j] : 1), ws = w.reduce((a, b) => a + b, 0);
  const tot = S.map(r => r.reduce((a, b, j) => a + w[j] * Math.max(-80, Math.min(160, b)), 0) / ws);
  const order = pool.map((v, i) => i).sort((a, b) => tot[b] - tot[a]);
  const mega = i => !!(pool[i].m.tag || X.MS[pool[i].m.k]), sp = i => pool[i].m.d || pool[i].m.k, og = pool.map(v => X.oneG ? X.oneG(v.m.k, OPP) : null);
  const ok = (t, s, c) => !t.includes(c) && !t.some((j, k) => k !== s && (sp(j) === sp(c) || og[c] && og[j] === og[c])) && !(mega(c) && t.some((j, k) => k !== s && mega(j)));
  const team = [];
  for (const i of order) { if (team.length >= 6) break; if (ok(team, team.length, i)) team.push(i); }
  const lead = t => t.reduce((b, i, k) => S[i][0] > S[t[b]][0] ? k : b, 0);
  return {S, order, ok, team, lead};
}
async function quick(pool, bi, vi, lvl) {
  await loadFx();
  const foes = X.bossFoes(bi, vi).filter(f => f.m); if (pool.length < 1 || !foes.length) return null;
  const g = greedy(pool, foes, lvl);
  const T = g.team.map(i => pool[i]);
  return {sets:X.itUniq ? X.itUniq(T, bi) : T, lead:g.lead(g.team)};
}
async function danger(sets, bi, vi, lvl) {
  await loadFx();
  const foes = X.bossFoes(bi, vi).filter(f => f.m); if (!sets.length || !foes.length) return null;
  const keep = B, P = sets.map(v => mkP(v, lvl)), F = foes.map(mkF);
  B = {sides:[side(P), side(F)], wx:'', wxT:0, tr:0, turn:0, log:[], quiet:1, luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, used:new Set(), actor:-1, fb:{}};
  const best = (A, D) => { let b = null; for (const mv of usable(A)) { if (!mv.c) continue; const e = est(A, D, mv), sc = e.avg * e.acc; if (!b || sc > b.sc) b = {mv:mv.n, min:e.min / D.max, max:e.max / D.max, sc}; } return b; };
  try {
    return foes.map((f, j) => { const q = F[j]; return {n:f.m.n, lv:f.lv, t:f.m.t, rows:P.map(p => {
      const o = best(p, q), d = best(q, p), sp = speed(p), sq = speed(q);
      return {n:p.m.n, lv:p.lv, off:o, def:d, fast:sp > sq, tie:sp === sq};
    })}; });
  } finally { B = keep; }
}
/* risky is only suggested where it still wins: if it ends up weak, the safe search gets a try too, and wins clearly more often = it is the answer */
const OPM = {}; /* the last team found per boss */
async function optimize(...a) {
  const pr = a[2]; if (STY() === 'fast') a[2] = (x, n) => pr(x, n * 2);
  const r = await optimize0(...a); a[2] = (x, n) => pr(n + x, n * 2); if (!r || r.sty !== 'fast' || r.wr >= .9) return r;
  const k = STYT; let q = null; STYT = 'safe'; try { q = await optimize0(...a); } finally { STYT = k; }
  return q && q.wr > r.wr + .08 ? Object.assign(q, {no:1}) : r;
}
async function optimize0(pool, lvl, prog, W, nc, start, cfg) {
  cfg = cfg || {};
  await loadFx();
  const foes = X.bossFoes(OPP, VAR).filter(f => f.m); if (!pool.length || !foes.length) return null;
  const {S, order, ok, team, lead} = greedy(pool, foes, lvl, W);
  const N = cfg.N || 40, SEED = 1234, ev = t => evalTeam(t.map(i => pool[i]), lead(t), N, SEED, 1);
  let best = team.slice(), bw = await ev(best); const gw = bw;
  /* a team you already have may be the better starting point, and so may what the other side of the safe / risky switch found: safe must never win less only because its search went another way */
  const om = OPM[OPP + '|' + VAR], tried = [start, om && om.map(k => pool.findIndex(v => v.m.k === k))];
  for (const s of tried) if (s && s.length === best.length && s.every((i, a) => i >= 0 && s.indexOf(i) === a)) { const sw = await ev(s); if (sw > bw) { best = s.slice(); bw = sw; } }
  /* a weighted foe (⚠️ button): later swaps may not lose the team's best answer to it */
  const fk = cfg.keepW && W ? W.indexOf(Math.max(...W)) : -1, cov = t => fk < 0 ? 0 : Math.max(...t.map(i => S[i][fk])), c0 = cov(best);
  const P = cfg.passes || 3, K = nc || 14, one = P * best.length * K + 1; let step = 0, late = 0; const total = one * 2; /* the second half: only if the first search ends weak */
  const tick = async () => { if (++step % 3 === 0) { prog(Math.min(step, total), total); await new Promise(r => setTimeout(r, 0)); if (cfg.stop && cfg.stop()) return true; } return false; };
  /* one Pokémon after the other is swapped for a better one, until nothing helps */
  const climb = async (b, w0, P) => {
    const cand = order.filter(i => !b.includes(i)).slice(0, K);
    for (let pass = 0; pass < P; pass++) {
      let imp = false;
      for (let s = 0; s < b.length; s++) for (const c of cand) {
        if (await tick()) return null; if (late && Date.now() > late) return [b, w0];
        if (!ok(b, s, c)) continue;
        const t = b.slice(); t[s] = c; if (cov(t) < c0) continue; const w = await ev(t);
        if (w > w0) { b = t; w0 = w; imp = true; }
      }
      if (!imp) break;
    }
    return [b, w0];
  };
  const r1 = await climb(best, bw, P); if (!r1) return null; [best, bw] = r1;
  /* still weak: it may be a dead end where no single swap helps. Look at mixed teams and go on from the best two (at most about 20 seconds more) */
  if (order.length > best.length + 1 && (await evalTeam(best.map(i => pool[i]), lead(best), N, SEED)) < .85) { late = Date.now() + 20000;
    step = one;
    const R = mulberry(SEED + 77), top = order.slice(0, 40), T = [];
    for (let k = 0; k < 40; k++) { const o = top.slice(), t = []; while (o.length && t.length < best.length) { const c = o.splice(Math.floor(R() * o.length), 1)[0]; if (ok(t, t.length, c)) t.push(c); } if (t.length !== best.length || cov(t) < c0) continue; if (await tick()) return null; T.push([t, await ev(t)]); }
    T.sort((a, b) => b[1] - a[1]); for (const [t, w] of T.slice(0, 2)) { const r = await climb(t, w, P); if (!r) return null; if (r[1] > bw) [best, bw] = r; }
  }
  prog(total, total); await new Promise(r => setTimeout(r, 0)); if (cfg.stop && cfg.stop()) return null;
  const sets = X.itUniq ? X.itUniq(best.map(i => pool[i]), OPP) : best.map(i => pool[i]);
  let L = lead(best), lw = -1, ix = null;
  /* two or three at once: the best pair or trio is tested, and the battle starts with exactly those */
  if (simFmt() !== 's') { const kp = PROG; let q = null; try { q = await leadPick2(sets, () => {}); } finally { PROG = kp; } if (q && q.ix) { ix = q.ix.slice(); L = ix[0]; } }
  if (!ix) for (let k = 0; k < sets.length; k++) { const w = await evalTeam(sets, k, Math.max(N, 24), SEED + 1, 1); if (w > lw) { lw = w; L = k; } }
  let z = await evalTeam(sets, ix || L, 200, 99991, 2), out = {sets, lead:L, ix}, ks = best.map(i => pool[i].m.k);
  /* what the other side of the switch found for the same Pokémon, in the same 200 battles: if it is better by this side's own measure, it is the answer here too */
  const mk = OPP + '|' + VAR, pk = pool.map(v => v.m.k).sort().join(), oth = OPM[mk + (STY() === 'fast' ? 'safe' : 'fast')]; if (oth && oth.pk === pk && teamSc(oth.z) > teamSc(z) + .002) ({z, out, ks} = oth);
  const same = oth && oth.pk === pk && oth.ks.slice().sort().join() === ks.slice().sort().join() ? 1 : 0; OPM[mk] = ks; OPM[mk + STY()] = {z, out, ks, pk};
  return Object.assign({}, out, {same, wr:z.w, ef:z.ef, tn:z.tn, h:z.w ? z.h / z.w : 0, sty:STY(), greedy:gw});
}
async function runOpt(W, P, all) {
  if (PROG) return;
  const pool = P || X.pool(OPP, OPREAL);
  if (pool.length < 3) { render(); return; }
  PROG = tr('opProg', 0, 1); render();
  try { await bg(async () => {
    const lvl = X.capFor(OPP), cur = teamSets(), base = cur.length ? await evalTeam(cur, Math.min(LEAD, cur.length - 1), 200, 99991) : null;
    const r = await optimize(pool, lvl, (a, b) => { PROG = tr('opProg', a, b); const el = document.querySelector('#sv [role=status]'); if (el) el.textContent = PROG; }, W, 0, cur.map(v => pool.findIndex(x => x.m.k === v.m.k)), W ? {keepW:1} : null);
    if (r) OPT = Object.assign(r, {opp:OPP, vr:VAR, base, all:!!all});
  }); } catch (e) { console.error(e); }
  PROG = ''; render();
  const x = document.getElementById('sopt'); if (x) x.scrollIntoView({block:'start', behavior:'smooth'});
}
/* fix my weak spot (a hack's boss): every Pokémon you can have by then in place of each of yours, by playing. Fewer and fewer swaps, more and more battles;
   the best few and your team as it is then play the same fresh battles, so a lucky swap can't win by luck alone */
let WSO = null; const WSR = [[3, 40], [8, 12], [24, 4]], WSN = 200, wsKey = () => teamKey() + '|' + simFmt() + '|' + OPP + '|' + VAR;
async function wsRun() {
  if (PROG) return; const cur = teamSets().slice(), key = wsKey(), n0 = cur.length; if (n0 < 2 || OPP < 0) return;
  let pool = []; const own = new Set();
  try { const mine = [...(X.real().length ? X.pool(OPP, true) : []), ...(X.boxN() ? X.pool(OPP, false) : [])]; for (const v of [...mine, ...X.availPool(OPP)]) { if (!v || !v.m || pool.some(x => x.m.k === v.m.k)) continue; pool.push(v); if (mine.includes(v)) own.add(v.m.k); } } catch (e) { console.warn(e); }
  const say = p => { PROG = tr('wkProg', Math.round(p * 100)); const el = document.querySelector('#sv [role=status]'); if (el) el.textContent = PROG; };
  PROG = tr('wkProg', 0); WSO = null; render();
  try { await bg(async () => {
    await loadFx(); const lvl = X.capFor(OPP), foes = X.bossFoes(OPP, VAR).filter(f => f.m), lead = simFmt() !== 's' ? curLead(cur).slice() : Math.min(LEAD, n0 - 1); if (!foes.length || !pool.length) return;
    const {order} = greedy(pool, foes, lvl), sp = m => m.d || m.k, mega = v => !!(v.m.tag || X.MS[v.m.k]); let C = [];
    for (const j of order.filter(j => !cur.some(v => v.m.k === pool[j].m.k)).slice(0, 30)) for (let i = 0; i < n0; i++) { const v = pool[j]; if (cur.some((x, y) => y !== i && (sp(x.m) === sp(v.m) || (mega(x) && mega(v)) || X.oneG && X.oneG(v.m.k, OPP) && X.oneG(v.m.k, OPP) === X.oneG(x.m.k, OPP)))) continue; C.push({i, v, sets:cur.map((x, y) => y === i ? v : x), w:0, n:0}); }
    if (!C.length) return; const tot = WSR.reduce((t, [n], r) => t + n * (r ? Math.min(C.length, WSR[r - 1][1]) : C.length), 0) + WSN * 5; let done = 0;
    const play = async (L, n, seed) => { const one = async c => { const x = await evalTeam(c.sets, lead, n, seed, 2); c.w += x.w * n; c.e = (c.e || 0) + x.ef * n; c.s = (c.s || 0) + x.s * n; c.n += n; done += n; say(done / tot); await new Promise(r => setTimeout(r, 0)); };
      if (poolGet()) for (let i = 0; i < L.length; i += 8) await Promise.all(L.slice(i, i + 8).map(one)); else for (const c of L) await one(c); };
    let sd = 5100; for (const [n, k] of WSR) { await play(C, n, sd++); C.sort((a, b) => b.s / b.n - a.s / a.n); C = C.slice(0, k); }
    const base = {sets:cur, w:0, n:0}; C.forEach(c => { c.w = c.n = c.e = c.s = 0; }); await play([base, ...C], WSN, 77777);
    const p = c => c.w / c.n, se = c => 1.96 * Math.sqrt((p(c) * (1 - p(c)) + p(base) * (1 - p(base))) / WSN);
    WSO = {key, base:p(base), n:WSN, L:C.filter(c => p(c) - p(base) > Math.max(.02, se(c)) && (c.e - base.e) / WSN < (STY() === 'fast' ? .8 : .4)).sort((a, b) => b.s - a.s).slice(0, 2).map(c => ({i:c.i, v:c.v, sets:c.sets, w:p(c), er:se(c), own:own.has(c.v.m.k)}))};
  }); } catch (e) { console.error(e); }
  PROG = ''; render(); const x = document.getElementById('wsx'); if (x) x.scrollIntoView({block:'center', behavior:'smooth'});
}
function wsH(sets) {
  if (sets.length < 2 || OPP < 0) return ''; const r = WSO && WSO.key === wsKey() ? WSO : null, pc = x => Math.round(x * 100), go = c => `<div class="bar"><button data-q="wsgo" class="${c}"${PROG ? ' disabled' : ''}>🔧 ${E(tr('wkGo'))}</button></div>`;
  const pic = v => X.spr ? X.spr(v.m) : '';
  const out = !r ? '' : !r.L.length ? `<p class="adv">👍 ${E(tr('wkNone', pc(r.base), r.n))}</p>` : r.L.map((x, j) => `<div class="adv"><p><b>${j ? '🥈' : '🔧'} ${E(tr('wkSwap', LP(sets[x.i].m.n), LP(x.v.m.n)))}</b>${x.own ? ` <small>✅ ${E(tr('wkOwn'))}</small>` : ''}</p><p class="sm"><b>${E(tr('wkRes', pc(r.base), pc(x.w), r.n, Math.max(1, Math.round(x.er * 100))))}</b></p><p class="mu sm">${E(LI(x.v.i || ''))} · ${E(LA(x.v.ab ? x.v.ab.n : ''))} · ${E(X.LN ? X.LN(x.v.nat) : x.v.nat)} · ${(x.v.mv || []).slice(0, 4).map(m => E(LM(m.n))).join(' · ')}</p><div class="bar"><button data-q="wsok:${j}" class="on">✅ ${E(tr('wkOk'))}</button></div></div>`).join('');
  return `<div id="wsx"><h3 class="oph">${E(tr('wkT'))}</h3><p class="mu sm">${E(tr('wkP'))}</p>${out}${go('')}</div>`;
}
/* ---------- "Live": a real battle on the player's screen (engine/live.js) ----------
   d = {me: your sets, a: who is out, hp: [share of HP left per Pokémon], st: [status], b: stages of the one that is out, foe: [rows like X.bossFoes], fa, fhp, fst, fb, mega: already used, wx, turn, rep: 1 = somebody has to be sent in, prob: weaken only (catch it), bag: healing items [{n, hp, cure}] the player has (answer: bag = name; only if that is clearly better than every move and switch), odds: n = only how often this battle is won from here ({w, v: share still standing}, n test battles), last / flast: the move used last by the one that is out (Choice items lock it in), early(x): the quick answer before the test battles, left(): how many ms the test battles may still take (<= 0 = the player is waiting)}
   wanted() = is the answer still needed? -> {mi | sw, g: goal, t: one sentence, w: share of the test battles won, dng: could faint this turn, by: the move, alts: who else could come in [{sw, w}], nx: after a switch the move for the one that comes in, alm: the best attack if switching is better {n, w}} or null */
async function watch(d, wanted) {
  await loadFx(); const kb = B, kr = RNG, kn = NEED, km = MEGA, ks = SFP, kp = PSEL; let base, q, P, F;
  const set = () => { B = base; NEED = d.rep ? {slot:null} : null; MEGA = 1; PSEL = null; }, back = () => { B = kb; NEED = kn; MEGA = km; SFP = ks; PSEL = kp; RNG = kr; }, put = (m, h, st, b) => { m.hp = h == null ? m.max : h <= 0 ? 0 : Math.max(1, Math.round(m.max * Math.min(1, h))); if (st) { m.s = st; if (st === 'slp') m.sT = 2; } if (b) m.b = b.slice(); };
  try {
    RNG = mulberry(7070 + (d.turn || 0)); const all = [...X.BYK.values()];
    const me = d.me.map((v, i) => { const m = mkP(v, v.lv); m.si = i; const st0 = X.MS[m.m.k]; if (st0 && !d.mega) { const bm0 = X.BYK.get(m.m.hb) || all.find(x => x.d === m.m.d && !x.tag); if (bm0) { const ra = v._real && v._real.ab && v._real.ab.n, a = ra ? {n:ra} : X.AB[bm0.a[0]], st = X.stats(bm0, m.lv, m.nat, m.ev, m.iv); Object.assign(m, {m:bm0, n:bm0.n, t:bm0.t.slice(), st, max:st[0], hp:st[0], it:st0, it0:st0}); if (a) { m.abN = a.n; m.ab = X.norm(a.n); m.abB = a.n; } } } put(m, (d.hp || [])[i], (d.st || [])[i], i === d.a ? d.b : null); return m; });
    const foes = d.foe.map((f, i) => { const m = mkF(f); put(m, (d.fhp || [])[i], (d.fst || [])[i], i === d.fa ? d.fb : null); return m; });
    const A = side(me), Z = side(foes); A.a = d.a; A.act = [d.a]; Z.a = d.fa; Z.act = [d.fa]; if (d.mega) A.mega = 1; if (foes.some(m => m.m.tag === 'Mega')) Z.mega = 1;
    base = {sides:[A, Z], fmt:'s', wx:d.wx || '', wxT:d.wx ? 3 : 0, ter:'', terT:0, tr:0, turn:d.turn || 1, log:[], quiet:1, autoP:1, over:0, win:0, fb:{}, opp:0, rec:[], reps:[], luck:{crit:[0,0], miss:[0,0], para:[0,0], fl:[0,0], self:[0,0]}, dmgBy:{}, koBy:{}, sweep:{}, fsetup:{}, hazD:0, used:new Set(), actor:-1, pMiss:0, pFail:0, fUsed:null, lead:0, firsts:[], review:null, dmv:{}, smv:{}};
    /* locked in by a Choice item: only the move used last can come */
    for (const [m, n] of [[me[d.a], d.last], [foes[d.fa], d.flast]]) if (m && n && !d.rep) { const mv = m.mv.find(x => x.n === n); if (mv && chL(m)) m.lock = mv.k; }
    set(); fabSet(); P = act(0); F = act(1); if (!F || F.hp <= 0 || !d.rep && P.hp <= 0) return null;
    if (d.odds) { const o = {auto:1, w:0, n:0, s:0, v:0}, on = () => !wanted || wanted(); SFP = SAFE(); const p = rollMany(base, on, [{o, n:d.odds, k0:0}], (x, c, k) => { set(); SFP = SAFE(); return rollAct(base, x, c, 6060, k, null); }, () => ({o:{auto:1}, seed:6060, ctx:null}), () => {}); if (poolGet()) back(); return (await p) && o.n ? {w:o.w / o.n, v:o.v / o.n, n:o.n} : null; }
    /* a wild Pokémon you want: the hardest hit that surely leaves it standing, false swipe and sleep or paralysis first */
    if (d.prob) { const L = usable(P).filter(mv => mv.c && !((fx(mv)[8] || 0) > 50)).map(mv => ({mv, e:est(P, F, mv)})).filter(x => x.e.max > 0), ok = L.filter(x => x.e.max * (GN < 6 ? 2 : 1.5) < F.hp || x.mv.k === 'falseswipe').sort((a, b) => b.e.avg - a.e.avg)[0], sl = !F.s && usable(P).find(mv => !mv.c && ['slp', 'par'].includes(AIL[fx(mv)[6]]) && !whyNot(P, F, mv) && mv.a >= 70), low = F.hp / F.max, danger = L.length && !ok;
      const dn = usable(F).filter(mv => mv.c && est(F, P, mv).max >= P.hp)[0]; return {catch:1, use:low > .35 ? ok ? ok.mv.n : '' : sl ? sl.n : '', st:low <= .35 && sl ? 1 : 0, ko:danger ? 1 : 0, dng:dn ? 1 : 0, by:dn ? dn.n : ''}; }
    const opts = d.rep ? bench(0).map(i => ({sw:i})) : actOpts(); if (!opts.length) return null; q = d.rep ? coachRep(F) : coach(P, F); if (q && q.mi == null && q.sw == null) q = null;
    /* what the one that comes in does then: the coach's move for it, else its hardest hit */
    const then = i => { const a0 = A.a, n0 = NEED; try { A.a = i; A.act = [i]; NEED = null; const M = me[i], c = coach(M, F), u = usable(M), v = c && c.sw == null && c.mi != null ? M.mv[c.mi] : u.filter(x => x.c).map(x => [est(M, F, x).avg, x]).sort((x, y) => y[0] - x[0]).filter(x => x[0] > 0).map(x => x[1])[0]; return v ? v.n : ''; } catch (e) { return ''; } finally { A.a = a0; A.act = [a0]; NEED = n0; } };
    const say = (o, sure) => { const x = o && sayOpt(o, d.rep ? null : P, sure); return x ? {mi:o.mi, sw:o.sw, st:o.st, g:x.g, t:x.t, safe:x.safe, nx:o.sw != null ? then(o.sw) : ''} : null; }, th = d.rep ? null : thrOf(P, [F]), dng = th ? {dng:1, by:th.mv.n} : {}; let o = q && opts.find(x => sameOpt(x, q)) || opts[0]; const quick = say(o, 0);
    /* a sure knock-out before the other one can move, or only one thing to do: nothing to test */
    if (opts.length < 2 || quick && quick.safe) return Object.assign(quick || {}, dng); if (quick && d.early) d.early(Object.assign({}, quick, dng));
    const sf = SAFE();
    /* from the bag: the smallest one that is enough, else the strongest; something against burn, poison and so on */
    if (d.bag && !d.rep) { const miss = P.max - P.hp, H = d.bag.filter(x => x.hp).sort((a, b) => a.hp - b.hp || !!a.cure - !!b.cure), h = miss > P.max * .3 ? H.find(x => x.hp >= miss * .9) || H[H.length - 1] : null, c = P.s && !(h && h.cure) ? d.bag.filter(x => x.cure).sort((a, b) => (a.hp || 0) - (b.hp || 0))[0] : null; for (const x of [h, c]) if (x) opts.push({bag:x}); }
    const R = opts.map(x => Object.assign(x, {w:0, n:0, s:0, v:0, sf, out:d.rep && repOut(x.sw, null) ? 1 : 0})), sd = 4040 + (d.turn || 0) * 31, T0 = Date.now(), on = () => !wanted || wanted();
    const go = async (L, n, k0) => { set(); SFP = sf; /* without workers the play-outs run in here */ try { const p = rollMany(base, on, L.map(x => ({o:x, n, k0})), (x, c, k) => { set(); SFP = sf; return d.rep ? rollRep(base, x.sw, null, c, sd, k) : rollAct(base, x, c, sd, k, null); }, x => d.rep ? {sw:x.sw, slot:null, seed:sd} : {o:{mi:x.mi, k:x.k, sw:x.sw, st:x.st, mega:x.mega, bag:x.bag}, seed:sd, ctx:null}, () => {}); if (poolGet()) back(); return await p; } finally { back(); } };
    /* in small rounds: when the player has to choose now (left() <= 0) what is there has to do; the first round always counts */
    const left = d.left || (() => 2500 - (Date.now() - T0)); let ext = R; const N = R.filter(x => !x.bag), bagL = R.filter(x => x.bag);
    /* the time is up: what there is so far is shown at once; with `more` the rest is still played (that many ms at most) and replaces it, a handful of battles is not enough to tell two good choices apart */
    /* a switch costs a turn and has to be worth it: as long as an attack does (nearly) as well in the test battles, the attack is the tip. The fewer battles, the clearer it has to be */
    const atk = () => d.rep ? null : N.filter(x => x.sw == null && !x.st).sort(simSort)[0], pick = () => { const pk = simPick(N, q), b = pk.o, a = b.sw != null && !sf && atk(); if (a) { const n = Math.min(a.n, b.n); if (wr(b) - wr(a) <= (n > 79 ? .03 : n > 39 ? .05 : n > 23 ? .08 : .12)) { pk.o = a; pk.kept = q && sameOpt(a, q) ? 1 : 0; } } return pk; };
    const res = () => { set(); R.sort(simSort); N.sort(simSort); const pk = pick(), b = pk.o; if (b.n >= 24) tb = b; const mo = b.sw != null && !d.rep && N.find(x => x.sw == null && !x.st); return Object.assign(say(b, !pk.kept) || quick, dng, {w:wr(b), alts:N.filter(x => x !== b && x.sw != null).slice(0, 3).map(x => ({sw:x.sw, w:wr(x)})), alm:mo && P.mv[mo.mi] ? {n:P.mv[mo.mi].n, w:wr(mo)} : null}); }, wr = x => x.w / Math.max(1, x.n); let told = 0, tb = null;
    for (const [n, k0] of [[4, 0], [8, 4], [12, 12], [16, 24], [40, 40]]) { if (k0 > (d.more ? 4 : 0) && left() <= 0) { if (!d.more || !d.early || left() < -d.more) break; if (!told) { told = 1; try { d.early(res()); } finally { back(); } } } if (k0 === 12) { ext = N.slice().sort(simSort).slice(0, 3); const qo = q && R.find(x => sameOpt(x, q)); if (qo && !ext.includes(qo)) ext.push(qo); const ao = atk(); if (ao && !ext.includes(ao)) ext.push(ao); const bb = bagL.slice().sort(simSort)[0]; if (bb) ext.push(bb); } if (!(await go(ext, n, k0))) return null; }
    set(); R.sort(simSort); N.sort(simSort); const pk = pick(); /* what is on the screen already only changes for something clearly better */ if (tb && pk.o !== tb && !(tb.sw != null && pk.o.sw == null) && (sf ? simRank(pk.o) - simRank(tb) < .03 : wr(pk.o) - wr(tb) < .05)) pk.o = tb; const b = pk.o, mo = b.sw != null && !d.rep && N.find(x => x.sw == null && !x.st), g = bagL.filter(x => x.n >= 24).sort(simSort)[0];
    if (g && b.n >= 24 && (sf ? simRank(g) - simRank(b) > .05 : wr(g) - wr(b) > (g.n < 40 ? .12 : .09))) { const at = b.sw == null ? b : N.find(x => x.sw == null && !x.st); return Object.assign({bag:g.bag.n}, dng, {w:wr(g), alts:N.filter(x => x.sw != null).slice(0, 3).map(x => ({sw:x.sw, w:wr(x)})), alm:at && P.mv[at.mi] ? {n:P.mv[at.mi].n, w:wr(at)} : null}); }
    if (d.all) { const z = simPick(N, q).o; return {z:{mi:z.mi, sw:z.sw, st:z.st, k:z.k}, R:R.map(x => ({mi:x.mi, sw:x.sw, st:x.st, k:x.k, n:x.n, w:x.w, v:x.v, sc:x.sc || 0})), b:{mi:b.mi, sw:b.sw, st:b.st, k:b.k}, q:q && {mi:q.mi, sw:q.sw, st:q.st, k:q.k}, kept:pk.kept}; }
    return Object.assign(say(b, !pk.kept) || quick, dng, {w:wr(b), alts:N.filter(x => x !== b && x.sw != null).slice(0, 3).map(x => ({sw:x.sw, w:wr(x)})), alm:mo && P.mv[mo.mi] ? {n:P.mv[mo.mi].n, w:wr(mo)} : null});
  } catch (e) { console.warn('live', e); return null; } finally { back(); }
}
return {
  render, watch, _w:WK, par:() => !!poolGet(), judge, targetsFoe,
  danger, quick, leadFor, leadFor2, scores, duel, duelVs, duelVsH, testedFor, ttUse, howFor, leadTest, bossVs, faints, heals, useVs,
  vSync() { bgEdit(() => { if (OPP >= 0 && !B) VAR = X.BV[OPP] || 0; }); },
  /* for a game pack's own setup screen: the battle format (s, d, t, r) and whether a battle is on screen */
  setFmt(f) { bgEdit(() => { SFMT = f || ''; if (!(B && !B.quiet)) { B = null; RES = null; NEED = null; } }); },
  calcVs(v, f, o) { return calcVs(v, f, 50, o); },
  /* a finished battle as data (seed, your actions and switch picks, lead) and playing it back: the same seed gives the same battle */
  replayData() { return B && !B.quiet && B.over && B.acts && B.seed != null ? {s:B.seed, a:B.acts, p:B.picks, f:B.fa, l:B.lead, w:B.win, t:B.turn} : null; },
  async playReplay(d) { RES = null; NEED = null; VIEW = null; SKIP = 0; BUSY = 1; REPLAY = {picks:(d.p || []).slice(), i:0, f:d.f}; SEEDNEXT = d.s >>> 0;
    try { await newBattle(0, 0, undefined, d.l); for (const c of d.a || []) { if (B.over) break; await doTurn(actDec(c)); } } finally { REPLAY = null; }
    try { faintOrder(B.log, 0); B.rpl = 1; B.hr = 1; HPV = new WeakMap(); B.pl = B.log.length; if (B.over) await rewatch(); } finally { BUSY = 0; render(); }
    return B.over ? {w:B.win, t:B.turn} : null; },
  /* a report's code back into the battle it came from (tools/bb2/replay_turn.js): returns whether it matches the reported HP */
  async loadRep(d) {
    await loadFx(); const mk = x => ({m:X.BYK.get(x.k), n:X.BYK.get(x.k).n, lv:x.lv, ab:x.ab, it:x.it, mv:x.mv, nat:x.nat, ev:x.ev, iv:x.iv || null, g:x.g, t:X.BYK.get(x.k).t});
    X.foeLead = null; X.bossFoes = () => d.fo.map(mk); OPP = d.o; VAR = d.r; SFMT = d.F || ''; LVL = d.lv; PPMAX = d.pp; SRC = 'gen'; LEAD = Array.isArray(d.ld) ? d.ld[0] : d.ld;
    TEAM = {all:d.me.map(v => ({m:X.BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, lv:v.lv, iv:v.iv, _real:v.ra ? {ab:{n:v.ra}} : undefined})), PL:d.lv, bi:d.o, lead:LEAD};
    const full = !d.at, A = full ? d.a : d.a.slice(0, d.at - 1); NEED = null; PSEL = null; RSEL = null; VIEW = null; SKIP = 1; BUSY = 1; SEEDNEXT = d.s >>> 0; REPLAY = {picks:(d.p || []).slice(), i:0, f:d.f, stop:full && d.need ? 1 : 0};
    await newBattle(0, 0, undefined, d.ld);
    for (const c of A) { if (B.over) break; const p = doTurn(actDec(c)).then(() => 1); while (!(await Promise.race([p, new Promise(r => setTimeout(r, 25))])) && !NEED); if (NEED) break; }
    REPLAY = null; BUSY = 0; if (d.ps && full) PSEL = {k:0, acts:[], mv:null}; if (PSEL) d.ps.L.forEach((o, i) => { PSEL.acts.push(o ? optAct(o, B.sides[0].mons[B.sides[0].act[i]]) : null); PSEL.k = i + 1; });
    else if (multi() && B.fmt !== 'r') PSEL = {k:0, acts:[], mv:null};
    return {ok:!full || repCk() === d.ck, turn:B.turn, need:!!NEED};
  },
  repText:() => (!B || B.quiet ? '' : bugTxt()),
  /* every option of this turn played out n times */
  async repTest(n, seed, d) {
    const base = B, sd = B.sides[0], M = multi(), ctx = M && PSEL ? {k:PSEL.k, prev:PSEL.acts.map((a, j) => actOpt(a, sd.mons[sd.act[j]]))} : null, out = [];
    const L = NEED ? bench(0, NEED.slot).map(i => ({sw:i})) : actOpts(), sm = (a, b) => a && b && (a.sw == null ? null : a.sw) === (b.sw == null ? null : b.sw) && (a.sw != null || (a.mi === b.mi && (a.tg == null || b.tg == null || a.tg === b.tg)));
    for (const o of L) { const r = NEED ? await rollRep(base, o.sw, NEED.slot, n, seed, 0) : await rollAct(base, o, n, seed, 0, ctx); const h = (d.R || []).find(x => sm({sw:x[0], mi:x[1], tg:x[2]}, Object.assign({}, o, {mi:o.mi == null ? null : o.mi, tg:o.tg == null ? null : o.tg}))); out.push({t:NEED ? 'Switch to ' + sd.mons[o.sw].n : optLab(o), w:r.w, n:r.n, my:sm(d.my, o) ? 1 : 0, phone:h ? h[3] + '/' + h[4] : ''}); }
    return out;
  },
  get rpl() { return !!(B && B.rpl); }, stats:(v, f) => { const p = mkP(v, 50); return p.st; }, matchup(v, f) { return matchup(v, f, 50); }, load: loadFx,
  get fmt() { return simFmt(); }, get live() { return !!(B && !B.quiet); }, get busy() { return !!(PROG || BUSY); },
  gauntlet(o) { pvLeave(); GNT = Object.assign({i:0, c:null, nh:0}, o); GNT.mk(0); OPP = X.CI; VAR = X.BV[OPP] || 0; B = null; },
  focus(bi, vi, opt) { pvLeave(); bgEdit(() => { OPP = bi; VAR = vi == null ? (X.BV[bi] || 0) : vi; SFMT = ''; if (SRC === 'gen' && !X.oppH) LVL = X.capFor(bi); B = null; RES = null; NEED = null; }); loadFx(); render(); if (opt) { readSetup(); runOpt(); } },
  useReal() { bgEdit(() => { if (X.real().length) { SRC = 'real'; LEAD = 0; if (!(B && B.pvp)) { B = null; NEED = null; } RES = null; loadFx(); } }); render(); },
  setLead(i) { bgEdit(() => { if (!TEAM) return; TEAM.lead = i; if (SRC === 'gen') LEAD = i; }); },
  setTeam(all, PL, bi, lead, def, keep) { bgEdit(() => { const N = {all, PL, bi, lead, st:X.oppH ? null : bi >= 0 ? stgOf(bi) : X.st(), own:all.some(v => !v._g) ? 1 : 0}; TEAM0 = N; FITK = ''; if (keep && TEAM) { if (!TEAM.fit) TEAM = N; return; } TEAM = N; SRC = 'gen'; OPP = bi >= 0 ? bi : def; VAR = X.BV[OPP] || 0; LVL = Math.max(1, Math.min(100, PL)); LEAD = lead; if (!(B && B.pvp)) { B = null; NEED = null; } RES = null; loadFx(); }); },
  pvp(room, y) { pvOpen(room, y); }, get pv() { return PVP; },
  get bg() { return !!BG; },
  redraw() { if (B) render(); },
  teamSc, sty:STY, styH, styRes, _test: {STW, canGim, gimPrev, gimMv, gimF, fx, setSty(s) { STYT = s || null; }, boost, turnM:turnMulti, net:() => NET, setNet(n) { NET = n; }, setVal(n) { Object.assign(VNET, n); }, setPNP(o) { Object.assign(PNP, o); }, polRate, hintReset() { ACTSIM = null; REPSIM = null; CBM = null; CBRo = null; }, batMany, wireB, newBattleS, batRes, doTurn, chooseAI, unwire, mulberry, rng(f) { if (f) RNG = f; return RNG; }, pool:() => POOL, poolOff, rollMany, evalSeq(...a) { const p = POOL, x = POOLX; POOL = null; POOLX = 1; return evalTeam(...a).finally(() => { POOL = p; POOLX = x; }); }, think, masked, entry, sendIn, hurt, fabSet, setPLN(o) { Object.assign(PLN, o); }, get PLN() { return PLN; }, posVal, simCopy, score, usable, actOpts, rollAct, simRank, simPick, optAct, careful, SFK, sfp(v) { SFP = v; }, seed(n) { RNG = n == null ? Math.random : mulberry(n); }, get B() { return B; }, setAI(a, b) { AIV = [a, b]; }, mist(on) { MIST = on ? {c:{}, act:[0, 0]} : null; return MIST; }, setEK(o) { EK = Object.assign({sash:1, berry:1, spread:1}, o || {}); }, X, getMv, trapped, speed, effOf, mtype, accOf, mon, megaCheck, side, setB(b) { B = b; }, setDSW(o) { DSW = Object.assign({take:.5, hit:.3, hp:.6}, o || {}); }, setK(o) { AIK = Object.assign({tw:0, tr:0, pr:0, p2:0, su:0, hh:0}, o || {}); }, evalTeam, optimize, teamSets, review, coach, coachRep2, pickSwitch, foeLikely, est, calc, critChance, newBattle, doTurn, chooseAI, autoRun, act, field, adjFoes, allies, pickTargets, setFmt(f) { SFMT = f; }, setOpp(i, v) { OPP = i; VAR = v; SFMT = ''; LVL = X.capFor(i); }}
};
};
