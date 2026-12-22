'use strict';
/* Short-lived storage for OAuth state and member tokens.
 *
 * Everything is sealed (AES-256-GCM) before it touches storage, every key has a TTL, and nothing
 * is persisted: the Render Key Value instance is configured with persistence off. With no
 * KEYVALUE_URL (local dev, tests) an in-memory Map with the same TTL behaviour is used. */
const crypto = require('node:crypto');

function keyFrom(secret) {
  if (!secret) throw new Error('TOKEN_ENC_KEY is required');
  return crypto.createHash('sha256').update(String(secret)).digest(); // 32 bytes whatever the input
}

function seal(obj, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString('base64url')).join('.');
}

function open(text, key) {
  try {
    const [iv, tag, ct] = String(text).split('.').map((s) => Buffer.from(s, 'base64url'));
    const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString('utf8'));
  } catch (_) { return null; } // tampered, wrong key or malformed: treat as missing
}

function memoryBackend() {
  const m = new Map();
  const live = (k) => { const e = m.get(k); if (!e) return null; if (e.at <= Date.now()) { m.delete(k); return null; } return e; };
  const timer = setInterval(() => { for (const k of m.keys()) live(k); }, 60_000); timer.unref();
  return {
    async set(k, v, ttl) { m.set(k, { v, at: Date.now() + ttl * 1000 }); },
    async get(k) { const e = live(k); return e ? e.v : null; },
    async getdel(k) { const e = live(k); m.delete(k); return e ? e.v : null; },
    async del(k) { m.delete(k); },
    async ttl(k) { const e = live(k); return e ? Math.ceil((e.at - Date.now()) / 1000) : -2; },
    async close() { clearInterval(timer); m.clear(); },
  };
}

function redisBackend(url) {
  const { createClient } = require('redis');
  const c = createClient({ url });
  c.on('error', () => { /* surfaced per call; never log connection strings */ });
  const ready = c.connect();
  return {
    async set(k, v, ttl) { await ready; await c.set(k, v, { EX: ttl }); },
    async get(k) { await ready; return c.get(k); },
    async getdel(k) { await ready; return c.getDel(k); },
    async del(k) { await ready; await c.del(k); },
    async ttl(k) { await ready; return c.ttl(k); },
    async close() { await ready.catch(() => {}); await c.quit().catch(() => {}); },
  };
}

function makeStore({ url, encKey }) {
  const key = keyFrom(encKey);
  const b = url ? redisBackend(url) : memoryBackend();
  return {
    kind: url ? 'keyvalue' : 'memory',
    async put(k, obj, ttl) { await b.set(k, seal(obj, key), ttl); },
    async read(k) { const raw = await b.get(k); return raw ? open(raw, key) : null; },
    async take(k) { const raw = await b.getdel(k); return raw ? open(raw, key) : null; }, // one-time use (OAuth state)
    async drop(k) { await b.del(k); },
    async ttl(k) { return b.ttl(k); },
    close: () => b.close(),
  };
}

module.exports = { makeStore, seal, open, keyFrom };
