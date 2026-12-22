/* Randomized games: reads the log of the BB2 Randomizer (G.randomizer) and changes the loaded data to match it:
   wild Pokémon per area, the three starters and each species' abilities. Trainers are not randomized by that tool.
   The parsed log is kept in the browser (key 'rando'); rdApply() runs during start-up, before anything is drawn,
   so every other part of the engine simply sees the randomized data. */
let RANDO=LS.g('rando',null),RDX=null,RDN=null,RDST=null;

/* log text -> {seed, opts, st:[[old,new]], tab:[[index,[[from,[to,...]]]]], ab:[[name,[ability,...]]]} */
function rdParse(txt){const L=String(txt||'').replace(/\r/g,'').split('\n');
const R={seed:'',opts:{},st:[],tab:[],ab:[],at:Date.now()};let sec='',cur=null;
for(const l of L){const t=l.trim();let m;if(!t)continue;
 if(m=/^Seed: (.*)$/.exec(t)){R.seed=m[1];continue}
 if(m=/^Options: (.*)$/.exec(t)){try{R.opts=JSON.parse(m[1])}catch(e){}continue}
 if(m=/^== (.+) ==$/.exec(t)){sec=m[1];cur=null;continue}
 if(/^Starters/i.test(sec)){if(m=/^(.+?) -> (.+)$/.exec(t))R.st.push([m[1],m[2]]);continue}
 if(/^Wild/i.test(sec)){if(m=/^Encounter table (\d+):$/.exec(t)){cur=[+m[1],[]];R.tab.push(cur)}else if(cur&&(m=/^(.+?) -> (.+)$/.exec(t)))cur[1].push([m[1],m[2].split(', ')]);continue}
 if(/^Abilities/i.test(sec)){if(m=/^(.+): (.+)$/.exec(t))R.ab.push([m[1],m[2].split(' / ')]);continue}}
if(!R.st.length&&!R.tab.length&&!R.ab.length)throw 'rdBad';return R}

/* a species name as the ROM writes it (10 letters at most, ♀/♂) -> the base form in the data */
function rdMon(n){if(!RDN){RDN=new Map();for(const m of MONS)if(!m.tag&&m.k.endsWith('-0')&&!RDN.has(norm(m.n)))RDN.set(norm(m.n),m)}
const k=norm(String(n).replace(/♀/g,' f').replace(/♂/g,' m'));if(!k)return null;let m=RDN.get(k);if(m)return m;
let best=null,bl=99;for(const [x,c] of RDN){if(x[0]!==k[0]||x.length<k.length||x.length>k.length+5||x.length>=bl)continue;let i=0;for(const ch of x)if(ch===k[i])i++;if(i===k.length){best=c;bl=x.length}}
if(best)return best;for(const [x,c] of RDN)if(Math.abs(x.length-k.length)<=2&&osa(x,k,2)<=2)return c;return null}
function rdAb(n){const k=norm(n);if(ABN[k])return ABN[k].id;for(const [x,a] of Object.entries(ABN)){if(x[0]!==k[0]||x.length<k.length)continue;let i=0;for(const ch of x)if(ch===k[i])i++;if(i===k.length)return a.id}return null}

/* the save reader's starter check: which starter slot (0 Snivy, 1 Tepig, 2 Oshawott) a species belongs to */
function stSlot(sp){if(!RDST)return SLN(sp);for(let i=0;i<RDST.length;i++)if(RDST[i].has(+sp))return i;return -1}

/* an evolution that needs an item (a stone, the Linking Cord, a held item) can't happen before you can get that item:
   the stage the item first becomes obtainable (99 = never) */
let EVIT=null;
function evoItSt(how){if(!EVIT){const N=new Set();for(const L of KIDE.values())for(const [,h] of L)for(const n of Object.keys(ITM).concat(Object.keys(VIT||{})))if(n.length>3&&String(h).includes(n))N.add(n);EVIT=[...N]}
 let st=0;for(const n of EVIT)if(String(how).includes(n))st=Math.max(st,itSt(n));return st}
/* Pokémon you meet once (legendaries and secret ones; data.json 'stat': [key, place, stage, level, how]): the stage they can be caught, by badges and level cap */
let STAT=[],SAMEF=[];
function statAv(lvst){for(const [k,pl,s,lv,tg] of STAT){const m=BYK.get(k),v=Math.max(s,lvst(lv));if(m&&(m.av<0||v<m.av)){m.av=v;m.wh=[pl,'',lv,'',tg]}}}
/* forms you get exactly when another one ('same': [form, other]): female forms, Wormadam, Shedinja; then the Megas, from the form that holds the stone */
function formAv(){for(const [k,o] of SAMEF){const m=BYK.get(k),b=BYK.get(o);if(m&&b&&m.av<0&&b.av>=0){m.av=b.av;m.wh=b.wh.slice()}}
 for(const m of MONS)if(m.tag){const h=HOLD.get(m.k),b=h&&BYK.get(h);if(b&&(MS[m.k]||m.av>=0)){m.av=b.av;m.wh=['Mega Evolve '+b.n,'',0]}}}
