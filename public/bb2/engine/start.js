/* Start-up: turns the loaded data files into the engine's tables and draws the page. Loaded last. */
function init(d){
TY=d.types;TC=d.colours;CAPS=d.caps;MS=d.megastones;PLC=d.places;ITM=d.items||{};TMS=d.tms||{};ENC=d.enc||{};TY.forEach((x,i)=>TI[x]=i);
EF=TY.map(a=>TY.map(x=>CHART[a][0].includes(x)?2:CHART[a][1].includes(x)?.5:CHART[a][2].includes(x)?0:1));
for(const [id,v] of Object.entries(d.moves)){MV[id]={id:+id,n:v[0],t:v[1],c:v[2],p:v[3],a:v[4],pp:v[5],k:norm(v[0])};MVN[norm(v[0])]=+id}
for(const [id,v] of Object.entries(d.abilities)){AB[id]={id:+id,n:v[0],d:v[1]};ABN[norm(v[0])]=AB[id]}
for(const r of d.mons){const m={k:r[0],n:r[1],d:r[2],t:r[3],s:r[4],a:r[5],h:r[6],tag:r[7],raw:r[8],av:r[9],wh:r[10],nfe:!!r[11],leg:!!r[12]};m.bst=m.s.reduce((a,b)=>a+b,0);MONS.push(m);BYK.set(m.k,m);if(!BYN.has(m.n.toLowerCase()))BYN.set(m.n.toLowerCase(),m);if(m.k.endsWith('-0')&&!BASE.has(m.d))BASE.set(m.d,m)}
for(const [a,b,how] of d.edges){if(/^Holding/.test(how))continue;PREVO.add(b);if(!PAR.has(b))PAR.set(b,a);if(!EDG.has(b))EDG.set(b,[a,how]);if(!KIDE.has(a))KIDE.set(a,[]);KIDE.get(a).push([b,how]);if(!KIDS.has(a))KIDS.set(a,[]);KIDS.get(a).push(b)}
rdApply();if(!RDX)AVMOVED=avItems();
/* a Mega is usable once its base, its stone and (not for Primals) the Key Stone are all obtainable */
MONS.forEach(m=>{if(!m.tag||!MS[m.k]||m.av<0)return;let a=Math.max(m.av,itSt(MS[m.k]));if(m.tag!=='Primal')a=Math.max(a,itSt('Key Stone'));m.av=a>=99?-1:a});
let ls=0;BOSS=d.bosses.map(([c,n,cap,tag,ph,v,w,chg])=>{c=String(c).replace(/⒆⒇/g,'Pokémon');const st=cap in CAPST?CAPST[cap]:cap===''&&ph!=='post'&&!G.sidePhases.some(p=>p[0]===ph)?ls:POST;ls=st;const vi=v.findIndex(x=>/Challenge/.test(x[0]));return{title:c==='Pokémon Trainer'?n:c+' '+n,bc:c,bn:n,cap,tag,st,v,w:w||'',chg:chg||null,dv:vi<0?0:vi}}).sort((a,b)=>a.st-b.st);
BOSS.forEach((b,i)=>BV[i]=dvOf(b));const TRP=d.trp||{};BOSS.forEach(b=>{const id=b.v.map(x=>x[2]).find(i=>TRP[i]);b.p=id!=null?TRP[id]:TRP[b.bc+'|'+b.bn]||null});
$('#stg').innerHTML=stgOpts();
$('#avf').checked=LS.g('avf',true);$('#bxo').checked=LS.g('bxo',false);$('#dif').value=DIF;boxR();capline();tgtOpts();bosses();presets();slots();show();
mineLoad();mineR();mineLate();if(window.SIM)WORLDX=window.WORLD({trPicH,itemTag,itemIcons:()=>!!(SPR.on&&SPR.I),dexC,sprTag,dif:()=>DIF,TC,sprHas,sprOn:()=>!!SPR.on,profH,beatById,bossIds,bossBeatIds,foeApH,nf,LAb,mvN:id=>MV[id]?MV[id].n:'',calcH,updChip,updH,practice:practiceTr,KF,LTN,FMT,fmtH,tr,E,LP,LM,LI,LL,LOs,LMe,LC,LV,capL,stW,foeH,lvA,BYK,ENC,TMS,VLOC,VIT,VTM,tmMove,ownIt,ownTM,mineSets,LS,STG,get CAPS(){return CAPS},byName:n=>BYN.get(String(n).toLowerCase()),getST:()=>ST,getMine:()=>MINE,getStarter:()=>STARTER,lang:()=>LANG});
SIMX=window.SIM({trPicH,spr:sprTag,LTN,multiOf,fmtOf,FMT,vLab,tr,E,LP,LM,LI,LA,LT,nf,TI,TY,TC,MV,MVN,MS,BYK,AB,BOSS:new Proxy(BOSS,{get:(t,p)=>p===String(CI)?CUST:p===String(CI2)?CUST2:t[p]}),CI,BV,norm,stats,evs,dm,bossFoes,BT,LV,tb,real:()=>mineSets('party'),hasMine:()=>!!MINE,boxN:()=>BOX.size,defBoss:()=>Math.max(0,BOSS.findIndex(b=>b.st>=ST)),capFor,pool:boxPool,availPool,ttReady:()=>{try{ttBoxR()}catch(e){}},avWarn:(ms,bi)=>BOSS[bi]?avWarnH(ms,Math.min(BOSS[bi].st,POST),BT(BOSS[bi])):'',loadTM,ldWhy,LS,bspr:bsprTag,aniSpeed,cry:(d,r)=>cryPlay(d,r),cryOn:()=>!!(SPR.on&&SPR.cry&&SPR.cry.M),aniOn:()=>!!(SPR.on&&SPR.meta&&SPR.meta.v>=5&&(SPR.meta.pose||SPR.meta.poseB))});if(location.hash==='#simtest')window.__SIM=SIMX;nxtR();hdR();buInit();fxR();buHint();thR();bsub(BSUB);
$('#st').textContent=tr('status',MONS.length,BOSS.length);$('#st2').textContent=$('#st').textContent;document.body.classList.add('ready');fmtcR();tourAuto();wnAuto();rdBoot();rmR();{const h=$('#homeL');if(h&&location.pathname.indexOf('/'+G.id+'/')>=0)h.hidden=false}setTimeout(()=>{if(WORLDX&&WORLDX.load)WORLDX.load().then(mgInit).catch(()=>{})},400)}
/* data.json with a progress bar: bytes received against Content-Length, or the size the game file expects */
async function loadData(){const r=await fetch(G.files.data);if(!r.ok)throw new Error('HTTP '+r.status);if(!r.body||!r.body.getReader)return r.json();
const tot=G.files.dataSize||+r.headers.get('Content-Length')||0,rd=r.body.getReader(),parts=[],bar=$('#ldb i'),st=$('#st');let got=0,last=-1;
for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;const p=tot?Math.min(99,Math.floor(got/tot*100)):0;if(p!==last){last=p;if(bar)bar.style.width=p+'%';if(st)st.textContent=tr('loadPct',p)}}
const all=new Uint8Array(got);let o=0;for(const x of parts){all.set(x,o);o+=x.length}if(bar)bar.style.width='100%';return JSON.parse(new TextDecoder().decode(all))}
Promise.all([loadData(),loadNames(LANG),sprBoot()]).then(([d])=>init(d)).catch(e=>{$('#st').textContent=tr('loadErr',e.message)});
