/* Pokémon pictures from the player's own ROM. The guide ships no Nintendo artwork: the player picks their .nds once,
   the battle sprites are read from it on their device (only the parts needed, with File.slice) and kept in IndexedDB.
   File layout and the sprite/form numbering follow MRLN's BB2 Save Editor and BB2 Randomizer (G.rom holds the numbers). */
const SPR={on:0,u:null,B:null,K:null,meta:null,cache:new Map()};
const RM=G.rom||null;
/* ---------- small readers ---------- */
const r16=(u,o)=>u[o]|(u[o+1]<<8),r32=(u,o)=>(u[o]|(u[o+1]<<8)|(u[o+2]<<16)|(u[o+3]<<24))>>>0,asc=(u,o,n)=>String.fromCharCode(...u.subarray(o,o+n));
function lzD(d){if(!d||d.length<4||(d[0]!==0x10&&d[0]!==0x11))return d;const k=d[0];let n=d[1]|(d[2]<<8)|(d[3]<<16),p=4;if(!n){n=r32(d,4);p=8}
const o=new Uint8Array(n);let w=0;while(w<n&&p<d.length){const f=d[p++];for(let b=0;b<8&&w<n;b++){if(f&(0x80>>b)){let L,D;
if(k===0x10){const a=d[p],c=d[p+1];p+=2;L=(a>>4)+3;D=(((a&15)<<8)|c)+1}else{const a=d[p],i=a>>4;
if(i===0){const c=d[p+1],e=d[p+2];L=(((a&15)<<4)|(c>>4))+0x11;D=(((c&15)<<8)|e)+1;p+=3}
else if(i===1){const c=d[p+1],e=d[p+2],g=d[p+3];L=(((a&15)<<12)|(c<<4)|(e>>4))+0x111;D=(((e&15)<<8)|g)+1;p+=4}
else{const c=d[p+1];L=i+1;D=(((a&15)<<8)|c)+1;p+=2}}
if(D>w)throw new Error('lz');for(let j=0;j<L&&w<n;j++){o[w]=o[w-D];w++}}else o[w++]=d[p++]}}return o}
function chunk(d,m){let p=r16(d,12);while(p+8<=d.length){const s=r32(d,p+4);if(asc(d,p,4)===m)return p;if(!s)break;p+=s}return -1}
/* the first 16 colours of a palette file, as raw 15-bit values (32 bytes) */
function pal16(f){let d;try{d=lzD(f)}catch(e){return null}if(!d||d.length<0x28)return null;const c=chunk(d,'TTLP');if(c<0)return null;const o=c+0x18;if(o+32>d.length)return null;return d.slice(o,o+32)}
/* Gen 5 battle sprite: 144 tiles in four blocks, put together as 96x96 colour indices */
function px96(f){let d;try{d=lzD(f)}catch(e){return null}if(!d||d.length<0x30)return null;const c=chunk(d,'RAHC');if(c<0)return null;const n=r32(d,c+0x18),raw=d.subarray(c+0x20,c+0x20+n);if(raw.length<4608)return null;
const out=new Uint8Array(9216);let t=0;for(const [bx,by,bw,bh] of [[0,0,8,8],[64,0,4,8],[0,64,8,4],[64,64,4,4]])for(let ty=0;ty<bh;ty++)for(let tx=0;tx<bw;tx++,t++)for(let y=0;y<8;y++)for(let x=0;x<8;x+=2){const v=raw[t*32+y*4+(x>>1)],q=(by+ty*8+y)*96+bx+tx*8+x;out[q]=v&15;out[q+1]=v>>4}return out}
/* ---------- the ROM: header, file names, file table; files read on demand ---------- */
async function romOpen(f){const rd=async(o,n)=>new Uint8Array(await f.slice(o,o+n).arrayBuffer());const h=await rd(0,0x200);if(h.length<0x200)throw 'rmNotNds';
const code=asc(h,12,4),fo=r32(h,0x40),fs=r32(h,0x44),ao=r32(h,0x48),as=r32(h,0x4C);
if(!fs||fs>0x1000000||!as||as>0x1000000||fo+fs>f.size||ao+as>f.size)throw 'rmNotNds';
const fnt=await rd(fo,fs),fat=await rd(ao,as),paths={};
const walk=(id,pre,dep)=>{if(dep>12)return;let p=r32(fnt,(id&0xfff)*8),fid=r16(fnt,(id&0xfff)*8+4);for(let g=0;g<5000&&p<fnt.length;g++){const b=fnt[p++];if(!b)break;const nm=asc(fnt,p,b&0x7f);p+=b&0x7f;if(b&0x80){const s=r16(fnt,p);p+=2;walk(s,pre+nm+'/',dep+1)}else paths[pre+nm]=fid++}};
walk(0xf000,'',0);
const file=async pth=>{const i=paths[pth];if(i==null)throw 'rmLayout';const s=r32(fat,i*8),e=r32(fat,i*8+4);if(e<s||e>f.size)throw 'rmLayout';return rd(s,e-s)};
const arm9=async()=>{const d=await rd(r32(h,0x20),r32(h,0x2C));return blz(d)||d};
return{code,paths,file,arm9,size:f.size}}
/* Nintendo's backwards LZ (ARM9 code); null when the data isn't compressed */
function blz(d){if(d.length<8)return null;const a=r32(d,d.length-8),inc=r32(d,d.length-4),hd=a>>>24,enc=a&0xffffff;if(!inc||hd<8||enc>d.length)return null;
const o=new Uint8Array(d.length+inc);o.set(d);let s=d.length-hd,w=o.length;const end=d.length-enc;
while(s>end){let f=d[--s];for(let k=0;k<8;k++){if(s<=end)break;if(f&0x80){const x=d[s-1],y=d[s-2];s-=2;const n=(x>>4)+3,ds=(((x&15)<<8)|y)+3;for(let j=0;j<n;j++){w--;o[w]=o[w+ds]}}else{s--;w--;o[w]=d[s]}f=(f<<1)&0xff}}return o}
/* the lines of a Gen 5 text file (first section), decrypted */
function txt5(d){const n=r16(d,2),so=r32(d,12),L=[];for(let i=0;i<n;i++){const rel=r32(d,so+4+i*8),c=r16(d,so+8+i*8),st=so+rel;if(!c){L.push('');continue}
const dec=new Array(c);let key=r16(d,st+(c-1)*2)^0xffff;for(let j=c-1;j>=0;j--){dec[j]=r16(d,st+j*2)^key;key=((key>>3)|(key<<13))&0xffff}
let t='';for(let j=0;j<c;j++){const x=dec[j];if(x===0xffff)break;if(x===0xfffe)t+=' ';else if(x===0xf000){j+=2+(dec[j+2]||0)}else t+=String.fromCharCode(x)}L.push(t)}return L}
/* a small 4bpp picture (item icons): w x h colour indices */
function ncgrPx(f,w0){let d;try{d=lzD(f)}catch(e){return null}const c=chunk(d,'RAHC');if(c<0)return null;const ty=r16(d,c+8),tx=r16(d,c+10),dep=r32(d,c+12),tl=r32(d,c+0x14),n=r32(d,c+0x18),raw=d.subarray(c+0x20,c+0x20+n);if(dep!==3)return null;
const px=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){px[i*2]=raw[i]&15;px[i*2+1]=raw[i]>>4}let w,h;if(ty===0xffff||tx===0xffff){w=w0||32;h=Math.floor(px.length/w)}else{w=tx*8;h=ty*8}
if(tl&0xff)return{w,h,px:px.subarray(0,w*h)};const out=new Uint8Array(w*h),tX=w>>3;for(let t=0;t<px.length>>6;t++){const x0=(t%tX)*8,y0=Math.floor(t/tX)*8;if(y0>=h)break;for(let y=0;y<8;y++)out.set(px.subarray(t*64+y*8,t*64+y*8+8),(y0+y)*w+x0)}return{w,h,px:out}}
function narc(d){if(!d||asc(d,0,4)!=='NARC')throw 'rmLayout';let p=r16(d,12),E=[],g=0;for(let s=0;s<3&&p+8<=d.length;s++){const m=asc(d,p,4),z=r32(d,p+4);if(m==='BTAF'){const n=r16(d,p+8);for(let i=0;i<n;i++)E.push([r32(d,p+12+i*8),r32(d,p+16+i*8)])}else if(m==='GMIF')g=p+8;if(!z)break;p+=z}
return E.map(([s,e])=>d.subarray(g+s,g+e))}
/* ---------- which sprite file belongs to each Pokémon (MRLN's numbering, BB2's numbers in G.rom.gfx) ---------- */
function gfxBlock(sp){const g=RM.gfx;return sp>=1&&sp<g.oldEnd?sp:sp>=g.newFirst?sp+g.shift:null}
const spFile=b=>RM.gfx.per*b+(b>=RM.gfx.gap[0]?RM.gfx.gap[1]:0);
/* Alternate forms: the original game's forms follow each species' form-sprite number (personal 0x1E); the hack's start at
   hackBlock and follow its form entries in order, skipping forms that have no picture of their own. */
