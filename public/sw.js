/* Keeps pictures you have already seen on the device and lets the guides open without internet. Registered by icons.js.
   Pictures (Pokémon, items, trainers; cards on their own) never change under their address: taken from the device first, at most 100 MB each, the oldest go first.
   "Save everything" (icons.js: offSet) puts a guide's pictures into its own store pack-<guide>, which is never cleared here.
   The site's own files always come from the internet; the copy on the device is only used when that fails. */
const PIC = 'pics-1', CARD = 'cards-1', SITE = 'site-1', MAX = 100 * 1048576;
const isPic = u => /^https:\/\/(raw\.githubusercontent\.com\/(smogon|PokeAPI|magickappy)|magickappy\.github\.io)\/[^?#]+\.(png|gif|ogg)$|^https:\/\/play-lh\.googleusercontent\.com\/[\w=\/-]+$/.test(u);
const isCard = u => /^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io|raw\.githubusercontent\.com\/PocketDecks)\/[^?#]+\.(png|webp)$/.test(u);
/* the store a picture belongs to */
const box = u => isPic(u) ? PIC : isCard(u) ? CARD : '';
const isSite = u => { const x = new URL(u); return x.origin === self.location.origin && !x.pathname.startsWith('/cdn-cgi/'); };
const key = u => { const x = new URL(u); return x.origin + x.pathname; };
let puts = 0;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(pics|cards|site)-/.test(k) && ![PIC, CARD, SITE].includes(k)) await caches.delete(k);
  if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
  if (box(r.url)) e.respondWith(pic(e, r.url)); else if (isSite(r.url)) e.respondWith(site(e));
});
self.addEventListener('message', e => { const L = e.data && e.data.keep; if (Array.isArray(L)) e.waitUntil(keepAll(L.filter(u => typeof u === 'string'))); });
async function pic(e, u) {
  const h = await caches.match(u); if (h) return h;
  let r; try { r = await fetch(u, {mode:'cors', credentials:'omit'}); } catch (x) { return Response.error(); }
  /* not shown but fetched by the page: that is "Save everything", which stores it itself (cries are always fetched) */
  if (r.ok && (e.request.destination || /\.ogg$/.test(u))) { const k = r.clone(); e.waitUntil(caches.open(box(u)).then(c => put(c, u, k))); } return r;
}
async function put(c, u, r) { try { await c.put(u, r); } catch (x) { await trim(c, MAX / 2); return; } if (++puts % 40 === 0) await trim(c, MAX); }
async function trim(c, max) {
  const K = await c.keys(), S = await Promise.all(K.map(async k => { const r = await c.match(k); return r ? +r.headers.get('content-length') || 60000 : 0; })); let sum = S.reduce((a, b) => a + b, 0);
  for (let i = 0; i < K.length && sum > max; i++) { await c.delete(K[i]); sum -= S[i]; }
}
async function site(e) {
  const r = e.request, c = await caches.open(SITE);
  try { const a = (await e.preloadResponse) || await fetch(r); if (a.ok && a.type === 'basic' && !a.redirected) e.waitUntil(save(c, key(r.url), a.clone())); return a; }
  catch (x) { return (await c.match(key(r.url))) || Response.error(); }
}
/* only write when the file is a new one */
async function save(c, k, r) { try { const o = await c.match(k), t = r.headers.get('etag'); if (o && t && o.headers.get('etag') === t) { if (r.body) await r.body.cancel(); return; } await c.put(k, r); } catch (x) {} }
async function keepAll(L) {
  const S = await caches.open(SITE);
  for (const u of new Set(L)) try { if (box(u)) { if (!(await caches.match(u))) { const r = await fetch(u, {mode:'cors', credentials:'omit'}); if (r.ok) await put(await caches.open(box(u)), u, r); } } else if (isSite(u)) { const k = key(u); if (!(await S.match(k))) { const r = await fetch(u); if (r.ok && !r.redirected) await S.put(k, r); } } } catch (x) {}
}
