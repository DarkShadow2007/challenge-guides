/* Mono-type runs (BB2 and every main game): one type for the whole run, chosen in "My progress" (run.js), kept as its English name in RNS.ty.
   A Pokémon fits if it has the type or gets it when it evolves (a Mega fits if the Pokémon it comes from does). Everything the guide suggests goes through moF or moOk:
   pool / boxPool (team.js), the chips and areas in run.js, "Catch this next", the teams for big battles (sim.js: mono() builds them live instead of taking tested.json) and the chat.
   Until the first Pokémon of the type can be caught, everything counts: you need your starter.
   More rules go the same way, alone or together with a type: RNS.nev = only Pokémon that aren't fully evolved (no Megas), RNS.nos = without the starter and its family;
   RNS.noi = nothing from the bag in battle (the simulator never uses it, so it only stands on the card) */
const moT=()=>RNS.ty?TY.indexOf(RNS.ty):-1,moN=()=>moT()<0?'':LT(moT());
/* moKey: the rules that decide who fits, as one word ('' = none); moOn: is there one */
const moKey=()=>(RNS.ty||'')+(RNS.nev?'|e':'')+(RNS.nos?'|s':''),moOn=(t=moT())=>t>=0||!!RNS.nev||!!RNS.nos,moRl=()=>[RNS.noi?tr('moNoi'):'',RNS.nos?tr('moNos'):'',RNS.nev?tr('moNev'):''].filter(Boolean),moSt=m=>rnFirst.has(m.d);
/* what a text says doesn't fit: the type alone, or "your rules" */
const moX=(k,...a)=>RNS.nev||RNS.nos?tr(k+'X',...a):tr(k,moN(),...a);
const MOC=new Map();
function moSet(t){const id=t+(RNS.nev?'e':'')+(RNS.nos?'s':'');let s=MOC.get(id);if(s)return s;s=new Set();for(const m of MONS)if(!m.tag&&(t<0||m.t.includes(t))&&(!RNS.nev||m.nfe)&&(!RNS.nos||!moSt(m))){let k=m.k;for(let i=0;k&&!s.has(k)&&i<5;i++){s.add(k);const p=EDG.get(k);k=p&&p[0]}}
for(const m of MONS)if(m.tag&&!RNS.nev&&!(RNS.nos&&moSt(m))){const b=mgBase(m);if(b?s.has(b.k):t<0||m.t.includes(t))s.add(m.k)}MOC.set(id,s);return s}
const moOk=(m,t=moT())=>!moOn(t)||!m||moSet(t).has(m.k);
/* a list with only what fits; all of it while nothing fits yet */
let MOALL=0;const moF=(L,g=x=>x)=>{const t=moT();if(MOALL||!moOn(t))return L;const F=L.filter(x=>moOk(g(x),t));return F.length?F:L};
/* families of the type you can have at stage s (no legendaries) */
const MOG=new Map();
function moFam(t,s){const k=t+'|'+s+moKey();if(!MOG.has(k)){const f=new Set();for(const m of MONS)if(!m.tag&&!isLeg(m)&&availAt(m,s)&&moOk(m,t))f.add(famK(m.k));MOG.set(k,f)}return MOG.get(k)}
/* the first ones in story order: [Pokémon, area] */
function moFirst(t){for(const a of rnAreas()){const e=a.L.filter(e=>(e[7]==null?0:e[7])<=a.st&&moOk(BYK.get(e[0]),t)&&BYK.get(e[0])&&!(rnGift(e[2])&&rnFirst.has(parseInt(e[0],10)))).sort((x,y)=>(parseFloat(y[3])||0)-(parseFloat(x[3])||0))[0];if(e)return[BYK.get(e[0]),a]}return null}
/* the big battles still ahead where the type itself does badly: their Pokémon resist it and hit it hard */
function moHard(t){const n=nextBoss();if(n<0)return [];const L=[];BOSS.forEach((b,i)=>{if(BEAT[i]||b.st<ST)return;const F=bossFoes(i,BV[i]||0).filter(f=>f.m);if(!F.length)return;let s=0;for(const f of F){const o=dm(t,f.m.t),d=Math.max(...foeAtk({mv:f.mv||[],t:f.m.t}).map(x=>dm(x,[t])));s+=(o<1?1:o>1?-1:0)+(d>1?1:d<1?-.5:0)}L.push([s/F.length,i])});
return L.filter(x=>x[0]>=.75).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>BOSS[a].st-BOSS[b].st||a-b)}
/* types to choose from: only those this game has Pokémon for */
const moOpt=(id,cur)=>`<select ${id}><option value="">${E(tr('moOff'))}</option>${TY.map((n,i)=>[n,i,moFam(i,POST).size]).filter(x=>x[2]).sort((a,b)=>LT(a[1]).localeCompare(LT(b[1]),LANG)).map(([n,i,c])=>`<option value="${E(n)}"${n===cur?' selected':''}>${E(LT(i))} · ${nf(c)}</option>`).join('')}</select>`;
const moGo=()=>nextBoss()<0?'':`<button type="button" class="on mogo" data-stgo="next">✨ ${E(tr('lkNbT'))}<i aria-hidden="true"></i></button>`;
function moH(){const t=moT(),h=`<label class="mos"><b>${E(tr('moT'))}</b>${moOpt('data-mot',RNS.ty||'')}</label>${moWh('run')}${moRk()}`,R=`<div class="moru"><p class="sm"><b>${E(tr('moRu'))}</b></p>${[['noi','moNoi','moNoiP'],['nos','moNos'],['nev','moNev']].map(([k,l,p])=>`<label class="chk"><input type="checkbox" data-rno="${k}"${RNS[k]?' checked':''}> ${E(tr(k==='noi'?'moNoiL':l))}</label>${p&&RNS[k]?`<p class="mu sm">${E(tr(p))}</p>`:''}`).join('')}</div>`;if(!moOn(t))return h+`<p class="mu sm">${E(tr('moP'))}</p>`+R;if(t<0){const now=moFam(t,ST).size;return h+R+moGo()+`<p class="sm">${E(tr('moC',nf(now),nf(moFam(t,POST).size)))}</p>`}
const now=moFam(t,ST).size,F=now?null:moFirst(t),H=moHard(t);
return h+moGo()+`<p class="sm">${tb([t])} ${E(tr('moC',nf(now),nf(moFam(t,POST).size)))}</p>${now?'':`<p class="sm">⏳ ${E(F?tr('moF',LP(F[0].n),LL(F[1].n)):tr('moF0'))}</p>`}${H.length?`<p class="sm">⚠️ ${E(tr('moH',H.map(i=>BT(BOSS[i])+rnBossN(i)).join(', ')))}</p>`:''}<p class="mu sm">${E(tr('moR',LT(t)))}</p><details class="mol" id="mol"${MOO?' open':''}><summary>📖 ${E(tr('moDex',LT(t)))}</summary>${MOO?moList(t):''}</details>`+R}
/* one line per family: who fits first, where, and from when */
let MOO=0;
/* the wheel (typeWheel in icons.js): w = 'run' for this run, 'new' for the form of a new one */
const moWh=w=>`<button type="button" class="sm" data-mowh="${w}">🎡 ${E(tr('whB'))}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mowh]');if(!b)return;const w=b.dataset.mowh;typeWheel(TY.map((n,i)=>({v:n,n:LT(i),c:TC[i],y:i})).filter((x,i)=>moFam(i,POST).size),tr,v=>{if(w==='new'){const s=$('#rsty');if(s)s.value=v}else{RNS.ty=v;moChg()}})});
/* "Which type should I pick?": how often a team of each type won the test battles of every big battle (mono-rank.json, tools/bb2/mono_rank.js); e = a game without a simulator, only an order from the type chart */
let MOK=null,MOKO=0;const moLv=(p,h,n,e,L)=>e?Math.min(3,Math.floor(L*4)):p>=95&&h<=n*.05?0:p>=88?1:p>=75?2:3;
function moRk(){return `<details class="mol mork" id="mork"${MOKO?' open':''}><summary>🏅 ${E(tr('moRk'))}</summary><div>${MOKO?moRkIn():''}</div></details>`}
function moRkIn(){if(!MOK){MOK={};fetch(`${G.grp?'../':''}mono-rank.json`).then(r=>r.ok?r.json():null).then(j=>{MOK=j&&j[G.grp?G.pack.id:'bb2']||{no:1};const e=$('#mork>div');if(e)e.innerHTML=moRkIn()}).catch(()=>{MOK=null;const e=$('#mork>div');if(e)e.innerHTML='<p class="mu sm">—</p>'})}
if(!MOK.T)return MOK.no?'<p class="mu sm">—</p>':'<p class="mu sm">⏳</p>';const e=MOK.e,L=MOK.T.map((x,t)=>x&&[x,t]).filter(Boolean).sort((a,b)=>b[0][0]-a[0][0]||b[0][1]-a[0][1]);let lv=-1;
return `<p class="mu sm">${E(tr(e?'moRkE':'moRkP'))}</p>${L.map(([x,t],i)=>{const v=moLv(x[0],x[3],x[4],e,i/L.length),b=BOSS[x[2]];return `${v!==lv?(lv=v,`<p class="sm mokl"><b>${['😀','🙂','😬','💀'][v]} ${E(tr('moL'+v))}</b></p>`):''}<button type="button" class="mokb${RNS.ty===TY[t]?' on':''}" data-mork="${E(TY[t])}">${tb([t])}<span class="sm">${e||!b||x[1]>=95?'':E(tr('moRkH',BT(b)+rnBossN(x[2]),x[1]+'%'))}${x[5]?`${e||!b||x[1]>=95?'':'<br>'}<span class="mu">${E(tr('moRkF',STG[x[5]]))}</span>`:''}</span>${e?'':`<b>${x[0]}%</b>`}</button>`}).join('')}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mork]');if(!b)return;RNS.ty=RNS.ty===b.dataset.mork?'':b.dataset.mork;moChg()});
document.addEventListener('toggle',e=>{if(e.target.id!=='mork')return;const o=e.target.open?1:0;if(o===MOKO)return;MOKO=o;if(o)e.target.lastElementChild.innerHTML=moRkIn()},true);
function moList(t){const by=new Map();for(const m of MONS)if(!m.tag&&m.av>=0&&m.av<=POST&&!isLeg(m)&&moOk(m,t)){const f=famK(m.k),o=by.get(f);if(!o||m.av<o.av||m.av===o.av&&m.bst<o.bst)by.set(f,m)}
const L=[...by.values()].sort((a,b)=>a.av-b.av||a.d-b.d);let st=-1;return `<ul class="pnl">${L.map(m=>`${m.av>ST&&m.av!==st?(st=m.av,`<li class="mos2"><b>${E(m.av>=POST?tr('avPost'):tr('avFrom',STG[m.av]))}</b></li>`):''}<li><button type="button" data-pq="${E(LP(m.n))}" data-t="p">${mini(m.k)}${E(LP(m.n))}</button><span class="mu">${where(m)}</span></li>`).join('')}</ul>`}
/* one line under a team with Pokémon of other types */
const moWarn=ms=>{const t=moT();if(!moOn(t))return '';const L=ms.filter(m=>m&&!moOk(m,t));return L.length?`<p class="avw" role="note">⚠️ ${E(moX('moW',L.map(m=>LP(m.n)).join(', ')))}</p>`:''};
/* early in the game there may be only one or two that fit: the team then says so and what comes next; RNS.hlp = the reader wants the empty places filled with other types until then */
const moLate=(s,own)=>{const o=new Set(own.map(famK)),L=[];for(const m of MONS)if(!m.tag&&!isLeg(m)&&m.av>s&&m.av<=POST&&moOk(m)&&!o.has(famK(m.k)))L.push(m);L.sort((a,b)=>a.av-b.av||a.bst-b.bst);const f=new Set();return L.filter(m=>!f.has(famK(m.k))&&f.add(famK(m.k))).filter(m=>!MONS.some(x=>!x.tag&&x.av>=0&&x.av<=s&&famK(x.k)===famK(m.k))).slice(0,2)};
function moFewH(all,s){if(!moOn()||RNS.nz&&BOX.size)return '';const n=all.filter(v=>moOk(v.m)),x=all.filter(v=>!moOk(v.m)&&v._g);if(n.length>5)return '';const N=moLate(s,all.map(v=>v.m.k));
return `<div class="adv mofw"><p class="sm"><b>🎨 ${E(tr('moFew',nf(n.length)))}</b>${N.length?' '+E(tr('moNxt',N.map(m=>LP(m.n)+' ('+STG[m.av]+')').join(', '))):''}</p>${x.length&&n.length?`<p class="sm">🤝 ${E(tr('moHlpN',x.map(v=>LP(v.m.n)).join(', ')))}</p>`:''}${n.length?`<button type="button" class="sm" data-moh="1">${RNS.hlp?'🎨 '+E(tr('moHlpX')):'🤝 '+E(tr('moHlp'))}</button>`:''}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-moh]');if(!b)return;RNS.hlp=RNS.hlp?0:1;runSave();fillTeam()});
/* the box counts for a team only if something in it fits, or if nothing that fits can be had yet */
const moBox=()=>BOX.size>0&&(!moOn()||!!RNS.nz||[...BOX].some(k=>moOk(BYK.get(k)))||!moFam(moT(),ST).size);
function moChg(){for(const k in PTC)delete PTC[k];RNC=null;RND=null;RNB6=null;RT=null;MOG.clear();rnChg();nxtR()}
document.addEventListener('change',e=>{if(!e.target.matches||!e.target.matches('[data-mot]'))return;RNS.ty=e.target.value;moChg()});
document.addEventListener('toggle',e=>{if(e.target.id!=='mol')return;const o=e.target.open?1:0;if(o===MOO)return;MOO=o;if(o&&!e.target.querySelector('ul'))e.target.insertAdjacentHTML('beforeend',moList(moT()))},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mol [data-pq]');if(b){$('#q').value=b.dataset.pq;plist()}});
/* online mono-type battles (pv in start.js, sim.js): the types with enough Pokémon in this game (three families or more), and a strong team of one from the whole game, whatever the rules of the own run are */
let MONT=null;const moNetT=()=>{if(!MONT){const f=TY.map(()=>new Set());for(const m of MONS)if(!m.tag&&!isLeg(m)&&!m.nfe&&availAt(m,POST))m.t.forEach(t=>f[t].add(famK(m.k)));MONT=f.map((s,i)=>s.size>2?i:-1).filter(i=>i>=0)}return MONT};
async function moNetS(y){let bi=0;BOSS.forEach((b,i)=>{if(b&&capFor(i)>=capFor(bi))bi=i});const k=[RNS.ty,RNS.nev,RNS.nos];let L;RNS.ty='';RNS.nev=RNS.nos=0;try{L=availPool(bi)}finally{[RNS.ty,RNS.nev,RNS.nos]=k}
L=L.filter(v=>v.m.t.includes(y)&&(!v.m.tag||!mgBase(v.m)||mgBase(v.m).t.includes(y)));const q=L.length?await SIMX.quick(L,bi,BV[bi]||0,capFor(bi)):null;return q&&q.sets}
