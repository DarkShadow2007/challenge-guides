/* Sets: damage multipliers, Pokémon cards, learnsets, set generation (genSet, presetSet), the "why" explanations, and what you can get at your progress (TMs, items, tutors). */
const pre=n=>PRE.find(p=>p[0]==n);
const dm=(a,ts,ab)=>{const k=norm(ab||'');if(IMM[k]===TY[a])return 0;let x=ts.reduce((p,t)=>p*EF[a][t],1);if(HALF[k]&&HALF[k].includes(TY[a]))x/=2;return x};
/* which types there are in this game */
const tyOk=i=>!(G.gen<6&&TY[i]==='Fairy'||G.gen<2&&/^(Dark|Steel)$/.test(TY[i]));
const tb0=(ts,g)=>ts.map(t=>`<span class="ty" data-ty="${t}" style="background:${TC[t]};color:${TW.has(TY[t])?'#fff':'#1b1b1f'}">${g?typeImg(t):''}${LT(t)}</span>`).join(''),tb=ts=>tb0(ts,1);
const slug=m=>{const b=BASE.get(m.d)||m;return encodeURIComponent(b.n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.'’:]/g,'').replace(/♀/g,'-f').replace(/♂/g,'-m').trim().replace(/\s+/g,'-'))};
/* the Pokémon's picture (engine/pics.js, engine/webpics.js), else its type colours and Pokédex number */
const pic=(m,o)=>{const a=TC[m.t[0]],b=TC[m.t[1]??m.t[0]],sh=o&&o.sh?1:0,at=`data-pk="${E(m.k)}"${sh?' data-sh="1"':''} href="${G.links.dex}${slug(m)}" aria-label="${E(tr('picAria',LP(m.n)))}"`;
const st=sh?shinyB(E(tr('shiny'))):'',im=sprTag(m.k,sh,'','',1);if(im)return `<a class="pic sp" ${at} style="--a:${a};--b:${b}">${im}${st}</a>`;
return `<a class="pic" ${at} style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"><span>#${m.d}</span><i>↗</i>${st}</a>`};
/* what a game doesn't have (older generations, Let's Go, the Legends games): abilities, natures, EVs, held items (1 = never, 2 = shown only if there is one) */
const NOx=G.no||{};
const mgI=m=>m&&m.tag&&MS[m.k]?` <span class="mgb" role="img" aria-label="${E(tr(m.tag==='Primal'?'mgPA':'mgA'))}" title="${E(tr(m.tag==='Primal'?'mgPA':'mgA'))}">💎</span>`:'';
function megaTx(m){const st=MS[m.k];if(!m.tag||!st)return '';let t=tr('mgNeed',LI(st),itWhereTxt(st)||'—');if(m.tag!=='Primal'&&!ownIt('Key Stone')&&itSt('Key Stone')>=ST)t+=' '+tr('mgKey',LI('Key Stone'),itWhereTxt('Key Stone')||'—');return t.replace(/\.\./g,'.')}
const megaP=m=>m.tag&&MS[m.k]?`<p class="mega sm">💎 <b>${E(tr(m.tag==='Primal'?'mgPA':'mgA'))}</b> · ${E(megaTx(m))}</p>`:'';
const hd=(m,sub,lv,o)=>`<div class="hd">${pic(m,o)}<div><h3>${E(LP(m.n))}${mgI(m)}${lv?' <span class="mu">'+E(tr('srcLv',lv))+'</span>':''}<small>${sub||''}</small></h3>${tb(m.t)}</div></div>`;
const capOf=s=>CAPS[s]>100?100:CAPS[s];
function learn(m){if(!m.L){m.L=new Map();for(let i=0;i<m.raw.length;i+=2){const id=m.raw[i],c=m.raw[i+1],o=m.L.get(id)||{};if(c<=100)o.lv=c;else if(c>=G.tm.base)o.tm=c;else if(c===400)o.egg=1;else o.mt=c-300;m.L.set(id,o)}}return m.L}
const avO=(o,cap,ctx)=>{if(ctx.s==null)return o;const r={};if(o.lv&&o.lv<=cap)r.lv=o.lv;if(o.tm&&canTM(tmKey(o),ctx.s))r.tm=o.tm;if(o.mt!=null&&tutSt(o.mt)<=ctx.s)r.mt=o.mt;if(ctx.egg&&o.egg)r.egg=1;return r};
const ok=(o,cap,egg,s)=>(o.lv&&o.lv<=cap)||(o.tm&&(s==null||canTM(tmKey(o),s)))||(o.mt!=null&&(s==null||tutSt(o.mt)<=s))||(egg&&o.egg);
const srcOf=(o,cap)=>!o?tr('srcNo'):o.lv&&o.lv<=cap?tr('srcLv',o.lv):o.tm?tmKey(o):o.mt!=null?tr('srcTut'):o.egg?tr('srcEgg'):o.lv?tr('srcLv',o.lv):'';
const autoRole=m=>{const b=m.s;return Math.max(b[1],b[3])>=90&&b[5]>=65?(b[1]>=b[3]?0:1):(b[2]>=b[4]?2:3)};
function sc(mv,m,foes){const h=MULTI[mv.k]||1,a=mv.a>100?1:mv.a/100;let v=mv.p*h*a*(m.t.includes(mv.t)?1.5:1)*(RCL.has(mv.k)?.9:DROP.has(mv.k)?.85:1);if(mv.k==='bodypress')v*=Math.min(1.3,m.s[2]/(m.s[1]*1.25));/* hits with Defense */if(foes&&foes.length){const se=foes.filter(f=>dm(mv.t,f.t,f.ab)>1).length,rs=foes.filter(f=>dm(mv.t,f.t,f.ab)<1).length;v*=1+.3*se/foes.length*3-.15*rs/foes.length*3}return v}
function genSet(m,ri,ctx){
const cap=ctx.cap,b=m.s,fast=b[5]>=75,cat=ri==0?1:ri==1?2:b[1]>=b[3]?1:2,foes=ctx.foes,lz=abAdj(m,ctx.s);
const KN=ctx.know||null,U=[...learn(m)].filter(([id,o])=>MV[id]&&(ok(o,cap,ctx.egg,ctx.s)||(KN&&KN.has(id)))).map(([id,o])=>({mv:MV[id],o:KN&&KN.has(id)?{have:1}:avO(o,cap,ctx)}));if(KN)for(const id of KN)if(MV[id]&&!U.some(u=>u.mv.id===id))U.push({mv:MV[id],o:{have:1}});
const DB=ctx.F==='d'||ctx.F==='t',scx=mv=>sc(mv,m,foes)*fmMul(mv,ctx,m);const A=U.filter(u=>u.mv.c===cat&&!BAD.has(u.mv.k)&&u.mv.p>1&&(u.mv.p>=50||MULTI[u.mv.k])).sort((x,y)=>scx(y.mv)-scx(x.mv));
const ch=[],has=k=>U.find(u=>u.mv.k===k&&!ch.includes(u)),from=l=>{for(const k of l){const u=has(k);if(u)return u}};
for(const t of m.t){const u=A.find(u=>u.mv.t===t&&!ch.includes(u));if(u)ch.push(u)}
if(!ch.length&&A[0])ch.push(A[0]);
const tg=foes&&foes.length?foes:TY.map((x,i)=>({t:[i]}));
const cov=()=>{const hit=tg.filter(f=>ch.some(u=>u.mv.c&&dm(u.mv.t,f.t,f.ab)>1));let best,bv=0;for(const u of A){if(ch.includes(u)||ch.some(c=>c.mv.t===u.mv.t))continue;const n=tg.filter(f=>!hit.includes(f)&&dm(u.mv.t,f.t,f.ab)>1).length/tg.length*18,v=(1+.8*n)*sc(u.mv,m,foes);if(v>bv){bv=v;best=u}}return best};
const hidOK=ctx.s==null||canIt('Ability Patch',ctx.s),abs=(m.tag?[[m.a[0],0]]:[...m.a.map((id,i)=>[id,i]),...(m.h&&!m.a.includes(m.h)&&hidOK?[[m.h,'h']]:[])]).filter(([id])=>AB[id]).map(([id,sl])=>Object.assign({},AB[id],{slot:sl}));
const rk=a=>{if(DB&&norm(a.n)==='intimidate')return -1;const i=ABR.indexOf(norm(a.n));return i>=0?i:a.id>=311?9:99};const ab=abs.sort((x,y)=>rk(x)-rk(y))[0]||{n:'—',d:''};
/* items some abilities and moves need: Guts wants a burn (Flame Orb), Poison Heal wants poison (Toxic Orb). Rest only with an ability that wakes it up early: measured on the 40 hardest bosses, the guide's walls win more with another move (Lum Berry + Rest was even worse) */
const can=x=>ctx.s==null||canIt(x,ctx.s),abk=norm(ab.n),isT=t=>m.t.some(x=>TY[x]===t),cureR=['shedskin','naturalcure','earlybird'].includes(abk),restOK=cureR,okR=l=>restOK?l:l.filter(k=>k!=='rest');
const needIt=MS[m.k]?null:abk==='guts'&&ri==0&&!isT('Fire')&&can('Flame Orb')?'Flame Orb':abk==='poisonheal'&&!isT('Poison')&&!isT('Steel')&&can('Toxic Orb')?'Toxic Orb':abk==='imposter'&&can('Choice Scarf')?'Choice Scarf':null;
let su=null;
if(ri<2){su=lz&&lz.tru||DB?null:from(SETUP[ri]);if(su)ch.push(su);const pv=DB?from(['protect','detect']):null;while(ch.length<(pv?3:4)){const c=cov();if(!c)break;ch.push(c)}if(pv)ch.push(pv);
if(ri==0&&!DB){const pr=A.find(u=>PRIO.has(u.mv.k)&&!ch.includes(u)&&u.mv.p>=40);if(pr&&ch.length==4&&!m.t.includes(ch[3].mv.t))ch[3]=pr}if(DB&&ri==0){const fo=has('fakeout');if(fo&&ch.length==4){const w=ch.findIndex((u,i)=>i>0&&u.mv.c&&!m.t.includes(u.mv.t));if(w>0)ch[w]=fo}}}
else{ch.splice(1);if(ri<4){for(const G of (DB?[okR(needIt?REC.filter(k=>k!=='rest'):REC),['protect','detect'],STS]:[okR(needIt?REC.filter(k=>k!=='rest'):REC),HZ,STS])){const u=from(G);if(u)ch.push(u)}}else{for(const k of (DB?DSU.filter(k=>ctx.F==='t'||k!=='wideguard'):LU)){if(ch.length>=4)break;if(DB&&(k==='trickroom'&&m.s[5]>=70||k==='tailwind'&&m.s[5]<50))continue;const u=has(k);if(u)ch.push(u)}}
/* singles: a second attack first (a wall with one attack is stopped by one immune foe), then Protect */
while(ch.length<4){const u=DB?(cov()||A.find(u=>!ch.includes(u)&&!ch.some(c=>c.mv.t===u.mv.t))||A.find(u=>!ch.includes(u))):(ch.filter(u=>u.mv.c).length<2?cov()||A.find(u=>!ch.includes(u)&&!ch.some(c=>c.mv.t===u.mv.t)):null)||from(['protect','roar','whirlwind','toxic'])||A.find(u=>!ch.includes(u));if(!u)break;ch.push(u)}}
while(ch.length<4){const u=A.find(u=>!ch.includes(u))||U.find(u=>!ch.includes(u)&&!BAD.has(u.mv.k)&&(restOK||u.mv.k!=='rest'));if(!u)break;ch.push(u)}
const four=ch.slice(0,4),noCh=four.some(u=>!u.mv.c&&!['trick','switcheroo'].includes(u.mv.k));
if(needIt==='Flame Orb'){const fa=U.find(u=>u.mv.k==='facade'),w=four.findIndex((u,i)=>i>0&&u.mv.c&&!m.t.includes(u.mv.t)&&u.mv.t!==0&&!PRIO.has(u.mv.k));if(fa&&w>0&&!ch.includes(fa))ch[four.lastIndexOf(four.filter((u,i)=>i>0&&u.mv.c&&!m.t.includes(u.mv.t)&&!PRIO.has(u.mv.k)).pop())]=fa}
let item=MS[m.k]||needIt||pickItem(DB?(ri<2?'Life Orb':ri<4?(m.nfe?'Eviolite':'Sitrus Berry'):(m.nfe?'Eviolite':'Sitrus Berry')):ri<2?(su?'Life Orb':fast?'Choice Scarf':ri?'Choice Specs':'Choice Band'):ri<4?(m.nfe?'Eviolite':'Leftovers'):(fast?'Focus Sash':'Leftovers'),m,ri,ctx.s);
if(noCh&&!needIt&&/^Choice /.test(item))item=pickItem('Life Orb',m,ri,ctx.s);
/* the nature fits the attacks it really has (early on some only know attacks of the other kind) */
const aP=four.some(u=>u.mv.c===1&&u.mv.k!=='bodypress'),aS=four.some(u=>u.mv.c===2),ct=aP===aS?cat:aP?1:2;
const nat=ri<2?[['Jolly','Adamant'],['Timid','Modest']][ct-1][fast?0:1]:ri==2?(ct==1?'Impish':'Bold'):ri==3?(ct==1?'Careful':'Calm'):ct==1?'Jolly':'Timid',o=ct==1?'Atk':'SpA';
const ev=ri<2?(fast?'252 '+o+' / 252 Spe':'252 HP / 252 '+o):ri==2?'252 HP / 252 Def':ri==3?'252 HP / 252 SpD':'252 HP / 252 Spe';
const out={m,r:RL[ri],ab,abAlt:abs.slice(1),nat,i:lz&&lz.mv&&!MS[m.k]?pickItem('Life Orb',m,ri,ctx.s):item,ev,mv:ch.slice(0,4).map(u=>({n:u.mv.n,t:u.mv.t,c:u.mv.c,src:srcOf(u.o,cap),o:u.o})),why:''};if(lz&&lz.mv)mvForce(out,lz.mv,cap,ctx.s);return out}
function presetSet(m,pi,cap,ctx){const r=pre(m.n)[1][pi],L=learn(m),s=ctx?ctx.s:null,egg=!!(ctx&&ctx.egg),ri=evRole(r),chg=[];let G=null;const gen=()=>G||(G=genSet(m,ri,{cap,egg,s,foes:null}));
const ai=m.a.findIndex(id=>AB[id]&&norm(AB[id].n)===norm(r[1])),sl=ai>=0?ai:m.h&&AB[m.h]&&norm(AB[m.h].n)===norm(r[1])?'h':-1;
let ab=Object.assign({},ABN[norm(r[1])]||{n:r[1],d:''},{slot:sl}),abAlt=[...m.a,...(m.h?[m.h]:[])].map(id=>AB[id]).filter(a=>a&&norm(a.n)!==norm(r[1]));
if(s!=null&&sl==='h'&&!canIt('Ability Patch',s)){const g=gen();chg.push(['a',r[1],g.ab.n]);ab=g.ab;abAlt=g.abAlt}
let it=r[3];if(s!=null&&it&&!canIt(it,s)){const n2=pickItem(it,m,ri,s);if(n2!==it){chg.push(['i',it,n2]);it=n2}}
const want=r[5].split(','),mv=[];
for(const x of want){const id=MVN[norm(x)],M=MV[id],o=L.get(id);if(!M||!o){mv.push({n:x,t:M?M.t:0,c:M?M.c:0,src:srcOf(o,cap),bad:1,o});continue}
if(s==null||ok(o,cap,egg,s)){mv.push({n:x,t:M.t,c:M.c,src:srcOf(s==null?o:avO(o,cap,{s,egg}),cap),o});continue}
const g=gen(),rp=g.mv.find(y=>!want.some(w=>norm(w)===norm(y.n))&&!mv.some(z=>norm(z.n)===norm(y.n)));if(rp){mv.push(rp);chg.push(['m',x,rp.n])}else chg.push(['m',x,''])}
return{m,r:tr('preset',SNM(r[0])),rs:'preset',ab,abAlt,nat:r[2],i:it,ev:r[4],mv,chg,why:''}}
const mvH=v=>`<div class="mv">${v.mv.map(x=>`<span><i class="dot" style="background:${TC[x.t]}"></i>${E(LM(x.n))}<small class="${x.bad?'bad':''}">${E(x.src)}</small></span>`).join('')}</div>`;
const abTag=v=>v.m.tag?'':v.ab.slot==='h'?tr('abH'):v.ab.slot===1?tr('ab2'):'';
const evL=e=>String(e).replace(/\b(HP|Atk|Def|SpA|SpD|Spe)\b/g,k=>tr('s'+EVK[k]));
const chgH=v=>v.chg&&v.chg.length?`<p class="chg sm">⏳ ${E(tr('chgP',v.chg.map(([k,a,b])=>{const L=k==='a'?LA:k==='i'?LI:LM;return b?L(a)+' → '+L(b):tr('chgDrop',L(a))}).join(', ')))}</p>`:'',ABW={truant:'awTru',defeatist:'awDef',slowstart:'awSlow',klutz:'awKlutz',stall:'awStall',wimpout:'awWimp',emergencyexit:'awWimp'},abwK=v=>v&&v.ab&&ABW[norm(v.ab.n)],abwB=v=>abwK(v)?` <button type="button" class="abw" data-abw aria-expanded="false" aria-label="${E(tr('awL'))}">⚠️</button>`:'',abwN=v=>abwK(v)?`<small class="abwn" hidden>💡 ${E(tr(abwK(v)))}</small>`:'',setH=v=>`<div class="g">${NOx.ab?'':`<div><i>${E(tr('lAb'))}</i>${E(LA(v.ab.n))}${abwB(v)}<small>${E(LAd(v.ab.n,v.ab.d))}</small>${abwN(v)}${abTag(v)?`<small class="abt">${E(abTag(v))}</small>`:''}</div>`}${NOx.nat?'':`<div><i>${E(tr('lNat'))}</i>${E(LN(v.nat))}</div>`}${NOx.it===1||NOx.it&&!v.i?'':`<div><i>${E(tr('lIt'))}</i>${itemTag(v.i)}${E(v.i?LI(v.i):tr('hwNoI'))}</div>`}${NOx.ev?'':`<div><i>${E(tr('lEv'))}</i>${E(evL(v.ev))}</div>`}</div>${mvH(v)}${chgH(v)}`;
const FIXED=new Set('seismictoss nightshade superfang naturesmadness ruination finalgambit endeavor dragonrage sonicboom psywave'.split(' '));
const mult=x=>x>=4?'×4':x>=2?'×2':x===0?'':x<=.25?'¼':'½';
const badge=(i,s)=>`<span class="ty" data-ty="${i}" style="background:${TC[i]};color:${TW.has(TY[i])?'#fff':'#1b1b1f'}">${LT(i)}${s?' '+s:''}</span>`;
function tmH(v){const m=v.m,ab=v.ab&&v.ab.n,D=TY.map((x,i)=>dm(i,m.t,ab)),abx=TY.some((x,i)=>D[i]!==dm(i,m.t)),idx=f=>TY.map((x,i)=>i).filter(i=>f(i)&&tyOk(i));
const atk=v.mv.map(x=>MV[MVN[norm(x.n)]]).filter(x=>x&&x.c),O=TY.map((x,i)=>atk.length?Math.max(...atk.map(y=>FIXED.has(y.k)?(EF[y.t][i]===0?0:1):EF[y.t][i])):0);
const row=(k,l,none)=>l.length||none?`<div><i>${E(tr(k))}</i>${l.length?l.map(([i,s])=>badge(i,s)).join(''):`<span class="mu">${E(tr('none'))}</span>`}</div>`:'';
return `<div class="tm">${row('wk',idx(i=>D[i]>1).sort((a,b)=>D[b]-D[a]).map(i=>[i,mult(D[i])]),1)}${row('rs',idx(i=>D[i]>0&&D[i]<1).sort((a,b)=>D[a]-D[b]).map(i=>[i,mult(D[i])]))}${row('im',idx(i=>D[i]===0).map(i=>[i,'']))}${atk.length?row('hitSE',idx(i=>O[i]>1).map(i=>[i,'']),1)+row('resBy',idx(i=>O[i]>0&&O[i]<1).map(i=>[i,'']))+row('cant',idx(i=>O[i]===0).map(i=>[i,''])):`<div><i>${E(tr('atk'))}</i><span class="mu">${E(tr('noAtk'))}</span></div>`}${abx?`<p class="stat">${E(tr('inclAb',LA(ab)))}</p>`:''}</div>`}
/* a Mega's card shows its normal form first and the Mega on the switch: both views are drawn, one hidden */
const mgTwo=(v,f)=>{const n=v.m&&v.m.tag&&MS[v.m.k]?mgNormalV(v):null;return n?`<div data-mgv="n">${f(n)}</div><div data-mgv="m" hidden>${f(v)}</div>`:f(v)};
/* team cards are folded: picture, name, item and moves; a tap opens the rest (TCO = the open ones) */
const TCO=new Set();
const tcSum=v=>`<button type="button" class="tcd" data-tcd="${E(v.m.k)}" aria-expanded="${TCO.has(v.m.k)}" aria-label="${E(tr('hwDt',LP(v.m.n)))}"><span>${v.i?`<b>${E(LI(v.i))}</b>`:''}${v.mv.map(x=>`<i style="--tc:${x.t!=null&&TC[x.t]||'var(--mu)'}">${E(LM(x.n))}</i>`).join('')}</span></button>`;
/* the power-up of a main game (Tera, Z-Moves): the choice on the set card; ZI: which Z-Crystal turns which moves (data.json) */
const GIM=(G.rules||{}).gim||'',teraP=k=>(LS.g('tera',{})||{})[k]||null,zFit=(v,n)=>{const z=ZI[n];return !!z&&(z.f?v.mv.some(x=>norm(x.n)===z.f)&&z.u.some(u=>v.m.n.includes(u.split('-')[0])&&(!/Raichu/.test(u)||/Alola/.test(v.m.n))):v.mv.some(x=>x.c&&TY[x.t]===z.t))};
function gimH(v,ctx){let o='',l='';if(GIM==='tera'){const c=teraP(v.m.k);l='💎 '+tr('gimTeraT');o=`<option value="">${E(tr('gimAuto'))}</option>`+TY.map((x,i)=>`<option value="${x}"${x===c?' selected':''}>${E(LT(i))}</option>`).join('')}
else if(GIM==='z'){const L=Object.keys(ZI).filter(n=>n===v.i||zFit(v,n)&&canIt(n,ctx&&ctx.s!=null?ctx.s:ST));if(!L.length)return '';l='💥 '+tr('gimZc');o=`<option value="">${E(tr('gimAuto'))}</option>`+L.map(n=>`<option value="${E(n)}"${n===v._it?' selected':''}>${E(LI(n))}</option>`).join('')}
else return '';return `<label class="slr"><span>${E(l)}</span><select data-gim="${E(v.m.k)}">${o}</select></label>`}
function gimSet(k,x){if(GIM==='tera'){const t=LS.g('tera',{})||{};if(x)t[k]=x;else delete t[k];LS.s('tera',t);return}if(!TM.some(y=>y.k===k)&&LASTT)toTM(LASTT.all);const t=TM.find(y=>y.k===k);if(!t)return;TM.forEach(y=>{if(ZI[y.it])y.it=null});t.it=x||null;slots();fillTeam(1,{keep:1})}
/* one Z-Crystal per team: for the strongest attacker that has one for its best attack, unless it needs its item more */
function zGive(all,s){if(all.some(v=>ZI[v.i]))return all;let b=null,bv=0;all.forEach((v,i)=>{if(v._it||v._real||v.m.tag)return;for(const n in ZI){if(!zFit(v,n)||!canIt(n,s))continue;const z=ZI[n];for(const x of v.mv){const M=MV[MVN[norm(x.n)]];if(!M||!M.c||(z.f?M.k!==z.f:TY[M.t]!==z.t))continue;const q=(z.f?z.p*1.05:Math.min(200,Math.max(100,(M.p||60)*1.2+60)))*(v.m.t.includes(M.t)?1.5:1)*v.m.s[M.c===1?1:3]*(/^Choice|Life Orb|Assault Vest|Eviolite|Leftovers/.test(v.i||'')?.85:1);if(q>bv){bv=q;b=[i,n]}}}});
if(!b)return all;const o=all.slice();o[b[0]]=Object.assign({},all[b[0]],{i:b[1]});return o}
const card=(v,lead,extra,ctx)=>`<article class="c${lead?' lead':''}${v._i!=null?' tcard'+(TCO.has(v.m.k)?' open':''):''}">${v._i!=null?tcSum(v)+`<button type="button" class="trm" data-trm="${v._i}" aria-label="${E(tr('trm',LP(v.m.n)))}" title="${E(tr('trm',LP(v.m.n)))}">✕</button><button type="button" class="tlk${LOCKS.has(v.m.k)?' on':''}" data-tlk="${v._i}" aria-pressed="${LOCKS.has(v.m.k)}" aria-label="${E(tr(LOCKS.has(v.m.k)?'lkOn':'lkOff',LP(v.m.n)))}" title="${E(tr(LOCKS.has(v.m.k)?'lkOn':'lkOff',LP(v.m.n)))}">📌</button>`:''}${mgTwo(v,x=>hd(x.m,E(v.r),undefined,{sh:v._real?v._real.sh:mySh(v.m.k)}))}${megaP(v.m)}${v.m.tag&&MS[v.m.k]&&mgBase(v.m)?mgvSw(mgBase(v.m),v.m)+mgCmpH(v,ctx,[mgBase(v.m),v.m])+mgOneH(v):''}${v._real?realH(v._real,v,ctx.cap):''}${setH(v)}${v._i!=null?gimH(v,ctx):''}${mgTwo(v,tmH)}${getH(v,ctx)}${v.why?`<p class="why">${E(v.why)}</p>`:''}${v._own?`<p class="own sm">📦 ${E(tr('ownHave'))}</p>`:''}${v._alt&&v._alt.length&&v._i!=null?altH(v):''}${extra||''}${explain(v,ctx)}</article>`;
const NATS={Lonely:[1,2],Brave:[1,5],Adamant:[1,3],Naughty:[1,4],Bold:[2,1],Relaxed:[2,5],Impish:[2,3],Lax:[2,4],Timid:[5,1],Hasty:[5,2],Jolly:[5,3],Naive:[5,4],Modest:[3,1],Mild:[3,2],Quiet:[3,5],Rash:[3,4],Calm:[4,1],Gentle:[4,2],Sassy:[4,5],Careful:[4,3]};
const SN=new Proxy({},{get:(o,i)=>tr('n'+i)});
const ABC=[['ac0','hugepower purepower adaptability technician sheerforce toughclaws strongjaw ironfist sharpness hustle skilllink guts moxie reckless sandforce solarpower punkrock aerilate pixilate refrigerate galvanize transistor dragonsmaw gorillatactics contrary download justified'],['ac1','speedboost swiftswim chlorophyll sandrush slushrush unburden surgesurfer quickfeet'],['ac2','multiscale shadowshield marvelscale thickfat fluffy icescales furcoat filter solidrock prismarmor sturdy regenerator poisonheal magicguard naturalcure'],['ac3','levitate flashfire waterabsorb voltabsorb sapsipper stormdrain lightningrod motordrive dryskin eartheater wellbakedbody wonderguard'],['ac4','intimidate unaware prankster moldbreaker teravolt turboblaze roughskin ironbarbs cursedbody'],['ac5','serenegrace'],['ac6','drought drizzle sandstream snowwarning']].map(([w,l])=>[w,new Set(l.split(' '))]);
const abCat=a=>{const k=norm(a.n);for(const [w,s] of ABC)if(s.has(k))return tr(w);return a.id>=311?tr('acX'):''};
const MVK={recover:'HEAL',roost:'HEAL',softboiled:'HEAL',slackoff:'HEAL',milkdrink:'HEAL',shoreup:'HEAL',synthesis:'HEALS',moonlight:'HEALS',morningsun:'HEALS',uturn:'PIV',voltswitch:'PIV',flipturn:'PIV',roar:'PHZ',whirlwind:'PHZ',drainpunch:'DRAIN',gigadrain:'DRAIN',scald:'BURN',lavaplume:'BURN'};
const MVW=new Proxy({},{get:(o,k)=>{const g=MVK[k];if(g==='HEALS')return tr('mv_HEAL')+tr('mv_SUN');const key='mv_'+(g||k);return tHas(key)?tr(key):undefined}});
const isSetup=k=>SETUP[0].includes(k)||SETUP[1].includes(k);
function mvWhy(x,v,ctx){const mv=MV[MVN[norm(x.n)]],m=v.m;if(!mv)return tr('mvPre');
if(!mv.c)return isSetup(mv.k)?tr('setup',MVW[mv.k]||tr('boosts')):(MVW[mv.k]||tr('util'))+'.';
const p=[],stab=m.t.includes(mv.t),cap=ctx.cap||100;
p.push(mv.p>1?tr('pow',mv.p)+(mv.a<=100?tr('acc',mv.a):'')+(MULTI[mv.k]?tr('multi'):''):tr('fixed'));if(MVW[mv.k])p.push(MVW[mv.k]);
if(stab)p.push(tr('stab',LP(m.n),LT(mv.t)));
if(PRIO.has(mv.k))p.push(tr('prio'));
const others=v.mv.filter(y=>y!==x&&y.c),se=TY.map((z,i)=>i).filter(i=>EF[mv.t][i]>1),only=se.filter(i=>!others.some(y=>EF[y.t][i]>1));
if(!stab)p.push(only.length?tr('covOnly',only.map(LT).join(', ')):tr('cov',se.map(LT).join(', ')||tr('nothing')));
if(stab){const alts=[...learn(m)].filter(([i,o])=>MV[i]&&MV[i].t===mv.t&&MV[i].c===mv.c&&ok(o,cap,ctx.egg,ctx.s)&&!BAD.has(MV[i].k)&&MV[i].p>1).map(([i])=>MV[i]).sort((a,b)=>sc(b,m)-sc(a,m));
if(alts[0]&&alts[0].id===mv.id)p.push(tr('bestMv',LT(mv.t))+(cap<100?tr('byLv',cap):'')+(alts[1]?tr('ahead',LM(alts[1].n)):''));else if(alts[0])p.push(tr('alt',LM(alts[0].n)))}
if(RCL.has(mv.k))p.push(tr('recoil'));if(DROP.has(mv.k))p.push(tr('drop'));
if(ctx.foes){const h=ctx.foes.filter(f=>dm(mv.t,f.t,f.ab)>1).map(f=>LP(f.n));if(h.length)p.push(tr('vsBoss',[...new Set(h)].join(', ')))}
const s=p.join('; ');return s.charAt(0).toUpperCase()+s.slice(1)+'.'}
function roleWhy(v){const b=v.m.s,r=RL.indexOf(v.r),src=tr({auto:'rsA',user:'rsU',slot:'rsS',preset:'rsPr'}[v.rs]||'rsX');
return r<0?src+'.':tr('roleFit',src,v.r,[tr('rf0',b[1],b[5]),tr('rf1',b[3],b[5]),tr('rf2',b[0],b[2]),tr('rf3',b[0],b[4]),tr('rf4',b[5],b[0])][r])}
function abHow(v){const a=v.ab,m=v.m,s=a.slot;if(m.tag)return tr('ahMega');if(s==='h')return tr('ahHid');
const o=AB[m.a[s===0?1:0]];if(s===0)return m.a.length<2?tr('ahOnly'):tr('ah1',o?LA(o.n):tr('otherAb'));
if(s===1){const pp=BYK.get(PAR.get(m.k)),pa=pp&&pp.a.length>1&&!pp.tag?AB[pp.a[1]]:null;return tr('ah2',pa?tr('ah2e',LP(pp.n),LA(pa.n)):'',o?LA(o.n):tr('firstAb'))}return ''}
function abWhy(v){const a=v.ab,c=abCat(a),alt=v.abAlt||[];let s=`${LA(a.n)}: ${LAd(a.n,a.d)}`+(c?tr('abPick',c):'');
{const an=norm(a.n),gm=v.mv.find(x=>['gigaimpact','hyperbeam'].includes(norm(x.n)));if(an==='truant'&&gm)s+=tr('abTru',LM(gm.n));else if(an==='defeatist')s+=tr('abDef')}
const how=tr('abHow')+abHow(v);if(v.m.tag)return s+how;if(!alt.length)return s+tr('abOnly')+how;
return s+tr(alt.length>1?'abOthers':'abOther')+alt.map(x=>LA(x.n)+(abCat(x)?tr('abIt',abCat(x)):tr('abSit'))).join(', ')+'.'+(c?'':tr('abNone'))+how}
function natWhy(v){const n=NATS[v.nat],b=v.m.s;if(!n)return tr('natNeu',LN(v.nat));const [u,d]=n,uses=i=>i!=1&&i!=3||v.mv.some(x=>x.c==(i==1?1:2)&&((MV[MVN[norm(x.n)]]||{p:2}).p>1));
return `${LN(v.nat)} (+${SN[u]}, −${SN[d]}). `+(u==5?tr('natUpSpe',b[5]):(u==1||u==3)?(b[5]<75?tr('natUpSlow',SN[u],b[5]):tr('natUpAtk',SN[u])):tr('natUpDef',SN[u]))+' '+((d==1||d==3)&&!uses(d)?tr('natDnUnused',SN[d]):d==5?tr('natDnSpe'):tr('natDn',SN[d]))}
function evWhy(v){const e=v.ev,b=v.m.s,has=s=>new RegExp('\\b'+s+'\\b').test(e);
return evL(e)+'. '+(has('Spe')&&(has('Atk')||has('SpA'))?tr('ev0'):has('HP')&&(has('Atk')||has('SpA'))?tr('ev1',b[5]):has('HP')&&has('Def')&&has('SpD')?tr('ev2'):has('HP')&&has('Def')?tr('ev3'):has('HP')&&has('SpD')?tr('ev4'):has('HP')&&has('Spe')?tr('ev5'):tr('ev6'))}
function itWhy(v){if(!v.i)return tr('hwNoIp');const i=v.i,b=v.m.s,su=v.mv.find(x=>!x.c&&isSetup(norm(x.n)));
if(MS[v.m.k]===i)return tr('itMega',LI(i),LP(v.m.n));
const K={'Expert Belt':()=>tr('it_eb'),'Muscle Band':()=>tr('it_mb'),'Wise Glasses':()=>tr('it_wg'),'Rocky Helmet':()=>tr('it_rh'),'Black Sludge':()=>tr('it_bs'),'Life Orb':()=>tr('it_lo')+(su?tr('it_loSu',LM(su.n)):''),'Choice Scarf':()=>tr('it_cs',b[5],su?'':tr('it_csNo')),'Choice Band':()=>tr('it_cb',b[5]),'Choice Specs':()=>tr('it_csp',b[5]),'Leftovers':()=>tr('it_lf'),'Eviolite':()=>tr('it_ev'),'Focus Sash':()=>tr('it_fs'),'Lum Berry':()=>tr('it_lum'),'Flame Orb':()=>tr('it_fo'),'Toxic Orb':()=>tr('it_to'),'Damp Rock':()=>tr('it_dr')};
const loc=ITM[i],tbt=Object.keys(TBOOST).find(t=>TBOOST[t]===i),wt=itWhereTxt(i);return LI(i)+': '+(K[i]?K[i]():tbt?tr('it_tb',LT(TY.indexOf(tbt))):tr('it_gen'))+(wt?' '+tr('itWhere2',wt):'')}
const frac=x=>x<=.25?'¼':'½';
function cover(c,wk,ab){const res=[],imm=[];for(const i of wk){const x=dm(i,c.t,ab),T=dm(i,c.t);if(x===0)imm.push([i,T!==0]);else if(x<1)res.push([i,x,T>=1])}return{res,imm}}
function covTxt(cv,ab){const pt=[];if(cv.res.length)pt.push(tr('cvRes',cv.res.map(([i,x,a])=>tr('cvDmg',LT(i),frac(x),a?tr('cvThanks',LA(ab)):'')).join(', ')));if(cv.imm.length)pt.push(tr('cvImm',cv.imm.map(([i,a])=>LT(i)+(a?tr('cvImmT',LA(ab)):'')).join(', ')));return pt.length?tr('cvWeak',pt.join(tr('cvAnd'))):''}
function pickWhy(c,r,cv,sec,n,foes,bt,ab){const b=c.s;let s=tr('pw',RL[r],n,[tr('rf0',b[1],b[5]),tr('rf1',b[3],b[5]),tr('rf2',b[0],b[2]),tr('rf3',b[0],b[4]),tr('rf4',b[5],b[0])][r])+covTxt(cv,ab);
if(foes){const o=foes.filter(f=>c.t.some(x=>dm(x,f.t,f.ab)>1)).length,dd=foes.filter(f=>Math.max(...foeAtk(f).map(x=>dm(x,c.t)))<1).length;s+=tr('pwBoss',bt,o,foes.length)+(dd?tr('pwBossR',dd):'.')}
if(!c.wh||!c.wh[0])return s;/* own box: no known place in this game */
const wl=/^Breed /.test(c.wh[0])?tr('mgBreed',LP(c.wh[0].slice(6))):/^(Mega )?Evolve /.test(c.wh[0])?LP(c.wh[0].replace(/^(Mega )?Evolve /,'')):LL(c.wh[0]);if(c.av>=0)s+=c.av==0?tr('avStart',wl):c.av==POST?tr('avAfterC',wl):tr('avAfter',STG[c.av],wl);
if(sec)s+=tr('runner',LP(sec.n));return s}
function explain(v,ctx){ctx=ctx||{cap:100};const rows=[];if(v.pick)rows.push([tr('whyP'),v.pick]);rows.push([tr('lRole'),roleWhy(v)]);if(!NOx.ab)rows.push([tr('lAb'),abWhy(v)]);if(!NOx.nat)rows.push([tr('lNat'),natWhy(v)]);if(!NOx.ev)rows.push([tr('lEv'),evWhy(v)]);if(!NOx.it||v.i)rows.push([tr('lIt'),itWhy(v)]);
return `<details class="ex"><summary>${E(tr('why'))}</summary><dl>${rows.map(r=>`<dt>${E(r[0])}</dt><dd>${E(r[1])}</dd>`).join('')}<dt>${E(tr('lMoves'))}</dt><dd><ul>${v.mv.map(x=>`<li><b>${E(LM(x.n))}</b> <span class="mu">(${E(x.src)})</span>: ${E(mvWhy(x,v,ctx))} <i>${E(tr('getIt'))}</i> ${E(getMv(x,ctx.cap||100))}</li>`).join('')}</ul></dd></dl></details>`}
const LEGN=new Set([144,145,146,150,151,243,244,245,249,250,251,772,773,905,...[[377,386],[480,494],[638,649],[716,721],[785,809],[888,898],[1001,1010],[1014,1017],[1020,1025]].flatMap(([a,b])=>Array.from({length:b-a+1},(x,i)=>a+i))]);
const isLeg=m=>m.leg||LEGN.has(m.d)||(m.bst>=570&&!PREVO.has(m.k)&&!m.tag);
const availAt=(m,s)=>m.av>=0&&m.av<=s;
/* ---------- what you can get at your progress ---------- */
const VTM=G.tmStage;
const VLOC=G.tmPlace;
const BPI=new Set(G.bpItems||[]);
const VIT=G.itemStage;
const PLST=G.tutorStage;
const TBOOST={Normal:'Silk Scarf',Fighting:'Black Belt',Flying:'Sharp Beak',Poison:'Poison Barb',Ground:'Soft Sand',Rock:'Hard Stone',Bug:'Silver Powder',Ghost:'Spell Tag',Steel:'Metal Coat',Fire:'Charcoal',Water:'Mystic Water',Grass:'Miracle Seed',Electric:'Magnet',Psychic:'Twisted Spoon',Ice:'Never-Melt Ice',Dragon:'Dragon Fang',Dark:'Black Glasses'};
const tmKey=o=>o.tm>=G.tm.hm?'HM'+String(o.tm-G.tm.hm).padStart(2,'0'):'TM'+String(o.tm-G.tm.base).padStart(2,'0');
let OWNC=null;function own(){if(!MINE)return null;if(OWNC&&OWNC.at===MINE.at)return OWNC;const tm=new Set((MINE.bag&&MINE.bag.tm)||[]),it=new Set((MINE.bag&&MINE.bag.it)||[]);
(MINE.party||[]).concat(MINE.box||[]).forEach(c=>{if(c.i)it.add(c.i)});OWNC={at:MINE.at,tm,it};return OWNC}
const tmSt=k=>TMS[k]?TMS[k][2]:VTM[k]??POST;
const tutSt=i=>Math.min(...String(PLC[i]||'').split(', ').map(x=>PLST[x]??POST));
const itSrc=n=>{const a=[];if(ITM[n])a.push([ITM[n][1],LOs(ITM[n][0])]);if(BPI.has(n))a.push([3,tr('itBP','\u0001').split(/\s*\(\u0001\)/)[0]]);if(VIT[n]!=null)a.push([VIT[n],VLOC[n]?LOs(VLOC[n]):tr('itVan','').replace(/\s*\(\)/,'')]);return a.sort((x,y)=>x[0]-y[0])},itSt=n=>{const a=itSrc(n);return a.length?a[0][0]:99};
const ownTM=k=>{const O=own();return !!(O&&O.tm.has(k))},ownIt=n=>{const O=own();return !!(O&&O.it.has(n))};
const canTM=(k,s)=>ownTM(k)||tmSt(k)<=s,canIt=(n,s)=>!n||ownIt(n)||itSt(n)<=s;
function pickItem(pref,m,ri,s){if(s==null||canIt(pref,s))return pref;const tb=m.t.map(t=>TBOOST[TY[t]]).filter(Boolean),poi=m.t.some(t=>TY[t]==='Poison');
const L=ri<2?['Life Orb','Expert Belt',...tb,ri==0?'Muscle Band':'Wise Glasses']:ri<4?[m.nfe?'Eviolite':null,'Leftovers',poi?'Black Sludge':null,'Rocky Helmet','Expert Belt']:['Focus Sash','Leftovers','Expert Belt'];
for(const x of L)if(x&&canIt(x,s))return x;return G.grp?['Sitrus Berry','Oran Berry','Lum Berry','Quick Claw','Focus Band','Leftovers','Shell Bell'].find(x=>canIt(x,s))||null:'Expert Belt'}
/* items that exist only once at this point (an item ball or a gift, no shop yet): one Pokémon of the team gets it, attackers first
   for Expert Belt, walls first for the healing ones; the others get another item you can have, or none */
const oneIt=(n,s)=>G.grp?!!n&&!ownIt(n)&&!!(ITM[n]&&ITM[n][2]):!!n&&VIT[n]!=null&&!ownIt(n)&&!(ITM[n]&&ITM[n][1]<=s)&&!(BPI.has(n)&&s>=3);
function itUniq(all,s){const used=new Set(),atk=v=>/252 (Atk|SpA)/.test(String(v.ev)),hp=n=>n==='Leftovers'||n==='Black Sludge'||n==='Eviolite';all.forEach(v=>{if((v._it||v._real)&&v.i)used.add(v.i)});
const O=all.map((v,i)=>i).filter(i=>oneIt(all[i].i,s)&&!all[i]._it&&!all[i]._real).sort((a,b)=>{const w=i=>atk(all[i])===!hp(all[i].i)?0:1;return w(a)-w(b)||a-b}),out=all.slice();
for(const i of O){const v=all[i];if(!used.has(v.i)){used.add(v.i);continue}const m=v.m,tb=m.t.map(t=>TBOOST[TY[t]]).filter(Boolean),poi=m.t.some(t=>TY[t]==='Poison');
const n=(atk(v)?['Life Orb',...tb,'Expert Belt','Sitrus Berry','Lum Berry','Focus Sash']:[m.nfe?'Eviolite':0,poi?'Black Sludge':0,'Leftovers','Rocky Helmet','Sitrus Berry','Lum Berry','Expert Belt','Focus Sash']).concat(G.grp?['Shell Bell','Leftovers','Oran Berry','Muscle Band','Wise Glasses','Quick Claw','Scope Lens','Bright Powder']:[]).find(x=>x&&canIt(x,s)&&!(oneIt(x,s)&&used.has(x)))||null;if(n&&oneIt(n,s))used.add(n);out[i]=Object.assign({},v,{i:n})}return GIM==='z'?zGive(out,s):out}
function itWhereTxt(n){if(ownIt(n))return tr('itOwn');return itSrc(n).slice(0,2).map(([st,w],i)=>(i?w.replace(/^(The|Der|Die|Das|Le|La|Les|El|Los|Las|Il|Lo|O|A|Os|As|Ang) /,x=>x.toLowerCase()):w)+' ('+stW(st)+')').join(tr('itOr'))}
/* role from a save Pokémon's real moves, nature and item */
const DPHYS=['Bold','Impish','Relaxed','Lax'],DSPEC=['Calm','Careful','Sassy','Gentle'],DITEM=['Leftovers','Rocky Helmet','Eviolite','Black Sludge','Light Clay'];
function realRole(r){const m=r.m,b=m.s;let P=0,S=0,U=0,H=0;for(const x of r.mv){const k=norm(x.n);if(x.c===1)P++;else if(x.c===2)S++;else if(!isSetup(k)&&!['focusenergy','shiftgear','bellydrum','workup','growth','curse'].includes(k)){U++;if(WHZ.includes(k))H++}}
const def=DPHYS.includes(r.nat)||DSPEC.includes(r.nat)||DITEM.includes(r.i)||P+S<=1;
if((U>=2||(U>=1&&P+S<=2))&&def)return (H&&(b[5]>=80||r.i==='Focus Sash'))?4:DSPEC.includes(r.nat)?3:DPHYS.includes(r.nat)?2:(b[2]>=b[4]?2:3);
return P>S?0:S>P?1:(b[1]>=b[3]?0:1)}
