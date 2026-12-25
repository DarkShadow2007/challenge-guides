/* Pokémon pictures from the player's own ROM. The guide ships no Nintendo artwork: the player picks their .nds once,
   the battle sprites are read from it on their device (only the parts needed, with File.slice) and kept in IndexedDB.
   File layout and the sprite/form numbering follow MRLN's BB2 Save Editor and BB2 Randomizer (G.rom holds the numbers). */
const SPR={on:0,u:null,B:null,K:null,meta:null,cache:new Map()};
/* the ROM picked in this visit (not kept): lets a sprite report look at more of its files */
let LASTR=null;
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
/* ---------- the battle pose ----------
   Gen 5 battle sprites are put together from parts: per Pokémon, file 2 = parts sheet (3 = female), 4 = cells (NCER),
   5 = cell animations (NANR), 6 = layouts (NMCR), 7 = layout animations (NMAR). The still picture (file 0) of some of the
   hack's sprites is not the pose the game shows (Mega Audino: eyes shut, ears wrong), so the resting pose is put together
   the way the game does. Ported from AnimaEngine's composer (MIT licence, © 2026 KillDaWill). */
const s16=(u,o)=>{const v=r16(u,o);return v&0x8000?v-0x10000:v},s32=(u,o)=>r32(u,o)|0;
function nitro(f,mg){if(!f||!f.length)return null;let d;try{d=lzD(f)}catch(e){return null}return d&&d.length>=0x20&&asc(d,0,4)===mg?d:null}
function pSheet(f){const d=nitro(f,'RGCN');if(!d)return null;const c=chunk(d,'RAHC');if(c<0||r32(d,c+12)!==3)return null;
 const o=c+0x20;let n=r32(d,c+0x18);if(!n||o+n>d.length)n=d.length-o;const raw=d.subarray(o,o+n),T=raw.length>>5,H=Math.ceil(T/32)*8,px=new Uint8Array(256*H+64);
 if(r32(d,c+0x14)===1)for(let b=0;b<raw.length;b++){px[b*2]=raw[b]&15;px[b*2+1]=raw[b]>>4}
 else for(let t=0;t<T;t++){const x0=(t&31)*8,y0=(t>>5)*8;for(let y=0;y<8;y++)for(let x=0;x<8;x+=2){const v=raw[t*32+y*4+(x>>1)],q=(y0+y)*256+x0+x;px[q]=v&15;px[q+1]=v>>4}}
 return{px,H}}
const OSZ=[[[8,8],[16,16],[32,32],[64,64]],[[16,8],[32,8],[32,16],[64,32]],[[8,16],[8,32],[16,32],[32,64]]];
function pCells(f){const d=nitro(f,'RECN');if(!d)return null;const k=chunk(d,'KBEC');if(k<0)return null;const end=k+r32(d,k+4),n=r16(d,k+8),es=r16(d,k+10)&1?16:8,tb=k+8+r32(d,k+12),ob=tb+n*es;
 if(n<1||n>1024||ob>end)return null;const C=[];
 for(let i=0;i<n;i++){const e=tb+i*es,cnt=r16(d,e),oo=ob+r32(d,e+4),L=[];if(cnt>128||oo+cnt*6>end)return null;
  for(let j=0;j<cnt;j++){const p=oo+j*6,a0=r16(d,p),a1=r16(d,p+2),a2=r16(d,p+4),sh=a0>>14;if(sh>2)return null;const [w,h]=OSZ[sh][a1>>14],af=(a0>>8)&1;
   let x=a1&0x1ff,y=a0&0xff;if(x>=256)x-=512;if(y>=128)y-=256;if(af&&(a0>>9)&1){x+=w/2;y+=h/2}
   L.push({x,y,w,h,t:a2&0x3ff,pr:(a2>>10)&3,fh:af?0:(a1>>12)&1,fv:af?0:(a1>>13)&1})}
  C.push(L)}return C}
/* every animation with all its frames (NANR: cell + move per frame; NMAR: layout number per frame), plus the 'stay' label */
function pAnims(f,mg){const d=nitro(f,mg);if(!d)return null;const k=chunk(d,'KNBA');if(k<0)return null;const end=k+r32(d,k+4),n=r16(d,k+8),at=k+8+r32(d,k+12),fd=k+8+r32(d,k+16),fe=k+8+r32(d,k+20);
 if(n<1||n>2048||at+n*16>end||fe>end)return null;const raw=[],offs=new Set();
 for(let i=0;i<n;i++){const e=at+i*16,fc=r16(d,e),fo=fd+r32(d,e+12),F=[];if(fc>4096)return null;for(let j=0;j<fc;j++){const p=fo+j*8;if(p+8>end)return null;const eo=r32(d,p);offs.add(eo);F.push({eo,du:r16(d,p+4)})}raw.push({fm:r16(d,e+4),ls:r16(d,e+2),pt:r32(d,e+8),F})}
 const lim=end-fe,so=[...offs].sort((a,b)=>a-b),nx=new Map();so.forEach((x,i)=>nx.set(x,i+1<so.length?so[i+1]:lim));
 const el1=(eo,fm0)=>{const el=fe+eo;if(el+2>end)return null;const sz=Math.min((nx.get(eo)||lim)-eo,lim-eo),need=[2,16,8,4][fm0]||0;let fm=fm0;
  if(sz===4&&el+4<=end&&r16(d,el+2)===0xCCCC)fm=3;else if(!need||sz<need)fm=sz>=16?1:sz===8?2:0;
  const o={c:r16(d,el),rot:0,sx:4096,sy:4096,tx:0,ty:0,du:0};
  if(fm===1&&el+16<=end){o.rot=s16(d,el+2);o.sx=s32(d,el+4)||4096;o.sy=s32(d,el+8)||4096;o.tx=s16(d,el+12);o.ty=s16(d,el+14)}else if(fm===2&&el+8<=end){o.tx=s16(d,el+4);o.ty=s16(d,el+6)}
  return o};
 const A=raw.map(a=>{const fr=[];for(const x of a.F){const o=el1(x.eo,a.fm);if(o){o.du=x.du;fr.push(o)}}return fr.length?{fr,ls:a.ls<fr.length?a.ls:0,pt:a.pt}:null});
 let stay=-1;const lb=chunk(d,'LBAL');if(lb>=0){const ds=lb+8,sb=ds+n*4,le=Math.min(d.length,lb+r32(d,lb+4));for(let i=0;i<n&&sb<=le;i++){let p=sb+r32(d,ds+i*4),t='';while(p<le&&d[p]&&t.length<32)t+=String.fromCharCode(d[p++]);if(t==='stay'){stay=i;break}}}
 return{A,stay}}
/* which frame an animation shows at a tick (1/60 s): forward or back-and-forth, once or looping */
const durR=(a,s,e,st)=>{let t=0;for(let i=s;st>0?i<=e:i>=e;i+=st)if(i>=0&&i<a.fr.length&&a.fr[i].du>0)t+=a.fr[i].du;return t};
const selR=(a,s,e,st,t)=>{let lv=s;for(let i=s;st>0?i<=e:i>=e;i+=st){if(i<0||i>=a.fr.length)continue;lv=i;const d=a.fr[i].du;if(d<=0)continue;if(t<d)return i;t-=d}return lv};
function fSel(a,t){const n=a.fr.length,tot=durR(a,0,n-1,1);if(tot<=0)return 0;const pp=a.pt===3||a.pt===4,lp=a.pt===2||a.pt===4;
 if(!pp){if(!lp){if(t>=tot)t=tot-1}else{const l0=durR(a,0,a.ls-1,1),ld=durR(a,a.ls,n-1,1);if(t>=tot)t=ld>0?l0+(t-l0)%ld:t%tot}return selR(a,0,n-1,1,t)}
 const rs=n-2,re=lp?a.ls:0,rd=durR(a,rs,re,-1),sq=tot+rd;if(sq<=0)return selR(a,0,n-1,1,Math.min(t,tot-1));
 if(!lp){if(t>=sq)t=sq-1}else{const l0=durR(a,0,a.ls-1,1),ld=durR(a,a.ls,n-1,1)+rd;if(t>=sq)t=ld>0?l0+(t-l0)%ld:t%sq}
 return t<tot?selR(a,0,n-1,1,t):selR(a,rs,re,-1,t-tot)}
function pLayouts(f){const d=nitro(f,'RCMN');if(!d)return null;const k=chunk(d,'KBCM');if(k<0)return null;const end=k+r32(d,k+4),n=r16(d,k+8),mt=k+8+r32(d,k+12),rb=mt+n*8;if(n<1||n>2048||rb>end)return null;
 const M=[];for(let i=0;i<n;i++){const e=mt+i*8,rc=r16(d,e),ro=rb+r32(d,e+4),R=[];if(rc>4096||ro+rc*8>end)return null;for(let j=0;j<rc;j++){const p=ro+j*8;R.push({a:r16(d,p),x:s16(d,p+2),y:s16(d,p+4)})}M.push(R)}return M}
