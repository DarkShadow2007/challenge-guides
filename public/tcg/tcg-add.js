/* Adding many cards at once: paste or type a list, or tick off a whole deck. Nothing is saved before you say so, and the last step can be undone. */
'use strict';
(() => {
  let C = {}, src = '', bad = [], last = null, txt = '';
  // also lists without numbers, and set code + number as printed on the card: "TWM 128", "TWM 128 x2", "TWM 128, 130, 131"
  function lines(s) {
    const out = []; let set = ''; for (let l of s.split(/[\n;]/)) { l = l.trim().replace(/^[*•-]\s*/, ''); if (!l || /^(pok[eé]mon|trainers?|energy|energie|total)\b.{0,16}\d*$/i.test(l) && !/energy\s+\w+\s+\d+$/i.test(l)) continue;
      const P1 = l.split(','), m0 = P1[0].trim().match(/^([A-Za-z][A-Za-z0-9.-]{1,6}|\d+[A-Za-z][\w.-]*)[ -]#?0*(\d+)(?:\s*[x×]\s*(\d+))?$/); if (m0 && idx(m0[1] + '-' + m0[2]) != null) { set = m0[1]; out.push([m0[1] + '-' + m0[2], +(m0[3] || 1)]); for (const q of P1.slice(1)) { const z = q.trim().match(/^([A-Za-z][A-Za-z0-9.-]{1,6}[ -])?#?0*(\d+)(?:\s*[x×]\s*(\d+))?$/); if (z) { if (z[1]) set = z[1].trim().replace(/-$/, ''); out.push([set + '-' + z[2], +(z[3] || 1), q]); } else if (q.trim()) out.push([null, 0, q]); } continue; }
      const e = l.match(/^(.*\D)\s*[x×]\s*(\d+)$/i); out.push(['', 0, /^\d+\s*[x×]?\s+/.test(l) ? l : e ? e[2] + ' ' + e[1] : '1 ' + l]); }
    const c = {}, no = []; for (const [k, n, l] of out) { if (k === '') { let r = parse(l); const e = r.bad.length && l.match(/^1 (.*\D)\s+(\d{1,2})$/); if (e) r = parse(e[2] + ' ' + e[1]); if (r.bad.length && /^\d+ .*(energ|énerg|enerh|エネルギー)/i.test(l) && /basi|bási|base|基本/i.test(l)) continue; for (const q in r.c) c[q] = (c[q] || 0) + r.c[q]; no.push(...r.bad.map(x => x.replace(/^1 /, ''))); } else if (k && idx(k) != null) { const q = X().key[idx(k)]; c[q] = Math.min(99, (c[q] || 0) + n); } else no.push((l || k).trim()); }
    return {c, bad: no};
  }
  const list = () => sorted(C).filter(([k]) => !basicE(fOf(idx(k))));
  const grid1 = () => { const L = list(), n = L.reduce((a, [, x]) => a + x, 0); return L.length ? `<div class="c" id="adg"><h2>${src ? '🧩 ' + esc(src) : '📋 ' + t('adFound', n)}</h2><p class="mu sm">${t('adChk')}</p><div class="cg">${L.map(([k, x]) => { const i = idx(k), h = OWNR[X().c[i][2]] || 0; return `<div>${K(i, x, {own: 1})}<div class="nm">${t('adHave', h)}</div><div class="pm"><button data-a="adN" data-k="${esc(k)}" data-v="-1" aria-label="−1 ${esc(nm(fOf(i)[0]))}">−</button><button data-a="adN" data-k="${esc(k)}" data-v="1" aria-label="+1 ${esc(nm(fOf(i)[0]))}">+</button></div></div>`; }).join('')}</div><div class="bar"><button class="${src ? 'pri' : ''}" data-a="adMin">✓ ${t('adMin')}</button><button class="${src ? '' : 'pri'}" data-a="adPlus">＋ ${t('adPlus')}</button></div><p class="mu sm">${t('adTwo')}</p></div>` : ''; };
  P.add = id => {
    const M = X().m.d; if (id && B.ad !== id) { const x = M.find(y => y[0] === id), d = DK.find(y => 'my-' + y.id === id); B.ad = id; bad = []; if (x || d) { C = Object.fromEntries(x ? x[8] : Object.entries(d.c)); src = x ? dn(x) : d.n; } }
    return `<h1>⚡ ${t('adT')}</h1><p class="mu sm">${t('adP')}</p>${last && last.g === G ? `<p class="w g">✓ ${t('adOk', last.n)} <button data-a="adUndo">↩ ${t('adUndo')}</button> <a class="btn" href="#${G}/col">📒 ${t('col2')}</a></p>` : ''}${grid1()}${bad.length ? `<p class="w sm">${t('adBad', bad.length)}<br>${bad.slice(0, 8).map(esc).join('<br>')}</p>` : ''}
<div class="c"><h2>🧩 ${t('adDeck')}</h2><p class="mu sm">${t('adDeckP')}</p><select id="ads" style="width:100%" aria-label="${esc(t('adDeck'))}"><option value="">${t('adSel')}</option>${DK.filter(x => size(x.c)).map(x => opt('my-' + x.id, '🧩 ' + x.n, id)).join('')}${M.map(x => opt(x[0], dn(x), id)).join('')}</select></div>
<div class="c"><h2>📋 ${t('adList')}</h2><p class="mu sm">${t('adListP', G === 'real' ? 'TWM 128' : 'A1 36')}</p><textarea id="adx" rows="6" placeholder="${G === 'real' ? 'TWM 128, 129, 130 x2\n4 Ultra Ball\nDragapult ex' : 'A1 36, 94 x2\n2 Sabrina\nPikachu ex'}" aria-label="${esc(t('adList'))}">${esc(txt)}</textarea><button class="pri" data-a="adRead">${t('read')}</button></div>`;
  };
  const again = top => { const y = scrollY; draw(); scrollTo(0, top ? 0 : y); };
  function put(min) { const L = list(); if (!L.length) return; const o = {...COL}; let n = 0; for (const [k, x] of L) { const h = min ? OWNR[X().c[idx(k)][2]] || 0 : 0, a = min ? Math.max(0, x - h) : x; if (a) { COL[k] = Math.min(99, (COL[k] || 0) + a); n += a; } } if (!LS.s('col-' + G, COL)) { COL = o; return; } own(); last = {g: G, o, n}; C = {}; src = txt = ''; bad = []; B.ad = R[1]; again(1); }
  Object.assign(A, {
    adRead() { txt = $('#adx').value; const r = lines(txt); if (!size(r.c) && !r.bad.length) return toast(t('pasteNo')); C = r.c; bad = r.bad; src = ''; last = null; again(1); },
    adN(e) { const k = e.dataset.k, n = (C[k] || 0) + +e.dataset.v; if (n > 0) C[k] = Math.min(99, n); else delete C[k]; again(); }, adMin() { put(1); }, adPlus() { put(0); },
    adUndo() { COL = last.o; LS.s('col-' + G, COL); own(); last = null; again(1); toast(t('adUn')); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'ads' && e.target.value) { last = null; B.ad = ''; const h = '#' + G + '/add/' + encodeURIComponent(e.target.value); if (location.hash === h) again(1); else location.hash = h; } });
  addEventListener('hashchange', () => { if (!/\/add/.test(location.hash)) { C = {}; src = txt = ''; bad = []; last = null; B.ad = null; } });
  window.ADD = {lines};
})();
