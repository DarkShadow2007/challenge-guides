/* Two things from Pocket: the circle of packs you choose from (RING) and the Wonder Pick (P.pick): five cards of an opened pack, turned over and shuffled, one is yours */
'use strict';
const RING = window.RING = (() => {
  const N = 8; let S = null;
  const html = p => `<button class="rgp" data-a="bxTake" aria-label="${esc(t('rgT'))}">${[...Array(N).keys()].map(i => `<span class="rgi" data-n="${i}">${PACKS.look(p, 1)}</span>`).join('')}</button>`;
  function put() { const e = S.e, w = e.offsetWidth, f = Math.round(-S.a / (360 / N)); [...e.children].forEach((c, i) => { const r = (i * 360 / N + S.a) * Math.PI / 180, z = Math.cos(r); c.style.transform = `translate(-50%,-50%) translate(${(Math.sin(r) * w * .4).toFixed(1)}px,${(z * w * .085).toFixed(1)}px) scale(${(.5 + (z + 1) * .27).toFixed(3)}) rotateY(${(Math.sin(r) * 42).toFixed(1)}deg)`; c.style.zIndex = Math.round(z * 100) + 100; c.style.filter = `brightness(${(.45 + (z + 1) * .275).toFixed(2)})`; }); if (f !== S.f) { if (S.f != null && !S.auto) SFX.tick(); S.f = f; } }
  function loop(z) { if (!S || !S.e.isConnected) { S = null; return; } const d = Math.min(50, z - (S.z || z)); S.z = z; if (S.to != null) { S.a += (S.to - S.a) * .22; if (Math.abs(S.to - S.a) < .3) { S.a = S.to; put(); return done(); } } else if (!S.p) { S.v *= .95 ** (d / 16); S.auto = Math.abs(S.v) < .012; S.a += (S.auto ? HOLO.calm() ? 0 : .012 : S.v) * d; } put(); requestAnimationFrame(loop); }
  function done() { const s = S; if (s.end) return; s.end = 1; s.e.classList.add('tk'); [...s.e.children].forEach((c, i) => { if (i === s.n) c.classList.add('me'); }); setTimeout(s.cb, HOLO.calm() ? 0 : 420); }
  function mount(e, cb) {
    if (!e) return; S = {e, cb, a: Math.random() * 36, v: HOLO.calm() ? 0 : .35, n: 0}; let x0 = 0, xl = 0, tl = 0, far = false; put(); requestAnimationFrame(loop);
    e.addEventListener('pointerdown', v => { if (S && S.to == null) { S.p = 1; S.v = 0; x0 = xl = v.clientX; tl = performance.now(); far = false; } }); const move = v => { if (!S || !S.p) return; if (Math.abs(v.clientX - x0) > 8) far = true; if (!far) return; const n = performance.now(), d = (v.clientX - xl) * 130 / e.offsetWidth; S.a += d; S.auto = false; S.v = S.v * .4 + d / Math.max(8, n - tl) * .6; xl = v.clientX; tl = n; }, up = () => { if (S) S.p = 0; };
    e.addEventListener('pointermove', move); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(k, up); e.addEventListener('dragstart', v => v.preventDefault());
    e.addEventListener('click', v => { v.stopPropagation(); if (far) { far = false; return; } if (!S || S.to != null) return; const h = v.detail ? document.elementsFromPoint(v.clientX, v.clientY).map(q => q.closest && q.closest('.rgi')).find(Boolean) : null; S.n = h ? +h.dataset.n : ((Math.round(-S.a / (360 / N)) % N) + N) % N; S.p = 0; let to = -S.n * 360 / N; while (to - S.a > 180) to -= 360; while (to - S.a < -180) to += 360; S.to = to; SFX.flip(); }, true);
  }
  return {html, mount};
})();
(() => {
  let W = null; const key = () => G;
  // two event cards hide among three from a pack; w = a card the reader wants, else a pair with something missing
  function event(w) { const L = EXTRA.pairs(); if (!L.length) return []; const c = PACKS.SV().c, M = L.filter(x => x.some(i => !c[X().key[i]])), x = L.find(x => x.some(i => X().key[i] === w)) || (M.length ? M : L)[Math.floor(Math.random() * (M.length || L.length))], A1 = PACKS.all().p.filter(p => !p.r), p = A1[Math.floor(Math.random() * A1.length)], P1 = PACKS.open(p).sort((a, b) => PACKS.lv(b.c) - PACKS.lv(a.c)); return [{p: {i: p.i, s: X().sets[X().c[x[0]][0]][0], t: `🎁 ${t('exPl')}: ${x.map(i => nm(fOf(i)[0])).join(' + ')}`}, c: [...x.map(i => ({i, c: 'P'})), ...P1.slice(0, 5 - x.length)], m: 1e9}]; }
  function offers(w) { const A1 = PACKS.all().p.filter(p => !p.r && (G === 'pocket' || !/[oj]/.test(p.q) || Math.random() < .3)), L = []; for (let i = 0; i < 14; i++) { const p = A1[Math.floor(Math.random() * A1.length)], c = PACKS.open(p).filter(o => o.c !== 'DIT').sort((a, b) => PACKS.lv(b.c) - PACKS.lv(a.c)).slice(0, 5); if (c.length === 5 && !L.some(x => x.p === p)) L.push({p, c, m: c.reduce((a, o) => a + 4 ** PACKS.lv(o.c), 0)}); } return [...event(w), ...L.sort((a, b) => b.m - a.m)].slice(0, 5); }
  const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  P.pick = id => {
    const w = id && idA(id) != null ? X().key[idA(id)] : ''; if (!W || W.g !== key() || w && W.w !== w && W.ph !== 'back') W = {g: key(), w, L: offers(w), ph: 'list'}; const c = PACKS.SV().c, hd = `<p><a href="#${G}/packs">← ${t('bxAllP')}</a> <span style="float:right">${SFX.btn()}</span></p><h1>🎴 ${t('wpT')}</h1>`, own = o => c[X().key[o.i]] ? '' : `<em>${t('bxNew')}</em>`;
    if (W.ph === 'list') return `${hd}<p class="mu">${t('wpP')}</p>${W.L.map((o, i) => `<button class="c wpo" data-a="wpGo" data-v="${i}" ${o.used ? 'disabled' : ''}><b>${esc(o.p.t || PACKS.title(o.p))}${o.used ? ' ✓' : ''}</b><span class="wp5">${o.c.map(z => `<span class="bxc l${PACKS.lv(z.c)}">${PACKS.card(z, 1, 0, 1)}${own(z)}</span>`).join('')}</span></button>`).join('')}<div class="bar"><button data-a="wpNew">🔄 ${t('wpN')}</button></div>`;
    const o = W.L[W.at], pos = [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1]];
    if (W.ph === 'got') {
      const g = W.ord[W.n]; setTimeout(() => PACKS.show($('.bxn'), g), 0);
      return `${hd}<div class="bxs">${PACKS.big(g, 'wpBack', t('wpB'))}<p class="bxi ${PACKS.lv(g.c) > 2 ? 'late' : ''}" aria-live="polite"><b>${PACKS.cap(g)}</b></p><div class="bar" style="justify-content:center"><button class="pri" data-a="wpBack">${t('wpB')}</button></div>${PACKS.won()}<p class="mu sm">${t('wpO')}</p><div class="wp5" style="grid-template-columns:repeat(4,1fr);max-width:260px;margin:8px auto">${W.ord.filter((_, i) => i !== W.n).map(z => `<span class="bxc">${PACKS.card(z, 1, 0, 1)}</span>`).join('')}</div></div>`;
    }
    return `${hd}<p><b>${t(W.ph === 'show' ? 'wpS' : 'wpC')}</b></p><div class="wpg ${W.ph}">${(W.ph === 'show' ? o.c : W.ord).map((z, i) => `<${W.ph === 'show' ? 'span' : 'button data-a="wpTake" data-v="' + i + '" aria-label="' + esc(t('card')) + ' ' + (i + 1) + '"'} class="wpc" style="left:${pos[i][0] * 33.33}%;top:${pos[i][1] * 50}%;--dx:${((1 - pos[i][0]) * 100).toFixed(0)}%;--dy:${((.5 - pos[i][1]) * 100).toFixed(0)}%;--k:${i}">${W.ph === 'show' ? PACKS.card(z, 1, 0, 1) + own(z) : '<span class="bxk"></span>'}</${W.ph === 'show' ? 'span' : 'button'}>`).join('')}</div>${W.ph === 'show' ? `<div class="bar" style="justify-content:center"><button class="pri" data-a="wpMix">🔀 ${t('wpM')}</button></div>` : ''}`;
  };
  P.pick.get = PACKS.need;
  Object.assign(A, {
    wpGo(e) { W.at = +e.dataset.v; W.ph = 'show'; draw(); scrollTo(0, 0); }, wpNew() { W = null; draw(); scrollTo(0, 0); }, wpMix() { W.ord = mix([...W.L[W.at].c]); W.ph = 'back'; SFX.flip(); setTimeout(SFX.flip, 250); setTimeout(SFX.flip, 500); draw(); },
    wpTake(e) { if (W.ph !== 'back') return; const o = W.L[W.at]; if (o.used) return; W.n = +e.dataset.v; if (!PACKS.take(o.p, [W.ord[W.n]], 'w')) return; o.used = 1; W.ph = 'got'; draw(); scrollTo(0, 0); }, wpBack() { if (W.L.every(o => o.used)) W = null; else W.ph = 'list'; draw(); scrollTo(0, 0); }
  });
})();