/* the guide's data counts an item evolution as soon as the earlier form is there: redo the evolutions with the item's stage too */
function avItems(){const lvst=lv=>{const i=CAPS.findIndex(c=>lv<=c);return i<0?POST:i},CR=G.catchRules||{};
 const cand=e=>{let s=lvst(e[3]);for(const p in CR)if(String(e[1]).startsWith(p))s=Math.max(s,CR[p]);if(e[5])s=Math.max(s,POST);return s};
 const was=new Map();for(const m of MONS)if(!m.tag)was.set(m.k,m.av);
 for(const m of MONS){if(m.tag||!m.wh||!/^Evolve /.test(m.wh[0]))continue;let av=-1,wh=[];for(const e of ENC[m.k]||[]){const c=cand(e);if(av<0||c<av){av=c;wh=[e[0],e[1],e[3],e[2]]}}m.av=av;m.wh=wh}
 statAv(lvst);
 for(let pass=0,ch=1;ch&&pass<12;pass++){ch=0;for(const [a,L] of KIDE){const p=BYK.get(a);if(!p||p.av<0)continue;
  for(const [b,how] of L){const c=BYK.get(b);if(!c||c.tag)continue;const lv=/^Lv (\d+)/.exec(how),v=Math.max(p.av,lv?lvst(+lv[1]):0,evoItSt(how));if(v>=99)continue;if(c.av<0||v<c.av){c.av=v;c.wh=['Evolve '+p.n,how,0];ch=1}}}}
 formAv();
 const moved=[];for(const [k,a] of was){const m=BYK.get(k);if(m.av!==a)moved.push([m.n,a,m.av])}return moved}
/* when each Pokémon can first be caught or evolved: the rules the guide's data was built with */
function rdAvail(stKeys){const lvst=lv=>{const i=CAPS.findIndex(c=>lv<=c);return i<0?POST:i},CR=G.catchRules||{};
const cand=e=>{let s=lvst(e[3]);for(const p in CR)if(String(e[1]).startsWith(p))s=Math.max(s,CR[p]);if(e[5])s=Math.max(s,POST);return s};
for(const m of MONS)if(!m.tag){m.av=-1;m.wh=[]}
for(const [k,L] of Object.entries(ENC)){const m=BYK.get(k);if(!m||m.tag)continue;for(const e of L){const c=cand(e);const rt=x=>parseFloat(x)||0;if(m.av<0||c<m.av||(c===m.av&&(rt(e[2])>rt(m.wh[3])||(rt(e[2])===rt(m.wh[3])&&e[3]<m.wh[2])))){m.av=c;m.wh=[e[0],e[1],e[3],e[2]]}}}
stKeys.forEach(k=>{const m=BYK.get(k);if(m){m.av=0;m.wh=G.starters.where.slice()}});
statAv(lvst);
for(let pass=0,ch=1;ch&&pass<12;pass++){ch=0;for(const [a,L] of KIDE){const p=BYK.get(a);if(!p||p.av<0)continue;
 for(const [b,how] of L){const c=BYK.get(b);if(!c||c.tag)continue;const lv=/^Lv (\d+)/.exec(how),v=Math.max(p.av,lv?lvst(+lv[1]):0,evoItSt(how));if(v>=99)continue;if(c.av<0||v<c.av){c.av=v;c.wh=['Evolve '+p.n,how,0];ch=1}}}}
formAv()}

