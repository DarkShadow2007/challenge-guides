/* Page: where-to-get texts, box import, team slots, Pokédex list, boss cards, theme, translation fixes, what's new, reports, tabs and swipes, boss list and next-boss panel, settings, event handlers, guided tour. */
const stW=s=>s<=0?tr('anyTime'):s>=POST?tr('gAfter'):G.stages?STG[s]:s==1?tr('stg1'):tr('stgN',s);
function getMv(x,cap){const o=x.o;if(!o)return tr('gmNo');if(o.lv&&o.lv<=cap)return tr('gmLv',o.lv);
if(o.tm){const key=tmKey(o),T=TMS[key];return T?tr('gmTM',key,LOs(T[1]),stW(T[2])):VLOC[key]?tr('gmTM',key,LOs(VLOC[key]),stW(VTM[key]??POST)):tr('gmTMo',key)}
if(o.mt!=null)return tr('gmTut',PLC[o.mt]?String(PLC[o.mt]).split(', ').map(LL).join(', '):tr('gmTutX'));if(o.egg)return tr('gmEgg');if(o.lv)return tr('gmHi',o.lv);return ''}
function lvNote(how,s){const mm=String(how).match(/^Lv (\d+)/);if(mm){const n=+mm[1];if(s>=POST||n<=CAPS[s])return tr('lvNow');const k=CAPS.findIndex(c=>c>=n);return tr('lvWait',CAPS[s],k>=POST?tr('lvAfterC'):tr('lvWaitHave',STG[k].toLowerCase()),CAPS[k])}
const it=Object.keys(ITM).find(k=>String(how).includes(k));return it?'. '+tr('gmTM',LI(it),LO(ITM[it][0]),stW(ITM[it][1])):'.'}
function evoTxt(m,s){const out=[],pe=EDG.get(m.k);if(pe){const p=BYK.get(pe[0]);out.push(tr('evFrom',p?LP(p.n):'?',LEv(pe[1]))+(p&&p.av<0?'.':lvNote(pe[1],s)))}
for(const [b,how] of (KIDE.get(m.k)||[])){const c=BYK.get(b);if(c&&!c.tag)out.push(tr('evInto',LP(c.n),LEv(how))+(m.av<0?'.':lvNote(how,s)))}return out.join(' ')}
function getH(v,ctx){const s=ctx&&ctx.s!=null?ctx.s:ST,ev=evoTxt(v.m,s);return `<p class="stat">${where(v.m)}${ev?'<br>'+E(ev):''}</p>`}
/* main games: one line per place and method, sorted by when you can go there */
function encM(e){if(!e.length)return'';const st=e.map(x=>x[6]),li=x=>`<li class="${x[6]>ST?'mu':''}">${E(LL(x[0]))}: ${E(LMe(x[1]))}${x[4]?', '+E(tr('srcLv',x[3]+(x[4]!==x[3]?'–'+x[4]:''))):''}${x[2]&&x[2]!=='100%'?', '+E(x[2]):''}${x[6]>ST?' · '+E(stW(x[6])):''}</li>`;return`<details class="ex"><summary>${E(tr('catch',e.length))}</summary><ul>${e.slice(0,40).map(li).join('')}</ul></details>`}
function encH(m){const e=ENC[m.k]||[];if(G.grp)return encM(e);return e.length?`<details class="ex"><summary>${E(tr('catch',e.length))}</summary><ul>${e.map(x=>`<li>${E(LL(x[0]))}: ${E(LMe(x[1]))}, ${E(tr('srcLv',x[3]+(x[4]!==x[3]?'–'+x[4]:'')))}${x[2]?', '+E(x[2]):''}${/Fishing/.test(x[1])?' · '+E(tr('rodN')):x[5]?E(tr('post')):''}</li>`).join('')}</ul></details>`:''}
let nxTO=0;function nxtL(){clearTimeout(nxTO);nxTO=setTimeout(nxtR,200)}
function boxSave(){LS.s('box',[...BOX]);nxtL();buR();if(tab==='b'&&BSUB==='box')rnR()}
let SHOT=null,SHC=null,SHR=null;
function shotR(){}
const MK=s=>KANA(String(s).normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')).replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9\u3041-\u3096\u30fc\u4e00-\u9fff\uac00-\ud7a3]/g,'');let MIDX=null,MIDL='';
function monIdx(){if(MIDX&&MIDL===LANG)return MIDX;const idx=new Map(),put=(k,m)=>{if(k&&!idx.has(k))idx.set(k,m)},RG={Alolan:'alola',Galarian:'galar',Hisuian:'hisui',Paldean:'paldea'};
for(const m of MONS.filter(x=>!x.tag).concat(MONS.filter(x=>x.tag))){put(MK(m.n),m);put(MK(LP(m.n)),m);let r=/^(Alolan|Galarian|Hisuian|Paldean) (.+)$/.exec(m.n);if(r)put(MK(r[2]+RG[r[1]]),m);r=/^Mega (.+?)( [XYZ])?$/.exec(m.n);if(r)put(MK(r[1]+'mega'+(r[2]||'')),m)}
MIDL=LANG;return MIDX=idx}
function findMon(l){l=String(l).trim();if(/^#?\d{1,4}$/.test(l)){const n=+l.replace('#','');return MONS.find(x=>x.d===n&&!x.tag)||MONS.find(x=>x.d===n)||null}const idx=monIdx(),k=MK(l);let m=idx.get(k)||null;if(!m&&k.length>=4){const c=new Set([...idx.keys()].filter(x=>x.startsWith(k)).map(x=>idx.get(x)));if(c.size===1)m=[...c][0]}return m}
function impNames(txt){const got=[],bad=[],have=[];
for(let l of String(txt).split(/\n|,|;|\|/).map(x=>x.trim()).filter(Boolean)){
if(/^(ability|level|evs|ivs|tera type|shiny|happiness|gigantamax|dynamax level|hidden power)\s*:/i.test(l)||/^-\s/.test(l)||/\bnature\s*$/i.test(l))continue;
l=l.replace(/@.*$/,'').replace(/\((m|f)\)/ig,'').trim();const pm=/\(([^()]+)\)\s*$/.exec(l);if(pm)l=pm[1];l=l.replace(/\bLv\.?\s*\d+\b/ig,'').replace(/^[•*\s]+/,'').trim();if(!l)continue;
const m=findMon(l);
if(!m){bad.push(l);continue}if(BOX.has(m.k)){have.push(LP(m.n));continue}BOX.add(m.k);got.push(LP(m.n))}
boxSave();boxR();return{got,bad,have}}
function boxR(){$('#bxn').textContent=BOX.size?`(${BOX.size})`:tr('empty');setTimeout(bsCnt,0);$('#bxl').innerHTML=[...BOX].map(k=>BYK.get(k)).filter(Boolean).map(m=>`<button data-bxrm="${E(m.k)}" aria-label="${E(tr('rmBox',LP(m.n)))}">${mini(m.k,mySh(m.k))}${E(LP(m.n))} ✕</button>`).join('')||`<span class="mu">${E(tr('noBoxYet'))}</span>`}
function bxs(){const v=$('#bxi').value.trim().toLowerCase();if(!v){$('#bxs').innerHTML='';return}const a=MONS.filter(m=>mp(m,v)),b=MONS.filter(m=>!mp(m,v)&&mq(m,v));$('#bxs').innerHTML=a.concat(b).filter(m=>!BOX.has(m.k)).slice(0,8).map(m=>`<button data-bxadd="${E(m.k)}">＋ ${mini(m.k)}${E(LP(m.n))}</button>`).join('')}
function slots(){setTimeout(tmbarR,0);setTimeout(mpSync,0);$('#slots').innerHTML=TM.map((x,i)=>{const m=BYK.get(x.k);return `<span class="slc">${mini(m.k,mySh(x.k))}<b>${E(LP(m.n))}</b><button type="button" data-rm="${i}" aria-label="${E(tr('rm',LP(m.n)))}">✕</button></span>`}).join('');
$('#roles').innerHTML=TM.map((x,i)=>{const m=BYK.get(x.k),p=pre(m.n),op=[['a',tr('auto')]].concat(p?p[1].map((r,j)=>['p'+j,tr('preset',SNM(r[0]))]):[],RL.map((r,j)=>['g'+j,r]));return `<label class="slr"><span>${E(LP(m.n))}</span><select data-rs="${i}" aria-label="${E(tr('roleFor',LP(m.n)))}">${op.map(o=>`<option value="${o[0]}"${o[0]==x.r?' selected':''}>${E(o[1])}</option>`).join('')}</select></label>`}).join('');
$('#bn').hidden=TM.length>=6;if(TM.length>=6)$('#sg').innerHTML='';tboR()}
/* the one big button, the quick picks (your box first, else strong Pokémon you can catch now) and what the hidden options are set to */
function tboR(){const g=$('#tbgo'),q=$('#qpk'),o=$('#tbos');if(!g||!STG.length)return;g.textContent='✨ '+tr(TM.length?'hwMk':'hwMk0');
let h='';if(!TM.length&&!$('#bn').value.trim()){let L=moF([...BOX].map(k=>BYK.get(k)).filter(m=>m&&availAt(m,ST)));const own=L.length>2;if(!own)L=pool(ST,true,false,new Set());L.sort((a,b)=>b.bst-a.bst);const T=new Set(),P=[];for(const m of L){if(P.length>5)break;if(!m.tag&&!T.has(m.t[0])){T.add(m.t[0]);P.push(m)}}
if(P.length)h=`<p class="mu sm">${E(tr(own?'hwQb':'hwQp'))}</p><div class="tb">${P.map(m=>`<button type="button" data-add="${E(m.k)}">${mini(m.k,mySh(m.k))}${E(LP(m.n))}</button>`).join('')}</div>`}q.innerHTML=h;
const v=$('#tgt').value,b=v===''?null:BOSS[+v],f=FMTK.find(x=>x[0]===FMTB);o.textContent=[b?tr('hiVs',BT(b)):'',f&&FMTB!=='s'?tr(f[1]):'',...[['#bxo','bxo'],['#lg','lg'],['#eg','eg']].map(([a,k])=>$(a).checked?tr(k):'')].filter(Boolean).join(' · ')}
function sugg(){const v=KF($('#bn').value.trim());tboR();if(!v){$('#sg').innerHTML='';return}const a=MONS.filter(m=>mp(m,v)),b=MONS.filter(m=>!mp(m,v)&&mq(m,v)),nw=(x,y)=>availAt(y,ST)-availAt(x,ST);a.sort(nw);b.sort(nw);const fz=a.length||b.length?[]:fuzzy(v,5);$('#sg').innerHTML=a.concat(b,fz).slice(0,8).map(m=>`<button data-add="${E(m.k)}">${mini(m.k)}${E(LP(m.n))}${m.av>ST?E(tr('later')):''}</button>`).join('')}
function add(k){const bm=BYK.get(k);if(bm&&(bm.tag==='Battle form'||/^Knowing/.test(bm.hh||'')))k=frmBase(bm).k;if(TM.length<6&&!TM.some(x=>x.k==k))TM.push({k,r:'a'});slots()}
/* a form that only exists in battle: its normal form, and what makes it change */
const frmBase=m=>BYK.get(m.hb)||MONS.find(x=>!x.tag&&m.wh&&m.wh[0]==='Mega Evolve '+x.n)||MONS.find(x=>x.d===m.d&&!x.tag)||m;
function frmTx(m){const b=LP(frmBase(m).n),h=/^Holding (.+)/.exec(m.hh||'');if(/^Knowing/.test(m.hh||''))return tr('frmKnow',b,LM('Dragon Ascent'));if(h)return m.tag==='Mega'&&!/^Ultra /.test(m.n)?tr('megaFrom'):tr('frmHold',b,LI(h[1]));return m.tag==='Mega'&&MS[m.k]?tr('megaFrom'):tr('frmBtl',b)}
function where(m,d){if(m.av<0){if(!m.tag&&(d||0)<2){const ev=[];(KIDS.get(m.k)||[]).forEach(c=>{ev.push(c);(KIDS.get(c)||[]).forEach(g=>ev.push(g))});const e=ev.map(k=>BYK.get(k)).filter(x=>x&&x.av>=0&&!x.tag).sort((a,b)=>a.av-b.av)[0];if(e)return `${E(tr('nwEvo',LP(e.n)))} ${where(e,(d||0)+1)}`}return E(m.tag?frmTx(m):tr('notWild'))}const w=m.wh;if(/^Mega Evolve /.test(w[0]))return `${E(STG[m.av])}: ${E(m.tag?frmTx(m):tr('megaFrom'))}`;if(/^Evolve /.test(w[0]))return `${E(STG[m.av])}: ${E(tr('evFrom',LP(w[0].slice(7)),LEv(w[1])))}`;if(/^Breed /.test(w[0]))return `${E(STG[m.av])}: ${E(tr('mgBreed',LP(w[0].slice(6))))}`;if(!w[1]&&w[2])return `${E(STG[m.av])}: ${E(LL(w[0]))} (${E(tr('srcLv',w[2]))})${w[4]?' · 🔑 '+E(LOs(w[4])):''}`;return `${E(STG[m.av])}: ${E(LL(w[0]))}${w[1]?' ('+E(LMe(w[1]))+(w[2]?', '+E(tr('srcLv',w[2])):'')+(w[3]?', '+E(w[3]):'')+')':''}${/Fishing/.test(w[1]||'')?' · '+E(tr('rodN')):''}`}
function pcard(m){const p=pre(m.n),sel=SR[m.k]??(p?'p0':'g'+autoRole(m)),cap=capOf(ST),v=sel[0]=='p'?presetSet(m,+sel.slice(1),cap,{s:ST,egg:$('#eg').checked}):genSet(m,+sel.slice(1),{cap,egg:$('#eg').checked,s:ST});v.rs=sel[0]=='p'?'preset':SR[m.k]?'user':'auto';
const opts=(p?p[1].map((r,j)=>['p'+j,tr('preset',SNM(r[0]))]):[]).concat(RL.map((r,j)=>['g'+j,r]));
const abl=[...m.a.map(id=>AB[id]),m.h&&!m.tag?Object.assign({h:1},AB[m.h]):null].filter(Boolean);
const big=shinyH(m),up=big.startsWith('<div');
return `<article class="c">${hd(m,E(tr('bst',m.bst))+dexMark(m))}${up?big:''}<p class="stat">${m.s.map((x,i)=>E(tr('s'+i))+' '+x).join(' · ')}</p><p class="stat">${abl.map(a=>`<b>${E(LA(a.n))}</b>${a.h?E(tr('hidden')):''}: ${E(LAd(a.n,a.d))}`).join('<br>')}</p><p class="stat">${where(m)}${MS[m.k]?'<br>💎 '+E(megaTx(m)):''}${evoTxt(m,ST)?'<br>'+E(evoTxt(m,ST)):''}</p>${up?'':big}${encH(m)}<div class="tb">${opts.map(x=>`<button data-sr="${E(m.k)}|${x[0]}" class="${x[0]==sel?'on':''}">${E(x[1])}</button>`).join('')}<button data-add="${E(m.k)}" data-go="1">${E(tr('teamBtn'))}</button><button data-bxt="${E(m.k)}" class="${BOX.has(m.k)?'on':''}">${E(BOX.has(m.k)?tr('inBox'):tr('toBox'))}</button><button type="button" data-cmp="${E(m.k)}" class="${CMP.includes(m.k)?'on':''}">⚖️ ${E(tr('cmpBtn'))}</button></div>${setH(v)}${tmH(v)}<p class="why">${E(tr('usable',cap))}</p>${explain(v,{cap,egg:$('#eg').checked})}</article>`}
/* the big moving Pokémon with its shiny switch (icons.js); without any pictures a link to PokémonDB's sprites */
function shinyH(m){if(sprHas(m.k))return bigMon(m.k,{a:TC[m.t[0]],b:TC[m.t[1]??m.t[0]],n:LP(m.n)},{sh:E(tr('shS')),bk:E(tr('bmBk')),cr:E(tr('cryA',LP(m.n)))},E(tr('shinyOdds')));
return `<p class="stat">✨ <a href="https://pokemondb.net/sprites/${slug(m)}" target="_blank" rel="noopener">${E(tr('shinyL'))}</a> · ${E(tr('shinyOdds'))}</p>`}
/* Pokédex filter: only Pokémon your save's Pokédex hasn't caught */
let PNC=LS.g('pnc',0);
function pvfR(){const el=$('#pvf');if(!el)return;const C=MONS.length&&dexC();el.innerHTML=C?`<button type="button" data-pnc="1" aria-pressed="${!!PNC}" class="${PNC?'on':''}">🔎 ${E(tr('pNc'))}</button>`:''}
const uncaught=m=>{const C=dexC();return !!C&&!C.has(parseInt(m.k,10))};
/* with the filter on and nothing typed: what you can still catch by now, then how many come later */
function pncList(){const L=MONS.filter(m=>m.k.endsWith('-0')&&uncaught(m)&&m.av>=0),now=L.filter(m=>m.av<=ST).sort((a,b)=>a.av-b.av||a.d-b.d),later=L.length-now.length;
return `<p><b>${E(tr(now.length?'pNcH':'pNcAll',now.length))}</b></p><ul class="pnl">${now.slice(0,80).map(m=>`<li><button type="button" data-pq="${E(LP(m.n))}">${mini(m.k)}${E(LP(m.n))}</button><span class="mu">${where(m)}</span></li>`).join('')}</ul>${now.length>80?`<p class="mu sm">${E(tr('more',now.length-80))}</p>`:''}${later?`<p class="mu sm">${E(tr('pNcL',later))}</p>`:''}`}
function plist(){pvfR();const q=KF($('#q').value.trim());if(q.length<2){$('#list').innerHTML=PNC&&dexC()?pncList():`<p class="mu">${E(tr('q2'))}</p>`;return}
const hit=MONS.filter(m=>(mq(m,q)||m.t.some(x=>KF(TY[x])==q||KF(LT(x))==q)||[...m.a,m.h].some(id=>AB[id]&&(KF(AB[id].n).includes(q)||KF(LA(AB[id].n)).includes(q))))&&!(PNC&&dexC()&&!uncaught(m)));
hit.sort((a,b)=>(mp(b,q)-mp(a,q))||(!!pre(b.n)-!!pre(a.n))||b.bst-a.bst);
if(!hit.length){const fz=fuzzy(q,6);if(fz.length){$('#list').innerHTML=`<p class="mu">${E(tr('dym'))}</p>`+fz.map(pcard).join('');return}}
$('#list').innerHTML=hit.slice(0,15).map(pcard).join('')+(hit.length>15?`<p class="mu">${E(tr('more',hit.length-15))}</p>`:'')||`<p class="mu">${E(tr('noMatch'))}</p>`}
/* compare two Pokémon side by side */
let CMP=[null,null];
const cmpM=k=>k&&BYK.get(k);
/* the set this guide gives a Pokémon right now (the one its card shows) */
const cmpSet=m=>{const p=pre(m.n),sel=SR[m.k]??(p?'p0':'g'+autoRole(m)),cap=capOf(ST),egg=!!($('#eg')||{}).checked;return sel[0]=='p'?presetSet(m,+sel.slice(1),cap,{s:ST,egg}):genSet(m,+sel.slice(1),{cap,egg,s:ST})};
/* one-on-one: both at the level cap with their guide sets, 40 battles with the battle simulator */
const DUEL=new Map();let DUELQ=Promise.resolve();
function cmpDuel(A,B2){const cap=capOf(ST),key=A.k+'|'+B2.k+'|'+cap+'|'+ST+'|'+(SR[A.k]||'')+'|'+(SR[B2.k]||'')+'|'+!!($('#eg')||{}).checked;if(DUEL.has(key))return Promise.resolve(DUEL.get(key));if(!SIMX||!SIMX.duel)return Promise.resolve(null);
 const run=async()=>{if(DUEL.has(key))return DUEL.get(key);try{const sa=cmpSet(A),sb=cmpSet(B2),r=await SIMX.duel(sa,sb,cap,40);r.sa=sa;r.sb=sb;DUEL.set(key,r);return r}catch(e){console.warn('duel',e);return null}};
 const pr=DUELQ.then(run,run);DUELQ=pr.catch(()=>null);return pr}
function duelH(A,B2,r){if(!r)return `<p class="mu sm" id="cmpd">⏳ ${E(tr('cmpDuelRun'))}</p>`;
 const pc=x=>Math.round(x*100),win=r.a>r.b?A:r.b>r.a?B2:null,wn=win===A?r.a:r.b,hp=win===A?r.hpA/Math.max(1,r.a):r.hpB/Math.max(1,r.b),mv=v=>v.mv.map(x=>LM(x.n)).join(', ');
 const bar=`<div class="dbar" role="img" aria-label="${E(tr('cmpDuelBar',LP(A.n),r.a,LP(B2.n),r.b,r.n))}"><i class="da" style="width:${r.a/r.n*100}%"></i><i class="dd" style="width:${r.d/r.n*100}%"></i><i class="db" style="width:${r.b/r.n*100}%"></i></div><div class="dlab sm"><span><i class="dsw da"></i>${E(LP(A.n))} <b>${r.a}</b></span>${r.d?`<span class="mu">${E(tr('cmpDraw',r.d))}</span>`:''}<span><b>${r.b}</b> ${E(LP(B2.n))}<i class="dsw db"></i></span></div>`;
 return `<div class="cmpd" id="cmpd"><p class="sm"><b>⚔️ ${E(tr('cmpDuelH'))}</b> <span class="mu">${E(tr('cmpDuelHow',r.lv,r.n))}</span></p>${bar}<p class="sm">${win?E(tr(wn>=r.n*.8?'cmpDuelBig':'cmpDuelWin',LP(win.n),wn,r.n,pc(hp))):E(tr('cmpDuelEven'))} <span class="mu">${E(tr('cmpDuelT',(r.t/r.n).toFixed(1)))}</span></p><details class="sm"><summary>${E(tr('cmpDuelSets'))}</summary><p>${E(LP(A.n))}: ${E(mv(r.sa))}${r.sa.i?' · @ '+E(LI(r.sa.i)):''}<br>${E(LP(B2.n))}: ${E(mv(r.sb))}${r.sb.i?' · @ '+E(LI(r.sb.i)):''}</p></details></div>`}
function cmpPick(k){if(!CMP[0]||CMP[1]||CMP[0]===k)CMP=[k,null];else CMP[1]=k;cmpR();const el=$('#cmp');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
function cmpSug(){const el=$('#cmpl'),q=KF(($('#cmpq')||{}).value||'');if(!el)return;if(q.length<2){el.innerHTML='';return}
 const hit=MONS.filter(m=>mq(m,q)&&m.k!==CMP[0]).sort((a,b)=>(mp(b,q)-mp(a,q))||b.bst-a.bst).slice(0,6);
 el.innerHTML=hit.length?hit.map(m=>`<button type="button" data-cmpk="${E(m.k)}">${mini(m.k)}${E(LP(m.n))}</button>`).join(''):`<span class="mu sm">${E(tr('noMatch'))}</span>`}
function cmpR(){const el=$('#cmp');if(!el)return;const A=cmpM(CMP[0]),B=cmpM(CMP[1]);
 document.querySelectorAll('[data-cmp]').forEach(b=>b.classList.toggle('on',CMP.includes(b.dataset.cmp)));
 if(!A){el.hidden=true;el.innerHTML='';return}el.hidden=false;
 const head=`<div class="cmph"><b>⚖️ ${E(tr('cmpH'))}</b><span>${B?`<button type="button" data-cmpx="swap" aria-label="${E(tr('cmpSwap'))}">⇄</button>`:''}<button type="button" data-cmpx="close" aria-label="${E(tr('cmpClose'))}">✕</button></span></div>`;
 if(!B){el.innerHTML=head+`<p class="sm">${mini(A.k)} <b>${E(LP(A.n))}</b> — ${E(tr('cmpPick'))}</p><input id="cmpq" type="search" placeholder="${E(tr('cmpPh'))}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><div id="cmpl" class="cmpl"></div>`;return}
 const abl=m=>[...m.a.map(id=>AB[id]),m.h&&!m.tag?Object.assign({h:1},AB[m.h]):null].filter(Boolean).map(a=>E(LA(a.n))+(a.h?' <span class="mu">'+E(tr('hidden'))+'</span>':'')).join('<br>');
 const mx=Math.max(...A.s,...B.s,1),cell=(v,o)=>`<td class="${v>o?'cw':v<o?'cl':''}"><span class="cbv">${v}</span><span class="cbb"><i style="width:${Math.round(v/mx*100)}%"></i></span></td>`;
 const rows=A.s.map((v,i)=>`<tr><th>${E(tr('s'+i))}</th>${cell(v,B.s[i])}${cell(B.s[i],v)}</tr>`).join('')+`<tr class="cbst"><th>${E(tr('cmpBst'))}</th><td class="${A.bst>B.bst?'cw':''}"><b>${A.bst}</b></td><td class="${B.bst>A.bst?'cw':''}"><b>${B.bst}</b></td></tr>`;
 /* how their own types hit each other (best of the attacker's types) */
 const best=(x,y)=>{let r=null;for(const t of x.t){const e=dm(t,y.t);if(!r||e>r[1])r=[t,e]}return r};
 const hit=(x,y)=>{const [t,e]=best(x,y);return `<li>${E(tr(e>=2?'cmpHitS':e===0?'cmpHit0':e<1?'cmpHitW':'cmpHitN',LP(x.n),LT(t),LP(y.n)))}${e!==1&&e!==0?' <b>×'+e+'</b>':''}</li>`};
 const sp=A.s[5]===B.s[5]?tr('cmpTie',A.s[5]):tr('cmpFast',LP(A.s[5]>B.s[5]?A.n:B.n),Math.max(A.s[5],B.s[5]),Math.min(A.s[5],B.s[5]));
 el.innerHTML=head+`<table class="cmpt"><thead><tr><th></th>${[A,B].map(m=>`<th><a class="pic sp" data-pk="${E(m.k)}" href="${G.links.dex}${slug(m)}" target="_blank" rel="noopener">${sprTag(m.k,0,'','',1)}</a><div class="cmpn">${E(LP(m.n))}</div><div>${tb(m.t)}</div><button type="button" class="sm" data-cmpx="${m===A?'a':'b'}">${E(tr('cmpChange'))}</button></th>`).join('')}</tr></thead><tbody>${rows}<tr><th>${E(tr('cmpAb'))}</th><td class="sm">${abl(A)}</td><td class="sm">${abl(B)}</td></tr></tbody></table><ul class="cmpm sm">${hit(A,B)}${hit(B,A)}<li>⚡ ${E(sp)}</li></ul><div class="cmpd" id="cmpb"></div>${duelH(A,B,null)}`;
 cmpDuel(A,B).then(r=>{const d=$('#cmpd');if(d&&CMP[0]===A.k&&CMP[1]===B.k)d.outerHTML=r?duelH(A,B,r):''});cmpBoss(A,B)}
/* which of the two is better for the next boss */
async function cmpBoss(A,B2){const bi=nextBoss(),el=$('#cmpb');if(!el||bi<0||!SIMX||!SIMX.duelVs)return;const vi=BV[bi]||0,off=()=>CMP[0]!==A.k||CMP[1]!==B2.k||$('#cmpb')!==el;await DUELQ;if(off())return;el.innerHTML=`<p class="mu sm">⏳ ${E(tr('cvT',BT(BOSS[bi])))}</p>`;
 try{const R=await SIMX.duelVs(cmpSet(A),cmpSet(B2),bossFoes(bi,vi).filter(f=>f.m),capFor(bi),1,off);if(!off())el.innerHTML=R&&R.length?SIMX.duelVsH(A,B2,R,BT(BOSS[bi]),m=>mini(m.k)):''}catch(e){console.warn(e);el.innerHTML=''}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cmp],[data-cmpk],[data-cmpx]');if(!t)return;e.preventDefault();
 if(t.dataset.cmp){cmpPick(t.dataset.cmp);return}
 if(t.dataset.cmpk){CMP[1]=t.dataset.cmpk;cmpR();return}
 const x=t.dataset.cmpx;if(x==='close')CMP=[null,null];else if(x==='swap')CMP=[CMP[1],CMP[0]];else if(x==='a')CMP=[CMP[1],null];else if(x==='b')CMP=[CMP[0],null];
 cmpR();if(x==='a'||x==='b'){const q=$('#cmpq');if(q)q.focus()}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='cmpq')cmpSug()});
function yoH(f,P){if(!P||!P.length||!f.m)return '';const g=[],r=[];
for(const v of P){let b=null,w=null;for(const x of v.mv){if(!x.c)continue;const e=dm(x.t,f.t,f.ab);if(e>1&&(!b||e>b[1]))b=[x.n,e]}if(b)g.push([v,b]);
for(const id of f.mv){const x=MV[id];if(!x||!x.c)continue;const e=dm(x.t,v.m.t,v.ab.n);if(e>1&&(!w||e>w[1]))w=[x.n,e]}if(w)r.push([v,w])}
const rk=new Set(r.map(x=>x[0]));g.sort((a,b)=>(rk.has(a[0])?1:0)-(rk.has(b[0])?1:0)||b[1][1]-a[1][1]);
const nm=([v,[n,e]])=>`${LP(v.m.n)} (${LM(n)}${e>=4?' ×4':''})`;
return `<div class="yo"><p class="sm">💥 ${g.length?E(tr('yoW',g.map(nm).join(', '))):`<span class="mu">${E(tr('yoN'))}</span>`}</p>${r.length?`<p class="sm">⚠️ ${E(tr('yoR',r.map(nm).join(', ')))}</p>`:''}</div>`}
/* a trainer Pokémon's IVs and EVs, as the game has them */
function foeIvEv(f){if(!f.iv)return '';const u=f.iv.every(x=>x===f.iv[0]),iv=u?String(f.iv[0]):f.iv.join('/'),ev=f.ev&&f.ev.some(Boolean)?f.ev.map((x,i)=>x?x+' '+tr('s'+i):'').filter(Boolean).join(' / '):'';return '<br><span class="mu">'+E(tr('foeIv',iv))+(ev?' · '+E(tr('foeEv',ev)):'')+'</span>'}
/* a trainer Pokémon's IVs, EVs and the stats they give at its level (~: nature unknown, worked out as neutral) */
function foeSt(f){if(!f.m||!f.iv)return '';const ev=f.ev||[0,0,0,0,0,0],st=stats(f.m,f.lv,f.nat,ev,f.iv),N=f.nat&&NATS[f.nat],I=[0,1,2,3,4,5],ap=!f.nat;
return `<table class="fst"><thead><tr><th></th>${I.map(i=>`<th>${E(tr('s'+i))}${N?(N[0]===i?'↑':N[1]===i?'↓':''):''}</th>`).join('')}</tr></thead><tbody>${G.grp?'':`<tr><th>${E(tr('stIV'))}</th>${f.iv.map(x=>`<td>${x}</td>`).join('')}</tr><tr><th>${E(tr('stEV'))}</th>${ev.map(x=>`<td>${x||'·'}</td>`).join('')}</tr>`}<tr class="fsts"><th>${E(tr('stS'))}</th>${st.map((x,i)=>`<td>${ap&&(i||G.grp)?'~':''}${x}</td>`).join('')}</tr></tbody></table>`}
const foeApH=F=>F.some(f=>f.m&&f.iv&&!f.nat)?`<p class="mu sm">${E(tr('fstAp'))}</p>`:'';
function foeH(f,i,a,P){const m=f.m||{n:f.n,d:0,t:[0]};return `<div class="foe">${hd(m,'',f.lv)}<p class="stat">${f.ab==='—'?'':E(LAb(f.ab))}${f.it?' · '+E(LI(f.it)):''}${f.nat?' · '+E(LN(f.nat)):''}${f.m&&f.iv?'':foeIvEv(f)}${f.g?`<br><b>${E(tr('gimFoe',f.g==='d'?'🔴 '+tr('gimD'):f.g==='g'?'🔴 '+tr('gimG'):'💎 '+tr('gimTera',LT(TY.indexOf(f.g)))))}</b>`:''}</p><div class="mv">${f.mv.map(x=>{const mv=MV[x];return `<span><i class="dot" style="background:${mv?TC[mv.t]:'#999'}"></i>${E(mv?LM(mv.n):x)}</span>`}).join('')}</div>${foeSt(f)}${P?yoH(f,P):''}</div>`}
/* MRLN's BB2 Damage Calc can't be opened on a trainer, so say which trainer number to pick there */
const calcH=id=>typeof id==='number'&&G.links.calc?`<p class="sm calc"><a href="${G.links.calc}" target="_blank" rel="noopener">🧮 ${E(tr('calcB'))} ↗</a> <span class="mu">${E(tr('calcT',id))}</span></p>`:'';
const BT0=t=>{const b=BOSS.find(x=>x.title===t);return b?BT(b):t};
/* what a game update changed for a trainer (data: chg): a chip for headers, and the changes for the team shown */
const updL=c=>tr(c.new?'chgN':'chgC',c.v),updChip=c=>c?` <span class="bchip upd" title="${E(updL(c))}">🆕 ${E(updL(c))}</span>`:'';
function updH(c,vi){if(!c)return '';if(c.new)return c.at?`<div class="updd sm"><b>🆕 ${E(updL(c))}</b><br>📍 ${E(LOs(c.at))}</div>`:'';const L=(c.d||[]).filter(e=>e[0]===vi||e[0]===-1);if(!L.length)return '';const by=new Map(),mv=x=>typeof x==='number'?(MV[x]?LM(MV[x].n):'#'+x):LM(String(x));
for(const [,k,lv,f,o,n] of L){const m=BYK.get(k),nm=m?LP(m.n):LP(k),g=by.get(nm)||[];by.set(nm,g);
 if(f==='m'){const z=Math.max(o.length,n.length);for(let i=0;i<z;i++)g.push(o[i]!=null&&n[i]!=null?mv(o[i])+' → '+mv(n[i]):o[i]!=null?'− '+mv(o[i]):'+ '+mv(n[i]))}
 else if(f==='a')g.push(tr('chgAb')+': '+LA(o)+' → '+LA(n));else if(f==='i')g.push(tr('chgIt')+': '+(LI(o)||'—')+' → '+(LI(n)||'—'));else if(f==='n')g.push(tr('chgNa')+': '+LN(o)+' → '+LN(n));else if(f==='s')g.push(tr('chgSet'))}
return `<div class="updd sm"><b>🆕 ${E(tr('chgT',c.v))}</b><ul>${[...by].map(([nm,g])=>`<li><b>${E(nm)}</b>: ${E(g.join(' · '))}</li>`).join('')}</ul></div>`}
function bossInner(bi){const b=BOSS[bi],vi=BV[bi];return `${bi===nextBoss()?rnLimH(bi):''}${b.v.length>1?`<div class="tb">${b.v.map((v,j)=>`<button data-bv="${bi}|${j}" class="${j==vi?'on':''}">${E(vLab(b,j))}</button>`).join('')}</div>`:''}${updH(b.chg,vi)}${stH(bi)}${b.tag?fmtH(b.tag,bossFoes(bi,vi),null,b.src,{bi,vi}):''}${(()=>{const P=MINE?mineSets('party'):[];return (P.length?`<p class="sm mu yot">${E(tr('yoT'))}</p>`:'')+(F=>F.map(f=>foeH(f,0,0,P.length?P:null)).join('')+foeApH(F))(bossFoes(bi,vi))})()}${trBy(b.p)}${calcH(b.v[vi]&&b.v[vi][2])}<button class="on" data-counter="${bi}">${E(tr('counter'))}</button>${bkH(bi)}`}
let HDMIN=LS.g('hdmin',null);if(HDMIN==null)HDMIN=1;/* the start page has its own row for it */
function hdR(){const p=$('.prog'),b=$('#hdc');if(!p||!b||!STG.length)return;p.classList.toggle('min',!!HDMIN);document.body.classList.toggle('hmin',!!HDMIN);b.setAttribute('aria-expanded',HDMIN?'false':'true');
const dif=$('#dif'),dn=dif.options[dif.selectedIndex]?dif.options[dif.selectedIndex].text:'';
b.innerHTML=`<span class="hdt"><b>${typeof RANDO!=='undefined'&&RANDO?`<span title="${E(tr('rdPill'))}">🎲</span> `:''}${E(STG[ST])}</b>${ST<POST?E(tr('capOpt',CAPS[ST])):''}${G.grp?'':' · '+E(dn)}${$('#avf').checked?' · '+E(tr('hdAvf')):''}</span><span class="hde" aria-hidden="true">✏️</span><span class="vh">${E(tr('hdEdit'))}</span>`}
function hdSet(v){HDMIN=v?1:0;LS.s('hdmin',HDMIN);hdR()}
/* ---------- theme ---------- */
let THEME=LS.g('theme','auto'),VTH=THEME==='auto'?document.documentElement.getAttribute('data-theme'):null;
addEventListener('pageshow',e=>{if(e.persisted){THEME=LS.g('theme','auto');thApply()}});
new MutationObserver(()=>{const r=document.documentElement,v=r.getAttribute('data-theme');if(THEME==='auto')VTH=v;else if(v!==THEME){VTH=v;r.setAttribute('data-theme',THEME)}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function thApply(){const r=document.documentElement;if(THEME==='auto'){if(VTH)r.setAttribute('data-theme',VTH);else r.removeAttribute('data-theme')}else r.setAttribute('data-theme',THEME);
const b=$('#thb');if(b){const t=tr({auto:'thAuto',light:'thLight',dark:'thDark'}[THEME]);b.innerHTML=`${{auto:'🌓',light:'☀️',dark:'🌙'}[THEME]} <span>${E(t)}</span>`;b.setAttribute('aria-label',t);b.title=t}}
/* ---------- translation fix mode ---------- */
let FIX=0,FXL=LS.g('fixes',[]),FXT=null,FXP=0;
const LNAME=()=>{const o=$('#lng');return o&&o.options[o.selectedIndex]?o.options[o.selectedIndex].text:LANG};
function fxR(){const bar=$('#fxbar'),fb=$('#fxb');if(fb){fb.setAttribute('aria-label',tr('fxBtn'));fb.title=tr('fxBtn');fb.classList.toggle('on',!!FIX)}document.body.classList.toggle('fixm',!!FIX);if(!bar)return;bar.hidden=!FIX;if(!FIX){$('#fxs').hidden=true;return}
const mine=FXL.filter(f=>f.lang===LANG);
bar.innerHTML=`<p class="sm"><b>${E(tr('fxOn'))}</b></p><div class="tb"><button type="button" data-fx="list">${E(tr('fxList',mine.length))}</button><button type="button" class="on" data-fx="off">${E(tr('fxDone'))}</button></div>${FXP?fxListH(mine):''}`}
function fxListH(mine){if(!mine.length)return `<p class="sm mu">${E(tr('fxNone'))}</p>`;
return `<ol class="fxl">${mine.map(f=>`<li><span class="mu">${E(f.orig)}</span><br>→ <b>${E(f.fix)}</b> <button type="button" class="fxx" data-fxrm="${FXL.indexOf(f)}" aria-label="${E(tr('fxRm'))}">✕</button></li>`).join('')}</ol><div class="tb"><button type="button" class="on" data-fx="copy">${E(tr('fxCopy'))}</button><button type="button" data-fx="clear">${E(tr('fxClear'))}</button></div><textarea id="fxc" class="bta" rows="4" readonly hidden></textarea><p class="sm" id="fxm" role="status"></p>`}
function fxText(){const mine=FXL.filter(f=>f.lang===LANG);return tr('fxHead',LNAME())+'\n'+mine.map((f,i)=>`${i+1}. "${f.orig}" → "${f.fix}"`).join('\n')}
function fxOpen(t){FXT=t;const sh=$('#fxs');sh.hidden=false;sh.innerHTML=`<div class="fxin"><p class="sm mu">${E(tr('fxOrig'))}</p><p class="fxo">${E(t)}</p><label class="sm" for="fxt"><b>${E(tr('fxNew'))}</b></label><textarea id="fxt" class="bta" rows="3"></textarea><div class="tb"><button type="button" class="on" data-fx="save">${E(tr('fxSave'))}</button><button type="button" data-fx="cancel">${E(tr('fxCancel'))}</button></div></div>`;const ta=$('#fxt');ta.value=t;ta.focus()}
async function fxClick(k){
if(k==='on'){FIX=FIX?0:1;FXP=0;GEAR=0;gearR();fxR();return}
if(k==='off'){FIX=0;fxR();return}
if(k==='list'){FXP=FXP?0:1;fxR();return}
if(k==='cancel'){$('#fxs').hidden=true;FXT=null;return}
if(k==='save'){const v=$('#fxt').value.trim();if(FXT&&v&&v!==FXT){FXL.push({lang:LANG,orig:FXT,fix:v,at:Date.now()});LS.s('fixes',FXL)}$('#fxs').hidden=true;FXT=null;fxR();return}
if(k==='clear'){FXL=FXL.filter(f=>f.lang!==LANG);LS.s('fixes',FXL);fxR();return}
if(k==='copy'){const t=fxText(),ta=$('#fxc'),m=$('#fxm');let ok=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);ok=true}}catch(e){}
ta.value=t;if(ok){ta.hidden=true;m.textContent=RPURL?tr('rpCopied')+' '+tr('rpHow'):tr('fxCopied')}else{ta.hidden=false;ta.focus();ta.select();m.textContent=RPURL?tr('rpSel')+' '+tr('rpHow'):tr('fxSel')}if(RPURL&&!m.nextElementSibling){m.insertAdjacentHTML('afterend',`<div class="tb"><a class="rpo" href="${E(RPURL)}" target="_blank" rel="noopener">💬 ${E(tr('rpOpen'))}</a></div>`)}}}
/* ---------- what's new (shown once per update to returning visitors) ---------- */
const WNA=G.news,WNV=WNA[0][0]+(WNA[0][2]||''),WNP={nw10P:()=>[LM('Tailwind')],nw12P:()=>[LM('Earthquake'),LM('Fake Out')]};
function wnR(){const WNG=WNA.map(([d,L,v])=>[d,L.filter(x=>LX.has(LANG,x[1]+'T')),v]).filter(x=>x[1].length);if(!WNG.length)WNG.push(WNA[0]);const sh=$('#wns');if(!sh)return;const dd=v=>{try{return new Date(v+'T12:00:00').toLocaleDateString(LOC(),{day:'numeric',month:'long'})}catch(e){return v}},ds=dd(WNG[0][0]),row=([ic,k,go])=>`<div class="wnr"><span class="wni" aria-hidden="true">${ic}</span><div><b>${E(tr(k+'T'))}</b><br><span class="sm mu">${E(tr(k+'P',...(WNP[k+'P']?WNP[k+'P']():[])))}</span>${go?`<br><button type="button" class="wngo" data-wn="go:${go}">${E(tr('wnwGo'))} ›</button>`:''}</div></div>`;
sh.innerHTML=`<div class="fxin"><div class="rph"><b id="wnh">🆕 ${E(tr('wnwT'))} <span class="mu sm">· ${E(ds)}</span></b><button type="button" class="fxx" data-wn="close" aria-label="${E(tr('rpClose'))}">✕</button></div>${WNG[0][1].map(row).join('')}${WNG.slice(1).map(([v,L])=>`<details class="wnold"><summary class="sm">${E(tr('wnwOld'))} · ${E(dd(v))}</summary>${L.map(row).join('')}</details>`).join('')}<div class="tb"><button type="button" class="on" data-wn="close">${E(tr('wnwOk'))}</button><button type="button" data-wn="fb">📣 ${E(tr('wnwFb'))}</button></div></div>`}
function wnOpen(){GEAR=0;gearR();LS.s('wn',WNV);const p=$('#wnp');if(p)p.hidden=true;const r=$('#rps');if(r)r.hidden=true;const sh=$('#wns');sh.hidden=false;wnR();const b=sh.querySelector('.tb [data-wn=close]');if(b)b.focus({preventScroll:true})}
function wnAuto(){const seen=LS.g('wn','');if(!seen)LS.s('wn',WNV);if(!seen||seen===WNV||navigator.webdriver)return;const p=$('#wnp');if(p)setTimeout(()=>{if(!TOUR)p.hidden=false},900)}
function wnClick(k){const sh=$('#wns');
if(k==='open'){wnOpen();return}
if(k==='x'){LS.s('wn',WNV);$('#wnp').hidden=true;return}
if(k==='close'){sh.hidden=true;return}
if(k==='fb'){sh.hidden=true;RP.k=1;LS.s('rpd',RP);rpOpen();return}
if(k.startsWith('go:')){sh.hidden=true;const g=k.slice(3);
 if(g==='rp'){rpOpen();return}
 if(g==='start'){tab='h';show();window.scrollTo(0,0);return}
 if(g==='gear'){GEAR=1;gearR();window.scrollTo({top:0,behavior:'smooth'});return}
 if(g==='rm'){GEAR=1;gearR();const v=$('#rmv');if(v)setTimeout(()=>v.scrollIntoView({block:'center',behavior:'smooth'}),60);return}
 if(g==='trainers'||g==='areas'||g==='tms'){tab='w';if(WORLDX&&WORLDX.sub)WORLDX.sub(g==='areas'?'a':g==='tms'?'i':'t',g==='tms'?'TM':0);show();window.scrollTo({top:0,behavior:'smooth'});return}
 if(g==='dex'){tab='p';show();plist();const q=$('#q');if(q)q.focus();window.scrollTo({top:0,behavior:'smooth'});return}
 if(g==='world'||g==='sim'||g==='x'){tab=g==='world'?'w':g==='x'?'x':'s';show();window.scrollTo({top:0,behavior:'smooth'});return}
 tab='b';show();bsub(g==='presets'||g==='party'?g:'team');
 const w=g==='why'&&$('#out .whyn');if(w){const O=w.closest('.tmo');if(O)O.open=true;w.open=true;w.scrollIntoView({block:'start',behavior:'smooth'})}else window.scrollTo({top:0,behavior:'smooth'})}}