/* the pieces of one picture (front or back), read once */
function pParts(fs,fc,fa,fm,fm2){
 let C=pCells(fc);const sh=pSheet(fs),N=pAnims(fa,'RNAN'),M=pLayouts(fm);if(!sh||!C||!N||!M)return null;
 const ok=r=>{const a=N.A[r.a];return a&&a.fr.some(x=>x.c<C.length)};let mi=0;const T=pAnims(fm2,'RAMN');
 if(T&&T.A.length){const a=T.A[T.stay>=0?T.stay:0],c=a&&a.fr[0].c;mi=c!=null&&c<M.length?c:0}else if(M.length>1){let b=-1;M.forEach((R,i)=>{const v=R.filter(ok).length;if(v>b){b=v;mi=i}})}
 const R=M[mi].filter(ok);if(!R.length)return null;
 /* a picture that is one still piece-grid copied straight from the sheet: show the whole picture (up to 128x128),
    not only the part the grid covers (Talonflame's wing tip and tail) */
 let C2=C;for(const r of R){const a=N.A[r.a],c=a.fr[0].c;if(!a.fr.every(f=>f.c===c&&!f.rot&&f.sx===4096&&f.sy===4096))continue;const L=C[c];if(!L||!L.length||L.some(o=>o.fh||o.fv))continue;
  const dx=L[0].x-(L[0].t&31)*8,dy=L[0].y-(L[0].t>>5)*8;if(!L.some(o=>o.t===0)||!L.every(o=>o.x-(o.t&31)*8===dx&&o.y-(o.t>>5)*8===dy))continue;
  const inside=(x,y)=>L.some(o=>{const sx=(o.t&31)*8,sy=(o.t>>5)*8;return x>=sx&&x<sx+o.w&&y>=sy&&y<sy+o.h});let out=0;
  for(let y=0;y<Math.min(128,sh.H)&&!out;y++)for(let x=0;x<128;x++)if(sh.px[y*256+x]&&!inside(x,y)){out=1;break}
  if(!out)continue;const G2=[];for(let gy=0;gy*32<Math.min(128,sh.H);gy++)for(let gx=0;gx<4;gx++)G2.push({x:dx+gx*32,y:dy+gy*32,w:32,h:32,t:gy*128+gx*4,pr:L[0].pr,fh:0,fv:0});
  if(C2===C)C2=C.slice();C2[c]=G2}
 C=C2;
 /* one idle loop: long enough for every piece's animation to come round (capped at 15 s) */
 const g=(a,b)=>b?g(b,a%b):a;let per=1,mx=1;for(const r of R){const a=N.A[r.a],d=durR(a,0,a.fr.length-1,1)+((a.pt===3||a.pt===4)?durR(a,a.fr.length-2,(a.pt===4?a.ls:0),-1):0);if(d>0){mx=Math.max(mx,d);per=per*d/g(per,d)}}if(per>900)per=mx;
 const same=(x,y)=>x.c===y.c&&x.rot===y.rot&&x.sx===y.sx&&x.sy===y.sy&&x.tx===y.tx&&x.ty===y.ty,still=R.every(r=>{const a=N.A[r.a];return a.fr.every(f=>same(f,a.fr[0]))});
 return{sh,C,N,R,per,still}}
function pGlobs(P,t){const G=[];for(const r of P.R){const a=P.N.A[r.a],f=a.fr[t==null?0:fSel(a,t)];if(!f||f.c>=P.C.length)continue;const an=f.rot*Math.PI/32768;for(const o of P.C[f.c])G.push({o,ox:r.x+f.tx,oy:r.y+f.ty,c:Math.cos(an),s:Math.sin(an),sx:f.sx/4096,sy:f.sy/4096,id:!f.rot&&f.sx===4096&&f.sy===4096,i:G.length})}
 G.sort((p,q)=>q.o.pr-p.o.pr||q.i-p.i);return G}
const W2=(g,lx,ly)=>[g.ox+lx*g.sx*g.c-ly*g.sy*g.s,g.oy+lx*g.sx*g.s+ly*g.sy*g.c];
function gBox(G,b){b=b||[1e9,1e9,-1e9,-1e9];for(const g of G){const o=g.o;for(const [lx,ly] of [[o.x,o.y],[o.x+o.w,o.y],[o.x,o.y+o.h],[o.x+o.w,o.y+o.h]]){const [X,Y]=W2(g,lx,ly);b[0]=Math.min(b[0],Math.floor(X));b[1]=Math.min(b[1],Math.floor(Y));b[2]=Math.max(b[2],Math.ceil(X));b[3]=Math.max(b[3],Math.ceil(Y))}}return b}
/* the area every frame of the idle loop fits in */
function pBox(P){let b=null;for(const r of P.R){const a=P.N.A[r.a];for(const f of a.fr){if(f.c>=P.C.length)continue;const an=f.rot*Math.PI/32768;b=gBox(P.C[f.c].map(o=>({o,ox:r.x+f.tx,oy:r.y+f.ty,c:Math.cos(an),s:Math.sin(an),sx:f.sx/4096,sy:f.sy/4096})),b)}}return b}
/* colour indices of the pose at tick t (null = the resting pose), in box b or its own bounds */
function composeP(P,t,b){const G=pGlobs(P,t);if(!G.length)return null;b=b||gBox(G);const x0=b[0],y0=b[1],W=b[2]-x0,H=b[3]-y0;if(W<1||H<1||W>256||H>256)return null;
 const px=new Uint8Array(W*H),sh=P.sh;
 const smp=(o,x,y)=>{if(x<0||y<0||x>=o.w||y>=o.h)return 0;const fx=o.fh?o.w-1-x:x,fy=o.fv?o.h-1-y:y,t2=o.t+(fy>>3)*32+(fx>>3),Y=(t2>>5)*8+(fy&7);return Y<sh.H?sh.px[Y*256+(t2&31)*8+(fx&7)]:0};
 for(const g of G){const o=g.o;
  if(g.id){const bx=g.ox+o.x-x0,by=g.oy+o.y-y0;for(let y=0;y<o.h;y++){const Y=by+y;if(Y<0||Y>=H)continue;for(let x=0;x<o.w;x++){const X=bx+x;if(X<0||X>=W)continue;const v=smp(o,x,y);if(v)px[Y*W+X]=v}}continue}
  const gb=gBox([g]);for(let Y=Math.max(0,gb[1]-y0-1);Y<Math.min(H,gb[3]-y0+1);Y++)for(let X=Math.max(0,gb[0]-x0-1);X<Math.min(W,gb[2]-x0+1);X++){const dx=X+x0-g.ox,dy=Y+y0-g.oy,ux=(dx*g.c+dy*g.s)/g.sx,uy=(-dx*g.s+dy*g.c)/g.sy,v=smp(o,Math.round(ux-o.x),Math.round(uy-o.y));if(v)px[Y*W+X]=v}}
 return{w:W,h:H,px,x0,y0}}
function compose(S,fi,sf){const back=sf>=9,P=back?pParts(S[fi+11],S[fi+13],S[fi+14],S[fi+15],S[fi+16]):pParts(S[fi+sf],S[fi+4],S[fi+5],S[fi+6],S[fi+7]);return P?composeP(P,null):null}
/* how alike two pictures are (0..1): same colours on the same spots, lined up by their top-left corner (±2 px) */
function pxSame(a,b){const bb=m=>{let x0=1e9,y0=1e9,x1=-1,y1=-1;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.px[y*m.w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1<0?null:[x0,y0,x1,y1]};
 const A=bb(a),B2=bb(b);if(!A||!B2)return 0;let best=0;
 for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){let same=0,all=0;const dx=B2[0]-A[0]+ox,dy=B2[1]-A[1]+oy;
  for(let y=Math.min(A[1],B2[1]-dy);y<=Math.max(A[3],B2[3]-dy);y++)for(let x=Math.min(A[0],B2[0]-dx);x<=Math.max(A[2],B2[2]-dx);x++){
   const p=x>=0&&y>=0&&x<a.w&&y<a.h?a.px[y*a.w+x]:0,X=x+dx,Y=y+dy,q=X>=0&&Y>=0&&X<b.w&&Y<b.h?b.px[Y*b.w+X]:0;if(p||q){all++;if(p===q)same++}}
  if(all&&same/all>best)best=same/all}
 return best}
