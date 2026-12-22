'use strict';
/* stupidhoe API: OAuth for Twitch and Kick plus read-only checks for the Go-Live Check.
 *
 * Privacy rules this file enforces
 *   - Member tokens live only sealed in the short-lived store, under a random id the browser holds.
 *   - Nothing about a member or their channel is logged. Only method, route and status code.
 *   - The member's private words never arrive here. The browser compares them locally.
 *   - The stream preview is relayed in memory and never written anywhere.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const { makeStore } = require('./store');

const PLATFORMS = { twitch: require('./platforms/twitch'), kick: require('./platforms/kick') };
const b64 = (n) => crypto.randomBytes(n).toString('base64url');
const MAX_PREVIEW = 2 * 1024 * 1024;

function createApp(env = process.env) {
  const site = (env.SITE_ORIGIN || '').replace(/\/$/, '');
  const api = (env.API_ORIGIN || '').replace(/\/$/, '');
  const ttl = Math.max(60, +env.SESSION_TTL || 3600);
  const store = makeStore({ url: env.KEYVALUE_URL, encKey: env.TOKEN_ENC_KEY });
  const hits = new Map();

  const limited = (key, max) => {
    const now = Date.now(), e = hits.get(key);
    if (!e || e.reset <= now) { hits.set(key, { n: 1, reset: now + 60_000 }); return false; }
    return ++e.n > max;
  };
  const sweep = setInterval(() => { const now = Date.now(); for (const [k, e] of hits) if (e.reset <= now) hits.delete(k); }, 60_000); sweep.unref();

  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, {
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow', ...headers,
    });
    res.end(body);
  };
  const json = (res, status, obj, h) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', ...h });
  const back = (res, query) => send(res, 302, '', { Location: `${site}/#/golive?${query}` });
  const bearer = (req) => { const m = /^Bearer ([\w-]{20,64})$/.exec(req.headers.authorization || ''); return m ? m[1] : null; };

  async function session(req, p) {
    const sid = bearer(req);
    if (!sid) return null;
    const s = await store.read('s:' + sid);
    return s && s.platform === p.id ? { sid, ...s } : null;
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const origin = req.headers.origin;
    const cors = origin === site ? { 'Access-Control-Allow-Origin': site, Vary: 'Origin' } : { Vary: 'Origin' };

    if (url.pathname === '/healthz') return json(res, 200, { ok: true, store: store.kind });
    if (req.method === 'OPTIONS') {
      if (origin !== site) return send(res, 403, '');
      return send(res, 204, '', { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '600' });
    }
    if (limited('ip:' + ip, 120)) return json(res, 429, { error: 'slow_down' }, cors);

    const m = /^\/(auth|api)\/(twitch|kick)\/(\w+)$/.exec(url.pathname);
    if (!m) return json(res, 404, { error: 'not_found' }, cors);
    const [, area, name, action] = m, p = PLATFORMS[name];
    const redirectUri = `${api}/auth/${name}/callback`;

    // ---- OAuth (browser navigations)
    if (area === 'auth' && action === 'start' && req.method === 'GET') {
      if (!p.clientId() || !p.clientSecret()) return back(res, 'connerr=unavailable');
      if (limited('start:' + ip, 20)) return back(res, 'connerr=failed');
      const state = b64(24), verifier = b64(48);
      await store.put('o:' + state, { platform: name, verifier }, 600);
      const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
      return send(res, 302, '', { Location: p.authorizeUrl({ redirectUri, state, challenge }) });
    }
    if (area === 'auth' && action === 'callback' && req.method === 'GET') {
      const st = await store.take('o:' + (url.searchParams.get('state') || ''));
      if (!st || st.platform !== name) return back(res, 'connerr=state');
      if (url.searchParams.get('error') || !url.searchParams.get('code')) return back(res, 'connerr=denied');
      try {
        const { accessToken } = await p.exchange({ code: url.searchParams.get('code'), redirectUri, verifier: st.verifier });
        const user = await p.whoami(accessToken);
        const sid = b64(32);
        await store.put('s:' + sid, { platform: name, accessToken, user }, ttl);
        return back(res, 'conn=' + name + '.' + sid);
      } catch (_) { return back(res, 'connerr=failed'); }
    }

    // ---- JSON API (fetch from the site)
    if (origin !== site) return json(res, 403, { error: 'forbidden' });
    const s = await session(req, p);
    if (!s) return json(res, 401, { error: 'expired' }, cors);
    if (limited('sid:' + s.sid, 30)) return json(res, 429, { error: 'slow_down' }, cors);

    if (area === 'api' && action === 'status' && req.method === 'GET') {
      try {
        const snap = await p.snapshot(s.accessToken, s.user);
        return json(res, 200, {
          platform: name, login: s.user.login, name: s.user.name, expiresIn: await store.ttl('s:' + s.sid),
          channel: snap.channel, blockedTerms: snap.blockedTerms, canPreview: !!snap.previewUrl,
        }, cors);
      } catch (e) {
        if (e.expired) { await store.drop('s:' + s.sid); return json(res, 401, { error: 'expired' }, cors); }
        return json(res, 502, { error: 'platform' }, cors);
      }
    }

    if (area === 'api' && action === 'preview' && req.method === 'GET') {
      try {
        const snap = await p.snapshot(s.accessToken, s.user);
        if (!snap.previewUrl) return json(res, 404, { error: 'not_live' }, cors);
        const target = new URL(snap.previewUrl);
        const ok = target.protocol === 'https:' && p.previewHosts.some((h) => (h.startsWith('.') ? target.hostname.endsWith(h) : target.hostname === h)) || env.PREVIEW_ALLOW_ANY === '1';
        if (!ok) return json(res, 502, { error: 'platform' }, cors);
        const img = await fetch(target, { redirect: 'error' });
        const type = img.headers.get('content-type') || '';
        if (!img.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return json(res, 502, { error: 'platform' }, cors);
        const buf = Buffer.from(await img.arrayBuffer());
        if (buf.length > MAX_PREVIEW) return json(res, 502, { error: 'platform' }, cors);
        return send(res, 200, buf, { ...cors, 'Content-Type': type });
      } catch (e) {
        if (e.expired) { await store.drop('s:' + s.sid); return json(res, 401, { error: 'expired' }, cors); }
        return json(res, 502, { error: 'platform' }, cors);
      }
    }

    if (area === 'auth' && action === 'disconnect' && req.method === 'POST') {
      await p.revoke(s.accessToken);
      await store.drop('s:' + s.sid);
      return json(res, 200, { ok: true }, cors);
    }
    return json(res, 404, { error: 'not_found' }, cors);
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch(() => { if (!res.headersSent) json(res, 500, { error: 'server' }); else res.end(); });
    res.on('finish', () => { if (env.LOG_REQUESTS !== '0') console.log(req.method, new URL(req.url, 'http://x').pathname, res.statusCode); });
  });
  server.on('close', () => { clearInterval(sweep); store.close(); });
  return { server, store };
}

module.exports = { createApp };

if (require.main === module) {
  for (const k of ['SITE_ORIGIN', 'API_ORIGIN', 'TOKEN_ENC_KEY']) if (!process.env[k]) { console.error('Missing env ' + k); process.exit(1); }
  const { server } = createApp();
  server.listen(+process.env.PORT || 8787, () => console.log('stupidhoe-api listening'));
}
