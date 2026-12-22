'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { createApp } = require('../index');
const { seal, open, keyFrom } = require('../store');

const SITE = 'https://site.test', listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');

// A fake Twitch: id.twitch.tv + api.twitch.tv + the thumbnail CDN in one server.
function fakeTwitch(state) {
  return http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const j = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (u.pathname === '/oauth2/token') { let b = ''; req.on('data', (d) => (b += d)); return req.on('end', () => { state.tokenBody = b; j({ access_token: 'tok-abc' }); }); }
    if (u.pathname === '/oauth2/revoke') { state.revoked = true; return j({}); }
    if (u.pathname.startsWith('/thumb-')) { res.writeHead(200, { 'Content-Type': 'image/jpeg' }); return res.end(JPEG); }
    if (req.headers.authorization !== 'Bearer tok-abc' || state.expired) return j({}, 401);
    if (u.pathname === '/helix/users') return j({ data: [{ id: '42', login: 'maple', display_name: 'Maple' }] });
    if (u.pathname === '/helix/channels') return j({ data: [{ title: 'Late night', tags: ['chill'], game_name: 'Just Chatting', content_classification_labels: [] }] });
    if (u.pathname === '/helix/streams') return j({ data: [{ thumbnail_url: `http://127.0.0.1:${state.port}/thumb-{width}x{height}.jpg` }] });
    if (u.pathname === '/helix/moderation/blocked_terms') return j({ data: [{ text: 'maple street' }, { text: 'acme corp' }], pagination: {} });
    j({}, 404);
  });
}

async function boot() {
  const state = {}, plat = fakeTwitch(state);
  state.port = await listen(plat);
  const base = `http://127.0.0.1:${state.port}`;
  Object.assign(process.env, { TWITCH_ID_BASE: base, TWITCH_API_BASE: base, TWITCH_CLIENT_ID: 'cid', TWITCH_CLIENT_SECRET: 'sec' });
  const logs = [], log = console.log; console.log = (...a) => logs.push(a.join(' '));
  const { server, store } = createApp({ SITE_ORIGIN: SITE, API_ORIGIN: 'https://api.test', TOKEN_ENC_KEY: 'k', PREVIEW_ALLOW_ANY: '1' });
  const port = await listen(server);
  const call = (path, o = {}) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual', ...o, headers: { Origin: SITE, ...(o.headers || {}) } });
  const stop = () => { console.log = log; server.close(); plat.close(); };
  return { state, call, store, logs, stop };
}

async function connect(t) {
  const start = await t.call('/auth/twitch/start');
  assert.equal(start.status, 302);
  const auth = new URL(start.headers.get('location'));
  assert.equal(auth.searchParams.get('scope'), 'moderator:read:blocked_terms');
  assert.equal(auth.searchParams.get('redirect_uri'), 'https://api.test/auth/twitch/callback');
  const cb = await t.call(`/auth/twitch/callback?code=abc&state=${auth.searchParams.get('state')}`);
  assert.equal(cb.status, 302);
  const m = /#\/golive\?conn=twitch\.([\w-]+)$/.exec(cb.headers.get('location'));
  assert.ok(m, cb.headers.get('location'));
  return { sid: m[1], state: auth.searchParams.get('state') };
}

test('full flow: connect, status, preview, disconnect', async () => {
  const t = await boot();
  try {
    const { sid, state } = await connect(t);
    assert.match(t.state.tokenBody, /client_secret=sec/);
    const H = { Authorization: 'Bearer ' + sid };

    const s = await (await t.call('/api/twitch/status', { headers: H })).json();
    assert.equal(s.login, 'maple');
    assert.deepEqual(s.blockedTerms, ['maple street', 'acme corp']);
    assert.equal(s.channel.title, 'Late night');
    assert.equal(s.canPreview, true);
    assert.ok(s.expiresIn > 3500 && s.expiresIn <= 3600);

    const p = await t.call('/api/twitch/preview', { headers: H });
    assert.equal(p.status, 200);
    assert.equal(p.headers.get('content-type'), 'image/jpeg');
    assert.equal(p.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Buffer.from(await p.arrayBuffer()), JPEG);

    // state is one-time use
    const replay = await t.call(`/auth/twitch/callback?code=abc&state=${state}`);
    assert.match(replay.headers.get('location'), /connerr=state$/);

    const d = await t.call('/auth/twitch/disconnect', { method: 'POST', headers: H });
    assert.equal(d.status, 200);
    assert.equal(t.state.revoked, true);
    assert.equal((await t.call('/api/twitch/status', { headers: H })).status, 401);

    const noise = t.logs.join('\n');
    for (const secret of [sid, 'tok-abc', 'maple', 'acme']) assert.ok(!noise.includes(secret), 'log leaked ' + secret);
  } finally { t.stop(); }
});