/* a small bundle of files: count, lengths, data */
function pkMake(F){F=F.map(f=>f||new Uint8Array(0));const n=F.length,u=new Uint8Array(2+4*n+F.reduce((a,f)=>a+f.length,0));u[0]=n&255;u[1]=n>>8;let o=2+4*n;F.forEach((f,i)=>{const p=2+4*i;u[p]=f.length&255;u[p+1]=(f.length>>8)&255;u[p+2]=(f.length>>16)&255;u[p+3]=f.length>>>24;u.set(f,o);o+=f.length});return u}
function pkGet(u){if(!u||u.length<2)return[];const n=r16(u,0),out=[];let o=2+4*n;for(let i=0;i<n;i++){const l=r32(u,2+4*i);out.push(u.subarray(o,o+l));o+=l}return out}
/* stored picture: 'PXC1' + width + height + 4-bit colour indices */
function pxPack(m){let x0=m.w,y0=m.h,x1=-1,y1=-1;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.px[y*m.w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1>=0&&(x1-x0+1<m.w||y1-y0+1<m.h)){const w=x1-x0+1,h=y1-y0+1,px=new Uint8Array(w*h);for(let y=0;y<h;y++)px.set(m.px.subarray((y0+y)*m.w+x0,(y0+y)*m.w+x0+w),y*w);m={w,h,px}}
 const u=new Uint8Array(8+((m.w*m.h+1)>>1));u.set([80,88,67,49,m.w&255,m.w>>8,m.h&255,m.h>>8]);for(let i=0;i<m.w*m.h;i++)u[8+(i>>1)]|=i&1?m.px[i]<<4:m.px[i];return u}
function pxImg(f){if(f&&f.length>8&&f[0]===80&&f[1]===88&&f[2]===67&&f[3]===49){const w=r16(f,4),h=r16(f,6),px=new Uint8Array(w*h);for(let i=0;i<w*h;i++){const v=f[8+(i>>1)];px[i]=i&1?v>>4:v&15}return{w,h,px}}const p=px96(f);return p?{w:96,h:96,px:p}:null}
const pxCount=m=>{let n=0;for(const v of m.px)if(v)n++;return n};
/* ---------- the ROM: header, file names, file table; files read on demand ---------- */
async function romOpen(f){const rd=async(o,n)=>new Uint8Array(await f.slice(o,o+n).arrayBuffer());const h=await rd(0,0x200);if(h.length<0x200)throw 'rmNotNds';
const code=asc(h,12,4),fo=r32(h,0x40),fs=r32(h,0x44),ao=r32(h,0x48),as=r32(h,0x4C);
if(!fs||fs>0x1000000||!as||as>0x1000000||fo+fs>f.size||ao+as>f.size)throw 'rmNotNds';
const fnt=await rd(fo,fs),fat=await rd(ao,as),paths={};
const walk=(id,pre,dep)=>{if(dep>12)return;let p=r32(fnt,(id&0xfff)*8),fid=r16(fnt,(id&0xfff)*8+4);for(let g=0;g<5000&&p<fnt.length;g++){const b=fnt[p++];if(!b)break;const nm=asc(fnt,p,b&0x7f);p+=b&0x7f;if(b&0x80){const s=r16(fnt,p);p+=2;walk(s,pre+nm+'/',dep+1)}else paths[pre+nm]=fid++}};
walk(0xf000,'',0);
const file=async pth=>{const i=paths[pth];if(i==null)throw 'rmLayout';const s=r32(fat,i*8),e=r32(fat,i*8+4);if(e<s||e>f.size)throw 'rmLayout';return rd(s,e-s)};
const arm9=async()=>{const d=await rd(r32(h,0x20),r32(h,0x2C));return blz(d)||d};
const range=async(pth,o2,n)=>{const i=paths[pth];if(i==null)return null;const s=r32(fat,i*8),e=r32(fat,i*8+4);if(e<s||e>f.size||o2>=e-s)return null;return rd(s+o2,Math.min(n,e-s-o2))};
const head=async(pth,n)=>{const i=paths[pth];if(i==null)return null;const s=r32(fat,i*8),e=r32(fat,i*8+4);if(e<s||e>f.size)return null;return{size:e-s,d:await rd(s,Math.min(n,e-s))}};
const loc=pth=>{const i=paths[pth];if(i==null)return null;const s=r32(fat,i*8),e=r32(fat,i*8+4);return e>=s&&e<=f.size?[s,e]:null};
return{code,paths,file,arm9,head,range,loc,size:f.size}}
/* a short list of the ROM's files (path, size, first bytes, NARC member count), kept with the pictures:
   the hack's own animation frames for its newer sprites live somewhere in here */
async function romInv(R,nSpr){const out=[],L=Object.keys(R.paths).map(p=>[p,R.loc(p)]).filter(x=>x[1]).sort((a,b)=>a[1][0]-b[1][0]);for(const [p,[s0,e0]] of L){if(e0-s0<1048576){out.push([p,e0-s0,'',0]);continue}try{const h=await R.head(p,32);if(!h)continue;const d=h.d,mg=d.length>=4?String.fromCharCode(...d.subarray(0,4)).replace(/[^\x20-\x7e]/g,'.'):'';out.push([p,h.size,mg,mg==='NARC'&&d.length>=0x1c?r16(d,0x18):0])}catch(e){}if(out.length>4000)break}out.sort((a,b)=>a[0]<b[0]?-1:1);return{spr:nSpr,files:out}}
/* ---------- cries: the ROM's sound archive (SDAT) holds one wave archive per Pokémon, named WAVE_ARC_PV### (### = Pokédex number) ---------- */
function chunkRd(R,p,CH){CH=CH||16777216;const L=R.loc(p);if(!L)return async()=>null;const size=L[1]-L[0];let c0=-1,cb=null;
 return async(o,n)=>{if(o<0||n<=0||o+n>size)return null;if(cb&&o>=c0&&o+n<=c0+cb.length)return cb.subarray(o-c0,o-c0+n);if(n>CH)return R.range(p,o,n);cb=await R.range(p,o,Math.min(CH,size-o));c0=o;return cb?cb.subarray(0,n):null}}
async function sdatCries(rd){const h=await rd(0,0x40);if(!h||h.length<0x40||asc(h,0,4)!=='SDAT')return null;
 const so=r32(h,0x10),ss=r32(h,0x14),io=r32(h,0x18),is=r32(h,0x1c),fo=r32(h,0x20),fz=r32(h,0x24);if(!io||!fo||is>8e6||fz>8e6||ss>8e6)return null;
 const ib=await rd(io,is),fb=await rd(fo,fz);if(!ib||!fb||asc(ib,0,4)!=='INFO'||asc(fb,0,4)!=='FAT ')return null;
 const recI=r32(ib,8+3*4),nI=recI+4<=ib.length?r32(ib,recI):0;
 /* names of the wave archives (if the symbol block is there) */
 const names=[];if(so&&ss){const sb=await rd(so,ss);if(sb&&asc(sb,0,4)==='SYMB'){const rs=r32(sb,8+3*4),n=rs+4<=sb.length?r32(sb,rs):0;for(let i=0;i<n&&i<8000;i++){const no=r32(sb,rs+4+i*4);let t='';if(no){let p=no;while(p<sb.length&&sb[p]&&t.length<40)t+=String.fromCharCode(sb[p++])}names.push(t)}}}
 const pv=new Map();let first=-1;for(let i=0;i<names.length;i++){const m=/^WAVE_ARC_PV(\d+)$/.exec(names[i]);if(m){const n=+m[1];if(!pv.has(n))pv.set(n,i);if(n===1&&first<0)first=i}}
 const loc=i=>{if(i<0||i>=nI)return null;const eo=r32(ib,recI+4+i*4);if(!eo||eo+2>ib.length)return null;const e=12+r16(ib,eo)*16;if(e+8>fb.length)return null;const o=r32(fb,e),n=r32(fb,e+4);return n&&n<4e6?[o,n]:null};
 return{pv,first,count:nI,names,loc,rd}}
/* first sample of a wave archive: [type 0 PCM8 / 1 PCM16 / 2 IMA-ADPCM, sample rate, data] */
function swarWave(w){if(!w||w.length<0x3c||asc(w,0,4)!=='SWAR'||asc(w,0x10,4)!=='DATA')return null;const n=r32(w,0x38);if(!n||n>64)return null;const o=r32(w,0x3c);if(!o||o+12>w.length)return null;
 const type=w[o],rate=r16(w,o+2),lo=r16(w,o+6),ll=r32(w,o+8),len=Math.min(w.length-o-12,(lo+ll)*4);if(type>2||!rate||len<=0)return null;return{type,rate,data:w.subarray(o+12,o+12+len)}}
