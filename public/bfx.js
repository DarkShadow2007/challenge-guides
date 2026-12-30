/* What you see in a practice battle besides the Pokémon (sim.js, go-battle.js, and without a place also tcg-play.js; loaded after scene.js):
   BFX.field(scn, f, snow): weather, terrain, Trick Room and Gravity on the picture behind the battle (scene.js). f = {wx, ter, tr, grv} as shown right now; the layers stay as long as nothing changes.
   BFX.sides(ff, s, battle): what lies on each side (Stealth Rock, Spikes, Toxic Spikes, Sticky Web, Tailwind, the screens), around its Pokémon.
   BFX.state(ff, list, battle): burn, poison, sleep, paralysis, freeze and confusion on the Pokémon (or cards) that have them.
   BFX.use(o): a move on its way from o.a to o.ts (pictures of the Pokémon), in the colour and with the little shapes of its type. How it flies comes from the move's name (HOW), else from its type (BY).
   BFX.hit(el, type, big), guard, dodge, gain, drop, come, faint, glow: what happens at one Pokémon.
   BFX.root = where the battle field is on the page. BFX.snd = the sounds of all this (bsnd.js, loaded only when switched on; key bsnd, off at first).
   Everything is drawn with own shapes, nothing is taken from the games. o.f = speed (1 normal). Off with the switch in ☰ (key bfx on the device), and without movement for readers who asked their device for less movement. */