function formBlocks(P,nFiles){const F=RM.forms,T=new Map(),ids=[];for(let sp=1;sp<Math.min(P.length,F.hackFirst);sp++)if(sp<F.vanillaFirst||sp>=RM.gfx.newFirst)ids.push(sp);
const st=ids.filter(sp=>P[sp].fs||sp===F.unown).map(sp=>[sp,P[sp].fs]).sort((a,b)=>a[1]-b[1]),V=new Map();
st.forEach(([sp,fs],k)=>{const end=k+1<st.length?st[k+1][1]:F.lastVanillaBlock-F.vanillaBlock;V.set(sp,end-fs);for(let f=1;f<Math.min(end-fs+1,P[sp].fc);f++)T.set(sp+'-'+f,F.vanillaBlock+fs+f-1)});
let b=F.hackBlock;for(const sp of ids.filter(sp=>P[sp].fi>=F.hackFirst&&P[sp].fc>1).sort((a,c)=>P[a].fi-P[c].fi)){const done=V.get(sp)||0;for(let f=1;f<P[sp].fc;f++){if(f<=done||(sp===F.arceus[0]&&f<=F.arceus[1]))continue;T.set(sp+'-'+f,b++)}}
for(const [k,v] of T)if(spFile(v)+RM.gfx.shiny>=nFiles)T.delete(k);return T}
/* ---------- import: ROM -> a small bundle (compressed sprites + 16-colour palettes) ---------- */
async function romImport(f,prog){prog=prog||(()=>{});if(!RM)throw 'rmLayout';if(/\.(zip|7z|rar)$/i.test(f.name||''))throw 'rmZip';
const R=await romOpen(f);prog(5);
const PR=narc(await R.file(RM.paths.personal));if(PR.length<RM.minPersonal)throw 'rmVanilla';
const P=PR.map(r=>({fi:r.length>0x1d?r16(r,0x1c):0,fs:r.length>0x1f?r16(r,0x1e):0,fc:r.length>0x20?r[0x20]:0}));prog(15);
const S=narc(await R.file(RM.paths.sprites));prog(60);const FB=formBlocks(P,S.length),g=RM.gfx;
const keys=MONS.map(m=>m.k),blk=new Map(),K={},parts=[],B=[];let off=0,bad=0;
const addBlock=b=>{if(blk.has(b))return blk.get(b);const fi=spFile(b),fr=S[fi],fe=S[fi+g.female],pa=S[fi+g.pal],ps=S[fi+g.shiny];
 const pn=pa&&pal16(pa),pz=(ps&&pal16(ps))||pn;if(!fr||!fr.length||!pn){blk.set(b,-1);return -1}
 const fem=fe&&fe.length&&(fe.length!==fr.length||fe.some((x,i)=>x!==fr[i]))?fe:null,i=B.length;
 B.push([off,fr.length,fem?fem.length:0]);parts.push(fr);if(fem)parts.push(fem);parts.push(pn,pz);off+=fr.length+(fem?fem.length:0)+64;blk.set(b,i);return i};
keys.forEach((k,j)=>{const [sp,fm]=k.split('-').map(Number);let i=-1;if(fm&&FB.has(k))i=addBlock(FB.get(k));if(i<0){const b=gfxBlock(sp);if(b!=null)i=addBlock(b)}if(i>=0)K[k]=i;else bad++;if(j%200===0)prog(60+Math.floor(25*j/keys.length))});
const u=new Uint8Array(off);let o=0;for(const x of parts){u.set(x,o);o+=x.length}
/* check the pictures really decode before keeping them */
let ok=0,tried=0;for(const i of Object.values(K).filter((x,j)=>j%25===0)){tried++;try{const [a,l]=B[i];if(px96(u.subarray(a,a+l)))ok++}catch(e){}}
if(!tried||ok<tried*0.9)throw 'rmBad';
let IT=null;try{IT=await romItems(R)}catch(e){console.warn('item icons',e)}prog(97);
const meta={v:3,at:Date.now(),code:R.code,name:f.name||'',n:Object.keys(K).length,miss:bad,bytes:off+(IT?IT.u.length:0),items:IT?Object.keys(IT.I).length:0};return{meta,K,B,u,I:IT&&IT.I,iu:IT&&IT.u,N:IT&&IT.N}}
/* item icons (MRLN's numbering): the game code's icon table for the original items, the hack's own icon files after them,
   and TM discs by type. Kept by English item name, TMs as 'tm:'+type. */