/* decode to samples in -1..1 */
const IMA_IDX=[-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8];
const IMA_STEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
function waveDecode(type,data){if(type===0){const o=new Float32Array(data.length);for(let i=0;i<data.length;i++){const v=data[i];o[i]=(v>127?v-256:v)/128}return o}
 if(type===1){const n=data.length>>1,o=new Float32Array(n);for(let i=0;i<n;i++){const v=data[i*2]|(data[i*2+1]<<8);o[i]=(v>32767?v-65536:v)/32768}return o}
 if(data.length<4)return new Float32Array(0);let pr=data[0]|(data[1]<<8);if(pr>32767)pr-=65536;let ix=Math.min(88,data[2]&127);const o=new Float32Array((data.length-4)*2);let k=0;
 for(let i=4;i<data.length;i++)for(const nib of [data[i]&15,data[i]>>4]){const st=IMA_STEP[ix];let df=st>>3;if(nib&1)df+=st>>2;if(nib&2)df+=st>>1;if(nib&4)df+=st;pr+=nib&8?-df:df;if(pr>32767)pr=32767;if(pr<-32768)pr=-32768;ix+=IMA_IDX[nib];if(ix<0)ix=0;if(ix>88)ix=88;o[k++]=pr/32768}
 return o}
/* all cries, by Pokédex number: kept as the ROM's own samples (small); null when the archive can't be read */
async function romCries(R,prog){const p=Object.keys(R.paths).find(x=>/\.sdat$/i.test(x));if(!p)return null;const T0=Date.now(),A=await sdatCries(chunkRd(R,p));if(!A||!A.pv.size)return null;
 /* which wave archive is whose: named ones, then the hack's newer Pokémon in the unnamed slots right after the original ones, in Pokédex order */
 const want=new Map();for(const [n,i] of A.pv)want.set(n,i);
 if(A.first>=0)for(let dex=650;dex<=1200;dex++){if(want.has(dex))continue;const i=A.first+dex-1;if(i>=A.count)break;if(A.names[i])continue;want.set(dex,i)}
 const L=[];for(const [dex,i] of want){const l=A.loc(i);if(l)L.push([dex,l[0],l[1]])}L.sort((a,b)=>a[1]-b[1]);
 const parts=[],M={};let off=0,c=0;
 for(const [dex,o,n] of L){if(Date.now()-T0>60000){console.warn('cries: too slow, stopped');break}const w=swarWave(await A.rd(o,n));if(prog&&!(++c%32))prog(c/L.length);if(!w||w.data.length>400000)continue;M[dex]=[off,w.data.length,w.type,w.rate];parts.push(w.data.slice());off+=w.data.length}
 /* check: a few cries decode to something that sounds (not silent, 0.2-6 s) */
 const u=new Uint8Array(off);let o=0;for(const x of parts){u.set(x,o);o+=x.length}
 let good=0,seen=0;for(const dex of [1,4,7,25,150,249,384,493,494,649]){const e=M[dex];if(!e)continue;seen++;const s2=waveDecode(e[2],u.subarray(e[0],e[0]+e[1])),sec=s2.length/e[3];let pk=0;for(let i=0;i<s2.length;i+=7)pk=Math.max(pk,Math.abs(s2[i]));if(sec>.15&&sec<8&&pk>.05)good++}
 if(!seen||good<seen*.7)return null;return{M,u}}
/* ---------- the hack's own animations (B2ST): whole 128x128 frames (4 bits a pixel, LZ-packed) and a list of [frame, how long] ---------- */
function b2stAt(d){if(!d||d.length<0x60)return -1;for(const o of [0x40,0])if(o+0x20<=d.length&&asc(d,o,4)==='B2ST')return o;return -1}
function b2stRead(d){const B0=b2stAt(d);if(B0<0)return null;const nf=r16(d,B0+6),fsz=r32(d,B0+8),nseq=r32(d,B0+0x18);if(!nf||nf>64||!nseq||nseq>4000||fsz!==8192)return null;
 const T=[];for(let i=0;i<nf+2;i++){if(B0+0x20+i*4+4>d.length)return null;T.push(r32(d,B0+0x20+i*4))}
 const seq=[];for(let i=0;i<nseq;i++){const o=B0+T[0]+i*4;if(o+4>d.length)return null;seq.push([r16(d,o),Math.max(1,r16(d,o+2))])}
 if(seq.some(x=>x[0]>=nf))return null;for(let k=0;k<=nf;k++)if(T[k+1]<T[k]||B0+T[k+1]>d.length)return null;return{B0,nf,T,seq,end:B0+T[nf+1]}}
/* what to keep from a sprite file: the animation without its empty tail; null when the file isn't one */
function b2stKeep(q){if(!q||q.length<0x60)return null;let d=q;if(d[0]===0x10||d[0]===0x11){try{d=lzD(d)}catch(e){return null}}const A=b2stRead(d);if(!A)return null;
 try{const f=lzD(d.subarray(A.B0+A.T[1],A.B0+A.T[2]));if(!f||f.length!==8192)return null}catch(e){return null}return d.slice(0,A.end)}
