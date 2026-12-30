/* Team builder: pool and fit scoring, double/triple/rotation/multi battle logic, damage calc and battle plan, leads, building the team (fillTeam), locks/swaps/history, warnings, catch planner, preset teams. */
/* trainer IVs from the game's data (p[8]: one number for all six, or six numbers); none = 31 */
const ivA=x=>x==null||x===''?null:Array.isArray(x)?x:[x,x,x,x,x,x];
/* Pokémon you already have (box, save party) and everything they evolve into, incl. their Megas */
function ownSet(){const o=new Set(),add=k=>{if(!k||o.has(k))return;o.add(k);(KIDS.get(k)||[]).forEach(add)};BOX.forEach(add);try{(MINE?mineSets('party'):[]).forEach(v=>add(v.m.k))}catch(e){}MONS.forEach(m=>{if(m.tag&&MONS.some(x=>x.d===m.d&&!x.tag&&o.has(x.k)))o.add(m.k)});return o}
function megaOk(m,s,avOnly){if(!m.tag||!MS[m.k])return false;if(!avOnly)return true;if(!canIt('Key Stone',s)||!canIt(MS[m.k],s))return false;const b=BYK.get(HOLD.get(m.k));return b?availAt(b,s):MONS.some(x=>x.d===m.d&&!x.tag&&availAt(x,s))}
/* species whose party Pokémon holds its Mega Stone: only their Mega is a candidate */
function heldMegaM(){const o=new Map();try{if(MINE)mineSets('party').forEach(v=>{const mg=myMega(v);if(mg)o.set(v.m.d,mg.k)})}catch(e){}return o}
function heldMegaD(){return new Set(heldMegaM().keys())}
/* only what fits the run's type (mono.js), before the ones already in the team are taken out */
function pool(s,avOnly,leg,used){const HM=heldMegaD();return moF(MONS.filter(m=>!(HM.has(m.d)&&!m.tag)&&(!m.tag||megaOk(m,s,avOnly)||HM.has(m.d))&&!(m.d===25&&!m.k.endsWith('-0')&&!G.sform)&&(leg||!isLeg(m))&&(m.tag?true:avOnly?availAt(m,s)&&!(KIDS.get(m.k)||[]).some(c=>{const x=BYK.get(c);return x&&availAt(x,s)&&moOk(x)}):!m.nfe&&m.bst>=420))).filter(m=>!used.has(m.d))}
const D2=[1.8,1.8,2.6,2.6,2.2],fit=(c,r)=>{const b=c.s;return[b[1]+b[5]/2,b[3]+b[5]/2,b[0]+b[2]+b[4]/3,b[0]+b[4]+b[2]/3,b[5]+(b[0]+b[2]+b[4])/3][r]/D2[r]};
const prof=m=>TY.map((x,i)=>dm(i,m.t));
function foeAtk(f){const ts=f.mv.map(x=>MV[x]).filter(x=>x&&x.c).map(x=>x.t);return ts.length?[...new Set(ts)]:f.t}
function bossScore(c,foes){if(!foes)return 0;let s=0;for(const f of foes){const o=Math.max(...c.t.map(t=>dm(t,f.t,f.ab)));s+=o>=4?.9:o>=2?.6:o<=.5?-.3:0;const d=Math.max(...foeAtk(f).map(t=>dm(t,c.t)));s+=d>=4?-1:d>=2?-.6:d===0?.5:d<=.5?.3:0}return s/foes.length*3}
/* ---------- battle formats: double / triple / rotation / multi ---------- */
const KS=t=>new Set(t.split(' '));
const SPRF=KS('acid aircutter blizzard bubble captivate clangingscales coreenforcer darkvoid dazzlinggleam diamondstorm disarmingvoice electroweb eruption glaciate growl heatwave hypervoice icywind incinerate leer makeitrain matchagotcha muddywater originpulse overdrive poisongas powdersnow precipiceblades razorleaf razorwind relicsong rockslide snarl stringshot strugglebug sweetscent swift tailwhip twister venomdrench waterspout bleakwindstorm sandsearstorm springtidestorm wildboltstorm mortalspin glaciallance astralbarrage fierywrath breakingswipe burningjealousy dragonenergy thousandarrows thousandwaves landswrath cottonspore splishysplash');
const SPRA=KS('earthquake magnitude bulldoze surf discharge explosion selfdestruct lavaplume sludgewave boomburst petalblizzard searingshot paraboliccharge mindblown brutalswing synchronoise mistyexplosion corrosivegas');
const PROTK=KS('protect detect kingsshield spikyshield banefulbunker obstruct silktrap burningbulwark'),SPDK=KS('tailwind trickroom'),REDK=KS('followme ragepowder'),REDA=KS('lightningrod stormdrain');
const fmtOf=t=>{const m=/^(Double|Triple|Rotation|Multi) battle/.exec(t||'');return m?m[1][0].toLowerCase():''};
const fmtN={d:2,t:3,r:3,m:1};
const mvK=x=>x&&(x.k||norm(x.n||''));
/* your side: the save's party (in game order) or the team from the builder */
let FMTB=LS.g('fmtb','s'),FMNOTE='';const FMC=new Map();
const FMTK=[['s','fmS'],['d','fmDd'],['t','fmTt'],['r','fmRr']].filter(x=>!(G.rules&&G.rules.fmts)||G.rules.fmts.includes(x[0]));if(!FMTK.some(x=>x[0]===FMTB))FMTB='s';
function fmtcR(){const c=$('#fmtc');if(!c)return;c.innerHTML=FMTK.map(([k,l])=>`<button type="button" role="radio" data-fmtb="${k}" class="${FMTB===k?'on':''}" aria-checked="${FMTB===k}">${E(tr(l))}</button>`).join('');const h=$('#fmth');if(h)h.textContent=(FMNOTE?tr('fmAuto',tr({d:'fmDd',t:'fmTt',r:'fmRr'}[FMNOTE[0]]),FMT(FMNOTE[1]))+' ':'')+(FMTB==='s'?'':tr({d:'fmHd',t:'fmHt',r:'fmHr'}[FMTB],...(FMTB==='d'?[LA('Intimidate'),LM('Fake Out'),LM('Protect'),tr('hwMk')]:[LM('Wide Guard'),'','',tr('hwMk')])))}
function fmtSet(k,note){FMTB=k;LS.s('fmtb',k);FMNOTE=note||'';fmtcR()}
function fmtFromBoss(){const v=$('#tgt').value,b=v===''?null:BOSS[+v];const f=b?fmtOf(b.tag):'';if(!b){if(FMNOTE)fmtSet(FMTB,'');return}const k=f==='m'?'d':f||'s';if(k!==FMTB||f)fmtSet(k,f?[k,b.tag]:'');else fmtSet(k,'')}
/* how well a Pokémon fits double/triple battles with what it can have at this point */
function fmPick(c,F,s){if(F!=='d'&&F!=='t')return 0;const key=c.k+F+s+($('#eg').checked?1:0);if(FMC.has(key))return FMC.get(key);const cap=capOf(s),egg=$('#eg').checked,L=learn(c),can=k=>{const id=MVN[k];const o=id!=null&&L.get(id);return !!o&&ok(o,cap,egg,s)};
let v=0;const hidOK=canIt('Ability Patch',s),abs=(c.tag?[c.a[0]]:[...c.a,...(c.h&&hidOK?[c.h]:[])]).map(id=>AB[id]?norm(AB[id].n):'');
if(abs.includes('intimidate'))v+=.8;else if(abs.some(a=>REDA.has(a)))v+=.3;else if(abs.some(a=>['drizzle','drought','sandstream','snowwarning','prankster','friendguard','telepathy'].includes(a)))v+=.25;
if(can('fakeout'))v+=.5;if(['followme','ragepowder'].some(can))v+=.4;if(['tailwind','trickroom'].some(can))v+=.35;else if(['icywind','electroweb'].some(can))v+=.2;if(F==='t'&&can('wideguard'))v+=.3;
let sp=0;for(const [id,o] of L){const M=MV[id];if(!M||!M.c||!SPRF.has(M.k)||M.p<55||!ok(o,cap,egg,s))continue;sp=Math.max(sp,c.t.includes(M.t)?.45:.2)}v+=sp;if(!can('protect')&&!can('detect'))v-=.2;
v=Math.min(1.6,v);FMC.set(key,v);return v}
const fmImm=(x,t)=>{if(dm(t,x.t,'')===0)return true;const ab=[...x.a,...(x.h?[x.h]:[])].map(id=>AB[id]?norm(AB[id].n):'');return ab.some(a=>IMM[a]===TY[t])};
/* in doubles: spread moves worth more, moves that hit the partner worth less unless the team is immune */
function fmMul(mv,ctx,m){const F=ctx&&ctx.F;if(F!=='d'&&F!=='t')return 1;if(SPRF.has(mv.k))return 1.2;if(SPRA.has(mv.k)){const T=(ctx.team||[]).filter(x=>x!==m);return T.filter(x=>fmImm(x,mv.t)).length>=2?1:.55}return 1}
const DSU=['fakeout','followme','ragepowder','tailwind','trickroom','icywind','electroweb','helpinghand','wideguard','snarl','thunderwave','willowisp','taunt','protect','detect'];
function fmtP(){const P=MINE?mineSets('party'):[];if(P.length)return{P,src:'save'};if(LASTT&&LASTT.all&&LASTT.all.length)return{P:LASTT.all,src:'team'};return{P:[],src:''}}
const fmtFoeMv=f=>(f.mv||[]).map(id=>MV[id]).filter(Boolean);
function fmtVs(v,F){let s=0;for(const f of F){let o=0;for(const x of v.mv)if(x.c){const e=dm(x.t,f.t,f.ab);if(e>o)o=e}let d=0;for(const x of fmtFoeMv(f))if(x.c){const e=dm(x.t,v.m.t,v.ab&&v.ab.n);if(e>d)d=e}
s+=(o>=4?1:o>=2?.7:o&&o<=.5?-.3:o===0?-.5:0)+(d>=4?-1:d>=2?-.6:d===0?.5:d<=.5?.25:0)}return F.length?s/F.length:0}
const allyHit=(x,w)=>{const M=MV[MVN[mvK(x)]]||x;if(dm(M.t,w.m.t,w.ab&&w.ab.n)===0)return false;if(TY[M.t]==='Ground'&&w.i==='Air Balloon')return false;return true};
function fmtLead(fm,P,F){const n=fmtN[fm];if(!n||P.length<n)return null;const L=F.slice(0,n),idx=P.map((v,i)=>i);let best=null;
const ind=v=>{const K=v.mv.map(mvK),a=norm(v.ab&&v.ab.n||'');let b=fmtVs(v,L)+.4*fmtVs(v,F);if(fm==='d'||fm==='t'){if(K.includes('fakeout'))b+=.5;if(a==='intimidate')b+=.5;b+=Math.min(2,K.filter(k=>SPRF.has(k)).length)*.25;if(K.some(k=>PROTK.has(k)))b+=.2;if(K.some(k=>SPDK.has(k)||REDK.has(k)))b+=.3}else if(fm==='m'&&a==='intimidate')b+=.3;return b};
const comb=(st,k,acc)=>{if(acc.length===k){let sc=acc.reduce((t,i)=>t+ind(P[i]),0);if(fm!=='r')for(const i of acc)for(const x of P[i].mv)if(SPRA.has(mvK(x)))for(const j of acc)if(j!==i&&allyHit(x,P[j]))sc-=.6;if(!best||sc>best.sc)best={sc,ix:acc.slice()};return}for(let i=st;i<P.length;i++){acc.push(i);comb(i+1,k,acc);acc.pop()}};comb(0,n,[]);
if(!best)return null;let ix=best.ix;if(fm==='t'){const sp=i=>P[i].mv.filter(x=>SPRF.has(mvK(x))||SPRA.has(mvK(x))).length;const mid=ix.slice().sort((a,b)=>sp(b)-sp(a))[0];ix=ix.filter(i=>i!==mid);ix=[ix[0],mid,ix[1]]}return ix}
function fmtSwap(v,x){const m=v.m;if(!m||!m.raw)return null;const cap=capOf(ST),egg=$('#eg')&&$('#eg').checked,X0=MV[MVN[mvK(x)]]||x,have=new Set(v.mv.map(mvK));let best=null;
for(const [id,o] of learn(m)){const M=MV[id];if(!M||M.t!==X0.t||!M.c||SPRA.has(M.k)||have.has(M.k)||M.p<50||!ok(o,cap,egg,ST))continue;const sc=M.p*(M.a>100?1:M.a/100)*(M.c===X0.c?1:.8);if(!best||sc>best[0])best=[sc,M]}return best&&best[1]}
/* lead test inside the format boxes: runs the battle simulator's lead finder for that exact fight */
let LDT={},LDR={},LDI=new Map(),LDBUSY='',LDPROG='';
function ldLine(fm,P,n,src,ix,ic){if(!ix)return'';const pos=fm==='t'?ix.map((i,j)=>tr(['fmPL','fmPM','fmPR'][j])+': '+LP(P[i].m.n)).join(' · '):ix.map(i=>LP(P[i].m.n)).join(' + '),cur=P.slice(0,n).map(v=>LP(v.m.n)),same=fm==='t'?ix.every((i,j)=>i===j):ix.every(i=>i<n);
return `<p class="sm">${ic} <b>${E(tr('fmLead',pos))}</b>${src==='save'?(same?` <span class="mu">${E(tr('fmSame'))}</span>`:`<br><span class="mu">${E(tr('fmNow',cur.join(' + ')))}</span>`):` <span class="mu">${E(tr('fmPut'))}</span>`}</p>`}
function ldReg(ref,P,fm,n,src,F){if(!ref||P.length<=n)return'';const fk=ref.t?'w|'+[ref.t.area||'',ref.t.c,ref.t.n,ref.t.cap||''].join('|')+'|'+(ref.vi||0):'b|'+ref.bi+'|'+(ref.vi||0)+'|'+(ref.fo||''),key=fk+'#'+P.map(v=>v.m.k+':'+(v.lv||'')+':'+(v.mv||[]).map(x=>x.n||x).join('/')).join(',');
let id=LDI.get(key);if(!id){id='ld'+LDI.size;LDI.set(key,id)}LDR[id]={ref,P,fm,n,src,F};return id}
function ldBoxH(id){const r=LDR[id];if(!r)return'';const {P,fm,n,src,F}=r,res=LDT[id],nm=ix=>ix.map(i=>P[i]?LP(P[i].m.n):'?').join(' + ');
if(res&&res.ix)return ldLine(fm,P,n,src,res.ix,'🥇')+`<p class="sm mu">${E(res.wins?tr('ldpWr',res.wins,res.n):tr('ldpLow',res.n))}${res.next&&res.wins?' '+E(tr('ldpNext',nm(res.next.ix),res.next.wins,res.n)):''}</p>`;
let h=ldLine(fm,P,n,src,fmtLead(fm,P,F),'👍');
if(LDBUSY===id)return h+`<p class="sm mu" role="status">⏳ ${E(LDPROG||tr('ldsCalc'))}</p>`;
return h+(res==='busy'?`<p class="sm mu">${E(tr('ldtBusy'))}</p>`:'')+`<button type="button" class="ldt" data-ldt="${id}"${LDBUSY?' disabled':''}>🥇 ${E(tr('ldtBtn'))}</button>`}
const ldUpd=()=>document.querySelectorAll('[data-ldbox]').forEach(el=>{el.innerHTML=ldBoxH(el.dataset.ldbox)});
/* the team builder tests doubles/triples leads by itself; if the simulator is busy it tries again a few times */
function ldAuto(n){setTimeout(()=>{const b=$('#out [data-ldt]');if(!b)return;const id=b.dataset.ldt;if(LDBUSY||LDT[id]==='busy'){if(LDT[id]==='busy')delete LDT[id];if(n<6)ldAuto(n+1);return}ldRun(id,1).then(()=>{if(LDT[id]==='busy'&&n<6){delete LDT[id];ldUpd();ldAuto(n+1)}})},n?1500:80)}
async function ldRun(id,auto){const r=LDR[id];if(!r||LDBUSY||!SIMX||!SIMX.leadFor2)return;LDBUSY=id;LDPROG='';ldUpd();let bi=r.ref.bi;const vi=r.ref.vi||0;
if(r.ref.t){const t=r.ref.t;CUST2={title:t.c==='Pokémon Trainer'?t.n:t.c+' '+t.n,bc:t.c,bn:t.n,cap:t.cap||'',tag:t.tag||'',st:t.cap in CAPST?CAPST[t.cap]:POST,v:t.v,dv:0,cust:1,src:t};BV[CI2]=vi;bi=CI2}
let res=null;try{res=await SIMX.leadFor2(r.P,bi,vi,r.ref.fo||'',(a,b)=>{LDPROG=tr('ldpProg',a,b);const el=document.querySelector(`[data-ldbox="${id}"] [role=status]`);if(el)el.textContent='⏳ '+LDPROG})}catch(e){console.error(e)}
LDBUSY='';LDT[id]=res==='busy'?'busy':res&&res.ix?res:null;ldUpd();const b=document.querySelector(`[data-ldbox="${id}"]`);if(b&&res&&res.ix&&!auto)b.scrollIntoView({block:'nearest',behavior:'smooth'})}
function fmtH(tag,F,PS,src,ref){const fm0=fmtOf(tag);if(!fm0)return tag?`<p class="mu">${E(FMT(tag))}</p>`:'';let MR=null,fm=fm0;if(fm0==='m'&&src&&MGOF){MR=mgResolve(src);if(MR&&MR.foes.length&&(MR.partner===src||!MR.partner)){const A=mgTeam(MR.foes[0],0);F=A.concat(MR.foes[1]?mgTeam(MR.foes[1],0):[]);F.mi=A.length}if(MR&&!MR.partner)fm='d'}PS=PS||fmtP();const P=PS.P||[],n=fmtN[fm],L=fm0==='m'&&F.mi&&F.mi<F.length?[F[0],F[F.mi]]:F.slice(0,n),nm=f=>LP(f.n),W=[];
const add=(k,v,who)=>{let g=W.find(x=>x[0]===k);if(!g){g=[k,[],new Map()];W.push(g)}if(!g[2].has(v)){g[2].set(v,[]);g[1].push(v)}const l=g[2].get(v);if(!l.includes(who))l.push(who)};
for(const f of F){for(const x of fmtFoeMv(f)){if(fm!=='r'&&(SPRF.has(x.k)||SPRA.has(x.k))&&x.c)add('fmSprG',LM(x.n),nm(f));if(fm!=='r'&&x.k==='fakeout')add('fmFakeG',LM(x.n),nm(f));if(SPDK.has(x.k))add('fmSpdG',LM(x.n),nm(f));if(fm!=='r'&&REDK.has(x.k))add('fmRedG',LM(x.n),nm(f))}
const fa=String(f.ab||'').split(' / ');if(fm!=='r'&&fa.some(x=>norm(x)==='intimidate')){let g=W.find(x=>x[0]==='fmIntG');if(!g){g=['fmIntG',[]];W.push(g)}if(!g[1].includes(nm(f)))g[1].push(nm(f))}if(fm!=='r')fa.filter(x=>REDA.has(norm(x))).forEach(x=>add('fmRedG',LA(x),nm(f)))}
const ptn=fm0==='m'&&MR?MR.partner:null;let h=`<div class="fmtb"><p class="fmh">👥 <b>${E(FMT(tag))}</b><br><span class="mu sm">${E(fm0==='m'&&MR&&!ptn?tr('fmSolo'):tr({d:'fmD1',t:'fmT1',r:'fmR1',m:'fmM1'}[fm]))}</span></p>`+(ptn?`<p class="sm">🤝 ${E(tr('fmPart',LTN(ptn.n,ptn.c)===ptn.n?LC(ptn.n):LTN(ptn.n,ptn.c),mgTeam(ptn,mgPV(ptn)).map(f=>LP(f.n)).join(', ')))}</p>`:'');
if(L.length)h+=`<p class="sm">👀 ${E(tr('fmTh',L.map(nm).join(' + ')))}</p>`;
if(P.length){const id=ldReg(ref,P,fm,n,PS.src,F);h+=id?`<div data-ldbox="${id}">${ldBoxH(id)}</div>`:ldLine(fm,P,n,PS.src,fmtLead(fm,P,F),'👍');
if(fm!=='r'){const seen=new Set();for(const v of P)for(const x of v.mv){const k=mvK(x);if(!SPRA.has(k)||seen.has(v.m.k+k))continue;seen.add(v.m.k+k);const mates=P.filter(w=>w!==v),safe=mates.filter(w=>!allyHit(x,w)).map(w=>LP(w.m.n)),sw=fmtSwap(v,x);
h+=`<p class="sm">🤝 ${E(tr('fmAlly',LP(v.m.n),LM(x.n)))}${safe.length?' '+E(tr('fmAllyOk',safe.slice(0,3).join(', '))):''}${sw?' '+E(tr('fmSwap',LM(sw.n))):''}</p>`}}}
else h+=`<p class="sm mu">${E(tr('fmNoP'))}</p>`;
if(W.length)h+=`<p class="sm">⚠️ <b>${E(tr('fmWatch'))}</b></p><ul class="fmw sm">${W.map(([k,l,M])=>`<li>${E(tr(k,l.slice(0,5).map(v=>M?`${v} (${M.get(v).join(', ')})`:v).join(', '),LA('Intimidate')))}</li>`).join('')}</ul>`;
return h+`<p class="sm mu">💡 ${E(tr({d:'fmTipD',t:'fmTipT',r:'fmTipR',m:'fmTipM'}[fm],...(fm==='d'?[LM('Protect'),LM('Fake Out'),LA('Intimidate'),LM('Rock Slide'),LM('Heat Wave')]:fm==='t'?[LM('Wide Guard')]:[])))}</p></div>`}
const custOf=(t,st)=>({title:t.c==='Pokémon Trainer'?t.n:t.c+' '+t.n,bc:t.c,bn:t.n,cap:t.cap||'',tag:t.tag||'',st,v:t.v,dv:0,cust:1,src:t,plc:t.plc});
/* a whole place: its trainers one after the other without healing (World tab, gntSetH in sim.js); all at the level limit of this part of the game */
function gauntlet(name,L,st){if(!SIMX)return;SIMX.gauntlet({t:name,L,mk:i=>{CUST=custOf(L[i].t,st);BV[CI]=L[i].v}});tab='s';show();window.scrollTo(0,0);SIMX.focus(CI,L[0].v)}
function practiceTr(t,vi,ph){const st=t.cap in CAPST?CAPST[t.cap]:ph==='story'?Math.min(ST,POST-1):POST;
CUST=custOf(t,st);BV[CI]=vi||0;
tab='s';show();window.scrollTo(0,0);if(SIMX)SIMX.focus(CI,vi||0)}
/* ---------- multi battles: who is your partner, who are the two opponents (from the ROM's trainer data) ---------- */
const FRIEND=new Set(G.friends);let MGOF=null;
const mgNamed=x=>{const m=/^Multi battle with (.+)$/.exec(x.tag||'');return m?m[1].split(/ and | or /):[]};
function mgInit(W){MGOF=new Map();const G=new Map();for(const a of W.areas)for(const t of a.tr||[]){if(!/^Multi battle/.test(t.tag||''))continue;const k=a.n+'|'+t.cap;if(!G.has(k))G.set(k,[]);G.get(k).push(t)}for(const L of G.values())for(const t of L)MGOF.set(t,L);
BOSS.forEach(b=>{if(!/^Multi battle/.test(b.tag||''))return;for(const [t,L] of MGOF)if(t.n===b.bn&&t.cap===b.cap&&t.tag===b.tag){b.src=t;break}if(b.src&&FRIEND.has(b.bn)){const r=mgResolve(b.src);if(r&&r.foes.length)b.mo=r}});
FMC.clear&&FMC.clear();try{if(tab==='x')bosses&&bosses();else if(tab==='b'&&BUILT)fillTeam(1,{keep:1})}catch(e){}}
function mgResolve(t){const L=MGOF&&MGOF.get(t);if(!L)return null;const isF=x=>FRIEND.has(x.n),nm=mgNamed(t);
if(isF(t)){const opp=L.filter(x=>!isF(x)&&mgNamed(x).includes(t.n));return{foes:opp.slice(0,2),partner:t}}
const partner=L.find(x=>isF(x)&&(nm.length?nm.includes(x.n):!mgNamed(x).length))||null;let mate=null;
if(nm.length){const c=L.filter(x=>x!==t&&!isF(x)&&nm.includes(x.n)&&(!partner||mgNamed(x).includes(partner.n)));mate=c.find(x=>x.tag===t.tag)||c.find(x=>mgNamed(x).includes(t.n))||c[0]||null}
else{const o=L.filter(x=>!isF(x)&&!mgNamed(x).length),i=o.indexOf(t);mate=i>=0?o[i^1]||null:null}
return{foes:[t,mate].filter(Boolean),partner}}
const mgTeam=(t,vi)=>{const v=t.v[Math.min(vi||0,t.v.length-1)]||t.v[0];return v[1].map(p=>{const m=BYK.get(p[0]);return{m,n:p[1],lv:lvA(p),ab:p[3],it:p[4],mv:p[5],nat:p[6],iv:ivA(p[8]),ev:p[9]||null,g:p[11]||null,t:m?m.t:[]}})};
const mgPV=t=>{const i=BOSS.findIndex(b=>b.bn===t.n&&b.v.length===t.v.length);return i>=0?BV[i]||0:0};
/* for the simulator and the boxes: the two opposing teams and your partner's team */
function multiOf(bi,vi){const b=bget(bi);if(!b||!MGOF)return null;const t=b.src;if(!t)return null;const r=b.mo||mgResolve(t);if(!r||!r.foes.length)return null;
const me=r.partner===t;return{foes:r.foes.map((x,j)=>mgTeam(x,me?0:j===0?vi:0)),fn:r.foes.map(x=>x.c==='Pokémon Trainer'?x.n:x.c+' '+x.n),fo:r.foes.map(x=>({bc:x.c,bn:x.n})),partner:r.partner?{n:r.partner.n,mons:mgTeam(r.partner,me?vi:mgPV(r.partner))}:null}}
function bossFoes(bi,vi){const b=bget(bi);if(b&&b.mo){const M=multiOf(bi,vi);if(M){const A=M.foes[0],L=A.concat(M.foes[1]||[]);L.mi=A.length;return L}}return b.v[vi][1].map(p=>{const m=BYK.get(p[0]);return{m,n:p[1],lv:lvA(p),ab:p[3],it:p[4],mv:p[5],nat:p[6],iv:ivA(p[8]),ev:p[9]||null,g:p[11]||null,t:m?m.t:[]}})}
function matchup(v,foes){if(!foes)return '';const good=foes.filter(f=>v.mv.some(x=>x.c&&dm(x.t,f.t,f.ab)>1)).map(f=>LP(f.n)),risk=foes.filter(f=>f.mv.some(id=>{const x=MV[id];return x&&x.c&&dm(x.t,v.m.t,v.ab.n)>1})).map(f=>LP(f.n));return `<p class="mt"><b>${E(tr('hits'))}</b> ${E(good.length?good.join(', '):tr('noneThem'))}${risk.length?`<br><b>${E(tr('watch'))}</b> ${E(risk.join(', '))}`:''}</p>`}
function capFor(bi){const b=bget(bi);if(!b)return capOf(ST);if(b.lv)return b.lv;const s=b.st;return s<POST?Math.min(100,CAPS[s]):Math.min(100,Math.max(...bossFoes(bi,BV[bi]).map(f=>f.lv)))}
/* Pokémon you picked yourself that you can't have yet at this point (not in your save or box): named, with when they become available */
function avLate(ms,s){const O=ownSet(),seen=new Set();return ms.filter(m=>m&&!O.has(m.k)&&!(m.av>=0&&m.av<=s)&&!seen.has(m.k)&&seen.add(m.k))}
function avWarnH(ms,s,who){const L=avLate(ms,s);if(!L.length)return '';
 return `<p class="avw" role="note">⚠️ ${E(who?tr('avWarn',who):tr('avWarnS',STG[s]))} ${L.map(m=>`<b>${E(LP(m.n))}</b> <span class="mu">(${E(m.av<0?tr('avNo'):m.av>=POST?tr('avPost'):tr('avFrom',STG[m.av]))})</span>`).join(', ')}</p>`}
