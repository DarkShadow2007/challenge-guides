// Long search for better tested teams (public/bb2/tested.json), for every boss or only some. Slow on purpose: about an hour for all of them.
// tested_check.js only repairs teams that got worse; this one looks for a better team even where the old one is fine:
//   swaps     every slot x every Pokémon you can have by then in all four roles (no legendaries, like the guide's own teams)
//   details   item, nature, EVs, ability and each move of every member: only what is obtainable at that point of the hack
//   lead      every member first
// Candidates race: few battles for all, more for the better ones, 400 for the last few. A team replaces the old one only if it does better in fresh battles
// that the search never saw: more wins, or as many wins with clearly more HP left (a player makes more mistakes than the simulator, so a margin counts).
// A lead that is down by turn 2 costs a team a little, so a team that throws its first Pokémon away loses against one that wins as often without.
// Bosses below 99.5%, or whose lead is lost at once, get several starts (the old team and the best of many random teams) and more time.
// TD_STY=fast looks for the second team per boss (e.f, the "Risky" switch): as many wins in fewer turns. It starts from the safe team and is kept only if it wins
// as often (at most 1 point less) in at least 12% fewer turns. Run it after the safe search; it also writes the turns and HP left of both teams (tn, h).
// Run from the repo root: (cd public && python3 -m http.server 8765 &) ; node tools/bb2/tested_deep.js [seconds per boss, default 45] [seconds per start of a weak boss, default 360] [keys like 52:0,23:0]
// Results are written to tested.json at the end; TD_CORES=3 leaves a core free, TD_LOG=file keeps every result as it comes in. Then run tested_check.js.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const FAST = process.env.TD_STY === 'fast';
(async () => {
  const S1 = +process.argv[2] || 45, S2 = +process.argv[3] || 360, only = process.argv[4] ? process.argv[4].split(',') : null;
  const file = path.join(__dirname, '../../public/bb2/tested.json'), LOG = process.env.TD_LOG, N = +process.env.TD_CORES || Math.min(6, require('os').cpus().length);
  const D0 = JSON.parse(fs.readFileSync(file, 'utf8')), keys = Object.keys(D0.T).filter(k => !only || only.includes(k)), pages = [], browsers = [];
  await Promise.all([...Array(N)].map(async () => {
    const b = await chromium.launch(), p = await b.newPage(); browsers.push(b); pages.push(p); p.on('pageerror', e => console.log('page error', e.message));
    await p.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', {get:() => 1}); });   // one core per page: the pages are the parallel part
    await p.route(/raw\.githubusercontent|magickappy/, r => r.fulfill({status:200, contentType:'image/png', body:Buffer.alloc(0)}));
    await p.goto('http://localhost:8765/bb2/'); await p.waitForFunction(() => typeof SIMX !== 'undefined' && SIMX && typeof BYK !== 'undefined', null, {timeout:60000}); await p.waitForTimeout(1500);
    await p.evaluate(FAST => {
      const T = SIMX._test;
      window.TD = {
        toSets: e => e.sets.map(v => ({m:BYK.get(v.k), mv:v.mv.map(n => ({n})), nat:v.nat, ev:v.ev, ab:{n:v.ab}, i:v.i, iv:v.iv, lv:v.lv, r:v.r, role:v.role, tested:1})),
        ser: v => { const o = {k:v.m.k, mv:v.mv.map(x => x.n), nat:v.nat, ev:v.ev, ab:v.ab && v.ab.n, i:v.i, lv:v.lv, r:v.r}; if (v.iv != null) o.iv = v.iv; if (v.role != null) o.role = v.role; return o; },
        // [wins, HP left, lead down by turn 2, turns per win; in won battles only, per battle: turns, lead down] per battle
        async ev(sets, lead, n, seed) { const x = await T.evalTeam(sets, lead, n, seed, 2); return [x.w, x.h, x.ef, x.tn, x.tw, x.ew]; },
        async measure(key, e, n, seed) { const [bi, vi] = key.split(':').map(Number); BV[bi] = vi; T.setOpp(bi, vi); return this.ev(this.toSets(e), e.lead, n, seed); },
        async search(key, e, kind, sec, seed) {
          const [bi, vi] = key.split(':').map(Number); BV[bi] = vi; T.setOpp(bi, vi);
          const st = Math.min(BOSS[bi].st, POST), cap = capFor(bi), foes = bossFoes(bi, vi).filter(f => f.m), t0 = performance.now(), left = () => sec * 1000 - (performance.now() - t0);
          let r = seed * 2654435761 >>> 0; const rnd = () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
          const sp = m => m.d || m.k, mega = v => !!(v.m.tag || MS[v.m.k]), id = v => v.m.k + '|' + v.mv.map(x => x.n) + '|' + v.nat + '|' + v.ev + '|' + (v.ab && v.ab.n) + '|' + v.i;
          const okT = t => { for (let a = 0; a < t.length; a++) for (let b = 0; b < a; b++) if (sp(t[a].m) === sp(t[b].m) || (mega(t[a]) && mega(t[b]))) return false; return true; };
          const P = [], seen = new Set(), add = v => { if (!v || !v.m || !v.mv || !v.mv.length) return; v.lv = cap; const k = id(v); if (!seen.has(k)) { seen.add(k); P.push(v); } };
          for (const v of availPool(bi)) { add(v); for (const ri of [0, 1, 2, 3]) try { add(genSet(v.m, ri, {cap, egg:false, foes, s:st})); } catch (x) {} }
          // rank the pool by its 1-on-1 matchups, so a short search tries the promising ones first
          const val = new Map(P.map(v => [v, foes.reduce((a, f) => a + Math.max(-80, Math.min(160, SIMX.matchup(v, f, cap))), 0) / foes.length])); P.sort((a, b) => val.get(b) - val.get(a));
          const sc = FAST ? x => x[0] - .02 * x[4] - .03 * x[5] : x => x[0] + .1 * x[1] - .1 * x[2]; let sd = seed * 1000003 + 17, nB = 0;
          const score = async (c, n, s) => { const u = itUniq(c.t, st); nB += n; return sc(await this.ev(u, c.l, n, s)); };
          const race = async (C, rounds) => {   // rounds: [battles, how many go on]
            for (const [n, keep] of rounds) { const s = sd++ * 104729; let i = 0; for (const c of C) { c.v = await score(c, n, s); if (++i % 40 === 0) { await new Promise(z => setTimeout(z, 0)); if (left() < 0) { C = C.slice(0, i); break; } } } C.sort((a, b) => b.v - a.v); C = C.slice(0, keep); }
            return C; };
          let cur, L = Math.min(e.lead, e.sets.length - 1);
          if (kind === 'old') { cur = this.toSets(e.from || e); if (e.from) L = e.from.lead; }
          else {   // the best of many random teams from the better part of the pool
            const top = P.slice(0, Math.max(60, P.length >> 2)), C = [], z = e.sets.length;
            while (C.length < 600) { const t = []; for (let g = 0; g < 200 && t.length < z; g++) { const v = top[Math.floor(rnd() * top.length)]; if (okT([...t, v])) t.push(v); } if (t.length === z) C.push({t, l:0}); else break; }
            if (!C.length) return null; const B = await race(C, [[4, 90], [20, 15], [100, 1]]); cur = B[0].t; L = B[0].l;
          }
          const accept = async C => {   // the last few against the team as it is, same battles for all
            const s = sd++ * 104729, base = await score({t:cur, l:L}, 400, s); let b = null; for (const c of C) { c.v = await score(c, 400, s); if (!b || c.v > b.v) b = c; }
            if (b && b.v > base + .0015) { cur = b.t; L = b.l; return true; } return false; };
          const leads = async () => accept(cur.map((v, l) => ({t:cur, l})).filter(c => c.l !== L));
          const swaps = async nC => { const C = []; for (const v of P.slice(0, nC)) for (let s = 0; s < cur.length; s++) { if (cur[s].m.k === v.m.k && id(cur[s]) === id(v)) continue; const t = cur.slice(); t[s] = v; if (okT(t)) C.push({t, l:L}); } for (let i = C.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [C[i], C[j]] = [C[j], C[i]]; } return accept(await race(C, [[4, Math.max(60, C.length / 8 | 0)], [16, 40], [80, 5]])); };
          const HELD = [...new Set([...P.map(v => v.i), ...e.sets.map(v => v.i), 'Focus Sash', 'Life Orb', 'Choice Band', 'Choice Specs', 'Choice Scarf', 'Leftovers', 'Assault Vest', 'Expert Belt', 'Sitrus Berry', 'Lum Berry', 'Rocky Helmet', 'Weakness Policy', 'Air Balloon', 'Heavy-Duty Boots', 'White Herb', 'Shell Bell', 'Scope Lens', 'Muscle Band', 'Wise Glasses', ...Object.values(TBOOST)])].filter(n => n && !Object.values(MS).includes(n) && canIt(n, st));
          const NAT = ['Adamant', 'Jolly', 'Modest', 'Timid', 'Impish', 'Bold', 'Careful', 'Calm', 'Brave', 'Quiet', 'Hasty', 'Naive'], EVS = ['252 Atk / 252 Spe', '252 SpA / 252 Spe', '252 HP / 252 Atk', '252 HP / 252 SpA', '252 HP / 252 Def', '252 HP / 252 SpD'], hid = canIt('Ability Patch', st);
          const details = async () => { const C = [], put = (s, o) => { const t = cur.slice(); t[s] = Object.assign({}, cur[s], o); C.push({t, l:L}); };
            cur.forEach((v, s) => {
              if (!mega(v)) for (const n of HELD) if (n !== v.i) put(s, {i:n});
              for (const n of NAT) if (n !== v.nat) put(s, {nat:n}); for (const n of EVS) if (n !== v.ev) put(s, {ev:n});
              if (!v.m.tag) for (const a of new Set([...v.m.a, ...(v.m.h && hid ? [v.m.h] : [])])) if (AB[a] && AB[a].n !== (v.ab && v.ab.n)) put(s, {ab:{n:AB[a].n}});
              const has = new Set(v.mv.map(x => norm(x.n))); for (const [mid, o] of learn(v.m)) { const mv = MV[mid]; if (!mv || has.has(norm(mv.n)) || BAD.has(mv.k) || !Object.keys(avO(o, cap, {s:st, egg:false})).length) continue; for (let j = 0; j < 4; j++) put(s, {mv:v.mv.length < 4 ? [...v.mv, {n:mv.n}] : v.mv.map((x, q) => q === j ? {n:mv.n} : x)}); }
            });
            for (let i = C.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [C[i], C[j]] = [C[j], C[i]]; }
            return accept(await race(C, [[4, Math.max(60, C.length / 8 | 0)], [16, 40], [80, 5]])); };
          const wide = sec > 120; let idle = 0, steps = 0;
          while (left() > 0 && idle < 2) { const a = await swaps(idle ? P.length : wide ? 500 : 90), l = left() > 0 && await leads(), d = left() > 0 && await details(), n = (a ? 1 : 0) + (l ? 1 : 0) + (d ? 1 : 0); steps += n; idle = n ? 0 : idle + 1; }
          const u = itUniq(cur, st);
          return {sets:u.map(this.ser), lead:L, steps, battles:nB, pool:P.length};
        }
      };
    }, FAST);
  }));
  // TD_FROM=a TD_LOG file of an earlier run: start from its best team per boss
  if (process.env.TD_FROM) for (const l of fs.readFileSync(process.env.TD_FROM, 'utf8').trim().split('\n')) { const x = JSON.parse(l), e = D0.T[x.key], v = x.m[0] + .1 * x.m[1]; if (e && (!e.from || v > e.from.v)) e.from = {sets:x.sets, lead:x.lead, v}; }
  const each = async (jobs, f) => { let i = 0; await Promise.all(pages.map(async p => { while (i < jobs.length) { const j = jobs[i++]; await f(p, j, i); } })); };
  // where do the teams stand now?
  const now = {}, best = {}; await each(keys, async (p, k) => { now[k] = await p.evaluate(([k, e]) => TD.measure(k, e, 600, 700001), [k, D0.T[k]]); });
  const weak = keys.filter(k => now[k][0] < .995 || now[k][2] > .3).sort((a, b) => now[a][0] - now[b][0]), jobs = [];
  if (FAST) for (const k of keys) jobs.push({k, kind:'old', sec:S1}); else for (const kind of ['old', 'new', 'new2']) for (const k of weak) jobs.push({k, kind, sec:S2}); if (!FAST) for (const k of keys) if (!weak.includes(k)) jobs.push({k, kind:'old', sec:S1});
  console.log('weak', weak.map(k => k + ' ' + D0.T[k].bn + ' ' + (now[k][0] * 100).toFixed(1)).join(', '), '| about', Math.round(jobs.reduce((a, j) => a + j.sec, 0) / N / 60), 'min');
  let n = 0; await each(jobs, async (p, j, ji) => {
    const e = D0.T[j.k], q = await p.evaluate(([k, e, kind, sec, seed]) => TD.search(k, e, kind, sec, seed), [j.k, e, j.kind, j.sec, 11 + ji * 7]).catch(x => { console.log(j.k, j.kind, x.message.slice(0, 200)); return null; }); n++;
    if (!q) return; const m = await p.evaluate(([k, e]) => TD.measure(k, e, 600, 800011), [j.k, q]); (best[j.k] = best[j.k] || []).push(Object.assign(q, {m}));
    const l = `${n}/${jobs.length} ${j.k} ${e.bn} ${j.kind}: ${(now[j.k][0] * 100).toFixed(1)}% (${Math.round(now[j.k][1] * 100)} HP, lead down ${Math.round(now[j.k][2] * 100)}) -> ${(m[0] * 100).toFixed(1)}% (${Math.round(m[1] * 100)} HP, lead down ${Math.round(m[2] * 100)}), ${q.steps} steps, ${q.battles} battles`; console.log(l); if (LOG) fs.appendFileSync(LOG, JSON.stringify({key:j.k, kind:j.kind, m, sets:q.sets, lead:q.lead}) + '\n');
  });
  // the winner of each boss against the old team, in 2000 fresh battles
  const got = Object.keys(best), out = {};
  if (FAST) {
    await each(got, async (p, k) => { const [o, w] = await p.evaluate(async ([k, a, b]) => [await TD.measure(k, a, 1000, 900007), await TD.measure(k, b, 1000, 900007)], [k, D0.T[k], best[k][0]]); out[k] = {o, w, b:best[k][0], take:w[0] >= o[0] - .01 && w[3] <= .88 * o[3]}; });
    const d = JSON.parse(fs.readFileSync(file, 'utf8')), r3 = x => Math.round(x * 1000) / 1000, hw = {};
    await each(got.filter(k => out[k].take), async (p, k) => { hw[k] = await p.evaluate(async ([k, e]) => { const [bi, vi] = k.split(':').map(Number), h = await SIMX.howFor(bi, vi, TD.toSets(e), e.lead, 60); if (h) delete h.w; return h; }, [k, out[k].b]); });
    for (const k of got) { const e = d.T[k], {o, w, b, take} = out[k]; e.tn = Math.round(o[3] * 10) / 10; e.h = r3(o[1] / Math.max(.001, o[0])); delete e.f; if (take) e.f = {sets:b.sets, lead:b.lead, wr:w[0], tn:Math.round(w[3] * 10) / 10, h:r3(w[1] / Math.max(.001, w[0])), how:hw[k]}; }
    fs.writeFileSync(file, JSON.stringify(d)); const tk = got.filter(k => out[k].take), a = (L, f) => (L.reduce((s, k) => s + f(out[k]), 0) / L.length).toFixed(3);
    console.log(`fast teams for ${tk.length} of ${got.length} bosses | turns ${a(tk, x => x.o[3])} -> ${a(tk, x => x.w[3])} | wins ${a(tk, x => x.o[0])} -> ${a(tk, x => x.w[0])} | lead down by turn 2 ${a(tk, x => x.o[2])} -> ${a(tk, x => x.w[2])}`);
    for (const b of browsers) await b.close(); return;
  }
  await each(got, async (p, k) => {
    const S = x => x[0] + .1 * x[1] - .1 * x[2], b = best[k].sort((x, y) => S(y.m) - S(x.m))[0], [o, w] = await p.evaluate(async ([k, a, b]) => [await TD.measure(k, a, 2000, 900007), await TD.measure(k, b, 2000, 900007)], [k, D0.T[k], b]);
    const dw = w[0] - o[0], se = 1.96 * Math.sqrt((w[0] * (1 - w[0]) + o[0] * (1 - o[0])) / 2000); out[k] = {o, w, b, take:(dw > Math.max(.002, se) && w[2] - o[2] < .3) || (dw >= 0 && w[1] - o[1] > .05 && w[2] <= o[2] + .1) || (dw > -.01 && o[2] - w[2] > .2)};
  });
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), take = got.filter(k => out[k].take);
  for (const k of take) { const e = d.T[k], {b, w} = out[k]; e.sets = b.sets; e.lead = b.lead; e.wr = w[0]; }
  for (const k of got) if (!out[k].take) d.T[k].wr = out[k].o[0];
  const how = {}; await each(take, async (p, k) => { how[k] = await p.evaluate(async ([k, e]) => { const [bi, vi] = k.split(':').map(Number), h = await SIMX.howFor(bi, vi, TD.toSets(e), e.lead, 60); if (h) delete h.w; return h; }, [k, d.T[k]]); });
  for (const k of take) if (how[k]) d.T[k].how = how[k];
  fs.writeFileSync(file, JSON.stringify(d));
  const av = f => (got.reduce((a, k) => a + f(out[k]), 0) / got.length * 100).toFixed(2);
  console.log(`${take.length} of ${got.length} teams replaced | wins ${av(x => x.o[0])} -> ${av(x => (x.take ? x.w : x.o)[0])}% | HP left ${av(x => x.o[1])} -> ${av(x => (x.take ? x.w : x.o)[1])}% | lead down by turn 2 ${av(x => x.o[2])} -> ${av(x => (x.take ? x.w : x.o)[2])}%`);
  for (const k of got) if (weak.includes(k)) console.log(k, d.T[k].bn, (out[k].o[0] * 100).toFixed(1), '->', (out[k].w[0] * 100).toFixed(1), out[k].take ? 'new team' : 'kept');
  for (const b of browsers) await b.close();
})();
