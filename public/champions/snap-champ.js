/* Champions: puts the team from photos or screenshots into the team builder. The reading is ../photo.js (on the device), loaded with the first picture.
   What the pictures don't show is the Pokémon's usual set, and the page says so. */
window.PIC = (() => {
  const {E, tr, LP, LS, norm, setOf, fromSet, loadTeam, rerender, fillSp} = CHK, F = window.GAME.files;
  let MONS, BYK, MV, MVN, AB, MS, ITEMS, NATS, TEAM, FMT, FMS = null;
  /* the guide's data as it is right now */
  const now = () => { ({MONS, BYK, MV, MVN, AB, MS, ITEMS, NATS, TEAM, FMT} = CHK.pic()); if (!FMS) { FMS = new Map(); MONS.forEach(m => { if (m.tag) return; const a = FMS.get(m.d); a ? a.push(m.k) : FMS.set(m.d, [m.k]); }); } };
  const forms = k => FMS.get(BYK.get(k).d) || [k], abs = m => CHK.abOf(m).map(a => a.n), raw = (m, n) => { const v = MV[MVN[norm(n)]]; return v && m.raw.includes(v.id); };
  const fits = (k, x) => { const m = BYK.get(k); return (x.m || []).reduce((s, n) => s + (raw(m, n) ? 1 : -1), 0) + (x.a || []).reduce((s, n) => s + (abs(m).includes(n) ? 1.5 : -1.5), 0); };
  const base = n => n.replace(/^(Alolan|Galarian|Hisuian|Paldean) /, '').replace(/ \(.*\)$/, '');
  let busy = '', msg = '', bad = '', open = 0, N = null, NL = '';
  const lang = () => LS.g('slang', null) || (['ja', 'ko', 'zh', 'zh-TW'].includes(CHK.pic().LANG) ? CHK.pic().LANG : 'en');
  const load = () => window.PHOTO ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../photo.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('photo.js')); }; document.head.append(s); });
  async function names(l) {
    if (N && NL === l) return N;
    const B = {p:[...FMS.values()].map(ks => { const m = BYK.get(ks.find(k => k.endsWith('-0')) || ks[0]); return [m.k, base(m.n)]; }), m:Object.values(MV).map(x => [x.n, x.n]), a:Object.values(AB).map(x => [x.n, x.n]), i:Object.keys(ITEMS).map(x => [x, x]), n:Object.keys(NATS).map(x => [x, x]), t:CHK.TY.map(x => [x, x])};
    N = await PHOTO.names(B, q => [F.names + q + '.json'], PHOTO.langs(l)); NL = l; return N;
  }
  /* stats at level 50 -> nature and Stat Points, only if all six were read and exactly one nature explains them */
  function points(m, z) {
    if (!z.st || z.st.some(v => v == null)) return null; const ok = [];
    for (const n in NATS) { if (z.nat && n !== z.nat || z.up && NATS[n][0] !== z.up || z.dn && NATS[n][1] !== z.dn) continue; const sp = z.st.map((v, i) => { for (let p = 0; p <= 32; p++) { const s = [0, 0, 0, 0, 0, 0]; s[i] = p; if (CHK.stats(m, 50, n, s)[i] === v) return p; } return -1; }); if (!sp.includes(-1) && sp.reduce((a, b) => a + b, 0) <= window.GAME.sp.total) ok.push({n, sp}); }
    return ok.length === 1 ? ok[0] : null;
  }
  function member(z, old) {
    let k = z.key; const b = BYK.get(k), mg = z.it && MONS.find(m => m.tag && MS[m.k] === z.it && m.d === b.d); if (mg) k = mg.k;
    const t = old && BYK.get(old.k).d === b.d && (!z.it || old.k === k) ? old : fromSet(k, setOf(k, FMT)), p = points(b, z);
    if (z.it) t.it = z.it; if (z.ab && abs(b).includes(z.ab)) t.ab = z.ab; const mv = z.mv.filter(n => raw(b, n)); if (mv.length) t.mv = mv.slice(0, 4);
    if (p) { t.nat = p.n; t.sp = p.sp; } else if (z.nat) { t.nat = z.nat; t.sp = fillSp(t); } t.r = ''; return t;
  }
  async function read(files) {
    files = [...files || []].filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|heic)$/i.test(f.name)).slice(0, 20); if (!files.length || busy) return;
    open = 1; msg = bad = ''; busy = tr('pcLoad'); draw();
    try {
      now(); await load(); const l = lang(), R = await PHOTO.read(files, {names:await names(l), forms, fits, lang:l, on:(a, i, n) => { busy = a === 'load' ? tr('pcLoad') : tr('pcBusy', i, n); draw(); }});
      now(); const T = TEAM, A = R.mons.slice(0, 6), at = z => T.findIndex(t => BYK.get(t.k).d === BYK.get(z.key).d);
      if (!A.length) bad = tr('pcNone');
      else { let L; if (A.every(z => at(z) >= 0)) { L = T.slice(); for (const z of A) L[at(z)] = member(z, Object.assign({}, T[at(z)])); } else if (A.length === 1 && T.length && T.length < 6) L = T.concat(member(A[0])); else L = A.map(z => member(z, at(z) >= 0 ? Object.assign({}, T[at(z)]) : null));
        loadTeam(L); msg = tr('chPcOk', A.map(z => LP(BYK.get(z.key).n)).join(', ')) + (R.nicks.length ? ' ' + tr('chPcNick', R.nicks.map(x => x.nick).join(', ')) : ''); }
    } catch (e) { console.warn(e); bad = tr('pcErr'); }
    busy = ''; if (window.PHOTO) PHOTO.done(); rerender();
  }
  const btn = cam => `<label class="pcf${cam ? '' : ' alt'}"><input type="file" accept="image/*"${cam ? ' capture="environment"' : ' multiple'} data-chp="1"><span>${E(tr(cam ? 'pcCam' : 'pcPick'))}</span></label>`;
  const body = () => busy ? `<p role="status"><span class="pcw" aria-hidden="true"></span> ${E(busy)}</p>` : `${msg ? `<p class="adv" role="status">✅ ${E(msg)}</p>` : ''}${bad ? `<p class="warn sm" role="alert">${E(bad)}</p>` : ''}<p class="mu sm">${E(tr('chPcP'))}</p><div class="bar">${btn(1)}${btn(0)}</div><p class="mu sm">🔒 ${E(tr('pcPriv'))}</p><label class="mu sm pcg">${E(tr('pcLang'))} <select data-chpl="1">${[['en', tr('pcLat')], ['ja', '日本語'], ['ko', '한국어'], ['zh', '简体中文'], ['zh-TW', '繁體中文']].map(([a, b]) => `<option value="${a}"${a === lang() ? ' selected' : ''}>${E(b)}</option>`).join('')}</select></label>`;
  const html = () => `<details class="c" id="chpic"${open ? ' open' : ''}><summary><b>${E(tr('pcT'))}</b></summary><div>${body()}</div></details>`;
  const draw = () => { const d = document.querySelector('#chpic>div'); if (d) d.innerHTML = body(); };
  document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.chp) { const f = [...e.target.files || []]; e.target.value = ''; read(f); } else if (d.chpl) LS.s('slang', e.target.value); });
  document.addEventListener('toggle', e => { if (e.target.id === 'chpic') { open = e.target.open ? 1 : 0; if (!open) msg = bad = ''; } }, true);
  document.addEventListener('paste', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !document.getElementById('chpic')) return; const f = e.clipboardData && [...e.clipboardData.files].filter(x => /^image\//.test(x.type)); if (f && f.length) read(f); });
  return {html};
})();