/* the team the simulator tested for this boss (no save, Pokémon available by then): shown under a boss team */
function ttBoxR(){const el=$('#ttbox'),bi=LASTT&&LASTT.bi;if(!el||bi==null||bi<0||!SIMX||!SIMX.testedFor)return;const t=SIMX.testedFor(bi,BV[bi]||0);if(!t){el.innerHTML='';return}
 const pc=w=>Math.round(w*100),cur=(LASTT.all||[]).map(v=>v.m.k),same=t.sets.length===cur.length&&t.sets.every(v=>cur.includes(v.m.k))&&LASTT.all.every(v=>v._tx),isDef=t.def.length===cur.length&&cur.every(k=>t.def.includes(k));
 const dlI=t.dl?cur.indexOf(t.dl):-1;
 if(!same&&isDef&&t.wr<t.base+.05&&t.sty!=='fast'){el.innerHTML=`<div class="ttb">${t.two?SIMX.styH():''}<p><b>🏆 ${E(tr('ttGuide',pc(t.base)))}</b></p><p class="mu sm">${E(tr('ttNote',t.n||1000))}</p><div id="tthl">${howLive(bi,t.fmt,dlI>=0?dlI:LASTT.lead||0)}</div></div>`;return}
 el.innerHTML=`<div class="ttb">${t.two?SIMX.styH():''}<p><b>🏆 ${E(same?tr('ttSame',pc(t.wr)):isDef?tr('ttTeam2',pc(t.wr),pc(t.base)):tr('ttTeam',pc(t.wr)))}</b></p>${same?'':`<div class="tb">${t.sets.map((v,i)=>`<span class="pill">${i===t.lead?'★ ':''}${E(LP(v.m.n))}</span>`).join('')}</div><div class="bar"><button type="button" class="on" data-ttload="${bi}">${E(tr('opLoad'))}</button><button type="button" data-ttbat="${bi}">⚔️ ${E(tr('opUse'))}</button></div>`}<p class="mu sm">${t.tn?SIMX.styRes(t).trim()+' ':''}${E(tr('ttNote',t.n||1000))}${same?'':' '+E(tr('ttLead',LP(t.sets[t.lead].m.n)))}</p>${ttHowH(t)}</div>`}
