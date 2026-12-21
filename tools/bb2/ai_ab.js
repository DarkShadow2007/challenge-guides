// Battle AI A/B test (shared simulator): win rate of side 0 (the player) for AI version pairs, on the same seeds.
// BB2: every singles tested team, full and cut to 4 (to stay off the 100% ceiling). Champions: every meta team against every other.
// Run from the repo root with the site served: node tools/bb2/ai_ab.js bb2|champ [battles] [fmt] ['[[255,255],[767,255]]'] ['{"take":0.5}']
const {chromium}=require('playwright');
(async()=>{const G=process.argv[2]||'bb2',n=+process.argv[3]||10,F=process.argv[4]||'',combos=JSON.parse(process.argv[5]||'[[255,255],[767,255],[255,767]]'),dsw=JSON.parse(process.argv[6]||'{}');const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/raw\.githubusercontent|magickappy/,r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.alloc(0)}));
await p.goto('http://localhost:8765/'+(G==='bb2'?'bb2':'champions')+'/');await p.waitForTimeout(3500);
const r=await p.evaluate(async([G,n,F,combos,dsw])=>{const T=SIMX._test;T.setDSW(dsw);const out={};
 for(const ab of combos){T.setAI(...ab);const o=out[ab+'']={w:0,n:0,v0:0,v1:0,k:{}};
  if(G==='bb2'){const tt=await (await fetch('tested.json')).json();
   for(const key of Object.keys(tt.T)){const e=tt.T[key],[bi,vi]=key.split(':').map(Number);if((e.fmt||'s')!=='s'&&!F)continue;
    const sets=e.sets.map(v=>({m:BYK.get(v.k),mv:v.mv.map(n=>({n})),nat:v.nat,ev:v.ev,ab:{n:v.ab},i:v.i,iv:v.iv,lv:v.lv,r:v.r,role:v.role,tested:1}));
    // weaker variant: only first 4 of the team, so results are off the ceiling
    for(const cut of [6,4]){T.setOpp(bi,vi);if(F)T.setFmt(F);
    for(let i=0;i<n;i++){T.seed(7000+i);await T.newBattle(1,1,sets.slice(0,cut),cut===6&&!F?e.lead:undefined);const B=T.B;if(!B)break;let t=0;while(!B.over&&t<150){await T.doTurn(T.chooseAI(0));t++;}o.w+=B.win?1:0;o.k[key]=(o.k[key]||0)+(B.win?1:0);o.n++;o.v0+=B.sides[0].vsw||0;o.v1+=B.sides[1].vsw||0;}}}}
  else {const C=CHAMPX.t;C.fmt(F||'s');const L=C.oppList().map((o,i)=>[o,i]).filter(([o])=>o.g==='u'||o.g==='x');
   for(const [a] of L)for(const [x,bi] of L){if(a===x)continue;T.seed(9000+bi);const q=await C.withTeam(a.mons,()=>C.battlesVs(bi,n));o.w+=q.w;o.n+=q.n;}}}
 T.setAI(767,767);T.setDSW({});return out;},[G,n,F,combos,dsw]);
const R=Object.values(r);for(const [k,v] of Object.entries(r))console.log(G,k.padEnd(8),'player',(v.w/v.n*100).toFixed(1)+'%','n',v.n,'sw/b me',(v.v0/v.n).toFixed(2),'foe',(v.v1/v.n).toFixed(2));
if(G==='bb2'&&R.length>1){for(let j=1;j<R.length;j++){const d=Object.keys(R[0].k).map(x=>[x,R[j].k[x]-R[0].k[x]]).sort((a,b)=>a[1]-b[1]).slice(0,5);console.log('pair',j,'biggest drops vs the first pair (wins of',2*n+'):',d.map(x=>x.join(' ')).join(', '));}}
console.log('errors',errs.slice(0,3));await b.close();})();