/* runs inside init(): turn the loaded data into the randomized game */
function rdApply(){RDX=null;RDST=null;RDN=null;const R=RANDO;if(!R)return;
const X={stk:STK.slice(),st:0,ab:0,abF:0,abBad:0,tabs:R.tab.length,tabOk:0,areas:0,areasOk:0,miss:[],names:new Set()};
const mon=n=>{const m=rdMon(n);if(!m)X.names.add(n);return m};
/* starters */
let stKeys=STK.slice();if(R.st.length===3){const S=R.st.map(([,n])=>mon(n));if(S.every(Boolean)){stKeys=S.map(m=>m.k);X.stk=stKeys;X.st=1;
 RDST=S.map(m=>{const f=new Set([m.d]),add=k=>(KIDS.get(k)||[]).forEach(c=>{const x=BYK.get(c);if(x&&!f.has(x.d)){f.add(x.d);add(c)}});add(m.k);return f})}}
/* wild Pokémon: each encounter table is matched to the area(s) whose wild Pokémon it held */
if(R.tab.length){const S=new Map();for(const [k,L] of Object.entries(ENC)){const m=BYK.get(k);if(!m)continue;for(const e of L)if(!/Grotto/.test(e[1])){if(!S.has(e[0]))S.set(e[0],new Set());S.get(e[0]).add(m.d)}}
 const T=R.tab.map(([i,L])=>{const map=new Map(),F=new Set();for(const [f,tos] of L){const a=mon(f);if(!a)continue;F.add(a.d);const s=map.get(a.d)||new Set();tos.forEach(t=>{const b=mon(t);if(b)s.add(b.k)});map.set(a.d,s)}return{i,F,map}});
 const AM=new Map();for(const t of T){if(!t.F.size)continue;let best=0,hit=[];for(const [a,s] of S){let n=0;for(const d of t.F)if(s.has(d))n++;const sc=n/(t.F.size+s.size-n),sub=n===t.F.size;if(!sub&&sc<.75)continue;const v=sc+(sub?1:0);if(v>best+1e-9){best=v;hit=[a]}else if(Math.abs(v-best)<1e-9)hit.push(a)}
  if(hit.length){X.tabOk++;hit.forEach(a=>{if(!AM.has(a))AM.set(a,[]);AM.get(a).push(t)})}}
 X.areas=S.size;X.areasOk=AM.size;X.miss=[...S.keys()].filter(a=>!AM.has(a));
 const N={},put=(k,e)=>{(N[k]=N[k]||[]).push(e)};
 for(const [k,L] of Object.entries(ENC)){const m=BYK.get(k);for(const e of L){const TS=!/Grotto/.test(e[1])&&m&&AM.get(e[0]);if(!TS){put(k,e);continue}
  const to=new Set();TS.forEach(t=>(t.map.get(m.d)||[]).forEach(x=>to.add(x)));if(!to.size){put(k,e);continue}to.forEach(x=>put(x,e))}}
 for(const k in N){const seen=new Set();N[k]=N[k].filter(e=>{const s=e.join('|');if(seen.has(s))return false;seen.add(s);return true})}
 ENC=N}
/* abilities (alternate forms are left alone: the log names them only by their ROM slot) */
for(const [n,L] of R.ab){if(/^Form entry/i.test(n)){X.abF++;continue}const m=mon(n);if(!m)continue;const ids=L.map(rdAb);if(ids.some(x=>x==null)){X.abBad++;continue}
 const h=m.h&&ids.length>=2;m.a=h?ids.slice(0,-1):ids;m.h=h?ids[ids.length-1]:null;X.ab++}
rdAvail(stKeys);X.names=[...X.names];RDX=X}

/* Settings panel */
function rdR(){const el=$('#rds'),x=$('#rdx');if(x)x.hidden=!RANDO;if(!el)return;const R=RANDO,X=RDX;if(!R){el.innerHTML='';return}
const parts=[R.tab.length?tr('rdWild'):'',R.st.length?tr('rdStart'):'',R.ab.length?tr('rdAbil'):''].filter(Boolean).join(', ');
let h=`<b>${E(tr('rdOn',R.seed||'—',parts))}</b>`;
if(X){if(R.tab.length)h+=`<br>${E(tr('rdMatch',X.areasOk,X.areas))}`;if(X.st)h+=`<br>${E(tr('rdSt',STK.map((k,i)=>LP(BYK.get(k).n)+' → '+LP(BYK.get(X.stk[i]).n)).join(', ')))}`;
 if(X.miss.length)h+=`<details class="sm"><summary>${E(tr('rdMiss',X.miss.length))}</summary>${E(X.miss.map(LL).join(', '))}</details>`;
 if(X.abF)h+=`<br><span class="mu">${E(tr('rdForms'))}</span>`;if(X.names.length)h+=`<br><span class="mu">${E(tr('rdNames',X.names.slice(0,8).join(', ')))}</span>`}
el.innerHTML=h}
async function rdLoad(f){const m=$('#rdm');if(!f)return;try{if(f.size>4e6)throw 'rdBad';const R=rdParse(await f.text());LS.s('rando',R);LS.s('rdmsg',1);buChg();location.reload()}catch(e){if(m)m.textContent=tr(typeof e==='string'?e:'rdBad')}}
function rdOff(){LS.s('rando',null);LS.s('rdmsg',2);buChg();location.reload()}
function rdBoot(){rdR();const m=LS.g('rdmsg',0);if(!m)return;LS.s('rdmsg',0);GEAR=1;gearR();const el=$('#rdm');if(el)el.textContent=tr(m===1?'rdDone':'rdGone');const v=$('#rdv');if(v)v.scrollIntoView({block:'nearest'})}
{const f=$('#rdf');if(f)f.addEventListener('change',e=>{rdLoad(e.target.files&&e.target.files[0]);e.target.value=''});const x=$('#rdx');if(x)x.addEventListener('click',rdOff)}