/* the lead box's suggestion, checked in quiet test battles against the boss: every lead is tried (the same dice for each),
   then the best two and the suggested one again with more battles. A clearly better lead becomes the team's lead.
   The guide's own team uses the lead from tested.json at once. Results are kept per team. */
const LDC=new Map();
function ldTestR(){const el=$('#ldt'),T=LASTT;if(!el||!T||T.bi==null||T.bi<0||!SIMX||!SIMX.leadTest)return;const all=T.all||[],bi=T.bi,vi=BV[bi]||0;if(all.length<2)return;
 const h0=T.lead,pc=w=>Math.round(w*100),key=bi+':'+vi+':'+T.PL+':'+h0+':'+all.map(v=>v.m.k+'/'+v.mv.map(x=>x.n).join('.')+'/'+(v.i||'')+'/'+v.nat).join(','),show=r=>{const e=$('#ldt');if(!e||LASTT!==T)return;
  if(r.b!==h0){const bx=e.closest('.ldb');if(bx)bx.classList.add('ldx');T.lead=r.b;if(SIMX.setLead)SIMX.setLead(r.b);const tl=$('#tthl');if(tl&&SIMX.testedFor){const t=SIMX.testedFor(bi,vi);if(t)tl.innerHTML=howLive(bi,t.fmt,r.b)}}
  e.innerHTML=`<p class="sm"><b>🧪 ${E(r.b===h0?tr('ldTst1',LP(all[r.b].m.n),pc(r.w)):r.tt?tr('ldTst3',LP(all[r.b].m.n),pc(r.w)):tr('ldTst2',LP(all[r.b].m.n),pc(r.w),pc(r.w0),LP(all[h0].m.n)))}${r.ef!=null?' '+E(tr('ldEf',LP(all[h0].m.n),pc(r.ef)+'%')):''}</b></p><p class="mu sm">${E(tr('ldTstN',r.n))}</p>`};
 const t=SIMX.testedFor&&SIMX.testedFor(bi,vi),cur=all.map(v=>v.m.k);
 if(t&&all.every(v=>v._tx)&&t.sets.every(v=>cur.includes(v.m.k))){const i=all.findIndex(v=>v._ts.ld);if(i>=0){show({b:i,w:t.wr,w0:null,n:1000,tt:1});return}}
 /* the safest six for a Nuzlocke (run.js) come with their own lead: it was chosen to keep everyone alive, not just to win */
 const b6=window.B6L;if(b6&&b6.id===bi+':'+vi+':'+cur.slice().sort().join()&&all.every(v=>v._tx)){show({b:cur.indexOf(b6.k),w:b6.w,w0:null,n:60,tt:1});return}
 if(t&&t.dl&&t.def.length===cur.length&&cur.every(k=>t.def.includes(k))&&cur.includes(t.dl)){const i=cur.indexOf(t.dl);show({b:i,w:t.base,w0:null,n:1000,tt:1});return}
 const c=LDC.get(key);if(c&&c!==1){show(c);return}
 el.innerHTML=`<p class="mu sm">⏳ ${E(tr('ldTstRun'))}</p>`;if(c===1)return;LDC.set(key,1);
 (async()=>{const n1=24,n2=80,a=await SIMX.leadTest(bi,vi,all,n1);const top=a.map((w,i)=>[w==null?null:w-.1*a.ef[i],i]).filter(x=>x[0]!=null).sort((x,y)=>y[0]-x[0]).slice(0,2).map(x=>x[1]);if(!top.includes(h0))top.push(h0);
  const b2=await SIMX.leadTest(bi,vi,all,n2,top);let b=h0;const f=b2.ef;for(const i of top)if(b2[i]-b2[b]>1.96*Math.sqrt((b2[i]*(1-b2[i])+b2[b]*(1-b2[b]))/n2+1e-9)&&f[i]-f[b]<.4||b2[i]>=b2[b]-.05&&f[b]-f[i]>.3)b=i;
  const r={b,w:b2[b],w0:b2[h0],n:n2,ef:f[h0]-f[b]>.3?f[h0]:null};LDC.set(key,r);show(r)})().catch(e=>{console.warn(e);LDC.delete(key);const e2=$('#ldt');if(e2)e2.innerHTML=''})}
/* your team against the next bosses: the team on screen, at each boss's level limit (evolved if that only takes levels), plays every one of the next five:
   all leads first, then the best three with more battles, then the best one again with fresh ones (so luck in choosing doesn't flatter it) */
const NBC=new Map();let NBR=null;
const nbL=()=>{const f=BOSS.findIndex(b=>b.st>=ST),o=[];if(f<0)return o;for(let i=f;i<BOSS.length&&o.length<5;i++)if(!BEAT[i])o.push(i);return o};
const nbKey=()=>LASTT&&LASTT.all?ST+'|'+nbL().map(i=>i+':'+(BV[i]||0)).join()+'|'+LASTT.all.map(v=>v.m.k+'/'+v.mv.map(x=>x.n).join('.')+'/'+(v.i||'')+'/'+v.nat).join(','):'';
function nbSets(bi){const cap=capFor(bi),foes=bossFoes(bi,BV[bi]).filter(f=>f.m),s=Math.min(BOSS[bi].st,POST);return LASTT.all.map(v=>{let m=v.m;for(let g=0;g<2;g++){const e=(KIDE.get(m.k)||[]).find(([k,h])=>{const x=/^Lv (\d+)$/.exec(String(h));return x&&+x[1]<=cap&&BYK.get(k)});if(!e)break;m=BYK.get(e[0])}
 if(m!==v.m){try{const n=genSet(m,autoRole(m),{cap,egg:!!($('#eg')||{}).checked,foes,s});if(n.mv&&n.mv.length){n.lv=cap;return n}}catch(e){}}return Object.assign({},v,{lv:cap})})}
const nbNm=bi=>{const b=BOSS[bi];return LTN(b.bn,b.bc)};
async function nbRun(){if(NBR||!LASTT||!LASTT.all||!SIMX)return;const key=nbKey(),L=nbL(),R=(NBC.get(key)||{}).L||[];NBR={i:0,n:L.length};const off=()=>NBR.stop||nbKey()!==key,cmb=(n,k)=>{const o=[],go=(s,a)=>{if(a.length===k){o.push(a);return}for(let i=s;i<n;i++)go(i+1,a.concat(i))};go(0,[]);return o};
 try{for(const [i,bi] of L.entries()){if(R.some(x=>x.bi===bi))continue;NBR.i=i;nbDraw();const vi=BV[bi]||0,S=nbSets(bi),f=fmtOf(BOSS[bi].tag),k=Math.min(S.length,{d:2,t:3,r:3}[f]||1);
  let C=k>1?cmb(S.length,k):S.map((v,j)=>f?[j]:j),W=[];for(const c of C){const o={},w=await SIMX.bossVs(bi,vi,S,c,k>1?6:10,4100,off,o);if(w==null)return;W.push([w-.1*o.ef,c])}
  W.sort((a,b)=>b[0]-a[0]);const T=[];for(const [,c] of W.slice(0,3)){const o={},w=await SIMX.bossVs(bi,vi,S,c,40,4300,off,o);if(w==null)return;T.push([w-.1*o.ef,c])}T.sort((a,b)=>b[0]-a[0]);
  const w=await SIMX.bossVs(bi,vi,S,T[0][1],100,4500,off);if(w==null)return;R.push({bi,w,c:T[0][1],S});NBC.set(key,{L:R})}}
 catch(e){console.warn(e)}finally{NBR=null;nbDraw()}}
function nbDraw(){const el=$('#nbx');if(el)el.innerHTML=nbIn()}
function nbIn(){const r=NBC.get(nbKey()),L=nbL(),run=NBR?`<p class="sm" role="status">⏳ ${E(tr('nbProg',NBR.i+1,NBR.n))}</p><div class="tb"><button type="button" data-nb="stop">⏹ ${E(tr('nbStop'))}</button></div>`:`<div class="tb"><button type="button" class="on" data-nb="go">▶ ${E(tr(r&&r.L.length<L.length?'nbMore':'nbGo'))}</button></div>`;
 return `<p class="mu sm">${E(tr('nbP'))}</p>${(r?r.L:[]).map((x,i)=>{const ld=(Array.isArray(x.c)?x.c:[x.c]).map(j=>LP(x.S[j].m.n)).join(' + '),pc=Math.round(x.w*100),b=BOSS[x.bi];
  return `<div class="nbr"><b>${pc>=85?'✅':pc>=60?'⚖️':'⚠️'} ${pc}% · ${E(nbNm(x.bi))}</b> <span class="mu sm">${E(tr('nbLv',capFor(x.bi))+(b.v.length>1?' · '+vLab(b,BV[x.bi]||0):''))}</span><p class="sm">${E(tr('nbLead',ld))}</p>${pc<85?`<p class="sm">${E(tr('nbWeak'))}</p>`:''}<div class="tb"><button type="button" data-nb="${i}">${E(tr(pc<85?'nbFix':'nbOpen'))}</button></div></div>`}).join('')}${r&&r.L.length>=L.length&&!NBR?'':run}`}
const nbH=()=>nbL().length&&SIMX&&SIMX.bossVs?`<details class="c" id="nbd"${NBR||NBC.has(nbKey())?' open':''}><summary><b>🗺️ ${E(tr('nbT'))}</b></summary><div id="nbx">${nbIn()}</div></details>`:'';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nb]');if(!b)return;const q=b.dataset.nb;if(q==='go'){nbRun();return}if(q==='stop'){if(NBR)NBR.stop=1;return}
 const r=NBC.get(nbKey()),x=r&&r.L[+q];if(!x)return;if(NBR)NBR.stop=1;SIMX.useVs(x.bi,BV[x.bi]||0,x.S,x.c,x.w);tab='s';show();window.scrollTo(0,0)});
/* the same tips for the team on screen (the guide's own team): tested live in the page, 40 quiet battles, kept per team */
const HOWC=new Map();
function howLive(bi,fmt,lead){const all=LASTT&&LASTT.all||[],vi=BV[bi]||0;if(!all.length||!SIMX||!SIMX.howFor)return '';
 const key=bi+':'+vi+':'+lead+':'+all.map(v=>v.m.k+'/'+v.mv.map(x=>x.n).join('.')+'/'+(v.i||'')).join(','),c=HOWC.get(key),T=h=>ttHowH({how:h,fmt,sets:all});
 if(c&&c!==1)return T(c);if(c===1)return `<p class="mu sm">⏳ ${E(tr('ttHowRun'))}</p>`;
 HOWC.set(key,1);setTimeout(()=>SIMX.howFor(bi,vi,all,lead,40).then(h=>{HOWC.set(key,h||{});const el=$('#tthl');if(el&&LASTT&&LASTT.all===all)el.innerHTML=T(h||{})}).catch(e=>{console.warn(e);HOWC.delete(key)}),50);
 return `<p class="mu sm">⏳ ${E(tr('ttHowRun'))}</p>`}
/* how to play the tested team: from its test battles (tools/bb2/tested_how.js): main damage, support moves, the boss's biggest threat, and when to Protect */
function ttHowH(t){const h=t.how;if(!h)return '';const pn=k=>{const m=BYK.get(k);return m?LP(m.n):''},g=[];
for(const [k,mv] of h.dm||[]){if(!pn(k))continue;const z=g.find(q=>q[0]===k);if(z)z[1].push(LM(mv));else g.push([k,[LM(mv)]])}
const L=[];if(g.length)L.push('💥 '+tr('ttKey',g.map(([k,ms])=>pn(k)+': '+ms.join(' / ')).join(', ')));
for(const [k,mv,p] of h.sp||[])if(pn(k))L.push('🛡️ '+tr('ttSup',pn(k)+': '+LM(mv),p));
if(h.th&&pn(h.th[0]))L.push('⚠️ '+tr('ttTh',pn(h.th[0]),Number(h.th[1]).toLocaleString(document.documentElement.lang||undefined)));
if(t.fmt&&t.fmt!=='s'&&t.sets.some(v=>v.mv.some(x=>/^(Protect|Detect)$/.test(x.n))))L.push('🛡️ '+tr('ttProt',LM('Protect')));
return L.length?`<details class="tth"><summary>🎮 ${E(tr('ttHow'))}</summary><ul class="sm">${L.map(x=>`<li>${E(x)}</li>`).join('')}</ul></details>`:''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ttload],[data-ttbat]');if(!b||!SIMX)return;const bi=+(b.dataset.ttload||b.dataset.ttbat),t=SIMX.testedFor(bi,BV[bi]||0);if(!t)return;
 if(b.dataset.ttload!=null)loadTM(t.sets.map(v=>v.m.k),bi,{sets:t.sets,lead:t.lead,vi:BV[bi]||0});else{SIMX.ttUse(bi,BV[bi]||0);tab='s';show()}});
