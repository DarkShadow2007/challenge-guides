/* Nuzlocke: dangerous places before the next boss (card in "My progress", run.js).
   Every trainer of this stage you haven't beaten is played some quiet battles with your team (rnTeam), at about the trainer's level: first only the hits by numbers, then battles where something could go wrong.
   Wild Pokémon: what the strongest one of each kind can do with the last four moves it learned by its level.
   RT: {key, run, p: share done, T: trainers [{a area, n name, p share of battles with a loss, l share of battles lost, who, by}], W: wild [{a, k, q: k one hit / x always fatal / t can't get away, mv, who, ab}], ok: safe trainers} */
let RT=null;
const rtOn=()=>RNS.nz&&BOX.size>0&&SIMX&&SIMX.faints&&!(G.no&&G.no.sim)&&nextBoss()>=0;
const RTX=new Set(['fissure','horndrill','guillotine','sheercold','destinybond','perishsong']),RTT={'Arena Trap':(m,a)=>!m.t.includes(TI.Flying)&&a!=='Levitate','Shadow Tag':(m,a)=>a!=='Shadow Tag','Magnet Pull':m=>m.t.includes(TI.Steel)};
/* what a wild Pokémon knows at this level */
const rtMoves=(m,lv)=>{const o=[];for(let i=0;i<m.raw.length;i+=2)if(m.raw[i+1]<=Math.min(lv,100))o.push([m.raw[i+1],i,m.raw[i]]);const s=new Set();return o.sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(x=>x[2]).filter(x=>!s.has(x)&&s.add(x)).slice(0,4)};
const rtLv=l=>{const c=ST<POST?CAPS[ST]:100,b=ST>0?CAPS[ST-1]||5:5;return Math.max(Math.min(b,c),Math.min(l,c))};
/* everything there is to meet before the next boss; pl: only this place (the chat), with everyone there you haven't beaten */
function rtTodo(pl){const W=WORLDX&&WORLDX.data,T=[],F=[];if(!W)return{T,F};if(ST<POST)for(const a of W.areas)for(const t of a.tr||[])if((pl?rnBase(a.n)===pl&&CAPST[t.cap]<=ST:CAPST[t.cap]===ST)&&!WORLDX.rt.beaten(t)){const i=BOSS.findIndex(b=>b.bc===t.c&&b.bn===t.n&&b.cap===t.cap&&b.v.length===t.v.length);if(i<0||!BEAT[i]&&i!==nextBoss())T.push({a:a.n,t})}
for(const a of rnAreas()){if(a.st>ST||(pl?a.n!==pl:a.st<ST&&(!RNS.nz||rnUsed(a.n))))continue;const by=new Map();for(const e of a.L)if((e[7]==null?0:e[7])<=ST&&!rnGift(e[2])&&!/Raid/.test(e[2])){const o=by.get(e[0]),l=e[5]||e[4];if(l&&(!o||l>o))by.set(e[0],l)}for(const[k,l]of by)if(BYK.get(k))F.push({a:a.n,k,l})}return{T,F}}
const rtKey=()=>[rnDgK(),Object.keys(RNS.m).length,RNS.c.length,DIF].join('|');
async function rtRun(){const key=rtKey();if(RT&&RT.key===key&&(RT.run||RT.T))return;const D=RT={key,run:1,p:0},busy=()=>RND&&RND.run||RNB6&&RNB6.run||RTA,off=()=>RT!==D||busy(),bi=nextBoss(),vi=BV[bi]||0;if(busy()){RT=null;return}rtR();
try{const Q=rtTodo(),X=await rnTeam(bi,vi);if(off())throw 0;if(!X){D.run=0;D.T=[];D.W=[];D.ok=0;rtR();return}await rtTest(D,Q,X,off,rtR,p=>{const e=$('#rtp');if(e)e.textContent=tr('rtW',p)})}catch(e){if(e)console.warn(e);if(!D.T&&RT===D)RT=null}D.run=0;rtR();if(RT===D&&!RNP)rnR()}
/* the test itself: team X {S sets, ld who starts} against Q {T, F}; fills D. Throws 0 when off() says stop */
let RTA=0;
async function rtTest(D,Q,X,off,draw,tick){const pseudo=(rows,lv,t)=>{CUST3={title:t?t.n:'',bc:t?t.c:'',bn:t?t.n:'',cap:t?t.cap:'',tag:t&&t.tag||'',st:ST,v:t?t.v:[['',rows]],dv:0,cust:1,src:t||null,wild:!t,lv};BV[CI3]=t?Math.min(WORLDX.rt.vi(t),t.v.length-1):0};
const S=X.S,T=[],W=[],N=Q.T.length+1;let ok=0;
/* wild: one table per level */
const L=new Map();for(const f of Q.F){const l=rtLv(f.l);if(!L.has(l))L.set(l,[]);L.get(l).push(f)}
for(const[l,A]of L){pseudo(A.map(f=>{const m=BYK.get(f.k);return[f.k,m.n,f.l,ABN2(m.a[0]),'',rtMoves(m,f.l),'',0,null]}),l);const r=await SIMX.faints(CI3,0,S,0,0,1,off,1);if(off()||!r)throw 0;
A.forEach((f,i)=>{const m=BYK.get(f.k),q=r.Q[i],ab=m.a.map(x=>ABN2(x)),x=rtMoves(m,f.l).find(id=>MV[id]&&RTX.has(MV[id].k)),tp=ab.find(n=>RTT[n]);if(q&&q.hit&&q.hit.p>=1)W.push({a:f.a,k:f.k,q:'k',h:q.hit.p,mv:q.hit.mv,who:S[q.hit.j].m.n});else if(x)W.push({a:f.a,k:f.k,q:'x',mv:MV[x].n});if(tp&&f.l>=rtLv(f.l)-8&&S.some(v=>RTT[tp](v.m,v.ab&&v.ab.n)))W.push({a:f.a,k:f.k,q:'t',ab:tp})})}
D.W=W;D.p=1/N;draw();
for(const x of Q.T){const t=x.t;pseudo(null,rtLv(Math.max(...t.v[Math.min(WORLDX.rt.vi(t),t.v.length-1)][1].map(p=>lvA(p)))),t);const n=S.length,v=BV[CI3],k=Math.min(n,{d:2,t:3,r:3}[fmtOf(t.tag)]||1),ld=k>1?Array.from({length:n},(q,i)=>i).sort((a,b)=>(b===X.ld)-(a===X.ld)).slice(0,k):X.ld;
let r=await SIMX.faints(CI3,v,S,ld,0,1,off,1);if(off())throw 0;const top=r?Math.max(0,...r.L.map(y=>Math.max(y.hit?y.hit.p:0,(y.crit?y.crit.p:0)*.7))):0;let any=0,nn=0,wn=0;
if(r&&(top>=.4||t.tag)){r=await SIMX.faints(CI3,v,S,ld,12,3100,off,1);if(off()||!r)throw 0;any=r.any;nn=r.n;wn=r.w;if(any){const r2=await SIMX.faints(CI3,v,S,ld,20,88000,off,1);if(off()||!r2)throw 0;any+=r2.any;nn+=r2.n;wn+=r2.w;r2.L.forEach((y,i)=>{r.L[i].f+=y.f;for(const b in y.by)r.L[i].by[b]=(r.L[i].by[b]||0)+y.by[b]})}}
const p=nn?any/nn:0;if(p>=.1){const j=r.L.map((y,i)=>[y.f,i]).sort((a,b)=>b[0]-a[0])[0][1],b=Object.entries(r.L[j].by).sort((a,b)=>b[1]-a[1])[0];T.push({a:x.a,n:WORLDX.rt.name(t),p,l:1-wn/nn,who:S[j].m,by:b?b[0]:''})}else ok++;
D.p=(T.length+ok+1)/N;tick(nf(Math.round(D.p*100)));await new Promise(r=>setTimeout(r,0))}
D.T=T;D.ok=ok}
/* the chat's "Can my team survive this route?": one place, or everything before the next boss, with or without Nuzlocke rules. Team: as in My progress if there is a box, else the one in the builder, the save's party or the last one built.
   {no: 1 no team / 'l' you get there later, st}, or {T, W, ok, n: trainers tested, X: the team} */
