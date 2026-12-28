/* Battles between two players: this Worker only passes messages from one phone to the other. It knows no rules, no accounts (a name somebody typed only passes through, it is never kept), and keeps nothing but
   "which two seats belong to this room" (a random number per phone and room), which is thrown away after some hours. The site itself is static (../public) and never comes through here.
   Runs on Cloudflare's free plan: rooms sleep while nobody writes. Over the daily limit, connecting fails and the guides show "try again later"; nothing is ever charged. */
import { DurableObject } from 'cloudflare:workers';
const ABC = 'BCDFGHJKLMNPQRSTVWXZ', code = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), x => ABC[x % ABC.length]).join('');
const MAX = 200000, LIFE = 6 * 3600e3, J = o => JSON.stringify(o), put = (ws, o) => { try { ws.send(J(o)); } catch (e) {} };
const bye = (ws, why) => { put(ws, {$: why}); try { ws.close(4000, why); } catch (e) {} };

/* a room for two: seat 0 opened it, seat 1 came in. Who comes back with the same number gets the same seat again */
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.rate = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    const u = new URL(req.url), me = u.searchParams.get('me') || '', g = u.searchParams.get('g') || '', make = u.searchParams.get('new') === '1', [ws, sv] = Object.values(new WebSocketPair());
    const R = await this.ctx.storage.get('r') || {g, s: []}; let seat = R.s.indexOf(me), no = '';
    if (!/^[a-z0-9]{8,40}$/.test(me) || !/^[a-z0-9_-]{1,40}$/i.test(g)) no = 'bad'; else if (seat < 0) { if (make && R.s.length) no = 'taken'; else if (!make && !R.s.length) no = 'none'; else if (R.g !== g) no = 'other'; else if (R.s.length > 1) no = 'full'; }
    this.ctx.acceptWebSocket(sv); if (no) { if (no === 'other') put(sv, {$: 'other', g: R.g}); bye(sv, no); return new Response(null, {status: 101, webSocket: ws}); }
    if (seat < 0) { seat = R.s.push(me) - 1; await this.ctx.storage.put('r', R); if (!seat) await this.ctx.storage.setAlarm(Date.now() + LIFE); }
    for (const o of this.ctx.getWebSockets()) if (o !== sv && this.seat(o) === seat) { o.serializeAttachment({s: -1}); bye(o, 'again'); }
    sv.serializeAttachment({s: seat}); const o = this.other(seat); put(sv, {$: 'hi', seat, on: !!o}); if (o) put(o, {$: 'peer', on: true}); return new Response(null, {status: 101, webSocket: ws});
  }
  seat(ws) { const a = ws.deserializeAttachment(); return a ? a.s : -1; }
  other(s) { return this.ctx.getWebSockets().find(o => this.seat(o) === 1 - s && o.readyState === 1); }
  webSocketMessage(ws, m) {
    const s = this.seat(ws); if (s < 0) return; if (typeof m !== 'string' || m.length > MAX) return bye(ws, 'bad');
    const t = Math.floor(Date.now() / 10000), r = this.rate.get(s); if (!r || r[0] !== t) this.rate.set(s, [t, 1]); else if (++r[1] > 400) return bye(ws, 'bad');
    if (m[0] !== '{' || m.startsWith('{"$"')) return; const o = this.other(s); if (o) try { o.send(m); } catch (e) {}
  }
  gone(ws) { const s = this.seat(ws); if (s < 0) return; ws.serializeAttachment({s: -1}); const o = this.other(s); if (o) put(o, {$: 'peer', on: false}); }
  webSocketClose(ws) { this.gone(ws); try { ws.close(); } catch (e) {} }
  webSocketError(ws) { this.gone(ws); }
  async alarm() { if (this.ctx.getWebSockets().some(o => this.seat(o) >= 0)) return this.ctx.storage.setAlarm(Date.now() + LIFE); await this.ctx.storage.deleteAll(); }
}

/* the waiting line of one game: the first two who wait get a room. Nothing is stored */
export class Line extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch() {
    const [ws, sv] = Object.values(new WebSocketPair()), wait = this.ctx.getWebSockets().filter(o => o.readyState === 1 && !(o.deserializeAttachment() || {}).x); this.ctx.acceptWebSocket(sv);
    const o = wait[0]; if (!o) put(sv, {$: 'wait'}); else { const room = code(); o.serializeAttachment({x: 1}); sv.serializeAttachment({x: 1}); put(o, {$: 'match', room, seat: 0}); put(sv, {$: 'match', room, seat: 1}); }
    return new Response(null, {status: 101, webSocket: ws});
  }
  webSocketMessage() {}
  webSocketClose(ws) { try { ws.close(); } catch (e) {} }
}

const own = (req, u) => { try { const h = new URL(req.headers.get('Origin') || '').host; return h === u.host || /^(localhost|127\.0\.0\.1)(:|$)/.test(h); } catch (e) { return false; } };
export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/api\/(room|line)\/([A-Za-z0-9_-]{1,40})$/);
    if (!m) return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', {status: 426}); if (!own(req, u)) return new Response('no', {status: 403});
    const N = m[1] === 'room' ? env.ROOM : env.LINE, k = m[1] === 'room' ? m[2].toUpperCase() : m[2]; return N.get(N.idFromName(k)).fetch(req);
  }
};
