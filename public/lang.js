/* Korean and Chinese in every guide. Their texts sit in their own files (lang/<part>-<language>.js, written by tools/lang/build.js) and are only loaded by readers who use them.
   <script src="../lang.js" data-p="base,start" data-k="b2:lang"> right after the guide's other texts: p = parts, k = where the language is saved, data-nav = go by the browser if nothing is saved. */
(() => {
  const X = {ko: ['🇰🇷', '한국어'], zh: ['🇨🇳', '简体中文'], 'zh-TW': ['🇹🇼', '繁體中文']}, S = document.currentScript, base = S.src.replace(/lang\.js.*$/, 'lang/'), P = (S.dataset.p || '').split(',').filter(Boolean), done = {};
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, url = (p, l) => `${base}${p}-${l}.js`;
  /* zh-HK, zh-Hant-MO … = Traditional, every other zh = Simplified */
  const norm = n => /^ko\b/i.test(n) ? 'ko' : /^zh\b/i.test(n) ? /tw|hk|mo\b|hant/i.test(n) ? 'zh-TW' : 'zh' : '';
  const add = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
  /* Korean endings follow the sound before them: 고릴타은(는) -> 고릴타는, 속이기을(를) -> 속이기를 */
  const KE = {'은(는)': ['은', '는'], '이(가)': ['이', '가'], '을(를)': ['을', '를'], '과(와)': ['과', '와'], '와(과)': ['과', '와'], '(으)로': ['으로', '로'], '(이)라': ['이라', '라'], '(이)면': ['이면', '면']}, KN = '영일이삼사오육칠팔구';
  const KR = /([가-힣0-9%XYZx])((?:<[^>]*>|["'”’])*)(은\(는\)|이\(가\)|을\(를\)|과\(와\)|와\(과\)|\(으\)로|\(이\)라|\(이\)면)/g;
  const ko = s => s.indexOf(')') < 0 ? s : s.replace(KR, (m, c, x, e) => { const f = /[%XYZx]/.test(c) ? 0 : ((/\d/.test(c) ? KN[c] : c).charCodeAt(0) - 0xac00) % 28; return c + x + KE[e][f && !(f === 8 && e === '(으)로') ? 0 : 1]; });
  window.LX = {
    ko,
    X, keys: Object.keys(X), names: Object.fromEntries(Object.entries(X).map(([k, x]) => [k, x.join(' ')])), norm, nav: norm(navigator.language || ''),
    /* the text files of a language, for "Use without internet" */
    files: l => X[l] ? P.map(p => url(p, l)) : [],
    /* before a guide switches to a language; without internet the guide shows English */
    load: l => !X[l] || done[l] ? Promise.resolve() : (async () => { try { for (const p of P) await add(url(p, l)); done[l] = 1; } catch (e) {} })(),
    /* news: only the entries that exist in the reader's language */
    /* one piece of news: [title, text]. Older ones have both (…T, …P), newer ones are one text whose first sentence is the title. f = the guide's own tr/t, null = not there in this language (korean and chinese only have the newer ones) */
    news(f, l, k, ...a) { if (!this.has(l, k) && !this.has(l, k + 'T')) return null; const g = (q, ...a) => { const s = f(q, ...a); return s === q ? '' : String(s); }, x = g(k, ...a), T = g(k + 'T'), P = g(k + 'P', ...a); if (T) return [T, P || x]; const m = /^(.*?)(?:([.:!?])\s+|([。：！？])\s*|$)/.exec(x), r = x.slice(m[0].length), e = m[2] || m[3] || ''; return [m[1] + (/[!?！？]/.test(e) ? e : ''), r && r[0].toUpperCase() + r.slice(1)]; },
    has: (l, k) => !X[l] || !!((window.I18N || {})[l] || {})[k]
  };
  let l = (S.dataset.k || '').split(',').map(get).find(Boolean); if (!l && 'nav' in S.dataset) l = LX.nav;
  if (X[l] && P.length) { done[l] = 1; document.write(P.map(p => `<script src="${url(p, l)}"><\/script>`).join('')); }
})();