async function rtAsk(pl,tick){const bi=nextBoss();if(bi<0||!SIMX||!SIMX.faints)return null;const vi=BV[bi]||0,W=WORLDX&&WORLDX.data;if(pl)pl=rnBase(pl);
let X=null;if(BOX.size)X=await rnTeam(bi,vi);else{const A=LASTT&&LASTT.all&&LASTT.all.length?LASTT:null;if(A)X={S:A.all,ld:A.lead||0,mine:1};else{const cap=capFor(bi),S=stTeam().ks.map(k=>BYK.get(k)).filter(Boolean).slice(0,6).map(m=>{const v=genSet(m,autoRole(m),{cap,egg:false,foes:null,s:Math.min(BOSS[bi].st,POST)});v.lv=cap;return v}).filter(v=>v.mv.length);if(S.length)X={S,ld:0,mine:1}}}
if(!X||!X.S.length)return{no:1};const Q=rtTodo(pl);if(pl&&!Q.T.length&&!Q.F.length){const s=Math.min(99,...(W?W.areas:[]).filter(a=>rnBase(a.n)===pl).flatMap(a=>(a.tr||[]).map(t=>CAPST[t.cap]??99)),...rnAreas().filter(a=>a.n===pl).map(a=>a.st));if(s>ST&&s<99)return{no:'l',st:s}}
while(RT&&RT.run||RND&&RND.run||RNB6&&RNB6.run||RTA)await new Promise(r=>setTimeout(r,300));RTA=1;const D={X,n:Q.T.length,f:Q.F.length,p:0};try{await rtTest(D,Q,X,()=>0,()=>{},tick||(()=>{}))}finally{RTA=0}return D}
const ABN2=x=>{const a=AB[x];return a?a.n:''};
/* 🔴🟠 for an area: the worst of its trainers and wild Pokémon */
const rtMark=n=>{const D=RT&&RT.key===rtKey()?RT:null;if(!D)return '';const p=Math.max(0,...(D.T||[]).filter(x=>rnBase(x.a)===rnBase(n)).map(x=>x.p),...(D.W||[]).filter(x=>x.a===n).map(x=>x.q==='t'?.1:.4));return p>=.4?'🔴 ':p>=.1?'🟠 ':''};
const rtWt=x=>{const n=LP(BYK.get(x.k).n);return x.m&&x.m.length>1?tr('rtKs',x.m.slice(0,5).map(y=>`${LP(BYK.get(y.k).n)} (${LM(y.mv)} → ${LP(y.who)})`).join(', ')+(x.m.length>5?' +'+(x.m.length-5):'')):x.q==='k'?tr('rtK',n,LM(x.mv),LP(x.who)):x.q==='x'?tr('rtX',n,LM(x.mv)):tr('rtA',n,LA(x.ab))};
/* several in one place that can do it in one hit: one line, the hardest first */
const rtWs=W=>{const o=[],K=new Map();for(const x of W||[]){if(x.q!=='k'){o.push(x);continue}if(!K.has(x.a)){const y={...x,m:[]};K.set(x.a,y);o.push(y)}K.get(x.a).m.push(x)}K.forEach(y=>{y.m.sort((a,b)=>b.h-a.h);Object.assign(y,y.m[0],{m:y.m})});return o};
const rtMore=L=>L.slice(0,10).join('')+(L.length>10?`<details class="rtd"><summary>+${L.length-10}</summary>${L.slice(10).join('')}</details>`:'');
const rtIn=()=>{const D=RT&&RT.key===rtKey()?RT:null,Q=rtTodo();if(!D)return `<p class="mu sm">${E(tr(Q.T.length?'rtP':'rtPw'))}</p><div class="tb"><button type="button" class="on" data-rn="rt">🚧 ${E(tr('rtCk'))}</button></div>`;
const A=new Map(),add=(a,p,h)=>{a=rnBase(a);const o=A.get(a)||{p:0,h:[]};o.p=Math.max(o.p,p);o.h.push([p,h]);A.set(a,o)};(D.T||[]).forEach(x=>add(x.a,x.p,`<div class="rnr">${mini(x.who.k,mySh(x.who.k))}<div><b>${x.p>=.4?'🔴':'🟠'} ${E(x.n)}</b><br><span class="sm">${E(tr('rtF',nf(Math.round(x.p*100)),LP(x.who.n))+(x.by?' '+tr('rtB',LP(x.by)):''))}</span></div></div>`));
rtWs(D.W).forEach(x=>add(x.a,x.q==='t'?.1:.4,`<div class="rnr">${mini(x.k)}<div><span class="sm">${x.q==='t'?'🟠':'🔴'} ${E(rtWt(x))}</span></div></div>`));
const R=[...A].sort((a,b)=>b[1].p-a[1].p);return (D.run?`<p class="sm" role="status">⏳ <span id="rtp">${E(tr('rtW',nf(Math.round(D.p*100))))}</span></p>`:!R.length?`<p class="ok">🟢 ${E(tr('rtNo'))}</p>`:'')+rtMore(R.map(([a,o],i)=>`<details class="rtd"${i<2?' open':''}><summary>${o.p>=.4?'🔴':'🟠'} ${E(LL(a))} <span class="mu">${o.h.length}</span></summary>${o.h.sort((x,y)=>y[0]-x[0]).map(x=>x[1]).join('')}</details>`))+(D.ok&&!D.run?`<p class="mu sm">🟢 ${E(tr('rtOk',nf(D.ok)))}</p>`:'')+(D.run?'':`<p class="mu sm">${E(tr('rtN'))}</p>`)};
function rtR(){const e=$('#rnrt');if(e)e.innerHTML=rtIn()}
const rtH=bi=>rtOn()?`<div class="c"><h3>🚧 ${E(tr('rtT',rnBossT(bi)))}</h3><div id="rnrt">${rtIn()}</div></div>`:'';
/* the same for one area, when you look at it */
const rtAreaH=n=>{const D=rtOn()&&RT&&RT.key===rtKey()?RT:null;if(!D)return '';const L=[...(D.T||[]).filter(x=>rnBase(x.a)===rnBase(n)).map(x=>(x.p>=.4?'🔴 ':'🟠 ')+x.n+': '+tr('rtF',nf(Math.round(x.p*100)),LP(x.who.n))),...rtWs((D.W||[]).filter(x=>x.a===n)).map(x=>(x.q==='t'?'🟠 ':'🔴 ')+rtWt(x))];return L.map(x=>`<p class="sm">${E(x)}</p>`).join('')};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rn="rt"]');if(b)rtRun()});