window.BFX = (() => {
  const KEY = 'bfx', calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let on = 1; try { on = localStorage.getItem(KEY) === '0' ? 0 : 1; } catch (e) {}
  const live = () => on && !calm() && !document.hidden;
  /* sounds: SN('hit', …) plays BSND.hit(…); works without the pictures too */
  const HERE = document.currentScript.src; let snd = 0, sLd = 0, root = '#sbt.fs .ff'; try { snd = localStorage.getItem('bsnd') === '1' ? 1 : 0; } catch (e) {}
  const sLoad = () => { if (sLd) return; sLd = 1; const e = document.createElement('script'); e.src = HERE.replace(/bfx\.js/, 'bsnd.js'); e.onerror = () => { sLd = 0; e.remove(); }; document.head.append(e); }, SN = (k, ...a) => { if (!snd || document.hidden) return; if (window.BSND) try { BSND[k](...a); } catch (e) { console.warn(e); } else sLoad(); };
  /* the types in the order of all data files: colour, light colour, small shape (box -10..10) */
  const T = [
    ['#b9b7a6', '#fff', '<path d="M0-9l2.6 6.4L9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6z"/>'],
    ['#e0502c', '#ffd9a0', '<path d="M-6-5q0-3 3-3h5q4 0 4 4v5q0 6-6 6t-6-5z"/><path d="M-3-8v6M0-8v6M3-8v6" stroke="#0003" stroke-width="1.2"/>'],
    ['#9cc8f5', '#fff', '<path d="M-9 4Q-2-9 9-6 2-3 0 1q-3 5-9 3z"/>'],
    ['#a34fd6', '#e6b8ff', '<circle r="7"/><circle cx="-2.5" cy="-2.5" r="2" fill="#fff" opacity=".7"/>'],
    ['#b07a3a', '#f0d29a', '<path d="M-8 3l3-8 7-2 6 5-2 7-8 3z"/><path d="M-5-5l5 4 2 9" stroke="#0003" fill="none"/>'],
    ['#a99a62', '#e9dfb4', '<path d="M-8 2l2-7 6-4 7 3 1 7-5 6-8-1z"/><path d="M0-9l1 8 7 0M1-1l-4 8" stroke="#0004" fill="none"/>'],
    ['#9fb42a', '#eaf59a', '<ellipse rx="4" ry="6.5"/><path d="M-3-2q-7-5-6 2t6 1zM3-2q7-5 6 2t-6 1z" fill="#fff" opacity=".8"/>'],
    ['#7a55b0', '#d9c0ff', '<path d="M-7 7V-1q0-8 7-8t7 8v8l-3.5-3L0 7l-3.5-3z"/><circle cx="-2.5" cy="-1.5" r="1.4" fill="#fff"/><circle cx="2.5" cy="-1.5" r="1.4" fill="#fff"/>'],
    ['#8fb3c6', '#fff', '<path d="M-8-3L0-8l8 5v6L0 8l-8-5z"/><path d="M-8-3l8 4 8-4M0 1v7" stroke="#fff9" fill="none"/>'],
    ['#ff6a1f', '#ffe066', '<path d="M0-10q1 5 5 8 3 3 1 7-2 4-6 4t-6-4q-2-5 2-8 0 3 2 3 3-4 2-10z"/><path d="M0 0q3 3 2 6-2 3-4 0-1-3 2-6z" fill="#ffe066"/>'],
    ['#3a93f0', '#c9ecff', '<path d="M0-9q7 8 7 12a7 6.5 0 0 1-14 0q0-4 7-12z"/><path d="M-3 3q0 3 3 3" stroke="#fff" stroke-width="1.5" fill="none"/>'],
    ['#4fb53a', '#d8f7a8', '<path d="M-9 6Q-8-8 9-8 9 7-5 6z"/><path d="M-9 8Q-2 0 5-4" stroke="#0004" fill="none"/>'],
    ['#ffcc1a', '#fffbd0', '<path d="M2-10l-8 11h5l-2 9 9-12H1z"/>'],
    ['#f2579a', '#ffd3ec', '<circle r="7" fill="none" stroke="currentColor" stroke-width="2.5"/><circle r="2.5"/>'],
    ['#5cd3ee', '#f0feff', '<path d="M0-9L5 0 0 9-5 0z"/><path d="M0-9v18M-5 0H5" stroke="#fff9" fill="none"/>'],
    ['#6a5cf0', '#cfd0ff', '<path d="M0-10q6 5 6 11 0 8-6 8t-6-8q0-3 3-5 0 3 2 3 2-3 1-9z"/>'],
    ['#4b3d57', '#b79ad0', '<path d="M5-9Q-7-7-6 2T7 8Q-1 6-1-1t6-8z"/>'],
    ['#f48fe0', '#fff0fc', '<path d="M0-9l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>']];
  const S = t => new Set(t.split(' '));
  /* first fit wins */
  const HOW = [
    ['quake', S('earthquake magnitude bulldoze earthpower fissure precipiceblades headlongrush stompingtantrum highhorsepower landswrath thousandwaves tectonicrage maxquake')],
    ['wave', S('surf muddywater waterspout lavaplume sludgewave wavecrash sparklingaria originpulse discharge splishysplash')],
    ['fall', S('rockslide rocktomb rockthrow avalanche iciclecrash dracometeor thunder stoneaxe smackdown stoneedge ancientpower skyattack maxrockfall maxlightning wildboltstorm meteorbeam powergem diamondstorm')],
    ['wind', S('blizzard heatwave hurricane icywind gust twister aeroblast bleakwindstorm fairywind petalblizzard sandsearstorm springtidestorm whirlwind aircutter leafstorm ominouswind silverwind powdersnow leaftornado fierydance magicalleaf razorleaf petaldance defog glaciate')],
    ['sound', S('hypervoice boomburst bugbuzz snarl screech growl sing overdrive clangingscales clangoroussoul uproar round roar supersonic metalsound echoedvoice disarmingvoice partingshot psychicnoise torchsong alluringvoice chatter relicsong nobleroar grasswhistle howl eeriespell')],
    ['beam', S('hyperbeam solarbeam icebeam aurorabeam signalbeam flashcannon moongeistbeam psybeam chargebeam triattack hydropump dragonpulse lightofruin prismaticlaser photongeyser steelbeam eternabeam dynamaxcannon fleurcannon oblivionwing simplebeam frostbreath burnup armorcannon twinbeam terastarstorm blastburn overheat psychoboost electroshot lusterpurge confuseray')],
    ['bolt', S('thunderbolt thundershock thunderwave electroweb shockwave risingvoltage magneticflux eerieimpulse zingzap')],
    ['ball', S('acidspray aurasphere barrage beakblast bulletseed eggbomb electroball energyball focusblast gyroball iceball magnetbomb mistball mudbomb octazooka pollenpuff pyroball rockblast rockwrecker searingshot seedbomb shadowball sludgebomb syrupbomb weatherball zapcannon moonblast hydrocannon spiritbreak sludge mudshot terrainpulse waterpulse willowisp terablast hiddenpower judgment scald')],
    ['bite', /bite|fang|crunch|jaw|fishiousrend|chomp/], ['slash', /slash|claw|blade|cutter|cut$|sword|scissor|cleave|scratch|edge$|razorshell|psychocut|aerialace|poison$|swipe/], ['hitin', /punch|kick|tail|strike|horn|peck|charge|tackle|headbutt|slam|ram$|ramming|wing|rush|press|hammer|combat|chop|blitz|drive|knockoff|bravebird|wrap|bind|stomp|leaf$|whip|pound|jab|uturn|voltswitch|flipturn|suckerpunch|shadowsneak|extremespeed|quickattack|playrough|outrage|wildcharge|drill|spin|body|bash|crash/]];
  /* what a type does if the name says nothing */
  const BY = ['ball', 'hitin', 'wind', 'ball', 'fall', 'fall', 'ball', 'ball', 'beam', 'stream', 'stream', 'stream', 'bolt', 'rings', 'beam', 'beam', 'rings', 'ball'];
  const how = o => { for (const [h, w] of HOW) if (w.has ? w.has(o.k) : o.c !== 2 && w.test(o.k)) return h; return o.con ? 'hitin' : BY[o.t] || 'ball'; };
  /* ---------- the stage: lies over the battle field, taps go through it ---------- */
  let ST = null;
  const stage = () => {
    const f = document.querySelector(root), pg = root[0] !== '#'; if (!f || document.querySelector('#sbt .sht')) return null; const r = f.getBoundingClientRect(); if (!r.width) return null;
    if (!ST || !ST.isConnected) { ST = document.createElement('div'); ST.className = 'bfx'; ST.setAttribute('aria-hidden', 'true'); document.body.append(ST); }
    if (ST.childElementCount > 160) return null; ST.classList.toggle('pg', pg); /* a field in the page scrolls with it */ ST.style.cssText = `left:${r.left + (pg ? scrollX : 0)}px;top:${r.top + (pg ? scrollY : 0)}px;width:${r.width}px;height:${r.height}px`; ST.r = r; return ST;
  };
  const at = el => { const r = el.getBoundingClientRect(); return {x:r.left - ST.r.left + r.width / 2, y:r.top - ST.r.top + r.height / 2, w:Math.max(40, Math.min(150, r.width))}; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const add = (html, x, y, w = 0, h = w) => { const e = document.createElement('i'); e.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`; e.innerHTML = html; ST.append(e); return e; };
  const glyph = (t, x, y, z, light) => { z *= 1.3; const [c, l, d] = T[t] || T[0]; const e = add(`<svg viewBox="-11 -11 22 22" fill="${light ? l : c}" style="color:${light ? l : c}">${d}</svg>`, x, y, z); return e; };
  const orb = (t, x, y, z) => { const [c, l] = T[t] || T[0], e = add('', x, y, z); e.style.borderRadius = '50%'; e.style.background = `radial-gradient(circle at 42% 40%,#fff,${l} 28%,${c} 62%,transparent 72%)`; e.style.filter = `drop-shadow(0 0 ${z / 5}px ${c})`; return e; };
  const go = (e, fr, ms, delay = 0, ease = 'linear', keep) => { const a = e.animate(fr, {duration:Math.max(1, ms), delay, easing:ease, fill:'both'}); if (!keep) { const x = () => e.remove(); a.onfinish = x; setTimeout(x, ms + delay + 400); } return a; };
  const move = (el, fr, ms, delay = 0, ease = 'ease-out') => el && el.animate && el.animate(fr, {duration:Math.max(1, ms), delay, easing:ease});
  const flash = (c, o, ms, d = 0) => { const e = add('', ST.r.width / 2, ST.r.height / 2, ST.r.width, ST.r.height); e.style.background = c; go(e, [{opacity:0}, {opacity:o, offset:.3}, {opacity:0}], ms, d); };
  const zig = (x0, y0, x1, y1, n, w) => { let d = `M${x0} ${y0}`; for (let i = 1; i < n; i++) { const k = i / n, a = rnd(-w, w), L = Math.hypot(x1 - x0, y1 - y0) || 1; d += `L${(x0 + (x1 - x0) * k - (y1 - y0) / L * a).toFixed(1)} ${(y0 + (y1 - y0) * k + (x1 - x0) / L * a).toFixed(1)}`; } return d + `L${x1} ${y1}`; };
  const full = h => add(`<svg viewBox="0 0 ${ST.r.width} ${ST.r.height}">${h}</svg>`, ST.r.width / 2, ST.r.height / 2, ST.r.width, ST.r.height);
  const line = (a, b, h, css) => { const L = Math.hypot(b.x - a.x, b.y - a.y), e = add('', a.x + L / 2, a.y, L, h); e.style.transformOrigin = '0 50%'; e.style.rotate = Math.atan2(b.y - a.y, b.x - a.x) + 'rad'; Object.assign(e.style, css); return e; };
  const shake = (px, ms, d = 0) => { const f = document.querySelector(root); move(f, [0, 1, -1, .7, -.6, .3, 0].map((k, i) => ({translate:`${k * px}px ${i % 2 ? k * px * .5 : 0}px`})), ms, d); };
  const fly = (t, a, b, z, ms, d, arc = 0, turn = 0, light) => { const e = glyph(t, a.x, a.y, z, light), dx = b.x - a.x, dy = b.y - a.y; go(e, [0, .25, .5, .75, 1].map((k, i) => ({translate:`${dx * k}px ${dy * k - Math.sin(k * Math.PI) * arc}px`, rotate:turn * k + 'deg', opacity:i ? 1 : .2, scale:i ? 1 : .4})), ms, d); };
  const lunge = (el, a, b, ms) => { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, q = Math.min(L * .55, 90), x = (b.x - a.x) / L * q, y = (b.y - a.y) / L * q; move(el, [{translate:'0 0'}, {translate:`${-x * .16}px ${-y * .16}px`, offset:.25}, {translate:`${x}px ${y}px`, offset:.62}, {translate:'0 0'}], ms, 0, 'ease-in-out'); };
  /* ---------- the ways a move gets there; ms = time until it lands ---------- */
  const W = {
    stream(t, a, b, ms) { for (let i = 0; i < 14; i++) fly(t, {x:a.x + rnd(-6, 6), y:a.y + rnd(-6, 6)}, {x:b.x + rnd(-22, 22), y:b.y + rnd(-20, 20)}, rnd(15, 30), ms * .62, i * ms * .034, rnd(-10, 16), rnd(-90, 90), i % 4 === 3); },
    ball(t, a, b, ms) { const e = orb(t, a.x, a.y, 46); go(e, [{scale:.1, opacity:.4}, {scale:.9, opacity:1, offset:.35, translate:'0 0'}, {scale:1, translate:`${b.x - a.x}px ${b.y - a.y}px`}], ms, 0, 'ease-in'); for (let i = 0; i < 6; i++) fly(t, a, b, rnd(9, 15), ms * .6, ms * (.36 + i * .05), rnd(-12, 12), 200); },
    beam(t, a, b, ms) { const [c, l] = T[t]; const o = orb(t, a.x, a.y, 34); go(o, [{scale:.2, opacity:0}, {scale:1.1, opacity:1, offset:.4}, {scale:.9, opacity:1, offset:.85}, {opacity:0}], ms * 1.2); const e = line(a, b, 22, {background:`linear-gradient(${c}00,${c} 22%,${l} 40%,#fff 50%,${l} 60%,${c} 78%,${c}00)`, borderRadius:'12px'}); go(e, [{transform:'scale(0,.3)', opacity:1}, {transform:'scale(1,1)', offset:.4}, {transform:'scale(1,1.25)', offset:.75, opacity:1}, {transform:'scale(1,0)', opacity:0}], ms * .85, ms * .35); for (let i = 0; i < 5; i++) fly(t, a, b, rnd(12, 18), ms * .4, ms * (.4 + i * .08), rnd(-16, 16), 120, 1); },
    bolt(t, a, b, ms) { const [c, l] = T[t]; for (let i = 0; i < 3; i++) { const d = zig(a.x, a.y, b.x + rnd(-10, 10), b.y + rnd(-10, 10), 9, 15), e = full(`<path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" opacity=".6"/><path d="${d}" fill="none" stroke="${l}" stroke-width="2.4" stroke-linejoin="round"/>`); go(e, [{opacity:0}, {opacity:1, offset:.1}, {opacity:.4, offset:.45}, {opacity:1, offset:.6}, {opacity:0}], ms * .42, ms * (.2 + i * .22)); } flash(l, .28, ms * .5, ms * .5); },
    rings(t, a, b, ms) { const [c, l] = T[t]; for (let i = 0; i < 5; i++) { const e = add('', a.x, a.y, 44); e.style.cssText += `;border:3px solid ${i % 2 ? l : c};border-radius:50%;box-shadow:0 0 10px ${c}`; go(e, [{scale:.2, opacity:0}, {scale:.6, opacity:1, offset:.3}, {scale:1.25, translate:`${b.x - a.x}px ${b.y - a.y}px`, opacity:.5}], ms * .64, i * ms * .08); } },
    sound(t, a, b, ms) { const [c, l] = T[t], r = Math.atan2(b.y - a.y, b.x - a.x); for (let i = 0; i < 5; i++) { const e = add(`<svg viewBox="-20 -20 40 40" fill="none" stroke="${i % 2 ? l : c}" stroke-width="2.6" stroke-linecap="round"><path d="M4-14Q16 0 4 14"/></svg>`, a.x, a.y, 60); go(e, [{rotate:r + 'rad', scale:.3, opacity:0}, {rotate:r + 'rad', scale:.8, opacity:1, offset:.3}, {rotate:r + 'rad', scale:2.2, translate:`${b.x - a.x}px ${b.y - a.y}px`, opacity:.2}], ms * .7, i * ms * .08); } },
    wind(t, a, b, ms) { const w = ST.r.width, s = b.x >= a.x ? 1 : -1; for (let i = 0; i < 16; i++) { const x = s > 0 ? -30 : w + 30, y = b.y + rnd(-60, 60); fly(t, {x, y:y + 20}, {x:s > 0 ? w + 30 : -30, y:y - 14}, rnd(13, 26), ms * .75, i * ms * .03, rnd(-20, 26), 360, i % 3 === 0); } for (let i = 0; i < 6; i++) { const e = add('', s > 0 ? -60 : w + 60, b.y + rnd(-50, 50), 130, 2.5); e.style.cssText += ';border-radius:9px;background:linear-gradient(90deg,transparent,#fffc,transparent)'; go(e, [{translate:'0 0'}, {translate:`${s * (w + 120)}px -12px`}], ms * .6, i * ms * .08); } },
    wave(t, a, b, ms) { const [c, l] = T[t], w = ST.r.width, up = b.y < a.y, h = 110, e = add(`<svg viewBox="0 0 360 110" preserveAspectRatio="none"><path d="M0 40q30-40 60 0t60 0 60 0 60 0 60 0 60 0v70H0z" fill="${c}" opacity=".85"/><path d="M0 52q30-40 60 0t60 0 60 0 60 0 60 0 60 0" fill="none" stroke="${l}" stroke-width="5"/></svg>`, w / 2, a.y + (up ? 60 : -60), w * 1.2, h); go(e, [{opacity:0, scale:'1 .3'}, {opacity:1, scale:'1 1', offset:.3}, {opacity:.9, scale:'1 1.1', translate:`${up ? 24 : -24}px ${b.y - a.y + (up ? -30 : 30)}px`, offset:.85}, {opacity:0, translate:`0 ${b.y - a.y + (up ? -50 : 50)}px`}], ms * 1.15, 0, 'ease-in-out'); },
    fall(t, a, b, ms) { if (t === 12) { const [c, l] = T[12]; for (let i = 0; i < 2; i++) { const d = zig(b.x + rnd(-20, 30), -10, b.x, b.y + 16, 7, 18), e = full(`<path d="${d}" fill="none" stroke="${c}" stroke-width="11" stroke-linejoin="round" opacity=".7"/><path d="${d}" fill="none" stroke="${l}" stroke-width="4.5" stroke-linejoin="round"/>`); go(e, [{opacity:0}, {opacity:1, offset:.15}, {opacity:.3, offset:.5}, {opacity:1, offset:.6}, {opacity:0}], ms * .5, ms * (.4 + i * .2)); } flash('#fff', .45, ms * .5, ms * .45); return; }
      for (let i = 0; i < 9; i++) { const x = b.x + rnd(-48, 48); fly(t, {x:x + rnd(-14, 14), y:-20}, {x, y:b.y + rnd(0, 34)}, rnd(20, 38), ms * .5, ms * (.12 + i * .045), 0, rnd(-160, 160)); } },
    quake(t, a, b, ms) { shake(9, ms, ms * .3); const y = Math.min(ST.r.height - 12, b.y + b.w * .42), [c, l] = T[t]; for (let i = 0; i < 2; i++) { const d = zig(b.x - 95, y + i * 8, b.x + 95, y + i * 8, 9, 7), e = full(`<path d="${d}" fill="none" stroke="#2a1a0c" stroke-width="5" opacity=".7"/><path d="${d}" fill="none" stroke="${l}" stroke-width="1.5"/>`); go(e, [{opacity:0}, {opacity:1, offset:.2}, {opacity:1, offset:.7}, {opacity:0}], ms, ms * .3); } for (let i = 0; i < 10; i++) { const x = b.x + rnd(-80, 80); fly(t, {x, y}, {x:x + rnd(-26, 26), y:y - rnd(-6, 16)}, rnd(13, 25), ms * .6, ms * (.35 + i * .03), rnd(30, 74), rnd(-200, 200)); } },
    hitin(t, a, b, ms, o) { lunge(o.a, a, b, ms * 1.35); for (let i = 0; i < 4; i++) fly(t, a, {x:b.x + rnd(-10, 10), y:b.y + rnd(-10, 10)}, rnd(11, 17), ms * .5, ms * (.3 + i * .05), rnd(-8, 8), 90); },
    slash(t, a, b, ms, o) { lunge(o.a, a, b, ms * 1.35); const [c, l] = T[t]; for (let i = 0; i < 3; i++) { const e = add(`<svg viewBox="-20 -20 40 40"><path d="M-18-15Q6-6 17 17 2-1-18-15z" fill="${l}" stroke="${c}" stroke-width="1.2"/></svg>`, b.x + (i - 1) * 15, b.y + (i - 1) * -5, b.w * 1.05); go(e, [{opacity:0, clipPath:'inset(0 100% 100% 0)'}, {opacity:1, clipPath:'inset(0 0 0 0)', offset:.45}, {opacity:0, clipPath:'inset(0 0 0 0)'}], ms * .5, ms * (.6 + i * .1)); } },
    bite(t, a, b, ms, o) { lunge(o.a, a, b, ms * 1.35); const [c, l] = T[t]; for (const s of [-1, 1]) { const e = add(`<svg viewBox="-20 -10 40 20"${s > 0 ? ' style="transform:scaleY(-1)"' : ''}><path d="M-19-8H19v5l-4 11-5-9-4 11-6-11-6 11-4-11-5 9-4-11z" fill="#fff" stroke="${c}" stroke-width="1.5"/></svg>`, b.x, b.y, b.w * 1.05, b.w * .52); go(e, [{translate:`0 ${s * 48}px`, opacity:0}, {translate:`0 ${s * 40}px`, opacity:1, offset:.35}, {translate:`0 ${s * 11}px`, opacity:1, offset:.7}, {translate:`0 ${s * 11}px`, opacity:0}], ms * .7, ms * .5, 'ease-in'); } for (let i = 0; i < 3; i++) fly(t, a, b, 14, ms * .4, ms * (.4 + i * .07)); },
    /* moves without damage: rings that rise at the user, or a few shapes that float over */
    self(t, a, b, ms) { const [c, l] = T[t]; for (let i = 0; i < 3; i++) { const e = add('', a.x, a.y + a.w * .4, a.w * 1.25, a.w * .4); e.style.cssText += `;border:3px solid ${i % 2 ? l : c};border-radius:50%;box-shadow:0 0 12px ${c}`; go(e, [{translate:'0 0', opacity:0}, {opacity:1, offset:.25}, {translate:`0 ${-a.w}px`, opacity:0}], ms * .8, i * ms * .16); } for (let i = 0; i < 7; i++) { const x = a.x + rnd(-a.w / 2, a.w / 2); fly(t, {x, y:a.y + 26}, {x, y:a.y - a.w * .7}, rnd(9, 16), ms * .7, rnd(0, ms * .4), 0, 90, i % 2); } },
    float(t, a, b, ms) { for (let i = 0; i < 9; i++) fly(t, a, {x:b.x + rnd(-26, 26), y:b.y + rnd(-24, 24)}, rnd(11, 19), ms * .75, i * ms * .035, rnd(10, 50), 180, i % 3 === 0); }
  };
  const F = {
    /* o = {k move, t type, c 0 status 1 physical 2 special, con contact, a picture of the user, ts pictures of the targets, f speed} */
    use(o) {
      if (snd) SN('use', o.c ? how(o) : '', T[o.t] ? o.t : 0, o.c, o.f || 1); if (!live() || !o.a || !stage()) return; const a = at(o.a), L = (o.ts || []).filter(Boolean), t = T[o.t] ? o.t : 0, ms = 640 * (o.f || 1);
      if (!L.length || !o.c && L[0] === o.a) return W.self(t, a, a, ms); const h = o.c ? how(o) : HOW.find(x => x[1].has && x[1].has(o.k)) ? how(o) : 'float', one = {quake:1, wave:1, wind:1, hitin:1, slash:1, bite:1}[h];
      L.forEach((e, i) => { if (h === 'wave' && i || h === 'wind' && i || h === 'quake' && i > 1) return; W[one && i && o.a !== e && /hitin|slash|bite/.test(h) ? 'ball' : h](t, a, at(e), ms, o); });
    },
    /* a fast attack in GO: one small shape */
    jab(a, b, t, f = 1) { SN('dodge'); if (!live() || !a || !b || !stage()) return; const p = at(a), q = at(b); fly(T[t] ? t : 0, p, {x:q.x + rnd(-14, 14), y:q.y + rnd(-14, 14)}, 17, 260 * f, 0, rnd(-14, 14), 200); },
    hit(el, t, big, f = 1) {
      SN('hit', t, big); if (!live() || !el || !stage()) return; const p = at(el), [c, l] = T[t] || T[0], n = big ? 12 : 8, R = p.w * (big ? .95 : .7), ms = 420 * f;
      const e = add('', p.x, p.y, R * 1.5); e.style.cssText += `;border-radius:50%;background:radial-gradient(circle,#fff,${l} 25%,${c}aa 45%,transparent 70%)`; go(e, [{scale:.2, opacity:1}, {scale:1, opacity:.9, offset:.4}, {scale:1.25, opacity:0}], ms);
      for (let i = 0; i < n; i++) { const w = i / n * 6.283 + rnd(-.2, .2), g = glyph(t, p.x, p.y, rnd(12, big ? 27 : 20), i % 3 === 0); go(g, [{scale:.4, opacity:1}, {translate:`${Math.cos(w) * R}px ${Math.sin(w) * R}px`, rotate:rnd(-180, 180) + 'deg', scale:1, opacity:0}], ms * rnd(.9, 1.4), 0, 'ease-out'); }
      move(el, [0, 1, -1, .7, -.5, 0].map((k, i) => ({translate:k * (big ? 11 : 7) + 'px 0', opacity:i === 1 || i === 3 ? .45 : 1})), ms); if (big) shake(6, ms);
    },
    guard(el, f = 1) { SN('guard'); if (!live() || !el || !stage()) return; const p = at(el), z = p.w * 1.45, e = add(`<svg viewBox="-20 -20 40 40"><path d="M0-18L16-9V9L0 18-16 9V-9z" fill="#7fd6ff" fill-opacity=".35" stroke="#e8fbff" stroke-width="1.6"/><path d="M0-18V18M-16-9L16 9M16-9L-16 9" stroke="#fff" stroke-opacity=".5"/></svg>`, p.x, p.y, z); go(e, [{scale:.4, opacity:0}, {scale:1.05, opacity:1, offset:.25}, {scale:1, opacity:1, offset:.7}, {scale:1.15, opacity:0}], 720 * f); },
    dodge(el, f = 1) { SN('dodge'); if (live() && el) move(el, [{translate:'0 0'}, {translate:'26px -4px', opacity:.6, offset:.35}, {translate:'26px -4px', opacity:.6, offset:.6}, {translate:'0 0'}], 480 * f); },
    /* stats up / down */
    stat(el, up, f = 1) { SN('stat', up); if (!live() || !el || !stage()) return; const p = at(el), c = up ? '#ff8a3c' : '#5b9dff'; for (let i = 0; i < 7; i++) { const e = add(`<svg viewBox="-10 -10 20 20"${up ? '' : ' style="transform:scaleY(-1)"'}><path d="M0-9L8 1H3v8h-6V1h-5z" fill="${c}" stroke="#fff" stroke-width="1.4"/></svg>`, p.x + rnd(-p.w * .5, p.w * .5), p.y + (up ? 1 : -1) * p.w * .3, rnd(13, 20)); go(e, [{opacity:0}, {opacity:1, offset:.3}, {opacity:0, translate:`0 ${(up ? -1 : 1) * p.w * .8}px`}], 560 * f, i * 45 * f); } },
    heal(el, f = 1) { SN('heal'); if (!live() || !el || !stage()) return; const p = at(el); for (let i = 0; i < 9; i++) { const e = add('<svg viewBox="-10 -10 20 20"><path d="M-3-8h6v5h5v6H3v5h-6V3h-5v-6h5z" fill="#5fe08a" stroke="#fff" stroke-width="1.2"/></svg>', p.x + rnd(-p.w * .5, p.w * .5), p.y + rnd(0, p.w * .4), rnd(10, 18)); go(e, [{opacity:0, scale:.4}, {opacity:1, scale:1, offset:.35}, {opacity:0, translate:`0 ${-p.w * .7}px`}], 620 * f, i * 40 * f); } },
    come(el, f = 1) { SN('come'); if (!live() || !el || !stage()) return; const p = at(el), e = add('', p.x, p.y, p.w * 1.6); e.style.cssText += ';border-radius:50%;background:radial-gradient(circle,#fff 20%,#ffd9d0 45%,transparent 70%)'; go(e, [{scale:.1, opacity:1}, {scale:1, opacity:.95, offset:.4}, {scale:1.2, opacity:0}], 520 * f); for (let i = 0; i < 8; i++) { const w = i * .785, g = glyph(0, p.x, p.y, 13, 1); go(g, [{scale:.4}, {translate:`${Math.cos(w) * p.w}px ${Math.sin(w) * p.w}px`, opacity:0, scale:1}], 560 * f, 60 * f, 'ease-out'); } move(el, [{scale:.1, opacity:0}, {scale:1.12, opacity:1, offset:.7}, {scale:1, opacity:1}], 480 * f); },
    faint(el, f = 1) { SN('faint'); if (live() && el && el.animate) move(el, [{translate:'0 0', opacity:1}, {translate:'0 -6px', opacity:1, offset:.25}, {translate:'0 46px', opacity:0, offset:.85}, {translate:'0 0', opacity:0, offset:.86}, {translate:'0 0'}], 900 * f, 0, 'ease-in'); },
    /* Mega Evolution, Terastallization, Z-Moves, Dynamax: c = colours */
    glow(el, c = ['#ff6ad5', '#ffd166', '#6be3ff', '#8dff9e'], f = 1) { SN('glow'); if (!live() || !el || !stage()) return; const p = at(el), ms = 900 * f, e = add('', p.x, p.y, p.w * 2.1); e.style.cssText += `;border-radius:50%;background:conic-gradient(${c.concat(c[0]).join(',')});-webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%)`; go(e, [{scale:1.5, opacity:0, rotate:'0deg'}, {scale:.6, opacity:1, offset:.55, rotate:'200deg'}, {scale:1.7, opacity:0, rotate:'360deg'}], ms); flash('#fff', .5, ms * .5, ms * .5); for (let i = 0; i < 12; i++) { const w = i * .5236, g = glyph(0, p.x, p.y, 15, 1); go(g, [{scale:.2, opacity:0}, {scale:1, opacity:1, offset:.2}, {translate:`${Math.cos(w) * p.w * 1.1}px ${Math.sin(w) * p.w * 1.1}px`, opacity:0}], ms * .6, ms * .5, 'ease-out'); } }
  };
  /* for the card battles: a number that rises, a few shapes that land on a card (Energy), a card that is knocked out (e = a copy of it, r = where it lay; stays there until fall) */
  Object.assign(F, {
    num(el, x, c = '#ff5a4a', f = 1) { if (!live() || !el || !stage()) return; const p = at(el), e = add(x, p.x, p.y, 110, 40); e.style.cssText += `;font:900 1.7rem/40px system-ui,sans-serif;text-align:center;color:${c};-webkit-text-stroke:5px #fff;paint-order:stroke fill`; go(e, [{scale:.4, opacity:0}, {scale:1.25, opacity:1, offset:.2}, {scale:1, opacity:1, offset:.7}, {translate:'0 -46px', opacity:0}], 1000 * f); },
    give(el, t, f = 1) { SN('dodge'); if (!live() || !el || !stage()) return; const p = at(el), z = T[t] ? t : 0; for (let i = 0; i < 6; i++) { const x = p.x + rnd(-p.w * .6, p.w * .6); fly(z, {x, y:p.y - p.w * 1.1}, {x:p.x + rnd(-10, 10), y:p.y}, rnd(12, 18), 420 * f, i * 45 * f, 0, 160, i % 3 === 0); } },
    out(e, r, f = 1) { if (!live() || !stage()) return; const b = add('', r.x - ST.r.left + r.width / 2, r.y - ST.r.top + r.height / 2, r.width, r.height); b.append(e); return {el:b, fall:ms => go(b, [{opacity:1}, {translate:'0 -5px', opacity:1, offset:.2}, {translate:'0 40px', rotate:'9deg', opacity:0}], 620 * f, ms, 'ease-in')}; }
  });
  /* ---------- weather, terrain, Trick Room, Gravity ---------- */
  const L4 = n => '<i></i>'.repeat(n), tuft = '<path d="M-14 0q-7-6-6-14 5 4 6 9 0-9 3-14 3 6 3 13 2-10 7-15 2 8 0 16 3-7 8-9 0 9-6 14z"/>', row = (y, z, n, o) => Array.from({length:n}, (x, i) => `<g transform="translate(${((i + (y % 3) / 3) * 360 / n + (i * 37 % 11)).toFixed(0)} ${y}) scale(${z})" opacity="${o}">${tuft}</g>`).join('');
  const arc = (x, y, w, s) => { let d = `M${x} ${y}`; for (let i = 1; i < 7; i++) d += `L${x + w * i / 6} ${y + (i % 2 ? -1 : 1) * (4 + (s * i * 7) % 6)}`; return d; };
  const LAY = {
    rain: () => L4(3) + '<b></b>', sun: () => L4(2), sand: () => L4(3), hail: () => L4(2), snow: () => L4(3), wind: () => L4(2),
    grassy: () => `<svg viewBox="0 0 360 140" preserveAspectRatio="none" fill="#2f9a48"><g>${row(16, .5, 13, .8)}</g><g fill="#3fb457">${row(52, .8, 9, .9)}</g><g fill="#2c8f45">${row(98, 1.2, 7, .9)}</g><g fill="#49c25f">${row(142, 1.7, 5, .95)}</g></svg>${L4(1)}`,
    electric: () => `<svg viewBox="0 0 360 140" preserveAspectRatio="none" fill="none" stroke="#fff6a8" stroke-width="2.4" stroke-linejoin="round">${[[20, 22, 90, 3], [220, 34, 110, 5], [90, 66, 120, 2], [10, 100, 120, 4], [220, 112, 130, 3]].map(a => `<path d="${arc(...a)}"/>`).join('')}</svg>${L4(1)}`,
    psychic: () => L4(4), misty: () => L4(3),
    room: () => '<svg viewBox="0 0 360 250" preserveAspectRatio="none" fill="none" stroke="#ff9bea" stroke-width="1.6"><path d="M100 60h160v100H100z" stroke-width="2.6"/><path d="M0 0l100 60M360 0L260 60M0 250l100-90M360 250l-100-90" stroke-width="2.6"/><path d="M140 60v100M180 60v100M220 60v100M100 93h160M100 127h160M140 60L90 0M180 60V0M220 60l50-60M140 160l-60 90M180 160v90M220 160l60 90M100 93L0 83M100 127L0 166M260 93l100-10M260 127l100 39M66 40v151M30 18v205M294 40v151M330 18v205M66 40h228M30 18h300M66 191h228M30 223h300" opacity=".55"/></svg><i></i>',
    grav: () => L4(1)
  };
  function field(scn, f, snow) {
    if (!scn) return; const W2 = [f.wx === 'hail' && snow ? 'snow' : LAY[f.wx] ? f.wx : '', LAY[f.ter] ? f.ter : '', f.tr ? 'room' : '', f.grv ? 'grav' : ''], mv = on && !calm(); SN('amb', W2.filter(Boolean));
    scn.classList.toggle('still', !mv); const have = [...scn.querySelectorAll('.wx')].filter(e => !e.out);
    for (const e of have) if (!W2.includes(e.dataset.w)) { e.out = 1; if (mv) go(e, [{opacity:1}, {opacity:0}], 700); else e.remove(); }
    for (const w of W2) if (w && !have.some(e => e.dataset.w === w)) { const e = document.createElement('div'); e.className = 'wx wx-' + w; e.dataset.w = w; e.innerHTML = LAY[w](); e.style.setProperty('--ad', `-${(performance.now() / 1000).toFixed(2)}s`); scn.append(e); if (mv && !document.hidden) e.animate([{opacity:0}, {opacity:1}], {duration:800}); }
  }
  /* ---------- what lies on one side: Stealth Rock, Spikes, Toxic Spikes, Sticky Web, screens, Tailwind. Drawn around every Pokémon of that side, behind it (b) and in front of it (f); box 100 x 100, the picture stands at 14..86 ---------- */
  const ani = (x, y, z, h, i) => `<g transform="translate(${x} ${y}) scale(${z})"><g class="bob" style="animation-delay:calc(var(--ad,0s) - ${i * .37}s)">${h}</g></g>`;
  const RK = '<path d="M-3-11L4-8 8 1 3 10-5 8-8-2z" fill="#a98a5c" stroke="#4d3a20" stroke-width="1.2" stroke-linejoin="round"/><path d="M-3-11L0-1-5 8M0-1l8 2" stroke="#4d3a2088" fill="none"/><path d="M-3-11L4-8 0-1z" fill="#d9bf90"/>', SK = (c, d, l) => `<path d="M0-9L2.4-1 9 4 1.6 3.4 0 6-1.6 3.4-9 4-2.4-1z" fill="${c}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M0-8V2" stroke="${l}" stroke-width="1.3"/>`;
  const put = (L, h) => L.map(([x, y, z]) => `<g transform="translate(${x} ${y}) scale(${z})">${h}</g>`).join('');
  const SD = {
    web: () => ({b:`<g fill="none" stroke="#f7f7ff" stroke-width="1.3" opacity=".9"><ellipse cx="50" cy="87" rx="47" ry="11" fill="#fff" fill-opacity=".16"/><ellipse cx="50" cy="87" rx="32" ry="7.4"/><ellipse cx="50" cy="87" rx="17" ry="4"/><path d="M3 87H97M50 76V98M17 79L83 95M83 79L17 95"/></g>`}),
    sr: () => ({b:ani(10, 30, .8, RK, 0) + ani(88, 22, .85, RK, 3), f:ani(5, 66, 1.1, RK, 1) + ani(95, 60, 1.05, RK, 2) + ani(74, 86, .8, RK, 4)}),
    sp: n => ({f:put([[24, 90, .85], [50, 95, .9], [78, 91, .85], [12, 82, .7], [38, 86, .75], [90, 83, .7], [64, 86, .7], [30, 98, .75], [70, 98, .75]].slice(0, n * 3), SK('#c3ccd6', '#4a5666', '#fff'))}),
    ts: n => ({f:put([[34, 93, .8], [62, 92, .85], [88, 95, .8], [16, 95, .75], [48, 99, .75], [76, 99, .7]].slice(0, n * 3), SK('#a24fd0', '#4c1c69', '#efc4ff')) + `<g fill="#c98af0">${ani(40, 84, 1, '<circle r="2"/>', 1)}${ani(82, 82, 1, '<circle r="1.6"/>', 3)}</g>`}),
    tw: () => ({b:`<g class="twd" fill="none" stroke="#e9fcff" stroke-width="2.4" stroke-linecap="round"><path d="M-6 34Q30 22 58 32T108 26"/><path d="M-10 56Q26 46 54 56T106 50"/><path d="M-4 76Q34 66 60 76T110 72"/></g>`}),
    reflect: () => pane('#5fa8ff', 0), lightscreen: () => pane('#ffd84a', 1), auroraveil: () => pane('url(#avg)', 2)
  };
  const pane = (c, i) => ({f:`${i > 1 ? '<defs><linearGradient id="avg" x2="1" y2="1"><stop stop-color="#7dffc9"/><stop offset=".5" stop-color="#8fb8ff"/><stop offset="1" stop-color="#ff9fe4"/></linearGradient></defs>' : ''}<g class="pan"><path d="M${6 + i * 5} ${10 - i * 3}H${92 + i * 3}V${84 - i * 3}H${6 + i * 5}z" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M${20 + i * 14} ${80 - i * 3}L${48 + i * 14} ${14 - i * 3}M${30 + i * 14} ${80 - i * 3}L${58 + i * 14} ${14 - i * 3}" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></g>`});
  let SEEN = {};
  /* a drawing around one picture (z = side of the box), added after everything else of the field */
  const lay = (ff, w, x, y, z, h, mv) => { const e = document.createElement('div'); e.className = `sdx sdx-${w}${mv ? '' : ' off'}`; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `left:${x}px;top:${y}px;width:${z}px;height:${z}px;--ad:-${(performance.now() / 1000).toFixed(2)}s`; e.innerHTML = `<svg viewBox="0 0 100 100">${h}</svg>`; ff.append(e); };
  /* called after every drawing of the battle; s = the two sides as shown: {haz:{sr sp ts web}, scr:{…}, tw}; id = the battle (something new pops up once) */
  function sides(ff, s, id) {
    if (!ff || !s) return; if (SEEN.id !== id) SEEN = {id, 0:null, 1:null}; const mv = on && !calm(), R = ff.getBoundingClientRect();
    s.forEach((q, i) => {
      if (!q) return; const h = q.haz || {}, c = q.scr || {}, L = [['web', h.web], ['tw', q.tw], ['sr', h.sr], ['sp', Math.min(3, h.sp)], ['ts', Math.min(2, h.ts)], ['reflect', c.reflect], ['lightscreen', c.lightscreen], ['auroraveil', c.auroraveil]].filter(x => x[1]), was = SEEN[i]; SEEN[i] = L.map(x => x[0]); if (was) L.filter(x => !was.includes(x[0])).slice(0, 1).forEach(x => SN('side', x[0])); if (!L.length) return;
      for (const m of ff.querySelectorAll(`.fmon[data-m^="${i}-"]`)) {
        const p = m.querySelector('.bspw,.bsp'); if (!p) continue; const r = p.getBoundingClientRect(), z = Math.min(r.width, r.height) * 1.36; if (!z) continue; const o = {b:'', f:''};
        for (const [k, n] of L) { if (/^(reflect|light|aurora)/.test(k) && m.classList.contains('ko')) continue; const d = SD[k](n), nw = mv && was && !was.includes(k) ? ' class="nw"' : ''; for (const w of ['b', 'f']) if (d[w]) o[w] += `<g${nw}>${d[w]}</g>`; }
        for (const w of ['b', 'f']) if (o[w]) lay(ff, w, r.left - R.left + r.width / 2 - z / 2, r.top - R.top + r.height / 2 - z / 2, z, o[w], mv);
      }
    });
  }
  /* ---------- status conditions, drawn on the Pokémon as long as it has them ---------- */
  const fl = (x, y, z, i) => `<g transform="translate(${x} ${y}) scale(${z})"><g class="flk" style="animation-delay:calc(var(--ad,0s) - ${i * .23}s)"><path d="M0-14q1 7 6 11 4 4 1 9-2 5-7 5t-7-5q-3-6 2-10 1 4 3 4 3-5 2-14z" fill="#ff6a1f" stroke="#d63a0a" stroke-width=".8"/><path d="M0-3q4 4 3 8-1 4-3 4t-3-4q-1-3 3-8z" fill="#ffe066"/></g></g>`;
  const up = (x, y, z, i, h, d) => `<g transform="translate(${x} ${y}) scale(${z})"><g class="rise" style="animation-duration:${d}s;animation-delay:calc(var(--ad,0s) - ${(i * d / 5.3).toFixed(2)}s)">${h}</g></g>`;
  const bub = c => `<circle r="4" fill="${c}" fill-opacity=".85" stroke="#f0d4ff" stroke-width=".9"/><circle cx="-1.3" cy="-1.4" r="1.1" fill="#fff"/>`, zed = '<path d="M-5-6H5L-4 6H5" fill="none" stroke="#2b3a78" stroke-width="5.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M-5-6H5L-4 6H5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
  const bird = '<path d="M0-6l1.7 3.7 4 .5-3 2.7.8 4L0 3-3.5 4.9l.8-4-3-2.7 4-.5z" fill="#ffd83a" stroke="#a06a00" stroke-width=".9"/>';
  const ST2 = {
    brn: () => ({b:'<ellipse class="pan" cx="50" cy="70" rx="44" ry="30" fill="#ff7a2a" fill-opacity=".34"/>', f:fl(20, 84, 1, 0) + fl(38, 91, .8, 1) + fl(62, 91, .85, 2) + fl(81, 83, 1.05, 3) + up(30, 74, .5, 1, '<circle r="3" fill="#ffc04a"/>', 1.5) + up(70, 72, .45, 3, '<circle r="3" fill="#ffc04a"/>', 1.7) + up(52, 78, .4, 4, '<circle r="3" fill="#ff8a3a"/>', 1.3)}),
    psn: () => ({f:[[22, 80, 1.05], [40, 88, .8], [58, 84, 1.15], [77, 80, .9], [86, 68, .7]].map(([x, y, z], i) => up(x, y, z, i * 1.3, bub('#a34fd6'), 2.4)).join('')}),
    tox: () => ({b:'<ellipse class="pan" cx="50" cy="72" rx="42" ry="28" fill="#7a1fb0" fill-opacity=".32"/>', f:[[16, 78, 1.1], [30, 88, .9], [44, 82, 1.3], [58, 90, .9], [71, 82, 1.25], [86, 76, 1]].map(([x, y, z], i) => up(x, y, z, i * 1.1, bub(i % 2 ? '#7a1fb0' : '#9a35d0'), 1.9)).join('')}),
    slp: () => ({f:[0, 1, 2].map(i => `<g transform="translate(70 34)"><g class="zz" style="animation-delay:calc(var(--ad,0s) - ${i}s)">${zed}</g></g>`).join('')}),
    par: () => ({f:`<g fill="none" stroke-linejoin="round" stroke-linecap="round">${['M10 40l9 5-3 8 11 4', 'M91 34l-10 7 5 7-11 6', 'M24 82l8-7 5 8 9-6', 'M88 78l-9-5-2 9-10-3', 'M44 12l4 8 8-3 3 9'].map((d, i) => `<g class="zap" style="animation-delay:calc(var(--ad,0s) - ${i * .37}s)"><path d="${d}" stroke="#d98a00" stroke-width="4.6"/><path d="${d}" stroke="#fff27a" stroke-width="2.2"/></g>`).join('')}</g>`}),
    frz: () => ({f:'<path d="M16 34L30 12l24-5 24 9 9 24-3 40-16 14H30L13 78z" fill="#a9e6ff" fill-opacity=".5" stroke="#eafaff" stroke-width="1.8" stroke-linejoin="round"/><path d="M30 12l8 26-22-4M38 38l40-22M38 38l-8 56M38 38l46 42M87 40L60 58" stroke="#fff" stroke-opacity=".75" stroke-width="1.1" fill="none"/><path d="M12 84l5 14 5-12 6 16 6-15 8 13 7-14 8 15 6-14 8 13 6-15 9 12 2-14z" fill="#d8f5ff" stroke="#8fd3f2" stroke-width=".9" stroke-linejoin="round"/><path class="pan" d="M24 28l8-12 5-1-11 17z" fill="#fff"/>'}),
    conf: mv => { const n = performance.now() / 1000; return {f:[0, 1, 2, 3].map(i => { const w = i * Math.PI / 2; return mv ? `<g><animateMotion dur="2s" begin="-${(n % 2 + i * .5).toFixed(2)}s" repeatCount="indefinite" path="M18 14A32 8 0 0 1 82 14A32 8 0 0 1 18 14"/>${bird}</g>` : `<g transform="translate(${50 + 32 * Math.cos(w)} ${14 + 8 * Math.sin(w)})">${bird}</g>`; }).join('')}; }
  };
  let SAW = {};
  /* list = [[name of the Pokémon in this battle, its picture, [conditions]], …]; new ones pop up once and are heard */
  function state(ff, list, id) {
    if (!ff) return; if (SAW.id !== id) SAW = {id}; const mv = on && !calm(), R = ff.getBoundingClientRect(); let one = 0;
    for (const [k, el, L] of list) {
      const was = SAW[k]; SAW[k] = L; if (!el || !L.length) continue; const r = el.getBoundingClientRect(), z = Math.min(r.width, r.height) * 1.3, o = {b:'', f:''}; if (!z) continue;
      for (const c of L) { const nw = was && !was.includes(c); if (nw && !one++) SN('st', c); const d = ST2[c] && ST2[c](mv); if (d) for (const w of ['b', 'f']) if (d[w]) o[w] += `<g${nw && mv ? ' class="nw"' : ''}>${d[w]}</g>`; }
      for (const w of ['b', 'f']) if (o[w]) lay(ff, w, r.left - R.left + r.width / 2 - z / 2, r.height > r.width * 1.2 ? r.bottom - R.top - z - Math.min(22, r.height * .13) : r.top - R.top + r.height / 2 - z / 2, z, o[w], mv);
    }
  }
  /* not Object.assign: it would copy what the switches say now instead of the switches */
  return Object.defineProperties(F, Object.getOwnPropertyDescriptors({col: t => (T[t] || [])[0], field, sides, state, live, get any() { return live() || snd && !document.hidden; }, set root(v) { root = v; }, get snd() { return snd; }, set snd(v) { snd = v ? 1 : 0; try { localStorage.setItem('bsnd', String(snd)); } catch (e) {} if (snd) { if (window.BSND) BSND.heal(); else { sLoad(); } } else if (window.BSND) BSND.amb([]); }, T, get on() { return on; }, set on(v) { on = v ? 1 : 0; try { localStorage.setItem(KEY, String(on)); } catch (e) {} }, clear() { if (ST) ST.remove(); ST = null; }}));
})();