/* all frames as colour numbers (128x128 each) */
function b2stFrames(d){const A=b2stRead(d);if(!A)return null;const F=[];for(let k=0;k<A.nf;k++){const f=lzD(d.subarray(A.B0+A.T[k+1],A.B0+A.T[k+2]));if(!f||f.length<8192)return null;const px=new Uint8Array(16384);for(let i=0;i<8192;i++){px[i*2]=f[i]&15;px[i*2+1]=f[i]>>4}F.push(px)}return{F,seq:A.seq}}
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
/* the game's own icon (the DS menu shows it): 32x32, 16 colours, from the file's banner. Kept on this device only, for the home menu */
async function romIcon(f){const rd=async(o,n)=>new Uint8Array(await f.slice(o,o+n).arrayBuffer()),o=r32(await rd(0,0x200),0x68);if(!o||o+0x240>f.size)return null;const b=await rd(o,0x240);
const C=document.createElement('canvas');C.width=C.height=32;const x=C.getContext('2d'),D=x.createImageData(32,32);let on=0;
for(let i=0;i<1024;i++){const by=b[0x20+(i>>1)],c=i&1?by>>4:by&15,t=i>>6,px=(t%4)*8+i%8,py=(t>>2)*8+((i>>3)&7),p=r16(b,0x220+c*2),q=(py*32+px)*4;if(c)on++;[0,5,10].forEach((s,k)=>{const v=p>>s&31;D.data[q+k]=v<<3|v>>2});D.data[q+3]=c?255:0}
if(on<64)return null;x.putImageData(D,0,0);return C.toDataURL('image/png')}
async function romImport(f,prog){prog=prog||(()=>{});if(!RM)throw 'rmLayout';if(/\.(zip|7z|rar)$/i.test(f.name||''))throw 'rmZip';
const R=await romOpen(f);prog(5);try{const ic=await romIcon(f);if(ic)localStorage.setItem('home:ic-bb2',ic)}catch(e){console.warn('icon',e)}
const PR=narc(await R.file(RM.paths.personal));if(PR.length<RM.minPersonal)throw 'rmVanilla';
const P=PR.map(r=>({fi:r.length>0x1d?r16(r,0x1c):0,fs:r.length>0x1f?r16(r,0x1e):0,fc:r.length>0x20?r[0x20]:0}));prog(15);
let S=narc(await R.file(RM.paths.sprites));prog(60);const FB=formBlocks(P,S.length),g=RM.gfx;
/* the battle pose is used only if, for the original Pokémon, it comes out like their still pictures */
/* the battle pose (and back view) is used only if, for the original Pokémon, it comes out like their still pictures */
const chk=(f,sf)=>{const sc=[];for(let sp=3;sp<=649&&sc.length<45;sp+=14){const b=gfxBlock(sp);if(b==null)continue;const fi=spFile(b);let v=0;try{const st=px96(S[fi+f]),cm=compose(S,fi,sf);if(st&&cm)v=pxSame({w:96,h:96,px:st},cm)}catch(e){}sc.push(v)}sc.sort((a,b)=>a-b);return sc.length?sc[sc.length>>1]:0};
const pose=chk(0,2),POSE=pose>=0.7,poseB=chk(9,9),POSEB=poseB>=0.7;
const still=(f,cs)=>{if(!(cs[1]>=9?POSEB:POSE)||!f||!f.length)return f;let cm=null;try{cm=compose(S,cs[0],cs[1])}catch(e){}const st=px96(f);if(!cm||(st&&pxCount(cm)<pxCount({px:st})*0.4))return f;return pxPack(cm)};
const keys=MONS.map(m=>m.k),blk=new Map(),K={},parts=[],B=[];let off=0,bad=0;
const addBlock=b=>{if(blk.has(b))return blk.get(b);const fi=spFile(b),fe0=S[fi+g.female],fr=still(S[fi],[fi,2]),fe=fe0&&fe0.length&&S[fi+3]&&S[fi+3].length?still(fe0,[fi,3]):fe0,pa=S[fi+g.pal],ps=S[fi+g.shiny];
 const pn=pa&&pal16(pa),pz=(ps&&pal16(ps))||pn;if(!fr||!fr.length||!pn){blk.set(b,-1);return -1}
 const fem=fe&&fe.length&&(fe.length!==fr.length||fe.some((x,i)=>x!==fr[i]))?fe:null,i=B.length;
 /* pack: 0-4 front pieces (sheet, cells, animations, layouts, layout animations), 5 back picture, 6-10 back pieces, 11 file sizes,
    12-13 the hack's own frame-by-frame animation (front, back) */
 const E0=new Uint8Array(0),bk=S[fi+9]&&S[fi+9].length?still(S[fi+9],[fi,9]):E0,pk=pkMake([POSE?S[fi+2]:E0,POSE?S[fi+4]:E0,POSE?S[fi+5]:E0,POSE?S[fi+6]:E0,POSE?S[fi+7]:E0,bk,POSEB?S[fi+11]:E0,POSEB?S[fi+13]:E0,POSEB?S[fi+14]:E0,POSEB?S[fi+15]:E0,POSEB?S[fi+16]:E0,(()=>{const z=new Uint8Array(160);for(let j=0;j<20;j++){const q=S[fi+j]||E0,o2=j*8;z[o2]=q.length&255;z[o2+1]=(q.length>>8)&255;z[o2+2]=(q.length>>16)&255;z[o2+3]=q.length>>>24;for(let b2=0;b2<4&&b2<q.length;b2++)z[o2+4+b2]=q[b2]}return z})(),b2stKeep(S[fi+8])||E0,b2stKeep(S[fi+17])||E0]);
 B.push([off,fr.length,fem?fem.length:0,off+fr.length+(fem?fem.length:0)+64,pk.length,b]);parts.push(fr);if(fem)parts.push(fem);parts.push(pn,pz,pk);off+=fr.length+(fem?fem.length:0)+64+pk.length;blk.set(b,i);return i};
keys.forEach((k,j)=>{const [sp,fm]=k.split('-').map(Number);let i=-1;if(fm&&FB.has(k))i=addBlock(FB.get(k));if(i<0){const b=gfxBlock(sp);if(b!=null)i=addBlock(b)}if(i>=0)K[k]=i;else bad++;if(j%200===0)prog(60+Math.floor(25*j/keys.length))});
const u=new Uint8Array(off);let o=0;for(const x of parts){u.set(x,o);o+=x.length}
/* check the pictures really decode before keeping them */
let ok=0,tried=0;for(const i of Object.values(K).filter((x,j)=>j%25===0)){tried++;try{const [a,l]=B[i];if(pxImg(u.subarray(a,a+l)))ok++}catch(e){}}
if(!tried||ok<tried*0.9)throw 'rmBad';
const nS=S.length;S=null;parts.length=0;let nB2=0;for(const e of B){const P=pkGet(u.subarray(e[3],e[3]+e[4]));if(P[12]&&P[12].length)nB2++}
let IT=null;try{IT=await romItems(R)}catch(e){console.warn('item icons',e)}prog(95);
let CR=null;try{CR=await romCries(R,x=>prog(95+Math.min(3,x*3)))}catch(e){console.warn('cries',e)}prog(98);LASTR={R,f};
const meta={v:7,b2st:nB2,nSpr:nS,cries:CR?Object.keys(CR.M).length:0,cryB:CR?CR.u.length:0,pose:POSE?1:0,ps:Math.round(pose*100),poseB:POSEB?1:0,psB:Math.round(poseB*100),at:Date.now(),code:R.code,name:f.name||'',n:Object.keys(K).length,miss:bad,bytes:off+(IT?IT.u.length:0),items:IT?Object.keys(IT.I).length:0};return{meta,K,B,u,I:IT&&IT.I,iu:IT&&IT.u,N:IT&&IT.N,cry:CR}}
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
function sprUse(x){if(!x||!x.meta||!x.K||!x.B||!x.u)return false;SPR.u=x.u instanceof Uint8Array?x.u:new Uint8Array(x.u);SPR.B=x.B;SPR.K=x.K;SPR.meta=x.meta;SPR.I=x.I||null;SPR.N=x.N||null;SPR.iu=x.iu?(x.iu instanceof Uint8Array?x.iu:new Uint8Array(x.iu)):null;SPR.cry=x.cry&&x.cry.M?{M:x.cry.M,u:x.cry.u instanceof Uint8Array?x.cry.u:new Uint8Array(x.cry.u)}:null;SPR.cache.clear();ANI.cache.clear();SPR.on=1;return true}
/* read the stored pictures at start-up; never holds up the page for long */
function sprBoot(){if(!RM||!window.indexedDB)return Promise.resolve();return Promise.race([rmGet().then(x=>{if(x)sprUse(x)}).catch(()=>{}),new Promise(r=>setTimeout(r,2500))])}
/* ---------- drawing ---------- */
let SPCV=null;
function sprURL(k,sh,fem,tg,bk){if(!SPR.on)return null;const ck=k+(sh?'s':'')+(fem?'f':'')+(tg?'t':'')+(bk?'b':''),c=SPR.cache.get(ck);if(c!==undefined)return c;let url=null;
try{const i=SPR.K[k];if(i!=null){const [a,l,fl]=SPR.B[i],u=SPR.u,src=bk?pkPart(i,5):fem&&fl?u.subarray(a+l,a+l+fl):u.subarray(a,a+l),im=(!(fem&&fl)&&restPose(k,bk))||(src&&src.length?pxImg(src):null),px=im&&im.px,IW=im?im.w:96,IH=im?im.h:96;
 if(px){const po=a+l+fl+(sh?32:0),C=[];for(let j=0;j<16;j++){const v=r16(u,po+j*2),r=v&31,g=(v>>5)&31,b=(v>>10)&31;C.push([(r<<3)|(r>>2),(g<<3)|(g>>2),(b<<3)|(b>>2)])}
  let x0=IW,y0=IH,x1=-1,y1=-1;for(let y=0;y<IH;y++)for(let x=0;x<IW;x++)if(px[y*IW+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1>=0){const s=Math.min(160,Math.max(x1-x0+1,y1-y0+1,tg?22:36)+2),cx=(x0+x1+1)/2,cy=(y0+y1+1)/2,ox=Math.round(cx-s/2),oy=Math.round(cy-s/2);
   SPCV=SPCV||document.createElement('canvas');SPCV.width=s;SPCV.height=s;const ctx=SPCV.getContext('2d'),im=ctx.createImageData(s,s),D=im.data;
   for(let y=0;y<s;y++)for(let x=0;x<s;x++){const X=ox+x,Y=oy+y,v=X>=0&&Y>=0&&X<IW&&Y<IH?px[Y*IW+X]:0;if(v){const q=(y*s+x)*4,cc=C[v];D[q]=cc[0];D[q+1]=cc[1];D[q+2]=cc[2];D[q+3]=255}}
   ctx.putImageData(im,0,0);url=SPCV.toDataURL('image/png')}}}}catch(e){url=null}
SPR.cache.set(ck,url);return url}
const romHas=k=>!!(SPR.on&&SPR.K&&SPR.K[k]!=null);
/* a picture from anywhere: online (engine/webpics.js) or the visitor's ROM */
const webOn=k=>/^[23]$/.test(picSrc())&&webHas(k),sprHas=k=>webOn(k)||romHas(k);
/* ---------- battle: back views and the idle animation ---------- */
function pkPart(i,n){const e=SPR.B[i];if(!e||e[3]==null)return null;const f=pkGet(SPR.u.subarray(e[3],e[3]+e[4]))[n];return f&&f.length?f:null}
async function sprDbgData(q){const want=String(q||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),out={app:'bb2-guide',v:SPR.meta&&SPR.meta.v,meta:SPR.meta,at:new Date().toISOString(),mons:[]};if(!want.length||!SPR.on)return out;
 for(const [k,i] of Object.entries(SPR.K)){const m=BYK.get(k);if(!m)continue;const nm=[m.n,LP(m.n)].map(x=>String(x).toLowerCase());if(!want.some(w=>nm.some(x=>x===w||x.includes(w))))continue;
  const e=SPR.B[i],end=e[3]!=null?e[3]+e[4]:e[0]+e[1]+e[2]+64;out.mons.push({k,n:m.n,e,at:e[0],data:b64(SPR.u.subarray(e[0],end))});if(out.mons.length>=12)break}
 try{out.probe=await sprProbe(out.mons)}catch(err){out.probeErr=String(err)}
 return out}
async function sprDbgSave(q){const msg=$('#rmdm');if(msg)msg.textContent=tr('rmDbgWork');const d=await sprDbgData(q);if(!d.mons.length){if(msg)msg.textContent=tr('rmDbgNone');return}
 const txt=JSON.stringify(d),fn='bb2-sprite-data.json';let ok=false;
 if(window.claude&&window.claude.use){try{const dl=await window.claude.use('downloads');if(!dl)throw{code:'unavailable'};await dl.save({filename:fn,data:txt});ok=true}catch(e){if(msg)msg.textContent=tr(e&&e.code==='declined'?'rmDbgNo':'rmDbgFail');return}}
 if(!ok){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);ok=true}catch(e){}}
 if(msg)msg.textContent=ok?tr('rmDbgOk',d.mons.map(m=>LP(m.n)).join(', '))+(d.probe?'':' '+tr('rmDbgRom')):tr('rmDbgFail')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#rmdb');if(b){const i=$('#rmdn');sprDbgSave(i?i.value:'')}});
