/* Pictures on the page: tags for Pokémon and items, filled in when they come near the screen. The addresses come from webpics.js */
const webOn=k=>!!picSrc()&&webHas(k),sprHas=webOn;
const moveOn=()=>!!LS.g('smove',1)&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
/* an <img> for a Pokémon picture ('' without one); already-drawn pictures go in at once, so redrawn screens don't flicker */
const sprTag=(k,sh,cls,alt,mv)=>webOn(k)?webTag(k,sh,cls,alt,mv):'';
/* small pictures in lists */
const mini=(k,sh)=>{const h=sprTag(k,sh?1:0,'mini','');return sh&&h?`<span class="msh">${h}${shinyB(E(tr('shiny')))}</span>`:h};
/* the picture for a battle: moving when wanted and possible, the back view for your own side */
const bsprTag=(k,sh,alt,me,move,ko)=>webOn(k)?webBattle(k,sh,alt,me,move,ko):'';
/* item icons: English item name, or a TM/HM (then the disc of its move's type) */
function itemTag(n,mv){const k=n&&webItem(n,mv);return k?`<img class="iti" data-it="${E(k)}" alt="">`:''}
const SPIO=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){SPIO.unobserve(e.target);sprSet(e.target)}},{rootMargin:'400px'}):null;
function sprSet(img){if(img.dataset.it){img.src=webItemURL(img.dataset.it);return}if(webOn(img.dataset.spr)){webSet(img);return}const a=img.closest('a.pic[data-pk]'),m=a&&BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m);else img.remove()}
function sprQ(img){if(img.getAttribute('src'))return;if(SPIO)SPIO.observe(img);else sprSet(img)}
new MutationObserver(ms=>{if(!WP.d)return;for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.tagName==='IMG'&&(n.dataset.spr||n.dataset.it))sprQ(n);else if(n.querySelector&&n.querySelector('img[data-spr],img[data-it]'))n.querySelectorAll('img[data-spr],img[data-it]').forEach(sprQ)}}).observe(document.documentElement,{childList:true,subtree:true});
/* swap the coloured number badges already on the page for pictures (and back) */
function sprRefresh(){if(BOSS.length){bosses();boxR();sugg();bxs()}document.querySelectorAll('a.pic[data-pk]').forEach(a=>{const m=BYK.get(a.dataset.pk);if(m)a.outerHTML=pic(m,{sh:a.dataset.sh==='1'})});document.querySelectorAll('img[data-spr]').forEach(sprQ);bigR();if(WORLDX&&tab==='w')WORLDX.render()}
/* ⚙️: the 2D/3D switch */
function rmR(){const ps=$('#rmst');if(ps){const b=picBtn();ps.hidden=!b;ps.innerHTML=b}}
/* cries (cries.js) */
window.cryKey=k=>{const m=BYK.get(k),x=WP.d&&WP.d.p[k];return m?[m.d,x&&x[0]]:null};
/* earlier versions could keep pictures from the player's own ROM in this browser: no longer used, so free the space */
if(!LS.g('romgone',0)&&window.indexedDB)try{indexedDB.deleteDatabase(G.storage+'rom');LS.s('romgone',1)}catch(e){}
