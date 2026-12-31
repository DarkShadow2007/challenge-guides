/* Save file: reading Gen 5 saves, comparing saves, "My party" suggestions and shopping list, backup & restore. */
let SVR=null,MINE=null,SVD=null;
/* Save-file reader. Gen 5 Pokémon records (PK5) are found by scanning the file and checking each record's own checksum; offsets, block order and fields match PKHeX (SAV5B2W2 / PK5). */
const SVBLK=['ABCD','ABDC','ACBD','ACDB','ADBC','ADCB','BACD','BADC','BCAD','BCDA','BDAC','BDCA','CABD','CADB','CBAD','CBDA','CDAB','CDBA','DABC','DACB','DBAC','DBCA','DCAB','DCBA'];
const NATI=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const svData=()=>SVD||(SVD=fetch(G.files.save).then(r=>r.ok?r.json():null).then(j=>(SVDV=j)).catch(()=>null));
function pk5(dv,o,len){const pid=dv.getUint32(o,true),chk=dv.getUint16(o+6,true);if(!pid&&!chk)return null;
const w=new Uint16Array(64);let sd=chk,sum=0;for(let i=0;i<64;i++){sd=(Math.imul(0x41C64E6D,sd)+0x6073)>>>0;const v=(dv.getUint16(o+8+i*2,true)^(sd>>>16))&0xFFFF;w[i]=v;sum=(sum+v)&0xFFFF}
if(sum!==chk)return null;const ord=SVBLK[((pid>>>13)&31)%24],A=ord.indexOf('A')*16,Bk=ord.indexOf('B')*16;
const sp=w[A],item=w[A+1],exp=(w[A+4]|(w[A+5]<<16))>>>0,mv=[w[Bk],w[Bk+1],w[Bk+2],w[Bk+3]],iv=(w[Bk+8]|(w[Bk+9]<<16))>>>0;
if(sp<1||sp>2000||!mv[0]||mv.some(x=>x>2000)||item>4000||exp>2000000)return null;
let lv=0,st=null;if(o+0xDC<=len){let s2=pid;const e=[];for(let i=0;i<10;i++){s2=(Math.imul(0x41C64E6D,s2)+0x6073)>>>0;e.push((dv.getUint16(o+0x88+i*2,true)^(s2>>>16))&0xFFFF)}const L=e[2]&0xFF;if(L>=1&&L<=100&&e[4]>0&&e[4]<1000&&e[3]<=e[4]){lv=L;const S=[e[4],e[5],e[6],e[8],e[9],e[7]];if(S.every(x=>x>0&&x<1000))st=S}}
const Dk=ord.indexOf('D')*16;return{o,pid,sp,item,exp,mv,lv,st,tid:w[A+2],sid:w[A+3],ml:w[Dk+12],mlv:w[Dk+14]&0x7F,egg:(iv>>>30)&1,form:(w[Bk+12]&0xFF)>>3,nat:w[Bk+12]>>8,ha:w[Bk+13]&1,ab:(w[A+6]>>8)|((w[Bk+14]===0x3242&&(w[Bk+15]&0xFF)===0x41)?(w[Bk+15]>>8)<<8:0),
ev:[w[A+8]&255,w[A+8]>>8,w[A+9]&255,w[A+10]&255,w[A+10]>>8,w[A+9]>>8],iv:[iv&31,(iv>>>5)&31,(iv>>>10)&31,(iv>>>20)&31,(iv>>>25)&31,(iv>>>15)&31]}}
/* Gen 5 keeps two copies of the save (at 0 and 0x26000); every block ends with a counter and a CRC-16.
   Read each block from the newest copy whose CRC is right (null when neither is). */
function crc16(u,o,n){let c=0xFFFF;for(let i=o;i<o+n;i++){c^=u[i]<<8;for(let j=0;j<8;j++)c=((c<<1)^(c&0x8000?0x1021:0))&0xFFFF}return c}
function svBase(u,dv,off,n){let best=null;for(const b of [0,0x26000]){const e=b+off+n;if(e+4>u.length||crc16(u,b+off,n)!==dv.getUint16(e+2,true))continue;if(best==null||((dv.getUint16(e,true)-dv.getUint16(best+off+n,true))<<16>>16)>0)best=b}return best}
/* event flags and variables: the vanilla EventWork block, and the hack's EVNT / RGNF / RGNV sections in its B2DEXEXT
   extension (second half of a 1 MB save). Layout from the B4Ya community guide's save research. */
