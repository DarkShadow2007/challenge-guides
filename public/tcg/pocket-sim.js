/* TCG Pocket battle engine: rules, card effects read from the card texts, AI and hint. No page code in here: runs in the page, in a worker and in node (tools/tcg/sim_test.js).
   Cards come from pocket.json (f). A card whose text isn't understood completely is marked (why) and can't be used in battles. */
'use strict';
var PSIM = (() => {
let F = [], CC = [], NX = {}; const R = n => Math.floor(Math.random() * n), flip = () => Math.random() < .5, shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cnt = (e, c) => { let n = 0; for (const x of e) if (x === c) n++; return n; }, num = s => s === 'a' || s === 'an' ? 1 : +s;
/* ---------- helpers on the table ---------- S: state, P: player {m: [active, bench...], hand, deck, disc, dE: energy in the discard pile, en/nx: energy zone, pts, t: own turns} */
const card = f => CC[f] || (CC[f] = compile(f)), cd = m => card(m.f), opp = p => 1 - p;
const pas = (S, p, k) => { let n = 0; for (const m of S.P[p].m) if (m) { const a = cd(m).pas; if (a && a.k === k) n++; } return n; }, stad = S => S.st ? card(S.st).stad || {} : {};
const isEx = c => c.pts > 1, maxHp = (S, m) => { const c = cd(m); let h = c.hp; if (m.tool != null) { const t = card(m.tool).tool; if (t.hp && (!t.ty || t.ty === c.ty)) h += t.hp; } const s = stad(S); if (s.hp && c.st === 0) h += s.hp; if (c.pas && c.pas.k === 'hpE' && cnt(m.e, c.pas.ty) >= c.pas.min) h += c.pas.n; return h; }, left = (S, m) => maxHp(S, m) - m.d;
const cost = (S, m, a) => m.cm && m.cm[1] === S.t ? a.cost + 'C'.repeat(m.cm[0]) : a.cost, buf = (S, m, a) => m.bf && m.bf[2] === S.t && m.bf[0] === a.n ? m.bf[1] : 0;
const pay = (e, cost) => { if (e.length < cost.length) return false; for (const t of 'GRWLPFDM') { const n = cnt(cost, t); if (n && cnt(e, t) < n) return false; } return true; };
function retCost(S, p) { const P = S.P[p], m = P.m[0], c = cd(m); if (c.fos) return 99; let n = c.rt - (P.xs || 0) + (m.cm && m.cm[1] === S.t ? m.cm[0] : 0); if (m.tool != null) { const t = card(m.tool).tool; if (t.ret && (!t.basic || c.st === 0) && (!t.ty || t.ty === c.ty)) n -= t.ret; } const s = stad(S); if (s.ret && (!s.ty || s.ty === c.ty)) n -= s.ret; if (c.ty === 'D') n -= pas(S, p, 'retD'); if (c.pas && c.pas.k === 'freeE' && m.e.length) n = 0; return Math.max(0, n); }
const log = (S, ...a) => { if (!S.sim) S.log.push(a); }, calm = m => { m.sl = m.pa = m.po = m.bu = m.co = 0; m.sm = m.nr = m.na = 0; m.wd = m.gd = m.rg = m.cm = m.bf = null; };
const draw = (S, p, n) => { const P = S.P[p]; let k = 0; while (n-- > 0 && P.deck.length && P.hand.length < 10) { P.hand.push(P.deck.pop()); k++; } if (k) log(S, 'draw', p, k); return k; };
const take = (S, p, test, n) => { const P = S.P[p], ix = shuf(P.deck.map((f, i) => i).filter(i => test(card(P.deck[i])))).slice(0, n).sort((a, b) => b - a), got = []; for (const i of ix) if (P.hand.length < 10) { const f = P.deck.splice(i, 1)[0]; P.hand.push(f); got.push(f); } shuf(P.deck); log(S, 'find', p, got); return got.length; };
const attach = (S, p, m, ty, n = 1) => { for (let i = 0; i < n; i++) { m.e += ty; const a = cd(m).pas; if (a && a.k === 'aura' && a.ty === ty) hurt(S, opp(p), S.P[opp(p)].m[0], a.n, m.f); } log(S, 'ene', p, m.f, ty.repeat(n)); };
const hurt = (S, p, m, n, by) => { if (!m || n <= 0) return; m.d += n; log(S, 'dmg', p, m.f, n, by); }, heal = (S, p, m, n) => { const h = Math.min(n, m.d); m.d -= h; if (h) log(S, 'heal', p, m.f, h); return h; };
const safe = (S, p, m) => m.tool != null && card(m.tool).tool.veil; // effects of attacks don't work on it
const noSt = (S, p, m) => pas(S, p, 'flower') && cnt(m.e, 'P') > 0 || m.e && pas(S, p, 'flowerA') || cd(m).pas && cd(m).pas.k === 'noSt';
const status = (S, p, m, s) => { if (!m || noSt(S, p, m)) return; if (s === 'Poisoned') m.po = 1; else if (s === 'Burned') m.bu = 1; else { m.sl = m.pa = m.co = 0; if (s === 'Asleep') m.sl = 1; else if (s === 'Paralyzed') m.pa = 1; else m.co = 1; } log(S, 'st', p, m.f, s); };
const discE = (S, p, m, ty, n) => { let k = 0; while (n-- > 0 && m.e) { let i = ty ? m.e.indexOf(ty) : R(m.e.length); if (i < 0) break; S.P[p].dE += m.e[i]; m.e = m.e.slice(0, i) + m.e.slice(i + 1); k++; } if (k) log(S, 'offE', p, m.f, k); return k; };
const sw = (S, p, i) => { const P = S.P[p], a = P.m[0]; if (a) calm(a); P.m[0] = P.m[i]; if (a) P.m[i] = a; else P.m.splice(i, 1); P.m[0].in = S.t; log(S, 'in', p, P.m[0].f); }, bench = P => P.m.slice(1), all = P => P.m.filter(Boolean);
const mon = (f, t) => ({f, d: 0, e: '', tool: null, pt: t, u: [], au: 0, in: 0, sl: 0, pa: 0, po: 0, bu: 0, co: 0, sm: 0, nr: 0, na: 0, wd: null, gd: null, rg: null, cm: null, bf: null});
const gone = (S, p, i, to) => { const P = S.P[p], m = P.m[i], c = [m.f, ...m.u]; if (to === 'hand') P.hand.push(...c); else if (to === 'deck') { P.deck.push(...c); shuf(P.deck); } else P.disc.push(...c); if (m.tool != null) P.disc.push(m.tool); P.dE += m.e; if (i) P.m.splice(i, 1); else P.m[0] = null; };
/* ---------- card texts -> effects ----------
   Attack effects: pre(S, p, x) runs before the damage and changes x.d (no other changes: the AI also asks it for estimates, x.fl(n) = heads of n coins); post runs after it.
   tg: which targets can be chosen (positions). v: how good the effect is for the quick AI, in damage points. */
const ST = '(Asleep|Paralyzed|Poisoned|Burned|Confused)', E1 = x => ({G:'G', R:'R', W:'W', L:'L', P:'P', F:'F', D:'D', M:'M'}[x]);
const AT = [
  [/^This attack does (\d+) (more )?damage for each (?:\[(\w)\] )?Energy attached to this Pokémon\./, m => ({pre: (S, p, x) => add(x, m, m[3] ? cnt(x.me.e, m[3]) : x.me.e.length)})],
  [/^This attack does (\d+) (more )?damage for each (?:\[(\w)\] )?Energy attached to your opponent's Active Pokémon\./, m => ({pre: (S, p, x) => add(x, m, m[3] ? cnt(x.op.e, m[3]) : x.op.e.length)})],
  [/^This attack does (\d+) (more )?damage for each (?:\[(\w)\] )?Energy attached to all of your Pokémon\./, m => ({pre: (S, p, x) => add(x, m, all(S.P[p]).reduce((a, b) => a + (m[3] ? cnt(b.e, m[3]) : b.e.length), 0))})],
  [/^This attack does (\d+) (more )?damage for each Benched Pokémon \(both yours and your opponent's\)\./, m => ({pre: (S, p, x) => add(x, m, S.P[0].m.length + S.P[1].m.length - 2)})],
  [/^This attack does (\d+) (more )?damage for each of your (?:\[(\w)\] )?Benched (?:\[(\w)\] )?Pokémon\./, m => ({pre: (S, p, x) => add(x, m, S.P[p].m.filter(y => y && y !== x.me && (!(m[3] || m[4]) || cd(y).ty === (m[3] || m[4]))).length)})],
  [/^This attack does (\d+) (more )?damage for each of your opponent's Benched Pokémon\./, m => ({pre: (S, p, x) => add(x, m, S.P[opp(p)].m.length - 1)})],
  [/^This attack does (\d+) (more )?damage for each Pokémon Tool attached to all of your Pokémon\./, m => ({pre: (S, p, x) => add(x, m, all(S.P[p]).filter(y => y.tool != null).length)})],
  [/^This attack does (\d+) (more )?damage for each point (you|your opponent) (?:have|has) gotten\./, m => ({pre: (S, p, x) => add(x, m, S.P[m[3] === 'you' ? p : opp(p)].pts)})],
  [/^If this Pokémon has at least (\d+) extra \[(\w)\] Energy attached, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (cnt(x.me.e, m[2]) >= cnt(x.cost, m[2]) + +m[1] && x.me.e.length >= x.cost.length + +m[1]) x.d += +m[3]; }, want: +m[1]})],
  [/^If this Pokémon has damage on it, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (x.me.d) x.d += +m[1]; }})],
  [/^If this Pokémon has a Pokémon Tool attached, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (x.me.tool != null) x.d += +m[1]; }})],
  [/^If a Stadium is in play, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (S.st) x.d += +m[1]; }})],
  [/^If your opponent's Active Pokémon (is a Pokémon ex|has an Ability|has damage on it|is a Basic Pokémon|is an Evolution Pokémon|is Poisoned|is Burned|is Asleep|is Confused|is Paralyzed|is affected by a Special Condition|has a Pokémon Tool attached|is a \[(\w)\] Pokémon), this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { const c = cd(x.op), o = x.op, k = m[1]; if (k === 'is a Pokémon ex' ? isEx(c) : k === 'has an Ability' ? c.abi : k === 'has damage on it' ? o.d : k === 'is a Basic Pokémon' ? !c.st : k === 'is an Evolution Pokémon' ? c.st : k === 'is Poisoned' ? o.po : k === 'is Burned' ? o.bu : k === 'is Asleep' ? o.sl : k === 'is Confused' ? o.co : k === 'is Paralyzed' ? o.pa : /Special/.test(k) ? o.po || o.bu || o.sl || o.pa || o.co : /Tool/.test(k) ? o.tool != null : c.ty === m[2]) x.d += +m[3]; }})],
  [/^This attack does (\d+) (more )?damage for each Energy attached to all of your opponent's Pokémon\./, m => ({pre: (S, p, x) => add(x, m, all(S.P[opp(p)]).reduce((a, b) => a + b.e.length, 0))})],
  [/^This attack does (\d+) more damage for each Energy in your opponent's Active Pokémon's Retreat Cost\./, m => ({pre: (S, p, x) => { x.d += m[1] * cd(x.op).rt; }})],
  [/^This attack does (\d+) more damage for each Evolution Pokémon on your Bench\./, m => ({pre: (S, p, x) => { x.d += m[1] * S.P[p].m.filter(y => y && y !== x.me && cd(y).st).length; }})],
  [/^This attack does more damage equal to the damage this Pokémon has on it\./, () => ({pre: (S, p, x) => { x.d += x.me.d; }})],
  [/^If any of your (?:\[(\w)\] )?Pokémon were Knocked Out by damage from an attack during your opponent's last turn, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { const k = S.P[p].kot; if (k && k[0] === S.t - 1 && (!m[1] || k[1].includes(m[1]))) x.d += +m[2]; }})],
  [/^If the amount of Energy attached to both Active Pokémon is (\d+) or more, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (x.me.e.length + x.op.e.length >= +m[1]) x.d += +m[2]; }})],
  [/^If this Pokémon has any \[(\w)\] Energy attached, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (x.me.e.includes(m[1])) x.d += +m[2]; }})],
  [/^If this Pokémon has no damage on it, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (!x.me.d) x.d += +m[1]; }})],
  [/^If this Pokémon's remaining HP is (\d+) or less, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (left(S, x.me) <= +m[1]) x.d += +m[2]; }})],
  [/^If your opponent's Active Pokémon has more remaining HP than this Pokémon, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (left(S, x.op) > left(S, x.me)) x.d += +m[1]; }})],
  [/^If you played a Supporter card from your hand during this turn, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (S.P[p].sup) x.d += +m[1]; }})],
  [/^Flip 2 coins\. If both of them are heads, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { x.d += x.dry ? m[1] / 4 : x.fl(2) === 2 ? +m[1] : 0; }})],
  [/^Flip a coin for each (Pokémon you have in play|\[(\w)\] Energy attached to this Pokémon)\. This attack does (\d+) damage for each heads\./, m => ({pre: (S, p, x) => add(x, [0, m[3]], x.fl(m[2] ? cnt(x.me.e, m[2]) : S.P[p].m.length))})],
  [/^You may discard 1 of your Benched Basic \[(\w)\] Pokémon\. If you do, this attack does (\d+) more damage\./, m => ({tg: (S, p) => [0, ...S.P[p].m.map((y, i) => i).filter(i => i && !cd(S.P[p].m[i]).st && cd(S.P[p].m[i]).ty === m[1])], pre: (S, p, x) => { if (x.x) x.d += +m[2]; }, post: (S, p, x) => { if (x.x) gone(S, p, x.x); }})],
  [/^Discard a card from your hand\. If you can't, this attack does nothing\./, () => ({pre: (S, p, x) => { if (!S.P[p].hand.length) x.d = 0; }, post: (S, p) => { const P = S.P[p]; if (P.hand.length) { const f = P.hand.splice(R(P.hand.length), 1)[0]; P.disc.push(f); log(S, 'offC', p, f); } }, v: -5})],
  [/^This attack's damage isn't affected by (?:Weakness or by )?any effects on your opponent's Active Pokémon\./, m => ({pre: (S, p, x) => { x.raw = /Weakness/.test(m[0]) ? 2 : 1; }})],
  [/^Before doing damage, discard all Pokémon Tools from your opponent's Active Pokémon\./, () => ({bef: (S, p, x) => { const t = x.op.tool; if (t != null && !safe(S, opp(p), x.op)) { S.P[opp(p)].disc.push(t); x.op.tool = null; log(S, 'offC', opp(p), t); } }, v: 5})],
  [/^Flip a coin\. If heads, this attack does (\d+) more damage\. If tails, this Pokémon also does (\d+) damage to itself\./, m => ({pre: (S, p, x) => { const h = x.fl(1); x.d += +m[1] * h; x.tl = !h; }, post: (S, p, x) => { if (x.tl) hurt(S, p, x.me, +m[2], x.me.f); }})],
  [/^Flip a coin\. If tails, this Pokémon also does (\d+) damage to itself\./, m => ({post: (S, p, x) => { if (!x.fl(1)) hurt(S, p, x.me, +m[1], x.me.f); }, v: -m[1] * .2})],
  [/^Flip a coin\. If tails, during your next turn, this Pokémon can't attack\./, () => ({post: (S, p, x) => { if (!x.fl(1)) x.me.na = S.t + 2; }, v: -15})],
  [/^Flip a coin\. If heads, (?:the Defending Pokémon can't attack during your opponent's next turn|during your opponent's next turn, the Defending Pokémon can't attack)\./, () => ({post: (S, p, x) => { if (x.fl(1) && !safe(S, opp(p), x.op)) x.op.na = S.t + 1; }, v: 20})],
  [/^Flip a coin\. If tails, this attack does nothing\. If heads, during your opponent's next turn, prevent all damage from—and effects of—attacks done to this Pokémon\./, () => ({pre: (S, p, x) => { const h = x.fl(1); x.d *= h; if (!h) x.no = 1; }, post: (S, p, x) => { x.me.gd = [999, S.t + 1]; }, v: 25})],
  [/^Flip a coin\. If heads, during your opponent's next turn, prevent all damage done to this Pokémon by attacks\./, () => ({post: (S, p, x) => { if (x.fl(1)) x.me.gd = [999, S.t + 1]; }, v: 20})],
  [/^Flip a coin until you get tails\. For each heads, discard a random Energy from your opponent's Active Pokémon\./, () => ({post: (S, p, x) => { let h = 0; while (x.fl(1)) h++; if (h && !safe(S, opp(p), x.op)) discE(S, opp(p), x.op, '', h); }, v: 20})],
  [new RegExp(`^Flip a coin\\. If heads, your opponent's Active Pokémon is now ${ST} and ${ST}\\.`), m => ({post: (S, p, x) => { if (x.fl(1) && !safe(S, opp(p), x.op)) { status(S, opp(p), x.op, m[1]); status(S, opp(p), x.op, m[2]); } }, v: 20})],
  [new RegExp(`^If a Stadium is in play, your opponent's Active Pokémon is now ${ST}\\.`), m => ({post: (S, p, x) => { if (S.st && !safe(S, opp(p), x.op)) status(S, opp(p), x.op, m[1]); }, v: 8})],
  [/^If your opponent's Pokémon is Knocked Out by damage from this attack, this Pokémon also does (\d+) damage to itself\./, m => ({post: (S, p, x) => { if (left(S, x.op) <= 0) hurt(S, p, x.me, +m[1], x.me.f); }, v: -5})],
  [/^Switch in 1 of your opponent's Benched Pokémon to the Active Spot\. If you do, this attack does (\d+) damage to the new Active Pokémon\./, m => ({tg: (S, p) => S.P[opp(p)].m.length > 1 ? bench(S.P[opp(p)]).map((y, i) => i + 1) : [0], post: (S, p, x) => { if (x.x) { sw(S, opp(p), x.x); hitB(S, p, x, 0, +m[1]); } }, v: +m[1] * .8})],
  [/^This attack does (\d+) damage to each of your opponent's Pokémon\./, m => ({post: (S, p, x) => S.P[opp(p)].m.forEach((y, i) => hitB(S, p, x, i, +m[1])), v: +m[1] * 1.6})],
  [/^1 of your opponent's (Benched )?Pokémon is chosen at random\. (?:Do|This attack also does) (\d+) damage to it\./, m => ({post: (S, p, x) => { const n = S.P[opp(p)].m.length, i = m[1] ? 1 + R(n - 1) : R(n); if (!m[1] || n > 1) hitB(S, p, x, i, +m[2]); }, v: m[2] * .6})],
  [/^This attack is used twice in a row\. The second attack does (\d+) damage\. ?\(If the first[^)]*\)/, m => ({post: (S, p, x) => { S.dbl = +m[1]; }, v: +m[1] * .8})],
  [/^Discard a \[(\w)\] Energy from your opponent's Active Pokémon\./, m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) discE(S, opp(p), x.op, m[1], 1); }, v: 10})],
  [/^Discard the top (?:(\d+) cards|card) of your (opponent's )?deck\./, m => ({post: (S, p) => { const P = S.P[m[2] ? opp(p) : p]; for (let i = +(m[1] || 1); i > 0 && P.deck.length; i--) P.disc.push(P.deck.pop()); }, v: m[2] ? 3 : -2})],
  [/^(?:During your opponent's next turn, they can't play any (Item) cards from their hand|Your opponent can't use any (Supporter) cards from their hand during their next turn)\./, m => ({post: (S, p) => { S.P[opp(p)][m[1] ? 'noI' : 'noS'] = S.t + 1; }, v: 15})],
  [/^During your opponent's next turn, if this Pokémon is damaged by an attack, do (\d+) damage to the Attacking Pokémon\./, m => ({post: (S, p, x) => { x.me.rg = [+m[1], S.t + 1]; }, v: 15})],
  [/^During your opponent's next turn, attacks used by the Defending Pokémon cost (\d) \[C\] more(, and its Retreat Cost is \d \[C\] more)?\./, m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) x.op.cm = [+m[1], S.t + 1]; }, v: 12})],
  [/^During your opponent's next turn, this Pokémon takes \+(\d+) damage from attacks\./, m => ({post: (S, p, x) => { x.me.gd = [-m[1], S.t + 1]; }, v: -m[1] * .4})],
  [/^During your next turn, this Pokémon's (.+?) attack does \+(\d+) damage\./, m => ({post: (S, p, x) => { x.me.bf = [m[1], +m[2], S.t + 2]; }, v: 15})],
  [/^Heal (\d+) damage from 1 of your (Benched )?Pokémon\./, m => ({tg: (S, p) => { const L = S.P[p].m.map((y, i) => i).filter(i => S.P[p].m[i].d && (i || !m[2])); return L.length ? L : [9]; }, post: (S, p, x) => { const y = S.P[p].m[x.x]; if (y) heal(S, p, y, +m[1]); }, v: 8})],
  [/^Put a random card from your deck that evolves from this Pokémon onto this Pokémon to evolve it\./, () => ({post: (S, p, x) => { const P = S.P[p], n = cd(x.me).n, L = P.deck.filter(f => !card(f).k && card(f).from === n); if (L.length) { const f = L[R(L.length)]; P.deck.splice(P.deck.indexOf(f), 1); log(S, 'evo', p, x.me.f, f); x.me.u.push(x.me.f); x.me.f = f; x.me.pt = S.t; calm(x.me); } }, v: 45})],
  [/^Your opponent reveals their hand\.$/, () => ({v: 1})],
  [/^If this Pokémon didn't move from the Bench to the Active Spot this turn, this attack does nothing\./, () => ({pre: (S, p, x) => { if (x.me.in !== S.t && x.me === S.P[p].m[0]) x.d = 0; }, mv: 1})],
  [/^If this Pokémon moved from your Bench to the Active Spot this turn, this attack does (\d+) more damage\./, m => ({pre: (S, p, x) => { if (x.me.in === S.t || x.me !== S.P[p].m[0]) x.d += +m[1]; }})],
  [/^Flip a coin\. If heads, this attack does (\d+) more damage\.(?! If tails)/, m => ({pre: (S, p, x) => { x.d += +m[1] * x.fl(1); }})],
  [/^Flip a coin\. If tails, this attack does nothing\./, () => ({pre: (S, p, x) => { const h = x.fl(1); x.d *= h; if (!h) x.no = 1; }})],
  [/^Flip (\d+) coins\. This attack does (\d+) (more )?damage for each heads\./, m => ({pre: (S, p, x) => add(x, [0, m[2], m[3]], x.fl(+m[1]))})],
  [/^Flip a coin until you get tails\. This attack does (\d+) (more )?damage for each heads\./, m => ({pre: (S, p, x) => { let h = 0; if (x.dry) h = 1; else while (x.fl(1)) h++; add(x, m, h); }})],
  [/^Flip a coin for each Energy attached to this Pokémon\. This attack does (\d+) damage for each heads\./, m => ({pre: (S, p, x) => add(x, m, x.fl(x.me.e.length))})],
  [/^Look at your opponent's hand, and this attack does (\d+) damage for each Trainer card you find there\./, m => ({pre: (S, p, x) => add(x, m, x.dry ? S.P[opp(p)].hand.length * .5 : S.P[opp(p)].hand.filter(f => card(f).k).length)})],
  [/^Discard all Energy from this Pokémon\./, () => ({post: (S, p, x) => discE(S, p, x.me, '', 9), v: -30})],
  [/^Discard all \[(\w)\] Energy from this Pokémon\./, m => ({post: (S, p, x) => discE(S, p, x.me, m[1], 9), v: -30})],
  [/^Discard (a|\d+)(?: random)? (?:\[(\w)\] )?Energy from this Pokémon\./, m => ({post: (S, p, x) => discE(S, p, x.me, m[2], num(m[1])), v: -10 * num(m[1])})],
  [/^Discard (a|\d+) random Energy from your opponent's Active Pokémon\./, m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) discE(S, opp(p), x.op, '', num(m[1])); }, v: 20})],
  [/^Flip a coin\. If heads, discard a random Energy from your opponent's Active Pokémon\./, () => ({post: (S, p, x) => { if (x.fl(1) && !safe(S, opp(p), x.op)) discE(S, opp(p), x.op, '', 1); }, v: 10})],
  [new RegExp(`^Flip a coin\\. If heads, your opponent's Active Pokémon is now ${ST}\\.`), m => ({post: (S, p, x) => { if (x.fl(1) && !safe(S, opp(p), x.op)) status(S, opp(p), x.op, m[1]); }, v: 15})],
  [new RegExp(`^(?:Your opponent's Active Pokémon|The Defending Pokémon) is now ${ST}(?: and ${ST})?\\.`), m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) { status(S, opp(p), x.op, m[1]); if (m[2]) status(S, opp(p), x.op, m[2]); } }, v: m[1] === 'Paralyzed' ? 40 : 18})],
  [/^This Pokémon is now (Asleep|Confused)\./, m => ({post: (S, p, x) => status(S, p, x.me, m[1]), v: -15})],
  [/^This Pokémon also does (\d+) damage to itself\./, m => ({post: (S, p, x) => hurt(S, p, x.me, +m[1], x.me.f), v: -m[1] * .4})],
  [/^Heal (\d+) damage from this Pokémon\./, m => ({post: (S, p, x) => heal(S, p, x.me, +m[1]), v: 8})],
  [/^Heal (\d+) damage from each of your (Benched )?Pokémon\./, m => ({post: (S, p, x) => (m[2] ? bench(S.P[p]) : all(S.P[p])).forEach(y => heal(S, p, y, +m[1])), v: 10})],
  [/^Heal from this Pokémon the same amount of damage you did to your opponent's Active Pokémon\./, () => ({post: (S, p, x) => heal(S, p, x.me, x.done), v: 20})],
  [/^This attack( also)? does (\d+) damage to 1 of your opponent's (Benched )?Pokémon\./, m => ({tg: (S, p) => S.P[opp(p)].m.map((y, i) => i).filter(i => i || !m[3]), post: (S, p, x) => hitB(S, p, x, x.x, +m[2]), v: +m[2] * .6})],
  [/^This attack( also)? does (\d+) damage to each of your opponent's Benched Pokémon\./, m => ({post: (S, p, x) => bench(S.P[opp(p)]).forEach((y, i) => hitB(S, p, x, i + 1, +m[2])), v: +m[2]})],
  [/^This attack( also)? does (\d+) damage to (1|each) of your Benched Pokémon\./, m => ({tg: m[3] === '1' ? (S, p) => bench(S.P[p]).map((y, i) => i + 1) : null, post: (S, p, x) => bench(S.P[p]).forEach((y, i) => { if (m[3] !== '1' || x.x === i + 1) hurt(S, p, y, +m[2], x.me.f); }), v: -m[2] * .5})],
  [/^1 of your opponent's Pokémon is chosen at random (\d+) times\. For each time a Pokémon was chosen, do (\d+) damage to it\./, m => ({post: (S, p, x) => { const L = S.P[opp(p)].m; for (let i = 0; i < +m[1]; i++) { const j = R(L.length); if (L[j]) hitB(S, p, x, j, +m[2]); } }, v: m[1] * m[2] * .5})],
  [/^Flip (\d) coins\. Take an amount of \[(\w)\] Energy from your Energy Zone equal to the number of heads and attach it to your Benched \[\w\] Pokémon in any way you like\./, m => ({post: (S, p, x) => { let h = x.fl(+m[1]); const L = bench(S.P[p]).filter(y => cd(y).ty === m[2]); while (h-- > 0 && L.length) attach(S, p, L.sort((a, b) => needs(S, b) - needs(S, a))[0], m[2]); }, v: 12 * m[1]})],
  [/^Take (a|\d+) \[(\w)\] Energy from your Energy Zone and attach (?:it|them) to this Pokémon\./, m => ({post: (S, p, x) => attach(S, p, x.me, m[2], num(m[1])), v: 20 * num(m[1])})],
  [/^Take (a|\d+) \[(\w)\] Energy from your Energy Zone and attach it to 1 of your Benched (?:\[(\w)\] |Basic )?Pokémon\./, m => ({tg: (S, p) => S.P[p].m.map((y, i) => i).filter(i => i && (!m[3] || cd(S.P[p].m[i]).ty === m[3]) && (!/Benched Basic/.test(m[0]) || !cd(S.P[p].m[i]).st)), post: (S, p, x) => { const y = S.P[p].m[x.x]; if (x.x && y) attach(S, p, y, m[2], num(m[1])); }, v: 22 * num(m[1])})],
  [/^Choose 2 of your Benched Pokémon\. For each of those Pokémon, take a \[(\w)\] Energy from your Energy Zone and attach it to that Pokémon\./, m => ({tg: (S, p) => { const n = S.P[p].m.length - 1; return n < 2 ? [n] : n === 2 ? [12] : [12, 13, 23]; }, post: (S, p, x) => { for (const i of String(x.x)) if (+i) attach(S, p, S.P[p].m[+i], m[1]); }, v: 55})],
  [/^During your opponent's next turn, if the Defending Pokémon tries to use an attack, your opponent flips a coin\. If tails, that attack doesn't happen\./, () => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) x.op.sm = S.t + 1; }, v: 18})],
  [/^During your opponent's next turn, attacks used by the Defending Pokémon do -(\d+) damage\./, m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) x.op.wd = [+m[1], S.t + 1]; }, v: +m[1] * .5})],
  [/^During your opponent's next turn, this Pokémon takes -(\d+) damage from attacks\./, m => ({post: (S, p, x) => { x.me.gd = [+m[1], S.t + 1]; }, v: +m[1] * .5})],
  [/^During your opponent's next turn, the Defending Pokémon can't (attack|retreat)\./, m => ({post: (S, p, x) => { if (!safe(S, opp(p), x.op)) x.op[m[1] === 'attack' ? 'na' : 'nr'] = S.t + 1; }, v: m[1] === 'attack' ? 40 : 8})],
  [/^Flip a coin\. If heads, during your opponent's next turn, prevent all damage from—and effects of—attacks done to this Pokémon\./, () => ({post: (S, p, x) => { if (x.fl(1)) x.me.gd = [999, S.t + 1]; }, v: 20})],
  [/^During your next turn, this Pokémon can't (?:attack|use [^.]+)\./, () => ({post: (S, p, x) => { x.me.na = S.t + 2; }, v: -30})],
  [/^Draw a card\./, () => ({post: (S, p) => draw(S, p, 1), v: 8})], [/^Draw (\d+) cards\./, m => ({post: (S, p) => draw(S, p, +m[1]), v: 8 * m[1]})],
  [/^Each player draws a card\./, () => ({post: S => { draw(S, 0, 1); draw(S, 1, 1); }, v: 3})],
  [/^Your opponent reveals their hand\. Choose a Supporter card you find there and discard it\./, () => ({post: (S, p) => { const O = S.P[opp(p)], L = O.hand.filter(f => card(f).sub === 'Supporter'); if (L.length) { const b = L.sort((a, c) => (SV[card(c).n] || 5) - (SV[card(a).n] || 5))[0]; O.hand.splice(O.hand.indexOf(b), 1); O.disc.push(b); log(S, 'offC', opp(p), b); } }, v: 12})],
  [/^Discard a random card from your opponent's hand\./, () => ({post: (S, p) => { const O = S.P[opp(p)]; if (O.hand.length) { const f = O.hand.splice(R(O.hand.length), 1)[0]; O.disc.push(f); log(S, 'offC', opp(p), f); } }, v: 12})],
  [/^Switch this Pokémon with 1 of your Benched Pokémon\./, () => ({tg: (S, p) => S.P[p].m.length > 1 ? bench(S.P[p]).map((y, i) => i + 1) : [0], post: (S, p, x) => { if (x.x && S.P[p].m[0]) sw(S, p, x.x); }, v: 10})],
  [/^Switch out your opponent's Active Pokémon to the Bench\. \(Your opponent chooses the new Active Pokémon\.\)/, () => ({post: (S, p, x) => { if (left(S, x.op) > 0 && S.P[opp(p)].m.length > 1 && !safe(S, opp(p), x.op)) S.pend.push({p: opp(p), k: 'sw'}); }, v: 8})],
  [/^Put (1|2|a) random (?:\[(\w)\] |Basic )?Pokémon from your deck into your hand\./, m => ({post: (S, p) => take(S, p, c => !c.k && (!m[2] || c.ty === m[2]) && (!/Basic/.test(m[0]) || !c.st), num(m[1])), v: 8})],
  [/^Put 1 random Basic Pokémon from your deck onto your Bench\./, () => ({post: (S, p) => { const P = S.P[p], L = P.deck.filter(f => !card(f).k && !card(f).st); if (L.length && P.m.length < 4) { const f = L[R(L.length)]; P.deck.splice(P.deck.indexOf(f), 1); P.m.push(mon(f, S.t)); log(S, 'bench', p, f); } }, v: 15})]
];
const add = (x, m, n) => { x.d = (m[2] ? x.d : 0) + m[1] * n; };
const hitB = (S, p, x, i, n) => { const O = S.P[opp(p)], t = O.m[i]; if (!t || i && stad(S).dry) return; if (i === 0) { const d = calc(S, p, x.me, t, n); hurt(S, opp(p), t, d, x.me.f); } else if (!(cd(t).pas && cd(t).pas.k === 'noEx' && isEx(cd(x.me)))) hurt(S, opp(p), t, n, x.me.f); };
/* abilities: pas = always on, act = once a turn (tg, ok, run, v), on = when put on the Bench / evolved */
const AB = [
  [/^Once during your turn, you may take (a|\d+) \[(\w)\] Energy from your Energy Zone and attach (?:it|them) to this Pokémon\.(?: If you do, (?:do (\d+) damage to this Pokémon|(end your turn|your turn ends))\.)?$/, m => ({act: {run: (S, p, y) => { attach(S, p, y, m[2], num(m[1])); if (m[3]) hurt(S, p, y, +m[3], y.f); if (m[4]) S.ph = 'post'; }, v: (S, p, y) => m[4] ? -5 : m[3] && left(S, y) <= +m[3] ? -1 : needs(S, y) > 0 || !m[3] ? 82 : -1}})],
  [/^Once during your turn, you may take (a|\d+) \[(\w)\] Energy from your Energy Zone and attach it to (?:1 of your|your Active|the) (?:\[(\w)\] )?Pokémon(?: in the Active Spot)?\.$/, m => ({act: {tg: (S, p) => S.P[p].m.map((q, i) => i).filter(i => (!/your Active|the Active/.test(m[0]) || !i) && (!m[3] || cd(S.P[p].m[i]).ty === m[3])), run: (S, p, y, i) => attach(S, p, S.P[p].m[i], m[2], num(m[1])), v: (S, p, y, i) => 78 + (needs(S, S.P[p].m[i]) > 0 ? 4 : 0) + (i ? 0 : 2)}})],
  [/^Once during your turn, you may heal (\d+) damage from (your Active Pokémon|each of your Pokémon|1 of your Pokémon)\.$/, m => ({act: {tg: /^1/.test(m[2]) ? (S, p) => S.P[p].m.map((q, i) => i) : null, ok: (S, p) => all(S.P[p]).some((q, i) => q.d && (m[2][0] !== 'y' || q === S.P[p].m[0])), run: (S, p, y, i) => (m[2][0] === 'y' ? [S.P[p].m[0]] : m[2][0] === '1' ? [S.P[p].m[i]] : all(S.P[p])).forEach(q => heal(S, p, q, +m[1])), v: (S, p, y, i) => i == null || S.P[p].m[i].d ? 80 : -1}})],
  [/^Once during your turn, you may do (\d+) damage to (1 of your opponent's Pokémon|your opponent's Active Pokémon)\.$/, m => ({act: {tg: m[2][0] === '1' ? (S, p) => S.P[opp(p)].m.map((q, i) => i) : null, run: (S, p, y, i) => { if (!i || !stad(S).dry) hurt(S, opp(p), S.P[opp(p)].m[i || 0], +m[1], y.f); }, v: (S, p, y, i) => 80 + (left(S, S.P[opp(p)].m[i || 0]) <= +m[1] ? 15 : i ? 0 : 3)}})],
  [/^Once during your turn, you may (?:use this Ability\. D|d)raw a card\.$/, () => ({act: {run: (S, p) => draw(S, p, 1), v: () => 88}})],
  [/^Once during your turn, you may flip a coin\. If heads, your opponent's Active Pokémon is now Asleep\.$/, () => ({act: {run: (S, p) => { if (flip()) status(S, opp(p), S.P[opp(p)].m[0], 'Asleep'); }, v: () => 84}})],
  [/^Once during your turn, if this Pokémon is in the Active Spot, you may (?:make your opponent's Active Pokémon|your opponent's Active Pokémon is now) (Poisoned|Asleep|Burned)\.$/, m => ({act: {ok: (S, p, y) => y === S.P[p].m[0], run: (S, p) => status(S, opp(p), S.P[opp(p)].m[0], m[1]), v: () => 84}})],
  [/^Once during your turn, when you put this Pokémon from your hand onto your Bench, you may switch it with your Active Pokémon\. If you do, move all of your Energy in play to this Pokémon\.$/, () => ({drive: 1})],
  [/^Once during your turn, when you play this Pokémon from your hand to evolve 1 of your Pokémon, you may take a \[(\w)\] Energy from your Energy Zone and attach it to your Active \[(\w)\] Pokémon\.$/, m => ({on: (S, p) => { const a = S.P[p].m[0]; if (cd(a).ty === m[2]) attach(S, p, a, m[1]); }})],
  [/^Once during your turn, when you play this Pokémon from your hand to evolve 1 of your Pokémon, you may draw (\d+) cards\.$/, m => ({on: (S, p) => draw(S, p, +m[1])})],
  [/^Once during your turn, when you play this (?:card|Pokémon) from your hand to evolve 1 of your Pokémon, you may use this Ability\. Put a random (.+) from your deck onto your Bench\.$/, m => ({on: (S, p) => { const P = S.P[p], i = P.deck.findIndex(f => card(f).n === m[1]); if (i >= 0 && P.m.length < 4) { const f = P.deck.splice(i, 1)[0]; P.m.push(mon(f, S.t)); log(S, 'bench', p, f); } }})],
  [/^Once during your turn, you may switch your Active (?:\[(\w)\] )?Pokémon with 1 of your Benched (?:\[\w\] )?Pokémon\.$/, m => ({act: {ok: (S, p) => S.P[p].m.length > 1 && (!m[1] || cd(S.P[p].m[0]).ty === m[1]), tg: (S, p) => bench(S.P[p]).map((y, i) => i + 1), run: (S, p, y, i) => sw(S, p, i), v: (S, p, y, i) => { const a = best(S, p), b = best(S, p, 1); return b.m === i && b.v > a.v + 20 ? 45 : -1; }}})],
  [/^As long as this Pokémon is in play, attacks used by your Basic Pokémon do \+(\d+) damage to your opponent's Active Pokémon\.$/, m => ({pas: {k: 'coachB', n: +m[1]}})],
  [/^Each of your Pokémon that has any Energy attached recovers from all Special Conditions and can't be affected by any Special Conditions\.$/, () => ({pas: {k: 'flowerA'}})],
  [/^This Pokémon takes -(\d+) damage from attacks from \[(\w)\](?: or \[(\w)\])? Pokémon\.$/, m => ({pas: {k: 'thick', n: +m[1], ty: m[2] + (m[3] || '')}})],
  [/^At the end of your first turn, take a \[(\w)\] Energy from your Energy Zone and attach it to this Pokémon\.$/, m => ({pas: {k: 'eot1', ty: m[1]}})],
  [/^At the end of your turn, if this Pokémon is in the Active Spot, draw a card\.$/, () => ({pas: {k: 'pulse'}})],
  [/^At the end of each turn, if your opponent's Active Pokémon is Asleep, do (\d+) damage to that Pokémon\.$/, m => ({pas: {k: 'dream', n: +m[1]}})],
  [/^At the beginning of your turn, if this Pokémon is in the Active Spot, put a random \[(\w)\] Pokémon from your deck into your hand\.$/, m => ({pas: {k: 'sing', ty: m[1]}})],
  [/^Whenever you attach a \[(\w)\] Energy from your Energy Zone to this Pokémon, do (\d+) damage to your opponent's Active Pokémon\.$/, m => ({pas: {k: 'aura', ty: m[1], n: +m[2]}})],
  [/^As long as this Pokémon is on your Bench, your Active \[D\] Pokémon's Retreat Cost is 1 less\.$/, () => ({pas: {k: 'retD'}})],
  [/^As long as this Pokémon is in the Active Spot, it can evolve during your first turn or the turn you play it\.$/, () => ({pas: {k: 'quick'}})],
  [/^Prevent all damage done to this Pokémon by attacks from your opponent's Pokémon ex\.$/, () => ({pas: {k: 'noEx'}})],
  [/^Each of your Pokémon that has any \[P\] Energy attached recovers from all Special Conditions and can't be affected by any Special Conditions\.$/, () => ({pas: {k: 'flower'}})],
  [/^This Pokémon can't be affected by any Special Conditions\.$/, () => ({pas: {k: 'noSt'}})],
  [/^Attacks used by your \[(\w)\] Pokémon do \+(\d+) damage to your opponent's Active Pokémon\.$/, m => ({pas: {k: 'coach', ty: m[1], n: +m[2]}})],
  [/^This Pokémon takes -(\d+) damage from attacks\.$/, m => ({pas: {k: 'thick', n: +m[1]}})],
  [/^If this Pokémon has any Energy attached, it has no Retreat Cost\.$/, () => ({pas: {k: 'freeE'}})],
  [/^If this Pokémon has at least (\d+) \[(\w)\] Energy attached, it gets \+(\d+) HP\.$/, m => ({pas: {k: 'hpE', min: +m[1], ty: m[2], n: +m[3]}})],
  [/^If this Pokémon is in the Active Spot and is damaged by an attack from your opponent's Pokémon, do (\d+) damage to the Attacking Pokémon\.$/, m => ({pas: {k: 'rough', n: +m[1]}})]
];
/* Trainer cards: ok = can it be played, tg = targets, run, v = value for the quick AI */
const hand = (P, f) => P.hand.length, tgs = (S, p, t) => S.P[p].m.map((y, i) => i).filter(i => t(S.P[p].m[i], i));
const TR = [
  [/^Put 1 random Basic Pokémon from your deck into your hand\.$/, () => ({ok: (S, p) => S.P[p].deck.length, run: (S, p) => take(S, p, c => !c.k && !c.st, 1), v: () => 95})],
  [/^Put (\d) random (?:Basic \[(\w)\]|\[(\w)\]|Basic) Pokémon(?: with (\d+) HP or less)? from your deck into your hand\.$/, m => ({ok: (S, p) => S.P[p].deck.length, run: (S, p) => take(S, p, c => !c.k && (!/Basic/.test(m[0]) || !c.st) && (!(m[2] || m[3]) || c.ty === (m[2] || m[3])) && (!m[4] || c.hp <= +m[4]), +m[1]), v: (S, p) => S.P[p].m.length < 4 ? 66 : 45})],
  [/^Put (\d) random cards from among ([^.]+) from your deck into your hand\.$/, m => { const L = m[2].split(/, and |, | and /); return {ok: (S, p) => S.P[p].deck.length, run: (S, p) => take(S, p, c => L.includes(c.n), +m[1]), v: () => 64}; }],
  [/^Draw (\d) cards\.$/, m => ({ok: (S, p) => S.P[p].deck.length, run: (S, p) => draw(S, p, +m[1]), v: (S, p) => S.P[p].hand.length < 8 ? 65 : 30})],
  [/^Shuffle your hand into your deck\. Draw a card for each card in your opponent's hand\.$/, () => ({ok: (S, p) => S.P[opp(p)].hand.length, run: (S, p) => { const P = S.P[p], n = S.P[opp(p)].hand.length; P.deck.push(...P.hand); P.hand = []; shuf(P.deck); draw(S, p, n); }, v: (S, p) => (S.P[opp(p)].hand.length - S.P[p].hand.length) * 12 + 30})],
  [/^Your opponent shuffles their hand into their deck and draws a card for each of their remaining points needed to win\.$/, () => ({run: (S, p) => { const O = S.P[opp(p)]; O.deck.push(...O.hand); O.hand = []; shuf(O.deck); draw(S, opp(p), 3 - O.pts); }, v: (S, p) => (S.P[opp(p)].hand.length - 3 + S.P[opp(p)].pts) * 12 + 22})],
  [/^Switch in 1 of your opponent's Benched Pokémon that has damage on it to the Active Spot\.$/, () => gust(y => y.d > 0)],
  [/^You can use this card only if you have (.+) in play\. Switch in 1 of your opponent's Benched Pokémon to the Active Spot\.$/, m => gust(() => 1, m[1].split(/, or |, | or /))],
  [/^Switch in 1 of your opponent's Benched (Basic )?Pokémon to the Active Spot\.$/, m => gust(y => !m[1] || !cd(y).st)],
  [/^Switch out your opponent's Active (Basic )?Pokémon to the Bench\. \(Your opponent chooses the new Active Pokémon\.\)$/, m => ({ok: (S, p) => S.P[opp(p)].m.length > 1 && (!m[1] || !cd(S.P[opp(p)].m[0]).st), run: (S, p) => S.pend.push({p: opp(p), k: 'sw'}), v: (S, p) => { const b = best(S, p); return b.d && b.d < left(S, S.P[opp(p)].m[0]) ? 55 : 12; }})],
  [/^Shuffle 1 of your Future Pokémon in play into your deck\.$/, () => ({tg: (S, p) => tgs(S, p, (y, i) => /^(Iron |Miraidon)/.test(cd(y).n) && S.P[p].m.length > 1), run: (S, p, i) => gone(S, p, i, 'deck'), v: (S, p, i) => { const y = S.P[p].m[i]; return y.d >= maxHp(S, y) * .5 && y.e.length < 2 ? 50 : -1; }})],
  [/^Put 1 of your \[(\w)\] Pokémon that has damage on it into your hand\.$/, m => ({tg: (S, p) => tgs(S, p, (y, i) => cd(y).ty === m[1] && y.d && S.P[p].m.length > 1), run: (S, p, i) => gone(S, p, i, 'hand'), v: (S, p, i) => { const y = S.P[p].m[i]; return y.d >= maxHp(S, y) * .5 && (i || best(S, p, 1).d) ? 58 : -1; }})],
  [/^Heal (\d+) damage from 1 of your (?:\[(\w)\] )?Pokémon(, and it recovers from all Special Conditions)?\.$/, m => ({tg: (S, p) => tgs(S, p, y => (y.d || m[3] && (y.sl || y.pa || y.po || y.bu || y.co)) && (!m[2] || cd(y).ty === m[2])), run: (S, p, i) => { const y = S.P[p].m[i]; heal(S, p, y, +m[1]); if (m[3]) y.sl = y.pa = y.po = y.bu = y.co = 0; }, v: (S, p, i) => { const y = S.P[p].m[i]; return Math.min(y.d, +m[1]) + (y.sl || y.pa ? 40 : 0) + (i ? 0 : 6); }})],
  [/^Heal (\d+) damage from your Active Pokémon\. If you healed any damage in this way, flip a coin\. If heads, put this [^.]+ into your hand instead of the discard pile\.$/, m => ({ok: (S, p) => S.P[p].m[0].d, run: (S, p, i, f) => { if (heal(S, p, S.P[p].m[0], +m[1]) && flip()) { const P = S.P[p]; P.disc.splice(P.disc.lastIndexOf(f), 1); P.hand.push(f); log(S, 'back', p, f); } }, v: (S, p) => S.P[p].m[0].d >= +m[1] ? 75 : 20})],
  [/^Heal (\d+) damage from your Active Pokémon\.$/, m => ({ok: (S, p) => S.P[p].m[0].d, run: (S, p) => heal(S, p, S.P[p].m[0], +m[1]), v: (S, p) => S.P[p].m[0].d >= +m[1] ? 60 : 15})],
  [/^Look at the top (\d) cards of your deck and put 1 of them into your hand\. Shuffle back into your deck\.$/, m => ({ok: (S, p) => S.P[p].deck.length, run: (S, p) => { const o = S.P[p].deck.slice(-m[1]); S.pend.push({p, k: 'pick', o: [...new Set(o)]}); }, v: () => 62})],
  [/^Choose 1 of your Basic Pokémon in play\. If you have a Stage 2 card in your hand that evolves from that Pokémon/, () => ({candy: 1})],
  [/^Move a (.+) Energy from 1 of your Benched Pokémon to your Active Pokémon\.$/, m => { const T = m[1].match(/[A-Z](?=\])/g) || []; return {tg: (S, p) => tgs(S, p, (y, i) => i && T.some(t => y.e.includes(t))), run: (S, p, i) => { const P = S.P[p], y = P.m[i], t = T.find(q => y.e.includes(q)); y.e = y.e.replace(t, ''); P.m[0].e += t; log(S, 'ene', p, P.m[0].f, t); }, v: (S, p, i) => { const a = S.P[p].m[0]; return needs(S, a) > 0 && needs(S, a) <= S.P[p].hand.filter(f => card(f).n === 'Elemental Switch').length + (S.P[p].en ? 1 : 0) ? 74 : -1; }}; }],
  [/^Attach (a|\d) \[(\w)\] Energy from your discard pile to your Active (?:\[(\w)\] Pokémon|([^.]+))\.$/, m => ({ok: (S, p) => S.P[p].dE.includes(m[2]) && (m[3] ? cd(S.P[p].m[0]).ty === m[3] : cd(S.P[p].m[0]).n === m[4]), run: (S, p) => { const P = S.P[p]; let n = num(m[1]); while (n-- && P.dE.includes(m[2])) { P.dE = P.dE.replace(m[2], ''); P.m[0].e += m[2]; log(S, 'ene', p, P.m[0].f, m[2]); } }, v: () => 83})],
  [/^During this turn, attacks used by your \[(\w)\] Pokémon do \+(\d+) damage to your opponent's Active Pokémon( ex)?\.$/, m => ({run: (S, p) => { S.P[p].kor = [m[1], +m[2], m[3] ? 1 : 0]; }, v: (S, p) => { const b = best(S, p), o = S.P[opp(p)].m[0]; if (cd(S.P[p].m[0]).ty !== m[1] || m[3] && !isEx(cd(o)) || !b.d) return -1; return b.d < left(S, o) && b.d + +m[2] >= left(S, o) ? 72 : 20; }})],
  [/^During this turn, attacks used by your Pokémon do \+(\d+) damage to your opponent's Active Pokémon\.$/, m => ({run: (S, p) => { S.P[p].kor = ['', +m[1], 0]; }, v: (S, p) => { const b = best(S, p), o = left(S, S.P[opp(p)].m[0]); return b.d && b.d < o && b.d + +m[1] >= o ? 72 : -1; }})],
  [/^During this turn, the Retreat Cost of your Active Pokémon is (\d) less\.$/, m => ({ok: (S, p) => !S.P[p].ret && retCost(S, p) > 0 && S.P[p].m.length > 1, run: (S, p) => { S.P[p].xs = (S.P[p].xs || 0) + +m[1]; }, v: (S, p) => best(S, p, 1).d > best(S, p).d + 20 && S.P[p].m[0].e.length < retCost(S, p) ? 60 : -1})],
  [/^Discard a Pokémon Tool card from a Pokémon \(yours or your opponent's\) ?, or discard a Stadium card in play\.$/, () => ({tg: (S, p) => [...S.P[opp(p)].m.map((y, i) => y.tool != null ? i : -1).filter(i => i >= 0), ...(S.st ? [9] : [])], run: (S, p, i) => { if (i === 9) { S.P[S.sp].disc.push(S.st); log(S, 'offC', S.sp, S.st); S.st = 0; } else { const O = S.P[opp(p)], y = O.m[i]; O.disc.push(y.tool); log(S, 'offC', opp(p), y.tool); y.tool = null; } }, v: (S, p, i) => i === 9 ? S.sp !== p ? 50 : -1 : 52})],
  [/^Flip a coin\. If heads, take a \[(\w)\] Energy from your Energy Zone and attach it to 1 of your Benched \[(\w)\] Pokémon\.$/, m => ({tg: (S, p) => tgs(S, p, (y, i) => i && cd(y).ty === m[2]), run: (S, p, i) => { const h = flip() ? 1 : 0; log(S, 'coin', p, h, 1); if (h) attach(S, p, S.P[p].m[i], m[1]); }, v: (S, p, i) => 84 + (needs(S, S.P[p].m[i]) > 0 ? 3 : 0)})],
  [/^Heal (\d+) damage from 1 of your Stage 2 Pokémon\.$/, m => ({tg: (S, p) => tgs(S, p, y => y.d && cd(y).st === 2), run: (S, p, i) => heal(S, p, S.P[p].m[i], +m[1]), v: (S, p, i) => Math.min(S.P[p].m[i].d, +m[1]) + (i ? 0 : 6)})],
  [/^Choose a Pokémon in your hand and switch it with a random Pokémon in your deck\.$/, () => ({hand: 1, tg: (S, p) => S.P[p].deck.some(f => !card(f).k) ? [...new Set(S.P[p].hand.filter(f => !card(f).k))] : [], run: (S, p, f) => { const P = S.P[p]; if (take(S, p, c => !c.k, 1)) { drop(P, f); P.deck.push(f); shuf(P.deck); } }, v: (S, p, f) => { const c = card(f), P = S.P[p]; return c.st && !P.m.some(m => cd(m).n === c.from || c.st === 2 && NX[c.from] === cd(m).n) || P.hand.filter(g => g === f).length > 1 ? 60 : 10; }})],
  [/^Put 2 random Pokémon from your deck into your hand\. For each Pokémon you put into your hand in this way, choose a Pokémon to shuffle from your hand into your deck\.$/, () => ({ok: (S, p) => S.P[p].deck.some(f => !card(f).k), run: (S, p) => { let n = take(S, p, c => !c.k, 2); while (n-- > 0) S.pend.push({p, k: 'back'}); }, v: (S, p) => S.P[p].hand.some(f => !card(f).k) ? 58 : 40})],
  [/^Choose 1 of your \[(\w)\] Pokémon in play\. Put a random \[\w\] Pokémon from your deck that evolves from that Pokémon onto that Pokémon to evolve it\. You can't use this card during your first turn or on a Pokémon that was put into play this turn\.$/, m => ({ok: (S, p) => S.P[p].t > 1, tg: (S, p) => tgs(S, p, y => cd(y).ty === m[1] && y.pt < S.t && NXT.has(cd(y).n)), run: (S, p, i) => { const P = S.P[p], y = P.m[i], L = P.deck.filter(f => !card(f).k && card(f).from === cd(y).n); if (L.length) { const f = L[R(L.length)]; P.deck.splice(P.deck.indexOf(f), 1); shuf(P.deck); evolve(S, p, y, f); } }, v: (S, p, i) => S.P[p].deck.some(f => card(f).from === cd(S.P[p].m[i]).n) ? 91 : -1})],
  // Tools
  [/^If the Pokémon this card is attached to is Knocked Out by damage from an attack from your opponent's Pokémon, draw cards until you have (\d) cards in your hand\.$/, m => ({tool: {egg: +m[1]}})],
  [/^Attacks used by the (?:\[(\w)\] Pokémon|Pokémon|(.+?)) this card is attached to do \+(\d+) damage to your opponent's Active Pokémon\.$/, m => ({tool: {atk: +m[3], ty: m[1], only: m[2]}})],
  [/^If this card is attached to a Pokémon, discard it at the end of your opponent's turn\. If the Pokémon this card is attached to is in the Active Spot and takes (\d+) or more damage from an attack from your opponent's Pokémon, do (\d+) damage to the Attacking Pokémon\.$/, m => ({tool: {rough: +m[2], min: +m[1], bomb: 1}})],
  [/^The Retreat Cost of the \[(\w)\] Pokémon this card is attached to is (\d) less\.$/, m => ({tool: {ret: +m[2], ty: m[1]}})],
  [/^The (?:\[(\w)\] )?Pokémon this card is attached to gets \+(\d+) HP\.$/, m => ({tool: {hp: +m[2], ty: m[1]}})],
  [/^At the end of your turn, if the \[(\w)\] Pokémon this card is attached to is in the Active Spot, do (\d+) damage to your opponent's Active Pokémon\.$/, m => ({tool: {eot: +m[2], ty: m[1]}})],
  [/^The Basic Pokémon this card is attached to takes -(\d+) damage from attacks from your opponent's Pokémon\.$/, m => ({tool: {gd: +m[1], basic: 1}})],
  [/^The Retreat Cost of the (Basic )?Pokémon this card is attached to is (\d) less\.$/, m => ({tool: {ret: +m[2], basic: m[1] ? 1 : 0}})],
  [/^Prevent all effects of attacks used by your opponent's Pokémon done to the Pokémon this card is attached to\. \(Existing effects are not removed\.\)$/, () => ({tool: {veil: 1}})],
  [/^If the Pokémon this card is attached to is in the Active Spot and is damaged by an attack from your opponent's Pokémon, do (\d+) damage to the Attacking Pokémon\.$/, m => ({tool: {rough: +m[1]}})],
  // Stadiums
  [/^Once during each player's turn, that player may put a random Basic \[(\w)\] Pokémon from their deck into their hand\.$/, m => ({stad: {find: m[1]}})],
  [/^At the end of each player's turn, that player heals (\d+) damage from each of their Pokémon that has any \[(\w)\] Energy attached\.$/, m => ({stad: {heal: +m[1], hty: m[2]}})],
  [/^Prevent all damage done to Benched Pokémon \(both yours and your opponent's\) by the opponent's attacks and Abilities\.$/, () => ({stad: {dry: 1}})],
  [/^At the end of each player's turn, that player draws cards until they have (\d) cards in their hand\.$/, m => ({stad: {hike: +m[1]}})],
  [/^Once during each player's turn, that player may discard the Energy that has been generated in their Energy Zone\. If they do, the next Energy is produced\.$/, () => ({stad: {cave: 1}})],
  [/^The Retreat Cost of each (?:\[ ?(\w) ?\] )?Pokémon in play \(both yours and your opponent's\) is (\d) less\.$/, m => ({stad: {ret: +m[2], ty: m[1]}})],
  [/^Each Basic Pokémon in play \(both yours and your opponent's\) gets \+(\d+) HP\.$/, m => ({stad: {hp: +m[1]}})],
  [/^Attacks used by (?:each )?(Stage 1|Stage 2|Basic|\[\w\]) Pokémon in play \(both yours and your opponent's\) do \+(\d+) damage to the opponent's Active Pokémon( ex)?\.$/, m => ({stad: {atk: +m[2], who: m[1], ex: m[3] ? 1 : 0}})]
];
function gust(t, need) { return {tg: (S, p) => need && !all(S.P[p]).some(y => need.includes(cd(y).n)) ? [] : S.P[opp(p)].m.map((y, i) => i).filter(i => i && t(S.P[opp(p)].m[i])), run: (S, p, i) => sw(S, opp(p), i), v: (S, p, i) => { const O = S.P[opp(p)], y = O.m[i], b = best(S, p, 0, y), a = best(S, p); if (b.d >= left(S, y) && a.d < left(S, O.m[0])) return 70 + cd(y).pts * 10; if (b.d >= left(S, y) && cd(y).pts > cd(O.m[0]).pts) return 73; return S.P[opp(p)].m[0].e.length >= 2 && !y.e && a.d < left(S, O.m[0]) ? 25 : -1; }}; }
const norm = s => (s || '').replace(/\[ (\w) \]/g, '[$1]').replace(/[−–]/g, '-').replace(/[’`]/g, "'").replace(/Pokemon/g, 'Pokémon').replace(/\s+/g, ' ').trim();
function parse(L, s) { let r = null; for (const [re, f] of L) { const m = re.exec(s); if (m) { r = [f(m), m[0]]; break; } } return r; }
function compile(f) {
  const c = F[f], o = {f, n: c[0], k: c[1], ty: c[2], hp: c[3], st: c[4], from: c[5], rt: c[6], wk: c[7], sub: c[9], pts: c[14] || 1, at: [], why: ''};
  if (c[1] && c[3]) { o.fos = 1; o.ty = 'C'; o.st = 0; if (!/^Play this card as if it were a \d+-HP Basic/.test(norm(c[13]))) o.why = c[0]; return o; }
  if (c[1]) { const s = norm(c[13]), r = parse(TR, s); if (!r) o.why = c[0]; else if (r[0].tool) o.tool = r[0].tool; else if (r[0].stad) o.stad = r[0].stad; else o.tr = r[0]; if (o.sub === 'Tool' && !o.tool || o.sub === 'Stadium' && !o.stad) o.why = c[0]; return o; }
  if (c[11][0]) { o.abi = c[11][0][0]; const r = parse(AB, norm(c[11][0][1])); if (!r) o.why = c[0] + ': ' + o.abi; else Object.assign(o, r[0]); }
  for (const a of c[12]) { const x = {n: a[0], cost: a[1].replace(/[^GRWLPFDMC]/g, ''), d: parseInt(a[2]) || 0, ops: [], v: 0, want: 0}; let s = norm(a[3]); while (s) { const r = parse(AT, s); if (!r) { o.why = c[0] + ': ' + a[0]; break; } x.ops.push(r[0]); x.v += r[0].v || 0; x.want += r[0].want || 0; if (r[0].tg) x.tg = r[0].tg; s = s.slice(r[1].length).trim(); } o.at.push(x); }
  return o;
}
/* ---------- damage ---------- */
function calc(S, p, me, op, d, raw) { // attack damage on the Active Pokémon
  if (d <= 0) return 0; const a = cd(me), o = cd(op), P = S.P[p]; if (!raw && op.gd && op.gd[1] === S.t && op.gd[0] > 900) return 0; if (!raw && o.pas && o.pas.k === 'noEx' && isEx(a)) return 0;
  for (const m of P.m) if (m) { const z = cd(m).pas; if (z && (z.k === 'coach' && z.ty === a.ty || z.k === 'coachB' && !a.st)) d += z.n; } if (me.tool != null) { const u = card(me.tool).tool; if (u.atk && (!u.only || u.only === a.n) && (!u.ty || u.ty === a.ty)) d += u.atk; }
  const s = stad(S); if (s.atk && (!s.ex || isEx(o)) && (s.who === 'Stage 1' ? a.st === 1 : s.who === 'Stage 2' ? a.st === 2 : s.who === 'Basic' ? !a.st : s.who[1] === a.ty)) d += s.atk;
  if (P.kor && (!P.kor[0] || P.kor[0] === a.ty) && (!P.kor[2] || isEx(o))) d += P.kor[1]; if (raw !== 2 && o.wk && o.wk === a.ty) d += 20; if (me.wd && me.wd[1] === S.t) d -= me.wd[0]; if (raw) return Math.max(0, d);
  if (op.gd && op.gd[1] === S.t) d -= op.gd[0]; if (o.pas && o.pas.k === 'thick' && (!o.pas.ty || o.pas.ty.includes(a.ty))) d -= o.pas.n; if (op.tool != null) { const t = card(op.tool).tool; if (t.gd && (!t.basic || !o.st)) d -= t.gd; } return Math.max(0, d);
}
const dry = n => n / 2;
function est(S, p, me, at, op, t) { const x = {d: at.d + buf(S, me, at), me, op, cost: at.cost, x: t, fl: dry, dry: 1}; for (const o of at.ops) if (o.pre) o.pre(S, p, x); return calc(S, p, me, op, x.d, x.raw); }
// best attack of the Active Pokémon (bn = of the Bench) with the energy it has: {d, i, v}
function best(S, p, bn, op) { const P = S.P[p]; op = op || S.P[opp(p)].m[0]; let b = {d: 0, i: -1, v: 0, m: 0}; if (!op) return b; for (let j = bn ? 1 : 0; j < (bn ? P.m.length : 1); j++) { const m = P.m[j]; if (!m) continue; const c = cd(m); for (let i = 0; i < c.at.length; i++) if (pay(m.e, cost(S, m, c.at[i]))) { const d = est(S, p, m, c.at[i], op), v = Math.min(d, left(S, op)) + (d >= left(S, op) ? 60 * cd(op).pts : 0) + c.at[i].v; if (b.i < 0 || v > b.v) b = {d, i, v, m: j}; } } return b; }
function needs(S, m) { const c = cd(m); let b = 99; for (const a of c.at) { if (!a.cost.length && c.at.length > 1) continue; let n = Math.max(0, a.cost.length + a.want - m.e.length); for (const t of 'GRWLPFDM') { const k = cnt(a.cost, t); if (k) n = Math.max(n, k + (a.want || 0) - cnt(m.e, t)); } b = Math.min(b, n); if (a.d >= 100 || c.at.length === 1) b = n; } return b === 99 ? 0 : b; }
/* ---------- a game ---------- */
function start(d0, d1, o = {}) { // deck: {l: [card, ...20], e: 'RW'}
  const mk = d => { let deck; do deck = shuf(d.l.slice()); while (!deck.slice(-5).some(f => !card(f).k && !card(f).st)); return {m: [null], hand: deck.splice(-5), deck, disc: [], dE: '', en: '', nx: d.e[R(d.e.length)], ty: d.e, pts: 0, t: 0, sup: 0, stu: 0, ret: 0, xs: 0, kor: null, cv: 0, kot: null, noI: 0, noS: 0}; };
  return {P: [mk(d0), mk(d1)], first: o.first != null ? o.first : R(2), cur: 0, t: 0, st: 0, sp: 0, ph: 'setup', pend: [], win: null, log: [], sim: o.sim ? 1 : 0, dbl: 0};
}
const cm = m => m && {...m, u: m.u.slice()}, cp = P => ({...P, m: P.m.map(cm), hand: P.hand.slice(), deck: P.deck.slice(), disc: P.disc.slice()}), clone = S => ({...S, P: [cp(S.P[0]), cp(S.P[1])], pend: S.pend.map(x => ({...x})), log: [], sim: 1});
const who = S => S.pend.length ? S.pend[0].p : S.cur;
const evolve = (S, p, m, f) => { log(S, 'evo', p, m.f, f); m.u.push(m.f); m.f = f; m.pt = S.t; m.au = 0; calm(m); const c = card(f); if (c.on) { log(S, 'abi', p, f); c.on(S, p); } };
function legal(S) {
  if (S.win != null) return []; const A = [], p = who(S), P = S.P[p], H = [...new Set(P.hand)];
  if (S.pend.length) { const q = S.pend[0]; if (q.k === 'pick') return q.o.map(f => ({t: 'pick', f})); if (q.k === 'back') return H.filter(f => !card(f).k).map(f => ({t: 'back', f})); return bench(P).map((m, i) => ({t: 'go', m: i + 1})); }
  if (S.ph === 'setup') { for (const f of H) if (!card(f).k && !card(f).st && P.m.length < 4) A.push({t: 'set', f}); if (P.m[0]) A.push({t: 'ok'}); return A; }
  const a = P.m[0], O = S.P[opp(p)], t1 = P.t === 1;
  for (const f of H) { const c = card(f);
    if (!c.k || c.fos) { if (!c.st) { if (P.m.length < 4) { A.push({t: 'bench', f}); if (c.drive) A.push({t: 'bench', f, x: 1}); } } else P.m.forEach((m, i) => { const d = cd(m), qk = d.pas && d.pas.k === 'quick' && !i; if (d.n === c.from && (qk || !t1 && m.pt < S.t)) A.push({t: 'evo', f, m: i}); }); continue; }
    if (c.sub === 'Supporter' && (P.sup || P.noS === S.t) || c.sub === 'Item' && P.noI === S.t) continue; if (c.sub === 'Tool') { P.m.forEach((m, i) => { if (m.tool == null) A.push({t: 'tool', f, m: i}); }); continue; }
    if (c.sub === 'Stadium') { if (!P.stu && (!S.st || card(S.st).n !== c.n)) A.push({t: 'stad', f}); continue; } const r = c.tr; if (!r) continue;
    if (r.candy) { if (!t1) for (const g of H) { const d = card(g); if (!d.k && d.st === 2) P.m.forEach((m, i) => { if (!cd(m).st && m.pt < S.t && NX[d.from] === cd(m).n) A.push({t: 'candy', f, g, m: i}); }); } continue; }
    if (r.ok && !r.ok(S, p)) continue; if (r.tg) for (const x of r.tg(S, p)) A.push({t: 'tr', f, x}); else A.push({t: 'tr', f});
  }
  if (P.en) P.m.forEach((m, i) => A.push({t: 'ene', m: i})); if (stad(S).cave && P.en && P.cv !== S.t) A.push({t: 'cave'}); if (stad(S).find && P.cv !== S.t && P.deck.length) A.push({t: 'sta'}); P.m.forEach((m, i) => { if (cd(m).fos && P.m.length > 1) A.push({t: 'toss', m: i}); });
  P.m.forEach((m, i) => { const c = cd(m); if (c.act && m.au !== S.t && (!c.act.ok || c.act.ok(S, p, m))) { if (c.act.tg) for (const x of c.act.tg(S, p)) A.push({t: 'abi', m: i, x}); else A.push({t: 'abi', m: i}); } });
  const free = !a.sl && !a.pa; if (free && !P.ret && a.nr !== S.t && P.m.length > 1 && a.e.length >= retCost(S, p)) bench(P).forEach((m, i) => A.push({t: 'ret', m: i + 1}));
  if (free && a.na !== S.t) cd(a).at.forEach((x, i) => { if (pay(a.e, cost(S, a, x))) { const T = x.tg ? x.tg(S, p) : null; if (T && T.length) for (const y of T) A.push({t: 'atk', i, x: y}); else A.push({t: 'atk', i}); } });
  A.push({t: 'end'}); return A;
}
const drop = (P, f) => { const i = P.hand.indexOf(f); if (i >= 0) P.hand.splice(i, 1); };
function play(S, A) {
  const p = who(S), P = S.P[p]; if (S.pend.length) { const q = S.pend.shift(); if (q.k === 'pick') { P.deck.splice(P.deck.lastIndexOf(A.f), 1); if (P.hand.length < 10) P.hand.push(A.f); shuf(P.deck); log(S, 'find', p, [A.f]); } else if (q.k === 'back') { drop(P, A.f); P.deck.push(A.f); shuf(P.deck); } else sw(S, p, A.m); return go(S); }
  switch (A.t) {
    case 'set': drop(P, A.f); if (!P.m[0]) P.m[0] = mon(A.f, 0); else P.m.push(mon(A.f, 0)); return S;
    case 'ok': if (S.cur === 0) { S.cur = 1; return S; } S.cur = opp(S.first); S.ph = 'next'; log(S, 'first', S.first); return go(S);
    case 'bench': { drop(P, A.f); const m = mon(A.f, S.t); P.m.push(m); log(S, 'bench', p, A.f); if (A.x) { let e = ''; for (const y of P.m) { e += y.e; y.e = ''; } sw(S, p, P.m.length - 1); m.e = e; log(S, 'abi', p, A.f); } break; }
    case 'evo': case 'candy': { const m = P.m[A.m], f = A.t === 'candy' ? A.g : A.f; drop(P, f); if (A.t === 'candy') { drop(P, A.f); P.disc.push(A.f); log(S, 'play', p, A.f); } evolve(S, p, m, f); break; }
    case 'ene': { const e = P.en; P.en = ''; attach(S, p, P.m[A.m], e); break; }
    case 'cave': P.dE += P.en; P.en = P.nx; P.nx = P.ty[R(P.ty.length)]; P.cv = S.t; log(S, 'cave', p, S.st); break;
    case 'sta': P.cv = S.t; { const y = stad(S).find; take(S, p, c => !c.k && !c.st && c.ty === y, 1); } break;
    case 'toss': gone(S, p, A.m); break;
    case 'tool': drop(P, A.f); P.m[A.m].tool = A.f; log(S, 'tool', p, A.f, P.m[A.m].f); break;
    case 'stad': drop(P, A.f); if (S.st) S.P[S.sp].disc.push(S.st); S.st = A.f; S.sp = p; P.stu = 1; log(S, 'play', p, A.f); break;
    case 'tr': { const c = card(A.f); drop(P, A.f); P.disc.push(A.f); if (c.sub === 'Supporter') P.sup = 1; log(S, 'play', p, A.f); c.tr.run(S, p, A.x, A.f); break; }
    case 'abi': { const m = P.m[A.m]; m.au = S.t; log(S, 'abi', p, m.f); cd(m).act.run(S, p, m, A.x); break; }
    case 'ret': { let n = retCost(S, p); const m = P.m[0], c = cd(m); while (n-- > 0) { const keep = c.at.map(a => a.cost).join(''); const i = [...m.e].findIndex(e => !keep.includes(e)); discE(S, p, m, i >= 0 ? m.e[i] : m.e[0], 1); } P.ret = 1; log(S, 'ret', p, m.f); sw(S, p, A.m); break; }
    case 'atk': attack(S, p, A); S.ph = 'post'; break;
    case 'end': S.ph = 'post'; break;
  }
  return go(S);
}
function attack(S, p, A) {
  const P = S.P[p], q = opp(p), me = P.m[0], op = S.P[q].m[0], at = cd(me).at[A.i]; if (me.co && !flip()) return log(S, 'miss', p, me.f, at.n); if (me.sm === S.t && !flip()) return log(S, 'miss', p, me.f, at.n);
  let hd = 0, fl = 0; const x = {d: at.d + buf(S, me, at), me, op, cost: at.cost, x: A.x, done: 0, fl: n => { let h = 0; for (let i = 0; i < n; i++) h += flip() ? 1 : 0; hd += h; fl += n; return h; }}; log(S, 'atk', p, me.f, at.n); for (const o of at.ops) if (o.bef) o.bef(S, p, x); for (const o of at.ops) if (o.pre) o.pre(S, p, x); const n0 = fl; if (n0) log(S, 'coin', p, hd, fl);
  const d = calc(S, p, me, op, x.d, x.raw); if (d) { x.done = Math.min(d, left(S, op)); hurt(S, q, op, d, me.f); const r = (cd(op).pas && cd(op).pas.k === 'rough' ? cd(op).pas.n : 0) + (op.tool != null && d >= (card(op.tool).tool.min || 0) && card(op.tool).tool.rough || 0) + (op.rg && op.rg[1] === S.t ? op.rg[0] : 0); if (r) hurt(S, p, me, r, op.f); }
  if (!x.no) for (const o of at.ops) if (o.post) o.post(S, p, x); if (fl > n0) log(S, 'coin', p, hd, fl);
}
function go(S) {
  for (let g = 0; g < 60; g++) {
    let ko = 0; for (let p = 0; p < 2; p++) { const P = S.P[p]; for (let i = P.m.length - 1; i >= 0; i--) { const m = P.m[i]; if (m && left(S, m) <= 0) { S.P[opp(p)].pts += cd(m).pts; if (p !== S.cur && S.ph === 'post') { P.kot = [S.t, (P.kot && P.kot[0] === S.t ? P.kot[1] : '') + cd(m).ty]; const g = m.tool != null && card(m.tool).tool.egg; if (g) P.egg = g; } log(S, 'ko', p, m.f, cd(m).pts); gone(S, p, i); ko = 1; } } if (P.egg) { draw(S, p, P.egg - P.hand.length); P.egg = 0; } }
    if (S.ph !== 'setup') { const w = [0, 1].map(p => (S.P[p].pts >= 3 ? 1 : 0) + (all(S.P[opp(p)]).length ? 0 : 1)); if (w[0] || w[1]) { S.win = w[0] === w[1] ? 2 : w[0] > w[1] ? 0 : 1; S.pend = []; log(S, 'win', S.win); return S; } }
    if (ko) S.pend = S.pend.filter(q => q.k !== 'sw' || S.P[q.p].m[0] && S.P[q.p].m.length > 1);
    for (const p of [opp(S.cur), S.cur]) if (!S.P[p].m[0] && !S.pend.some(q => q.p === p && q.k === 'pr')) S.pend.unshift({p, k: 'pr'}); if (S.pend.length) return S;
    if (S.ph === 'main') return S;
    if (S.ph === 'post') { const p = S.cur, P = S.P[p], a = P.m[0], O = S.P[opp(p)]; if (S.dbl) { const n = S.dbl, d = calc(S, p, a, O.m[0], n); S.dbl = 0; hurt(S, opp(p), O.m[0], d, a.f); continue; } S.ph = 'next';
      for (const m of P.m) { const z = cd(m).pas; if (z && z.k === 'eot1' && P.t === 1) attach(S, p, m, z.ty); } const z = cd(a).pas; if (z && z.k === 'pulse') draw(S, p, 1); if (a.tool != null) { const t = card(a.tool).tool; if (t.eot && t.ty === cd(a).ty) hurt(S, opp(p), O.m[0], t.eot, a.tool); }
      for (const q of [0, 1]) for (const m of S.P[q].m) { const y = cd(m).pas; if (y && y.k === 'dream' && S.P[opp(q)].m[0].sl) hurt(S, opp(q), S.P[opp(q)].m[0], y.n, m.f); }
      for (const q of [p, opp(p)]) { const m = S.P[q].m[0]; if (m.po) hurt(S, q, m, 10, 'po'); if (m.bu) { hurt(S, q, m, 20, 'bu'); if (flip()) m.bu = 0; } if (m.sl && flip()) { m.sl = 0; log(S, 'wake', q, m.f); } if (m.pa && q === p) m.pa = 0; }
      const w = stad(S); if (w.heal) for (const m of P.m) if (m.e.includes(w.hty)) heal(S, p, m, w.heal); for (const m of O.m) if (m.tool != null && card(m.tool).tool.bomb) { O.disc.push(m.tool); m.tool = null; } const h = w.hike; if (h && P.hand.length < h) draw(S, p, h - P.hand.length); continue; }
    if (S.ph === 'next') { if (S.t >= 30) { S.win = 2; log(S, 'win', 2); return S; } S.t++; S.cur = opp(S.cur); const p = S.cur, P = S.P[p]; P.t++; P.sup = P.stu = P.ret = P.xs = 0; P.kor = null; S.ph = 'main'; log(S, 'turn', p, S.t); if (S.t > 1) { P.en = P.nx; P.nx = P.ty[R(P.ty.length)]; } else P.en = ''; draw(S, p, 1); const z = cd(P.m[0]).pas; if (z && z.k === 'sing') take(S, p, c => !c.k && c.ty === z.ty, 1); return S; }
    return S;
  }
  return S;
}
/* ---------- quick AI: a value for every action, the highest first ---------- */
const SV = {"Professor's Research": 9, Cyrus: 9, Sabrina: 7, "Blue's Provocation": 9, Copycat: 6, Korrina: 8};
const worth = (S, p, m) => { const c = cd(m); let d = 0; for (const a of c.at) d = Math.max(d, a.d + a.v * .5 + a.ops.filter(o => o.pre).length * 30); return d; };
function sc(S, p, A) {
  const P = S.P[p], O = S.P[opp(p)], a = P.m[0], o = O.m[0], rn = Math.random();
  switch (A.t) {
    case 'pick': { const c = card(A.f); if (!c.k) { if (c.st && P.m.some(m => cd(m).n === c.from)) return 60; if (!c.st && P.m.length < 3) return 50; return 25 + rn; } return 35 + (c.sub === 'Supporter' && !P.sup ? 8 : 0) + rn; }
    case 'back': { const c = card(A.f); return (c.st && !P.m.some(m => cd(m).n === c.from || c.st === 2 && NX[c.from] === cd(m).n) ? 40 : 10) + (P.hand.filter(g => g === A.f).length > 1 ? 25 : 0) + (P.m.length > 3 && !c.st ? 20 : 0) + rn; }
    case 'go': { const m = P.m[A.m]; let b = 0; for (const x of cd(m).at) if (pay(m.e + (P.nx || ''), x.cost)) b = Math.max(b, est(S, p, m, x, o || {f: m.f, e: '', d: 0, tool: null}) + x.v); return b * 1.2 + left(S, m) * .25 - cd(m).pts * 12 + m.e.length * 8 + rn; }
    case 'set': { const c = card(A.f); if (P.m[0]) return 5; const n = P.hand.filter(f => card(f).from === c.n).length; return 60 + Math.min(c.hp, 140) * .15 - c.pts * 14 - (c.st === 0 && NXT.has(c.n) ? 10 + n * 3 : 0) + (c.pas && /pulse|sing|quick/.test(c.pas.k) ? 25 : 0) - c.rt * 3 - (c.drive ? 60 : 0) + rn * 4; }
    case 'ok': return 1;
    case 'bench': { const c = card(A.f); if (A.x) { let e = ''; for (const m of P.m) e += m.e; const m = {...mon(A.f, S.t), e: e + (P.en || '')}; let d = 0; for (const x of c.at) if (pay(m.e, x.cost)) d = Math.max(d, est(S, p, m, x, o)); const b = best(S, p); return d > b.d + 20 && (d >= left(S, o) || e.length >= 2 && !b.d) ? 48 : -1; } if (c.drive) return P.m.length === 1 ? 20 : -1; const f = P.m.length; return NXT.has(c.n) ? 92 - f : f >= 3 && c.pts === 1 && c.hp < 60 ? 40 : 88 - f; }
    case 'evo': return 91 + (A.m ? 0 : 1); case 'candy': return 93;
    case 'ene': { const m = P.m[A.m], n = needs(S, m); let v = 40; if (!A.m) { const b0 = best(S, p).v; m.e += P.en; const b1 = best(S, p).v; m.e = m.e.slice(0, -1); if (b1 > b0) v += 18 + Math.min(20, (b1 - b0) * .2); if (cd(m).pas && cd(m).pas.k === 'aura') v += 12; if (m.d > maxHp(S, m) * .7 && b1 <= b0) v -= 15; } if (n > 0) v += 14 - Math.min(n, 4) * 2 + Math.min(12, worth(S, p, m) * .07); else v -= 8; if (cd(m).pas && cd(m).pas.k === 'aura' && A.m) v += 14; if (NXT.has(cd(m).n)) v += 4; return v + rn; }
    case 'cave': return P.en && (!P.ty[1] || !best(S, p).d) && P.ty.length > 1 ? 41 : P.hand.some(f => card(f).n === 'Flame Patch') && cd(a).ty === 'R' && !P.dE.includes('R') ? 90 : -1;
    case 'sta': return 94; case 'toss': return !A.m && !a.e.length && best(S, p, 1).d ? 47 : -1;
    case 'tool': { const m = P.m[A.m], t = card(A.f).tool, c = cd(m); if (t.ty && t.ty !== c.ty || t.basic && c.st || t.only && t.only !== c.n) return -1; if (t.bomb && A.m) return -1; if (t.ret && !c.rt) return 5; return 72 + (A.m ? 0 : 4) + c.pts * 2 + (t.gd || t.hp ? c.pts * 2 : 0) + rn; }
    case 'stad': { const s = card(A.f).stad; if (s.ty && !P.m.some(m => cd(m).ty === s.ty)) return -1; return S.st && S.sp === p ? 5 : 76; }
    case 'tr': { const c = card(A.f), v = c.tr.v ? c.tr.v(S, p, A.x) : 30; return v; }
    case 'abi': { const m = P.m[A.m], h = cd(m).act; return h.v ? h.v(S, p, m, A.x) : 60; }
    case 'ret': { const b = best(S, p), m = P.m[A.m], c = retCost(S, p); let d = 0, v = 0; for (const x of cd(m).at) if (pay(m.e, x.cost)) { const e = est(S, p, m, x, o); d = Math.max(d, e); v = Math.max(v, Math.min(e, left(S, o)) + (e >= left(S, o) ? 60 * cd(o).pts : 0) + x.v); } if (v > b.v + 25 + c * 12) return 30 + Math.min(9, (v - b.v) * .02); if (!c && !b.d && !d && cd(m).pts < cd(a).pts && a.d > maxHp(S, a) * .4) return 28; return -1; }
    case 'atk': { const x = cd(a).at[A.i], d = est(S, p, a, x, o, A.x); let v = Math.min(d, left(S, o)) + (d >= left(S, o) ? 60 * cd(o).pts : 0) + x.v; if (A.x != null && x.tg) { const q = O.m[A.x]; if (q && /opponent's/.test(F[a.f][12][A.i][3]) && left(S, q) <= 30) v += 50 * cd(q).pts; const own = P.m[A.x]; if (own && A.x && /discard 1 of your Benched/.test(F[a.f][12][A.i][3])) v -= 35 + own.e.length * 10; if (own && /your Bench/.test(F[a.f][12][A.i][3])) v += needs(S, own) > 0 ? 10 : 0; } return 1 + Math.max(.5, v) * .03 + rn * .02; }
    case 'end': return 1;
  } return 0;
}
let NXT = new Set(); function pick(S, noise) { const L = legal(S), p = who(S); let b = null, bv = -1e9; for (const A of L) { let v = sc(S, p, A); if (noise) v += Math.random() * noise; if (v > bv) { bv = v; b = A; } } return bv < 0 && S.ph === 'main' && !S.pend.length ? {t: 'end'} : b; }
/* ---------- thinking AI: tries every action and plays the rest of the game many times with the quick AI ----------
   What a player can't see is mixed again for every try: the own deck order, the other hand and deck. */
function hide(S, p) { const T = clone(S); shuf(T.P[p].deck); if (T.pend.length && T.pend[0].k === 'pick') { const o = T.pend[0].o, D = T.P[p].deck; for (const f of o) { const i = D.indexOf(f); if (i >= 0) { D.splice(i, 1); D.push(f); } } } const O = T.P[opp(p)], n = O.hand.length, a = shuf(O.hand.concat(O.deck)); if (S.ph === 'setup') { let g = 0; while (!a.slice(0, n).some(f => !card(f).k && !card(f).st) && g++ < 50) shuf(a); } O.hand = a.slice(0, n); O.deck = a.slice(n); return T; }
function finish(T, noise) { let n = 0; while (T.win == null && n++ < 400) play(T, pick(T, noise)); return T.win; }
const val = (w, p) => w === p ? 1 : w === 2 || w == null ? .5 : 0, same = A => JSON.stringify(A);
function think(S, ms, o = {}) { // -> [{A, w (win chance), n}] best first
  const p = who(S), L = legal(S).map(A => ({A, s: 0, n: 0, v: sc(S, p, A)})); if (L.length === 1) return [{A: L[0].A, w: null, n: 0}]; const t0 = Date.now(), max = o.max || 1e9; L.sort((a, b) => b.v - a.v); let live = L.slice(), n = 0, round = 0;
  while (n < max && (n < L.length * 2 || Date.now() - t0 < ms)) { for (const x of live) { const T = hide(S, p); play(T, x.A); x.s += val(finish(T, 6), p); x.n++; n++; } round++; if (round >= 8 && round % 6 === 2 && live.length > 2) { live.sort((a, b) => b.s / b.n - a.s / a.n); live = live.slice(0, Math.max(2, Math.ceil(live.length * .6))); } }
  L.forEach(x => { x.w = (x.s + .5) / (x.n + 1); }); L.sort((a, b) => b.n > a.n * 1.5 ? 1 : a.n > b.n * 1.5 ? -1 : b.w - a.w); return L.map(x => ({A: x.A, w: x.w, n: x.n}));
}
function init(f) { F = f; CC = []; NX = {}; NXT = new Set(); f.forEach(c => { if (!c[1] && c[5]) { NX[c[0]] = c[5]; NXT.add(c[5]); } }); }
// energy types of a deck: what its attacks cost, most used first; a second type only if it is really needed
function energy(l) { const n = {}; for (const f of l) { const c = card(f); if (c.k) continue; const b = c.at.reduce((a, x) => x.d >= (a ? a.d : -1) ? x : a, null); if (b) for (const t of 'GRWLPFDM') if (b.cost.includes(t)) n[t] = (n[t] || 0) + cnt(b.cost, t) * (NXT.has(c.n) ? .3 : 1) * c.pts; } const s = Object.entries(n).sort((a, b) => b[1] - a[1]); return s.length ? s.filter(([, v], i) => !i || v >= s[0][1] * .6).slice(0, 2).map(x => x[0]).join('') : 'C'; }
// which energy for a deck: tries the likely ones in quick games against the other decks
function bestEnergy(l, foes, n = 60) { const n0 = {}; for (const f of l) { const c = card(f); if (!c.k) for (const x of c.at) for (const t of 'GRWLPFDM') if (x.cost.includes(t)) n0[t] = 1; } const T = Object.keys(n0); if (T.length < 2) return T[0] || energy(l); const O = [...T]; T.forEach((a, i) => T.slice(i + 1).forEach(b => O.push(a + b))); let b = null; for (const e of O.slice(0, 10)) { let w = 0; for (let i = 0; i < n; i++) { const g = start({l, e}, foes[i % foes.length], {sim: 1}); w += val(finish(g, 4), 0); } if (!b || w > b[1]) b = [e, w]; } return b[0]; }
return {bestEnergy, sc, cost, init, card, start, legal, play, pick, think, finish, clone, who, energy, maxHp, left, retCost, best, pay, est};
})();
if (typeof module !== 'undefined') module.exports = PSIM;