function boxPool(bi,useReal){const foes=bossFoes(bi,BV[bi]).filter(f=>f.m),cap=capFor(bi),real=new Map();
if(useReal&&MINE)for(const c of (MINE.party||[]).concat(MINE.box||[])){const o=real.get(c.k);if(!o||c.lv>o.lv)real.set(c.k,c)}
const out=[];for(const k of moF([...BOX],k=>BYK.get(k))){const m=BYK.get(k);if(!m)continue;const c=real.get(k);if(c){const v=toSet(c);if(v&&v.mv.length){out.push(v);continue}}
const v=genSet(m,autoRole(m),{cap,egg:$('#eg').checked,foes,s:BOSS[bi]?Math.min(BOSS[bi].st,POST):ST});v.lv=cap;if(v.mv.length)out.push(v)}return out}
/* everything you can have before a boss (the Team tab's own rules), as sets at its level cap: for building a team without a save or box */
function availPool(bi){const b=bget(bi);if(!b)return [];const s=Math.min(b.st,POST),cap=capFor(bi),foes=bossFoes(bi,BV[bi]).filter(f=>f.m),eg=!!($('#eg')||{}).checked,av=!$('#avf')||$('#avf').checked,lg=!!($('#lg')||{}).checked;
 const out=[];for(const m of pool(s,av,lg,new Set())){try{const v=genSet(m,autoRole(m),{cap,egg:eg,foes,s});v.lv=cap;if(v.mv&&v.mv.length)out.push(v)}catch(e){}}return out}
/* a team that was tested against one boss keeps its exact sets (moves, item, nature, EVs, ability) while that boss is the target;
   for any other target the builder makes its own sets again. x = {sets,lead,vi}: ts on a team entry, _ts on a set, _tx = in use and not edited */