function svEvents(u,dv){const F=G.save.flags||{},asc=(o,n)=>String.fromCharCode(...u.subarray(o,o+n)),eb=svBase(u,dv,0x1FF00,0x4E0),bit=(o,i)=>(u[o+(i>>>3)]>>(i&7))&1;let ev=-1,rf=-1,rv=-1,pay=-1;
const X=F.ext;if(X&&u.length>=X.slots[X.slots.length-1]+0x80){let s=null;
 for(const o of X.slots){if(asc(o,8)!==X.magic||dv.getUint16(o+8,true)!==1||dv.getUint16(o+10,true)!==0x80)continue;const L=dv.getUint32(o+12,true),q=dv.getUint32(o+20,true);if(L>0x20000-0x80)continue;if(!s||((q-s.q)|0)>0)s={o,L,q}}
 if(s){const a=s.o+0x80,e=a+s.L;pay=a;const tag=(p,t,n)=>p>=a&&p+8+n<=e&&asc(p,4)===t&&dv.getUint16(p+4,true)===1&&dv.getUint16(p+6,true)===n;
  for(let p=a;p+8+0x240<=e;p++)if(u[p]===0x52&&tag(p,'RGNV',0x240)&&tag(p-0x188,'RGNF',0x180)){rv=p+8;rf=p-0x188+8;const x=p-0x188-0x48-0x188;if(tag(x,'EVNT',0x180))ev=x+8;break}
  if(ev<0)for(const sf of [0,0x48]){const x=e-0x188-sf;if(tag(x,'EVNT',0x180)&&(!sf||tag(x+0x188,'TMHM',0x40))){ev=x+8;break}}}}
const flag=id=>id<0xC00?eb!=null&&!!bit(eb+0x2025E,id):id>=0x3000&&id<0x3400?ev>=0&&!!bit(ev,id-0x3000):id>=0x3400&&id<0x4000?rf>=0&&!!bit(rf,id-0x3400):false;
const vr=id=>id>=0x4000&&id<0x41AF?(eb!=null?dv.getUint16(eb+0x1FF00+2*(id-0x4000),true):null):id>=0x5000&&id<0x5080?(ev>=0?dv.getUint16(ev+0x80+2*(id-0x5000),true):null):id>=0x5100&&id<0x5200?(rv>=0?dv.getUint16(rv+2*(id-0x5100),true):null):null;
const johto=(id,b)=>rv>=0&&id+b<0x240*8&&!!bit(rv,id+b);
return{flag,vr,johto,pay}}
/* trainers you've beaten, by ROM trainer number: the game's own trainer flags, plus G.bossRules for scripted battles that set none */
function svWins(u,dv,bbits){const F=G.save.flags,W=new Set();if(!F||!F.trainer)return W;const T=F.trainer,X=F.ext||{},ev=svEvents(u,dv);
for(let id=1;id<=T.max;id++){if(id+T.base<T.len*8&&ev.flag(id+T.base))W.add(id);if(X.johtoBase&&ev.johto(id,X.johtoBase))W.add(id)}
const ok=r=>r.or?r.or.some(ok):r.b!=null?bbits!=null&&!!((bbits>>r.b)&1):r.f!=null?ev.flag(r.f):r.v?(x=>x!=null&&x>=r.v[1]&&x<=r.v[2])(ev.vr(r.v[0])):false;
for(const [id,r] of Object.entries(G.bossRules||{}))if(ok(r))W.add(+id);
return W}
/* main games before Gen 5 have their own readers (save-gens.js). The starter: the one starter line your own Pokémon belong to */
function readOld(buf,D){let u=new Uint8Array(buf);const S=SVG[G.save.gen](u,D,G.grp,G.pack.id);if(!S)return null;const st=new Set(S.all.filter(r=>r.tid===S.tid&&!r.egg).map(r=>stSlot(r.sp)).filter(i=>i>=0));return Object.assign({wins:null,prof:S.mo>=0&&S.mo<=999999?{mo:S.mo}:null,starter:st.size===1?[...st][0]:null},S)}
/* a block whose length differs between the games of Gen 5 (its end, with the CRC, says how long it is) */
const svAny=(u,dv,o,a,b)=>{for(let n=a;n<=b;n+=4){const x=svBase(u,dv,o,n);if(x!=null)return x}return null};
/* healing items that can be used in a battle: HP (Gen 5) and does it cure (PokéAPI: items, item_prose); Live asks for them (live.js) */
/* healing items as the game writes them: [HP (below 0 = share of the full HP), what they cure (1 = everything)] */
const HEALS={Potion:[20],'Super Potion':[50],'Hyper Potion':[200],'Max Potion':[999],'Full Restore':[999,1],'Fresh Water':[50],'Soda Pop':[60],Lemonade:[80],'Moomoo Milk':[100],'Full Heal':[0,1],'Berry Juice':[20],'Sweet Heart':[20],'Oran Berry':[10],'Sitrus Berry':[-.25],EnergyPowder:[50],'Energy Root':[200],'Heal Powder':[0,1],'Lava Cookie':[0,1],'Old Gateau':[0,1],Casteliacone:[0,1],'Lumiose Galette':[0,1],'Lum Berry':[0,1],Antidote:[0,'psn tox'],'Parlyz Heal':[0,'par'],Awakening:[0,'slp'],'Burn Heal':[0,'brn'],'Ice Heal':[0,'frz'],'Pecha Berry':[0,'psn tox'],'Cheri Berry':[0,'par'],'Chesto Berry':[0,'slp'],'Rawst Berry':[0,'brn'],'Aspear Berry':[0,'frz']},/* offered to tap in; the others come from the save file or the bag on the screen */HEAL1=Object.keys(HEALS).slice(0,10);
function readSave(buf,D){if(G.save.gen)return readOld(buf,D);const u=new Uint8Array(buf),dv=new DataView(buf),len=buf.byteLength,all=[],big=len>=0x26000;
const nb=(o,n,d)=>{if(!big)return 0;const b=svBase(u,dv,o,n);return b==null?d:b},PB=nb(0x18E00,0x534,0),TB=G.grp?svAny(u,dv,0x19400,0x40,0x100)??PB:nb(0x19400,0xB0,PB),MO=G.save.misc||0x21100,MX=big&&G.grp?svAny(u,dv,MO,0x80,0x180):nb(MO,0xF0,PB),MB=MX??PB,IB=nb(0x18400,0x9EC,PB);
const scan=(a,b)=>{for(let o=a;o+0x88<=Math.min(b,len);o+=4){const r=pk5(dv,o,len);if(r){all.push(r);o+=0x84}}};
/* the newest copy first, so its Pokémon win when the same one is in both copies */
if(PB){scan(PB,PB+0x26000);scan(0,PB);scan(PB+0x26000,len)}else scan(0,len);
let party=null,badges=null,bbits=null,name='',hours=null,tid=null,sid=null,game=null;
if(big){const n=dv.getUint8(PB+0x18E04);if(n>=1&&n<=6){const p=[];for(let i=0;i<n;i++){const r=all.find(x=>x.o===PB+0x18E08+i*0xDC);if(!r)break;r.pt=1;p.push(r)}
if(p.length===n){party=p;if(MX!=null){const b=dv.getUint8(MB+MO+4);bbits=b;badges=0;for(let i=0;i<8;i++)if((b>>i)&1)badges++}
for(let i=0;i<8;i++){const c=dv.getUint16(TB+0x19404+i*2,true);if(c===0xFFFF||!c)break;name+=String.fromCharCode(c)}hours=[dv.getUint16(TB+0x19424,true),dv.getUint8(TB+0x19426)];tid=dv.getUint16(TB+0x19414,true);sid=dv.getUint16(TB+0x19416,true);game=dv.getUint8(TB+0x1941F)}}}
if(!party)party=all.filter(x=>x.lv).slice(0,6);let bag=null;if(party&&big&&badges!=null&&D&&D.it){bag={tm:[],it:[]};const pk=[[0,310,'it'],[0x624,109,'tm'],[0x7D8,48,'it'],[0x898,64,'it']];for(const [o,n,t] of pk)for(let i=0;i<n;i++){const id=dv.getUint16(IB+0x18400+o+i*4,true);if(!id)continue;const nm=tmName(id)||itNm(D,id);if(nm){bag[t].push(nm);const hn={'Paralyze Heal':'Parlyz Heal','Energy Powder':'EnergyPowder'}[nm]||nm;if(HEALS[hn])(bag.n=bag.n||{})[hn]=dv.getUint16(IB+0x18400+o+i*4+2,true)}}}/* the starter: a Pokémon of your starter's line (randomized ones too) received where the game hands them out (G.starters.met) */
const mt=G.starters.met,sc=all.filter(r=>!r.egg&&stSlot(r.sp)>=0&&(!mt||r.ml===mt[0])&&(tid==null||(r.tid===tid&&r.sid===sid))).sort((a,b)=>mt?(a.mlv===mt[1]?0:1)-(b.mlv===mt[1]?0:1):a.mlv-b.mlv);
const wins=big&&badges!=null?[...svWins(u,dv,bbits)].sort((a,b)=>a-b):null;
/* for the profile card: money, Johto badges, and the hack's Pokédex (caught / seen bits by species, at the start of B2DEXEXT) */
let prof=null;if(big&&badges!=null){const ev=svEvents(u,dv),J=G.save.johto,bit=(o,i)=>(u[o+(i>>>3)]>>(i&7))&1;let jb=null,dc=null,ds=null;if(J){jb=0;for(let i=0;i<J.n;i++)if(ev.flag(J.f+i))jb++}
if(ev.pay>=0&&ev.pay+0xA00<=len){dc=[];ds=0;for(const m of BASE.values()){const sp=parseInt(m.k,10);if(bit(ev.pay,sp))dc.push(sp);if([1,2,3,4].some(f=>bit(ev.pay+0x200*f,sp)))ds++}}
const mo=dv.getUint32(MB+MO,true);prof=G.grp?{mo:mo<=9999999?mo:null}:{mo:mo<=99999999?mo:null,jb,dc,ds,dn:BASE.size}}
return{all,party,badges,bbits,name,hours,bag,tid,game,wins,prof,starter:sc.length?stSlot(sc[0].sp):null}}
const abByName=n=>Object.values(AB).find(a=>a&&a.n===n)||{n,d:''};
function realSet(r,D){const m=BYK.get(r.sp+'-'+r.form)||BYK.get(r.sp+'-0');if(!m)return null;
let lv=r.lv;if(!lv){const t=D&&D.xp[D.gr[r.sp]||2];lv=1;if(t)while(lv<100&&r.exp>=t[lv])lv++}
const ids=m.a.slice();let ab=(AB[r.ab]&&(ids.includes(r.ab)||m.h===r.ab))?AB[r.ab]:r.ha&&m.h&&AB[m.h]?AB[m.h]:AB[ids[r.an!=null?r.an:(r.pid>>>16)&1]]||AB[ids[0]];
const mv=r.mv.filter(Boolean).map(id=>MV[id]).filter(Boolean);
let nat=NATI[r.nat]||'Hardy',st=null,ck=0;if(r.pt&&r.st&&r.lv){st=r.st;const same=n=>stats(m,lv,n,r.ev,r.iv).every((x,i)=>x===st[i]);if(same(nat))ck=1;else if(G.no&&G.no.nat)ck=0;else{const N=NATI.filter(same);if(N.length){nat=N.find(n=>NATS[n])||N[0];ck=2}else ck=-1}}
return{k:m.k,lv,nat,st,ck,ab:ab?ab.n:'',i:r.item?(itNm(D,r.item)||''):'',ix:r.item&&!itNm(D,r.item)?r.item:0,ev:r.ev,iv:r.iv,mv:mv.map(x=>x.n),um:r.mv.filter(id=>id&&!MV[id]).length,pid:r.pid,ml:r.ml,mlv:r.mlv,sh:r.sh!=null?r.sh:((r.tid^r.sid^(r.pid>>>16)^(r.pid&0xFFFF))>>>0)<(G.shinyBelow||8)?1:0}}
const toSet=c=>{const m=BYK.get(c.k);return m&&{m,sh:c.sh||0,st:c.st||null,ck:c.ck||0,lv:c.lv,nat:c.nat,ab:abByName(c.ab),i:c.i||(c.ix?(itNm(SVDV,c.ix)||''):''),ev:c.ev,iv:c.iv,mv:c.mv.map(n=>{const x=MV[MVN[norm(n)]];return x?{n:x.n,t:x.t,c:x.c}:{n,t:0,c:0}}),real:1,est:c.est||0,em:c.em||[],gs:c.gs||null,r:''}};
/* ---------- what changed since the previous save ---------- */
function svDiff(A,B){if(!A||!A.party||!A.party.length||!B)return null;if((A.name||'')!==(B.name||'')||(A.tid!=null&&B.tid!=null&&A.tid!==B.tid))return null;
const mins=h=>h?h[0]*60+h[1]:0,D={from:A.at,h0:A.hours,h1:B.hours};if(mins(B.hours)<mins(A.hours)){D.older=1;return D}
D.b0=A.badges;D.b1=B.badges;D.bb0=A.bbits;D.bb1=B.bbits;
const pid=A.party.every(c=>c.pid!=null)&&B.party.every(c=>c.pid!=null),key=c=>pid?c.pid:c.k,all=x=>(x.party||[]).concat(x.box||[]),O=new Map();all(A).forEach(c=>{if(!O.has(key(c)))O.set(key(c),c)});D.v=2;
/* the same Pokémon can get a new ID number (PID) between saves; pair such ones by family, where and at what level they were met, IVs and nature */
const AL=new Map();if(pid){const nb=new Set(all(B).map(key)),gA=all(A).filter(c=>!nb.has(key(c))),nB=all(B).filter(c=>!O.has(key(c))),P=[];
 for(const b of nB)for(const a of gA){if(famK(a.k)!==famK(b.k))continue;let sc=0;if(a.ml!=null&&b.ml!=null){if(a.ml!==b.ml||a.mlv!==b.mlv)continue;sc+=3}if(JSON.stringify(a.iv)===JSON.stringify(b.iv))sc+=2;if(a.nat===b.nat)sc++;if(b.lv>=a.lv)sc++;if(b.mv.filter(x=>a.mv.includes(x)).length>=2)sc++;if(sc>=3)P.push([sc,a,b])}
 P.sort((x,y)=>y[0]-x[0]);const ua=new Set(),ub=new Set();for(const [,a,b] of P){if(ua.has(a)||ub.has(b))continue;ua.add(a);ub.add(b);AL.set(key(b),key(a))}}
const kB=c=>{const k=key(c);return AL.has(k)?AL.get(k):k};
D.nw=[];D.ev=[];D.lv=[];D.mv=[];all(B).forEach(c=>{const o=O.get(kB(c));if(!o){D.nw.push(c.k);return}if(o.k!==c.k)D.ev.push([o.k,c.k])});
B.party.forEach(c=>{const o=O.get(kB(c));if(!o)return;if(c.lv>o.lv)D.lv.push([c.k,o.lv,c.lv]);const n=c.mv.filter(x=>!o.mv.includes(x));if(n.length)D.mv.push([c.k,n])});
const pa=new Set(A.party.map(key)),pb=new Set(B.party.map(kB));D.jn=B.party.filter(c=>!pa.has(kB(c))&&O.has(kB(c))).map(c=>c.k);D.lf=A.party.filter(c=>!pb.has(key(c))).map(c=>c.k);
if(pid&&(A.box||[]).length<800&&(B.box||[]).length<800){const nb=new Set(all(B).map(kB));D.gone=all(A).filter(c=>!nb.has(key(c))).map(c=>c.k)}else D.gone=[];
if(A.wins&&B.wins){const o=new Set(A.wins),nw=B.wins.filter(x=>!o.has(x)),S=new Set(nw);D.tw=nw.length;D.bt=BOSS.filter(b=>b.v.some(x=>S.has(x[2]))).map(b=>b.title)}
if(A.bag&&B.bag){const t=new Set(A.bag.tm),it=new Set(A.bag.it);D.tm=[...new Set(B.bag.tm.filter(x=>!t.has(x)))];D.it=[...new Set(B.bag.it.filter(x=>!it.has(x)&&itSt(x)<99))]}else{D.tm=[];D.it=[]}
return D}
let TMMV=null;function tmMove(k){if(!TMMV){TMMV=new Map();for(const m of MONS){const r=m.raw||[];for(let i=0;i<r.length;i+=2){const c=r[i+1];if(c>=G.tm.base){const t=tmKey({tm:c});if(!TMMV.has(t)&&MV[r[i]])TMMV.set(t,MV[r[i]].n)}}}}return TMMV.get(k)}
function dfH(D){if(!D)return '';if(!D.v&&D.nw&&D.gone){D=Object.assign({},D);const nw=D.nw.slice(),gone=D.gone.slice(),lf=(D.lf||[]).slice(),par=new Set(((MINE&&MINE.party)||[]).map(c=>c.k));for(let i=nw.length-1;i>=0;i--){const j=gone.indexOf(nw[i]);if(j<0)continue;const k=nw[i];nw.splice(i,1);gone.splice(j,1);const l=lf.indexOf(k);if(l>=0&&par.has(k))lf.splice(l,1)}D.nw=nw;D.gone=gone;D.lf=lf}const nm=k=>{const m=BYK.get(k);return m?LP(m.n):k},T=h=>h?tr('dfTime',h[0],h[1]):'?',grp=a=>{const c=new Map();a.forEach(k=>c.set(k,(c.get(k)||0)+1));const L=[...c].map(([k,n])=>nm(k)+(n>1?' ×'+n:''));return L.length>12?L.slice(0,12).join(', ')+', '+tr('dfMore',L.length-12):L.join(', ')};
const hd=tr('dfHd',new Date(D.from).toLocaleDateString(LOC(),{day:'numeric',month:'short'}),T(D.h0),T(D.h1));
if(D.older)return `<details class="dfc" id="dfc" open><summary>📈 <b>${E(hd)}</b></summary><p class="sm mu">${E(tr('dfOld'))}</p></details>`;
const L=[],row=(i,l,t)=>L.push(`<li>${i} <b>${E(l)}</b> ${E(t)}</li>`);
if(D.b1>D.b0){const g=(G.save.badges?G.save.badges.map(x=>[].concat(x).join(' / ')):GYM).filter((x,i)=>D.bb1!=null&&D.bb0!=null?((D.bb1>>i)&1)&&!((D.bb0>>i)&1):i>=D.b0&&i<D.b1);row('🏅',tr('dfB'),(g.length?g.join(', ')+' · ':'')+tr('dfCap',D.b1,capOf(Math.min(POST,D.b1))))}
if(D.bt&&D.bt.length)row('⚔️',tr('dfBt'),D.bt.map(BT0).join(', '));if(D.tw)row('🧑',tr('dfTw'),String(D.tw));
if(D.ev.length)row('✨',tr('dfE'),D.ev.map(([a,b])=>nm(a)+' → '+nm(b)).join(', '));
if(D.lv.length)row('⬆️',tr('dfL'),D.lv.map(([k,a,b])=>`${nm(k)} ${a} → ${b}`).join(' · '));
if(D.mv.length)row('📝',tr('dfM'),D.mv.map(([k,a])=>`${nm(k)}: ${a.map(LM).join(', ')}`).join(' · '));
if(D.nw.length)row('🆕',tr('dfN'),grp(D.nw));
if(D.jn.length)row('➡️',tr('dfJ'),D.jn.map(nm).join(', '));
if(D.lf.length)row('⬅️',tr('dfX'),D.lf.map(nm).join(', '));
if(D.gone.length)row('👋',tr('dfG'),grp(D.gone));
if(D.tm.length)row('💿',tr('dfT'),D.tm.map(k=>{const n=tmMove(k);return n?k+' '+LM(n):k}).join(', '));
if(D.it.length)row('🎒',tr('dfI'),D.it.map(LI).join(', '));
return `<details class="dfc" id="dfc"${LS.g('dfo',0)===D.from?'':' open'}><summary>📈 <b>${E(hd)}</b></summary>${L.length?`<ul class="dfl">${L.join('')}</ul>`:`<p class="sm mu">${E(tr('dfNone'))}</p>`}</details>`}
/* TMs and HMs are named from their item number (G.save.tmItems), so a wrong name in the item table can't hide one */
function tmName(id){for(const [a,p,f,l] of G.save.tmItems||[])if(id>=a&&id<=a+l-f)return p+String(f+id-a).padStart(2,'0');return null}
/* an item's name from its number in the save (save-data.json) */
const itNm=(D,id)=>D&&D.it[id]||null;
/* save-data, once loaded: lets Pokémon read earlier with an item the guide didn't know yet show it now */
let SVDV=null;
/* at start: a save read earlier may hold items the guide couldn't name then (the hack's own items, like Mega Stones).
   Name them now; and if the Team tab's team is your party, let a Pokémon now seen holding its Mega Stone be its Mega there. */
