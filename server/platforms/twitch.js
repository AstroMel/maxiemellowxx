'use strict';
/* Twitch adapter. Read-only.
 * Endpoints and scope written from memory of the Helix docs and NOT yet verified against the
 * live API (dev.twitch.tv was unreachable when this was written): confirm before launch. */
const ID = () => process.env.TWITCH_ID_BASE || 'https://id.twitch.tv';
const API = () => process.env.TWITCH_API_BASE || 'https://api.twitch.tv';

module.exports = {
  id: 'twitch',
  pkce: false, // Twitch's authorization-code flow uses a client secret and the state parameter
  scopes: ['moderator:read:blocked_terms'],
  previewHosts: ['static-cdn.jtvnw.net'],
  clientId: () => process.env.TWITCH_CLIENT_ID,
  clientSecret: () => process.env.TWITCH_CLIENT_SECRET,

  authorizeUrl({ redirectUri, state }) {
    const u = new URL(ID() + '/oauth2/authorize');
    u.search = new URLSearchParams({
      client_id: this.clientId(), redirect_uri: redirectUri, response_type: 'code',
      scope: this.scopes.join(' '), state, force_verify: 'true',
    });
    return u.toString();
  },

  async exchange({ code, redirectUri }) {
    const r = await fetch(ID() + '/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: this.clientId(), client_secret: this.clientSecret(), code,
        grant_type: 'authorization_code', redirect_uri: redirectUri,
      }),
    });
    if (!r.ok) throw new Error('token ' + r.status);
    const j = await r.json();
    return { accessToken: j.access_token };
  },

  async revoke(accessToken) {
    await fetch(ID() + '/oauth2/revoke', {
      method: 'POST',
      body: new URLSearchParams({ client_id: this.clientId(), token: accessToken }),
    }).catch(() => {});
  },

  async helix(path, accessToken) {
    const r = await fetch(API() + '/helix' + path, { headers: { Authorization: 'Bearer ' + accessToken, 'Client-Id': this.clientId() } });
    if (r.status === 401) { const e = new Error('expired'); e.expired = true; throw e; }
    if (!r.ok) throw new Error('helix ' + r.status);
    return r.json();
  },

  async whoami(accessToken) {
    const j = await this.helix('/users', accessToken);
    const u = j.data && j.data[0];
    if (!u) throw new Error('no user');
    return { id: u.id, login: u.login, name: u.display_name };
  },

  async snapshot(accessToken, user) {
    const [ch, st] = await Promise.all([
      this.helix('/channels?broadcaster_id=' + encodeURIComponent(user.id), accessToken),
      this.helix('/streams?user_id=' + encodeURIComponent(user.id), accessToken),
    ]);
    const c = (ch.data && ch.data[0]) || {};
    const s = (st.data && st.data[0]) || null;
    let blockedTerms = [], cursor = '';
    for (let i = 0; i < 10; i++) { // 10 pages x 100 terms is far beyond what a channel needs
      const j = await this.helix(`/moderation/blocked_terms?broadcaster_id=${encodeURIComponent(user.id)}&moderator_id=${encodeURIComponent(user.id)}&first=100${cursor ? '&after=' + encodeURIComponent(cursor) : ''}`, accessToken);
      blockedTerms.push(...(j.data || []).map((t) => String(t.text || '')));
      cursor = j.pagination && j.pagination.cursor;
      if (!cursor) break;
    }
    return {
      channel: {
        title: c.title || '', tags: c.tags || [], category: c.game_name || '',
        isMature: !!(c.content_classification_labels || []).includes('MatureGame'),
        isLive: !!s,
      },
      blockedTerms,
      previewUrl: s && s.thumbnail_url ? s.thumbnail_url.replace('{width}', '1280').replace('{height}', '720') : null,
    };
  },
};
