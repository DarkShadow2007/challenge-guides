// Writes public/main/play/index.html (the guide of one main game, ?g=emerald) from the Boundless Black 2 page, so both always have the same screens.
// Run it after every change of public/bb2/index.html. The list of games is public/main/index.html, written by hand.
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public/');
let h = fs.readFileSync(P + 'bb2/index.html', 'utf8');
const R = (a, b, n = 1) => { const c = h.split(a).length - 1; if (c !== n) throw new Error(c + 'x ' + a.slice(0, 80)); h = h.split(a).join(b); };
R('href="look.css"', 'href="../../bb2/look.css"');
R('<script src="game-bb2.js"></script>', '<script src="../packs.js"></script><script src="../list.js"></script><script src="../trainers.js"></script><script src="../game.js"></script>');
h = h.replace(/<script src="(i18n[^"]*|sim|world|engine\/[^"]*)(\.js)?"><\/script>/g, (m, f) => `<script src="../../bb2/${f.replace(/\.js$/, '')}.js"></script>`);
R('<script src="../lang.js" data-p="base,start" data-k="b2:lang"></script>', '');
R('<script src="../../bb2/world.js"></script>', '<script src="../i18n-main.js"></script><script src="../../lang.js" data-p="base,start,main" data-k="mg:lang"></script><script src="../../bb2/world.js"></script>');
R('<script src="../icons.js"></script><script src="../tour.js"></script><script src="../i18n-tour.js"></script><script src="../names.js"></script><script src="../i18n-ask.js"></script><script src="../ask.js"></script><script src="../cast.js"></script><script src="../scene.js"></script><script src="../bfx.js"></script><script src="../cries.js"></script>', '<script src="../../icons.js"></script><script src="../../tour.js"></script><script src="../../i18n-tour.js"></script><script src="../../names.js"></script><script src="../../i18n-ask.js"></script><script src="../../ask.js"></script><script src="../../cast.js"></script><script src="../../scene.js"></script><script src="../../bfx.js"></script><script src="../../cries.js"></script>');
R('<script src="../../bb2/engine/save.js"></script>', '<script src="../../bb2/engine/save.js"></script><script src="../../bb2/engine/save-gens.js"></script>');
R('<script src="../photo.js"></script>', '<script src="../../photo.js"></script>');
R('<script src="../../bb2/sim.js"></script>', '<script src="../../i18n-net.js"></script><script src="../../net.js"></script><script src="../../bb2/sim.js"></script>');
R('data-gi="bb2"', 'data-gi="mg"');
h = h.replace(/<title>[^<]*<\/title>/, '<title>Pokémon main games · Challenge Guides</title>');
h = h.replace(/(<meta name="claude:search" content=")[^"]*/, '$1Free guide for the Pokémon main games: which Pokémon to catch, sets, every big battle, team builder and battle simulator with hints.');
/* parts that only make sense for the ROM hack */
R('href="../design.css"', 'href="../../design.css"'); R('<script src="../i18n-look.js"></script><script src="../look.js" data-g="bb2"></script>', '<script src="../../i18n-look.js"></script><script src="../../look.js" data-g="main"></script>');
R('</head>', '<style>body.mg :is(#rdv,label[for=dif],#dif),body.mg:not(.sv) :is(#sav,.gsv:has(#gsvs),#bak .svp){display:none!important}.trs{--H:74px;display:flex;flex:none;align-items:flex-end;align-self:center;gap:2px}.trs:has(.trf+.trf+.trf){--H:58px;gap:0}.trf{display:block;position:relative;overflow:hidden;flex:none}.trf .trp{position:absolute;max-width:none;object-fit:fill}.oprw .trs{--H:64px}.tcs .trs{--H:60px}.trs.s-trn{--H:84px;float:right;margin:0 2px 4px 8px}.trs.s-trb{--H:46px;display:inline-flex;margin-inline-end:8px}</style></head>');
R('<body>', '<body class="mg">');
fs.writeFileSync(P + 'main/play/index.html', h); console.log('public/main/play/index.html', h.length);
