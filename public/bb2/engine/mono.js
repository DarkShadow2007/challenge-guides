/* Mono-type runs (BB2 and every main game): one type for the whole run, chosen in "My progress" (run.js), kept as its English name in RNS.ty.
   A Pokémon fits if it has the type or gets it when it evolves (a Mega fits if the Pokémon it comes from does). Everything the guide suggests goes through moF or moOk:
   pool / boxPool (team.js), the chips and areas in run.js, "Catch this next", the teams for big battles (sim.js: mono() builds them live instead of taking tested.json) and the chat.
   Until the first Pokémon of the type can be caught, everything counts: you need your starter */
const moT=()=>RNS.ty?TY.indexOf(RNS.ty):-1,moN=()=>moT()<0?'':LT(moT());
const MOC=new Map();
function moSet(t){let s=MOC.get(t);if(s)return s;s=new Set();for(const m of MONS)if(!m.tag&&m.t.includes(t)){let k=m.k;for(let i=0;k&&!s.has(k)&&i<5;i++){s.add(k);const p=EDG.get(k);k=p&&p[0]}}
for(const m of MONS)if(m.tag){const b=mgBase(m);if(b?s.has(b.k):m.t.includes(t))s.add(m.k)}MOC.set(t,s);return s}
const moOk=(m,t=moT())=>t<0||!m||moSet(t).has(m.k);
/* a list with only what fits; all of it while nothing fits yet */
const moF=(L,g=x=>x)=>{const t=moT();if(t<0)return L;const F=L.filter(x=>moOk(g(x),t));return F.length?F:L};
/* families of the type you can have at stage s (no legendaries) */
const MOG=new Map();
function moFam(t,s){const k=t+'|'+s;if(!MOG.has(k)){const f=new Set();for(const m of MONS)if(!m.tag&&!isLeg(m)&&availAt(m,s)&&moOk(m,t))f.add(famK(m.k));MOG.set(k,f)}return MOG.get(k)}
/* the first ones in story order: [Pokémon, area] */
function moFirst(t){for(const a of rnAreas()){const e=a.L.filter(e=>(e[7]==null?0:e[7])<=a.st&&moOk(BYK.get(e[0]),t)&&BYK.get(e[0])&&!(rnGift(e[2])&&rnFirst.has(parseInt(e[0],10)))).sort((x,y)=>(parseFloat(y[3])||0)-(parseFloat(x[3])||0))[0];if(e)return[BYK.get(e[0]),a]}return null}
/* the big battles still ahead where the type itself does badly: their Pokémon resist it and hit it hard */
function moHard(t){const n=nextBoss();if(n<0)return [];const L=[];BOSS.forEach((b,i)=>{if(BEAT[i]||b.st<ST)return;const F=bossFoes(i,BV[i]||0).filter(f=>f.m);if(!F.length)return;let s=0;for(const f of F){const o=dm(t,f.m.t),d=Math.max(...foeAtk({mv:f.mv||[],t:f.m.t}).map(x=>dm(x,[t])));s+=(o<1?1:o>1?-1:0)+(d>1?1:d<1?-.5:0)}L.push([s/F.length,i])});
return L.filter(x=>x[0]>=.75).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>BOSS[a].st-BOSS[b].st||a-b)}
/* types to choose from: only those this game has Pokémon for */
const moOpt=(id,cur)=>`<select ${id}><option value="">${E(tr('moOff'))}</option>${TY.map((n,i)=>[n,i,moFam(i,POST).size]).filter(x=>x[2]).sort((a,b)=>LT(a[1]).localeCompare(LT(b[1]),LANG)).map(([n,i,c])=>`<option value="${E(n)}"${n===cur?' selected':''}>${E(LT(i))} · ${nf(c)}</option>`).join('')}</select>`;
function moH(){const t=moT(),h=`<label class="mos"><b>${E(tr('moT'))}</b>${moOpt('data-mot',RNS.ty||'')}</label>`;if(t<0)return h+`<p class="mu sm">${E(tr('moP'))}</p>`;
const now=moFam(t,ST).size,F=now?null:moFirst(t),H=moHard(t);
return h+`<p class="sm">${tb([t])} ${E(tr('moC',nf(now),nf(moFam(t,POST).size)))}</p>${now?'':`<p class="sm">⏳ ${E(F?tr('moF',LP(F[0].n),LL(F[1].n)):tr('moF0'))}</p>`}${H.length?`<p class="sm">⚠️ ${E(tr('moH',H.map(i=>BT(BOSS[i])+rnBossN(i)).join(', ')))}</p>`:''}<p class="mu sm">${E(tr('moR',LT(t)))}</p><details class="mol" id="mol"${MOO?' open':''}><summary>📖 ${E(tr('moDex',LT(t)))}</summary>${MOO?moList(t):''}</details>`}
/* one line per family: who fits first, where, and from when */
let MOO=0;
function moList(t){const by=new Map();for(const m of MONS)if(!m.tag&&m.av>=0&&m.av<=POST&&!isLeg(m)&&moOk(m,t)){const f=famK(m.k),o=by.get(f);if(!o||m.av<o.av||m.av===o.av&&m.bst<o.bst)by.set(f,m)}
const L=[...by.values()].sort((a,b)=>a.av-b.av||a.d-b.d);let st=-1;return `<ul class="pnl">${L.map(m=>`${m.av>ST&&m.av!==st?(st=m.av,`<li class="mos2"><b>${E(m.av>=POST?tr('avPost'):tr('avFrom',STG[m.av]))}</b></li>`):''}<li><button type="button" data-pq="${E(LP(m.n))}" data-t="p">${mini(m.k)}${E(LP(m.n))}</button><span class="mu">${where(m)}</span></li>`).join('')}</ul>`}
/* one line under a team with Pokémon of other types */
const moWarn=ms=>{const t=moT();if(t<0)return '';const L=ms.filter(m=>m&&!moOk(m,t));return L.length?`<p class="avw" role="note">⚠️ ${E(tr('moW',LT(t),L.map(m=>LP(m.n)).join(', ')))}</p>`:''};
function moChg(){for(const k in PTC)delete PTC[k];RNC=null;RND=null;RNB6=null;RT=null;MOG.clear();rnChg();nxtR()}
document.addEventListener('change',e=>{if(!e.target.matches||!e.target.matches('[data-mot]'))return;RNS.ty=e.target.value;moChg()});
document.addEventListener('toggle',e=>{if(e.target.id!=='mol')return;const o=e.target.open?1:0;if(o===MOO)return;MOO=o;if(o&&!e.target.querySelector('ul'))e.target.insertAdjacentHTML('beforeend',moList(moT()))},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mol [data-pq]');if(b){$('#q').value=b.dataset.pq;plist()}});
