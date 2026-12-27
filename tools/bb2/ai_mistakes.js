// AI mistake counter (shared simulator): plays quiet test battles with the AI on both sides and counts wasted moves (a move that fails,
// hits an immune target, a status the foe already has, a boost already at +6, healing at full HP, setting up and fainting that turn).
// '*' marks the avoidable ones (another move scored better than useless); unmarked ones are mostly dead ends (nothing better left).
// Main games: the game's id instead of bb2 (emerald, scarlet, ...), with the guide's automatic team per big battle.
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/ai_mistakes.js bb2|champ|<game id> [fmt: s|d|t|- (bb2 default)] [battles]
const {chromium}=require('playwright');
(async()=>{const G=process.argv[2]||'bb2',f=process.argv[3]||'s',n=+process.argv[4]||10;
const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/raw\.githubusercontent|magickappy/,r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.alloc(0)}));
await p.goto(`http://localhost:8765/${G==='bb2'?'bb2/':G==='champ'?'champions/':'main/play/?g='+G}`);await p.waitForTimeout(3500);
const r=await p.evaluate(async([G,f,n])=>{const T=SIMX._test;T.poolOff();const M=T.mist(1);let N=0;
 if(G==='bb2'){const tt=await (await fetch('tested.json')).json();
  for(const key of Object.keys(tt.T)){const e=tt.T[key],[bi,vi]=key.split(':').map(Number);
   const sets=e.sets.map(v=>({m:BYK.get(v.k),mv:v.mv.map(n=>({n})),nat:v.nat,ev:v.ev,ab:{n:v.ab},i:v.i,iv:v.iv,lv:v.lv,r:v.r,role:v.role,tested:1}));
   T.setOpp(bi,vi);if(f!=='-')T.setFmt(f==='s'?'':f);
   for(let i=0;i<n;i++){T.seed(500+i);await T.newBattle(1,1,sets,f==='-'?e.lead:undefined);const B=T.B;if(!B)break;let t=0;while(!B.over&&t<150){await T.doTurn(T.chooseAI(0));t++;}N++;}}}
 else if(G!=='champ'){for(let bi=0;bi<BOSS.length;bi++){const q=await SIMX.quick(availPool(bi),bi,0,capFor(bi));if(!q||!q.sets.length)continue;T.setOpp(bi,0);
   for(let i=0;i<n;i++){T.seed(500+i);await T.newBattle(1,1,q.sets,q.lead);const B=T.B;if(!B)break;let t=0;while(!B.over&&t<150){await T.doTurn(T.chooseAI(0));t++;}N++;}}}
 else {const C=CHAMPX.t;C.fmt(f);const L=C.oppList().map((o,i)=>[o,i]).filter(([o])=>o.g==='u'||o.g==='x');
  for(const [a] of L)for(const [o,bi] of L){if(a===o)continue;const q=await C.playT({mons:a.mons,opp:bi},n);N+=q.n;}}
 T.mist(0);return {N,act:M.act,c:Object.entries(M.c).sort((a,b)=>b[1]-a[1]).slice(0,25)};},[G,f,n]);
const A=r.act[0]+r.act[1];console.log(G,f,'battles',r.N,'actions',A);
const grp={};for(const [k,v] of r.c){const g=k.split('|')[0];grp[g]=(grp[g]||0)+v;}
console.log('by kind per 1000 actions:',Object.entries(grp).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/A*1000).toFixed(1)).join(', '));
console.log('top:',r.c.slice(0,18).map(([k,v])=>k+' '+v).join(', '));console.log('ERR',errs.slice(0,3));await b.close();})();
