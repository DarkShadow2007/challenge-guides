/* Engine core: helpers, browser storage, translations and name lookups, name search, progress stages, battle mechanics tables (move/ability lists, type chart), the loaded game data, starters and boss variants. */
const G=window.GAME,POST=G.leaders.length;
const $=s=>document.querySelector(s);
/* taps before the last script (start.js) is there would run half-loaded code */
let READY=0;for(const t of ['click','change','input'])document.addEventListener(t,e=>{if(!READY)e.stopImmediatePropagation()},true);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LSK=k=>k==='lang'&&G.langKey||G.storage+k,LS={g(k,d){try{const v=localStorage.getItem(LSK(k));return v==null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem(LSK(k),JSON.stringify(v))}catch(e){}}};
/* the home menu can open a page directly (#go=x) and remembers where you were last */
const GO=(m=>{if(!m)return'';try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}return m[1]})(/^#go=(h|b|x|p|s|w)$/.exec(location.hash)),SEEN=(g,p)=>{try{localStorage.setItem('home:last',JSON.stringify({g,p}))}catch(e){}};
/* a reload stays where you were, a fresh visit begins on the start page */
const KEEP=(()=>{try{const l=JSON.parse(localStorage.getItem('home:last'));return performance.getEntriesByType('navigation')[0].type!=='navigate'&&l.g===G.id&&/^[hbxpsw]$/.test(l.p)?l.p:''}catch(e){return''}})();
const NMC=new Map(),norm=s=>{let r=NMC.get(s);if(r===undefined){r=String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');if(NMC.size>20000)NMC.clear();NMC.set(s,r)}return r};
let LANG=LS.g('lang','en'),BUILT=0,STARTER=LS.g('starter',null);const I18=window.I18N||{en:{}};if(!I18[LANG])LANG='en';
const LOC=()=>LANG==='en'?'en-US':LANG==='pt'?'pt-BR':LANG==='ja'?'ja-JP':LANG;
const KANA=s=>s.replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)),KF=s=>KANA(String(s==null?'':s).normalize('NFKC').toLowerCase());
const tr=(k,...a)=>{let s=(I18[LANG]&&I18[LANG][k])??(LANG==='pt-PT'&&I18.pt?I18.pt[k]:undefined)??(I18.en&&I18.en[k])??k;if(typeof s==='string'&&s.includes('{ver}'))s=s.replace('{ver}',G.version);if(a.length){s=String(s).replace(/\{(\d)\}/g,(m,i)=>a[i]??'');if(LANG==='ko')s=LX.ko(s)}return s};
let NMS={};const nm=(k,x)=>{const T=NMS[k];return (T&&T[x])||x};
const LP=n=>nm('p',n),LM=n=>(NMS.m&&NMS.m[n])||(G.moveNames&&G.moveNames[n])||n,LA=n=>nm('a',n),LN=n=>nm('n',n),LC=n=>{const T=NMS.cl;if(!n||!T)return n;if(T[n])return T[n];if(!n.includes(' / '))return n;/* several classes in one ("Hiker / Worker ..."): each one */const m=/ \.\.\.$/.test(n);return n.replace(/ \.\.\.$/,'').split(' / ').map(x=>T[x]||x).join(' / ')+(m?' ...':'')},LAd=(n,d)=>(NMS.ad&&NMS.ad[n])||d,LT=i=>nm('t',TY[i]);
const LI=n=>{if(!n)return n;const x=nm('i',n);if(x!==n)return x;const g=/^(.+) G$/.exec(n);return g&&nm('i',g[1])!==g[1]?nm('i',g[1])+' G':n};
/* main games: "Mt. Moon: 1F" = the place and its part */
const LL=a=>{if(!a)return a;const x=nm('l',a);if(x!==a||!G.grp)return x;const i=a.indexOf(': ');return i<0?a:nm('l',a.slice(0,i))+': '+nm('l',a.slice(i+2))};const LO=a=>{if(!a)return a;const x=nm('lo',a);return x!==a||!G.grp?x:LL(a)},LOs=a=>a&&LO(a).replace(/[.。]\s*$/,'');
const LMe=x=>String(x).split(', ').map(q=>{if(G.grp){const p=/^(.+?) \((.+)\)$/.exec(q);if(p)return nm('me',p[1])+' ('+p[2].split('/').map(z=>nm('me',z)).join('/')+')'}const m=/^(.*?)( \d+)?$/.exec(q);return nm('me',m[1])+(m[2]||'')}).join(', ');
const LAb=x=>String(x).split(' / ').map(LA).join(' / ');
const EVP=k=>(NMS.ev&&NMS.ev[k])||null;
function LEv(h){return String(h).split(', ').map(q=>{let m;
if(m=/^Lv (\d+)(.*)$/.exec(q))return tr('srcLv',m[1])+(m[2]?' '+(EVP(m[2].trim())||m[2].trim()):'');
if(q==='Trade or Linking Cord'&&EVP('tradeOr'))return EVP('tradeOr').replace('{0}',LI('Linking Cord'));
if((m=/^Level up holding (.+)$/.exec(q))&&EVP('lvHolding'))return EVP('lvHolding').replace('{0}',LI(m[1]));
if((m=/^[Hh]olding (.+)$/.exec(q))&&EVP('holding'))return EVP('holding').replace('{0}',LI(m[1]));
if((m=/^Level up knowing (.+)$/.exec(q))&&EVP('lvKnowing'))return EVP('lvKnowing').replace('{0}',LM(m[1]));
if(!EVP(q)&&(m=/^[Kk]nowing (.+)$/.exec(q))&&EVP('knowing'))return EVP('knowing').replace('{0}',LM(m[1]));
if((m=/^Trade for (.+)$/.exec(q))&&EVP('tradeFor'))return EVP('tradeFor').replace('{0}',LP(m[1]));
if((m=/^Level up: (.+)$/.exec(q))&&EVP('lvAt'))return EVP('lvAt').replace('{0}',LL(m[1]));
return EVP(q)||LI(q)}).join(', ')}
const LV=x=>x==='Normal'?tr('dN'):/^Rematch \d/.test(x)?tr('trRm',x.slice(8)):/Challenge/.test(x)?tr('dC'):(/^with (.+)$/.test(x)?tr('withX',x.slice(5).split(', ').map(LP).join(', ')):x);
const capL=c=>{const m=/^Pre-(.+)$/.exec(c||'');return m?tr('gBeforeS',LTN(m[1])):c==='Post-game'?tr('gAfter'):c};
/* a trainer's name in the visitor's language; ordinary trainers who share a famous name (G.plainClasses) keep theirs */
const LTN=(n,c)=>(c&&G.plainClasses&&G.plainClasses.includes(c))?n:(NMS.tn&&NMS.tn[n])||(G.grp&&/ [\/&] /.test(n)?n.split(/( [\/&] )/).map(x=>(NMS.tn&&NMS.tn[x])||x).join(''):n),FMN=n=>{const c=LC(n);return c!==n?c:LTN(n)},FMJ=x=>x.includes(' and ')?tr('fmAnd',...x.split(' and ').map(y=>FMJ(y))):x.includes(' or ')?tr('fmOr',...x.split(' or ').map(FMN)):FMN(x),FMT=t=>{if(!t)return t;const m=/^(Double|Triple|Rotation|Multi) battle(?: with (.+))?$/.exec(t);if(!m)return t;const k={Double:'fmD',Triple:'fmT',Rotation:'fmR',Multi:'fmM'}[m[1]];return m[2]?tr('fmMw',FMJ(m[2])):tr(k)},BT=b=>b.bc==='Pokémon Trainer'?(b.bn==='Rival'?LC('Rival'):LTN(b.bn,b.bc)):LC(b.bc)+' '+LTN(b.bn,b.bc),SNM=n=>{const k='sn_'+norm(n),t=tr(k);return t!==k?t:MVN[norm(n)]?LM(n):n};
async function loadNames(L){if(L==='en'||!L){NMS={};return}const get=async u=>{try{const r=await fetch(u+L+'.json');return r.ok?await r.json():{}}catch(e){return{}}};const [a,b]=await Promise.all([get(G.files.names),G.files.names2?get(G.files.names2):null]);
/* a second name file adds to the shared one (main games: more places, trainers, methods) */
if(b)for(const k in b)a[k]=Object.assign(a[k]||{},b[k]);NMS=a}
/* typo-tolerant name search: restricted edit distance, so "macigkarp" still finds Magikarp */
function osa(a,b,mx){const n=a.length,m=b.length;if(Math.abs(n-m)>mx)return mx+1;let p2=null,p=Array.from({length:m+1},(_,j)=>j);for(let i=1;i<=n;i++){const c=[i];let lo=i;for(let j=1;j<=m;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);c.push(v);if(v<lo)lo=v}if(lo>mx)return mx+1;p2=p;p=c}return p[m]}
function fuzzy(q,max){q=q.toLowerCase().replace(/[^a-z0-9à-ÿ ]/g,'');if(q.length<4)return[];const mx=q.length>=7?2:1,R=[];for(const m of MONS){if(m.tag)continue;let best=9;for(const s of [m.n,LP(m.n)]){const l=s.toLowerCase();for(const w of [l].concat(l.split(/[\s-]+/)))best=Math.min(best,osa(q,w,mx))}if(best<=mx)R.push([best,m])}return R.sort((a,b)=>a[0]-b[0]||a[1].d-b[1].d).slice(0,max||6).map(x=>x[1])}
const mq=(m,v)=>KF(m.n).includes(v)||KF(LP(m.n)).includes(v)||NAMES.hit(m.n,v),mp=(m,v)=>KF(m.n).startsWith(v)||KF(LP(m.n)).startsWith(v);
const tHas=k=>!!(I18.en&&k in I18.en);
const arrP=f=>new Proxy([],{get:(o,p)=>{const a=f(),v=a[p];return typeof v==='function'?v.bind(a):v}});
const STG=arrP(()=>G.stages?G.stages.map(([k,a])=>tr(k,a==null?'':LTN(String(a)))):Array.from({length:POST+1},(x,i)=>i==0?tr('stg0'):i==1?tr('stg1'):i==POST?tr('stg9'):tr('stgN',i)));
const NEXT=G.leaders;
const CAPST=Object.fromEntries(NEXT.map((n,i)=>['Pre-'+n,i]));
const RL=arrP(()=>[0,1,2,3,4].map(i=>tr('r'+i)));
const SETUP=[['swordsdance','dragondance','bulkup','shellsmash','coil','honeclaws','rockpolish','agility','victorydance'],['quiverdance','nastyplot','calmmind','shellsmash','tailglow','geomancy','rockpolish','agility']];
const REC=['recover','roost','softboiled','slackoff','wish','synthesis','moonlight','morningsun','milkdrink','shoreup','strengthsap','rest'];
const HZ=['stealthrock','spikes','toxicspikes','stickyweb'],STS=['toxic','willowisp','thunderwave','leechseed','yawn','spore','glare','sleeppowder'];
const LU=['stealthrock','spikes','toxicspikes','stickyweb','rapidspin','defog','taunt','thunderwave','willowisp','toxic','uturn','voltswitch','flipturn','partingshot','encore','reflect','lightscreen','roar','whirlwind'];
const BAD=new Set('explosion selfdestruct focuspunch hyperbeam gigaimpact blastburn hydrocannon frenzyplant rockwrecker roaroftime prismaticlaser eternabeam meteorassault futuresight doomdesire lastresort dreameater fling naturalgift beatup belch solarbeam solarblade skyattack razorwind skullbash dig fly bounce dive phantomforce shadowforce freezeshock iceburn meteorbeam steelbeam mindblown chloroblast rollout iceball uproar snore trumpcard spitup synchronoise burnup skydrop thrash petaldance retaliate secretpower round facade strength rockclimb cut'.split(' '));
const RCL=new Set('bravebird flareblitz woodhammer headsmash doubleedge wildcharge volttackle headcharge submission takedown wavecrash lightofruin highjumpkick jumpkick'.split(' '));
const DROP=new Set('overheat dracometeor leafstorm psychoboost fleurcannon'.split(' '));
const MULTI={bulletseed:3,rockblast:3,iciclespear:3,pinmissile:3,tailslap:3,scaleshot:3,dualwingbeat:2,doublekick:2,dragondarts:2,bonemerang:2,doublehit:2,dualchop:2,geargrind:2,surgingstrikes:3,watershuriken:3,tripleaxel:4,bonerush:3,populationbomb:6,twinbeam:2,doubleironbash:2};
const PRIO=new Set('extremespeed bulletpunch machpunch aquajet iceshard suckerpunch shadowsneak vacuumwave accelerock jetpunch grassyglide'.split(' '));
const ABR='imposter hugepower purepower speedboost protean libero magicguard regenerator intimidate technician adaptability sheerforce guts moxie drought drizzle sandstream snowwarning multiscale marvelscale thickfat poisonheal unaware levitate toughclaws strongjaw ironfist sharpness roughskin naturalcure sturdy download contrary prankster serenegrace swiftswim chlorophyll sandrush slushrush moldbreaker skilllink hustle justified flashfire waterabsorb voltabsorb stormdrain sapsipper lightningrod motordrive dryskin fluffy icescales'.split(' ');
const IMM={levitate:'Ground',flashfire:'Fire',waterabsorb:'Water',voltabsorb:'Electric',sapsipper:'Grass',stormdrain:'Water',lightningrod:'Electric',motordrive:'Electric',dryskin:'Water',eartheater:'Ground',wellbakedbody:'Fire',eelevate:'Ground',thunderfist:'Electric',stormcommander:'Water'};
const HALF={thickfat:['Fire','Ice'],heatproof:['Fire'],waterbubble:['Fire'],purifyingsalt:['Ghost']};
const CHART={Normal:[[],['Rock','Steel'],['Ghost']],Fighting:[['Normal','Rock','Steel','Ice','Dark'],['Flying','Poison','Bug','Psychic','Fairy'],['Ghost']],Flying:[['Fighting','Bug','Grass'],['Rock','Steel','Electric'],[]],Poison:[['Grass','Fairy'],['Poison','Ground','Rock','Ghost'],['Steel']],Ground:[['Poison','Rock','Steel','Fire','Electric'],['Bug','Grass'],['Flying']],Rock:[['Flying','Bug','Fire','Ice'],['Fighting','Ground','Steel'],[]],Bug:[['Grass','Psychic','Dark'],['Fighting','Flying','Poison','Ghost','Steel','Fire','Fairy'],[]],Ghost:[['Ghost','Psychic'],['Dark'],['Normal']],Steel:[['Rock','Ice','Fairy'],['Steel','Fire','Water','Electric'],[]],Fire:[['Bug','Steel','Grass','Ice'],['Rock','Fire','Water','Dragon'],[]],Water:[['Ground','Rock','Fire'],['Water','Grass','Dragon'],[]],Grass:[['Ground','Rock','Water'],['Flying','Poison','Bug','Steel','Fire','Grass','Dragon'],[]],Electric:[['Flying','Water'],['Grass','Electric','Dragon'],['Ground']],Psychic:[['Fighting','Poison'],['Steel','Psychic'],['Dark']],Ice:[['Flying','Ground','Grass','Dragon'],['Steel','Fire','Water','Ice'],[]],Dragon:[['Dragon'],['Steel'],['Fairy']],Dark:[['Ghost','Psychic'],['Fighting','Dark','Fairy'],[]],Fairy:[['Fighting','Dragon','Dark'],['Poison','Steel','Fire'],[]]};
const TW=new Set(['Fire','Poison','Ground','Ghost','Dragon','Dark']);
const PRE=G.presets;
const PT=G.teams;
let TY=[],TC=[],TI={},EF=[],CAPS=[],MS={},PLC=[],MV={},MVN={},AB={},ABN={},MONS=[],BOSS=[];
const BYK=new Map(),BYN=new Map(),BASE=new Map(),PREVO=new Set(),KIDS=new Map(),PAR=new Map();
let NXL=null,NXC=null,BEAT=LS.g('beat',{}),BNOTE=LS.g('bnote',{}),SHOP=LS.g('shop',{}),LASTT=null,NXT=0,NXB=-1,NXQ=null;
/* any trainer from the World tab can be practiced in the battle simulator under this index */
const CI=9999,CI2=9998,CI3=9997;let CUST=null,CUST2=null,CUST3=null;/* 3: route.js */const bget=bi=>bi===CI?CUST:bi===CI2?CUST2:bi===CI3?CUST3:BOSS[bi];
let AVMOVED=[],SIMX=null,WORLDX=null,ST=LS.g('stage',0),tab=GO||KEEP||'h',DIF=LS.g('dif','c'),ITM={},ZI={},TMS={},ENC={},LAST='',CLR=0;const TM=[],BV={},SR={},BOX=new Set(LS.g('box',[])),EDG=new Map(),KIDE=new Map(),HOLD=new Map();
const lvA=p=>DIF==='c'?p[2]+(p[7]||0):DIF==='e'?Math.max(1,p[2]-(p[7]||0)):p[2];
/* ---------- rival teams follow your starter (0 Snivy, 1 Tepig, 2 Oshawott) ---------- */
const STK=G.starters.lines.map(l=>l[0]+'-0'),SLN=sp=>G.starters.lines.findIndex(l=>l.includes(+sp));
const stLine=v=>{for(const p of v[1]){const l=SLN(parseInt(p[0],10));if(l>=0)return l}return -1};
const stDep=b=>{if(b.sd!=null)return b.sd;b.sd=b.v.length>=3&&b.v.length%3===0&&b.v.every(v=>stLine(v)>=0)&&new Set(b.v.slice(0,3).map(stLine)).size===3;return b.sd};
const stVi=(b,cur)=>STARTER==null||!stDep(b)?null:Math.floor((cur||0)/3)*3+STARTER;
const vLab=(b,j)=>{const l=b.v[j][0];let t=LV(l);const m=/^with (.+)$/.exec(l);if(m&&b.v.length>1){const A=b.v.map(x=>/^with (.+)$/.exec(x[0]));if(A.every(Boolean)){const L=A.map(x=>x[1].split(', ')),own=m[1].split(', '),dif=own.filter(n=>!L.every(a=>a.includes(n)));if(dif.length&&dif.length<own.length)t=tr('withX',dif.map(LP).join(', '))}}return t+(b.v.filter(x=>x[0]===l).length>1?' · '+tr('srcLv',Math.max(...b.v[j][1].map(lvA))):'')};
function stH(bi){const b=BOSS[bi];if(!b||!stDep(b))return '';const nm=i=>{const m=BYK.get(STK[i]);return m?LP(m.n):STK[i]};
return `<div class="stp"><p class="sm">${STARTER==null?E(tr('stNote')):`✓ ${E(tr('stOk',nm(STARTER)))}${LS.g('stsrc','')==='save'?` <span class="mu">(${E(tr('stSv'))})</span>`:''}`}</p><div class="tb"><span class="sm"><b>${E(tr('stQ'))}</b></span>${STK.map((k,i)=>`<button type="button" data-stp="${i}" class="${STARTER===i?'on':''}" aria-pressed="${STARTER===i}">${E(nm(i))}</button>`).join('')}</div></div>`}
function setStarter(i,src){if(!(i>=0&&i<=2))return;STARTER=i;LS.s('starter',i);LS.s('stsrc',src||'user');BOSS.forEach((b,bi)=>{const v=stVi(b,BV[bi]);if(v!=null)BV[bi]=v});
document.querySelectorAll('#xl details[open]').forEach(d=>{const bi=+d.dataset.bi;const el=$('#bi'+bi);if(el)el.innerHTML=bossInner(bi)});tgv();nxtR();
if(BUILT&&LASTT&&LASTT.bi>=0&&stDep(BOSS[LASTT.bi])){const y=window.scrollY;toTM(LASTT.all);fillTeam(1,{keep:1,swap:1});window.scrollTo(0,y)}
if(SIMX){if(SIMX.vSync)SIMX.vSync();if(tab=='s')SIMX.render()}if(typeof buChg==='function')buChg()}
const dvOf=b=>{const sv=stVi(b,0);if(sv!=null)return sv;const i=b.v.findIndex(x=>DIF==='c'?/Challenge/.test(x[0]):/^Normal/.test(x[0]));return i<0?0:i};
const DIFN=new Proxy({},{get:(o,p)=>tr({c:'dC',n:'dN',e:'dE'}[p])});
