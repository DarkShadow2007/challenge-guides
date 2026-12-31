/* The save file reads itself again: the browser remembers the file you picked (File System Access API: Chrome, Edge, Brave once its flag is on), and the guide reads it again when it opens,
   when you come back to the page and while it stays open next to the emulator. The handle stays in this browser (IndexedDB "cg-save"), one per run; nothing is sent anywhere.
   In the Android app (tools/app) the app itself remembers the file: ../app.js makes a handle that works the same way (h.app = its address, only that is kept).
   Other browsers have no such thing: there "Read again" opens the file picker. st: '' nothing picked, ok = may read, ask = the browser wants a tap first, gone = the file isn't there any more */
const SVA={on:!!window.CGA||typeof window.showOpenFilePicker==='function'&&!navigator.webdriver,h:null,st:'',n:'',t:0,busy:0};
const svaKey=()=>G.storage+rsCur().id;
function svaDb(fn){return new Promise((ok,no)=>{const q=indexedDB.open('cg-save',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('h','readwrite'),r=fn(t.objectStore('h'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=()=>{d.close();no(t.error)}}})}
const svaTime=()=>SVA.t?new Date(SVA.t).toLocaleTimeString(LOC(),{hour:'2-digit',minute:'2-digit'}):'';
/* inside the app: its side of the page may still be loading */
const svaApp=async()=>{for(let i=0;i<80&&!window.CGAPP;i++)await new Promise(r=>setTimeout(r,50));return window.CGAPP};
/* the line under the file button on "My save" */
function svaR(){const el=$('#svag');if(!el)return;const go=(k,c)=>`<button type="button" class="${c||''}" data-sva="go">🔄 ${E(tr(k))}</button>`,off=`<button type="button" data-sva="off">${E(tr('svaOff'))}</button>`;
el.innerHTML=SVA.st==='ok'?`<p class="ok sm">✓ ${E(tr('svaOk',SVA.n))}${SVA.t?' '+E(tr('svaAt',svaTime())):''}</p><div class="tb">${go('svaNow')}${off}</div>`
:SVA.st==='ask'?`<div class="tb">${go('svAg','on')}${off}</div><p class="mu sm">${E(tr('svaAsk'))}</p>`
:SVA.st==='gone'?`<p class="mu sm">${E(tr('svaGone',SVA.n))}</p>`
:SVA.on?`<p class="mu sm">🔄 ${E(tr('svaHow'))}</p>`:`<p class="mu sm">${E(tr(navigator.brave?'svaBrave':'svaNo'))}</p>${LOOK.appL()}`;
if(WIDE.matches&&SVA.st!=='ok')el.innerHTML+=`<p class="mu sm">${E(tr('svaDrop'))}</p>`}
function svaUp(){svaR();svHintR();try{if(tab==='h')stR()}catch(e){}}
/* read the remembered file; force = also when it hasn't changed. A battle that is running isn't disturbed, and a file the emulator is just writing is tried again later */
async function svaRead(force){if(!SVA.h||SVA.busy)return false;SVA.busy=1;try{if(await SVA.h.queryPermission({mode:'read'})!=='granted'){SVA.st='ask';return false}
/* the app can look at the time without reading the file */if(!force&&SVA.h.when&&SVA.h.when()===LS.g('svlm',0)&&MINE){SVA.st='ok';return false}
const f=await SVA.h.getFile();SVA.st='ok';SVA.n=f.name;if(!force&&(f.lastModified===LS.g('svlm',0)&&MINE||SIMX&&SIMX.live))return false;
const old=SVR;if(await svLoad(f)){LS.s('svlm',f.lastModified);SVA.t=Date.now();return true}if(!force){SVR=old;svRen()}return false}
catch(e){SVA.st=e&&e.name==='NotFoundError'?'gone':'ask';return false}finally{SVA.busy=0}}
async function svaStart(){SVA.h=null;SVA.st='';SVA.t=0;if(SVA.on)try{SVA.h=await svaDb(s=>s.get(svaKey()))||null;if(SVA.h&&SVA.h.app)SVA.h=window.CGA?(await svaApp()).handle(SVA.h.app):null;if(SVA.h){SVA.n=SVA.h.name;await svaRead()}}catch(e){SVA.h=null}svaUp()}
async function svaKeep(h){SVA.h=h;SVA.n=h.name;try{await svaDb(s=>s.put(h.app?{app:h.app}:h,svaKey()))}catch(e){}}
/* picking a file: with the browser's own picker when it can remember the file, else with the plain file field (inp) */
async function svaPick(inp){if(!SVA.on){inp&&inp.click();return}let h;try{if(window.CGA){h=await(await svaApp()).pick();if(!h)return}else[h]=await window.showOpenFilePicker({id:'save'})}catch(e){if(e&&e.name!=='AbortError'&&inp){SVA.on=false;svaR();inp.click()}return}
await svaKeep(h);if(tab!=='b'||BSUB!=='party'){GEAR=0;gearR();tab='b';show();bsub('party')}const s=$('#sav');if(s)s.open=true;await svaRead(1);svaUp()}
/* one tap: the browser asks once, then the save is read */
async function svaGo(){if(SVA.h){try{if(await SVA.h.requestPermission({mode:'read'})==='granted'){await svaRead(1);svaUp();return}}catch(e){}if(SVA.st!=='gone'){svaUp();return}}svaPick($('#svf'))}
async function svaOff(){if(SVA.h&&SVA.h.app&&window.CGA)CGA.svDrop(SVA.h.app);SVA.h=null;SVA.st='';SVA.t=0;try{await svaDb(s=>s.delete(svaKey()))}catch(e){}svaUp()}
document.addEventListener('click',e=>{const i=e.target;if(i.id==='svf'||i.id==='svf2'){if(SVA.on&&e.isTrusted){e.preventDefault();svaPick(i)}return}
const b=i.closest&&i.closest('[data-sva]');if(b)(b.dataset.sva==='go'?svaGo:svaOff)()},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SVA.st==='ok')svaRead().then(x=>x&&svaUp())});
setInterval(()=>{if(!document.hidden&&SVA.st==='ok')svaRead().then(x=>x&&svaUp())},15000);
/* PC: drop the file anywhere on the page */
if(!(G.grp&&!G.save.badges)){document.addEventListener('dragover',e=>{if([...(e.dataTransfer||{}).types||[]].includes('Files'))e.preventDefault()});
document.addEventListener('drop',async e=>{const d=e.dataTransfer,it=d&&[...d.items||[]].find(x=>x.kind==='file');if(!it||e.target.closest&&e.target.closest('input,textarea'))return;e.preventDefault();const f=d.files[0],p=SVA.on&&it.getAsFileSystemHandle?it.getAsFileSystemHandle():null;if(!f||f.size>8e6||/^image\//.test(f.type))return;let h=null;try{h=p&&await p}catch(x){}
GEAR=0;gearR();tab='b';show();bsub('party');if(h&&h.kind==='file'){await svaKeep(h);if(!await svaRead(1)&&SVA.st==='ask')await svLoad(f)}else await svLoad(f);svaUp()})}
