/* Search a Pokémon by its name in any language (names.json, tools/names.py). NAMES.hit(English name, what was typed) = true if a Pokémon in that name is called like that in some language.
   The list is only loaded once somebody uses a search field; when it is there, the search runs again by itself */
(() => {
  const at = document.currentScript.src.replace(/names\.js.*$/, ''), CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/; let L = null, P = null, was = '', rx = null;
  const kata = s => s.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)), n = s => kata(String(s).normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')).replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/[^a-z0-9\u30a1-\u30fa\u30fc\u4e00-\u9fff\uac00-\ud7a3]/g, '');
  const load = () => P = P || fetch(at + 'names.json').then(r => r.json()).then(j => { L = Object.entries(j).map(([e, o]) => [n(e), o.split('|').map(n)]); was = ''; const a = document.activeElement; if (a && a.tagName === 'INPUT' && a.value) a.dispatchEvent(new Event('input', {bubbles: true})); }).catch(() => { P = null; });
  document.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT' && /^(search|text)$/.test(e.target.type)) load(); });
  // words of a name one after the other: "Mega Mewtwo X" has mega, mewtwo, x, megamewtwo ... but not mew
  const parts = en => { const W = String(en).replace(/[’']s\b/g, '').split(/[\s-]+/).map(n).filter(Boolean), o = []; for (let i = 0; i < W.length; i++) for (let k = i + 1, s = W[i]; k <= W.length && k < i + 4; s += W[k++] || '') o.push(s); return o; }, M = new Map();
  window.NAMES = {url: at + 'names.json', load, hit(en, typed) {
    const q = n(typed); if (!L || q.length < (CJK.test(q) ? 1 : 3)) return false;
    if (q !== was) { was = q; rx = new Set(); for (const [e, o] of L) if (o.some(x => CJK.test(q) ? x.includes(q) : x.startsWith(q))) rx.add(e); }
    if (!rx.size) return false; let p = M.get(en); if (!p) M.set(en, p = parts(en)); return p.some(x => rx.has(x));
  }};
})();