function mineLate(){if(!MINE)return;const all=(MINE.party||[]).concat(MINE.box||[]);if(!all.some(c=>c.ix&&!c.i))return;
svData().then(()=>{let n=0;all.forEach(c=>{if(c.ix&&!c.i){const t=itNm(SVDV,c.ix);if(t){c.i=t;c.ix=0;n++}}});if(!n)return;LS.s('mine',MINE);
const P=mineSets('party'),sp=new Set(P.map(v=>v.m.d)),tk=mpKeys(),same=!mpDef()&&tk.length===sp.size&&tk.every(k=>sp.has(spOf(k)));
mineR();if(same&&P.some(v=>{const mg=myMega(v);return mg&&!tk.includes(mg.k)}))myUse();else mpSync()}).catch(()=>{})}
/* names an earlier guide stored wrongly (item 356 was read as "Lift Key"; it is TM29) */
function itRen(a){const R=G.save.itemRename||{};return Array.isArray(a)?a.map(x=>R[x]||x):a}
function mineFix(M){if(!M)return M;if(M.bag){M.bag.tm=itRen(M.bag.tm);M.bag.it=itRen(M.bag.it)}const D=M.diff;if(D&&D.it){const it=itRen(D.it),tmv=it.filter(x=>/^(TM|HM)\d+$/.test(x));D.it=it.filter(x=>!tmv.includes(x));D.tm=[...new Set(itRen(D.tm||[]).concat(tmv))]}return M}
function mineLoad(){const x=LS.g('mine',null);MINE=x&&x.party?mineFix(x):null;try{if(MINE&&!RUN.length)runAdd(MINE)}catch(e){}}
/* is your own one of this Pokémon (party first, then box) a shiny? for its picture in the team builder */
let MYSH=null;function mySh(k){if(RNS.c.some(c=>c.s&&c.k===k&&!c.d))return true;if(!MINE)return false;if(!MYSH||MYSH.at!==MINE.at){const s=new Map();for(const w of ['box','party'])for(const c of MINE[w]||[]){const v=toSet(c);if(v)s.set(v.m.k,!!c.sh)}MYSH={at:MINE.at,s}}return !!MYSH.s.get(k)}
function mineSets(which){if(!MINE)return[];return(MINE[which]||[]).map(toSet).filter(Boolean)}
/* does the save look like this game? (Gen 5 trainer data keeps the game number at 0x1941F: 20 White, 21 Black, 22 White 2, 23 Black 2) */
function svWarn(S){const ok=G.save.games||[];if(S.badges==null)return tr('svWLayout',G.name);if(G.save.ver&&S.kind&&S.kind!==G.grp)return tr('svWGame',mgFull(G.save.ver[S.kind],LANG),G.name);if(S.game==null||!ok.length||ok.includes(S.game))return '';
if(G.save.ver&&G.save.ver[S.game])return tr('svWGame',mgFull(G.save.ver[S.game],LANG),G.name);return S.game>=20&&S.game<=23?tr('svWGame',tr('gv'+S.game),G.name):tr('svWOdd',S.game,G.name)}
function svRen(){const el=$('#svr');if(!el)return;const R=SVR;if(!R){el.innerHTML='';return}if(R.busy){el.innerHTML=`<p class="mu">${E(tr('svRead'))}</p>`;return}if(R.err){el.innerHTML=`<p class="mu">${E(tr(R.err))}</p>`;return}
const ch=(x,i,a)=>{const lv=x.lv||(x.hi?(x.lo===x.hi?x.hi:x.lo+'–'+x.hi):0);return `<button data-${a}="${i}" class="${x.on?'on':''}" aria-pressed="${x.on}">${mini(x.m.k,x.sh)}${E(LP(x.m.n))}${x.sh&&!webOn(x.m.k)?' ✨':''}${lv?' · '+E(tr('srcLv',lv)):''}${x.c>1?' ×'+x.c:''}</button>`};
el.innerHTML=`${R.warn?`<p class="sm svw" role="alert">${E(R.warn)}</p>`:''}${R.name?`<p class="mu sm">${E(tr('svOf',R.name,R.hours?R.hours[0]:'?',R.hours?R.hours[1]:'?',R.badges==null?'?':R.badges))}</p>`:''}${R.prog?`<p class="ok sm" role="status">${E(R.prog)}</p>`:''}${R.bw?`<p class="ok sm">${E(tr('svBeat',R.bw))}</p>`:''}${R.st!=null&&BYK.get(STK[R.st])?`<p class="ok sm">${E(tr('stFound',LP(BYK.get(STK[R.st]).n)))}</p>`:''}<p>${E(tr('svFound',R.party.length,R.total,R.box.length))}</p>${R.party.length?`<p class="mu sm"><b>${E(tr('svParty'))}</b></p><div class="tb">${R.party.map((x,i)=>ch(x,i,'svp')).join('')}</div>`:''}${R.box.length?`<p class="mu sm"><b>${E(tr('svBoxes'))}</b></p><div class="tb svbox">${R.box.map((x,i)=>ch(x,i,'svb')).join('')}</div>`:''}<p class="mu sm">${E(tr('svTap'))}</p>${R.bad.length?`<p class="mu sm">${E(tr('svUnknown',R.bad.join(', ')))}</p>`:''}<div class="tb"><button class="on" data-svall="1">${E(tr('svAll'))}</button>${R.party.length?`<button data-svteam="1">${E(tr('svTeam'))}</button>`:''}</div>${R.msg?`<p class="mu sm" role="status">${E(R.msg)}</p>`:''}`}
/* main games: G.save.badges = whose badge each bit is (an array = one badge for several). The stage counts the leaders of the story that are beaten; a Champion between two regions counts as beaten once a badge after them is there */
function svWho(S){const W=new Set();G.save.badges.forEach((n,i)=>{if(S.bbits>>i&1)[].concat(n).forEach(x=>W.add(x))});const L=G.leaders,ch=L.findIndex(n=>!G.save.badges.flat().includes(n));if(ch>=0&&(S.clear||L.slice(ch+1).some(n=>W.has(n))))W.add(L[ch]);return W}
const svStage=S=>{const W=svWho(S);return G.leaders.filter(n=>W.has(n)).length};
function svPast(S,st){const W=svWho(S);BOSS.forEach((b,bi)=>{if(W.has(b.bn)&&b.st<POST||b.st<st&&!G.leaders.includes(b.bn))BEAT[bi]=1});LS.s('beat',BEAT);bkSync()}
function setStage(s){ST=s;LS.s('stage',s);const el=$('#stg');if(el){el.value=String(s);el.dispatchEvent(new Event('change'))}}
/* true = read */
async function svLoad(f){let ok=false;if(!f)return;if(f.size>8e6){SVR={err:'svErr'};svRen();return}SVR={busy:1};svRen();
try{const [buf,D]=await Promise.all([f.arrayBuffer(),svData()]);await new Promise(r=>setTimeout(r,0));const S=readSave(buf,D);if(!S){SVR={err:'svErr'};svRen();return}const seen=new Set(),bad=[],box=new Map(),pRec=[],bRec=[];let total=0;
const partyIds=new Set(S.party.map(r=>r.pid));
for(const r of S.party){if(r.egg)continue;seen.add(r.pid);const c=realSet(r,D);if(c)pRec.push(c);else bad.push('#'+r.sp)}
for(const r of S.all){if(r.egg||partyIds.has(r.pid)||seen.has(r.pid))continue;seen.add(r.pid);const c=realSet(r,D);if(!c){const b='#'+r.sp+(r.form?'-'+r.form:'');if(!bad.includes(b))bad.push(b);continue}bRec.push(c);total++;const m=BYK.get(c.k),x=box.get(c.k);if(x){x.c++;if(c.sh)x.sh=1;if(c.lv){x.lo=Math.min(x.lo||c.lv,c.lv);x.hi=Math.max(x.hi||0,c.lv)}}else box.set(c.k,{m,c:1,sh:c.sh,on:true,lo:c.lv||0,hi:c.lv||0})}
if(!pRec.length&&!bRec.length){SVR={err:'svNone'};svRen();return}
if(S.starter!=null)setStarter(S.starter,'save');const PREV=MINE,wasParty=(()=>{try{if(!PREV||!PREV.party||mpDef())return false;const a=new Set(mpKeys().map(spOf)),b=new Set(mineSets('party').map(v=>v.m.d));return a.size>0&&a.size===b.size&&[...a].every(x=>b.has(x))}catch(e){return false}})();MINE={at:Date.now(),starter:S.starter,tid:S.tid,bbits:S.bbits,name:S.name,hours:S.hours,badges:S.badges,party:pRec,box:bRec.slice(0,800),bag:S.bag||null,wins:S.wins||null,prof:S.prof||null};try{const df=svDiff(PREV,MINE),same=PREV&&PREV.hours&&MINE.hours&&PREV.hours[0]===MINE.hours[0]&&PREV.hours[1]===MINE.hours[1];if(df)MINE.diff=same&&PREV.diff?PREV.diff:df}catch(e){console.warn(e)}LS.s('mine',MINE);LS.s('dfo',0);try{runAdd(MINE)}catch(e){console.warn(e)}
let prog='';const mx=Math.max(0,...pRec.map(c=>c.lv));let st=null,why='';
if(S.badges!=null&&G.save.badges){st=svStage(S);why='svByB'}else if(S.badges!=null){st=S.badges;if(st>=POST-1&&mx>CAPS[POST-1])st=POST;why='svByB'}else if(mx){st=CAPS.findIndex(c=>mx<=c);if(st<0)st=POST;why='svByL'}
if(st!=null){setStage(st);hdSet(1);prog=tr('svProg',STG[st],tr(why));if(why==='svByB'&&G.save.badges)svPast(S,st);else if(why==='svByB'){const bits=S.bbits!=null?S.bbits:(1<<Math.min(8,S.badges))-1;BOSS.forEach((b,bi)=>{const g=GYM.indexOf(b.bn);if(isGym(b)&&(bits>>g)&1)BEAT[bi]=1});LS.s('beat',BEAT);bkSync()}}
let bw=0;if(S.wins){const W=new Set(S.wins);BOSS.forEach((b,bi)=>{if(!BEAT[bi]&&b.v.some(x=>W.has(x[2]))){BEAT[bi]=1;bw++}});LS.s('beat',BEAT);bkSync()}
SVR={bw,warn:svWarn(S),st:S.starter,party:pRec.map(c=>({m:BYK.get(c.k),lv:c.lv,sh:c.sh,on:true})),box:[...box.values()].sort((a,b)=>a.m.d-b.m.d),total,bad,name:S.name,hours:S.hours,badges:S.badges,prog};ok=true;mineR();if(wasParty)myUse();nxtR();buChg();if(tab==='w'&&WORLDX)WORLDX.render()}catch(e){console.error(e);SVR={err:'svErr'}}svRen();return ok}
/* moves the Pokémon already knows always count as available for its suggested set */
/* the set to aim for, so the Save tab and the Team tab never disagree:
   1) this Pokémon (or its Mega) is in the Team tab's built team: that set, as shown there;
   2) it holds its Mega Stone: a set for the Mega, which it will be in battle;
   3) otherwise a set for it as it is */
