// Exact checks of the rarer effects (Illusion, Parental Bond, Neutralizing Gas, primal weather, Commander...): node tools/bb2/rare_check.js bb2|champions (needs the local server on port 8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await p.route(/raw\.githubusercontent/,r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.alloc(0)}));
await p.goto('http://localhost:8765/'+process.argv[2]+'/');await p.waitForTimeout(3000);
const r=await p.evaluate(async(G)=>{const T=SIMX._test,X=T.X;const out=[];const ok=(n,c,x)=>out.push([c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x),c?'':'\n     '+T.B.log.map(l=>l[1]+':'+l[2].map(z=>z&&z.n||(typeof z==='object'?JSON.stringify(z).slice(0,40):z)).join(',')).join(' / ').slice(0,700)].join(' '));
 const BN=n=>[...X.BYK.values()].find(m=>m.n===n);if(!BN('Pikachu'))throw 'x';
 const M=(n,ab,it,mv)=>({m:BN(n),mv:mv.map(n=>({n})),nat:'Hardy',ev:[0,0,0,0,0,0],ab:{n:ab},i:it||'',lv:50});
 async function bt(F,A,D,seed){T.setOpp(0,0);T.setFmt(F);T.setAI(767,767);T.seed(seed||5);const fill={m:BN('Snorlax'),mv:[{n:'Facade'}],nat:'Hardy',ev:[0,0,0,0,0,0],ab:{n:'Immunity'},i:'',lv:50};
  await T.newBattle(1,1,[...A,fill,fill].slice(0,4),F==='s'?0:[0,1]);const B=T.B;if(B.fmt!==F)throw 'fmt '+B.fmt;B.quiet=0;B.over=0;B.turn=0;B.wx='';B.wxS='';B.gas=0;B.ter='';B.tr=0;B.log=[];
  const mk=(s,L)=>[...L,fill,fill].slice(0,4).map(v=>T.mon(s,v.m,50,v.nat,v.ev,v.ab.n,v.i,v.mv.map(x=>{const q=T.getMv(x.n);if(!q)throw 'nomove '+x.n;return q})));
  for(const [s,L] of [[0,A],[1,D]]){const sd=B.sides[s];sd.mons=mk(s,L);sd.act=F==='s'?[0]:[0,1];sd.a=0;sd.mega=1;for(const m of sd.mons)m.inT=0;}
  B.fab=1;return B}
 const mv=(m,k)=>m.mv.find(x=>x.n===k);const has=(B,k)=>B.log.some(l=>l[1]===k);
 let B,A,D;const go=async(k)=>{await T.doTurn({type:'move',mv:mv(T.B.sides[0].mons[T.B.sides[0].a],k)})};
 const sf=B=>B.sides[1];const P=f=>({type:'move',mv:f});let z;
 const F0=B=>{B.sides.forEach(sd=>sd.ord=null)};
 // Illusion: rebuild by sending in
 B=await bt('s',[M('Machamp','Guts','',['Close Combat','Splash'].slice(0,1))],[M('Zoroark','Illusion','',['Night Daze'])]);F0(B);{const sd=sf(B);sd.mons[3]=T.mon(1,BN('Garchomp'),50,'Hardy',[0,0,0,0,0,0],'Rough Skin','',[T.getMv('Earthquake'),T.getMv('Night Daze')]);T.sendIn(1,0,1,0);}
 z=sf(B).mons[0];ok('Zoroark disguised as last',z.ill===3,z.ill);ok('log shows the disguise',B.log[B.log.length-1][2][0].n==='Garchomp',B.log[B.log.length-1]);
 ok('masked: foe is Garchomp',T.masked(1,()=>z.n==='Garchomp'&&z.t.length===2)&&z.n==='Zoroark'&&z.ill===3);
 z.max=z.hp=9999;await T.doTurn(P(B.sides[0].mons[0].mv[0]));ok('hit breaks it',z.ill===null&&has(B,'lgIll'));
 B=await bt('s',[M('Machamp','Guts','',['Stockpile'])],[M('Zoroark','Illusion','',['Night Daze'])]);F0(B);T.sendIn(1,0,1,0);z=sf(B).mons[0];ok('disguise target',z.ill===sf(B).mons.length-1);await T.doTurn(P(B.sides[0].mons[0].mv[0]));ok('own move gives it away',z.illK===1&&has(B,'lgIllK'),z.illK);
 // Parental Bond
 B=await bt('s',[M('Mega Kangaskhan','Parental Bond','',['Facade'])],[M('Snorlax','Immunity','',['Stockpile'])]);A=B.sides[0].mons[0];D=sf(B).mons[0];z=T.est(A,D,A.mv[0]);A.ab='';const z0=T.est(A,D,A.mv[0]);ok('Parental Bond est x1.25',Math.abs(z.avg/z0.avg-1.25)<.02,[z.avg,z0.avg]);A.ab='parentalbond';D.max=D.hp=5000;await go('Facade');ok('2 hits',B.log.some(l=>l[1]==='lgHits'&&l[2][0]===2)&&Math.abs((5000-D.hp)/z.avg-1)<.75,[5000-D.hp,z]);
 // Opportunist, Mirror Herb, Adrenaline Orb, Mental Herb
 B=await bt('s',[M('Garchomp','Rough Skin','',['Swords Dance'])],[M('Espathra','Opportunist','Mirror Herb',['Stockpile'])]);await go('Swords Dance');ok('Opportunist + Mirror Herb copy +2 each',sf(B).mons[0].b[1]===4&&B.sides[0].mons[0].b[1]===2&&!sf(B).mons[0].it,[sf(B).mons[0].b,B.sides[0].mons[0].b]);
 B=await bt('s',[M('Incineroar','Intimidate','',['Taunt'])],[M('Snorlax','Immunity','Adrenaline Orb',['Stockpile'])]);T.entry(B.sides[0].mons[0]);ok('Adrenaline Orb',sf(B).mons[0].b[5]===1&&sf(B).mons[0].b[1]===-1);
 B=await bt('s',[M('Incineroar','Blaze','',['Taunt'])],[M('Snorlax','Immunity','Mental Herb',['Facade'])]);await go('Taunt');ok('Mental Herb',!sf(B).mons[0].taunt&&!sf(B).mons[0].it&&has(B,'lgTaunt'));
 B=await bt('s',[M('Golurk','Klutz','Life Orb',['Earthquake'])],[M('Snorlax','Immunity','',['Stockpile'])]);await go('Earthquake');ok('Klutz: no Life Orb',B.sides[0].mons[0].hp===B.sides[0].mons[0].max);
 B=await bt('s',[M('Garchomp','Rough Skin','',['Facade','Earthquake'])],[M('Kecleon','Color Change','',['Imprison'])]);sf(B).mons[0].mv.push(T.getMv('Facade'));B.sides[0].mons[0].st[5]=1;await go('Earthquake');ok('Color Change',sf(B).mons[0].t.join()===''+X.TI.Ground,sf(B).mons[0].t);
 B=await bt('s',[M('Garchomp','Rough Skin','',['Facade','Earthquake'])],[M('Snorlax','Immunity','',['Imprison'])]);sf(B).mons[0].mv.push(T.getMv('Facade'));sf(B).mons[0].impr=1;ok('Imprison blocks shared moves',T.usable(B.sides[0].mons[0]).map(x=>x.n).join()==='Earthquake');
 if(BN('Dondozo')&&G==='champions'){B=await bt('d',[M('Tatsugiri','Commander','',['Muddy Water']),M('Dondozo','Unaware','',['Wave Crash'])],[M('Snorlax','Immunity','',['Facade']),M('Snorlax','Immunity','',['Facade'])]);T.entry(B.sides[0].mons[0]);const [tt,dd]=B.sides[0].mons;ok('Commander: +2 all',tt.cmd===1&&dd.b.slice(1,6).every(x=>x===2),dd.b);const h=tt.hp;await T.doTurn(T.chooseAI(0));ok('Tatsugiri untouched, no action',tt.hp===h&&!B.log.some(l=>l[1]==='lgUse'&&l[2][0].n==='Tatsugiri'));dd.hp=1;dd.lastBy=null;T.hurt(dd,99);ok('comes back when Dondozo faints',!tt.cmd);
  B=await bt('d',[M('Oranguru','Telepathy','',['Instruct']),M('Garchomp','Rough Skin','',['Dragon Claw'])],[M('Snorlax','Immunity','',['Facade']),M('Snorlax','Immunity','',['Facade'])]);A=B.sides[0].mons;A[1].st[5]=900;A[0].st[5]=800;sf(B).mons.forEach(m=>m.max=m.hp=3000);await T.doTurn([P(A[0].mv[0]),{type:'move',mv:A[1].mv[0],tg:sf(B).mons[0]}]);ok('Instruct repeats',B.log.filter(l=>l[1]==='lgUse'&&l[2][0].n==='Garchomp').length===2);
  B=await bt('d',[M('Garchomp','Rough Skin','',['Quash']),M('Garchomp','Rough Skin','',['Dragon Claw'])],[M('Snorlax','Immunity','',['Facade']),M('Snorlax','Immunity','',['Facade'])]);A=B.sides[0].mons;A[0].st[5]=900;A[1].st[5]=1;sf(B).mons.forEach((m,i)=>{m.max=m.hp=3000;m.st[5]=i?50:100});await T.doTurn([{type:'move',mv:A[0].mv[0],tg:sf(B).mons[0]},{type:'move',mv:A[1].mv[0],tg:sf(B).mons[1]}]);const us=B.log.filter(l=>l[1]==='lgUse');ok('Quash: target last',us.length===4&&us[3][2][0].s===1&&us[2][2][0].s===0,us.map(l=>l[2][0].n+l[2][0].s));}
 // mega ability at once
 if(BN('Mega Charizard Y')){const st=Object.entries(X.MS).find(([k,v])=>X.BYK.get(k).n==='Mega Charizard Y')[1];B=await bt('s',[M('Charizard','Blaze',st,['Flamethrower'])],[M('Snorlax','Immunity','',['Stockpile'])]);B.sides[0].mega=0;await T.doTurn({type:'move',mv:B.sides[0].mons[0].mv[0],mega:1});ok('Mega Charizard Y brings sun when it Mega Evolves',B.wx==='sun'&&B.sides[0].mega===1,[B.wx,B.sides[0].mons[0].n]);}
 if(G==='bb2'){
  B=await bt('s',[M('Weezing','Neutralizing Gas','',['Facade'])],[M('Garchomp','Rough Skin','',['Facade'])]);T.fabSet();B.gas=1;T.entry(B.sides[0].mons[0]);ok('Gas suppresses',sf(B).mons[0].ab===''&&B.sides[0].mons[0].ab==='neutralizinggas');sf(B).mons[0].abN='';T.sendIn(0,1,0,0);
  B.sides[0].mons[0].hp=1;B=await bt('s',[M('Weezing','Neutralizing Gas','',['Facade'])],[M('Incineroar','Intimidate','',['Facade'])]);B.gas=1;T.entry(B.sides[0].mons[0]);T.hurt(B.sides[0].mons[0],9999);ok('Gas ends: ability back',sf(B).mons[0].ab==='intimidate'&&has(B,'lgGasEnd'));
  B=await bt('s',[M('Primal Kyogre','Primordial Sea','',['Surf'])],[M('Charizard','Drought','',['Flamethrower'])]);T.entry(B.sides[0].mons[0]);T.entry(sf(B).mons[0]);ok('Heavy rain stays, Fire fails',B.wx==='rain'&&T.est(sf(B).mons[0],B.sides[0].mons[0],sf(B).mons[0].mv[0]).max===0,B.wx);await T.doTurn({type:'switch',to:1});ok('ends when it leaves',B.wx==='',B.wx);
  B=await bt('s',[M('Mega Rayquaza','Delta Stream','',['Facade'])],[M('Mamoswine','Oblivious','',['Ice Beam'])]);const i0=T.est(sf(B).mons[0],B.sides[0].mons[0],sf(B).mons[0].mv[0]).avg;T.entry(B.sides[0].mons[0]);const i1=T.est(sf(B).mons[0],B.sides[0].mons[0],sf(B).mons[0].mv[0]).avg;ok('Delta Stream halves Ice',Math.abs(i1/i0-.5)<.05,[i0,i1]);
  B=await bt('s',[M('Oricorio','Dancer','',['Facade'])],[M('Garchomp','Rough Skin','',['Swords Dance'])]);await go('Facade');ok('Dancer copies Swords Dance',B.sides[0].mons[0].b[1]===2,B.sides[0].mons[0].b);
  B=await bt('s',[M('Wishiwashi','Schooling','',['Surf'])],[M('Snorlax','Immunity','',['Stockpile'])]);A=B.sides[0].mons[0];const a0=A.st[1];T.sendIn(0,0,1,0);ok('Schooling',A.st[1]>a0*2,[a0,A.st]);A.hp=Math.floor(A.max/5);await go('Surf');ok('...and back',A.st[1]===a0);
  B=await bt('s',[M('Minior','Shields Down','',['Facade'])],[M('Snorlax','Immunity','',['Thunder Wave'])]);A=B.sides[0].mons[0];T.sendIn(0,0,1,0);await go('Facade');ok('Minior shell: no status',!A.s);A.hp=Math.floor(A.max/3);await go('Facade');ok('core stats',A.st[5]>A.stM[5]);
  B=await bt('s',[M('Cramorant','Gulp Missile','',['Surf'])],[M('Snorlax','Immunity','',['Facade'])]);D=sf(B).mons[0];D.st[5]=1;A=B.sides[0].mons[0];A.max=A.hp=2000;D.max=D.hp=2000;await go('Surf');ok('Gulp Missile',D.b[2]===-1&&!A.gulp,D.b);
  B=await bt('s',[M('Mega Heatran','Molten Core','',['Flamethrower'])],[M('Garchomp','Rough Skin','',['Earthquake'])]);await go('Flamethrower');ok('Molten Core',B.sides[0].mons[0].ff===1&&B.sides[0].mons[0].hp===B.sides[0].mons[0].max);
 }
return out},process.argv[2]);
console.log(r.join('\n'),'\nERR',errs);await b.close()})();