test('stored session is encrypted at rest', async () => {
  const t = await boot();
  try {
    const { sid } = await connect(t);
    const sealed = seal({ accessToken: 'tok-abc' }, keyFrom('k'));
    assert.ok(!sealed.includes('tok-abc'));
    assert.equal(open(sealed, keyFrom('other')), null);
    assert.equal((await t.store.read('s:' + sid)).accessToken, 'tok-abc');
  } finally { t.stop(); }
});

test('refuses other origins, missing or foreign tokens, and expired platform tokens', async () => {
  const t = await boot();
  try {
    const { sid } = await connect(t);
    const H = { Authorization: 'Bearer ' + sid };
    assert.equal((await t.call('/api/twitch/status', { headers: { ...H, Origin: 'https://evil.test' } })).status, 403);
    assert.equal((await t.call('/api/twitch/status')).status, 401);
    assert.equal((await t.call('/api/twitch/status', { headers: { Authorization: 'Bearer ' + 'x'.repeat(43) } })).status, 401);
    assert.equal((await t.call('/api/kick/status', { headers: H })).status, 401); // twitch id is not valid for kick
    const pre = await t.call('/api/twitch/status', { method: 'OPTIONS' });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), SITE);
    assert.equal((await t.call('/api/twitch/status', { method: 'OPTIONS', headers: { Origin: 'https://evil.test' } })).status, 403);
    t.state.expired = true;
    assert.equal((await t.call('/api/twitch/status', { headers: H })).status, 401);
    assert.equal(await t.store.read('s:' + sid), null); // dropped once the platform says it's dead
  } finally { t.stop(); }
});

test('denied consent and missing app credentials send the member back with a code', async () => {
  const t = await boot();
  try {
    const start = await t.call('/auth/twitch/start');
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    assert.match((await t.call(`/auth/twitch/callback?error=access_denied&state=${state}`)).headers.get('location'), /connerr=denied$/);
    assert.match((await t.call('/auth/kick/start')).headers.get('location'), /connerr=unavailable$/); // no Kick creds set
  } finally { t.stop(); }
});

test('Kick uses PKCE', async () => {
  const t = await boot();
  try {
    Object.assign(process.env, { KICK_CLIENT_ID: 'k', KICK_CLIENT_SECRET: 's' });
    const loc = new URL((await t.call('/auth/kick/start')).headers.get('location'));
    assert.equal(loc.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(loc.searchParams.get('code_challenge'));
    assert.equal(loc.searchParams.get('scope'), 'user:read channel:read');
  } finally { delete process.env.KICK_CLIENT_ID; delete process.env.KICK_CLIENT_SECRET; t.stop(); }
});

test('Key Value backend: round trip, TTL and one-time take', async (c) => {
  // Needs a local redis-server (or valkey) binary. Skip, don't fail, on a machine without one.
  if (require('node:child_process').spawnSync('redis-server', ['--version']).error) return c.skip('redis-server not installed');
  const port = 6391;
  const rs = spawn('redis-server', ['--port', String(port), '--save', '', '--appendonly', 'no'], { stdio: 'ignore' });
  c.after(() => rs.kill());
  await new Promise((r) => setTimeout(r, 500));
  const { makeStore } = require('../store');
  const s = makeStore({ url: `redis://127.0.0.1:${port}`, encKey: 'k' });
  try {
    await s.put('s:1', { accessToken: 'tok' }, 100);
    assert.equal((await s.read('s:1')).accessToken, 'tok');
    assert.ok((await s.ttl('s:1')) <= 100);
    await s.put('o:1', { v: 1 }, 100);
    assert.deepEqual(await s.take('o:1'), { v: 1 });
    assert.equal(await s.take('o:1'), null);
    await s.drop('s:1');
    assert.equal(await s.read('s:1'), null);
  } finally { await s.close(); }
});
