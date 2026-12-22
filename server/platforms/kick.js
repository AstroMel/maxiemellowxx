'use strict';
/* Kick adapter. Read-only, BETA.
 * Written from memory of Kick's public API (OAuth 2.1 + PKCE, api.kick.com/public/v1) and NOT
 * verified: docs.kick.com was unreachable when this was written. Every response is parsed
 * defensively. As far as I know there is no endpoint that lists banned words, so blockedTerms
 * is null and the site keeps the Chat filter item manual for Kick. Verify before launch. */
const ID = () => process.env.KICK_ID_BASE || 'https://id.kick.com';
const API = () => process.env.KICK_API_BASE || 'https://api.kick.com';

module.exports = {
  id: 'kick',
  pkce: true,
  scopes: ['user:read', 'channel:read'],
  previewHosts: ['kick.com', '.kick.com'], // UNVERIFIED: where Kick serves stream thumbnails
  clientId: () => process.env.KICK_CLIENT_ID,
  clientSecret: () => process.env.KICK_CLIENT_SECRET,

  authorizeUrl({ redirectUri, state, challenge }) {
    const u = new URL(ID() + '/oauth/authorize');
    u.search = new URLSearchParams({
      client_id: this.clientId(), redirect_uri: redirectUri, response_type: 'code',
      scope: this.scopes.join(' '), state, code_challenge: challenge, code_challenge_method: 'S256',
    });
    return u.toString();
  },

  async exchange({ code, redirectUri, verifier }) {
    const r = await fetch(ID() + '/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', client_id: this.clientId(), client_secret: this.clientSecret(),
        redirect_uri: redirectUri, code_verifier: verifier, code,
      }),
    });
    if (!r.ok) throw new Error('token ' + r.status);
    const j = await r.json();
    return { accessToken: j.access_token };
  },

  async revoke(accessToken) {
    const u = new URL(ID() + '/oauth/revoke');
    u.search = new URLSearchParams({ token: accessToken, token_hint_type: 'access_token' });
    await fetch(u, { method: 'POST' }).catch(() => {});
  },

  async get(path, accessToken) {
    const r = await fetch(API() + '/public/v1' + path, { headers: { Authorization: 'Bearer ' + accessToken } });
    if (r.status === 401) { const e = new Error('expired'); e.expired = true; throw e; }
    if (!r.ok) throw new Error('kick ' + r.status);
    return r.json();
  },

  async whoami(accessToken) {
    const j = await this.get('/users', accessToken);
    const u = j.data && j.data[0];
    if (!u) throw new Error('no user');
    return { id: String(u.user_id), login: u.name || '', name: u.name || '' };
  },

  async snapshot(accessToken, user) {
    const ch = await this.get('/channels', accessToken);
    const c = (ch.data && ch.data[0]) || {};
    let live = null;
    try {
      const j = await this.get('/livestreams?broadcaster_user_id=' + encodeURIComponent(user.id), accessToken);
      live = (j.data && j.data[0]) || null;
    } catch (e) { if (e.expired) throw e; }
    const stream = live || c.stream || null;
    const isLive = !!(live || (c.stream && c.stream.is_live));
    return {
      channel: {
        title: c.stream_title || (live && live.stream_title) || '',
        tags: (stream && stream.custom_tags) || [],
        category: (c.category && c.category.name) || '',
        isMature: !!(stream && stream.is_mature),
        isLive,
      },
      blockedTerms: null, // no known read endpoint: the member ticks Chat filter by hand
      previewUrl: isLive && stream && typeof stream.thumbnail === 'string' ? stream.thumbnail : null,
    };
  },
};
