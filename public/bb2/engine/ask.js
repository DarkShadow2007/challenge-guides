/* What the chat (../../ask.js) answers in this guide and in the main games: everything comes from the engine and the game's own data */
(()=>{
if(!window.ASK)return;const t=ASK.t,vs=bi=>BV[bi]||0,uq=L=>[...new Set(L)];
/* a small button per Pokémon: opens its Pokédex entry */
const mb=(m,x)=>`<button type="button" data-askdo="dex:${E(m.k)}">${mini(m.k)}<span>${E(LP(m.n))}${x?`<br><small>${E(x)}</small>`:''}</span></button>`,row=L=>`<div class="askm">${L.join('')}</div>`,btn=(at,s,c)=>`<button type="button" ${at}${c?` class="${c}"`:''}>${E(s)}</button>`,head=(img,h,s)=>`<div class="askt">${img}<div><h3>${E(h)}</h3>${s?`<p class="mu sm">${s}</p>`:''}</div></div>`;
const monH=(m,s)=>head(mini(m.k),LP(m.n),(s||'')+tb(m.t)),dexB=m=>btn(`data-askdo="dex:${E(m.k)}"`,t('aDex'),'two');
/* what the types take: weak, resists, no effect */
const weakH=(T,ab)=>{const g={w:[],r:[],i:[]};TY.forEach((_,a)=>{if(G.grp&&G.noTypes&&G.noTypes.includes(TY[a]))return;const e=dm(a,T,ab);if(e>1)g.w.push([a,e]);else if(!e)g.i.push([a,0]);else if(e<1)g.r.push([a,e])});g.w.sort((a,b)=>b[1]-a[1]);const L=(k,h)=>g[k].length?`<p><b>${E(t(h))}:</b> ${g[k].map(([a,e])=>tb([a])+(e>2?' <b>×4</b>':'')).join(' ')}</p>`:'';return L('w','aWeak')+L('r','aRes')+L('i','aImm')};
const setOf=(m,cap,s,foes)=>{const v=genSet(m,autoRole(m),{cap,egg:!!($('#eg')||{}).checked,foes,s});v.lv=cap;return v};
const lvL=v=>`<div class="sm">${v.mv.map(x=>`• <b>${E(LM(x.n))}</b> <span class="mu">${E(getMvS(x,v.lv))}</span>`).join('<br>')}</div>`;
/* one row per foe: who of the team answers it best */
const each=(bi,T)=>{const F=bossFoes(bi,vs(bi)).filter(f=>f.m),A=T.map(v=>meB(v,v.lv||capFor(bi)));return F.map(f=>{const B=foeB(f);return{f,B,x:rank(A,B)[0]}})};
const eachH=(R,open)=>`<details class="ex"${open?' open':''}><summary>${E(t('aEach'))}</summary><ul class="sm">${R.map(r=>`<li><b>${E(LP(r.f.n))}</b> (${E(tr('srcLv',r.f.lv))}) ← ${pline(r.x,r.B)}</li>`).join('')}</ul></details>`;
/* six that cover the foes best, picked one after the other */
const cover=(P,F)=>{const cl=x=>Math.max(-60,Math.min(160,x)),A=P.map(v=>{const a=meB(v,v.lv);return{v,s:F.map(f=>cl(rank([a],f)[0].s))}}),T=[],cur=F.map(()=>-60);while(T.length<6){let b=null,bg=-1;for(const x of A){if(T.some(y=>y.v.m.d===x.v.m.d)||x.v.m.tag&&T.some(y=>y.v.m.tag))continue;const g=x.s.reduce((q,s,i)=>q+Math.max(0,s-cur[i])+s*.12,0);if(g>bg){bg=g;b=x}}if(!b)break;T.push(b);b.s.forEach((s,i)=>{if(s>cur[i])cur[i]=s})}return T.map(x=>x.v)};
const chipsB=(bi,F)=>{const hard=F[F.length-1];return[hard&&t('qBeat',LP(hard.m.n)),t('qCatch')].filter(Boolean)};
async function boss(bi,mine){const b=BOSS[bi],vi=vs(bi),cap=capFor(bi),F=bossFoes(bi,vi).filter(f=>f.m),oth=BOSS.map((x,i)=>i).filter(i=>i!==bi&&BOSS[i].bn===b.bn);
let h=head(trPicH(b.p,'')||'',BT(b),[b.w?'📍 '+E(LL(b.w)):'',E(tr('capOpt',cap).replace(/^[\s·・]+/,''))].filter(Boolean).join(' · '))+`<p><b>${E(t('aTeam'))}</b></p>`+row(F.map(f=>mb(f.m,tr('srcLv',f.lv))));let T=null,take='';
if(BOX.size>2&&SIMX){const P=boxPool(bi,!!MINE),q=P.length?await SIMX.quick(P,bi,vi,cap):null;if(q&&q.sets.length){T=q.sets;h+=`<p><b>${E(t('aMine'))}</b></p>`;take=`data-askdo="mine:${bi}:${q.sets.map((v,i)=>[i===q.lead?0:1,v.m.k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(',')}"`}}
if(!T&&SIMX&&!NOS){let x=SIMX.testedFor(bi,vi);for(let i=G.grp?50:10;!x&&i&&!SIMX.live;i--){await new Promise(r=>setTimeout(r,300));x=SIMX.testedFor(bi,vi)}if(x){T=x.sets;h+=`<p>🏆 ${E(t('aTest',nf(Math.round(x.wr*100)),LP(x.sets[x.lead].m.n)))}</p>`;take=`data-ttload="${bi}"`}}
if(!T){T=cover(availPool(bi),F.map(foeB));if(T.length){h+=`<p><b>${E(t('aPool'))}</b></p>`;take=`data-askdo="mine:${bi}:${T.map(v=>v.m.k).join(',')}"`}}
if(T&&T.length)h+=row(T.map(v=>mb(v.m)))+eachH(each(bi,T));
h+=ASK.go([take&&btn(take,t('aTake')),SIMX&&!NOS?btn(`data-askdo="bat:${bi}"`,t('aBat'),'two'):'',btn(`data-askdo="boss:${bi}"`,t('aOpen'),'two')]);
if(oth.length)h+=`<details class="ex"><summary>${E(t('aOth'))}</summary><div class="askc">${oth.map(i=>`<button type="button" data-asks="boss:${i}">${E(BT(BOSS[i]))} · ${E(tr('srcLv',capFor(i)))}</button>`).join('')}</div></details>`;return{h,q:chipsB(bi,F)}}
/* which battle with this trainer is meant: the next one that isn't won yet */
const pick=L=>L.find(i=>!BEAT[i]&&BOSS[i].st>=ST)??L.find(i=>!BEAT[i])??L[L.length-1];
const foeSet=(m,lv)=>{const s=setOf(m,lv,null,null);return meB(s,lv)};
function counters(m){const bi=nextBoss(),cap=capOf(ST),F=foeSet(m,cap);let P=BOX.size>2?[...BOX].map(k=>BYK.get(k)).filter(Boolean):null,own=!!P;if(!P)P=pool(ST,true,!!($('#lg')||{}).checked,new Set());const A=[];for(const x of P){if(x.k===m.k)continue;try{const v=setOf(x,cap,ST,[{m,t:m.t,ab:F.ab,mv:[]}]);if(v.mv.length)A.push(meB(v,cap))}catch(e){}}
const R=rank(A,F).filter(r=>r.o&&r.s>0).slice(0,own?3:5);return{h:monH(m)+weakH(m.t)+(R.length?`<h3>${E(own?t('aMine'):t('aFor',LP(m.n)))}</h3>`+row(R.map(r=>mb(r.a.m)))+`<ul class="sm">${R.slice(0,3).map(r=>`<li>${pline(r,F)}</li>`).join('')}</ul>`:'')+ASK.go([dexB(m)]),q:[t('qWhere',LP(m.n)),t('qSet',LP((R[0]&&R[0].a||m).n))]}}
const evT=m=>{const e=evoTxt(m,ST);return e?`<p>✨ ${E(e)}</p>`:''};
const ev=m=>KIDE.get(m.k)&&KIDE.get(m.k).some(([b])=>BYK.get(b)&&!BYK.get(b).tag);
const place=m=>`<p>📍 ${where(m)}</p>${encH(m)}`;
const card=m=>({h:monH(m)+weakH(m.t)+place(m)+evT(m)+ASK.go([dexB(m)]),q:[t('qSet',LP(m.n)),t('qBeat',LP(m.n)),ev(m)&&t('qEvo',LP(m.n))].filter(Boolean)});
function set(m){const bi=nextBoss(),s=m.av>ST?Math.min(m.av,POST):ST,cap=capOf(s),v=setOf(m,cap,s,bi>=0?bossFoes(bi,vs(bi)).filter(f=>f.m):null);return{h:monH(m,E(tr('srcLv',cap))+' · ')+(v.mv.length?lvL(v)+`<p class="sm" style="margin-top:8px">${v.i?'🎒 '+E(LI(v.i))+' <span class="mu">'+E(itWhereTxt(v.i)||'')+'</span><br>':''}${G.gen&&G.gen<3?'':'🧬 '+E(LN(v.nat))+(v.ab&&v.ab.n?' · '+E(LA(v.ab.n)):'')}</p>`:`<p>${E(t('none'))}</p>`)+ASK.go([btn(`data-add="${E(m.k)}" data-go="1"`,tr('teamBtn')),dexB(m)]),q:[t('qWhere',LP(m.n)),t('qBeat',LP(m.n))]}}
const fastH=(A,B)=>`<p>⚡ ${E(A.s[5]===B.s[5]?tr('cmpTie',A.s[5]):tr('cmpFast',LP((A.s[5]>B.s[5]?A:B).n),Math.max(A.s[5],B.s[5]),Math.min(A.s[5],B.s[5])))}</p>`;
async function two(A,B,q){let h=row([mb(A),mb(B)])+fastH(A,B);const cap=capOf(ST);if(q.k.dmg&&!NOS){const a=meB(setOf(A,cap,ST,null),cap),F=foeSet(B,cap);return{h:h+`<p>💥 ${pline(rank([a],F)[0],F)}</p><p class="mu sm">${E(tr('srcLv',cap))}</p>`,q:[t('qVs',LP(A.n),LP(B.n))]}}
if(!(q.k.speed&&!q.k.beat)&&!NOS){const r=await cmpDuel(A,B);if(r)h+=duelH(A,B,r).replace(' id="cmpd"','')}return{h,q:[t('qHit',LP(A.n),LP(B.n)),t('qHit',LP(B.n),LP(A.n))]}}
function versus(bi,m){const v=setOf(m,capFor(bi),Math.min(BOSS[bi].st,POST),bossFoes(bi,vs(bi)).filter(f=>f.m)),R=each(bi,[v]),z=s=>s>25?['✅','aGood']:s>-25?['➖','aEven']:['❌','aBad'];return{h:head(mini(m.k),t('aFits',LP(m.n),BT(BOSS[bi])),'')+R.map(r=>{const [i,k]=z(r.x.s);return`<p class="sm">${i} <b>${E(LP(r.f.n))}</b>: ${E(t(k))}</p>`}).join('')+`<details class="ex"><summary>${E(tr('cmpDuelSets'))}</summary>${lvL(v)}</details>`,q:[t('qBeat',FMN(BOSS[bi].bn)),t('qWhere',LP(m.n))]}}
const move=id=>{const m=MV[id],s=m.c?TY.map((_,a)=>a).filter(a=>dm(m.t,[a])>1):[],T=Object.keys(TMS).filter(k=>norm(TMS[k][0])===norm(m.n));return{h:`<h3>${E(LM(m.n))}</h3><p>${tb([m.t])} ${m.p>1?E(t('aPow',m.p,m.a>100?'–':m.a+'%')):m.a<=100&&m.a>0?E(m.a+'%'):''}</p>${s.length?`<p><b>${E(t('aHits'))}:</b> ${tb(s)}</p>`:''}${T.map(k=>`<p>💿 ${E(k)}: ${E(LOs(TMS[k][1]))} (${E(stW(TMS[k][2]))})</p>`).join('')}`,q:[]}};
const abil=id=>({h:`<h3>${E(LA(AB[id].n))}</h3><p>${E(LAd(AB[id].n,AB[id].d))}</p>`,q:[]});
const item=n=>{const w=itWhereTxt(n);return{h:`<h3>🎒 ${E(LI(n))}</h3><p>${w?'📍 '+E(w):E(t('none'))}</p>`,q:[]}};
const type=a=>({h:`<p>${tb([a])}</p>`+weakH([a])+(s=>s.length?`<p><b>${E(t('aHits'))}:</b> ${tb(s)}</p>`:'')(TY.map((_,i)=>i).filter(i=>dm(a,[i])>1)),q:[]});
function town(p){const L=MONS.map(m=>[m,(ENC[m.k]||[]).filter(x=>x[0]===p||x[0].startsWith(p+': '))]).filter(x=>x[1].length).sort((a,b)=>b[0].bst-a[0].bst),B=BOSS.map((b,i)=>i).filter(i=>BOSS[i].w===p);return L.length||B.length?{h:`<h3>📍 ${E(LL(p))}</h3>${L.length?row(L.slice(0,24).map(([m,e])=>mb(m,LMe(e[0][1])+(e[0][2]&&e[0][2]!=='100%'?' '+e[0][2]:'')))):''}${B.length?`<div class="askc">${B.map(i=>`<button type="button" data-asks="boss:${i}">👑 ${E(BT(BOSS[i]))}</button>`).join('')}</div>`:''}`,q:[]}:null}
const myK=()=>{const x=stTeam().ks;return uq(x).map(k=>BYK.get(k)).filter(Boolean)};
async function team(){let M=myK();if(!M.length)M=[...BOX].map(k=>BYK.get(k)).filter(Boolean).slice(0,6);if(!M.length)return{h:`<p>${E(t('aNoT'))}</p>`+ASK.go([btn('data-stgo="team"',tr('lkBossT'))]),q:[t('qNext')]};
const c=TY.map((_,a)=>[a,M.filter(m=>dm(a,m.t)>1).length,M.filter(m=>dm(a,m.t)<1).length]).filter(x=>x[1]>x[2]&&x[1]>1).sort((a,b)=>(b[1]-b[2])-(a[1]-a[2])).slice(0,3),bi=nextBoss();let h=row(M.map(m=>mb(m)))+(c.length?`<p><b>${E(t('aWeak'))}:</b> ${c.map(([a,n])=>tb([a])+` ×${n}`).join(' ')}</p>`:'');
if(bi>=0){const cap=capFor(bi),F=bossFoes(bi,vs(bi)).filter(f=>f.m),T=M.map(m=>setOf(m,cap,Math.min(BOSS[bi].st,POST),F)).filter(v=>v.mv.length),R=each(bi,T).sort((a,b)=>a.x.s-b.x.s);if(R.length)h+=`<h3>👑 ${E(BT(BOSS[bi]))}</h3><p>${E(t('aTrb'))}: <b>${E(LP(R[0].f.n))}</b></p><p class="sm">${pline(R[0].x,R[0].B)}</p>`+eachH(R);return{h,q:[t('qBeat',LP(R[0].f.n)),t('qCatch')]}}return{h,q:[t('qCatch')]}}
async function next(){const bi=nextBoss();if(bi<0||!SIMX||!SIMX.scores)return{h:`<p>${E(tr('ctNone'))}</p>`,q:[]};const cap=capFor(bi),F=bossFoes(bi,vs(bi)),M=uq([...BOX].concat(stTeam().w==='last'?[]:myK().map(m=>m.k))).map(k=>BYK.get(k)).filter(Boolean),T=M.map(m=>setOf(m,cap,Math.min(BOSS[bi].st,POST),F.filter(f=>f.m))).filter(v=>v.mv.length),nM=RNS.nz&&WORLDX&&WORLDX.data?rnMap():null,nF=nM&&rnFam();
const C=await catchPlan(bi,vs(bi),cap,F,T,new Set(M.map(m=>m.d)),nM?m=>!nF.has(famK(m.k))&&!!rnWhere(m.k,nM):null);if(!C||!C.R.length)return{h:`<p>🎯 ${E(tr('ctNone'))}</p>`,q:[t('qNext')]};return{h:`<p>👑 ${E(BT(BOSS[bi]))}</p>${C.R.map(r=>`<h3>🎯 ${E(LP(r.v.m.n))}</h3>${row([mb(r.v.m)])}<p class="sm">${E(tr('ctWhy',r.top.map(LP).join(', ')))}<br>📍 ${where(r.v.m)}</p>`).join('')}<p class="mu sm">${E(tr('ctNote'))}</p>`,q:[t('qSet',LP(C.R[0].v.m.n)),t('qBeat',FMN(BOSS[bi].bn))]}}
const DO={dex(k){$('#q').value='#'+k;const m=BYK.get(k);tab='p';show();$('#q').value=m?LP(m.n):k;plist();window.scrollTo(0,0)},boss(bi){bi=+bi;tab='x';show();const d=$(`#xl details.boss[data-bi="${bi}"]`);if(d){for(let p=d.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;d.open=true;d.scrollIntoView({block:'start'})}},bat(bi){bi=+bi;tab='s';show();window.scrollTo(0,0);if(SIMX)SIMX.focus(bi,vs(bi))},mine(bi,ks){bsub('team');loadTM(ks.split(','),+bi)}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-askdo]');if(!b)return;const [f,...a]=b.dataset.askdo.split(':');if(DO[f])DO[f](...a)});
const nM=()=>BOSS[nextBoss()],big=()=>{const bi=nextBoss();return bi>=0?bossFoes(bi,vs(bi)).filter(f=>f.m).pop():null};
ASK.set({lang:()=>LANG,g:G.id,key:()=>BOSS.length,
ents(){const L=[];MONS.forEach(m=>L.push(['mon',m.k,[m.n,LP(m.n)],LP(m.n),m.n]));
const by=new Map();BOSS.forEach((b,i)=>{for(const [n,c] of [[b.bn,''],[b.bc,'c']]){const s=String(n||'').replace(/[⒆⒇]/g,'').trim();if(!s||c&&/^(Leader|Trainer|Pokémon Trainer|Boss)$/.test(s))continue;const k=c+s;if(!by.has(k))by.set(k,[]);by.get(k).push(i)}});
for(const [k,I] of by){const b=BOSS[I[0]],c=k!==b.bn||k[0]==='c'&&b.bn!==k,raw=c?b.bc:b.bn;const N=[raw,c?LC(raw):FMN(raw)].concat(c?[]:LTN(raw));if(!c&&/ (&|and) /.test(raw))N.push(...raw.split(/ (?:&|and) /));L.push(['boss',I.join(','),uq(N),N[1]])}
Object.keys(ITM).forEach(n=>L.push(['item',n,[n,LI(n)],LI(n)]));Object.keys(MS).forEach(k=>L.push(['item',MS[k],[MS[k],LI(MS[k])],LI(MS[k])]));
Object.keys(MV).forEach(id=>L.push(['move',id,[MV[id].n,LM(MV[id].n)],LM(MV[id].n)]));Object.keys(TMS).forEach(k=>{const id=MVN[norm(TMS[k][0])];if(id)L.push(['move',id,[k],k])});
Object.keys(AB).forEach(id=>L.push(['ab',id,[AB[id].n,LA(AB[id].n)],LA(AB[id].n)]));TY.forEach((n,i)=>L.push(['type',i,[n,LT(i)],LT(i)]));
uq([].concat(...Object.values(ENC).map(e=>e.map(x=>x[0].split(': ')[0]))).concat(BOSS.map(b=>b.w).filter(Boolean))).forEach(p=>L.push(['place',p,[p,LL(p)],LL(p)]));return L},
chips(){const b=nM(),f=big(),m=myK()[0]||pool(ST,true,false,new Set()).sort((a,b)=>b.bst-a.bst)[0]||MONS[0];return[b&&t('qBeat',FMN(b.bn)),t('qCatch'),f&&t('qBeat',LP(f.m.n)),t('qSet',LP(m.n)),t('qTeam')].filter(Boolean)},
sub:async s=>{const [f,a]=s.split(':');return f==='boss'?boss(+a):null},
async answer(q){const k=q.k,M=q.all('mon').map(x=>BYK.get(x)),B=q.all('boss')[0],n=q.n.match(/(?:^| )(\d)(?:st|nd|rd|th|e|er|eme|o|a)? ?(?:gym|arena|arene|gimnasio|palestra|ginasio|ジム|체육관|道馆|道館)|(?:gym|arena|arene|gimnasio|palestra|ginasio) (\d)(?: |$)/);
if(n){const L=BOSS.map((b,i)=>i).filter(i=>/Leader/.test(BOSS[i].bc)&&!/Pre-/.test(BOSS[i].bn)),i=L[+(n[1]||n[2])-1];if(i!=null)return boss(i)}
if(B!=null&&!(M.length&&(k.where||k.evolve||k.set))){const bi=pick(B.split(',').map(Number));return M.length?versus(bi,M[0]):boss(bi)}
if(M.length>1)return two(M[0],M[1],q);
if(M.length){const m=M[0];if(k.evolve){const e=evT(m);return{h:monH(m)+(e||`<p>${E(t('none'))}</p>`)+ASK.go([dexB(m)]),q:[t('qWhere',LP(m.n)),t('qSet',LP(m.n))]}}
if(k.where||k.catch&&!k.beat)return{h:monH(m)+place(m)+evT(m)+ASK.go([dexB(m)]),q:[t('qSet',LP(m.n)),ev(m)?t('qEvo',LP(m.n)):t('qBeat',LP(m.n))]};
if(k.beat)return counters(m);if(k.set)return set(m);if(k.speed)return{h:monH(m)+`<p>⚡ ${m.s[5]}</p><div class="sm">${m.s.map((v,i)=>`${E(tr('s'+i))} <b>${v}</b>`).join(' · ')}</div>`,q:big()?[t('qFast',LP(m.n),LP(big().m.n))]:[]};
if(k.weak)return{h:monH(m)+weakH(m.t),q:[t('qBeat',LP(m.n)),t('qSet',LP(m.n))]};return card(m)}
const it=q.all('item')[0],mv=q.all('move')[0],ab=q.all('ab')[0],ty=q.all('type')[0],pl=q.all('place')[0];if(mv!=null&&!(it&&k.where))return move(mv);if(it)return item(it);if(ab!=null)return abil(ab);if(ty!=null)return type(ty);if(pl)return town(pl);
if(k.catch&&!k.beat)return next();if(k.team&&(k.weak||k.mine&&!k.best))return team();if(k.beat||k.next||k.team||k.best||k.lead||k.cap){const bi=nextBoss();if(bi>=0)return boss(bi)}return null}})
})();