/* ---------- report / suggest (one button) ---------- */
const RPURL=G.links.report,BUILD=G.build;
let RP=Object.assign({k:0,q:'',t:''},LS.g('rpd',{})),RPICK=0;
const RPK=[['🐞','rpK0','rpH0'],['💡','rpK1','rpH1'],['🎨','rpK2','rpH2'],['🌐','rpK3','']];
function rpSave(){const ta=$('#rpt');if(ta)RP.t=ta.value;LS.s('rpd',RP)}
function rpR(){const sh=$('#rps');if(!sh)return;const k=RP.k,K=RPK[k]||RPK[0];
let h=`<div class="fxin"><div class="rph"><b id="rph">📣 ${E(tr('rpHd'))}</b><button type="button" class="fxx" data-rp="close" aria-label="${E(tr('rpClose'))}">✕</button></div><p class="sm mu">${E(tr('rpP'))}</p><div class="tb rpk">${RPK.map((x,i)=>`<button type="button" data-rp="k${i}" class="${i===k?'on':''}" aria-pressed="${i===k}">${x[0]} ${E(tr(x[1]))}</button>`).join('')}</div>`;
if(k===3)h+=`<p class="sm">${E(tr('rpTrP'))}</p><div class="tb"><button type="button" class="on" data-rp="fix">✏️ ${E(tr('fxBtn'))}</button></div>`;
else h+=`<label class="sm" for="rpt"><b>${E(tr(K[2]))}</b></label><textarea id="rpt" class="bta" rows="4" maxlength="2000"></textarea>`+(RP.q?`<p class="fxo sm">📍 “${E(RP.q)}” <button type="button" class="fxx" data-rp="unq" aria-label="${E(tr('rpUnq'))}">✕</button></p>`:`<div class="tb"><button type="button" data-rp="pick">📍 ${E(tr('rpPick'))}</button></div>`)+`<p class="sm mu">${E(tr('rpCtx'))}</p><div class="tb"><button type="button" class="on" data-rp="copy">📋 ${E(tr('rpCopy'))}</button>${RPURL?`<a class="rpo" href="${E(RPURL)}" target="_blank" rel="noopener">💬 ${E(tr('rpOpen'))}</a>`:''}${RP.t||RP.q?`<button type="button" data-rp="new">${E(tr('rpNew'))}</button>`:''}</div><textarea id="rpc" class="bta" rows="5" readonly hidden></textarea><p class="sm" id="rpm" role="status"></p><p class="sm mu">${E(tr(RPURL?'rpHow':'rpNoUrl'))}</p>`;
sh.innerHTML=h+'</div>';const ta=$('#rpt');if(ta){ta.value=RP.t||'';ta.addEventListener('input',rpSave)}}
function rpOpen(){GEAR=0;gearR();const sh=$('#rps');sh.hidden=false;rpR();const b=sh.querySelector('.rpk .on');if(b)b.focus({preventScroll:true})}
function rpBar(){const bar=$('#fxbar');if(!bar)return;if(RPICK){bar.hidden=false;bar.innerHTML=`<p class="sm"><b>📍 ${E(tr('rpPickOn'))}</b></p><div class="tb"><button type="button" data-rp="pickx">${E(tr('fxCancel'))}</button></div>`}else if(!FIX)bar.hidden=true;else fxR()}
function rpText(){const K=['Wrong info','Idea','Layout','Translation'][RP.k]||'Report',pg=({b:'Team',x:'Bosses',p:'Pokédex',s:'Battle',w:'World'}[tab]||tab)+(tab==='b'&&typeof BSUB!=='undefined'?' › '+BSUB:''),L=[`📣 ${G.grp?G.name:'BB2'} guide · ${K}`,(RP.t||'').trim()];
if(RP.q)L.push(`📍 "${RP.q}"`);L.push('—',`Page: ${pg} · Language: ${LANG} · Progress: ${ST}/9 (Lv cap ${capOf(ST)}) · Screen: ${innerWidth}×${innerHeight}`);
if(LASTT&&LASTT.all&&LASTT.all.length)L.push('Team: '+LASTT.all.map(v=>v.m.n).join(', '));L.push(`Game: ${G.name} v${G.version}${RANDO?' · randomized (seed '+(RANDO.seed||'?')+')':''} · Guide build: ${BUILD}`);return L.filter(x=>x!=='').join('\n')}
async function rpClick(k){const sh=$('#rps');
if(k==='open'){rpOpen();return}
if(k==='close'){rpSave();sh.hidden=true;return}
if(/^k\d$/.test(k)){rpSave();RP.k=+k[1];LS.s('rpd',RP);rpR();const b=sh.querySelector('.rpk .on');if(b)b.focus({preventScroll:true});return}
if(k==='fix'){rpSave();sh.hidden=true;if(!FIX)fxClick('on');return}
if(k==='pick'){rpSave();sh.hidden=true;RPICK=1;document.body.classList.add('fixm');rpBar();return}
if(k==='pickx'){RPICK=0;if(!FIX)document.body.classList.remove('fixm');rpBar();rpOpen();return}
if(k==='unq'){rpSave();RP.q='';LS.s('rpd',RP);rpR();return}
if(k==='new'){RP.t='';RP.q='';LS.s('rpd',RP);rpR();return}
if(k==='copy'){rpSave();const m=$('#rpm'),ta=$('#rpc');if(!(RP.t||'').trim()){m.textContent=tr('rpEmpty');const t=$('#rpt');if(t)t.focus();return}
const t=rpText();let ok=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);ok=true}}catch(e){}
ta.value=t;if(ok){ta.hidden=true;m.textContent=tr('rpCopied')}else{ta.hidden=false;ta.focus();ta.select();m.textContent=tr('rpSel')}}}
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const ws=$('#wns');if(ws&&!ws.hidden){ws.hidden=true;return}const sh=$('#rps');if(sh&&!sh.hidden){rpSave();sh.hidden=true}else if(RPICK)rpClick('pickx')});
document.addEventListener('click',e=>{if(!FIX&&!RPICK)return;const t=e.target;if(!t.closest)return;
if(t.closest('#fxbar,#fxs,#fxb,#rps'))return;
e.preventDefault();e.stopPropagation();
let el=t.closest('li,p,button,label,summary,h1,h2,h3,h4,b,span,small,td,th,a,div');while(el&&el.parentElement&&!(el.innerText||'').trim())el=el.parentElement;
const txt=el?(el.innerText||'').replace(/\s+/g,' ').trim():'';if(!txt)return;if(RPICK){RPICK=0;if(!FIX)document.body.classList.remove('fixm');RP.q=txt.slice(0,300);LS.s('rpd',RP);rpBar();rpOpen();return}fxOpen(txt.slice(0,500))},true);
/* ---------- swipe between tabs ---------- */
const TABS=['b','x','p','s','w'];let SW=null;
function hScroll(el){for(;el&&el!==document.body;el=el.parentElement){const cs=getComputedStyle(el);if((cs.overflowX==='auto'||cs.overflowX==='scroll')&&el.scrollWidth>el.clientWidth+2)return true}return false}
document.addEventListener('touchstart',e=>{SW=null;if(FIX||e.touches.length!==1||window.innerWidth>900)return;const t=e.target;if(t.closest&&t.closest('input,textarea,select,[contenteditable],#fxs'))return;if(hScroll(t))return;const p=e.touches[0];SW={x:p.clientX,y:p.clientY,t:Date.now()}},{passive:true});
document.addEventListener('touchend',e=>{if(!SW)return;const p=e.changedTouches[0],dx=p.clientX-SW.x,dy=p.clientY-SW.y,dt=Date.now()-SW.t;SW=null;
if(dt>700||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.5)return;const i=TABS.indexOf(tab),j=i+(dx<0?1:-1);if(j<0||j>=TABS.length)return;
tab=TABS[j];show();if(tab=='p')plist();const sec=$('#'+{b:'bv',x:'xv',p:'pv',t:'tv',s:'sv'}[tab]);if(sec){sec.classList.remove('swl','swr');void sec.offsetWidth;sec.classList.add(dx<0?'swl':'swr')}
const tb=$('#tmbar');if(tb){const top=tb.getBoundingClientRect().top+window.scrollY-8;if(window.scrollY>top)window.scrollTo(0,top)}},{passive:true});
/* boss list filter: only the bosses not beaten yet (remembered) */
let BNB=LS.g('bnb',0);
function xprog(){const n=BOSS.filter((b,bi)=>BEAT[bi]).length,el=$('#xprog');if(el)el.innerHTML=`<p class="pill">✅ ${E(tr('bkProg',n,BOSS.length))}</p><div class="tb"><button type="button" data-bnb="1" aria-pressed="${!!BNB}" class="${BNB?'on':''}">🔎 ${E(tr('bNotBeat'))}</button></div>`}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bnb]');if(!t)return;BNB=BNB?0:1;LS.s('bnb',BNB);bosses()});
function bkSync(){if(BNB&&$('#xl')&&BOSS.some((b,bi)=>!!BEAT[bi]===!!document.querySelector(`#xl details.boss[data-bi="${bi}"]`))){bosses();return}BOSS.forEach((b,bi)=>{const m=$('#bk'+bi);if(m)m.textContent=BEAT[bi]?'✅ ':'';const c=document.querySelector(`input[data-beat="${bi}"]`);if(c)c.checked=!!BEAT[bi]});xprog()}
/* boss ticks by ROM trainer number, for the World tab's trainer cards */
function beatById(id,v){BOSS.forEach((b,bi)=>{if(b.v.some(x=>x[2]===id)&&!!BEAT[bi]!==!!v)setBeat(bi,v)})}
function bossIds(){const s=new Set();BOSS.forEach(b=>b.v.forEach(x=>{if(x[2])s.add(x[2])}));return s}
function bossBeatIds(){const s=new Set();BOSS.forEach((b,bi)=>{if(BEAT[bi])b.v.forEach(x=>{if(x[2])s.add(x[2])})});return s}
/* the last fight against the boss a stage is named after moves the game on (and unticking it goes back) */
const stgBoss=(bi,b)=>b.st<POST&&b.bn===NEXT[b.st]&&!BOSS.some((x,j)=>j>bi&&x.st===b.st&&x.bn===b.bn);
function setBeat(bi,v){if(v)BEAT[bi]=1;else delete BEAT[bi];LS.s('beat',BEAT);{const b=BOSS[bi];if(b&&stgBoss(bi,b)){if(v&&ST<=b.st)setStage(b.st+1);else if(!v&&ST===b.st+1)setStage(b.st)}}buR();if(v)buChg();bkSync();nxtR()}
function nextBoss(){let i=BOSS.findIndex((b,bi)=>!BEAT[bi]&&b.st>=ST);if(i<0)i=BOSS.findIndex((b,bi)=>!BEAT[bi]);return i}
function bkTeamH(n){return n&&n.team&&n.team.length?`<p class="mu sm"><b>${E(tr('bkTeam'))}</b></p><div class="tb">${n.team.map(k=>{const m=BYK.get(k);return m?`<span class="pill">${n.lk===k?'★ ':''}<i class="dt" style="background:${TC[m.t[0]]}"></i>${E(LP(m.n))}</span>`:''}).join('')}</div>`:''}
function bkH(bi){const n=BNOTE[bi]||{};return `<div class="bk"><label class="chk"><input type="checkbox" data-beat="${bi}"${BEAT[bi]?' checked':''}> ${E(tr('bkBeat'))}</label>
<button data-dg="${bi}">⚠️ ${E(tr('dgBtn'))}</button><div id="dg${bi}"></div>
<label class="mu sm" for="bn${bi}"><b>${E(tr('bkNote'))}</b></label><textarea id="bn${bi}" data-bnote="${bi}" rows="2" placeholder="${E(tr('bkNoteP'))}">${E(n.t||'')}</textarea>
<div id="bkt${bi}">${bkTeamH(n)}</div><div class="tb">${n.team&&n.team.length?`<button data-bkload="${bi}">${E(tr('bkLoad'))}</button>`:''}<button data-bksave="${bi}">📌 ${E(tr('bkSave'))}</button></div></div>`}
function bkSave(bi){let keys=TM.map(x=>x.k),lk=null;if(!keys.length&&MINE)keys=mineSets('party').map(v=>v.m.k);if(!keys.length)return;
if(LASTT&&LASTT.all[LASTT.lead]&&keys.includes(LASTT.all[LASTT.lead].m.k))lk=LASTT.all[LASTT.lead].m.k;else lk=keys[0];
BNOTE[bi]=Object.assign(BNOTE[bi]||{},{team:keys,lk});LS.s('bnote',BNOTE);const el=$('#bi'+bi);if(el)el.innerHTML=bossInner(bi)}
function dgSets(bi){if(MINE){const s=mineSets('party');if(s.length)return{sets:s,src:tr('dgSrcR')}}if(LASTT&&LASTT.all.length)return{sets:LASTT.all,src:tr('dgSrcT',capFor(bi))};return null}
function dangerH(rep,src,FO){if(!rep)return '';const pc=x=>nf(Math.round(x*100))+'%',rg=o=>pc(o.min)+'–'+pc(o.max),nm=r=>LP(r.n);
return `<div class="dg"><p class="mu sm">${E(src)} ${E(tr('dgNote'))}</p>${rep.map((f,j)=>{const W=FO&&FO[j]?foeWarn(FO[j]):[];
const bad=f.rows.filter(r=>r.def&&r.def.max>=1),good=f.rows.filter(r=>r.off&&r.off.max>=1),fast=f.rows.filter(r=>r.fast);
const wd=f.rows.filter(r=>r.def).sort((a,b)=>b.def.max-a.def.max)[0],wo=f.rows.filter(r=>r.off).sort((a,b)=>b.off.max-a.off.max)[0];
const it=(r,o)=>`${nm(r)} (${LM(o.mv)}${o.min<1?', '+tr('dgMaybe'):''})`;
const l1=bad.length?tr('dgKo')+' '+bad.sort((a,b)=>b.def.min-a.def.min).map(r=>it(r,r.def)).join(', '):wd?tr('dgKoN',pc(wd.def.max),nm(wd)):tr('dgKoN','0%','—');
const l2=good.length?tr('dgYou')+' '+good.sort((a,b)=>b.off.min-a.off.min).map(r=>it(r,r.off)).join(', '):wo?tr('dgYouN',rg(wo.off),nm(wo),LM(wo.off.mv)):tr('dgYouN','0%','—','—');
const l3=fast.length?tr('dgFast')+' '+fast.map(nm).join(', '):tr('dgFastN');
return `<div class="dgf"><p><b>${E(LP(f.n))}</b> <span class="mu">${E(tr('srcLv',f.lv))}</span> ${tb(f.t)}</p>${W.length?`<p class="warn">🧭 ${E(W.map(w=>w.t).join(' · '))}</p>`:''}<p class="${bad.length?'bad':''}">💥 ${E(l1)}</p><p class="${good.some(r=>r.off.min>=1)?'good':''}">🎯 ${E(l2)}</p><p>⚡ ${E(l3)}</p></div>`}).join('')}</div>`}
function dgSum(rep){const ko=rep.filter(f=>f.rows.some(r=>r.def&&r.def.max>=1)).length,you=rep.filter(f=>f.rows.some(r=>r.off&&r.off.min>=1)).length;return tr('dgSum',ko,rep.length,you)}
async function dgRun(bi){const el=$('#dg'+bi);if(!el)return;const S=dgSets(bi);if(!S){el.innerHTML=`<p class="mu sm">${E(tr('dgNone'))}</p>`;return}if(!SIMX)return;
el.innerHTML='<p class="mu sm">…</p>';const rep=await SIMX.danger(S.sets,bi,BV[bi]||0,capFor(bi));el.innerHTML=rep?`<p><b>${E(dgSum(rep))}</b></p>${dangerH(rep,S.src,bossFoes(bi,BV[bi]||0).filter(f=>f.m))}`:''}
async function nxtR(){const el=$('#nxt');if(!el||!BOSS.length)return;const tok=++NXT,bi=nextBoss();NXB=bi;NXQ=null;
if(bi<0){el.innerHTML=`<section class="c nx"><p><b>${E(tr('nxAll'))}</b></p></section>`;$('#nxs').innerHTML='';show();return}
const b=BOSS[bi],vi=BV[bi]||0,foes=bossFoes(bi,vi),cap=capFor(bi),ace=Math.max(...foes.map(f=>f.lv));
NXA=ace;if(tab=='h')stR();
$('#nxs').innerHTML=`<button type="button" class="nxs" data-t="x"><span aria-hidden="true">👑</span><span class="nxst"><span class="mu">${E(tr('nxL'))}:</span> <b>${E(BT(b))}</b> <span class="mu">· ${E(tr('srcLv',ace))}</span></span><span aria-hidden="true">›</span></button>`;
el.innerHTML=`<details class="c nx"${LS.g('nxo',1)?' open':''}><summary>${trPicH(b.p,'trn')}<span class="mu sm">${E(tr('nxL'))}</span><br><b>${E(BT(b))}</b> <span class="mu sm">${E(tr('nxSub',ace,cap))}</span>${bLocH(b,bi)}</summary>
<div class="tb">${foes.map(f=>`<span class="pill"><i class="dt" style="background:${f.m?TC[f.m.t[0]]:'#999'}"></i>${E(f.m?LP(f.m.n):f.n)} · ${E(String(f.lv))}</span>`).join('')}</div>
${STARTER==null?stH(bi):''}${wTeamH(foes)}<div id="nxq">${BOX.size?'':`<p class="mu sm">${E(tr('nxNoBox'))}</p>`}</div><div id="nxl"></div><div id="nxd"></div><div id="nxc"></div>${bkTeamH(BNOTE[bi])}
<div class="tb"><button class="on" data-nx="practice">⚔️ ${E(tr('nxPr'))}</button>${BOX.size>=3?`<button data-nx="opt">🏆 ${E(tr('nxOpt'))}</button>`:''}<button data-counter="${bi}">🧩 ${E(tr('nxBuild'))}</button><button data-nx="beat">✅ ${E(tr('nxBeat'))}</button></div></details>`;
show();if(!SIMX)return;
let qsets=null;try{if(moBox()){const pool=boxPool(bi,!!MINE);const q=pool.length?await SIMX.quick(pool,bi,vi,cap):null;if(tok!==NXT)return;
if(q&&q.sets.length){qsets=q.sets;NXQ={bi,keys:q.sets.map(v=>v.m.k)};$('#nxq').innerHTML=`<p class="mu sm"><b>${E(tr('nxQ'))}</b></p><div class="tb">${q.sets.map((v,i)=>`<span class="pill">${i===q.lead?'★ ':''}<i class="dt" style="background:${TC[v.m.t[0]]}"></i>${E(LP(v.m.n))}${v.real?' · '+E(String(v.lv)):''}</span>`).join('')}</div><div class="tb"><button data-nx="qload">${E(tr('nxQLoad'))}</button></div>`;NXQ.keys=[q.sets[q.lead].m.k,...q.sets.filter((v,i)=>i!==q.lead).map(v=>v.m.k)]}}
const S=dgSets(bi);if(S){const rep=await SIMX.danger(S.sets,bi,vi,cap);if(tok!==NXT)return;if(rep)$('#nxd').innerHTML=`<p>⚠️ ${E(dgSum(rep))}</p><details class="dgd"><summary>${E(tr('dgBtn'))}</summary>${dangerH(rep,S.src,foes.filter(f=>f.m))}</details>`}
const mp=MINE?mineSets('party'):[],src=mp.length>1?{sets:mp,k:'nxLP'}:qsets&&qsets.length>1?{sets:qsets,k:'nxLQ'}:LASTT&&LASTT.all.length>1?{sets:LASTT.all,k:'nxLT'}:null;
if(src&&SIMX.leadFor){const key=bi+'|'+vi+'|'+src.sets.map(v=>v.m.k+':'+(v.lv||'')).join(',');let info=NXL&&NXL.key===key?NXL.info:null;
if(!info){$('#nxl').innerHTML=`<p class="sm mu">${E(tr('ldsCalc'))}</p>`;info=await SIMX.leadFor(src.sets,bi,vi);if(tok!==NXT)return;if(info)NXL={key,info}}
$('#nxl').innerHTML=info?nxLeadH(info,src):''}
const team=mp.length?mp:LASTT&&LASTT.all.length?LASTT.all:TM.length?TM.map(x=>BYK.get(x.k)).filter(Boolean).map(m=>{const v=genSet(m,autoRole(m),{cap,egg:$('#eg').checked,foes:foes.filter(f=>f.m),s:ST});v.lv=cap;return v}):null;
if(team&&team.length&&SIMX.scores){const own=new Set([...BOX].map(k=>BYK.get(k)).filter(Boolean).map(m=>m.d).concat(team.map(v=>v.m.d)).concat(MINE?(MINE.box||[]).map(c=>{const m=BYK.get(c.k);return m?m.d:0}):[]));
const key=[bi,vi,ST,RNS.ty,$('#lg').checked,$('#eg').checked,team.map(v=>v.m.k+':'+(v.lv||'')).join(','),[...own].sort().join('.')].join('|');let C=NXC&&NXC.key===key?NXC.res:null;
if(!C){$('#nxc').innerHTML='';const nM=RNS.nz&&WORLDX&&WORLDX.data?rnMap():null,nF=nM&&rnFam();C=await catchPlan(bi,vi,cap,foes,team,own,nM?m=>!nF.has(famK(m.k))&&!!rnWhere(m.k,nM):null);if(tok!==NXT)return;NXC={key,res:C}}$('#nxc').innerHTML=catchH(C)}}catch(e){console.error(e)}}
function nxLeadH(L,src){const v=src.sets[L.k];if(!v)return '';const fo=LP(L.foe),pc=x=>Math.round(x*100)+'%',parts=[L.wins?tr('ldsWr',L.wins,L.n):tr('ldsLow',L.n)];
if(L.o&&L.o.min>=1)parts.push(tr('ldsHitKO',fo,LM(L.o.mv)));else if(L.o&&L.o.max>0)parts.push(tr('ldsHit',fo,pc(L.o.min)===pc(Math.min(1,L.o.max))?pc(L.o.min):pc(L.o.min)+'–'+pc(Math.min(1,L.o.max)),LM(L.o.mv)));
parts.push(L.fast?tr('ldsFast',fo):tr('ldsSlow',fo));
return `<p class="sm nxlead"><b>★ ${E(tr('ldsT',LP(v.m.n)))}</b>${E(tr(src.k))} ${E(parts.join(' '))}</p>`}
/* the boss's team as small pictures in its header (only with pictures) */
function bStrip(bi){if(!picSrc())return '';const b=BOSS[bi],v=b&&b.v[BV[bi]||0];return v?`<span class="bstrip" id="bst${bi}">${v[1].map((p,j)=>{const m=BYK.get(p[0]);return `<span class="bj" role="button" tabindex="0" data-bj="${bi}|${j}" aria-label="${E(tr('bjA',m?LP(m.n):p[1]))}">${mini(p[0])}</span>`}).join('')}</span>`:''}
/* where a boss is: tap to open that area in World */
const bLocH=(b,bi)=>b&&b.w?`<br><span class="bloc sm" data-bloc="${E(b.w)}" data-bbi="${bi}" role="link" tabindex="0" aria-label="${E(tr('bLocA',LL(b.w),tr('navW')))}">📍 ${E(LL(b.w))}</span>`:'';
function bLoc(t){const n=t.dataset.bloc,b=BOSS[+t.dataset.bbi];if(!n||!WORLDX||!WORLDX.area)return;WORLDX.area(n,b?b.v.map(x=>x[2]):null);tab='w';show();window.scrollTo(0,0)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bloc]');if(!t)return;e.preventDefault();e.stopPropagation();bLoc(t)},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target.closest&&e.target.closest('[data-bloc]');if(!t)return;e.preventDefault();bLoc(t)},true);
/* tap a picture in a boss header: open the boss and go to that Pokémon's card */
function bJump(t){const [bi,j]=t.dataset.bj.split('|').map(Number),d=document.querySelector(`#xl details.boss[data-bi="${bi}"]`);if(!d)return;const go=()=>{const f=document.querySelectorAll('#bi'+bi+' .foe')[j];if(!f)return;f.scrollIntoView({block:'center',behavior:'smooth'});f.classList.remove('hit');void f.offsetWidth;f.classList.add('hit')};if(d.open)go();else{d.open=true;setTimeout(go,80)}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bj]');if(!t)return;e.preventDefault();bJump(t)},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target.closest&&e.target.closest('[data-bj]');if(!t)return;e.preventDefault();bJump(t)},true);
/* trainer pictures: only the file name is stored; the picture comes from the hack's own documentation site */
/* main games: 's:name,name2' = pictures from Pokémon Showdown's collection (../trainers.js), used unedited, the artist is named (trBy) */
/* the pictures are 80 x 80 with much empty space: only the part with the figure is shown, every figure at the same height (--H, tools/main/page.js) */
const trFig=n=>{const [x,y,w,h]=MGT.b[n].split(',').map(Number),f=Math.min(1,1.1*h/w)/h,c=v=>`calc(var(--H)*${(v*f).toFixed(3)})`;return `<i class="trf" style="width:${c(w)};height:${c(h)}"><img class="trp" src="${MGT.u}${n}.png" alt="" loading="lazy" decoding="async" style="width:${c(80)};height:${c(80)};left:${c(-x)};top:${c(-y)}" onerror="this.parentNode.remove()"></i>`};
const trPicH=(p,cls)=>p&&p.startsWith('s:')?`<span class="trs${cls?' s-'+cls:''}">${p.slice(2).split(',').slice(0,cls?1:3).map(trFig).join('')}</span>`:p&&/^[0-9a-f]{16}$/.test(p)?`<img class="trp${cls?' '+cls:''}" src="${G.trPics}${p}.png" alt="" loading="lazy" decoding="async" onerror="trPicErr(this)">`:'';
const trBy=p=>{if(!p||!p.startsWith('s:'))return'';const L=[...new Set(p.slice(2).split(',').map(n=>MGT.n[MGT.a[n]]).filter(Boolean))];return L.length?`<p class="mu sm">${E(tr('trBy',L.join(', ')))}</p>`:''};
function trPicErr(img){if(!img.dataset.f&&G.trPicsAlt){img.dataset.f=1;img.src=img.src.replace(G.trPics,G.trPicsAlt)}else img.remove()}
function bosses(){let last=-1,h='';BOSS.forEach((b,bi)=>{if(BNB&&BEAT[bi])return;if(b.st!==last){last=b.st;h+=`<h2 class="gh">${E(b.st<POST?tr('gBefore',LTN(NEXT[b.st]),CAPS[b.st]):tr('gAfter'))}</h2>`}const ace=Math.max(...b.v[BV[bi]][1].map(lvA));h+=`<details class="c boss" data-bi="${bi}"><summary>${trPicH(b.p)}<span class="bsx"><b><span class="bkm" id="bk${bi}">${BEAT[bi]?'✅ ':''}</span>${E(BT(b))}</b>${updChip(b.chg)}<br><span class="mu">${E(tr('bSum',b.cap?capL(b.cap):tr('story'),ace))}</span>${bLocH(b,bi)}${bStrip(bi)}</span></summary><div class="bi" id="bi${bi}"></div></details>`});$('#xl').innerHTML=h||(BNB?`<p class="mu">🎉 ${E(tr('bAllBeat'))}</p>`:'');xprog()}
function tgtOpts(){let h=`<option value="">${E(tr('noBoss'))}</option>`,last=-1;BOSS.forEach((b,bi)=>{if(b.st!==last){if(last>-1)h+='</optgroup>';last=b.st;h+=`<optgroup label="${E(b.st<POST?tr('gBeforeS',LTN(NEXT[b.st])):tr('gAfter'))}">`}h+=`<option value="${bi}">${E(tr('tOpt',BT(b),Math.max(...b.v[BV[bi]][1].map(lvA))))}</option>`});$('#tgt').innerHTML=h+'</optgroup>'}
function tgv(){const v=$('#tgt').value;if(v===''){$('#tgv').innerHTML='';return}const b=BOSS[+v];$('#tgv').innerHTML=(b.v.length>1?b.v.map((x,j)=>`<button data-tv="${v}|${j}" class="${j==BV[+v]?'on':''}">${E(vLab(b,j))}</button>`).join(''):'')+stH(+v)}
function capline(){$('#capline').textContent=ST<POST?tr('capT',CAPS[ST],LTN(NEXT[ST])):tr('capNo')}
function tmbarR(){const el=$('#tmbar');if(!el)return;if(!TM.length||tab=='b'||tab=='h'){el.hidden=true;return}el.hidden=false;el.innerHTML=`<button class="tmb" data-t="b" aria-label="${E(tr('tmGo'))}"><b>${TM.length}/6</b>${TM.map(x=>{const m=BYK.get(x.k);return m?`<span class="tmc"><i style="background:${TC[m.t[0]]}"></i>${E(LP(m.n))}</span>`:''}).join('')}<span class="tmx">→</span></button>`}
/* ---------- Team Builder sub-tabs ---------- */
let BSUB=LS.g('bsub','team');
function bsub(k){if(!['team','party','box','presets','shop'].includes(k))k='team';if(k==='party'&&!MINE){const sv=$('#sav');if(sv)sv.open=true}BSUB=k;LS.s('bsub',k);if(k==='box')rnR();document.querySelectorAll('#bv [data-bp]').forEach(e=>e.hidden=e.dataset.bp!==k);document.querySelectorAll('#bv [data-bs]').forEach(b=>{const on=b.dataset.bs===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');if(on&&b.parentElement.scrollWidth>b.parentElement.clientWidth){const P=b.parentElement;P.scrollLeft=Math.max(0,b.offsetLeft-(P.clientWidth-b.offsetWidth)/2)}})}
function bsCnt(){const b=$('#bsbn');if(b)b.textContent=BOX.size?String(BOX.size):'';const s=$('#bssn');if(s){const a=[...document.querySelectorAll('#shopv input[data-shop]')],n=a.filter(x=>!x.checked).length;s.textContent=a.length?String(n):''}}
/* ---------- settings sheet ---------- */
const WIDE=window.matchMedia('(min-width:1000px)');try{WIDE.addEventListener('change',()=>show())}catch(e){}
let GEAR=0;function gsvR(){const x=$('#svx');if(x)x.hidden=!MINE;const el=$('#gsvs');if(el)el.textContent=MINE?tr('mySub',MINE.name||'—',new Date(MINE.at).toLocaleDateString(LOC(),{day:'numeric',month:'short',year:'numeric'})).replace(/^\p{Ll}/u,c=>c.toUpperCase()):tr('gsvNone')}
/* remove the save from this browser (like the pictures): party, boxes, bag and trainer card go, and the progress and beaten bosses with them */
function svOff(){const had=!!MINE;try{localStorage.removeItem(G.storage+'mine');localStorage.removeItem(G.storage+'dfo')}catch(e){}MINE=null;SVR=null;
 setStage(0);BEAT={};LS.s('beat',BEAT);try{svRen();mineR();bkSync();nxtR()}catch(e){console.warn(e)}gsvR();if(SIMX)SIMX.render();if(WORLDX&&tab==='w')WORLDX.render();
 const m=$('#svxm');if(m)m.textContent=had?tr('svGone2'):''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#svx');if(b)svOff()});
function gearR(){gsvR();if(GEAR)offR();const sh=$('#gsheet'),b=$('#gear');if(!sh||!b)return;sh.hidden=!GEAR;b.setAttribute('aria-expanded',GEAR?'true':'false');b.classList.toggle('on',!!GEAR)}
/* the World tab is drawn when you switch to it (and by the code that changes its data), not on every show() */
let WTAB='';
/* World holds the bosses, trainers and places, and the Pokédex: a row on top switches between them, the tab opens the last one */
const GRP=['x','w','p'];
function nsubR(){const el=$('#nsub');if(!el)return;const on=GRP.includes(tab);el.hidden=!on;if(!on)return;LS.s('gtab',tab);el.innerHTML=[['x','👑','navX'],['w','🗺️','lkMap'],['p','📖','navP']].map(([k,ic,l])=>`<button type="button" data-t="${k}">${ic} ${E(tr(l))}</button>`).join('')}
/* one tap: a team for the next boss. From your box if you have one, else the team tested against this boss, else the guide picks */
async function nbTeam(b){const bi=nextBoss();if(bi<0||b.disabled)return;let keys=null,x=null;const vi=BV[bi]||0;
if(moBox()&&SIMX){if(NXQ&&NXQ.bi===bi)keys=NXQ.keys;else{b.disabled=true;const i=b.querySelector('i');if(i)i.textContent='⏳';try{const p=boxPool(bi,!!MINE),q=p.length?await SIMX.quick(p,bi,vi,capFor(bi)):null;if(q&&q.sets.length)keys=[q.sets[q.lead],...q.sets.filter((v,j)=>j!==q.lead)].map(v=>v.m.k)}catch(e){console.warn(e)}b.disabled=false;if(i)i.textContent='▶'}}
if(!keys&&SIMX){let t=SIMX.testedFor(bi,vi);/* built live (main games, mono-type runs) and not ready yet: the same search without its test battles */if(!t&&(G.grp||moOn())){b.disabled=true;const i=b.querySelector('i');if(i)i.textContent='⏳';try{t=await SIMX.quick(availPool(bi),bi,vi,capFor(bi))}catch(e){console.warn(e)}b.disabled=false;if(i)i.textContent='▶'}if(t&&t.sets&&t.sets.length){keys=t.sets.map(v=>v.m.k);x={sets:t.sets,lead:t.lead,vi}}}
if(tab!=='b'){tab='b';show()}
bsub('team');loadTM(keys||[],bi,x)}
/* start page: what do you want to do? Shared look: look.css */
let NXA=0;
/* "My team" on the start page and on the home menu's Continue bar: the team in the builder, else the party of your save, else the last team you built. Pictures from picURLs (webpics.js), coloured badges without any */
function stTeam(){let K=mpKeys(),w='team';if(!K.length){K=mineSets('party').map(v=>v.m.k);w='party'}if(!K.length&&!BUILT){const h=LS.g('thist',[])[0];K=h?h.ks.map(e=>e.k):[];w='last'}
return{w,ks:K,T:[...new Set(K)].map(k=>BYK.get(k)).filter(Boolean).slice(0,6).map(m=>({u:picURLs(m.k,w!=='last'&&mySh(m.k)),s:w!=='last'&&mySh(m.k)?1:0,n:LP((BASE.get(m.d)||m).n),a:TC[m.t[0]],b:TC[m.t[1]??m.t[0]]}))}}
function stKeep(){if(BOSS.length)try{teamKeep(G.id,stTeam().T)}catch(e){console.warn(e)}}
addEventListener('pagehide',stKeep);document.addEventListener('visibilitychange',()=>{if(document.hidden)stKeep()});
function stR(){const el=$('#hv');if(!el||!BOSS.length)return;const tm=stTeam();stKeep();const bi=nextBoss(),b=BOSS[bi],R=MINE,on=!!(SIMX&&SIMX.live);
const big=(at,e,a,s,c)=>`<button type="button" class="lkb ${c||''}" ${at}><em aria-hidden="true">${e}</em><span><b>${E(tr(a))}</b><small>${E(s)}</small></span></button>`,sm=(at,e,a,s)=>`<button type="button" class="lks" ${at}><em aria-hidden="true">${e}</em><span>${E(tr(a))}${s?`<small>${E(s)}</small>`:''}</span></button>`,row=(at,e,a,s)=>`<button type="button" class="lkr" ${at}><em aria-hidden="true">${e}</em><span>${E(a)}<small>${E(s)}</small></span></button>`;
el.innerHTML=`${G.grp?`<p class="mgn"><a href="../">🎮 ${E(tr('mgList'))}</a><b>${E(G.name)}</b></p>`:''}<h1 class="lkh">${E(tr('lkQ'))}</h1>${window.ASK?ASK.bar():''}${on?`<button type="button" class="lkc" data-t="s"><span><b>⚔️ ${E(tr('lkCont'))}</b></span><i aria-hidden="true">▶</i></button>`:''}<div class="lkg">${big('data-t="x"','👑','lkBoss',b?BT(b)+(NXA?' · '+tr('srcLv',NXA):''):tr('nxAll'))}${big('data-stgo="team"','🧩','lkBossT',tr('lkBossTP'),'two')}</div>${b?`<button type="button" class="lkc nbt" data-stgo="next">${trPicH(b.p,'nbp')}<span><b>✨ ${E(tr('lkNbT'))}</b><small>${E(BT(b))}</small></span><i aria-hidden="true">▶</i></button>`:''}
${teamRow(tm.T,tr('lkMy'),tm.w==='party'?tr('bsP'):tr('lkMyN',tm.T.length),`data-stgo="${tm.w}"`)}
<div class="lkg">${sm('data-t="s"','⚔️','lkBat')}${sm('data-stgo="box"','📍','rnT',[RS.L.length>1?rsName(rsCur()):'',moN(),BOX.size?tr('rnMyN',BOX.size):''].filter(Boolean).join(' · '))}${sm('data-t="p"','📖','navP')}${sm('data-t="w"','🗺️','lkMap')}</div>${G.no&&G.no.sim?`<p class="mu sm nsn">${E(tr('mgNoSim'))}</p>`:''}
<div class="lkt"><h2>${E(tr('lkToday'))}</h2>${row('data-stgo="where"','🎖️',tr('where'),STG[ST]+(ST<POST?(rnLim()?' · ⛔ ':' · ')+tr('capOpt',CAPS[ST]).replace(/^[\s·・]+/,''):''))}${RNC&&RNC.res&&RNC.res.R.length?row('data-stgo="box"','🎯',tr('rnNext'),RNC.res.R.map(x=>LP(BYK.get(x.w.x.k).n)+' ('+LL(x.w.a.n)+')').join(', ')):''}${R?row('data-stgo="party"','📂',tr('lkSavR'),R.name?tr('svOf',R.name,R.hours?R.hours[0]:'?',R.hours?R.hours[1]:'?',R.badges==null?'?':R.badges):tr('svT')):G.grp?'':row('data-svgo="1"','📂',tr('lkSav'),tr('lkSavP'))}${row('data-wn="open"','📰',tr('lkNews'),tr(WNA[0][1][0][1]+'T'))}</div>${offBox()}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-stgo]');if(!b)return;const k=b.dataset.stgo;if(k==='where'){hdSet(0);window.scrollTo({top:0,behavior:'smooth'});return}if(k==='next'){nbTeam(b);return}tab='b';show();if(k==='last'){bsub('team');thLoad(0)}else bsub(k);window.scrollTo(0,0)});
function show(){SEEN(G.id,tab);if(tab=='t'){tab='b';bsub('presets')}['h','b','x','p','s','w'].forEach(k=>$('#'+{h:'hv',b:'bv',x:'xv',p:'pv',s:'sv',w:'wv'}[k]).hidden=tab!=k);if(tab=='h')stR();nsubR();if(tab=='w'&&WORLDX&&WTAB!=='w')WORLDX.render();WTAB=tab=='w'&&!WORLDX?'':tab;if(tab=='x')document.querySelectorAll('#xl details.boss[open]').forEach(d=>{const el=$('#bi'+d.dataset.bi);if(el)el.innerHTML=bossInner(+d.dataset.bi)});tmbarR();{const n=$('#nxt'),w=WIDE.matches;if(n)n.hidden=!(tab=='x'||(tab=='b'&&w))||!n.innerHTML;document.body.classList.toggle('rail',!!(n&&!n.hidden));const ns=$('#nxs');if(ns)ns.hidden=!(tab=='b'&&!w)||!ns.innerHTML}buHint();bkFixR();if(tab=='s'&&SIMX)SIMX.render();document.querySelectorAll('[data-t]').forEach(b=>{if(!b.closest('#hv'))b.classList.toggle('on',b.dataset.t==tab||b.dataset.t=='g'&&GRP.includes(tab))})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.t){if(d.t!=tab&&b.closest('#nav,#hv,#nsub'))window.scrollTo(0,0);tab=d.t=='g'?LS.g('gtab','x'):d.t;show();if(tab=='p')plist();if(b.classList.contains('tmb'))bsub('team')}
else if(d.pnc){PNC=PNC?0:1;LS.s('pnc',PNC);plist()}
else if(d.pq!=null){const q=$('#q');q.value=d.pq;plist();window.scrollTo({top:0,behavior:'smooth'})}
else if(d.svgo){if(tab!='b'){tab='b';show()}bsub('party');const sv=$('#sav');if(sv){sv.open=true;sv.scrollIntoView({block:'start',behavior:'smooth'})}}
else if(d.bs){bsub(d.bs);window.scrollTo(0,Math.min(window.scrollY,$('#bv').offsetTop))}
else if(b.id==='gear'){GEAR=GEAR?0:1;gearR();if(GEAR)buR()}
else if(b.id==='gdone'){GEAR=0;gearR()}
else if(d.buh){if(d.buh==='no'){LS.s('buHide',Date.now());buHint()}else{GEAR=1;gearR();const k=$('#bak');k.open=true;buR();k.scrollIntoView({block:'start',behavior:'smooth'})}}
else if(d.add!=null){add(d.add);$('#bn').value='';$('#sg').innerHTML='';if(d.go){tab='b';show();scrollTo(0,0)}}
else if(d.rm!=null){const k=TM[+d.rm]&&TM[+d.rm].k,j=LASTT&&$('#out [data-trm]')?LASTT.all.findIndex(v=>v.m.k===k):-1;if(j>=0)teamRemove(j);else{TM.splice(+d.rm,1);slots()}}
else if(d.fill)fillTeam(0,d.fill==='now'?{now:1}:{});
else if(d.tcd!=null){const c=b.closest('.tcard'),k=d.tcd,on=!TCO.has(k);on?TCO.add(k):TCO.delete(k);c.classList.toggle('open',on);b.setAttribute('aria-expanded',on)}
else if(d.trm!=null)teamRemove(+d.trm);
else if(d.mgvt){const box=b.closest('.my,article');if(box){box.querySelectorAll('[data-mgv]').forEach(x=>{if(x.closest('.my,article')===box)x.hidden=x.dataset.mgv!==d.mgvt});box.querySelectorAll('[data-mgvt]').forEach(x=>{const on=x.dataset.mgvt===d.mgvt;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))})}return}if(d.myform){const [a,b]=d.myform.split('|');myForm(a,b);return}if(d.mgsw){const [i,k]=d.mgsw.split('|');teamForm(+i,k);return}if(d.tlk!=null){const v=LASTT&&LASTT.all[+d.tlk];if(v){LOCKS.has(v.m.k)?LOCKS.delete(v.m.k):LOCKS.add(v.m.k);const y=window.scrollY;fillTeam(1,{keep:1,swap:1,...curTM()});window.scrollTo(0,y)}}
else if(d.regen)teamRegen();
else if(d.swap){const [i,k]=d.swap.split('|');teamSwap(+i,k)} else if(d.abw!=null){const n=b.closest('div').querySelector('.abwn');if(n){n.hidden=!n.hidden;b.setAttribute('aria-expanded',String(!n.hidden))}}
else if(d.thload!=null)thLoad(+d.thload);
else if(d.myt!=null)mytDo(d.myt,b);
else if(d.sr){const [k,v]=d.sr.split('|');SR[k]=v;plist()}
else if(d.bv){const [bi,j]=d.bv.split('|').map(Number);BV[bi]=j;$('#bi'+bi).innerHTML=bossInner(bi);{const s=$('#bst'+bi);if(s)s.outerHTML=bStrip(bi)}tgv()}
else if(d.stp!=null){setStarter(+d.stp,'user')}
else if(d.tv){const [bi,j]=d.tv.split('|').map(Number);BV[bi]=j;tgv()}
else if(d.counter!=null){$('#tgt').value=d.counter;tgv();tab='b';show();fillTeam()}
else if(d.svp!=null&&SVR){const x=SVR.party[+d.svp];if(x)x.on=!x.on;svRen();return}
if(d.svb!=null&&SVR){const x=SVR.box[+d.svb];if(x)x.on=!x.on;svRen();return}
if(d.bkfix){if(d.bkfix==='yes'){BOSS.forEach((b,bi)=>{if(BEAT[bi]&&!isGym(b))delete BEAT[bi]});LS.s('beat',BEAT);bkSync();nxtR()}LS.s('bkfix',1);bkFixR();return}
if(d.th){THEME={auto:'light',light:'dark',dark:'auto'}[THEME]||'auto';LS.s('theme',THEME);thApply();return}
if(d.ldt){ldRun(d.ldt);return}if(d.fmtb){fmtSet(d.fmtb,'');if(BSUB==='presets')presets();return}if(d.ptf){fmtSet(d.ptf,'');presets();return}if(d.wn){wnClick(d.wn);return}if(d.rp){rpClick(d.rp);return}if(d.fx){fxClick(d.fx);return}if(d.fxrm!=null){FXL.splice(+d.fxrm,1);LS.s('fixes',FXL);fxR();return}
if(d.bu){buClick(d.bu);return}
if(b.id==='hdc'){hdSet(HDMIN?0:1);return}if(b.id==='hdd'){hdSet(1);window.scrollTo(0,0);return}
if(d.nx){const bi=NXB;if(bi<0)return;if(d.nx==='beat'){setBeat(bi,1);return}if(d.nx==='qload'&&NXQ){loadTM(NXQ.keys,NXQ.bi);return}tab='s';show();window.scrollTo(0,0);if(SIMX)SIMX.focus(bi,BV[bi]||0,d.nx==='opt');return}
if(d.dg!=null){dgRun(+d.dg);return}
if(d.bkload!=null){const n=BNOTE[+d.bkload];if(n&&n.team){const k=n.lk&&n.team.includes(n.lk)?[n.lk,...n.team.filter(x=>x!==n.lk)]:n.team;loadTM(k,+d.bkload)}return}
if(d.bksave!=null){bkSave(+d.bksave);nxtR();return}
if(d.mybattle){tab='s';if(SIMX)SIMX.useReal();show();window.scrollTo(0,0);return}
if(d.myx){myToggle(d.myx);return}
if(d.myuse){myUse();return}if(d.mygo){bsub('team');$('#out').scrollIntoView({behavior:'smooth',block:'start'});return}
if(d.myforget){svOff();return}
if(d.svall&&SVR){let n=0;for(const x of SVR.party.concat(SVR.box))if(x.on&&!BOX.has(x.m.k)){BOX.add(x.m.k);n++}boxSave();boxR();SVR.msg=tr('svAddedAll',n);svRen();return}
if(d.svteam&&SVR){const ks=[];for(const x of SVR.party)if(x.on&&!ks.includes(x.m.k)&&ks.length<6)ks.push(x.m.k);TM.length=0;const RP=MINE?mineSets('party'):[];ks.forEach(k=>{const r=RP.find(v=>v.m.k===k);TM.push({k,r:r?'g'+realRole(r):'a'})});slots();SVR.msg=tr('svTeamSet');svRen();fillTeam(0);return}
if(d.shx!=null&&SHR&&SHR.list){const x=SHR.list[+d.shx];if(x)x.on=!x.on;shotR();return}
if(d.shstop){if(SHC)SHC.abort();return}
if(d.shbox&&SHR&&SHR.list){const sel=SHR.list.filter(x=>x.on);let n=0;for(const x of sel)if(!BOX.has(x.m.k)){BOX.add(x.m.k);n++}boxSave();boxR();SHR.msg=tr('scAddedBox',n);shotR();return}
if(d.shteam&&SHR&&SHR.list){const sel=SHR.list.filter(x=>x.on);let n=0,left=0;for(const x of sel){if(TM.some(y=>y.k==x.m.k))continue;if(TM.length<6){add(x.m.k);n++}else left++}SHR.msg=tr('scAddedTeam',n)+(left?' '+tr('scTeamFull',left):'');shotR();return}
if(d.bximp){const r=impNames($('#bxp').value);$('#bxr').textContent=[r.got.length?tr('impOk',r.got.length,r.got.join(', ')):tr('impNone'),r.have.length?tr('impHave',r.have.join(', ')):'',r.bad.length?tr('impBad',r.bad.join(', ')):''].filter(Boolean).join(' ');if(!r.bad.length)$('#bxp').value='';return}
if(d.bxadd){BOX.add(d.bxadd);boxSave();boxR();$('#bxi').value='';$('#bxs').innerHTML=''}
else if(d.bxrm){BOX.delete(d.bxrm);boxSave();boxR()}
else if(d.bxteam){TM.forEach(x=>BOX.add(x.k));boxSave();boxR()}
else if(d.bxclr){if(Date.now()-CLR<4000){BOX.clear();boxSave();boxR();b.textContent=tr('boxClr');CLR=0}else{CLR=Date.now();b.textContent=tr('boxClr2')}}
else if(d.bxt){if(BOX.has(d.bxt))BOX.delete(d.bxt);else BOX.add(d.bxt);boxSave();boxR();plist()}
else if(d.copy){const ta=$('#cpt'),m=$('#cpm'),fb=()=>{ta.focus();ta.select();m.textContent=tr('selCopy')};ta.value=LAST;ta.hidden=false;try{navigator.clipboard.writeText(LAST).then(()=>m.textContent=tr('copied'),fb)}catch(err){fb()}}
else if(d.pt){ptLoad(d.pt)}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.bnote!=null){const bi=+t.dataset.bnote;BNOTE[bi]=Object.assign(BNOTE[bi]||{},{t:t.value});LS.s('bnote',BNOTE)}});
document.addEventListener('toggle',e=>{const x=e.target;if(x.id==='dfc'&&MINE&&MINE.diff)LS.s('dfo',x.open?0:MINE.diff.from);if(x.id==='bak'&&x.open)buR();if(x.matches&&x.matches('details.nx'))LS.s('nxo',x.open?1:0);if(x.matches&&x.matches('details.boss')&&x.open){const bi=+x.dataset.bi,el=$('#bi'+bi);el.innerHTML=bossInner(bi)}},true);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.gim!=null){gimSet(t.dataset.gim,t.value);return}if(t.dataset&&t.dataset.beat!=null){setBeat(+t.dataset.beat,t.checked);return}if(t.dataset&&t.dataset.shop!=null){if(t.checked)SHOP[t.dataset.shop]=1;else delete SHOP[t.dataset.shop];LS.s('shop',SHOP);shopCnt();return}const s=e.target.closest('[data-rs]');if(s&&TM[+s.dataset.rs])TM[+s.dataset.rs].r=s.value});
$('#bn').addEventListener('input',sugg);$('#q').addEventListener('input',plist);$('#tgt').addEventListener('change',()=>{tgv();fmtFromBoss();tboR()});$('#tbo').addEventListener('change',()=>setTimeout(tboR,0));
$('#stg').addEventListener('change',e=>{ST=+e.target.value;LS.s('stage',ST);if(tab==='b'&&BSUB==='box')setTimeout(rnR,0);capline();presets();sugg();if(tab=='p')plist();mineR();nxtR();hdR();buR()});
$('#avf').addEventListener('change',e=>{LS.s('avf',e.target.checked);hdR()});
$('#buf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>2e7){$('#buq').innerHTML=`<p class="sm bad">${E(tr('buBad'))}</p>`;return}buLoad(await f.text())});
$('#bxo').addEventListener('change',e=>LS.s('bxo',e.target.checked));$('#bxi').addEventListener('input',bxs);
$('#dif').addEventListener('change',e=>{DIF=e.target.value;LS.s('dif',DIF);BOSS.forEach((b,i)=>BV[i]=dvOf(b));const v=$('#tgt').value;tgtOpts();$('#tgt').value=v;tgv();bosses();nxtR();hdR()});
const stgOpts=()=>STG.map((s,i)=>`<option value="${i}"${i==ST?' selected':''}>${E(s)}${i<POST?E(tr('capOpt',CAPS[i])):''}</option>`).join('');
const FLAG={en:'🇬🇧',de:'🇩🇪',fr:'🇫🇷',es:'🇪🇸',it:'🇮🇹',pt:'🇧🇷','pt-PT':'🇵🇹',fil:'🇵🇭',ja:'🇯🇵',ko:'🇰🇷',zh:'🇨🇳','zh-TW':'🇹🇼'};
function applyStatic(){document.documentElement.lang=LANG;$('#cred').innerHTML=credH(tr,0,1)+(window.MGT?' '+tr('trCr',`<a href="${MGT.u}?filter=credited" target="_blank" rel="noopener">Pokémon Showdown</a>`,MGT.n.join(', ')):'');document.querySelectorAll('[data-i18n]').forEach(e=>e.textContent=tr(e.dataset.i18n));document.querySelectorAll('[data-i18n-ph]').forEach(e=>e.placeholder=tr(e.dataset.i18nPh));document.querySelectorAll('[data-i18n-aria]').forEach(e=>e.setAttribute('aria-label',tr(e.dataset.i18nAria)));try{fmtcR()}catch(e){}$('#gt').hidden=LANG==='en';document.title=tr('title');$('#lng').value=LANG;gmR();if(typeof rdR==='function')rdR();if(typeof rmR==='function')rmR();{const f=$('#gfl');if(f)f.textContent=FLAG[LANG]||''}if(typeof pvfR==='function')pvfR()}
/* Settings: which game and version the guide is for */
function gmR(){const el=$('#gmv');if(!el)return;let d=G.source&&G.source.checked||'';try{if(d)d=new Date(d+'T12:00:00').toLocaleDateString(LOC(),{day:'numeric',month:'short',year:'numeric'})}catch(e){}el.textContent=tr('gmLine',G.name,G.version,d||'—')}
$('#svf').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';svLoad(f)});
$('#svf2').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;GEAR=0;gearR();tab='b';show();bsub('party');const sv=$('#sav');if(sv)sv.open=true;window.scrollTo(0,0);svLoad(f)});
$('#lng').addEventListener('change',async e=>{LANG=e.target.value;LS.s('lang',LANG);await LX.load(LANG);applyStatic();await loadNames(LANG);if(!MONS.length)return;const v=$('#tgt').value;$('#stg').innerHTML=stgOpts();tgtOpts();$('#tgt').value=v;tgv();fmtcR();capline();bosses();presets();slots();boxR();sugg();bxs();if(tab=='p')plist();if(BUILT&&LASTT){const y=window.scrollY;toTM(LASTT.all);fillTeam(1,{keep:1,swap:1});window.scrollTo(0,y)}else if(BUILT)fillTeam(1);if(tab=='s'&&SIMX)SIMX.render();if(tab=='w'&&WORLDX)WORLDX.render();shotR();svRen();mineR();nxtR();hdR();buR();fxR();buHint();thApply();thR();$('#st').textContent=tr('status',MONS.length,BOSS.length);$('#st2').textContent=$('#st').textContent});
applyStatic();thApply();
{const p=$('.prog');if(p&&HDMIN){p.classList.add('min');document.body.classList.add('hmin');$('#hdc').textContent=tr('loading')}}
/* ---------- guided tour ---------- */
const LSOK=(()=>{try{localStorage.setItem(G.storage+'_t','1');localStorage.removeItem(G.storage+'_t');return 1}catch(e){return 0}})();
const vis=x=>!!(x&&!x.hidden&&x.getClientRects().length);
let TOUR=null;
const TSTEPS=[{k:'hi'},{k:'sv'},
{k:'pr',live:1,el:()=>{const p=$('.prog');return vis(p)&&!p.classList.contains('min')?p:$('#hdc')}},
{k:'nav',el:()=>$('#nav')},
{k:'bs',el:()=>$('#bv .bsub')},
{k:'nx',el:()=>[$('#nxs'),$('#nxt')].find(x=>vis(x)&&x.innerHTML)||null},
{k:'gear',el:()=>$('#gear')}];
const tTile=(ic,a,b)=>`<div><b><i aria-hidden="true">${ic}</i> ${E(a)}</b><span>${E(b)}</span></div>`;
const DLURL=G.links.download;
function tBody(k){const h=x=>`<h2 id="tuh">${E(tr(x))}</h2>`;
if(k==='hi')return `${h('tuHiT')}<p>${E(tr('tuHiP'))}</p><p class="mu">${E(tr('tuHiQ'))}</p><label class="tlng"><span class="mu sm">🌐 ${E(tr('langL'))}</span><select id="tlng">${$('#lng').innerHTML}</select></label>`;
if(k==='sv'){const T=TOUR,st=T.sv||(MINE?'have':''),pick=(cls,lab)=>`<label class="filebtn ${cls}"><input type="file" id="tsvf"><span>${E(lab)}</span></label>`;
if(st==='busy')return `${h('tuSvT')}<p class="mu">⏳ ${E(tr('svRead'))}</p>`;
if(st==='ok'||st==='have'){const R=MINE||{};return `${h('tuSvOkT')}<p>${E(R.name?tr('svOf',R.name,R.hours?R.hours[0]:'?',R.hours?R.hours[1]:'?',R.badges==null?'?':R.badges):tr('svT'))}</p><p class="mu sm">${E(tr('tuSvOkP',tr('bsP')))}</p>${st==='have'?pick('alt tsm',tr('tuSvNew')):''}`}
if(st==='no')return `${h('tuGetT')}<p>${E(tr('tuGetP'))}</p><a class="tdl" href="${DLURL}" target="_blank" rel="noopener">${E(tr('tuGetB'))} ↗</a><p class="mu sm">${E(tr('tuGetL'))}</p>`;
return `${h('tuSvT')}<p>${E(tr('tuSvP'))}</p>${st==='err'?`<p class="bad sm">${E(tr(T.svErr||'svErr'))}</p>`:''}<div class="tcol">${pick('',tr('tuSvY'))}<button type="button" data-tu="no">🎮 ${E(tr('tuSvN'))}</button></div><p class="mu sm">${E(tr('svWhere'))}</p><button type="button" class="tsk tlink" data-tu="n">${E(tr('tuSvC'))} →</button>`}
if(k==='pr')return `${h('tu1T')}<p>${E(tr(MINE?'tu1Pm':'tu1P'))}</p>`;
if(k==='nav')return `${h('tu2T')}<div class="tgrid">${[['🧩','navB','tu2B'],['👑','navX','tu2X'],['📖','navP','tu2P'],['⚔️','navS','tu2S'],['🗺️','navW','tu2W']].map(([i,a,b])=>tTile(i,tr(a),tr(b))).join('')}</div>`;
if(k==='bs')return `${h('tu3T')}<p>${E(tr('tu3P',tr('hwMk')))}</p><div class="tgrid">${[['📂','bsP','tu3S'],['📦','bsB','tu3B'],['⭐','tabT','tu3R'],['🛒','bsS','tu3H']].filter(x=>!G.grp||!/^bs[PS]$/.test(x[1])).map(([i,a,b])=>tTile(i,tr(a),tr(b))).join('')}</div>`;
if(k==='nx')return `${h('tu4T')}<p>${E(tr('tu4P'))}</p>`;
return `<h2 id="tuh">⚙️ ${E(tr('gearA'))}</h2><p>${E(tr('tu5P'))}</p><p class="mu">📣 ${E(tr('tu5R',tr('rpBtn')))}</p>`}
function tourR(){const T=TOUR;if(!T)return;const s=T.st[T.i],n=T.st.length-1,root=$('#tour'),bb=root.querySelector('.tbub'),last=T.i===n;
root.classList.toggle('tw',!s.el);
const sp=T.st.filter(x=>x.el),si=sp.indexOf(s)+1,dots=`<span class="tdots" role="img" aria-label="${E(tr('tuOf',si,sp.length))}">${sp.map((x,j)=>`<i class="${j+1===si?'on':''}"></i>`).join('')}</span>`;
const svs=s.k==='sv'?(T.sv||(MINE?'have':'')):null,nav=s.k==='hi'?`<button type="button" class="tsk" data-tu="x">${E(tr('tuSkip'))}</button><span class="sp"></span><button type="button" class="on" data-tu="n">${E(tr('tuGo'))}</button>`:s.k==='sv'?(['ok','have','no'].includes(svs)?`<span class="sp"></span><button type="button" class="on" data-tu="n">${E(tr('tuNext'))}</button>`:''):`${dots}<span class="sp"></span>${T.i>1?`<button type="button" data-tu="b">${E(tr('tuBack'))}</button>`:''}<button type="button" class="on" data-tu="n">${E(tr(last?'tuEnd':'tuNext'))}</button>`;
bb.innerHTML=`${s.k!=='hi'?`<button type="button" class="tx" data-tu="x" aria-label="${E(tr('tuSkip'))}">✕</button>`:''}${tBody(s.k)}${nav?`<div class="tnav">${nav}</div>`:''}`;
const tl=$('#tlng');if(tl)tl.value=LANG}
function tPos(){const T=TOUR;if(!T)return;const s=T.st[T.i],root=$('#tour'),sp=root.querySelector('.tsp'),bb=root.querySelector('.tbub'),bk=root.querySelectorAll('.tbk'),vw=document.documentElement.clientWidth,vh=innerHeight,g=12,m=8;
bb.style.maxHeight=(vh-2*m)+'px';const bw=bb.offsetWidth,bh=bb.offsetHeight,cl=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b));
const t=s.el&&s.el();
if(!t){bb.style.left=cl((vw-bw)/2,m,vw)+'px';bb.style.top=cl((vh-bh)/2,m,vh)+'px';return}
const r=t.getBoundingClientRect(),p=6,R={l:Math.max(3,r.left-p),t:Math.max(3,r.top-p),r:Math.min(vw-3,r.right+p),b:Math.min(vh-3,r.bottom+p)};
const box=(e,l,tp,w,h)=>Object.assign(e.style,{left:l+'px',top:tp+'px',width:Math.max(0,w)+'px',height:Math.max(0,h)+'px'});
box(sp,R.l,R.t,R.r-R.l,R.b-R.t);box(bk[0],0,0,vw,R.t);box(bk[1],0,R.b,vw,vh-R.b);box(bk[2],0,R.t,R.l,R.b-R.t);box(bk[3],R.r,R.t,vw-R.r,R.b-R.t);box(bk[4],R.l,R.t,R.r-R.l,R.b-R.t);bk[4].hidden=!!s.live;
const fit={b:R.b+g+bh<=vh-m,a:R.t-g-bh>=m,r:R.r+g+bw<=vw-m,l:R.l-g-bw>=m},o=((R.b-R.t)>(R.r-R.l)?['r','l','b','a']:['b','a','r','l']).find(k=>fit[k]),cx=(R.l+R.r)/2,cy=(R.t+R.b)/2;let x,y;
if(o==='b'||o==='a'){x=cl(cx-bw/2,m,vw-bw-m);y=o==='b'?R.b+g:R.t-g-bh}else if(o){x=o==='r'?R.r+g:R.l-g-bw;y=cl(cy-bh/2,m,vh-bh-m)}else{x=cl(cx-bw/2,m,vw-bw-m);y=cy<vh/2?vh-bh-m:m}
bb.style.left=x+'px';bb.style.top=y+'px'}
let TPF=0;const tPosSoon=()=>{if(TOUR&&!TPF)TPF=requestAnimationFrame(()=>{TPF=0;tPos()})};
function tourGo(i){const T=TOUR;if(!T)return;if(i<0)i=0;if(i>=T.st.length){tourEnd();return}T.i=i;const s=T.st[i];
if(s.el){if(tab!=='b'){tab='b';show()}const t=s.el();if(t){const st=getComputedStyle(t).position;if(s.k==='pr')window.scrollTo(0,0);else if(st!=='fixed'){const r=t.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-110)t.scrollIntoView({block:'center'})}}}
tourR();tPos();requestAnimationFrame(()=>{tPos();const f=$('#tour .tbub');if(f&&!f.contains(document.activeElement))try{f.focus({preventScroll:true})}catch(e){}})}
function tourStart(i){GEAR=0;gearR();tab='b';show();bsub('team');window.scrollTo(0,0);TOUR={st:TSTEPS.filter(s=>!(G.grp&&s.k==='sv')&&(!s.el||s.el())),i:0};$('#tour').hidden=false;document.body.classList.add('touring');tourGo(i||0)}
function tourEnd(){if(!TOUR)return;TOUR=null;LS.s('tour',1);LS.s('wn',WNV);$('#tour').hidden=true;document.body.classList.remove('touring');tab='h';show();window.scrollTo(0,0)}
$('#tour').addEventListener('click',e=>{const b=e.target.closest('[data-tu]');if(!b||!TOUR)return;const k=b.dataset.tu;if(k==='no'){TOUR.sv='no';tourR();tPos();return}if(k==='x')tourEnd();else if(k==='b')tourGo(TOUR.i-1);else tourGo(TOUR.i+1)});
$('#tour').addEventListener('change',async e=>{if(e.target.id==='tsvf'){const f=e.target.files[0];e.target.value='';if(!f||!TOUR)return;TOUR.sv='busy';tourR();tPos();await svLoad(f);if(!TOUR)return;if(SVR&&SVR.err){TOUR.sv='err';TOUR.svErr=SVR.err}else TOUR.sv='ok';tourR();tPos();return}if(e.target.id!=='tlng')return;const l=$('#lng');l.value=e.target.value;l.dispatchEvent(new Event('change'));tourR();tPos()});
$('#tourb').addEventListener('click',()=>tourStart(1));
document.addEventListener('keydown',e=>{if(!TOUR)return;if(e.key==='Escape'){tourEnd();return}if(e.target.closest&&e.target.closest('select,input,textarea'))return;if(e.key==='ArrowRight'||(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('tbub')))tourGo(TOUR.i+1);else if(e.key==='ArrowLeft'&&TOUR.i>1)tourGo(TOUR.i-1)});
addEventListener('resize',tPosSoon);addEventListener('scroll',tPosSoon,{passive:true});document.addEventListener('change',()=>setTimeout(tPosSoon,30));document.addEventListener('click',()=>setTimeout(tPosSoon,30));
if(window.ResizeObserver)new ResizeObserver(tPosSoon).observe(document.body);
window.__bb2={boss:()=>BOSS,multiOf,ptTeam,ptSet,fmtH,fmtLead,fmtSwap,bossFoes,genSet,megaOk,ownSet,abPen,abAdj,fit,capOf,availAt,canIt,learn,MVN,MV,norm,ok,PTK,AB,TM,lastT:()=>LASTT,BYN,bossSt:i=>BOSS[i].st};