async function romItems(R){const I=RM.items;if(!I)return null;const names=txt5(narc(await R.file(RM.paths.text))[I.txt]),a9=await R.arm9(),F=narc(await R.file(RM.paths.itemIcons));
const hmId=['Cut','Fly','Surf','Strength','Waterfall','Dive'].map(n=>MVN[norm(n)]);if(hmId.some(x=>x==null))return null;
const pk=v=>{const b=new Uint8Array(v.length*2);v.forEach((x,i)=>{b[i*2]=x&255;b[i*2+1]=x>>8});return b},find=(n,from)=>{outer:for(let i=from||0;i<=a9.length-n.length;i++){for(let k=0;k<n.length;k++)if(a9[i+k]!==n[k])continue outer;return i}return -1};
const hm=find(pk(hmId));if(hm<0)return null;const tmO=hm-92*2,tmv=i=>r16(a9,tmO+i*2);let o=tmO+101*2;o+=(4-o%4)%4;if(!(r16(a9,o+4)===2&&r16(a9,o+6)===3))o=find(pk([2,3,4,5,6,7]))-4;if(o<0)return null;
const tab=it=>it<I.newFirst?[r16(a9,o+4*it),r16(a9,o+4*it+2)]:it<=I.newLast?[I.newIcon+2*(it-I.newFirst),I.newIcon+2*(it-I.newFirst)+1]:null;
const out={},parts=[];let off=0;const put=(key,g,p)=>{if(out[key]||!F[g]||!F[p]||asc(F[g],0,4)!=='RGCN'||asc(F[p],0,4)!=='RLCN')return;const pl=pal16(F[p]);if(!pl)return;const fg=F[g];out[key]=[off,fg.length];parts.push(fg,pl);off+=fg.length+32};
const N={};names.forEach((n,it)=>{if(it>=I.newFirst&&n&&n.trim()&&!/^[?？\-–]*$/.test(n.trim()))N[it]=n.trim()});
names.forEach((n,it)=>{if(!it||!n)return;const m=/^(TM|HM)(\d+)$/.exec(n);if(m){const num=+m[2],hmI=m[1]==='HM',idx=hmI&&num<=6?92+num-1:!hmI&&num<=92?num-1:!hmI&&num<=95?98+num-93:null;if(idx==null||it>=I.newFirst)return;const mv=MV[tmv(idx)];const f=tab(it);if(mv&&f)put('tm:'+mv.t,f[0],f[1]);return}
 const f=tab(it);if(f)put(norm(n),f[0],f[1])});
const u=new Uint8Array(off);let q=0;for(const x of parts){u.set(x,q);q+=x.length}return{I:out,u,N}}
/* ---------- IndexedDB (one record); without it the pictures last until the page closes ---------- */
const rmDB=()=>new Promise((res,rej)=>{try{const q=indexedDB.open(G.storage+'rom',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}});
async function rmPut(v){const db=await rmDB();return new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,'spr');t.oncomplete=()=>{db.close();res()};t.onerror=t.onabort=()=>{db.close();rej(t.error)}})}
async function rmGet(){const db=await rmDB();return new Promise((res,rej)=>{const t=db.transaction('kv','readonly'),q=t.objectStore('kv').get('spr');q.onsuccess=()=>{db.close();res(q.result||null)};q.onerror=()=>{db.close();rej(q.error)}})}
async function rmDel(){const db=await rmDB();return new Promise(res=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').delete('spr');t.oncomplete=t.onerror=()=>{db.close();res()}})}
function sprUse(x){if(!x||!x.meta||!x.K||!x.B||!x.u)return false;SPR.u=x.u instanceof Uint8Array?x.u:new Uint8Array(x.u);SPR.B=x.B;SPR.K=x.K;SPR.meta=x.meta;SPR.I=x.I||null;SPR.N=x.N||null;SPR.iu=x.iu?(x.iu instanceof Uint8Array?x.iu:new Uint8Array(x.iu)):null;SPR.cache.clear();SPR.on=1;return true}
/* read the stored pictures at start-up; never holds up the page for long */
function sprBoot(){if(!RM||!window.indexedDB)return Promise.resolve();return Promise.race([rmGet().then(x=>{if(x)sprUse(x)}).catch(()=>{}),new Promise(r=>setTimeout(r,2500))])}
/* ---------- drawing ---------- */
let SPCV=null;
function sprURL(k,sh,fem,tg){if(!SPR.on)return null;const ck=k+(sh?'s':'')+(fem?'f':'')+(tg?'t':''),c=SPR.cache.get(ck);if(c!==undefined)return c;let url=null;
try{const i=SPR.K[k];if(i!=null){const [a,l,fl]=SPR.B[i],u=SPR.u,src=fem&&fl?u.subarray(a+l,a+l+fl):u.subarray(a,a+l),px=px96(src);
 if(px){const po=a+l+fl+(sh?32:0),C=[];for(let j=0;j<16;j++){const v=r16(u,po+j*2),r=v&31,g=(v>>5)&31,b=(v>>10)&31;C.push([(r<<3)|(r>>2),(g<<3)|(g>>2),(b<<3)|(b>>2)])}
  let x0=96,y0=96,x1=-1,y1=-1;for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(px[y*96+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1>=0){const s=Math.min(96,Math.max(x1-x0+1,y1-y0+1,tg?22:36)+2),cx=(x0+x1+1)/2,cy=(y0+y1+1)/2,ox=Math.max(0,Math.min(96-s,Math.round(cx-s/2))),oy=Math.max(0,Math.min(96-s,Math.round(cy-s/2)));
   SPCV=SPCV||document.createElement('canvas');SPCV.width=s;SPCV.height=s;const ctx=SPCV.getContext('2d'),im=ctx.createImageData(s,s),D=im.data;
   for(let y=0;y<s;y++)for(let x=0;x<s;x++){const v=px[(oy+y)*96+ox+x];if(v){const q=(y*s+x)*4,cc=C[v];D[q]=cc[0];D[q+1]=cc[1];D[q+2]=cc[2];D[q+3]=255}}
   ctx.putImageData(im,0,0);url=SPCV.toDataURL('image/png')}}}}catch(e){url=null}
SPR.cache.set(ck,url);return url}
const sprHas=k=>!!(SPR.on&&SPR.K&&SPR.K[k]!=null);
/* item icons: key = English item name, or a TM/HM (then the disc of its move's type) */
function itKey(n,mv){if(!SPR.on||!SPR.I||!n)return null;if(/^(TM|HM)\d/.test(n)){const M=MV[MVN[norm(mv||tmMove(n)||'')]];if(!M)return null;return SPR.I['tm:'+M.t]?'tm:'+M.t:SPR.I['tm:0']?'tm:0':null}const k=norm(n);return SPR.I[k]?k:null}
function itURL(key){const ck='i:'+key,c=SPR.cache.get(ck);if(c!==undefined)return c;let url=null;try{const e=SPR.I[key];if(e){const [a,l]=e,u=SPR.iu,P=ncgrPx(u.subarray(a,a+l),32);if(P&&P.w&&P.h){const po=a+l;SPCV=SPCV||document.createElement('canvas');SPCV.width=P.w;SPCV.height=P.h;const ctx=SPCV.getContext('2d'),im=ctx.createImageData(P.w,P.h),D=im.data;
 for(let i=0;i<P.w*P.h;i++){const v=P.px[i];if(v){const c16=r16(u,po+v*2),r=c16&31,g=(c16>>5)&31,b=(c16>>10)&31;D[i*4]=(r<<3)|(r>>2);D[i*4+1]=(g<<3)|(g>>2);D[i*4+2]=(b<<3)|(b>>2);D[i*4+3]=255}}ctx.putImageData(im,0,0);url=SPCV.toDataURL('image/png')}}}catch(e){url=null}SPR.cache.set(ck,url);return url}
function itemTag(n,mv){const k=itKey(n,mv);if(!k)return '';const c=SPR.cache.get('i:'+k);if(c===null)return '';return `<img class="iti" data-it="${E(k)}"${c?` src="${c}"`:''} alt="">`}
/* small pictures in lists: cropped tight so small Pokémon are still easy to recognise */
const mini=(k,sh)=>sprTag(k,sh?1:0,'mini','',1);
/* an <img> for a Pokémon picture ('' without pictures); already-drawn pictures go in at once, so redrawn screens don't flicker */
function sprTag(k,sh,cls,alt,tg){if(!sprHas(k))return '';const c=SPR.cache.get(k+(sh?'s':'')+(tg?'t':''));if(c===null||SPR.cache.get(k+(sh?'s':''))===null)return '';return `<img${cls?` class="${cls}"`:''} data-spr="${E(k)}"${sh?' data-sh="1"':''}${tg?' data-tg="1"':''}${c?` src="${c}"`:''} alt="${E(alt||'')}">`}
/* pictures are filled in when they come near the screen */
const SPIO=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){SPIO.unobserve(e.target);sprSet(e.target)}},{rootMargin:'400px'}):null;
function sprSet(img){if(img.dataset.it){const u=itURL(img.dataset.it);if(u)img.src=u;else img.remove();return}const u=sprURL(img.dataset.spr,img.dataset.sh==='1',img.dataset.fm==='1',img.dataset.tg==='1');if(u){img.src=u;return}const a=img.closest('a.pic[data-pk]'),m=a&&BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m);else img.remove()}
function sprQ(img){if(img.getAttribute('src'))return;if(SPIO)SPIO.observe(img);else sprSet(img)}
new MutationObserver(ms=>{if(!SPR.on)return;for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.tagName==='IMG'&&(n.dataset.spr||n.dataset.it))sprQ(n);else if(n.querySelector&&n.querySelector('img[data-spr],img[data-it]'))n.querySelectorAll('img[data-spr],img[data-it]').forEach(sprQ)}}).observe(document.documentElement,{childList:true,subtree:true});
/* swap the coloured number badges already on the page for pictures (and back) */
function sprRefresh(){if(BOSS.length){bosses();boxR();sugg();bxs()}document.querySelectorAll('a.pic[data-pk]').forEach(a=>{const m=BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m,{sh:a.dataset.sh==='1'})});document.querySelectorAll('img[data-spr]').forEach(sprQ);if(WORLDX&&tab==='w')WORLDX.render()}
/* ---------- settings ---------- */
let RMBUSY=0;
function rmR(m){const el=$('#rms'),x=$('#rmx');if(x)x.hidden=!SPR.on;if(el){const M=SPR.meta;el.innerHTML=SPR.on&&M?`✅ ${E(tr('rmOn',nf(M.n),(M.bytes/1048576).toFixed(1)))}${M.v<3?`<br><span class="mu">${E(tr(M.v<2?'rmAgain':'rmAgain3'))}</span>`:M.items?` · ${E(tr('rmItems',nf(M.items)))}`:''}<span class="rmpv">${['495-0','498-0','501-0'].filter(sprHas).map(k=>`<img data-spr="${k}" alt="">`).join('')}</span>`:E(tr('rmNone'))}
const mm=$('#rmm');if(mm&&m!=null)mm.textContent=m}
function rmProg(p){const b=$('#rmb');if(!b)return;b.hidden=p==null;const i=b.querySelector('i');if(i)i.style.width=(p||0)+'%'}
async function rmLoad(f){if(!f||RMBUSY)return;RMBUSY=1;rmR(tr('rmRead'));rmProg(1);
try{const x=await romImport(f,rmProg);sprUse(x);let kept=1;try{await rmPut(x)}catch(e){kept=0}rmProg(100);rmR(tr(kept?'rmDone':'rmTemp',nf(x.meta.n)));sprRefresh()}
catch(e){console.warn(e);rmR(tr(typeof e==='string'&&e.startsWith('rm')?e:'rmBad'))}finally{RMBUSY=0;setTimeout(()=>rmProg(null),600);const i=$('#rmf');if(i)i.value=''}}
async function rmOff(){try{await rmDel()}catch(e){}SPR.on=0;SPR.u=SPR.B=SPR.K=SPR.meta=SPR.I=SPR.iu=SPR.N=null;SPR.cache.clear();document.querySelectorAll('a.pic[data-pk]').forEach(a=>{const m=BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m)});if(BOSS.length){bosses();boxR();sugg();bxs()}if(WORLDX&&tab==='w')WORLDX.render();rmR(tr('rmGone'))}
document.addEventListener('change',e=>{if(e.target.id==='rmf')rmLoad(e.target.files&&e.target.files[0])});
document.addEventListener('click',e=>{const b=e.target.closest('#rmx,[data-rmgo]');if(!b)return;if(b.id==='rmx'){rmOff();return}GEAR=1;gearR();const v=$('#rmv');if(v)setTimeout(()=>v.scrollIntoView({block:'center',behavior:'smooth'}),50)});