function myMega(v){if(!v.i)return null;return MONS.find(x=>x.d===v.m.d&&x.tag&&MS[x.k]===v.i)||null}
function myRec(v,cap){const mg=myMega(v),T=BUILT&&LASTT?LASTT.all.find(x=>x.m&&x.m.d===v.m.d):null;if(T&&(!mg||T.m.k===mg.k))return diffSug(v,T,cap);
const tk=mg?null:TM.find(x=>spOf(x.k)===v.m.d),fm=mg||(tk?BYK.get(tk.k):null),w=fm&&fm.k!==v.m.k?Object.assign({},v,{m:fm}):v;return diffSug(v,genSet(w.m,realRole(w),{cap,egg:$('#eg').checked,s:ST,know:new Set(v.mv.map(x=>MVN[norm(x.n)]).filter(x=>x!=null))}),cap)}
/* what a move is worth to this Pokémon: attacks by the damage they do with its real stats, others by what they are good for */
const mvVal=(v,n)=>{const M=MV[MVN[norm(n)]];if(!M)return 0;const k=M.k;if(!M.c)return ['spore','sleeppowder'].includes(k)?150:isSetup(k)||REC.includes(k)||HZ.includes(k)?110:STS.includes(k)?80:['protect','detect','substitute'].includes(k)?55:15;
const st=v.st||(v.lv&&v.iv&&v.ev?stats(v.m,v.lv,v.nat,v.ev,v.iv):v.m.s),A=k==='bodypress'?st[2]:M.c===1?st[1]:st[3];return sc(M,v.m,null)*A/Math.max(st[1],st[3],1)};
/* a level-up move whose level is already behind it: main games need the Move Reminder for that (its place and badge are in the game's tutors), Gen 1 and 2 have none, from Gen 8 on it is free */
const lvHow=(v,x,cap)=>{const o=x.o;if(!(G.grp&&G.gen<8&&o&&o.lv&&o.lv<=v.lv))return getMvS(x,cap);
if(o.tm){const k=tmKey(o);if(ownTM(k)||TMS[k]&&tmSt(k)<=ST)return getMvS({n:x.n,o:Object.assign({},o,{lv:0})},cap)}
const k=Object.keys(PLC).find(k=>/: Move Reminder$/.test(PLC[k]));return k!=null&&(G.tutorStage[PLC[k]]??99)<=ST?LL(PLC[k]):null};
/* the swaps that really help: [new move, move to give up or null]. A second attack of a type it already has only counts if it is clearly stronger, and nothing goes for something hardly better */
function mvSwaps(v,rec,cap){const now=v.mv.map(x=>({n:x.n,M:MV[MVN[norm(x.n)]],w:mvVal(v,x.n)})),want=new Set(rec.mv.map(x=>norm(x.n))),out=[];
for(const x of rec.mv){if(out.length>=3||now.some(y=>norm(y.n)===norm(x.n))||lvHow(v,x,cap)==null)continue;const M=MV[MVN[norm(x.n)]];if(!M)continue;const w=mvVal(v,x.n),same=M.c&&now.find(y=>y.M&&y.M.c&&y.M.t===M.t);let d=null;
if(same){if(w<same.w*1.2)continue;d=same}else if(now.length>=4){d=now.filter(y=>!y.nu).sort((a,b)=>(want.has(norm(a.n))-want.has(norm(b.n)))||a.w-b.w)[0];if(!d||w<d.w*1.2||M.c&&d.M&&!d.M.c&&d.w>=80&&now.filter(y=>y.M&&y.M.c).length>1)continue;if(d.M&&d.M.c&&!M.c&&now.filter(y=>y.M&&y.M.c).length<2)continue}
if(d)now.splice(now.indexOf(d),1);now.push({n:x.n,M,w,nu:1});out.push([x,d])}return out}
function diffSug(v,rec,cap){const sug=[],shop=[];
const gs=v.gs||[];if(!gs.includes('mv'))for(const [x,d] of mvSwaps(v,rec,cap)){const how=lvHow(v,x,cap);sug.push(d?tr('mySugMvR',LM(x.n),how,LM(d.n)):tr('mySugMvF',LM(x.n),how));const o=x.o;
if(o&&o.tm&&!(o.lv&&o.lv<=cap)){const key=tmKey(o),T=TMS[key];shop.push({k:key,mv:x.n,l:key+' '+LM(x.n),w:T?LOs(T[1])+' ('+stW(T[2])+')':VLOC[key]?LOs(VLOC[key])+' ('+stW(VTM[key]??POST)+')':tr('shOldTm')})}
else if(o&&o.mt!=null&&!(o.lv&&o.lv<=cap))shop.push({k:'tut:'+x.n,l:tr('shTut',LM(x.n)),w:PLC[o.mt]?String(PLC[o.mt]).split(', ').map(LL).join(', '):''})}
/* Mints exist from Gen 8 on, Ability Capsules from Gen 6, Ability Patches from Gen 8 */
if(rec.nat!==v.nat&&!(G.gen<8)&&!gs.includes('nat')&&!(G.no&&G.no.nat)){sug.push(tr('mySugNat',LN(rec.nat),LN(v.nat)));const M=ITM['Mints ×999'];shop.push({k:'mint:'+rec.nat,l:tr('shMint',LN(rec.nat)),w:M?LO(M[0]):''})}
if(rec.ab&&rec.ab.n&&rec.ab.n!=='—'&&rec.ab.n!==v.ab.n&&!(rec.m&&rec.m.tag)&&!(G.gen<6)&&!gs.includes('ab')&&!(G.no&&G.no.ab)){sug.push(tr('mySugAb',LA(rec.ab.n),LA(v.ab.n)));const H=AB[v.m.h],ha=H&&(H.n===rec.ab.n||H.n===v.ab.n),it=ha?'Ability Patch':'Ability Capsule';shop.push({k:it,l:LI(it),w:ITM[it]?LO(ITM[it][0]):''})}
if(rec.i&&rec.i!==v.i&&!gs.includes('i')){sug.push(tr('mySugIt',LI(rec.i),itWhereTxt(rec.i)||'—'));shop.push({k:'it:'+rec.i,l:LI(rec.i),w:itWhereTxt(rec.i)})}
if(v.ev.reduce((a,b)=>a+b,0)<200&&!(G.no&&G.no.ev)&&!(v.est&&(v.est<2||v.lv<50)))sug.push(tr('mySugEv',rec.ev));
return{sug,shop,rec}}
function upH(v,cap,rec){if(!v.lv||v.lv>=cap)return '';const have=new Set(v.mv.map(x=>norm(x.n))),want=new Set(rec?rec.mv.map(x=>norm(x.n)):[]),seen=new Map();
for(let i=0;i<v.m.raw.length;i+=2){const M=MV[v.m.raw[i]],c=v.m.raw[i+1];if(M&&c>v.lv&&c<=cap&&!have.has(M.k)&&!seen.has(M.k))seen.set(M.k,[c,M.n])}
const L=[...seen.values()].sort((a,b)=>a[0]-b[0]),ev=(KIDE.get(v.m.k)||[]).map(([k,how])=>{const mm=String(how).match(/^Lv (\d+)/),c=BYK.get(k);return mm&&c&&+mm[1]>v.lv&&+mm[1]<=cap?tr('upEvo',LP(c.n),mm[1]):null}).filter(Boolean);
if(!L.length&&!ev.length)return `<p class="sm mu">📈 ${E(tr('upNone',cap))}</p>`;
const st=L.slice(0,8).some(([c,n])=>want.has(norm(n)));return `<p class="sm up">📈 <b>${E(tr('upT',cap))}</b> ${L.slice(0,8).map(([c,n])=>`${E(tr('srcLv',c))} ${E(LM(n))}${want.has(norm(n))?' ★':''}`).join(' · ')}${L.length>8?' …':''}${ev.length?(L.length?' · ':'')+E(ev.join(' · ')):''}${st?`<br><span class="mu">${E(tr('upStar'))}</span>`:''}</p>`}
/* real stats from the save: stat values, IV letters (G.ivGrades) and EVs */
const ivL=n=>{for(const [lo,l] of G.ivGrades||[])if(n>=lo)return l;return ''},ivKey=()=>(G.ivGrades||[]).map(([lo,l],i,a)=>{const hi=i?a[i-1][0]-1:31;return l+' '+(lo===hi?lo:lo+'–'+hi)}).join(' · ');
/* Gen 1 and 2: DVs from 0 to 15 (kept doubled for the formula) and no EVs of today's kind */
function statH(v){if(!v.iv||!v.ev||!v.lv)return '';
/* read from a photo: only the stats are known, IVs and EVs are not */
if(v.est)return v.st?`<p class="sm">📊 ${v.st.map((x,i)=>`${E(tr('s'+i))} <b>${v.em.includes(i)?'?':x}</b>`).join(' · ')}</p>`:'';const od=G.no&&G.no.ev;if(od)v=Object.assign({},v,{iv0:v.iv,iv:v.iv.map(x=>x>>1)});const st=v.st||stats(v.m,v.lv,v.nat,v.ev,v.iv0||v.iv),N=NATS[v.nat],lab=i=>tr('s'+i)+(N?(N[0]===i?'↑':N[1]===i?'↓':''):''),L=!!(G.ivGrades&&G.ivGrades.length),
 ivc=x=>'iv'+ivL(x).replace('+','p').replace('-','m'),iv=x=>L?`<b class="ivl ${ivc(x)}">${ivL(x)}</b>`:`<b class="ivl">${x}</b>`,ev=v.ev.reduce((a,b)=>a+b,0),I=[0,1,2,3,4,5];
return `<details class="mst"><summary>📊 ${E(tr('stIV'))} ${v.iv.map(x=>L?`<b class="ivl ${ivc(x)}">${ivL(x)}<small>${x}</small></b>`:iv(x)).join('')} ${od?'':`<span class="mu sm">· ${E(tr('stTot',ev))}</span>`}</summary><div class="scroll"><table class="mstt"><thead><tr><th></th>${I.map(i=>`<th>${E(lab(i))}</th>`).join('')}</tr></thead><tbody>`+
`<tr><th>${E(tr('stS'))}</th>${st.map(x=>`<td>${x}</td>`).join('')}</tr><tr><th>${E(tr('stIV'))}</th>${v.iv.map(x=>`<td>${L?iv(x)+`<small>${x}</small>`:x}</td>`).join('')}</tr>${od?'':`<tr><th>${E(tr('stEV'))}</th>${v.ev.map(x=>`<td>${x}</td>`).join('')}</tr>`}</tbody></table></div>`+
`${v.ck===2?`<p class="sm">${E(tr('stMint',LN(v.nat)))}</p>`:''}${v.ck===-1?`<p class="sm bad">${E(tr('stOdd'))}</p>`:''}<p class="mu sm">${E(v.st?tr('stGame'):tr('stCalc'))}${L?' '+E(tr('stKey',ivKey())):''}</p></details>`}
/* the Mega switch on a party card: the same choice as on its Team tab card. It sets which form the Team tab's team uses
   (and so which set the advice aims for). Shown when the Pokémon is in that team and holds its Mega Stone or can get it. */