/* the resting pose straight from the stored pieces (front: pack 0-4, back: 6-10); null when there are none */
function partsOf(k,bk){const i=SPR.K[k];if(i==null)return null;const o=bk?6:0,f=[0,1,2,3,4].map(n=>pkPart(i,o+n));if(!f.every(Boolean))return null;try{return pParts(...f)}catch(e){return null}}
function restPose(k,bk){const P=partsOf(k,bk);if(!P)return null;try{return composeP(P,null)}catch(e){return null}}
let ACX=null;
const cryHas=dex=>!!(SPR.on&&SPR.cry&&SPR.cry.M&&SPR.cry.M[dex]);
const cryWake=()=>{if(!SPR.on||!SPR.cry)return;try{ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();if(ACX.state==='suspended')ACX.resume()}catch(e){}};
/* phones only let a page make sound after a tap: get the sound ready on any tap */
document.addEventListener('pointerdown',cryWake,true);
function cryPlay(dex,rate){const e=SPR.cry&&SPR.cry.M[dex];if(!e)return false;try{ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();if(ACX.state==='suspended')ACX.resume();
 const smp=waveDecode(e[2],SPR.cry.u.subarray(e[0],e[0]+e[1]));if(!smp.length)return false;const b=ACX.createBuffer(1,smp.length,e[3]);b.getChannelData(0).set(smp);const src=ACX.createBufferSource(),g=ACX.createGain();g.gain.value=.8;src.buffer=b;if(rate&&rate!==1)src.playbackRate.value=rate;src.connect(g);g.connect(ACX.destination);src.start();return true}catch(err){console.warn('cry',err);return false}}
const cryBtn=m=>m&&cryHas(m.d)?`<button type="button" class="cryb" data-cry="${m.d}" aria-label="${E(tr('cryA',LP(m.n)))}" title="${E(tr('cryA',LP(m.n)))}">🔊</button>`:'';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cry]');if(b){e.preventDefault();e.stopPropagation();cryPlay(+b.dataset.cry)}},true);
/* a NARC in the ROM read piece by piece: member count, sizes, one member */
async function narcOpen(R,p){const h=await R.range(p,0,0x20);if(!h||asc(h,0,4)!=='NARC'||asc(h,0x10,4)!=='BTAF')return null;const n=r16(h,0x18),ft=await R.range(p,0x1c,n*8),be=0x10+r32(h,0x14),nh=await R.range(p,be,8);if(!ft||!nh)return null;const gm=be+r32(nh,4),ds=gm+8;
 return{n,size:i=>r32(ft,i*8+4)-r32(ft,i*8),sizes:()=>{const a=new Uint32Array(n);for(let i=0;i<n;i++)a[i]=r32(ft,i*8+4)-r32(ft,i*8);return a},get:async i=>i<0||i>=n?null:R.range(p,ds+r32(ft,i*8),r32(ft,i*8+4)-r32(ft,i*8))}}
const b64=u=>{if(!u)return '';let t='';for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(t)};
/* more about the named Pokémon from the ROM picked in this visit: all 20 of its sprite files, the ROM's file list,
   and what the other large archives hold at its numbers (where the hack keeps its own animation frames) */
/* the sound archive's tables and a spread of its wave archives (to find where this ROM keeps the cries) */
async function sdatProbe(R){const p=Object.keys(R.paths).find(x=>/\.sdat$/i.test(x));if(!p)return null;const h=await R.range(p,0,0x40);if(!h||asc(h,0,4)!=='SDAT')return {p,bad:1};
 const blk=async(o,n)=>o&&n&&n<=4194304?R.range(p,o,n):null,so=r32(h,0x10),ss=r32(h,0x14),io=r32(h,0x18),is=r32(h,0x1c),fo=r32(h,0x20),fz=r32(h,0x24);
 const sb=await blk(so,ss),ib=await blk(io,is),fb=await blk(fo,fz),out={p,hdr:b64(h),symb:b64(sb),info:b64(ib),fat:b64(fb),raw:{}};
 if(ib&&fb&&asc(ib,0,4)==='INFO'){const recI=r32(ib,8+3*4),nI=r32(ib,recI);out.nWave=nI;const pick=new Set([0,1,2,3,4,5]);for(let j=0;j<40;j++)pick.add(Math.floor(j*nI/40));let tot=0;
  for(const i of [...pick].filter(i=>i<nI).sort((a,b)=>a-b)){const eo=r32(ib,recI+4+i*4);if(!eo||eo+2>ib.length)continue;const e=12+r16(ib,eo)*16;if(e+8>fb.length)continue;const o=r32(fb,e),n=r32(fb,e+4);if(!n||n>300000||tot+n>4e6)continue;tot+=n;out.raw[i]=b64(await R.range(p,o,n))}}
 return out}
async function sprProbe(mons){if(!LASTR||!RM)return null;const {R}=LASTR,out={inv:await romInv(R,null),blocks:{},big:[]};try{out.sdat=await sdatProbe(R)}catch(e){out.sdatErr=String(e)}
 const S=await narcOpen(R,RM.paths.sprites);if(S){out.spr=S.n;out.sprSizes=b64(new Uint8Array(S.sizes().buffer));for(const m of mons){const b=m.e[5];if(b==null)continue;const fi=spFile(b),files=[];for(let j=0;j<20;j++)files.push(b64(await S.get(fi+j)));out.blocks[m.k]={b,fi,files}}}
 let tot=0;for(const [p,size,mg,n] of out.inv.files){if(mg!=='NARC'||n<600||p===RM.paths.sprites)continue;const A=await narcOpen(R,p);if(!A)continue;const sz=A.sizes(),rec={p,n,sizes:b64(new Uint8Array(sz.buffer)),raw:{}};
  for(const m of mons){const sp=+m.k.split('-')[0],x=BYK.get(m.k),dex=x&&x.d,b=m.e[5];for(const i of new Set([sp,dex,b,sp-1,sp+1,dex-1,dex+1,b!=null?b*20:-1].filter(v=>v!=null&&v>=0&&v<n))){if(sz[i]>0&&sz[i]<=262144&&tot+sz[i]<=8e6){tot+=sz[i];rec.raw[i]=b64(await A.get(i))}}}
  out.big.push(rec)}
 return out}
const backHas=k=>romHas(k)&&!!pkPart(SPR.K[k],5);
const ANI={cache:new Map(),T0:performance.now(),on:0};
/* the pieces of one Pokémon (front or back), read once; null when the ROM import has none */
function aniParts(k,bk){const ck=k+(bk?'b':''),c=ANI.cache.get(ck);if(c!==undefined){ANI.cache.delete(ck);ANI.cache.set(ck,c);return c}let P=null;
 try{P=b2stParts(k,bk)}catch(e){P=null}if(P){ANI.cache.set(ck,P);if(ANI.cache.size>48)ANI.cache.delete(ANI.cache.keys().next().value);return P}
 try{P=partsOf(k,bk);if(P){const b=pBox(P);if(b&&b[2]-b[0]<=256&&b[3]-b[1]<=256){
  /* the area actually drawn over the idle loop, so the moving picture is as big as the still one */
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const ts=[null];for(let t=0;t<P.per;t+=Math.max(1,Math.floor(P.per/16)))ts.push(t);
  for(const t of ts){const m=composeP(P,t,b);if(!m)continue;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.px[y*m.w+x]){const X=x+m.x0,Y=y+m.y0;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}}
  if(x1<x0){P=null}else{const w=x1-x0+1,h=y1-y0+1,s=Math.max(w,h,36)+(P.still?10:2);P.box=[x0-Math.floor((s-w)/2),y0-Math.floor((s-h)/2),0,0];P.box[2]=P.box[0]+s;P.box[3]=P.box[1]+s;P.imgs=new Map()}}else P=null}}catch(e){P=null}
 ANI.cache.set(ck,P);if(ANI.cache.size>48)ANI.cache.delete(ANI.cache.keys().next().value);return P}