const tsOf=(v,at,ld)=>({at,k:v.m.k,mv:v.mv.map(x=>x.n),nat:v.nat,ev:v.ev,ab:v.ab&&v.ab.n||'',i:v.i||null,ld:ld?1:0});
function tsForce(v,t,cap,s){const mv=t.mv.map(n=>{const id=MVN[norm(n)],m=MV[id];if(!m)return null;const o=avO(learn(v.m).get(id)||{},cap,{s,egg:false});return{n:m.n,t:m.t,c:m.c,src:srcOf(o,cap),o}});
if(!mv.length||mv.some(x=>!x))return false;v.mv=mv;v.nat=t.nat;v.ev=t.ev;v.i=t.i;abForce(v,norm(t.ab));v.r=RL[realRole(v)]||v.r;return true}
function loadTM(keys,bi,x){TM.length=0;keys.slice(0,6).forEach((k,j)=>TM.push({k,r:'a',ts:x&&x.sets[j]&&x.sets[j].m.k===k?tsOf(x.sets[j],bi+':'+(x.vi||0),j===x.lead):null}));slots();if(bi!=null&&BOSS[bi]){$('#tgt').value=String(bi);$('#tgt').dispatchEvent(new Event('change'))}tab='b';show();fillTeam();window.scrollTo(0,0)}
function getMvS(x,cap){const o=x.o;if(o&&o.tm&&!(o.lv&&o.lv<=cap)){const key=tmKey(o);if(ownTM(key))return key+' '+tr('itOwn');if(!TMS[key])return key+(VLOC[key]?' · '+LOs(VLOC[key]):'')+' ('+stW(tmSt(key))+')'}return getMv(x,cap)}
function sdText(team,L){return team.map(v=>`${v.m.n}${v.i?' @ '+v.i:''}\nAbility: ${v.ab.n}\nLevel: ${L}\nEVs: ${v.ev}\n${v.nat} Nature\n${v.mv.map(x=>'- '+((G.moveNames&&G.moveNames[x.n])||x.n)).join('\n')}`).join('\n\n')}
const EVK={HP:0,Atk:1,Def:2,SpA:3,SpD:4,Spe:5};
const evs=t=>{const e=[0,0,0,0,0,0];String(t||'').split('/').forEach(x=>{const m=x.trim().match(/^(\d+)\s*(HP|Atk|Def|SpA|SpD|Spe)$/);if(m)e[EVK[m[2]]]=+m[1]});return e};
const natm=(n,i)=>{const x=NATS[n];return !x?1:x[0]===i?1.1:x[1]===i?.9:1};
const stats=(m,lv,nat,ev,iv)=>m.s.map((b,i)=>{const I=iv?iv[i]:31;return i==0?(m.n==='Shedinja'?1:Math.floor((2*b+I+Math.floor(ev[i]/4))*lv/100)+lv+10):Math.floor((Math.floor((2*b+I+Math.floor(ev[i]/4))*lv/100)+5)*natm(nat,i))});
const meB=(v,lv)=>({n:v.m.n,m:v.m,lv,t:v.m.t,ab:v.ab.n,it:v.i,st:stats(v.m,lv,v.nat,evs(v.ev)),mv:v.mv.map(x=>MV[MVN[norm(x.n)]]).filter(Boolean)});
const foeB=f=>f.m?{n:f.n,m:f.m,lv:f.lv,t:f.t,ab:String(f.ab).split(' / ')[0],it:f.it,st:stats(f.m,f.lv,f.nat,f.ev||[0,0,0,0,0,0],f.iv),mv:f.mv.map(x=>MV[x]).filter(Boolean)}:null;
function dmg(A,D,mv){if(!mv||!mv.c)return null;const k=mv.k,e=dm(mv.t,D.t,D.ab);if(k==='seismictoss'||k==='nightshade')return e?[A.lv,A.lv]:[0,0];if(FIXED.has(k)||mv.p<=1)return null;if(!e)return[0,0];
const ph=mv.c===1,an=norm(A.ab),dn=norm(D.ab);let a=k==='foulplay'?D.st[1]:k==='bodypress'?A.st[2]:ph?A.st[1]:A.st[3],d=ph||['psyshock','psystrike','secretsword'].includes(k)?D.st[2]:D.st[4],p=mv.p;
if(ph&&(an==='hugepower'||an==='purepower'))a*=2;if(ph&&an==='hustle')a=Math.floor(a*1.5);if(A.it===(ph?'Choice Band':'Choice Specs'))a=Math.floor(a*1.5);
if(D.it==='Eviolite')d=Math.floor(d*1.5);if(!ph&&D.it==='Assault Vest')d=Math.floor(d*1.5);if(an==='technician'&&p<=60)p=Math.floor(p*1.5);
const base=Math.floor(Math.floor(Math.floor(2*A.lv/5+2)*p*a/d)/50)+2,h=MULTI[k]||1;let mod=(A.t.includes(mv.t)?(an==='adaptability'?2:1.5):1)*e;
if(A.it==='Life Orb')mod*=1.3;if(A.it==='Expert Belt'&&e>1)mod*=1.2;if(e>1&&['filter','solidrock','prismarmor'].includes(dn))mod*=.75;if(['multiscale','shadowshield'].includes(dn))mod*=.5;
return[Math.max(1,Math.floor(Math.floor(base*.85)*mod))*h,Math.max(1,Math.floor(base*mod))*h]}
const pct=(r,D)=>r.map(x=>Math.round(x/D.st[0]*1000)/10);
function best(A,D){let b=null;for(const mv of A.mv){const r=dmg(A,D,mv);if(!r)continue;const p=pct(r,D);if(!b||p[0]+p[1]>b.p[0]+b.p[1])b={mv,p}}return b}
const spd=B=>Math.floor(B.st[5]*(B.it==='Choice Scarf'?1.5:1));
const koTxt=(p,D)=>{const hold=D.it==='Focus Sash'||norm(D.ab)==='sturdy';return p[0]>=100?tr(hold?'ko1h':'ko1'):p[1]>=100?tr(hold?'ko1ph':'ko1p'):p[0]>=50?tr('ko2'):p[1]>=50?tr('ko2p'):tr('koN',Math.ceil(100/Math.max(p[0],.1)))};
const nf=x=>Number(x).toLocaleString(LOC());
const fmtHow=h=>String(h).replace(/^Lv (\d+)/,(m,n)=>tr('srcLv',n));
/* games with a battle system of their own (GAME.no.sim): no damage numbers and no turn order in the texts, only which move fits */
const NOS=!!(G.no&&G.no.sim),effX=(mv,D)=>mv.c?dm(mv.t,D.t,D.ab):0,plineN=(x,F)=>{const e=x.o?effX(x.o.mv,F):0,b=x.i?effX(x.i.mv,x.a):0;return `<b>${E(LP(x.a.n))}</b>: ${E(!x.o?tr('plNoDmg'):tr(e>1?'mgNsHit':'mgNsUse',LM(x.o.mv.n),nf(e)))}.${b>1?' '+E(tr('mgNsBack',LM(x.i.mv.n),nf(b))):''}`};
function rank(A,F){return A.map(a=>{const o=best(a,F),i=best(F,a),sa=spd(a),sf=spd(F),off=o?Math.min(100,(o.p[0]+o.p[1])/2):0,df=i?Math.min(100,(i.p[0]+i.p[1])/2):0;const win=o&&o.p[0]>=100&&sa>sf,dies=i&&i.p[0]>=100;return{a,o,i,sa,sf,s:off-df*.7+(NOS?0:(sa>sf?15:0)+(win?60:0)+(dies&&!win?-50:0))}}).sort((x,y)=>y.s-x.s)}
const spT=x=>tr(x.sa>x.sf?'spFirst':x.sa===x.sf?'spTie':'spLast');
const pline=(x,F)=>NOS?plineN(x,F):`<b>${E(LP(x.a.n))}</b>: ${E(x.o?tr('plDoes',LM(x.o.mv.n),nf(x.o.p[0]),nf(x.o.p[1]),koTxt(x.o.p,F)):tr('plNoDmg'))}; ${E(spT(x))}; ${E(x.i?tr('plTheir',LM(x.i.mv.n),nf(x.i.p[0]),nf(x.i.p[1])):tr('plTheirNone'))}.`;
function plan(team,foes,L,bt,lab){const A=team.map(v=>meB(v,L));let lead='';
const rows=foes.map((f,fi)=>{const F=foeB(f);if(!F)return `<li class="pf">${E(tr('noData',LP(f.n),f.lv))}</li>`;
const sc=rank(A,F),line=x=>pline(x,F);
if(fi===0)lead=`<p><b>${E(tr('plLead',LP(sc[0].a.n)))}</b>${E(tr('plFirst',LP(F.n)))}</p>`;
return `<li class="pf">${hd(F.m,'',f.lv)}<p>${E(tr('plSend'))} ${line(sc[0])}</p>${sc[1]?`<p class="mu">${E(tr('plBack'))} ${line(sc[1])}</p>`:''}${NOS?'':`<details><summary>${E(tr('plAll'))}</summary><div class="scroll"><table class="mx"><thead><tr><th>${E(tr('thP'))}</th><th>${E(tr('thYou'))}</th><th>${E(tr('thThey'))}</th><th>${E(tr('thSpd'))}</th></tr></thead><tbody>${sc.map(x=>`<tr><td>${E(LP(x.a.n))}</td><td>${x.o?`${E(LM(x.o.mv.n))} ${nf(x.o.p[0])}–${nf(x.o.p[1])}%`:'—'}</td><td>${x.i?`${E(LM(x.i.mv.n))} ${nf(x.i.p[0])}–${nf(x.i.p[1])}%`:'—'}</td><td>${x.sa} vs ${x.sf}</td></tr>`).join('')}</tbody></table></div></details>`}</li>`});
return `<section class="c plan"><h3>${E(tr('plT',bt))}${lab?' ('+E(LV(lab))+')':''}</h3>${NOS?'':`<p class="mu">${E(tr('plIntro',L,DIFN[DIF]))}</p>`}${lead}<ol>${rows.join('')}</ol></section>`}
function ldWhy(v){const R=[],fm=ks=>v.mv.find(x=>ks.includes(norm(x.n))),an=norm(v.ab&&v.ab.n||'');let x;
if(x=fm(['stealthrock','spikes','toxicspikes','stickyweb']))R.push(tr('ldHaz',LM(x.n)));
if(x=fm(['fakeout']))R.push(tr('ldFO',LM(x.n)));
if(x=fm(['reflect','lightscreen','auroraveil']))R.push(tr('ldScr',LM(x.n)));
if(x=fm(['taunt']))R.push(tr('ldTaunt',LM(x.n)));
if(x=fm(['uturn','voltswitch','flipturn','partingshot']))R.push(tr('ldPiv',LM(x.n)));
if(['drizzle','drought','sandstream','snowwarning'].includes(an))R.push(tr('ldWx',LA(v.ab.n)));
if(v.i==='Focus Sash'||an==='sturdy')R.push(tr('ldSash',v.i==='Focus Sash'?LI(v.i):LA(v.ab.n)));
if(an==='intimidate')R.push(tr('ldInt',LA(v.ab.n)));return R}
function leadBox(all,foes,L){const A=all.map(v=>meB(v,L)),btn=k=>`<button class="on" data-t="s">${E(tr(k))}</button>`;
if(foes){const F=foeB(foes[0]);if(F){const sc=rank(A,F),i=A.indexOf(sc[0].a);return{i,h:`<section class="c ldb"><h3>${E(tr('ldT'))}</h3><div id="ldt"></div><p><b>${E(tr('ldBoss',LP(sc[0].a.n),LP(F.n)))}</b></p><p>${pline(sc[0],F)}</p>${sc[1]?`<p class="mu">${E(tr('ldAlt',LP(sc[1].a.n)))}</p>`:''}${btn('sPractice')}</section>`}}}
const fast=Math.max(...A.map(a=>a.st[5])),fm=(v,ks)=>v.mv.find(x=>ks.includes(norm(x.n)));
const S=all.map((v,i)=>{const R=[];let sc=0,x;const an=norm(v.ab.n);
if(x=fm(v,['stealthrock','spikes','toxicspikes','stickyweb'])){sc+=40;R.push(tr('ldHaz',LM(x.n)))}
if(x=fm(v,['fakeout'])){sc+=20;R.push(tr('ldFO',LM(x.n)))}
if(x=fm(v,['reflect','lightscreen','auroraveil'])){sc+=15;R.push(tr('ldScr',LM(x.n)))}
if(x=fm(v,['taunt'])){sc+=10;R.push(tr('ldTaunt',LM(x.n)))}
if(x=fm(v,['uturn','voltswitch','flipturn','partingshot'])){sc+=12;R.push(tr('ldPiv',LM(x.n)))}
if(['drizzle','drought','sandstream','snowwarning'].includes(an)){sc+=15;R.push(tr('ldWx',LA(v.ab.n)))}
if(v.i==='Focus Sash'||an==='sturdy'){sc+=15;R.push(tr('ldSash',v.i==='Focus Sash'?LI(v.i):LA(v.ab.n)))}
if(an==='intimidate'){sc+=10;R.push(tr('ldInt',LA(v.ab.n)))}
if(v.r===RL[4]){sc+=15;R.push(tr('ldRole'))}
if(A[i].st[5]===fast){sc+=8;R.push(tr('ldFast'))}
const su=v.mv.find(y=>isSetup(norm(y.n))||['shiftgear','bellydrum','workup','growth'].includes(norm(y.n)));if(su)sc-=20;if(dm(TI.Rock,v.m.t,v.ab.n)>=4)sc+=6;return{i,sc,R,su}});
const b=S.slice().sort((p,q)=>q.sc-p.sc)[0],k=S.filter(x=>x.su&&x.i!==b.i)[0];
return{i:b.i,h:`<section class="c ldb"><h3>${E(tr('ldT'))}</h3><p><b>${E(tr('ldGen',LP(all[b.i].m.n)))}</b> ${E((b.R.length?b.R.slice(0,2):[tr('ldNone')]).join('; '))}.</p>${k?`<p class="mu">${E(tr('ldKeep',LP(all[k.i].m.n),LM(k.su.n)))}</p>`:''}${btn('sPracticeG')}</section>`}}
let TMO=false;
function fillTeam(ns,opt){{const HM=heldMegaM();TM.forEach(x=>{const b=BYK.get(x.k),mk=b&&!b.tag?HM.get(b.d):null;if(mk)x.k=mk})}opt=opt||{};const o=$('#out');
const bi=$('#tgt').value===''?-1:+$('#tgt').value,boss=bi>=0?BOSS[bi]:null,foes=boss?bossFoes(bi,BV[bi]):null,s=boss?boss.st:ST,/* 'now' = what you can have at your progress; nobody without progress (no save, no box) wants that against a later boss */nS=MINE||BOX.size?Math.min(s,ST):s,cap=capOf(s),egg=$('#eg').checked;
const fx=TM.map(x=>{const m=BYK.get(x.k),p=pre(m.n),pi=x.r[0]=='p'?+x.r.slice(1):-1;return{m,pi,ri:pi>=0?evRole(p[1][pi]):x.r=='a'?autoRole(m):+x.r.slice(1),rs:pi>=0?'preset':x.r=='a'?'auto':'user'}});
const W=TY.map(()=>0),ad=p=>p.forEach((x,i)=>{if(x>1)W[i]++;else if(x<1)W[i]--});fx.forEach(f=>ad(prof(f.m)));const sP=opt.now?nS:s,CV=new Set();fx.forEach(f=>covAdd(f.m,CV,sP));
const FB=FMTB,tpl=FB==='d'||FB==='t'?[0,1,4,0,1,4]:[0,1,2,3,4,0];fx.forEach(f=>{const k=tpl.indexOf(f.ri);tpl.splice(k>=0?k:tpl.length-1,1)});
const BXO=opt.now?false:$('#bxo').checked||!!RNS.nz&&BOX.size>0;if(BXO&&!BOX.size){o.innerHTML=`<p class="mu">${E(tr('boxEmpty'))}</p>`;return}
let moAllP;const used=new Set(fx.map(f=>f.m.d)),P=BXO?moF(MONS.filter(m=>BOX.has(m.k))).filter(m=>!used.has(m.d)):moOn()&&RNS.hlp?(MOALL=1,moAllP=pool(opt.now?nS:s,opt.now?true:$('#avf').checked,$('#lg').checked,used),MOALL=0,moAllP):pool(opt.now?nS:s,opt.now?true:$('#avf').checked,$('#lg').checked,used),pf=new Map(P.map(c=>[c.k,prof(c)])),bs=new Map(P.map(c=>[c.k,bossScore(c,foes)])),team=fx.map(f=>f.m),pick=[];
const OWN=ownSet(),LOST=new Map();for(const r of (opt.keep?[]:tpl)){let best,bv=-1e9,sec,sv=-1e9;const top=[];for(const c of P){if(team.some(x=>x.d==c.d)||G.grp&&oneClash(c.k,team.map(x=>x.k),s))continue;if(c.tag&&team.some(x=>x.tag))continue;const p=pf.get(c.k);let sy=0;p.forEach((x,i)=>{if(W[i]>0)sy+=x<1?(x==0?1.3:1):x>1?-1.2:0;else if(x>1)sy-=.15});const pt={fit:fit(c,r)/20,sy,bs:bs.get(c.k),ty:-team.filter(x=>x.t[0]==c.t[0]).length*.8,mv:mvQ(c,r,sP)*(r<2?1:.6),cov:covG(c,CV,sP),ab:-abPen(c,r,sP),own:OWN.has(c.k)?.5:0,fm:fmPick(c,FB,sP)*(r===4?1.3:.8)},v=pt.fit+pt.sy+pt.bs+pt.ty+pt.mv+pt.cov+pt.ab+pt.own+pt.fm+(RNS.hlp&&moOn()&&moOk(c)?50:0);top.push([v,c,pt]);if(v>bv){sec=best;sv=bv;bv=v;best=c}else if(v>sv){sv=v;sec=c}}
if(!best)break;const p=pf.get(best.k);top.sort((a,b)=>b[0]-a[0]);for(let j=1;j<top.length;j++){const [tv,tc,tp]=top[j];if(!OWN.has(tc.k))continue;const g=top[0][0]-tv,o=LOST.get(tc.k);if(o&&o.gap<=g)continue;const A=top[0][2];let wk='fit',wd=-1e9;for(const q in A){if(q==='own')continue;const dd=A[q]-tp[q];if(dd>wd){wd=dd;wk=q}}LOST.set(tc.k,{k:tc.k,pi:pick.length,win:best.k,r,gap:g,why:wk,abn:wk==='ab'?(AB[tc.a[0]]||{n:''}).n:''})}let run=null;if(top[1]){const A=top[0][2],B=top[1][2];let wk='fit',wd=-1e9;for(const q in A){if(q==='own')continue;const dd=A[q]-B[q];if(dd>wd){wd=dd;wk=q}}run={k:top[1][1].k,gap:top[0][0]-top[1][0],why:wk,abn:wk==='ab'?(AB[top[1][1].a[0]]||{n:''}).n:''}}pick.push([best,r,TY.map((x,i)=>i).filter(i=>W[i]>0),sec,top.slice(1,6).map(x=>x[1]),run]);team.push(best);ad(p);covAdd(best,CV,sP)}
const ctx={cap,egg,foes,s,F:FB,team},WN=opt.keep?[]:wnList(LOST,team,fx.length);
const mine=fx.map((f,i)=>{const v=f.pi>=0?presetSet(f.m,f.pi,cap,ctx):genSet(f.m,f.ri,ctx),T=TM[i];v.rs=T.g?'slot':f.rs;v.why=T.g?tr('slotR',RL[f.ri]):tr('yourPick');v.pick=T.g?tr('slotR',RL[f.ri]):tr('youAdded');v._r=T.r;if(T.ts){v._ts=T.ts;if(!opt.now&&T.ts.k===f.m.k&&T.ts.at===bi+':'+(BV[bi]||0)&&tsForce(v,T.ts,cap,s))v._tx=!(T.ab||T.mv||T.tr||T.it||T.pt)}if(T.g){v._g=1;v._alt=T.alt||[]}if(T.ab){abForce(v,T.ab);v._ab=T.ab}if(T.mv){mvForce(v,T.mv,ctx.cap,ctx.s);v._mv=T.mv}if(T.tr){trAdj(v,f.ri,ctx.s);v._tr=1}if(T.it||T.mv){itFix(v,{it:T.it,mv:T.mv,r:f.ri},ctx.s);v._it=T.it||null}if(T.pt){const z=PTK.find(q=>q[0]===T.pt);v.why=v.pick=tr('ptWhy',tr(z?z[1]:'tabT'));v._pt=T.pt}return v});
const mates=pick.map(([c,r0,wk,sec,alts,run])=>{const r=BXO?autoRole(c):r0,v=genSet(c,r,ctx),cv=cover(c,wk,v.ab.n),nm=cv.res.concat(cv.imm).map(x=>LT(x[0]));v.rs=BXO?'auto':'slot';v.why=nm.length?tr('covW',nm.slice(0,3).join(', ')):tr('slotR',RL[r]);v.pick=BXO?tr('boxPick',P.length,RL[r])+covTxt(cv,v.ab.n):pickWhy(c,r,cv,sec,P.length,foes,boss?BT(boss):'',v.ab.n);v._r='g'+r;v._g=1;v._alt=(alts||[]).map(a=>a.k);v._run=run;v._own=OWN.has(c.k);return v});
if(!mine.length&&!mates.length){o.innerHTML=`<p class="mu">${E(tr('noPick'))}</p>`;LASTT=null;return}
const sw=TY.map((x,i)=>i).filter(i=>W[i]>=2).map(LT),megas=team.filter(m=>m.tag).length,all=itUniq(mine.concat(mates),s);all.forEach((v,i)=>{if(i<mine.length)mine[i]=v;else mates[i-mine.length]=v});all.forEach((v,i)=>{v._i=i;if(v._alt)v._alt=v._alt.filter(k=>!all.some(x=>x.m.k===k)&&!(G.grp&&oneClash(k,all.filter(x=>x!==v).map(x=>x.m.k),s))).slice(0,3);const rp=MINE?mineSets('party').find(r=>r.m.k===v.m.k)||mineSets('party').find(r=>r.m.d===v.m.d):null;v._real=rp||null});if(!opt.keep&&!opt.swap)thPush(all,bi);const free=opt.keep?6-all.length:0,miss=TY.map((x,i)=>i).filter(i=>!all.some(v=>v.mv.some(y=>y.c&&EF[y.t][i]>1))).map(LT),nores=TY.map((x,i)=>i).filter(i=>!all.some(v=>dm(i,v.m.t,v.ab.n)<1)).map(LT);
const flt=BXO?tr('hBox'):(opt.now||$('#avf').checked)?tr('hAv'):'';
let head='';if(boss){const ace=Math.max(...foes.map(f=>f.lv));head=`<div class="tgt"><b>${E(tr('hAgainst',BT(boss)))}</b>${boss.v[BV[bi]][0]?' ('+E(vLab(boss,BV[bi]))+')':''}${E(tr('hAce',ace,cap,DIFN[DIF])+flt)}</div>`}
else head=`<div class="tgt">${E(tr('hMoves',cap,STG[s])+flt)}</div>`;head+=avWarnH(mine.map(v=>v.m),s,boss?BT(boss):'')+moWarn(mine.map(v=>v.m))+moFewH(all,s);if(boss)head+='<div id="ttbox"></div>';if(FB!=='s')head=head.replace('</div>',` · <b>${E(tr({d:'fmDd',t:'fmTt',r:'fmRr'}[FB]))}</b></div>`);
const PL=s<POST?CAPS[s]:boss?Math.max(...foes.map(f=>f.lv)):100;LAST=sdText(all,PL);const LB=leadBox(all,foes,Math.min(100,PL));LASTT={all,PL,bi,lead:LB.i};if(SIMX)SIMX.setTeam(all,PL,bi,LB.i,Math.max(0,BOSS.findIndex(b=>b.st>=s)),ns===1);setTimeout(ttBoxR,0);if(boss&&FB==='s')setTimeout(ldTestR,60);if(boss&&FB!=='s')ldAuto(0);
const FBOX=FB!=='s'?fmtH(boss&&fmtOf(boss.tag)?boss.tag:{d:'Double battle',t:'Triple battle',r:'Rotation battle'}[FB],foes||[],{P:all,src:'team'},boss&&boss.src,bi>=0?{bi,vi:BV[bi],fo:boss&&fmtOf(boss.tag)?'':FB}:null):'';
o.innerHTML=head+(free>0?frH(free):'')+mine.map(v=>card(v,1,matchup(v,foes),ctx)).join('')+mates.map(v=>card(v,0,matchup(v,foes),ctx)).join('')+`<button type="button" class="mysv" data-myt="save">💾 ${E(tr('hwSv'))}</button>`+(FB!=='s'?FBOX:LB.h)+`<details class="tmo"${TMO?' open':''}><summary><b>${E(tr('hwTm'))}</b></summary>`+lkBar(all)+whyNH(WN,mine.length)+`<p class="mu">${E((sw.length?tr('sumW',sw.join(', ')):tr('sumNoW'))+(miss.length?tr('sumCov',miss.join(', ')):tr('sumCovAll'))+(nores.length?tr('sumNoRes',nores.join(', ')):tr('sumAllRes'))+(megas>1?tr('sumMega'):'')+(!opt.keep&&pick.length<tpl.length?tr('sumShort'):''))}</p>`+(boss?plan(all,foes,PL,BT(boss),boss.v[BV[bi]][0]):'')+nbH()+`<div class="c"><button class="on" data-copy="1">${E(tr('copy'))}</button> <span class="mu" id="cpm" role="status"></span><textarea id="cpt" readonly hidden rows="12" aria-label="${E(tr('teamTxt'))}"></textarea></div></details>`;{const t=o.querySelector('.tmo');t.addEventListener('toggle',()=>TMO=t.open)}
BUILT=1;mpSync();if(!ns){bsub('team');o.scrollIntoView({behavior:'smooth',block:'start'})}}
const evRole=r=>/Wall|Tank|Stall/.test(r[0])?(/SpD/.test(r[4])&&!/Def/.test(r[4])?3:2):/SpA/.test(r[4])?1:/Atk/.test(r[4])?0:4;
/* main games: Pokémon of which the game only lets you take one (starters, the two fossils …): a suggested team has at most one of each such group. null = no such limit (also for the ones in your save and those met in the wild by then) */
function oneG(k,s){if(!G.grp)return null;const f=famK(k),m=BYK.get(f);if(!m||ownSet().has(k))return null;if(s==null)s=ST;if((ENC[f]||[]).some(e=>(e[6]||0)<=s&&!/Gift|Starter/.test(e[1])))return null;const w=s<POST?(G.one||[]).findIndex(l=>l.includes(m.d)):-1;if(w>=0)return 'o'+w;const i=G.starters.lines.findIndex(l=>l.includes(m.d));return i>=0&&m.wh&&/Starter/.test(m.wh[1])?'st':null}
function oneClash(k,ks,s){const g=oneG(k,s);return !!g&&ks.some(x=>famK(x)!==famK(k)&&oneG(x,s)===g)}
/* ---------- locks, swaps, real sets, history ---------- */
let LOCKS=new Set(LS.g('locks',[]));const lkSave=()=>LS.s('locks',[...LOCKS]);
function toTM(list){TM.length=0;list.forEach(v=>TM.push({k:v.m.k,r:v._r||'a',g:v._g?1:0,alt:v._alt||[],ab:v._ab||null,mv:v._mv||null,tr:v._tr||0,it:v._it||null,pt:v._pt||null,ts:v._ts||null}));slots()}
function curTM(){if(LASTT)toTM(LASTT.all);lkSave();return {}}
function teamRegen(){if(!LASTT)return;const keep=LASTT.all.filter(v=>LOCKS.has(v.m.k));toTM(keep);fillTeam(0,{now:1})}
/* Mega switch on a team card: the same Pokémon, in battle as its normal form or as its Mega / Primal form.
   Shown when the Mega Stone can be had at this point, or your party Pokémon already holds it. The set is rebuilt for
   the form chosen, so the normal form gets its own best item instead of the stone. */