function myFormNow(v){const k=mpKeys().find(x=>spOf(x)===v.m.d);if(k)return k;const mg=myMega(v);return mg?mg.k:v.m.k}
function myFormH(v){const F=mgForms(v.m);if(!F)return '';const ok=x=>!x.tag||v.i===MS[x.k]||(canIt('Key Stone',ST)&&canIt(MS[x.k],ST)),L=F.filter(ok);if(L.length<2)return '';
if(!(mpDef()||mpKeys().some(x=>spOf(x)===v.m.d)))return '';const cur=myFormNow(v);
return `<div class="tb mgsw"><span class="sm mu">${E(tr('mgSwL'))}</span>${L.map(x=>`<button type="button" data-myform="${E(v.m.k)}|${E(x.k)}" class="${x.k===cur?'on':''}" aria-pressed="${x.k===cur}">${x.tag?'🧬 ':''}${E(LP(x.n))}</button>`).join('')}</div>`}
function myForm(pk,fk){const d=spOf(pk),y=window.scrollY,back=()=>{bsub('party');mineR();mpSync();window.scrollTo(0,y)};
if(BUILT&&LASTT){const i=LASTT.all.findIndex(v=>v.m.d===d);if(i>=0){teamForm(i,fk);back();return}}
if(mpDef())myUse();const i=TM.findIndex(x=>spOf(x.k)===d);if(i<0)return;TM[i].k=fk;slots();if(BUILT)fillTeam(1,{keep:1});back()}
function myCard(v,cap,r){r=r||myRec(v,cap);const sug=r.sug,mg=myMega(v),mv=mg?Object.assign({},v,{m:mg,ab:AB[mg.a[0]]||v.ab,st:stats(mg,v.lv,v.nat,v.ev,v.iv).map((x,i)=>i?x:(v.st?v.st[0]:x))}):null,
H=x=>`<div class="hd">${pic(x.m,{sh:v.sh})}<div><h3>${E(LP(x.m.n))}${v.sh?` <span title="${E(tr('shiny'))}">✨</span>`:''} <span class="mu">${E(tr('srcLv',v.lv))}</span></h3>${tb(x.m.t)}</div></div><p class="stat">${E([G.no&&G.no.nat?'':LN(v.nat),G.no&&G.no.ab?'':LA(x.ab.n),v.i?LI(v.i):''].filter(Boolean).join(' · '))}<br>${v.mv.map(y=>E(LM(y.n))).join(' / ')}</p>${v.gs&&v.gs.length?`<p class="mu sm">📷 ${E(tr('pcGs',v.gs.map(g=>tr({mv:'lMoves',nat:'lNat',ab:'lAb',i:'lIt'}[g])).join(', ')))}</p>`:''}`,
Top=mg?`<div data-mgv="n">${H(v)}</div><div data-mgv="m" hidden>${H(mv)}</div>${mgvSw(v.m,mg)}<div data-mgv="n">${statH(v)}</div><div data-mgv="m" hidden>${statH(mv)}</div>`:H(v)+statH(v);
return `<div class="my" data-mk="${E(v.m.k)}"><button type="button" class="trm myx" data-myx="${E(v.m.k)}" aria-label="${E(tr('trm',LP(v.m.n)))}" title="${E(tr('trm',LP(v.m.n)))}">✕</button><p class="myo sm" hidden>${E(tr('mpOut'))}</p>${Top}${upH(v,cap,r.rec)}${sug.length?`<p class="mu sm"><b>${E(tr('mySug'))}</b></p><ul class="sug">${sug.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:v.gs&&v.gs.includes('mv')?'':`<p class="ok sm">${E(tr('myGood'))}</p>`}</div>`}
function shopH(P,R){const M=new Map();P.forEach((v,i)=>R[i].shop.forEach(x=>{const y=M.get(x.k);if(y){if(!y.f.includes(LP(v.m.n)))y.f.push(LP(v.m.n))}else M.set(x.k,Object.assign({f:[LP(v.m.n)]},x))}));
const L=[...M.values()].sort((a,b)=>(SHOP[a.k]?1:0)-(SHOP[b.k]?1:0));
if(!L.length)return `<details class="shop"><summary>🛒 ${E(tr('shT'))}</summary><p class="mu sm">${E(tr('shDone'))}</p></details>`;
return `<details class="shop" open><summary>🛒 ${E(tr('shT'))} <span id="shc" class="mu sm"></span></summary><ul class="shl">${L.map(x=>`<li><label><input type="checkbox" data-shop="${E(x.k)}"${SHOP[x.k]?' checked':''}>${shopIc(x)}<span><b>${E(x.l)}</b> <span class="mu sm">· ${E(tr('shFor',x.f.join(', ')))}</span>${x.w?`<br><span class="mu sm">${E(x.w)}</span>`:''}</span></label></li>`).join('')}</ul><p class="mu sm">${E(tr('shNote'))}</p></details>`}
/* the item's icon from the ROM: a TM disc, a mint, a held item, Ability Capsule / Patch */
const shopIc=x=>{const k=x.k;if(/^(TM|HM)\d/.test(k))return itemTag(k,x.mv);if(k.startsWith('it:'))return itemTag(k.slice(3));if(k.startsWith('mint:'))return itemTag(k.slice(5)+' Mint');if(k.startsWith('tut:'))return '';return itemTag(k)};
function shopCnt(){setTimeout(bsCnt,0);const el=$('#shc');if(!el)return;const a=[...document.querySelectorAll('input[data-shop]')],n=a.filter(x=>!x.checked).length;el.textContent=`(${n}/${a.length})`}
function svHintR(){const el=$('#svhint');const ag=typeof SVA!=='undefined'&&SVA.st==='ask';if(el)el.innerHTML=ag?`<button type="button" class="nxs" data-sva="go"><span aria-hidden="true">🔄</span><span class="nxst">${E(tr('svAg'))}</span><span aria-hidden="true">›</span></button>`:MINE?'':`<button type="button" class="nxs" data-svgo="1"><span aria-hidden="true">${G.no&&G.no.sav?'📷':'📂'}</span><span class="nxst">${E(tr('svHint'))}</span><span aria-hidden="true">›</span></button>`}
/* "Caught" in the Pokédex search, from the save's own Pokédex */
let DXC=null;function dexC(){const p=MINE&&MINE.prof;if(!p||!p.dc)return null;if(!DXC||DXC.at!==MINE.at)DXC={at:MINE.at,s:new Set(p.dc)};return DXC.s}
const dexMark=m=>{const S=dexC();if(!S)return '';return S.has(parseInt(m.k,10))?` · <span class="ok">✓ ${E(tr('pfCa'))}</span>`:''};
/* the trainer card: party pictures, badges, money, Pokédex and trainers beaten, all read from the save */
function profH(){const M=MINE;if(!M)return '';const p=M.prof||{},P=(M.party||[]).map(c=>{const v=toSet(c);return v?{m:v.m,sh:c.sh}:null}).filter(Boolean).slice(0,6),dots=(n,of)=>`<span class="pfd" aria-hidden="true">${Array.from({length:of},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
const BN=G.save.badges?G.save.badges.length:8,pct=p.dc&&p.dn?Math.round(p.dc.length/p.dn*1000)/10:null,cell=(v,l)=>`<span><b>${E(v)}</b><small>${E(l)}</small></span>`;
return `<div class="prof"><div class="pft"><div class="pfp">${P.map(v=>pic(v.m,{sh:v.sh})).join('')}</div><div class="pfi"><p class="pfn"><b>${E(M.name||'—')}</b>${M.hours?` <span class="mu sm">${E(tr('pfTime',M.hours[0],String(M.hours[1]).padStart(2,'0')))}</span>`:''}</p>
<p class="pfb"><span class="mu">${G.grp?'🏅':E(tr('pfU'))}</span>${dots(M.badges||0,BN)}<b>${M.badges??'?'}/${BN}</b></p>${p.jb!=null?`<p class="pfb"><span class="mu">${E(tr('pfJ'))}</span>${dots(p.jb,8)}<b>${p.jb}/8</b></p>`:''}</div></div>
<div class="pfs">${p.mo!=null?cell('₽'+nf(p.mo),tr('pfMo')):''}${p.dc?cell(nf(p.dc.length),tr('pfCa')):''}${p.ds!=null?cell(nf(p.ds),tr('pfSeen')):''}${M.wins?cell(nf(M.wins.length),tr('pfTr')):''}</div>
${pct!=null?`<p class="pfx"><span>${E(tr('pfDex',nf(p.dc.length),nf(p.dn),pct.toLocaleString(LOC())))}</span><span class="pfbar"><i style="width:${Math.max(1,pct)}%"></i></span></p>`:M.prof||G.grp?'':`<p class="mu sm">${E(tr('pfOld'))}</p>`}</div>`}
function mineR(){if(typeof snR==='function')snR();svHintR();gsvR();const el=$('#mine');if(!el)return;const P=mineSets('party'),sv=$('#shopv');if(!MINE||!P.length){el.hidden=true;el.innerHTML='';if(sv)sv.innerHTML=`<div class="c"><p class="mu">${E(tr('shNone'))}</p><button type="button" class="on" data-bs="party">📂 ${E(tr('bsP'))}</button></div>`;bsCnt();return}el.hidden=false;const cap=capOf(ST),um=(MINE.party||[]).some(c=>c.um),R=P.map(v=>myRec(v,cap));
el.innerHTML=`<details class="c" open><summary><b>${E(tr('myT'))}</b> <span class="mu sm">${E(tr(MINE.pic?'mySubP':'mySub',MINE.name||'—',new Date(MINE.at).toLocaleDateString(LOC(),{day:'numeric',month:'short',year:'numeric'})))}</span></summary>${MINE.pic?'':profH()}<p class="mu sm">${E(tr('myP',cap))}</p>${dfH(MINE.diff)}${MINE.pic?'':runH()}<div id="mpbar" class="mpbar"></div>${um?`<p class="mu sm">${E(tr('myUnk'))}</p>`:''}<div class="myg">${P.map((v,i)=>myCard(v,cap,R[i])).join('')}</div><div class="tb"><button class="on" data-mybattle="1">${E(tr('myBattle'))}</button><button data-myforget="1">${E(tr('myForget'))}</button></div></details>`;if(sv)sv.innerHTML=`<div class="c">${shopH(P,R)||`<p class="mu">${E(tr('myGood'))}</p>`}</div>`;shopCnt();mpSync()}
/* ---------- run tracker: every save you load is kept as a step of your run (party levels, badges, new catches, Pokédex, trainers) ---------- */
let RUN=LS.g('runlog',[]);
function runAdd(M){const p=M.prof||{},all=(M.party||[]).concat(M.box||[]),ks=[...new Set(all.map(c=>c.k))],s={at:M.at,h:M.hours||null,b:M.badges??null,p:(M.party||[]).slice(0,6).map(c=>[c.k,c.lv||0]),dc:p.dc?p.dc.length:null,tr:M.wins?M.wins.length:null,tid:M.tid??null,ks};
const L=RUN[RUN.length-1],same=L&&L.tid===s.tid;if(same&&L.h&&s.h&&L.h[0]===s.h[0]&&L.h[1]===s.h[1])return;
if(same&&L.ks){const o=new Set(L.ks);s.nw=ks.filter(k=>!o.has(k));delete L.ks}else if(L)delete L.ks;RUN.push(s);while(RUN.length>200)RUN.shift();LS.s('runlog',RUN)}
const runMy=()=>{const t=MINE&&MINE.tid;return RUN.filter(r=>r.tid==null||t==null||r.tid===t)},runLv=r=>Math.max(0,...r.p.map(x=>x[1])),runHr=r=>r.h?r.h[0]+r.h[1]/60:null;
function runChart(L){const R=L.filter(r=>r.h&&r.p.length);if(R.length<2)return'';const W=320,H=130,l=30,rr=8,t=8,b=20,x0=runHr(R[0]),x1=Math.max(x0+1,runHr(R[R.length-1])),y1=Math.min(100,Math.ceil((Math.max(...R.map(runLv))+5)/10)*10),X=h=>l+(h-x0)/(x1-x0)*(W-l-rr),Y=v=>t+(y1-v)/y1*(H-t-b);
const P=R.map(r=>[X(runHr(r)),Y(runLv(r)),runLv(r),r.h[0]+':'+String(r.h[1]).padStart(2,'0'),r.b]);
const grid=[0,y1/2,y1].map(v=>`<line x1="${l}" x2="${W-rr}" y1="${Y(v)}" y2="${Y(v)}" class="wcg"/><text x="${l-4}" y="${Y(v)+4}" class="wct" text-anchor="end">${v}</text>`).join('');
return `<p class="sm"><b>${E(tr('runCh'))}</b></p><div class="wch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(tr('runChA',P[0][2],P[P.length-1][2],P[P.length-1][3]))}" data-rc="${E(JSON.stringify(P))}">${grid}<text x="${l}" y="${H-4}" class="wct">${E(P[0][3])}</text><text x="${W-rr}" y="${H-4}" class="wct" text-anchor="end">${E(P[P.length-1][3])}</text><path d="${P.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join('')}" class="wcl"/>${P.map(q=>`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3" class="wcd"/>`).join('')}<g class="wcx" hidden><line y1="${t}" y2="${H-b}" class="wcg"/><circle r="5" class="wcd"/></g></svg><p class="sm wctip" aria-live="polite">${E(tr('runTip',P[P.length-1][3],P[P.length-1][2],P[P.length-1][4]??'?'))}</p></div>`}
function runMove(e){const sv=e.target.closest&&e.target.closest('svg[data-rc]');if(!sv)return;const P=JSON.parse(sv.dataset.rc),bx=sv.getBoundingClientRect(),vx=(e.clientX-bx.left)/bx.width*320;let i=0;P.forEach((q,j)=>{if(Math.abs(q[0]-vx)<Math.abs(P[i][0]-vx))i=j});const g=sv.querySelector('.wcx'),q=P[i];g.hidden=false;const ln=g.querySelector('line');ln.setAttribute('x1',q[0]);ln.setAttribute('x2',q[0]);const c=g.querySelector('circle');c.setAttribute('cx',q[0]);c.setAttribute('cy',q[1]);const tp=sv.parentNode.querySelector('.wctip');if(tp)tp.textContent=tr('runTip',q[3],q[2],q[4]??'?')}
document.addEventListener('pointermove',runMove);document.addEventListener('pointerdown',runMove);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-runclr]');if(!b)return;if(!confirm(tr('runClrQ')))return;RUN=[];LS.s('runlog',RUN);mineR()});
function runH(){const L=runMy();if(!L.length)return'';const nm=k=>{const m=BYK.get(k);return m?LP(m.n):k},D=d=>new Date(d).toLocaleDateString(LOC(),{day:'numeric',month:'short'});
const rows=L.map((r,i)=>{const o=L[i-1],ch=[];if(o){if(r.b!=null&&o.b!=null&&r.b>o.b)ch.push('🏅 '+tr('runBadge',r.b));const a=runLv(o),z=runLv(r);if(z>a)ch.push('⬆️ '+tr('runLv',a,z));if(r.nw&&r.nw.length)ch.push('🆕 '+tr('runNew',r.nw.length,r.nw.slice(0,5).map(nm).join(', ')+(r.nw.length>5?'…':'')));if(r.dc!=null&&o.dc!=null&&r.dc>o.dc)ch.push('📕 Pokédex +'+(r.dc-o.dc));if(r.tr!=null&&o.tr!=null&&r.tr>o.tr)ch.push('⚔️ '+tr('runTr',r.tr-o.tr));const op=new Set(o.p.map(x=>x[0])),np=r.p.filter(x=>!op.has(x[0])).map(x=>nm(x[0]));if(np.length)ch.push('➕ '+np.join(', '))}
return `<li><b>${E(D(r.at))}</b>${r.h?` · ${E(tr('pfTime',r.h[0],String(r.h[1]).padStart(2,'0')))}`:''}${r.b!=null?` · 🏅 ${r.b}/8`:''}<br><small>${E(r.p.map(x=>nm(x[0])+' '+x[1]).join(' · '))}</small>${ch.length?`<br><small class="ok">${E(ch.join(' · '))}</small>`:i?`<br><small class="mu">${E(tr('runSame'))}</small>`:''}</li>`}).reverse();
const f=L[0],z=L[L.length-1];
return `<details class="dfc run"${L.length>1?' open':''}><summary>📍 <b>${E(tr('runT'))}</b> <span class="mu sm">${E(tr('runN',L.length))}</span></summary><p class="sm mu">${E(tr('runP'))}</p>${L.length>1?`<p class="sm">${E(tr('runSum',D(f.at),runLv(f),runLv(z),(z.b??0)-(f.b??0)))}</p>`:''}${runChart(L)}<ul class="cl run">${rows.slice(0,30).join('')}</ul><div class="tb"><button type="button" class="sm" data-runclr="1">✖ ${E(tr('runClr'))}</button></div></details>`}
/* ---------- take party Pokémon out of the team right from "My party" ---------- */
const mpDef=()=>!TM.length&&!BUILT,mpKeys=()=>BUILT&&LASTT?LASTT.all.map(v=>v.m.k):TM.map(x=>x.k);
const spOf=k=>{const m=BYK.get(k);return m?m.d:k};
function mpSync(){fldR();const el=$('#mpbar');if(!el)return;const P=mineSets('party'),pk=[...new Set(P.map(v=>v.m.k))].slice(0,6),d=mpDef(),tk=mpKeys(),tsp=new Set(tk.map(spOf)),inT=k=>d?pk.includes(k):tsp.has(spOf(k)),n=d?pk.length:tk.length,full=n>=6,same=d||(pk.length===tk.length&&pk.every(k=>tsp.has(spOf(k))));
document.querySelectorAll('#mine .my[data-mk]').forEach(c=>{const k=c.dataset.mk,on=inT(k),b=c.querySelector('[data-myx]'),m=BYK.get(k);if(!b||!m)return;const l=tr(on?'trm':'mpAddA',LP(m.n));c.classList.toggle('out',!on);c.querySelector('.myo').hidden=on;b.textContent=on?'✕':'＋';b.classList.toggle('add',!on);b.disabled=!on&&full;b.setAttribute('aria-label',l);b.title=l});
const names=d?pk:tk;
el.innerHTML=`<p class="sm"><b>🧩 ${E(tr('mpTT',n))}</b> <span class="mu">· ${E(names.map(k=>BYK.get(k)).filter(Boolean).map(m=>LP(m.n)).join(', '))}</span></p>${d?`<p class="mu sm">${E(tr('mpHint'))}</p>`:''}${!same||!d&&n<6||BUILT&&LASTT?`<div class="tb">${!same?`<button type="button" class="on" data-myuse="1">🔄 ${E(tr('mpUse'))}</button>`:''}${!d&&n<6?`<button type="button"${same?' class="on"':''} data-fill="now">✨ ${E(tr('frBtn'))}</button>`:''}${BUILT&&LASTT?`<button type="button" data-mygo="1">⬇️ ${E(tr('mpGo'))}</button>`:''}</div>`:''}`}
/* put the save's party (as it is now) in the Team tab, keeping it built if it was */
function myUse(){const P=mineSets('party'),ks=[...new Set(P.map(v=>v.m.k))].slice(0,6),y=window.scrollY;if(!ks.length)return;TM.length=0;ks.forEach(x=>{const r=P.find(v=>v.m.k===x),mg=r&&myMega(r);TM.push({k:mg?mg.k:x,r:r?'g'+realRole(mg?Object.assign({},r,{m:mg}):r):'a'})});LOCKS.clear();lkSave();slots();if(BUILT)fillTeam(1,{keep:1});mpSync();window.scrollTo(0,y)}
function myToggle(k){const P=mineSets('party'),rl=x=>{const r=P.find(v=>v.m.k===x);return r?'g'+realRole(r):'a'},y=window.scrollY,re=()=>{if(TM.length){fillTeam(1,{keep:1})}else{$('#out').innerHTML=`<p class="mu">${E(tr('noPick'))}</p>`;LASTT=null}mpSync();window.scrollTo(0,y)};
if(mpDef()){const ks=[...new Set(P.map(v=>v.m.k))].slice(0,6).filter(x=>x!==k);TM.length=0;ks.forEach(x=>{const r=P.find(v=>v.m.k===x),mg=r&&myMega(r);TM.push({k:mg?mg.k:x,r:rl(x)})});LOCKS.delete(k);lkSave();slots();re();return}
if(BUILT&&LASTT){const j=LASTT.all.findIndex(v=>v.m.d===spOf(k));if(j>=0){teamRemove(j);mpSync();window.scrollTo(0,y);return}if(LASTT.all.length>=6)return;toTM(LASTT.all.concat([{m:BYK.get(k),_r:rl(k)}]));re();return}
const i=TM.findIndex(x=>spOf(x.k)===spOf(k));if(i>=0){TM.splice(i,1);LOCKS.delete(k);lkSave();slots();re();return}
if(TM.length>=6)return;TM.push({k,r:rl(k)});slots();re()}
/* ---------- backup & restore ---------- */
let BUDL=null,BUP=null;
const buKeys=()=>{const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(G.storage))o[k.slice(G.storage.length)]=localStorage.getItem(k)}}catch(e){}return o};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function buObj(){return{app:G.backupApp,v:1,at:Date.now(),data:buKeys()}}
function buSum(data){const g=k=>{try{return data[k]==null?null:JSON.parse(data[k])}catch(e){return null}};const box=g('box')||[],beat=g('beat')||{},notes=g('bnote')||{},mine=g('mine');
return tr('buList',box.length,Object.keys(beat).length,Object.values(notes).filter(n=>n&&(n.t||(n.team&&n.team.length))).length,mine&&mine.name?tr('buSv',mine.name):'')}
function buR(){const el=$('#buh');if(!el)return;const d=buKeys();el.textContent=Object.keys(d).length?tr('buHave',buSum(d)):tr('buEmpty')}
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const b64d=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
async function buCode(){const j=JSON.stringify(buObj()),u=new TextEncoder().encode(j);
if(window.CompressionStream){try{const c=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return 'BB2:'+b64e(c)}catch(e){}}return 'BB2J:'+b64e(u)}
async function buParse(t){t=String(t||'').trim();let j=null;
if(t.startsWith('{'))j=t;
else{const m=t.replace(/\s+/g,'').match(/^(BB2J?):([A-Za-z0-9+/=]+)$/);if(!m)throw 'buBad';let u;try{u=b64d(m[2])}catch(e){throw 'buBad'}
if(m[1]==='BB2'){if(!window.DecompressionStream)throw 'buOld';try{u=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}catch(e){throw 'buBad'}}
j=new TextDecoder().decode(u)}
let o;try{o=JSON.parse(j)}catch(e){throw 'buBad'}if(!o||o.app!==G.backupApp||!o.data||typeof o.data!=='object')throw 'buBad';return o}
function buMsg(k,...a){const m=$('#bum');if(m)m.textContent=k?tr(k,...a):''}
async function buLoad(t){const q=$('#buq');BUP=null;try{const o=await buParse(t);BUP=o;const when=new Date(o.at).toLocaleString(LOC(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
q.innerHTML=`<div class="buc"><p class="sm"><b>${E(tr('buFound',when))}</b><br>${E(tr('buHas',buSum(o.data)))}</p><p class="sm">${E(tr('buConfirm'))}</p><div class="tb"><button type="button" class="on" data-bu="ok">${E(tr('buOk'))}</button><button type="button" data-bu="no">${E(tr('buNo'))}</button></div></div>`}
catch(e){q.innerHTML=`<p class="sm bad">${E(tr(typeof e==='string'?e:'buBad'))}</p>`}}
function buApply(){if(!BUP)return;try{const old=Object.keys(buKeys());old.forEach(k=>localStorage.removeItem(G.storage+k));for(const [k,v] of Object.entries(BUP.data))if(typeof v==='string')localStorage.setItem(G.storage+k,v)}catch(e){$('#buq').innerHTML=`<p class="sm bad">${E(tr('buFail'))}</p>`;return}
$('#buq').innerHTML=`<p class="sm ok">${E(tr('buDone'))}</p>`;setTimeout(()=>location.reload(),600)}
async function buInit(){buR();try{if(!window.claude||!window.claude.use)return;const d=await window.claude.use('downloads');if(!d)return;BUDL=d;$('#bufile').hidden=false}catch(e){}}
async function buClick(k){
if(k==='file'){if(!BUDL)return;buMsg('');try{await BUDL.save({filename:`boundless-b2-backup-${ymd(new Date())}.json`,data:JSON.stringify(buObj(),null,1)});buMsg('buSaved');buDoneAt()}catch(e){const c=e&&e.code;if(c==='declined')buMsg('buDecl');else if(c==='rate_limited')buMsg('buWait');else{buMsg('buNoDl');if(c!=='rate_limited'){$('#bufile').hidden=true;BUDL=null}}}}
else if(k==='copy'){const code=await buCode(),ta=$('#buc');ta.value=code;let ok=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(code);ok=true}}catch(e){}
if(ok){ta.hidden=true;buMsg('buCopied');buDoneAt()}else{ta.hidden=false;ta.focus();ta.select();buMsg('buSel')}}
else if(k==='paste')buLoad($('#bup').value);
else if(k==='ok')buApply();
else if(k==='no'){BUP=null;$('#buq').innerHTML=''}}
/* ---------- backup reminder ---------- */
function buChg(){LS.s('chgAt',Date.now());buHint()}
function buDoneAt(){LS.s('buAt',Date.now());buHint()}
function buHint(){const el=$('#buhint');if(!el)return;const c=LS.g('chgAt',0),a=LS.g('buAt',0),h=LS.g('buHide',0);
const on=c>a&&c>h&&(tab=='b'||tab=='x');el.hidden=!on;if(on)el.innerHTML=`<div class="buslim" title="${E(tr('buRem'))}"><span class="sm">💾 ${E(tr('buRemS'))}</span><button type="button" class="on" data-buh="go">${E(tr('buRemGo'))}</button><button type="button" class="bux" data-buh="no" aria-label="${E(tr('buRemNo'))}">✕</button></div>`}