/* the hack's own frames for one Pokémon (front or back): box = the area any frame draws in */
function b2stParts(k,bk){const i=SPR.K[k];if(i==null)return null;const d=pkPart(i,bk?13:12);if(!d)return null;const A=b2stFrames(d);if(!A)return null;
 let x0=128,y0=128,x1=-1,y1=-1;for(const px of A.F)for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(px[y*128+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return null;const w=x1-x0+1,h=y1-y0+1,s=Math.max(w,h,36)+2,bx=x0-Math.floor((s-w)/2),by=y0-Math.floor((s-h)/2);
 let per=0;const at=[];for(const [f,du] of A.seq){for(let j=0;j<du;j++)at.push(f);per+=du}
 return{b2:1,F:A.F,at:Uint8Array.from(at),per,rest:A.seq[0][0],box:[bx,by,bx+s,by+s],imgs:new Map(),still:0}}
const moveOn=()=>!!LS.g('smove',1)&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function cardMove(img){const k=img.dataset.spr,bk=img.dataset.bk==='1'?1:0;if(!moveOn()||!img.isConnected||!aniHas(k,bk))return;const P=aniParts(k,bk);if(!P)return;const cv=document.createElement('canvas');cv.className=img.className;cv.dataset.ani=k;if(bk)cv.dataset.bk='1';if(img.dataset.sh)cv.dataset.sh='1';cv.setAttribute('role','img');cv.setAttribute('aria-label',img.alt||'');img.replaceWith(cv)}
const aniHas=(k,bk)=>romHas(k)&&!!aniParts(k,bk);
const aniF=()=>{const v=LS.g('smove',1);return v==='slow'?.55:v==='fast'?1.7:1};
const aniTick=()=>{const now=performance.now(),f=aniF();if(ANI.f!==f){ANI.base=(ANI.base||0)+((ANI.last||now)-(ANI.at||now))*(ANI.f||1);ANI.at=ANI.last||now;ANI.f=f}ANI.last=now;return Math.floor((ANI.base+(now-(ANI.at||(ANI.at=now)))*f)*60/1000)};
const aniSpeed=()=>aniTick();
function aniPal(k,sh){const i=SPR.K[k],[a,l,fl]=SPR.B[i],po=a+l+fl+(sh?32:0),C=[];for(let j=0;j<16;j++){const v=r16(SPR.u,po+j*2),r=v&31,g=(v>>5)&31,b=(v>>10)&31;C.push([(r<<3)|(r>>2),(g<<3)|(g>>2),(b<<3)|(b>>2)])}return C}
/* draw one canvas for the current moment of its idle loop; frames are kept once drawn */
function aniDraw(cv,t){const k=cv.dataset.ani,bk=cv.dataset.bk==='1',sh=cv.dataset.sh==='1',P=aniParts(k,bk);
 if(!P){const im=document.createElement('img');im.className=cv.className;im.alt=cv.getAttribute('aria-label')||'';im.dataset.spr=k;if(sh)im.dataset.sh='1';if(bk&&backHas(k))im.dataset.bk='1';cv.replaceWith(im);return}
 const fz=cv.dataset.fz==='1';
 if(P.b2){const fr=fz?P.rest:P.at[t%P.per],sig='f'+fr+(sh?'s':'');if(cv._sig===sig)return;cv._sig=sig;let img=P.imgs.get(sig);
  if(!img){const [bx,by,ex,ey]=P.box,w=ex-bx,h=ey-by,C=aniPal(k,sh),px=P.F[fr];img=cv.getContext('2d').createImageData(w,h);const D=img.data;
   for(let y=0;y<h;y++){const sy=by+y;if(sy<0||sy>=128)continue;for(let x=0;x<w;x++){const sx=bx+x;if(sx<0||sx>=128)continue;const v=px[sy*128+sx];if(v){const q=(y*w+x)*4,cc=C[v];D[q]=cc[0];D[q+1]=cc[1];D[q+2]=cc[2];D[q+3]=255}}}P.imgs.set(sig,img)}
  if(cv.width!==img.width){cv.width=img.width;cv.height=img.height}cv.getContext('2d').putImageData(img,0,0);return}
 if(P.still){/* no movement in the ROM data: breathe */const ph=fz?0:(t%96)/96,kk=Math.round((1-Math.cos(ph*2*Math.PI))/2*6)/6,sig='b'+kk+(sh?'s':'');if(cv._sig===sig)return;cv._sig=sig;
  const ck='base'+(sh?'s':'');let base=P.imgs.get(ck);if(!base){const m=composeP(P,null,P.box);if(!m)return;const C=aniPal(k,sh);base=document.createElement('canvas');base.width=m.w;base.height=m.h;const bx=base.getContext('2d'),id=bx.createImageData(m.w,m.h),D=id.data;let foot=0;for(let q=0;q<m.px.length;q++){const v=m.px[q];if(v){const cc=C[v];D[q*4]=cc[0];D[q*4+1]=cc[1];D[q*4+2]=cc[2];D[q*4+3]=255;foot=Math.max(foot,Math.floor(q/m.w)+1)}}bx.putImageData(id,0,0);base._foot=foot;P.imgs.set(ck,base)}
  if(cv.width!==base.width){cv.width=base.width;cv.height=base.height}const x=cv.getContext('2d'),sy=1+0.035*kk,f=base._foot;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingEnabled=false;x.setTransform(1,0,0,sy,0,f-f*sy-Math.round(kk));x.drawImage(base,0,0);x.setTransform(1,0,0,1,0,0);return}
 const tt=fz?null:t%P.per,sig=(fz?'rest':P.R.map(r=>fSel(P.N.A[r.a],tt)).join(','))+(sh?'s':'');if(cv._sig===sig)return;cv._sig=sig;
 let img=P.imgs.get(sig);if(!img){const m=composeP(P,tt,P.box);if(!m)return;const C=aniPal(k,sh),ctx=cv.getContext('2d');img=ctx.createImageData(m.w,m.h);const D=img.data;for(let q=0;q<m.px.length;q++){const v=m.px[q];if(v){const cc=C[v];D[q*4]=cc[0];D[q*4+1]=cc[1];D[q*4+2]=cc[2];D[q*4+3]=255}}if(P.imgs.size<240)P.imgs.set(sig,img)}
 if(cv.width!==img.width){cv.width=img.width;cv.height=img.height}cv.getContext('2d').putImageData(img,0,0)}
const ANIIO=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)e.target.dataset.vis='1';else delete e.target.dataset.vis}},{rootMargin:'80px'}):null;
function aniLoop(){if(!document.querySelector('canvas[data-ani]')){ANI.on=0;return}const cs=document.querySelectorAll(ANIIO?'canvas[data-ani][data-vis]:not([data-fz])':'canvas[data-ani]:not([data-fz])');const t=aniTick();cs.forEach(c=>aniDraw(c,t));requestAnimationFrame(aniLoop)}
function aniKick(){if(!ANI.on){ANI.on=1;requestAnimationFrame(aniLoop)}}
/* the picture for a battle: moving when wanted and possible, the back view for your own side */
function bsprTag(k,sh,alt,me,move,ko){if(webOn(k))return webBattle(k,sh,alt,me,move,ko);if(!romHas(k))return '';const bk=me&&backHas(k)?1:0,cls='bsp'+(bk?' bksp':'')+(ko?' ko':'');
 if(aniHas(k,bk)){const fz=ko||!move||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);return `<canvas class="${cls}" data-ani="${E(k)}"${sh?' data-sh="1"':''}${bk?' data-bk="1"':''}${fz?' data-fz="1"':''} role="img" aria-label="${E(alt||'')}"></canvas>`}
 if(bk){const u=sprURL(k,sh,0,0,1);if(u)return `<img class="${cls}" data-spr="${E(k)}"${sh?' data-sh="1"':''} data-bk="1" src="${u}" alt="${E(alt||'')}">`}
 return sprTag(k,sh,'bsp',alt)}
/* item icons: key = English item name, or a TM/HM (then the disc of its move's type) */
function itKey(n,mv){if(!n)return null;if(!SPR.on||!SPR.I)return webItem(n,mv);if(/^(TM|HM)\d/.test(n)){const M=MV[MVN[norm(mv||tmMove(n)||'')]];if(!M)return null;return SPR.I['tm:'+M.t]?'tm:'+M.t:SPR.I['tm:0']?'tm:0':null}const k=norm(n);return SPR.I[k]?k:null}
function itURL(key){if(key.startsWith('w:'))return webItemURL(key);const ck='i:'+key,c=SPR.cache.get(ck);if(c!==undefined)return c;let url=null;try{const e=SPR.I[key];if(e){const [a,l]=e,u=SPR.iu,P=ncgrPx(u.subarray(a,a+l),32);if(P&&P.w&&P.h){const po=a+l;SPCV=SPCV||document.createElement('canvas');SPCV.width=P.w;SPCV.height=P.h;const ctx=SPCV.getContext('2d'),im=ctx.createImageData(P.w,P.h),D=im.data;
 for(let i=0;i<P.w*P.h;i++){const v=P.px[i];if(v){const c16=r16(u,po+v*2),r=c16&31,g=(c16>>5)&31,b=(c16>>10)&31;D[i*4]=(r<<3)|(r>>2);D[i*4+1]=(g<<3)|(g>>2);D[i*4+2]=(b<<3)|(b>>2);D[i*4+3]=255}}ctx.putImageData(im,0,0);url=SPCV.toDataURL('image/png')}}}catch(e){url=null}SPR.cache.set(ck,url);return url}
