// loads Showdown .ts data files as plain JS objects (type annotations stripped)
const fs=require('fs'),vm=require('vm'),P=(process.env.PS || '/tmp/ps') + '/data/';
function load(f){if(!fs.existsSync(P+f))return {};let s=require('typescript').transpileModule(fs.readFileSync(P+f,'utf8'),{compilerOptions:{module:1,target:99}}).outputText;

 s=s.replace(/\(([\w]+)\s*:\s*[\w.\[\]|<> ]+\)/g,'($1)');
 const ctx={exports:{},require:()=>({})};try{vm.runInNewContext(s,ctx,{filename:f})}catch(e){console.error('ERR',f,e.message.slice(0,200))}return Object.values(ctx.exports)[0]||{}}
module.exports=load;
if(require.main===module){for(const f of ['pokedex.ts','moves.ts','abilities.ts','items.ts','typechart.ts','learnsets.ts','mods/champions/moves.ts','mods/champions/items.ts','mods/champions/abilities.ts','mods/champions/learnsets.ts','mods/champions/formats-data.ts'])console.log(f,Object.keys(load(f)).length)}
