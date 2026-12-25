// Current raid bosses and Team GO Rocket line-ups (LeekDuck.com, collected daily by ScrapedDuck) -> public/go/live.json, the copy used without internet. The page itself loads the newest list from GitHub. Usage: node tools/go/live.js [folder with raids.min.json and rocketLineups.min.json]
const fs = require('fs'), path = require('path'), U = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/';
const get = async f => process.argv[2] ? JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')) : (await fetch(U + f)).json();
(async () => {
  const r = await get('raids.min.json'), k = await get('rocketLineups.min.json'), P = L => (L || []).map(x => ({name:x.name, isEncounter:x.isEncounter}));
  const out = {t:new Date().toISOString().slice(0, 10), raids:r.map(x => ({name:x.name, tier:x.tier, combatPower:x.combatPower})), rocket:k.map(x => ({name:x.name, title:x.title, type:x.type, firstPokemon:P(x.firstPokemon), secondPokemon:P(x.secondPokemon), thirdPokemon:P(x.thirdPokemon)}))};
  if (r.length < 3 || k.length < 10) throw new Error('list too short, nothing written'); const f = path.join(__dirname, '../../public/go/live.json'); fs.writeFileSync(f, JSON.stringify(out)); console.log(`${r.length} raids, ${k.length} line-ups, ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
})();