function itemTag(n,mv){const k=itKey(n,mv);if(!k)return '';const c=SPR.cache.get('i:'+k);if(c===null)return '';return `<img class="iti" data-it="${E(k)}"${c?` src="${c}"`:''} alt="">`}
/* small pictures in lists: cropped tight so small Pokémon are still easy to recognise */
const mini=(k,sh)=>sprTag(k,sh?1:0,'mini','',1);
/* an <img> for a Pokémon picture ('' without pictures); already-drawn pictures go in at once, so redrawn screens don't flicker */
function sprTag(k,sh,cls,alt,tg,mv){if(webOn(k))return webTag(k,sh,cls,alt,mv);if(!romHas(k))return '';const c=SPR.cache.get(k+(sh?'s':'')+(tg?'t':''));if(c===null||SPR.cache.get(k+(sh?'s':''))===null)return '';return `<img${cls?` class="${cls}"`:''} data-spr="${E(k)}"${sh?' data-sh="1"':''}${tg?' data-tg="1"':''}${mv?' data-mv="1"':''}${c?` src="${c}"`:''} alt="${E(alt||'')}">`}
/* pictures are filled in when they come near the screen */
const SPIO=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){SPIO.unobserve(e.target);sprSet(e.target)}},{rootMargin:'400px'}):null;
function sprSet(img){if(img.dataset.it){const u=itURL(img.dataset.it);if(u)img.src=u;else img.remove();return}if(webOn(img.dataset.spr)){webSet(img);return}const u=sprURL(img.dataset.spr,img.dataset.sh==='1',img.dataset.fm==='1',img.dataset.tg==='1',img.dataset.bk==='1');if(u){img.src=u;if(img.dataset.mv)cardMove(img);return}const a=img.closest('a.pic[data-pk]'),m=a&&BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m);else img.remove()}
function sprQ(img){if(img.getAttribute('src'))return;if(SPIO)SPIO.observe(img);else sprSet(img)}
new MutationObserver(ms=>{if(!SPR.on&&!WP.d)return;for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;const cv=n.tagName==='CANVAS'&&n.dataset.ani?[n]:n.querySelectorAll?n.querySelectorAll('canvas[data-ani]'):[];if(cv.length){const t=aniTick();cv.forEach(c=>{aniDraw(c,t);if(ANIIO)ANIIO.observe(c)});aniKick()}if(n.tagName==='IMG'&&(n.dataset.spr||n.dataset.it))sprQ(n);else if(n.querySelector&&n.querySelector('img[data-spr],img[data-it]'))n.querySelectorAll('img[data-spr],img[data-it]').forEach(sprQ)}}).observe(document.documentElement,{childList:true,subtree:true});
/* swap the coloured number badges already on the page for pictures (and back) */
function sprRefresh(){if(BOSS.length){bosses();boxR();sugg();bxs()}document.querySelectorAll('a.pic[data-pk]').forEach(a=>{const m=BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m,{sh:a.dataset.sh==='1'})});document.querySelectorAll('img[data-spr]').forEach(sprQ);bigR();if(WORLDX&&tab==='w')WORLDX.render()}
/* ---------- settings ---------- */
let RMBUSY=0;
function rmR(m){const el=$('#rms'),x=$('#rmx'),dbg=$('#rmd');if(x)x.hidden=!SPR.on;const ps=$('#rmst');if(ps){const b=picBtn();ps.hidden=!b;ps.innerHTML=b}if(dbg)dbg.hidden=!(SPR.on&&SPR.meta&&SPR.meta.v>=5);if(el){const M=SPR.meta;el.innerHTML=SPR.on&&M?`✅ ${E(tr('rmOn',nf(M.n),(M.bytes/1048576).toFixed(1)))}${M.v<7?`<br><span class="mu">${E(tr(M.v<2?'rmAgain':M.v<3?'rmAgain3':M.v<4?'rmAgain4':M.v<5?'rmAgain5':M.v<6?'rmAgain6':'rmAgain7'))}</span>`:(M.items?` · ${E(tr('rmItems',nf(M.items)))}`:'')+` · ${E(tr(M.pose?'rmPoseOn':'rmPoseOff'))}`+(M.b2st?` · ${E(tr('rmB2st',nf(M.b2st)))}`:'')+(M.cries?` · ${E(tr('rmCries',nf(M.cries)))}`:M.v>=6&&M.pose!=null?` · ${E(tr('rmNoCries'))}`:'')}<span class="rmpv">${['495-0','498-0','501-0'].filter(sprHas).map(k=>`<img data-spr="${k}" alt="">`).join('')}</span>`:E(tr('rmNone'))}
const mm=$('#rmm');if(mm&&m!=null)mm.textContent=m}
function rmProg(p){const b=$('#rmb');if(!b)return;b.hidden=p==null;const i=b.querySelector('i');if(i)i.style.width=(p||0)+'%'}
let RMLASTF=null,RMPICK=0;
async function rmLoad(f){if(!f||RMBUSY)return;RMBUSY=1;RMLASTF=f;ANI.cache.clear();LASTR=null;rmR(tr('rmRead'));rmProg(1);
try{const x=await romImport(f,rmProg);sprUse(x);let kept=1;try{await rmPut(x)}catch(e){kept=0}LS.s('pst','2');picCls();rmProg(100);rmR(tr(kept?'rmDone':'rmTemp',nf(x.meta.n)));sprRefresh();if(SIMX&&SIMX.redraw)SIMX.redraw()}
catch(e){console.warn(e);const rk=typeof e==='string'&&e.startsWith('rm');rmR(tr(rk?e:'rmBad')+(rk?'':` (${String(e&&e.name||e).slice(0,40)})`))}finally{RMBUSY=0;setTimeout(()=>rmProg(null),600);rmReset()}}
/* a fresh, empty picker: picking the same file again always counts as a new pick */
function rmReset(){const i=$('#rmf');if(!i)return;try{i.value=''}catch(e){}if(i.value||(i.files&&i.files.length)){const n=i.cloneNode();i.replaceWith(n)}}
async function rmOff(){try{localStorage.removeItem('home:ic-bb2')}catch(e){}try{await rmDel()}catch(e){}SPR.on=0;SPR.u=SPR.B=SPR.K=SPR.meta=SPR.I=SPR.iu=SPR.N=SPR.cry=null;SPR.cache.clear();ANI.cache.clear();picCls();stKeep();LASTR=null;RMLASTF=null;RMBUSY=0;rmReset();document.querySelectorAll('canvas[data-ani]:not(.bsp)').forEach(c=>c.remove());
 const safe=f=>{try{f()}catch(e){console.warn(e)}};safe(()=>document.querySelectorAll('a.pic[data-pk]').forEach(a=>{const m=BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m)}));if(BOSS.length){safe(bosses);safe(boxR);safe(sugg);safe(bxs)}if(WORLDX&&tab==='w')safe(()=>WORLDX.render());if(SIMX&&SIMX.redraw)safe(()=>SIMX.redraw());safe(()=>bigR());rmR(tr('rmGone'))}
/* the file picker: phones don't always send 'change' (same file again, or the app's own picker), so also look when the page comes back */
const rmPicked=i=>{const f=i&&i.files&&i.files[0];if(f&&f!==RMLASTF)rmLoad(f)};
document.addEventListener('change',e=>{if(e.target.id==='rmf')rmPicked(e.target)});
document.addEventListener('input',e=>{if(e.target.id==='rmf')rmPicked(e.target)});
document.addEventListener('click',e=>{if(e.target.id!=='rmf')return;RMPICK=Date.now();if(!RMBUSY)try{e.target.value=''}catch(err){}},true);
const rmBack=()=>{if(!RMPICK||Date.now()-RMPICK>600000||RMBUSY)return;let n=0;const t=setInterval(()=>{const i=$('#rmf');if(RMBUSY||++n>12){clearInterval(t);return}if(i&&i.files&&i.files[0]&&i.files[0]!==RMLASTF){clearInterval(t);RMPICK=0;rmPicked(i)}},250)};
window.addEventListener('focus',rmBack);document.addEventListener('visibilitychange',()=>{if(!document.hidden)rmBack()});
document.addEventListener('click',e=>{const b=e.target.closest('#rmx,[data-rmgo]');if(!b)return;if(b.id==='rmx'){rmOff();return}GEAR=1;gearR();const v=$('#rmv');if(v)setTimeout(()=>v.scrollIntoView({block:'center',behavior:'smooth'}),50)});