function mgForms(m){const base=m.tag?mgBase(m):m;if(!base)return null;const ms=MONS.filter(x=>x.d===m.d&&x.tag&&MS[x.k]&&mgBase(x)===base);return ms.length?[base,...ms]:null}
function mgBase(m){return BYK.get(HOLD.get(m.k))||MONS.find(x=>x.d===m.d&&!x.tag&&x.k.endsWith('-0'))||MONS.find(x=>x.d===m.d&&!x.tag)||null}
const mgvSw=(nm,mm)=>`<div class="tb mgsw"><span class="sm mu">${E(tr('mgShow'))}</span><button type="button" data-mgvt="n" class="on" aria-pressed="true">${E(LP(nm.n))}</button><button type="button" data-mgvt="m" aria-pressed="false">🧬 ${E(LP(mm.n))}</button></div>`;
/* Team tab card of a Mega: the normal-form view (with your Pokémon's real ability, if it's yours) */
function mgNormalV(v){const b=mgBase(v.m);if(!b)return null;const ra=v._real&&v._real.ab&&v._real.ab.n,a=ra?abByName(ra):AB[b.a[0]];return Object.assign({},v,{m:b,ab:a||v.ab})}
function mgSwOld(v,ctx){const F=mgForms(v.m);if(!F)return '';const s=ctx&&ctx.s!=null?ctx.s:ST,hold=v._real&&v._real.i,ok=x=>!x.tag||x.k===v.m.k||hold===MS[x.k]||(canIt('Key Stone',s)&&canIt(MS[x.k],s)),L=F.filter(ok);if(L.length<2)return '';
const oth=(LASTT?LASTT.all:[]).find((x,j)=>j!==v._i&&x.m&&x.m.tag&&MS[x.m.k]);
return `<div class="tb mgsw"><span class="sm mu">${E(tr('mgSwL'))}</span>${L.map(x=>`<button type="button" data-mgsw="${v._i}|${E(x.k)}" class="${x.k===v.m.k?'on':''}" aria-pressed="${x.k===v.m.k}">${x.tag?'🧬 ':''}${E(LP(x.n))}</button>`).join('')}</div>${oth?`<p class="sm warn">⚠️ ${E(tr('mcOne',LP(oth.m.n)))}</p>`:''}${mgCmpH(v,ctx,L)}`}
/* Mega vs normal on the card: what changes, and how each form (with its own set) does against the boss:
   the one the team is built for, else the next one */
