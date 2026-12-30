/* Save files of the games before Black and White (readSave in save.js reads Gen 5): one reader per generation, all of them give back what readSave does:
   all / party = Pokémon {pid, sp national number, form, item, exp, mv move numbers, lv, st, tid, sid, nat, ab, an ability slot, ev, iv, egg, sh}, badges, bbits (one bit per badge, order G.save.badges),
   clear = Champion beaten, name, hours, bag {tm, it}, tid. D = public/main/save/g<generation>.json (tools/main/saves.js): numbers of Pokémon and items, letters.
   Written from the games' own structures (pret disassemblies). A block only counts when its checksum is right, a Pokémon only when its numbers make sense. */
const SVG=(()=>{
const pop=b=>{let n=0;for(;b;b>>=1)n+=b&1;return n},hash=s=>{let h=0x811C9DC5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return h>>>0};
const text=(D,get,n,end)=>{let s='';for(let i=0;i<n;i++){const c=get(i);if(c===end)break;s+=(D&&D.ch&&D.ch[c])||'?'}return s.trim()};
const bagOf=(D,ids)=>{const B={tm:[],it:[]},seen=new Set();for(const id of ids){const n=id&&D&&D.it[id];if(!n||seen.has(n))continue;seen.add(n);B[/^(TM|HM)\d+$/.test(n)?'tm':'it'].push(n)}return B};
/* ---------- Gen 1 and 2: 32 KB, big-endian numbers; no personality value there, so owner, DVs and place stand in for it ---------- */
const root=x=>Math.min(255,Math.ceil(Math.sqrt(x)));
const dvs=v=>{const a=v>>12&15,d=v>>8&15,s=v>>4&15,c=v&15,h=(a&1)<<3|(d&1)<<2|(s&1)<<1|(c&1);return[h,a,d,c,c,s]};
const old=(u,o,F,sp,D)=>{const w=i=>u[o+i]<<8|u[o+i+1],mv=[0,1,2,3].map(i=>u[o+F.mv+i]),dv=w(F.dv),e=[0,1,2,3,4].map(i=>root(w(F.ev+i*2)));if(!sp||!mv[0]||mv.some(x=>x>251))return null;
const tid=w(F.id),iv=dvs(dv),lv=u[o+F.lv];if(lv<1||lv>100)return null;return{sp,form:0,item:F.it!=null?u[o+F.it]:0,exp:u[o+F.xp]<<16|u[o+F.xp+1]<<8|u[o+F.xp+2],mv,lv,st:null,tid,sid:0,pid:hash(tid+'|'+dv+'|'+(D.gr[sp]||0)),nat:0,ab:0,ev:[e[0],e[1],e[2],e[4],e[4],e[3]],iv:iv.map(x=>x*2),egg:0,sh:F.it!=null&&iv[2]===10&&iv[5]===10&&iv[3]===10&&(iv[1]&2)?1:0}};
/* the same key twice (two Pokémon with the same owner and DVs): keep both */
const uniq=L=>{const s=new Set();for(const r of L){while(s.has(r.pid))r.pid=(r.pid+1)>>>0;s.add(r.pid)}return L};
function g1(u,D){if(u.length<0x8000)return null;let s=0;for(let i=0x2598;i<0x3523;i++)s=(s+u[i])&255;if((~s&255)!==u[0x3523])return null;
const F={lv:3,mv:8,id:12,xp:14,ev:17,dv:27},P=Object.assign({},F,{lv:33}),M=0x25A3,sp=i=>D.sp[i]||0,party=[],box=[];
const n=u[0x2F2C];if(n<1||n>6)return null;for(let i=0;i<n;i++){const o=0x2F34+i*44,r=old(u,o,P,sp(u[o]),D);if(r){r.st=[1,2,3,5,5,4].map(k=>u[o+32+k*2]<<8|u[o+33+k*2]);r.pt=1;party.push(r)}}
const read=o=>{const c=u[o];if(c>20)return;for(let i=0;i<c;i++){const q=o+22+i*33,r=u[o+1+i]===u[q]&&old(u,q,F,sp(u[q]),D);if(r)box.push(r)}},cur=u[M+0x2A9],ci=cur&127;
read(0x30C0);if(cur&128)for(let b=0;b<12;b++)if(b!==ci)read((b<6?0x4000:0x6000)+(b%6)*0x462);
const bb=u[M+0x5F],ids=[];for(let i=0;i<20&&u[M+0x27+i*2]!==255&&i<u[M+0x26];i++)ids.push(u[M+0x27+i*2]);
return{party,all:uniq(party.concat(box)),badges:pop(bb),bbits:bb,clear:u[M+0x2AB]>0,name:text(D,i=>u[0x2598+i],8,0x50),hours:[u[M+0x74A],u[M+0x74C]],bag:bagOf(D,ids),tid:u[M+0x62]<<8|u[M+0x63],mo:parseInt([0,1,2].map(i=>u[M+0x50+i].toString(16).padStart(2,'0')).join(''),10)}}
const V2={gs:{pl:0x2009,end:0x2D69,chk:0x2D69,box:0x2D6C,w:0xD1A1,h:0xD1EB,m:0xD1ED,bd:0xD57C,tm:0xD57E,it:0xD5B7,cur:0xD8BC,hof:0xD683,pt:0xDA22,mo:0xD573},
crystal:{pl:0x2009,end:0x2B83,chk:0x2D0D,box:0x2D10,w:0xD47B,h:0xD4C4,m:0xD4C6,bd:0xD857,tm:0xD859,it:0xD892,cur:0xDB72,hof:0xD95E,pt:0xDCD7,mo:0xD84E}};
function g2(u,D,grp){if(u.length<0x8000)return null;const ok=X=>{let s=0;for(let i=X.pl;i<X.end;i++)s=(s+u[i])&0xFFFF;return s===(u[X.chk]|u[X.chk+1]<<8)&&u[0x2008]===99};
const kind=[grp==='crystal'?'crystal':'gs',grp==='crystal'?'gs':'crystal'].find(k=>ok(V2[k]));if(!kind)return null;const X=V2[kind],A=a=>X.pl+a-X.w;
const F={it:1,mv:2,id:6,xp:8,ev:11,dv:21,lv:31},party=[],box=[],p=A(X.pt),n=u[p];if(n<1||n>6)return null;
const put=(L,o,s,full)=>{if(s===0xFD)return;const r=old(u,o,F,u[o]<=251?u[o]:0,D);if(!r)return;if(full){r.pt=1;r.st=[1,2,3,5,6,4].map(k=>u[o+34+k*2]<<8|u[o+35+k*2])}L.push(r)};
for(let i=0;i<n;i++)put(party,p+8+i*48,u[p+1+i],1);
const read=o=>{const c=u[o];if(c<=20)for(let i=0;i<c;i++)put(box,o+22+i*32,u[o+1+i])},ci=u[A(X.cur)]&15;read(X.box);for(let b=0;b<14;b++)if(b!==ci)read((b<7?0x4000:0x6000)+(b%7)*0x450);
const bb=u[A(X.bd)]|u[A(X.bd)+1]<<8,bag=bagOf(D,[]),t=A(X.tm);for(let i=0;i<57;i++)if(u[t+i])bag.tm.push(i<50?'TM'+String(i+1).padStart(2,'0'):'HM'+String(i-49).padStart(2,'0'));
/* pockets one after the other: items (20 with amounts), key items (25), balls (12 with amounts); each starts with its count and ends with 255 */
const I=A(X.it),ids=[];for(let i=0;i<Math.min(20,u[I]);i++)ids.push(u[I+1+i*2]);const K=I+42;for(let i=0;i<Math.min(25,u[K]);i++)ids.push(u[K+1+i]);const B=K+27;for(let i=0;i<Math.min(12,u[B]);i++)ids.push(u[B+1+i*2]);bag.it=bagOf(D,ids).it;
return{party,all:uniq(party.concat(box)),badges:pop(bb),bbits:bb,clear:u[A(X.hof)]>0,name:text(D,i=>u[A(X.w)+2+i],8,0x50),hours:[u[A(X.h)]<<8|u[A(X.h)+1],u[A(X.m)]],bag,tid:u[A(X.w)]<<8|u[A(X.w)+1],mo:u[A(X.mo)]<<16|u[A(X.mo)+1]<<8|u[A(X.mo)+2],kind}}
/* ---------- Gen 3: two slots of 14 sectors, each with its number, checksum and a counter ---------- */
const O3=['GAEM','GAME','GEAM','GEMA','GMAE','GMEA','AGEM','AGME','AEGM','AEMG','AMGE','AMEG','EGAM','EGMA','EAGM','EAMG','EMGA','EMAG','MGAE','MGEA','MAGE','MAEG','MEGA','MEAG'];
function pk3(v,o,D,G3){const pid=v.getUint32(o,true),ot=v.getUint32(o+4,true),key=(pid^ot)>>>0,w=[];let s=0;if(!pid&&!ot)return null;for(let i=0;i<12;i++){const x=(v.getUint32(o+32+i*4,true)^key)>>>0;w.push(x);s=(s+(x&0xFFFF)+(x>>>16))&0xFFFF}
if(s!==v.getUint16(o+28,true))return null;const od=O3[pid%24],g=od.indexOf('G')*3,a=od.indexOf('A')*3,e=od.indexOf('E')*3,m=od.indexOf('M')*3,sp=D.sp[w[g]&0xFFFF];if(!sp)return null;const z=w[m+1],mv=[w[a]&0xFFFF,w[a]>>>16,w[a+1]&0xFFFF,w[a+1]>>>16];if(!mv[0]||mv.some(x=>x>354))return null;
return{pid,sp,form:sp===386?({firered:1,leafgreen:2,emerald:3}[G3]||0):0,item:w[g]>>>16,exp:w[g+1],mv,lv:0,st:null,tid:ot&0xFFFF,sid:ot>>>16,nat:pid%25,ab:0,an:z>>>31,egg:(z>>>30)&1,iv:[z&31,z>>>5&31,z>>>10&31,z>>>20&31,z>>>25&31,z>>>15&31],ev:[w[e]&255,w[e]>>>8&255,w[e]>>>16&255,w[e+1]&255,w[e+1]>>>8&255,w[e]>>>24],ml:w[m]>>>8&255}}
const V3={rs:{pc:0x234,fl:0x1220,bd:0x807,hof:0x804,bag:[[0x560,20],[0x5B0,20],[0x600,16],[0x640,64],[0x740,46]]},emerald:{pc:0x234,fl:0x1270,bd:0x867,hof:0x864,bag:[[0x560,30],[0x5D8,30],[0x650,16],[0x690,64],[0x790,46]]},frlg:{pc:0x34,fl:0xEE0,bd:0x820,hof:0x82C,bag:[[0x310,42],[0x3B8,30],[0x430,13],[0x464,58],[0x54C,43]]}};
function g3(u,D,grp,id){if(u.length<0xE000)return null;const v=new DataView(u.buffer,u.byteOffset,u.length);let best=null;
for(const b of [0,14]){const S=[];let c=-1;for(let i=b;i<b+14;i++){const o=i*4096;if(o+4096>u.length||v.getUint32(o+0xFF8,true)!==0x08012025)break;const n=v.getUint16(o+0xFF4,true);let s=0;for(let j=0;j<3968;j+=4)s=(s+v.getUint32(o+j,true))>>>0;if(n>13||((s&0xFFFF)+(s>>>16)&0xFFFF)!==v.getUint16(o+0xFF6,true))break;S[n]=o;c=v.getUint32(o+0xFFC,true)}
if(S.filter(x=>x!=null).length===14&&(!best||((c-best.c)|0)>0))best={S,c}}
if(!best)return null;const join=(a,b)=>{const r=new Uint8Array((b-a+1)*3968);for(let i=a;i<=b;i++)r.set(u.subarray(best.S[i],best.S[i]+3968),(i-a)*3968);return r},B2=join(0,0),B1=join(1,4),PC=join(5,13),v2=new DataView(B2.buffer),v1=new DataView(B1.buffer),vp=new DataView(PC.buffer);
const code=v2.getUint32(0xAC,true),kind=code===1?'frlg':code===0?'rs':'emerald',X=V3[kind],n=B1[X.pc],party=[],box=[];if(n<1||n>6)return null;
for(let i=0;i<n;i++){const o=X.pc+4+i*100,r=pk3(v1,o,D,id);if(!r)continue;r.lv=B1[o+84];const S=[0,1,2,4,5,3].map(k=>v1.getUint16(o+88+k*2,true));if(S.every(x=>x>0&&x<1000))r.st=S;r.pt=1;party.push(r)}
if(!party.length)return null;for(let i=0;i<420;i++){const r=pk3(vp,4+i*80,D,id);if(r)box.push(r)}
const bit=f=>B1[X.fl+(f>>3)]>>(f&7)&1;let bb=0;for(let i=0;i<8;i++)bb|=bit(X.bd+i)<<i;const ids=[];for(const [o,m] of X.bag)for(let i=0;i<m;i++)ids.push(v1.getUint16(o+i*4,true));
return{party,all:party.concat(box),badges:pop(bb),bbits:bb,clear:!!bit(X.hof),name:text(D,i=>B2[i],8,255),hours:[v2.getUint16(14,true),B2[16]],bag:bagOf(D,ids),tid:v2.getUint16(10,true),mo:(v1.getUint32(X.pc+0x25C,true)^(kind==='rs'?0:v2.getUint32(kind==='frlg'?0xF20:0xAC,true)))>>>0,kind}}
/* ---------- Gen 4: two halves of 256 KB; the block with the party and the one with the boxes each end with a footer (size, 0x20060623, CRC) ---------- */
function g4(u,D){if(u.length<0x40000)return null;const v=new DataView(u.buffer,u.byteOffset,u.length),BL=[];
for(let o=0;o+4<=Math.min(u.length,0x80000);o+=4){if(v.getUint32(o,true)!==0x20060623)continue;const n=v.getUint32(o-4,true);
/* Diamond, Pearl and Platinum: 20 bytes (magic at 12); HeartGold and SoulSilver: 16 bytes (magic at 8) */
for(const [len,at,crc] of [[20,12,18],[16,8,14]]){const e=o-at+len,s=e-n;if(n<0x4000||n>0x20000||s<0)continue;if(crc16(u,s,n-len)===v.getUint16(o-at+crc,true)){BL.push({s,n:n-len,c:v.getUint32(o-at,true),hg:len===16});break}}}
let P=null;for(const b of BL){for(let o=b.s;o<b.s+0x200;o+=4)if(v.getUint32(o,true)===6){const n=v.getUint32(o+4,true);if(n<1||n>6)continue;const r=pk5(v,o+8,o+8+236);if(r){if(!P||((b.c-P.b.c)|0)>0)P={b,o,n};break}}}
if(!P)return null;const half=x=>x.s<0x40000?0:1,hg=P.b.hg;let Q=null;for(const b of BL)if(b!==P.b&&b.hg===hg&&b.n>0x10000&&(!Q||((b.c-Q.c)|0)>0||(b.c===Q.c&&half(b)===half(P.b))))Q=b;
const fix=r=>{r.nat=r.pid%25;r.ha=0;r.ab&=255;return r},ok=r=>r&&r.sp<494&&r.mv.every(x=>x<468)&&!r.ev.some(x=>x>255),party=[],box=[];for(let i=0;i<P.n;i++){const r=pk5(v,P.o+8+i*236,P.o+8+(i+1)*236);if(ok(r)){r.pt=1;party.push(fix(r))}}
if(Q)for(let b=0;b<18;b++)for(let i=0;i<30;i++){const o=Q.s+(hg?b*4096:4+b*30*136)+i*136,r=pk5(v,o,o+136);if(ok(r)){r.lv=0;r.st=null;box.push(fix(r))}}
/* the trainer stands right before the party: Platinum leaves 4 more bytes between them */
const T=P.o-(!hg&&u[P.o-0x30+0x1C]===12?0x30:0x2C),game=u[T+0x1C],bb=u[T+0x1A]|(hg?u[T+0x1F]<<8:0),ids=[],g0=P.o+(hg?1460:T===P.o-0x30?1432:1428);
for(let i=0;i<(hg?486:476);i++)if(v.getUint16(g0+i*4+2,true))ids.push(v.getUint16(g0+i*4,true));
return{party,all:party.concat(box),badges:pop(bb),bbits:bb,clear:!!(u[T+0x1D]&1),name:text(D,i=>v.getUint16(T+i*2,true),8,0xFFFF),hours:[v.getUint16(T+0x22,true),u[T+0x24]],bag:bagOf(D,ids),tid:v.getUint16(T+16,true),mo:v.getUint32(T+20,true),game}}
return{1:g1,2:g2,3:g3,4:g4}})();
