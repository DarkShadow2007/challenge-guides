/* Pokémon pictures without a ROM, 3D or 2D: still pictures in lists, moving ones in battle and on a Pokédex card, from Pokémon Showdown's public collection.
   pics.json says which file shows which Pokémon (made by tools/pics.js, for any game: set files.pics in the game's config).
   3D is the default, a button switches to 2D: the game's own sprites if the visitor has loaded a ROM (rom.js), else the DS style ones of the collection. From generation 6 on those are by the
   Smogon Sprite Project: free for non-profit use with credit and a link (credH in icons.js), so the credit line has to stay */
const WP={d:null,bad:new Set(),ok:new Map(),it:null};
const picWant=()=>LS.g('pst','3')==='2'?'2':'3';
/* where pictures come from right now: '3' and '2' online, 'rom' the visitor's ROM, '' none */
const picSrc=()=>WP.d&&picWant()==='3'?'3':SPR.on?'rom':WP.d?'2':'';
const picCls=()=>document.documentElement.classList.toggle('p3d',picSrc()==='3');
function webBoot(){if(!G.files.pics)return Promise.resolve();return Promise.race([fetch(G.files.pics).then(r=>r.ok?r.json():null).then(d=>{if(d){WP.d=d;WP.it=new Map(d.i.map(n=>[n.replace(/_/g,''),n]));picCls()}}).catch(()=>{}),new Promise(r=>setTimeout(r,4000))])}
/* addresses, best first. sh shiny, bk back view, mv moving */
const WPU='https://raw.githubusercontent.com/smogon/sprites/';
/* 2D: the generations 1-5 have still ones at PokéAPI (by Pokédex number), the collection only has their moving ones */
const WPA='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-v/black-white/';
const web2=u=>/\/gen5\/|\/generation-v\//.test(u),webBk=u=>/-b[-.]|\/back\//.test(u);
function webURLs(k,sh,bk,mv,two=picSrc()==='2'){const x=WP.d&&WP.d.p[k];if(!x)return[];const [n,b]=x,[st,v]=n.split('~'),f=(dir,ext,back,s)=>`${WPU}${WP.d.v}/src/${dir}/s${st}${back?'-b':''}${v?'-'+v:''}${s?'-s':''}.${ext}`,L=[];
if(two&&b&128){const g=b&256,d=/^(\d+)-0$/.exec(k),D=(s,m)=>{const q=!m&&g&&d&&+d[1]<650?`${WPA}${bk?'back/':''}${s?'shiny/':''}${d[1]}.png`:f('sprites/gen5',g?'gif':'png',bk,s);if(!L.includes(q))L.push(q)};for(const s of sh?[1,0]:[0]){if(mv)D(s,1);D(s,0)}}
if(two)mv=0;
const M=s=>{if(bk&&b&4)L.push(f('models','gif',1,s));else if(b&2)L.push(f('models','gif',0,s))};if(mv&&sh)M(1);
if(mv&&!sh)M(0);if(sh){if(b&8)L.push(f('champions','png',0,1));if(b&16)L.push(f('dex','png',0,1));if(b&32)L.push(f('previews/gen9','png',0,1));if(mv)M(0)}
if(b&1)L.push(x[2]?`${WPU}${WP.d.v}/src/minisprites/pokemon/home/s${x[2]}.png`:f('minisprites/pokemon/home','png'));if(b&8)L.push(f('champions','png'));if(b&16)L.push(f('dex','png'));if(b&32)L.push(f('previews/gen9','png'));if(b&2&&!L.length)L.push(f('models','gif'));
return[...new Set(L)]}
const webHas=k=>!!(WP.d&&WP.d.p[k]&&!WP.bad.has(k));
/* the still picture(s) of a Pokémon wherever they come from, for the team row (icons.js) */
const picURLs=(k,sh)=>picSrc()==='rom'?[sprURL(k,sh?1:0)||'']:webURLs(k,sh);
/* gm: never bigger than it is · tw2: 2D, drawn with sharp pixels · sof: a 3D picture standing in for a missing 2D one */
const webCls=u=>[u.endsWith('.gif')||web2(u)?'gm':'',web2(u)?'tw2':picSrc()==='2'?'sof':''].filter(Boolean);
const webLook=(i,u)=>{i.classList.remove('gm','tw2','sof');i.classList.add(...webCls(u));if(i.classList.contains('bsp'))i.classList.toggle('bksp',webBk(u))};
/* fills in an <img data-spr>; the big one on a Pokédex card (icons.js: bigMon) gets the moving model */
function webSet(i){const k=i.dataset.spr,mv=i.classList.contains('bgi')&&moveOn(),L=webURLs(k,i.dataset.sh==='1',(mv||picSrc()==='2')&&i.dataset.bk==='1',mv),u=L.shift();if(!u){webGone(i);return}i.dataset.f=L.join(' ');webLook(i,u);i.src=u}
function webGone(i){if(i.classList.contains('bgi')){if(romHas(i.dataset.spr))sprSet(i);else bigGone(i);return}const a=i.closest('a.pic[data-pk]'),m=a&&BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m,{sh:a.dataset.sh==='1'});else if(romHas(i.dataset.spr)&&!i.classList.contains('bsp')){i.classList.remove('gm','tw2','sof');sprSet(i)}else i.remove()}
/* back online: try the pictures that failed again */
addEventListener('online',()=>{if(WP.bad.size){WP.bad.clear();sprRefresh();if(tab==='h')stR()}});
const webTag=(k,sh,cls,alt,mv)=>{const u=mv?null:WP.ok.get(k+(sh?'s':''));cls=[cls,...(u?webCls(u):[])].filter(Boolean).join(' ');return `<img${cls?` class="${cls}"`:''} data-spr="${E(k)}"${sh?' data-sh="1"':''}${mv?' data-mv="1"':''}${u?` src="${u}"`:''} alt="${E(alt||'')}">`};
/* battle: front or back view, moving unless it is switched off */
function webBattle(k,sh,alt,me,move,ko){const L=webURLs(k,sh,me,move&&!matchMedia('(prefers-reduced-motion: reduce)').matches),u=L.shift();return u?`<img class="${['bsp',...webCls(u),webBk(u)?'bksp':'',ko?'ko':''].filter(Boolean).join(' ')}" data-spr="${E(k)}"${sh?' data-sh="1"':''} src="${u}" data-f="${L.join(' ')}" alt="${E(alt||'')}">`:''}
/* a picture that can't load: the next address, at the end the coloured badge */
document.addEventListener('error',e=>{const i=e.target;if(!i||i.tagName!=='IMG'||!i.src.startsWith(WPU)&&!i.src.startsWith(WPA))return;if(i.dataset.it){i.remove();return}if(!i.dataset.spr)return;const L=(i.dataset.f||'').split(' ').filter(Boolean),u=L.shift();i.dataset.f=L.join(' ');if(u){webLook(i,u);i.src=u;return}WP.bad.add(i.dataset.spr);WP.ok.delete(i.dataset.spr+(i.dataset.sh?'s':''));webGone(i)},true);
document.addEventListener('load',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&i.dataset.spr&&!i.dataset.mv&&!i.classList.contains('bsp')&&(i.src.startsWith(WPU)||i.src.startsWith(WPA)))WP.ok.set(i.dataset.spr+(i.dataset.sh?'s':''),i.src)},true);
/* item icons: the game's own if the ROM is loaded, else the collection's. TMs: a disc in the colour of the move's type (its icons for technical records) */
const WTM={Normal:'00',Fire:'02',Water:'03',Ice:'05',Fighting:'07',Electric:'08',Ground:'10',Psychic:'11',Bug:'18',Poison:'22',Dragon:'24',Steel:'31',Dark:'32',Ghost:'33',Grass:'65',Rock:'75',Flying:'89',Fairy:'90'};
const webItem=(n,mv)=>{if(!WP.it)return null;if(/^(TM|HM)\d/.test(n)){const M=MV[MVN[norm(mv||tmMove(n)||'')]],t=M&&WTM[TY[M.t]||M.t];return t?'w:tr'+t:null}const k=norm(n);return WP.it.has(k)?'w:'+WP.it.get(k):null},webItemURL=k=>`${WPU}${WP.d.v}/src/minisprites/items/i${k.slice(2)}.png`;
/* the 2D/3D button (⚙️ and the battle menu); picTog: the small one on a Pokédex card, shows where a tap leads */
window.picTog=()=>WP.d?`<button type="button" class="sm" data-pst="${picWant()==='3'?2:3}" data-ptog="1">${picWant()==='3'?'2D':'3D'}</button>`:'';
const picBtn=()=>WP.d?`<span class="tb sspd">${[['3','3D'],['2','2D']].map(([v,l])=>`<button type="button" class="sm${picWant()===v?' on':''}" data-pst="${v}" aria-pressed="${picWant()===v}">${l}</button>`).join('')}</span>`:'';
function picSet(v){LS.s('pst',v);picCls();WP.ok.clear();WP.bad.clear();document.querySelectorAll('[data-ptog]').forEach(b=>{b.outerHTML=picTog()});document.querySelectorAll('img[data-spr]:not(.bsp):not(.bgi)').forEach(i=>{i.removeAttribute('src');delete i.dataset.f;i.classList.remove('gm','tw2','sof')});sprRefresh();rmR();stKeep();if(tab==='h')stR();if(SIMX&&SIMX.redraw)SIMX.redraw()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pst]');if(b)picSet(b.dataset.pst)});
/* the big Pokémon on a Pokédex card: moving model online, the ROM's animation in 2D. While a model loads, the still picture stands in */
window.bigBack=k=>webOn(k)?picSrc()==='2'?!!(WP.d.p[k][1]&128):moveOn()&&!!(WP.d.p[k][1]&4):backHas(k);
window.bigPic=(k,sh,bk)=>{const m=BYK.get(k),w=webOn(k),s=w&&moveOn()&&picSrc()==='3'&&WP.d.p[k][1]&2?webURLs(k,sh)[0]:'';return `${s&&!s.endsWith('.gif')?`<img class="bmw" src="${s}" alt="" onerror="this.remove()">`:''}<img class="bgi${w?'':' px'}" data-spr="${E(k)}" data-mv="1"${sh?' data-sh="1"':''}${bk?' data-bk="1"':''} alt="${E((m?LP(m.n):'')+(sh?' · '+tr('shS'):''))}">`};
/* "Use without internet" (icons.js): every still picture of this game: Pokémon, items, TM discs, trainers */
window.offSet={g:G.id,mb:G.offline.mb,tr:(k,...a)=>E(tr(k,...a)),num:n=>n.toLocaleString(LOC()),files:()=>['../','data','world','fx','save','pics'].map(k=>G.files[k]||k).concat(G.offline.files,LANG==='en'?[]:G.files.names+LANG+'.json'),
alt:u=>G.trPicsAlt&&u.startsWith(G.trPics)?u.replace(G.trPics,G.trPicsAlt):'',pics:async()=>{if(!WP.d)throw 0;const T=new Set([...((await fetch(G.files.world).then(r=>r.text())).match(/"[0-9a-f]{16}"/g)||[]).map(x=>x.slice(1,-1)),...BOSS.map(b=>b.p).filter(Boolean)]);
const K=Object.keys(WP.d.p),X=K.filter(k=>WP.d.p[k][1]&128);
return[...K.map(k=>webURLs(k,0,0,0,false)[0]),...X.map(k=>webURLs(k,0,0,0,true)[0]),...X.map(k=>webURLs(k,0,1,0,true)[0]),...[...WP.d.i,...Object.values(WTM).map(n=>'tr'+n)].map(n=>webItemURL('w:'+n)),...[...T].map(h=>G.trPics+h+'.png')]}};