function mgCmpH(v,ctx,L){try{const N=L.find(x=>!x.tag),M=v.m.tag?v.m:L.find(x=>x.tag);if(!N||!M)return '';
let ri=RL.indexOf(v.r);if(ri<0)ri=/^g(\d)/.test(v._r||'')?+v._r[1]:0;
const c2={cap:ctx.cap,egg:ctx.egg,s:ctx.s,foes:ctx.foes,F:ctx.F,team:ctx.team},sN=v.m.k===N.k?v:genSet(N,ri,c2),sM=v.m.k===M.k?v:genSet(M,ri,c2);
const nb=ctx.foes?null:nextBoss(),bi=ctx.foes?$('#tgt').value:nb,foes=(ctx.foes||(nb>=0?bossFoes(nb,BV[nb]):[])).filter(f=>f.m).map(foeB).filter(Boolean),lv=ctx.cap||50;
const row=(lab,a,b)=>`<tr><th>${E(lab)}</th><td>${a}</td><td>${b}</td></tr>`,sd=[N,M].map(m=>m.s),diff=[0,1,2,3,4,5].filter(i=>sd[0][i]!==sd[1][i]);
let h=row(tr('mcType'),N.t.map(t=>E(LT(t))).join('/'),M.t.map(t=>E(LT(t))).join('/'))+row(tr('mcAb'),E(LA(sN.ab.n)),E(LA(sM.ab.n)))+row(tr('mcItem'),E(LI(sN.i)||'—'),E(LI(sM.i)||'—'));
diff.forEach(i=>{h+=row(tr('n'+i),sd[0][i],`${sd[1][i]} <span class="mu">(${sd[1][i]>sd[0][i]?'+':''}${sd[1][i]-sd[0][i]})</span>`)});
if(foes.length){const f=s=>{const A=meB(s,lv);let hit=0,ko=0,take=0,fast=0;foes.forEach(D=>{const b=best(A,D),t=best(D,A);if(b){hit+=(b.p[0]+b.p[1])/2;if(b.p[0]>=50)ko++}if(t)take+=(t.p[0]+t.p[1])/2;if(spd(A)>spd(D))fast++});return{hit:Math.round(hit/foes.length),ko,take:Math.round(take/foes.length),fast}},a=f(sN),b=f(sM),n=foes.length,bt=v=>`<b>${v}</b>`;
const pick=(x,y,hi)=>hi?(x>y?[bt(x+'%'),y+'%']:y>x?[x+'%',bt(y+'%')]:[x+'%',y+'%']):(x<y?[bt(x+'%'),y+'%']:y<x?[x+'%',bt(y+'%')]:[x+'%',y+'%']);
h+=`<tr><th colspan="3" class="mcb">${E(tr('mcVs',bi!==''&&bi!=null&&+bi>=0&&BOSS[+bi]?BT(BOSS[+bi]):'—'))}</th></tr>`;
h+=row(tr('mcHit'),...pick(a.hit,b.hit,1))+row(tr('mcKo'),`${a.ko}/${n}`,`${b.ko}/${n}`)+row(tr('mcTake'),...pick(a.take,b.take,0))+row(tr('mcSpd'),`${a.fast}/${n}`,`${b.fast}/${n}`)}
return `<details class="mgcmp"><summary class="sm">📊 ${E(tr('mcT'))}</summary><table class="sm"><thead><tr><th></th><th>${E(LP(N.n))}</th><th>🧬 ${E(LP(M.n))}</th></tr></thead><tbody>${h}</tbody></table></details>`}catch(e){return ''}}
function mgOneH(v){const oth=(LASTT?LASTT.all:[]).find((x,j)=>j!==v._i&&x.m&&x.m.tag&&MS[x.m.k]);return oth?`<p class="sm warn">⚠️ ${E(tr('mcOne',LP(oth.m.n)))}</p>`:''}
function teamForm(i,k){if(!LASTT||!LASTT.all[i]||!BYK.get(k))return;const old=LASTT.all[i];if(old.m.k===k)return;const list=LASTT.all.slice();
list[i]={m:BYK.get(k),_r:/^p/.test(old._r||'')?'a':old._r,_g:old._g,_alt:old._alt,_tr:old._tr,_pt:old._pt};if(LOCKS.has(old.m.k)){LOCKS.delete(old.m.k);LOCKS.add(k)}lkSave();toTM(list);const y=window.scrollY;fillTeam(1,{keep:1,swap:1});window.scrollTo(0,y)}
function teamSwap(i,k){if(!LASTT||!LASTT.all[i]||!BYK.get(k))return;const old=LASTT.all[i],list=LASTT.all.slice();
const nv={m:BYK.get(k),_r:old._r,_g:1,_alt:[old.m.k].concat((old._alt||[]).filter(x=>x!==k))};list[i]=nv;LOCKS.delete(old.m.k);lkSave();toTM(list);const y=window.scrollY;fillTeam(1,{keep:1,swap:1});window.scrollTo(0,y)}
function lkBar(all){const n=all.filter(v=>!LOCKS.has(v.m.k)).length,l=all.length-n;if(!all.length)return '';
return `<div class="c rgn"><p class="sm mu">${E(tr('lkHelp'))}</p><div class="tb"><button type="button" class="on" data-regen="1"${n&&(l||$('#tgt').value!=='')?'':' disabled'}>🔄 ${E(tr('regen',n))}</button>${l?`<span class="sm mu">📌 ${E(tr('lkN',l))}</span>`:''}</div></div>`}
function famK(k){const m=BYK.get(k);if(m&&m.tag){const b=MONS.find(x=>x.d===m.d&&!x.tag);if(b)k=b.k}for(let i=0,p;i<4&&(p=EDG.get(k));i++)k=p[0];return k}
function ownDir(){const d=new Set(BOX);try{(MINE?mineSets('party'):[]).forEach(v=>d.add(v.m.k))}catch(e){}return d}
function wnList(L,team,off){const tf=new Set(team.map(m=>famK(m.k))),by=new Map();for(const o of L.values()){const m=BYK.get(o.k);if(!m)continue;const f=famK(o.k);if(tf.has(f))continue;if(m.tag&&team.some((x,i)=>x.tag&&i!==off+o.pi))continue;const b=by.get(f);if(!b||o.gap<b.gap)by.set(f,Object.assign({f},o))}return [...by.values()].sort((a,b)=>a.gap-b.gap).slice(0,6)}
function whyNH(L,off){if(!L.length)return '';const D=ownDir(),G=new Map();L.forEach(o=>{if(!G.has(o.pi))G.set(o.pi,[]);G.get(o.pi).push(o)});
const row=o=>{const m=BYK.get(o.k),w=BYK.get(o.win);if(!m||!w)return '';const sk=D.has(o.k)?null:[...D].find(x=>famK(x)===o.f),sm=sk&&BYK.get(sk),gk=o.gap<.15?'gap0':o.gap<.4?'gap1':'gap2',cl=Math.max(12,Math.min(100,Math.round(100-o.gap*70)));
return `<div class="row">${pic(m)}<div><b>${E(LP(m.n))}</b>${mgI(m)}${sm?` <span class="mu sm">${E(tr('wnFrom',LP(sm.n)))}</span>`:''}<br><span class="sm mu">${E(o.why==='ab'?tr('rsAb',LA(o.abn)):tr(RSK[o.why]||'rsFit'))}</span><span class="gapw"><span class="gapb ${gk}" role="img" aria-label="${E(tr(gk))}"><i style="width:${cl}%"></i></span><span class="mu sm">${E(tr(gk))}</span></span></div><button type="button" class="wnsw" data-swap="${off+o.pi}|${E(o.k)}" aria-label="${E(tr('wnSw',LP(m.n),LP(w.n)))}">🔁 ${E(tr('wnUse'))}</button></div>`};
return `<details class="c whyn"><summary>🤔 ${E(tr('wnT',L.length))}</summary><p class="sm mu">${E(tr('wnP'))}</p>${[...G.values()].map(g=>{const w=BYK.get(g[0].win);return `<p class="wng sm"><b>${E(tr('wnLost',RL[g[0].r],w?LP(w.n):'?'))}</b></p>${g.map(row).join('')}`}).join('')}</details>`}
const RSK={fit:'rsFit',sy:'rsSy',bs:'rsBoss',ty:'rsTy',mv:'rsMv',cov:'rsCov',ab:'rsAb',fm:'rsFm'};
function altH(v){const R=v._run,ks=v._alt,bt=k=>{const m=BYK.get(k);return m?`<button type="button" data-swap="${v._i}|${E(k)}" aria-label="${E(tr('altSwap',LP(m.n)))}">🔁 ${mini(k)}${E(LP(m.n))}</button>`:''};let h='',rest=ks;
if(R&&ks[0]===R.k&&BYK.get(R.k)){{const cl=Math.max(12,Math.min(100,Math.round(100-R.gap*70))),gk=R.gap<.15?'gap0':R.gap<.4?'gap1':'gap2';h+=`<p class="alt alt1 sm"><b>🥈 ${E(tr(R.gap<.4?'altC':'altN'))}</b> ${bt(R.k)} <span class="mu">${E(R.why==='ab'?tr('rsAb',LA(R.abn)):tr(RSK[R.why]||'rsFit'))}</span><span class="gapw"><span class="gapb ${gk}" role="img" aria-label="${E(tr(gk))}"><i style="width:${cl}%"></i></span><span class="mu">${E(tr(gk))}</span></span></p>`}rest=ks.slice(1)}
if(rest.length)h+=`<p class="alt sm"><span class="mu">${E(tr('altT'))}</span> ${rest.map(bt).join(' ')}</p>`;return h}
function realH(r,v,cap){const ev=['s0','s1','s2','s3','s4','s5'].map((k,i)=>r.ev[i]?r.ev[i]+' '+tr(k):'').filter(Boolean).join(' / '),S=diffSug(r,v,cap).sug;
return `<div class="real"><p class="sm"><b>🎒 ${E(tr('realT',LP(r.m.n)))}${r.sh?' ✨':''}</b> · ${E(tr('srcLv',r.lv))}</p><p class="sm">${E(LN(r.nat))} · ${E(LA(r.ab.n))}${r.i?' · '+E(LI(r.i)):''}<br>${r.mv.map(x=>E(LM(x.n))).join(' / ')}${ev?`<br><span class="mu">${E(tr('realEv',ev))}</span>`:''}</p>${S.length?`<p class="sm"><b>${E(tr('realSug'))}</b></p><ul class="sug">${S.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:`<p class="ok sm">${E(tr('realOk'))}</p>`}</div>`}
function thPush(all,bi){if(!all.length)return;const H=LS.g('thist',[]),key=all.map(v=>v.m.k).join(',');const h=H.filter(x=>x.ks.map(e=>e.k).join(',')!==key);
h.unshift({at:Date.now(),bi,ks:all.map(v=>({k:v.m.k,r:v._r||'a',g:v._g?1:0,alt:v._alt||[],ts:v._ts||null}))});LS.s('thist',h.slice(0,5));thR()}
/* My teams: saved with a name on this device (and in the backup code); the last teams made stand below them */
let MYTO=false,MYTE=-1,MYTM='';
const mytL=()=>LS.g('myt',[]),mytKey=ks=>ks.map(e=>[e.k,e.ab||'',e.mv||'',e.it||'',e.pt||''].join('~')).sort().join('|');
function mytSave(){if(!LASTT||!LASTT.all.length)return;const ks=LASTT.all.map(v=>({k:v.m.k,r:v._r||'a',g:v._g?1:0,alt:v._alt||[],ab:v._ab||null,mv:v._mv||null,tr:v._tr||0,it:v._it||null,pt:v._pt||null,ts:v._ts||null})),L=mytL(),i=L.findIndex(x=>mytKey(x.ks)===mytKey(ks));MYTO=true;
if(i>=0){MYTE=-1;MYTM=tr('hwAl')}else{const v=$('#tgt').value,bi=v===''?-1:+v,mg=LASTT.all.find(x=>x.m.tag)||LASTT.all[0],ot=LASTT.all.find(x=>x!==mg);
L.unshift({n:LP(mg.m.n)+(ot?' + '+LP(ot.m.n):''),at:Date.now(),bi,f:FMTB,ks});LS.s('myt',L.slice(0,30));MYTE=0;MYTM=tr('hwSvd')}
thR();const el=$('#thist');if(el)el.scrollIntoView({block:'center'});if(MYTE>=0)buChg()}
function mytDo(a,b){const [q,x]=a.split(':'),i=+x,L=mytL(),o=L[i];if(q==='save'){mytSave();return}if(!o)return;
if(q==='ren'){MYTE=i;MYTM='';thR();const n=$('#mytn');if(n){n.focus();n.select()}return}
if(q==='ok'){const n=($('#mytn')||{}).value;if(n&&n.trim())o.n=n.trim().slice(0,40);LS.s('myt',L);MYTE=-1;MYTM='';thR();return}
if(q==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent=tr('hwDl2');return}L.splice(i,1);LS.s('myt',L);MYTE=-1;MYTM='';thR();return}
if(q==='load'){toTM(o.ks.filter(e=>BYK.get(e.k)).slice(0,6).map(e=>({m:BYK.get(e.k),_r:e.r,_g:e.g,_alt:e.alt,_ab:e.ab,_mv:e.mv,_tr:e.tr,_it:e.it,_pt:e.pt,_ts:e.ts})));const bi=BOSS[o.bi]&&!BEAT[o.bi]?o.bi:'';$('#tgt').value=String(bi);$('#tgt').dispatchEvent(new Event('change'));if(o.f&&bi==='')fmtSet(o.f,'');MYTO=false;MYTE=-1;MYTM='';fillTeam(0,{keep:1,swap:1});thR();const el=$('#out');if(el)el.scrollIntoView({block:'start'})}}
function mytH(){return mytL().map((h,i)=>{const M=h.ks.map(e=>BYK.get(e.k)).filter(Boolean),b=h.bi>=0&&BOSS[h.bi]?tr('hiVs',BT(BOSS[h.bi])):'';
return `<li>${MYTE===i?`<span class="myn"><input id="mytn" type="text" maxlength="40" autocomplete="off" aria-label="${E(tr('hwNm'))}" value="${E(h.n)}"><button type="button" class="on" data-myt="ok:${i}">OK</button></span>`:`<b>${E(h.n)}</b>`}${b?` <span class="mu sm">${E(b)}</span>`:''}<div class="myi">${M.map(m=>`<span title="${E(LP(m.n))}">${mini(m.k,mySh(m.k))||E(LP(m.n))}</span>`).join('')}</div><div class="tb"><button type="button" class="on" data-myt="load:${i}">${E(tr('hiLoad'))}</button><button type="button" data-myt="ren:${i}">✏️ ${E(tr('hwRn'))}</button><button type="button" data-myt="del:${i}">${E(tr('hwDl'))}</button></div></li>`}).join('')}
function thR(){const el=$('#thist');if(!el)return;const H=LS.g('thist',[]),S=mytL();if(!H.length&&!S.length){el.innerHTML='';return}
el.innerHTML=`<details class="c hist"${MYTO?' open':''}><summary>💾 ${E(tr('hwMy'))}${S.length?` (${S.length})`:''}</summary>${MYTM?`<p class="adv sm" role="status">✅ ${E(MYTM)}</p>`:''}${S.length?`<ul class="myt">${mytH()}</ul>`:''}${H.length?`<p class="mu sm"><b>🕘 ${E(tr('hwRc'))}</b></p>`:''}<ol class="hil">${H.map((h,i)=>{const nm=h.ks.map(e=>BYK.get(e.k)).filter(Boolean).map(m=>LP(m.n)).join(', '),b=h.bi>=0&&BOSS[h.bi]?' · '+tr('hiVs',BT(BOSS[h.bi])):'',t=new Date(h.at).toLocaleString(LOC(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
return `<li><span>${E(nm)}</span><br><span class="mu sm">${E(t+b)}</span> <button type="button" data-thload="${i}">${E(tr('hiLoad'))}</button></li>`}).join('')}</ol></details>`;const D=el.querySelector('details');D.addEventListener('toggle',()=>{MYTO=D.open;if(!MYTO&&(MYTM||MYTE>=0)){MYTM='';MYTE=-1;thR()}})}
function thLoad(i){const h=LS.g('thist',[])[i];if(!h)return;TM.length=0;h.ks.forEach(e=>{if(BYK.get(e.k))TM.push({k:e.k,r:e.r,g:e.g,alt:e.alt||[]})});slots();
if(h.bi>=0&&BOSS[h.bi]){$('#tgt').value=String(h.bi);$('#tgt').dispatchEvent(new Event('change'))}fillTeam(0,{keep:1,swap:1})}
/* ---------- remove members from a built team, then refill ---------- */
function teamRemove(i){if(!LASTT||!LASTT.all[i])return;const keep=LASTT.all.filter((v,j)=>j!==i);
LOCKS.delete(LASTT.all[i].m.k);lkSave();toTM(keep);
if(!TM.length){$('#out').innerHTML=`<p class="mu">${E(tr('noPick'))}</p>`;LASTT=null;return}
const y=window.scrollY;fillTeam(1,{keep:1});window.scrollTo(0,y)}
function frH(n){return `<div class="c fre"><p><b>${E(tr('frT',6-n))}</b></p><p class="mu sm">${E(tr('frP'))}</p><button type="button" class="on" data-fill="now">✨ ${E(tr('frBtn'))}</button></div>`}
/* ---------- gym leaders from badges ---------- */
const GYM=G.gyms;
const isGym=b=>b&&b.bc==='Leader'&&GYM.includes(b.bn)&&b.st<POST;
function bkFixR(){const el=$('#bkfix');if(!el)return;const bad=BOSS.some((b,bi)=>BEAT[bi]&&!isGym(b)),on=bad&&!LS.g('bkfix',0)&&LS.g('mine',null)&&!(MINE&&MINE.wins)&&!G.grp&&(tab=='b'||tab=='x');el.hidden=!on;
if(on)el.innerHTML=`<div class="c buhint"><p class="sm">⚠️ ${E(tr('bkFixT'))}</p><div class="tb"><button type="button" class="on" data-bkfix="yes">${E(tr('bkFixBtn'))}</button><button type="button" data-bkfix="no">${E(tr('bkFixNo'))}</button></div></div>`}
/* ---------- hazard / weather warnings ---------- */
const WHZ=['stealthrock','spikes','toxicspikes','stickyweb'],WWX=['raindance','sunnyday','sandstorm','hail','snowscape','chillyreception'],WAB=['drizzle','drought','sandstream','snowwarning','primordialsea','desolateland','orichalcumpulse'],WSC=['reflect','lightscreen','auroraveil'],
WST=['willowisp','toxic','thunderwave','spore','sleeppowder','yawn','glare','hypnosis','nuzzle','darkvoid','stunspore','lovelykiss','sing'],WPR=['extremespeed','aquajet','bulletpunch','iceshard','machpunch','quickattack','shadowsneak','suckerpunch','vacuumwave','accelerock','jetpunch','firstimpression','fakeout','grassyglide'];
function foeWarn(f){const W=[],ab0=String(f.ab||'').split(' / ')[0],ab=norm(ab0);
if(WAB.includes(ab))W.push({c:'wx',n:LA(ab0),t:tr('wWxA',LA(ab0))});
for(const n of (f.mv||[])){const k=norm(n);
if(WHZ.includes(k))W.push({c:'haz',n:LM(n),t:tr('wHaz',LM(n))});else if(WWX.includes(k))W.push({c:'wx',n:LM(n),t:tr('wWx',LM(n))});
else if(k==='trickroom')W.push({c:'tr',n:LM(n),t:tr('wTR',LM(n))});else if(k==='tailwind')W.push({c:'tw',n:LM(n),t:tr('wTW',LM(n))});
else if(WSC.includes(k))W.push({c:'scr',n:LM(n),t:tr('wScr',LM(n))});else if(isSetup(k)||['shiftgear','bellydrum','workup','growth','curse'].includes(k))W.push({c:'set',n:LM(n),t:tr('wSet',LM(n))});
else if(WST.includes(k))W.push({c:'st',n:LM(n),t:tr('wSt',LM(n))});else if(WPR.includes(k))W.push({c:'pr',n:LM(n),t:tr('wPr',LM(n))})}
if(ab==='intimidate')W.push({c:'int',n:LA(ab0),t:tr('wInt',LA(ab0))});
if(f.it==='Focus Sash'||ab==='sturdy')W.push({c:'sash',n:f.it==='Focus Sash'?LI(f.it):LA(ab0),t:tr('wSash',f.it==='Focus Sash'?LI(f.it):LA(ab0))});return W}
function wTeamH(foes){const L=[],seen=new Set();for(const f of foes.filter(f=>f.m))for(const w of foeWarn(f))if(['haz','wx','tr','tw','scr','set','int'].includes(w.c)){const k=w.n+'|'+f.m.n;if(!seen.has(k)){seen.add(k);L.push(`${w.n} (${LP(f.m.n)})`)}}
return L.length?`<p class="sm warn">🧭 <b>${E(tr('wTeam'))}</b> ${E(L.slice(0,7).join(' · '))}${L.length>7?' …':''}</p>`:''}
/* ---------- catch planner ---------- */
async function catchPlan(bi,vi,cap,foes,team,own,may){const F=foes.filter(f=>f.m);if(!F.length)return null;
const P=pool(ST,true,$('#lg').checked,own).filter(m=>moOk(m)&&(!may||may(m)));
const pre=P.map(m=>{let o=0,d=0;for(const f of F){o+=Math.max(...m.t.map(t=>dm(t,f.m.t,String(f.ab||'').split(' / ')[0])));d+=Math.max(...f.m.t.map(t=>dm(t,m.t,'')))}return{m,sc:o-d+m.bst/150}}).sort((a,b)=>b.sc-a.sc).slice(0,60);
const C=pre.map(x=>{const v=genSet(x.m,autoRole(x.m),{cap,egg:$('#eg').checked,foes:F,s:ST});v.lv=cap;return v}).filter(v=>v.mv.length);if(!C.length)return null;
const [T,K]=await Promise.all([team.length?SIMX.scores(team,bi,vi,cap):null,SIMX.scores(C,bi,vi,cap)]);
const cl=x=>Math.max(-80,Math.min(160,x)),best=K.foes.map((_,j)=>T?Math.max(...T.S.map(r=>cl(r[j]))):-20);
const R=C.map((v,i)=>{const g=K.S[i].map((x,j)=>Math.max(0,cl(x)-best[j]));return{v,gain:g.reduce((a,b)=>a+b,0),top:g.map((x,j)=>[x,j]).filter(a=>a[0]>15).sort((a,b)=>b[0]-a[0]).slice(0,2).map(a=>K.foes[a[1]])}}).filter(r=>r.gain>20&&r.top.length).sort((a,b)=>b.gain-a.gain).slice(0,3);
return{R,weak:K.foes.map((n,j)=>[n,best[j]]).sort((a,b)=>a[1]-b[1])[0]}}
function catchH(C){if(!C)return '';if(!C.R.length)return `<p class="sm mu">🎯 ${E(tr('ctNone'))}</p>`;
return `<details class="ctp"><summary>🎯 ${E(tr('cwT'))}</summary><ul class="rvl">${C.R.map(r=>`<li><b>${E(LP(r.v.m.n))}</b> ${tb(r.v.m.t)}<br>${E(tr('ctWhy',r.top.map(LP).join(', ')))}<br><span class="mu sm">${where(r.v.m)}</span><br><button type="button" data-add="${E(r.v.m.k)}" data-go="1">${E(tr('teamBtn'))}</button></li>`).join('')}</ul><p class="mu sm">${E(tr('ctNote'))}</p></details>`}
const PTX={sand:'Smooth Rock',rain:'Damp Rock',sun:'Heat Rock',hail:'Icy Rock',eterr:'Terrain Extender',gterr:'Terrain Extender',pterr:'Terrain Extender',mterr:'Terrain Extender'},PTI={tw:'🌬️',ho:'💥',bal:'⚖️',tr:'🔄',sand:'🏜️',rain:'🌧️',sun:'☀️',hail:'❄️'},TEI={electricsurge:'⚡',grassysurge:'🌿',psychicsurge:'🔮',mistysurge:'🌫️'},ptIc=(k,t)=>`<span class="pti" aria-hidden="true">${TK[k]?TEI[TK[k]]:PTI[k]}</span>`;
const PTK=[['ho','pt0n'],['bal','pt1n'],['tr','pt7n'],['sand','pt2n'],['rain','pt3n'],['sun','pt4n'],['hail','pt5n'],['eterr','ptTnE'],['gterr','ptTnG'],['pterr','ptTnP'],['mterr','ptTnM']],PTD={ho:'pt0dA',bal:'pt1dA',sand:'pt2dA',rain:'pt3dA',sun:'pt4dA',hail:'pt5dA',tr:'pt7dA',tw:'ptTwD'};
const WX={sand:{set:'sandstream',ab:['sandrush','sandforce','sandveil'],ty:['Rock','Ground','Steel']},rain:{set:'drizzle',ab:['swiftswim','raindish','hydration','dryskin'],ty:['Water']},sun:{set:'drought',ab:['chlorophyll','solarpower','flowergift','leafguard'],ty:['Fire']},hail:{set:'snowwarning',ab:['slushrush','icebody','snowcloak'],ty:['Ice'],mv:'auroraveil'}};
const TERR={electricsurge:{ab:['surgesurfer','quarkdrive'],ty:['Electric'],d:'ptTeE',mv:'electerrain'},grassysurge:{ab:['grasspelt'],ty:['Grass'],d:'ptTeG',mv:'grassyterrain',alt:'seedsower'},psychicsurge:{ab:[],ty:['Psychic'],d:'ptTeP',mv:'psychicterrain'},mistysurge:{ab:[],ty:[],d:'ptTeM',mv:'mistyterrain'}},TK={eterr:'electricsurge',gterr:'grassysurge',pterr:'psychicsurge',mterr:'mistysurge'},PTAB={sand:'Sand Rush',rain:'Swift Swim',sun:'Chlorophyll',hail:'Slush Rush'};
const PTC={},PTKD=[['tw','ptTw'],['tr','pt7n'],['rain','pt3n'],['sun','pt4n'],['sand','pt2n'],['hail','pt5n'],['eterr','ptTnE'],['gterr','ptTnG'],['pterr','ptTnP'],['mterr','ptTnM'],['bal','pt1n'],['ho','pt0n']];
const ptF=()=>FMTB==='d'||FMTB==='t'?FMTB:'s';
function abForce(v,k){const m=v.m,ids=[...m.a.map((id,i)=>[id,i]),...(m.h&&!m.a.includes(m.h)?[[m.h,'h']]:[])].filter(([id])=>AB[id]),f=ids.find(([id])=>norm(AB[id].n)===k);if(!f)return;v.ab=Object.assign({},AB[f[0]],{slot:f[1]});v.abAlt=ids.filter(([id])=>id!==f[0]).map(([id,sl])=>Object.assign({},AB[id],{slot:sl}))}
const MQC={},CVC={};
function covSet(c,s){const key=c.k+'|'+s;if(key in CVC)return CVC[key];const cap=capOf(s),ph=c.s[1]>=c.s[3]*.9,sp=c.s[3]>=c.s[1]*.9,ty=new Set();for(const [id,o] of learn(c)){const mv=MV[id];if(!mv||!mv.c||mv.p<60||BAD.has(mv.k)||!ok(o,cap,false,s))continue;if((mv.c===1&&ph)||(mv.c===2&&sp))ty.add(mv.t)}const se=new Set();for(let d=0;d<TY.length;d++)for(const t of ty)if(dm(t,[d])>1){se.add(d);break}return CVC[key]=se}
function abAdj(c,s){if(s==null)return null;const a=c.a.map(id=>AB[id]&&norm(AB[id].n)).filter(Boolean);if(!a.length||!a.every(x=>x==='truant'||x==='defeatist'||x==='slowstart'))return null;const b=c.s.slice();
if(a.includes('truant')){const gi=(c.s[1]>=c.s[3]?['gigaimpact','hyperbeam']:['hyperbeam','gigaimpact']).find(k=>canMv(c,k,s))||null,k=gi?.8:.5;b[1]*=k;b[3]*=k;if(!gi){b[2]*=.8;b[4]*=.8;b[5]*=.7}return{s:b,mv:gi,tru:1}}
if(a.includes('defeatist')){b[1]*=.8;b[3]*=.8;return{s:b}}b[1]*=.6;b[5]*=.6;return{s:b}}
const abPen=(c,r,s)=>{const j=abAdj(c,s);return j?(fit(c,r)-fit(Object.assign({},c,{s:j.s}),r))/20+(j.tru&&!j.mv?1:0):0};
const covG=(c,CV,s)=>{let n=0;covSet(c,s).forEach(x=>{if(!CV.has(x))n++});return Math.min(n,6)*.15},covAdd=(c,CV,s)=>covSet(c,s).forEach(x=>CV.add(x));
function mvQ(c,r,s){const cat=r==0?1:r==1?2:c.s[1]>=c.s[3]?1:2,key=c.k+'|'+cat+'|'+s;if(key in MQC)return MQC[key];const cap=capOf(s),ty=new Set();let stab=0;for(const [id,o] of learn(c)){const mv=MV[id];if(!mv||mv.c!==cat||mv.p<60||BAD.has(mv.k)||!ok(o,cap,false,s))continue;ty.add(mv.t);if(c.t.includes(mv.t)&&mv.p>=70)stab=1}return MQC[key]=(stab?.6:-1.2)+Math.min(3,ty.size)*.35-(ty.size<2?.8:0)}
const canMv=(m,k,s)=>{const o=learn(m).get(MVN[k]);return !!o&&ok(o,capOf(s),false,s)};
function mvForce(v,k,cap,s){if(!k||v.mv.some(x=>norm(x.n)===k))return;const id=MVN[k],mv=MV[id];if(!mv)return;const o=avO(learn(v.m).get(id)||{},cap,{s,egg:false});let ix=Math.min(3,v.mv.length);if(mv.c){const j=v.mv.findIndex(x=>x.c&&x.t===mv.t);if(j>=0)ix=j}v.mv[ix]={n:mv.n,t:mv.t,c:mv.c,src:srcOf(o,cap),o}}
function trAdj(v,ri,s){const ph=ri==0||(ri==4&&v.m.s[1]>=v.m.s[3]);v.nat=ri==0?'Brave':ri==1?'Quiet':ri==2?'Relaxed':ri==3?'Sassy':ph?'Brave':'Quiet';if(/Spe/.test(v.ev))v.ev=ri<2||ri==4?'252 HP / 252 '+(ph?'Atk':'SpA'):v.ev.replace('Spe','Def');if(v.i==='Choice Scarf')v.i=pickItem(ri==0?'Choice Band':ri==1?'Choice Specs':'Life Orb',v.m,ri,s)}
const isReg=(m,k)=>m.a.some(id=>AB[id]&&norm(AB[id].n)===k);
function ptTeam(kind,s,F){F=F||'s';const DB=F==='d'||F==='t',key=kind+'|'+s+'|'+F+'|'+moKey();if(key in PTC)return PTC[key];if(kind==='tw'&&!DB)return PTC[key]=null;
const pa=ITM['Ability Patch'],hid=s>=(pa&&pa[1]!=null?pa[1]:G.abilityPatch),abN=m=>[...m.a,...(m.h&&hid?[m.h]:[])].filter(id=>AB[id]).map(id=>norm(AB[id].n));
const P=pool(s,true,false,new Set()),W=TY.map(()=>0),ad=m=>prof(m).forEach((x,i)=>{if(x>1)W[i]++;else if(x<1)W[i]--}),team=[],sk=(m,k)=>m.bst+(isReg(m,k)?80:0);let K=WX[kind]||null,setter=null,terr=null;const CV=new Set();
if(TK[kind]){terr=TK[kind];const D=TERR[terr];K=Object.assign({set:terr},D);let bs=-1,how=null;for(const m of P){const a=abN(m);let sc=-1,h=null;if(a.includes(terr)){sc=1000+sk(m,terr);h={ab:terr}}else if(D.alt&&a.includes(D.alt)){sc=600+sk(m,D.alt);h={ab:D.alt}}else if(canMv(m,D.mv,s)){sc=m.bst+(m.t.some(x=>D.ty.includes(TY[x]))?60:0);h={mv:D.mv}}if(sc>bs){bs=sc;setter=m;how=h}}if(!setter)return PTC[key]=null;team.push({m:setter,r:autoRole(setter),ab:how.ab||null,mv:how.mv||null,tr:0});ad(setter);covAdd(setter,CV,s)}
else if(K){setter=P.filter(m=>abN(m).includes(K.set)).sort((a,b)=>sk(b,K.set)-sk(a,K.set))[0];if(!setter)return PTC[key]=null}
else if(kind==='tr'){const bk=m=>m.s[0]+m.s[2]+m.s[4]-2*m.s[5];setter=P.filter(m=>canMv(m,'trickroom',s)).sort((a,b)=>bk(b)-bk(a))[0];if(!setter)return PTC[key]=null}
else if(kind==='tw'){const tk=m=>m.s[5]+(abN(m).includes('prankster')?120:0)+m.bst/12;setter=P.filter(m=>canMv(m,'tailwind',s)).sort((a,b)=>tk(b)-tk(a))[0];if(!setter)return PTC[key]=null}
if(setter&&!team.length){team.push({m:setter,r:(kind==='tw'||kind==='tr')&&DB?4:autoRole(setter),ab:K?K.set:kind==='tw'&&abN(setter).includes('prankster')?'prankster':null,mv:kind==='tr'?'trickroom':kind==='tw'?'tailwind':K&&K.mv&&canMv(setter,K.mv,s)?K.mv:null,tr:kind==='tr'?1:0});ad(setter);covAdd(setter,CV,s)}
const tpl=DB?(kind==='ho'?[0,1,0,1,0,1]:kind==='bal'?[0,1,4,0,1,4]:[0,1,0,1,4]):kind==='ho'?[0,1,0,1,0,1]:kind==='bal'?[0,1,2,3,4,0]:[0,1,0,1,3];
for(const r of tpl){let best=null,bv=-1e9,bab=null;for(const c of P){if(team.some(x=>x.m.d===c.d))continue;if(c.tag&&team.some(x=>x.m.tag))continue;let sy=0;prof(c).forEach((x,i)=>{if(W[i]>0)sy+=x<1?(x==0?1.3:1):x>1?-1.2:0;else if(x>1)sy-=.15});
const kt=!!K&&c.t.some(t=>K.ty.includes(TY[t])),same=team.filter(x=>x.m.t[0]===c.t[0]).length;let v=fit(c,r)/20+sy*(K?.6:1)-(kt?Math.max(0,same-1):same)*.8,ab=null;v+=mvQ(c,r,s)*(r<2?1:.6)+covG(c,CV,s);if(kind==='ho')v+=(c.s[5]-85)/25;if(kind==='tr')v+=Math.max(-3,Math.min(2,(65-c.s[5])/15));if(kind==='tw')v+=Math.max(-1,Math.min(1.5,(c.s[5]-60)/25));if(DB)v+=fmPick(c,F,s)*(r===4?1.3:.8);
{const a=abN(c);v-=abPen(c,r,s);if(K){ab=K.ab.find(x=>a.includes(x))||null;if(ab)v+=ab===K.ab[0]?2:1;if(kt)v+=.8;if(a.includes(K.set))v-=2;if((kind==='hail'||kind==='sand')&&!kt&&!ab&&!a.some(x=>x==='overcoat'||x==='magicguard'))v-=kind==='hail'?.7:.3}}
if(v>bv){bv=v;best=c;bab=ab}}if(!best)break;team.push({m:best,r,ab:bab,tr:kind==='tr'?1:0});ad(best);covAdd(best,CV,s)}
if(team[0]&&setter&&PTX[kind]&&canIt(PTX[kind],s))team[0].it=PTX[kind];return PTC[key]={team,setter,terr}}
function itFix(v,x,s){if(x.it)v.i=x.it;else if(x.mv&&/^Choice/.test(v.i))v.i=pickItem('Leftovers',v.m,x.r,s)}
function ptSet(x,s,F,T){const cap=capOf(s),v=genSet(x.m,x.r,{cap,egg:false,foes:null,s,F:F||'s',team:T?T.team.map(y=>y.m):null});if(x.ab)abForce(v,x.ab);if(x.mv)mvForce(v,x.mv,cap,s);if(x.tr)trAdj(v,x.r,s);itFix(v,x,s);return v}
function ptLoad(k){const T=ptTeam(k,ST,ptF());if(!T)return;TM.length=0;T.team.forEach(x=>TM.push({k:x.m.k,r:'g'+x.r,ab:x.ab||null,mv:x.mv||null,tr:x.tr||0,it:x.it||null,pt:k}));slots();bsub('team');tab='b';show();fillTeam();window.scrollTo(0,0)}
function presets(){const el=$('#tv');if(!el||!MONS.length)return;const s=ST,cap=capOf(s),F=ptF(),KL=F==='s'?PTK:PTKD;
el.innerHTML=`<div class="c pth"><b>${E(tr('ptHd'))}</b><p class="mu sm">${E(tr('ptHdP',STG[s],cap))}</p><div class="tb ptfm" role="radiogroup" aria-label="${E(tr('fmtL'))}">${[['s','fmS'],['d','fmDd'],['t','fmTt']].map(([f,l])=>`<button type="button" role="radio" data-ptf="${f}" class="${F===f?'on':''}" aria-checked="${F===f}">${E(tr(l))}</button>`).join('')}</div>${F!=='s'?`<p class="mu sm">${E(tr('ptDbl',LM('Protect'),LM('Fake Out'),LA('Intimidate')))}</p>`:''}</div>`+KL.map(([k,nk],pi)=>{const T=ptTeam(k,s,F);
const hidN=(x)=>x&&x.ab&&!isReg(x.m,x.ab);
if(!T){let u=-1,who='',ut=null;for(let j=s+1;j<=POST;j++){const U=ptTeam(k,j,F);if(U){u=j;ut=U.terr;who=LP(U.setter.n)+(hidN(U.team[0])?' + '+LI('Ability Patch'):'');break}}return u<0?'':`<div class="c ptl"><b>${ptIc(k,ut)}${E(k==='tw'?LM('Tailwind'):tr(nk))} <span class="ptk" aria-hidden="true">🔒</span></b><span class="mu sm">${E(tr('ptLock',stW(u),who))}</span></div>`}
const sets=T.team.map(x=>ptSet(x,s,F,T));
return `<details class="c ptc"><summary><span class="ptt"><b>${ptIc(k,T.terr)}${E(k==='tw'?LM('Tailwind'):tr(nk))}</b><span class="mu sm">${E(tr(TK[k]?TERR[TK[k]].d:PTD[k],T.setter?LP(T.setter.n):'',LA(PTAB[k]||''),LM({hail:'Blizzard',tr:'Trick Room',tw:'Tailwind'}[k]||'')))}</span></span><span class="ptm">${T.team.map(x=>`<span class="tmc"><i style="background:${TC[x.m.t[0]]}"></i>${E(LP(x.m.n))}${x.m.tag&&MS[x.m.k]?' 💎':''}</span>`).join('')}</span></summary>${sets.map((v,j)=>`<div class="row">${pic(v.m)}<div><b>${E(LP(v.m.n))}</b>${mgI(v.m)} <em>${E(v.r)}</em><br>${tb(v.m.t)}<br><span class="mu">${E(LA(v.ab.n))}${abwB(v)} · ${E(LI(v.i))} · ${v.mv.map(x=>E(LM(x.n))).join(' / ')}</span>${abwN(v)}${v.m.tag&&MS[v.m.k]?`<br><span class="sm">💎 ${E(megaTx(v.m))}</span>`:''}${j===0&&hidN(T.team[0])?`<br><span class="sm">💊 ${E(tr('ptHid',LA(v.ab.n),ITM['Ability Patch']?LOs(ITM['Ability Patch'][0]):'',LI('Ability Patch')))}</span>`:''}</div></div>`).join('')}<button type="button" class="on" data-pt="${k}">${E(tr('ptLoad'))}</button></details>`}).join('')}
