/* Twitch + Kick connections for the Go-Live Check.
 *
 * The browser talks to the stupidhoe API (server/, hosted on Render) only after the member clicks Connect.
 * The API holds a read-only token for up to an hour and hands back: the channel's blocked words (where the
 * platform allows it), the stream title/tags/category, and the live preview image. The member's PRIVATE words
 * never leave this device: every comparison below happens here.
 *
 * With SH.config.apiOrigin empty the module runs in demo mode: no network calls, clearly labelled sample data.
 */
(function () {
  'use strict';
  const SH = window.SH;

  SH.platforms = [
    { id: 'twitch', name: 'Twitch', beta: false },
    { id: 'kick', name: 'Kick', beta: true },
  ];

  // sessionStorage can throw in locked-down frames: fall back to memory.
  const mem = {};
  const kv = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return mem[k] == null ? null : mem[k]; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) { mem[k] = v; } },
    del(k) { try { sessionStorage.removeItem(k); } catch (_) { delete mem[k]; } },
  };
  const KEY = (id) => 'sh.c.' + id;
  const demo = () => !SH.config.apiOrigin;
  const known = (id) => SH.platforms.some((p) => p.id === id);
  const fail = (code) => Object.assign(new Error(code), { code });

  /* ----------------------------------------------------------- pure helpers */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  // A blocked term catches a message when the message contains it, so a private word is covered when
  // it contains some blocked term (wildcards ignored). Returns the words nothing blocks yet.
  function uncovered(words, blockedTerms) {
    const terms = (blockedTerms || []).map((t) => norm(String(t).replace(/\*/g, ' '))).filter(Boolean);
    return words.filter((w) => { const n = norm(w); return n && !terms.some((t) => n.includes(t)); });
  }
  // Which private words appear in the stream's public text.
  function leaks(words, channel) {
    const hay = ' ' + norm([channel.title, channel.category, ...(channel.tags || [])].join(' ')) + ' ';
    return words.filter((w) => { const n = norm(w); return n && hay.includes(' ' + n + ' '); });
  }
  const parseWords = (text) => Array.from(new Set(String(text || '').split(/\n|,/).map((w) => w.trim()).filter(Boolean))).slice(0, 50);
  SH.connectorsUtil = { norm, uncovered, leaks, parseWords };

  /* ------------------------------------------------------------- the module */
  const api = (path, id, opts = {}) => fetch(SH.config.apiOrigin + path, {
    ...opts, cache: 'no-store', referrerPolicy: 'no-referrer', credentials: 'omit',
    headers: { Authorization: 'Bearer ' + kv.get(KEY(id)), ...(opts.headers || {}) },
  });

  const DEMO = {
    platform: 'twitch', login: 'demo_streamer', name: 'demo_streamer', demo: true, expiresIn: 3000,
    channel: { title: 'Late night chat', tags: ['chill', 'asmr'], category: 'Just Chatting', isMature: false, isLive: true },
    blockedTerms: ['maple street', 'acme corp'], canPreview: true,
  };

  SH.connectors = {
    demo,
    lastError: null,

    isConnected: (id) => !!kv.get(KEY(id)),

    // Called once at load: pick up the one-time result the API puts in the URL, then remove it.
    adopt(route) {
      const [path, qs] = (route || SH.here()).split('?');
      if (!qs || path !== '/golive') return false; // only the Go-Live route carries a connection result
      const q = new URLSearchParams(qs);
      const c = q.get('conn'), err = q.get('connerr');
      if (!c && !err) return false;
      if (c) { const [id, sid] = c.split('.'); if (known(id) && /^[\w-]{20,64}$/.test(sid || '')) kv.set(KEY(id), sid); }
      if (err) SH.connectors.lastError = err;
      SH.replaceRoute(path);
      return true;
    },

    connect(id) {
      if (!known(id)) return;
      if (demo()) { kv.set(KEY(id), 'demo'); return Promise.resolve(); }
      location.assign(SH.config.apiOrigin + '/auth/' + id + '/start');
      return new Promise(() => {}); // the page is leaving
    },

    async status(id) {
      if (!kv.get(KEY(id))) throw fail('expired');
      if (demo()) return { ...DEMO, platform: id, blockedTerms: id === 'kick' ? null : DEMO.blockedTerms };
      let r;
      try { r = await api('/api/' + id + '/status', id); } catch (_) { throw fail('offline'); }
      if (r.status === 401) { kv.del(KEY(id)); throw fail('expired'); }
      if (!r.ok) throw fail('platform');
      return r.json();
    },

    // The live frame as a Blob. Held in memory only; the caller revokes any object URL it makes.
    async preview(id) {
      if (demo()) {
        const c = document.createElement('canvas'); c.width = 640; c.height = 360;
        const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#fce3ee'); grad.addColorStop(1, '#ee74ae');
        g.fillStyle = grad; g.fillRect(0, 0, 640, 360);
        g.fillStyle = '#2a1021'; g.font = '600 28px sans-serif'; g.textAlign = 'center'; g.fillText('Sample frame (demo)', 320, 190);
        return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
      }
      let r;
      try { r = await api('/api/' + id + '/preview', id); } catch (_) { throw fail('offline'); }
      if (r.status === 401) { kv.del(KEY(id)); throw fail('expired'); }
      if (r.status === 404) throw fail('not_live');
      if (!r.ok) throw fail('platform');
      return r.blob();
    },

    // Ends the connection at the platform and forgets it here. Safe to call on the way out of the page.
    disconnect(id) {
      const sid = kv.get(KEY(id));
      kv.del(KEY(id));
      if (!sid || demo() || sid === 'demo') return Promise.resolve();
      return fetch(SH.config.apiOrigin + '/auth/' + id + '/disconnect', {
        method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + sid },
      }).catch(() => {});
    },
    disconnectAll() { SH.platforms.forEach((p) => SH.connectors.disconnect(p.id)); },
  };

  SH.connectors.adopt();
  // Same pickup if the result arrives as an in-page hash change rather than a fresh load.
  window.addEventListener('hashchange', () => { if (SH.connectors.adopt(location.hash.slice(1))) SH.refresh(); });
})();
