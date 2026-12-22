/* stupidhoe.com core: store, router, shell, helpers.
 *
 * PROTOTYPE NOTES
 * - There is no server. Accounts, sessions and scans live in this browser only.
 * - Sign-in accepts any alias. Alias "demo" loads sample data; "admin" also opens /admin.
 * - Routes use #/hash URLs so a server never sees which screens a member opens.
 */
(function () {
  'use strict';
  const SH = (window.SH = { views: {}, config: {} });

  /* ------------------------------------------------------------------ config */
  SH.config.neutralUrl = 'https://www.wikipedia.org/'; // where Quick exit lands
  SH.config.neutralTitle = 'Notes';
  // The Render API that handles Twitch and Kick sign-in. Leave empty for demo mode (no network calls).
  SH.config.apiOrigin = 'https://stupidhoe-api.onrender.com';
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  SH.reduceMotion = reduceMotion;

  /* ------------------------------------------------------------ html helpers */
  class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const val = (v) => (v instanceof Safe ? v.s : Array.isArray(v) ? v.map(val).join('') : v == null || v === false ? '' : esc(v));
  const html = (strings, ...vals) => new Safe(strings.reduce((out, s, i) => out + s + (i < vals.length ? val(vals[i]) : ''), ''));
  const raw = (s) => new Safe(s);
  SH.html = html; SH.raw = raw; SH.esc = esc; SH.Safe = Safe;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  SH.$ = $; SH.$$ = $$;
  // Don't pop the on-screen keyboard open on phones; do focus the field on desktop.
  SH.focusField = (el) => { if (el && !window.matchMedia('(pointer: coarse)').matches) el.focus(); };

  /* ------------------------------------------------------------------- icons */
  const ICONS = {
    home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
    scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    golive: 'M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5.2 5.2a9.700 9.700 0 0 0 0 13.600M18.800 5.200a9.700 9.700 0 0 1 0 13.600',
    library: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10',
    shield: 'M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z',
    upload: 'M12 16V5M7 10l5-5 5 5M5 19h14',
    download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    check: 'M5 12.500l4.500 4.500L19 7.500',
    x: 'M6 6l12 12M18 6L6 18',
    chevron: 'M9 6l6 6-6 6',
    back: 'M15 6l-6 6 6 6',
    lock: 'M7 10.500h10a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6.500a2 2 0 0 1 2-2zM8 10.500V8a4 4 0 0 1 8 0v2.500',
    search: 'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM16 16l4.500 4.500',
    copy: 'M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2',
    plus: 'M12 5v14M5 12h14',
    play: 'M8 5l11 7-11 7z',
    chat: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    vault: 'M5 5h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM8 18v2M16 18v2',
    people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.300a3.500 3.500 0 0 1 0 6.400M17.500 14a6.500 6.500 0 0 1 4 6',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500a7.500 7.500 0 0 1 15 0',
    file: 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5',
    flag: 'M6 21V4M6 5h11l-2 4 2 4H6',
    alert: 'M12 4l9 16H3zM12 10v4.500M12 17.500v.01',
    exit: 'M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h9',
    key: 'M8.500 14a4.500 4.500 0 1 1 4.200-6.100L21 8.500V12h-3v2.500h-3L12.800 12.500A4.500 4.500 0 0 1 8.500 14z',
    clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 1.500',
  };
  const icon = (name, cls = '') =>
    raw(`<svg class="ic ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`);
  SH.icon = icon;

  /* -------------------------------------------------------------------- logo */
  const heart = raw('<svg class="lg-heart" viewBox="0 0 12 11" aria-hidden="true"><path d="M6 10.400C-1.500 5.500 1 .4 3.500 1.100 4.600 1.400 5.600 2.300 6 3.200 6.400 2.300 7.400 1.400 8.500 1.100 11 .4 13.500 5.500 6 10.400z" fill="currentColor"/></svg>');
  const logo = (size = 'md', withCom = true) =>
    html`<span class="logo logo-${size}" role="img" aria-label="stupidhoe.com"><span class="lg-a" aria-hidden="true">stup<span class="lg-i">ı${heart}</span>d</span><span class="lg-b" aria-hidden="true">hoe</span>${withCom ? html`<span class="lg-c" aria-hidden="true">.com</span>` : ''}</span>`;
  SH.logo = logo;

  /* ----------------------------------------------------------------- storage */
  // Some embedded or locked-down browsers throw on any storage access. Fall back to memory.
  const memStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear() }; };
  const pickStore = (name) => { try { const st = window[name]; st.setItem('sh.t', '1'); st.removeItem('sh.t'); return st; } catch (_) { return memStore(); } };
  const LS = pickStore('localStorage'), SS = pickStore('sessionStorage');
  const PREFS_KEY = 'sh.prefs';
  const SESSION_KEY = 'sh.s';
  const userKey = (a) => 'sh.u.' + a;
  const DEFAULT_PREFS = { discreet: true, autoLogout: true, idleMins: 10, quickKey: 'Escape' };
  const read = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch (_) { return null; } };
  const write = (store, key, v) => { try { store.setItem(key, JSON.stringify(v)); } catch (_) { /* storage blocked: fine, state is per tab */ } };

  SH.prefs = Object.assign({}, DEFAULT_PREFS, read(LS, PREFS_KEY) || {});
  SH.setPref = (k, v) => { SH.prefs[k] = v; write(LS, PREFS_KEY, SH.prefs); if (k === 'discreet') applyDiscreet(); if (k === 'autoLogout' || k === 'idleMins') armIdle(); };

  const DAY = 864e5;
  function newUser(alias) {
    const now = Date.now();
    const demo = alias === 'demo' || alias === 'admin';
    const u = {
      alias, created: now, role: alias === 'admin' ? 'admin' : 'member', demo,
      golive: { network: false, device: false, room: false, panic: false, chat: false },
      scans: [], invites: [], reports: [],
    };
    if (demo) {
      u.golive.network = u.golive.device = u.golive.room = true;
      u.scans = [
        { id: 's1', t: now - 4 * DAY, kind: 'Video', verdict: 'block', leaks: 2 },
        { id: 's2', t: now - 5 * DAY, kind: 'Photo', verdict: 'pass', leaks: 0 },
        { id: 's3', t: now - 6 * DAY, kind: 'Photo', verdict: 'pass', leaks: 0 },
      ];
    }
    if (alias === 'admin') {
      u.invites = [
        { code: 'K7QM-2WDX-9RHE', note: 'For a friend of a member', created: now - 2 * DAY, expires: now + 5 * DAY, status: 'unused' },
        { code: 'P3TA-8NVC-4ZBL', note: 'Studio intro', created: now - 9 * DAY, expires: now + 21 * DAY, status: 'redeemed', by: 'velvet.fox' },
        { code: 'H2XJ-6FQS-7MGD', note: '', created: now - 20 * DAY, expires: now - 6 * DAY, status: 'expired' },
      ];
      u.reports = [
        { id: 'r1', t: now - 3 * 36e5, room: 'Clients', by: 'velvet.fox', reason: 'Names a real street', excerpt: 'He said he lives off the main road near…' },
        { id: 'r2', t: now - 26 * 36e5, room: 'Money', by: 'nightjar', reason: 'Selling something', excerpt: 'DM me for a discount on…' },
      ];
    }
    return u;
  }

  let userCache = null;
  SH.alias = () => { const a = read(SS, SESSION_KEY); return a && a.alias ? a.alias : null; };
  SH.user = () => {
    const a = SH.alias();
    if (!a) return null;
    if (userCache && userCache.alias === a) return userCache;
    userCache = read(LS, userKey(a)) || newUser(a);
    write(LS, userKey(a), userCache);
    return userCache;
  };
  SH.save = () => { if (userCache) write(LS, userKey(userCache.alias), userCache); };
  SH.isAdmin = () => { const u = SH.user(); return !!u && u.role === 'admin'; };

  SH.validAlias = (a) => /^[a-z0-9][a-z0-9 ._-]{1,23}$/.test(a);
  SH.normAlias = (a) => String(a || '').trim().toLowerCase().replace(/\s+/g, ' ');

  SH.signIn = (alias, extras) => {
    userCache = null;
    write(SS, SESSION_KEY, { alias, at: Date.now() });
    const u = SH.user();
    if (extras) { Object.assign(u, extras); SH.save(); }
    armIdle();
  };
  SH.userExists = (alias) => LS.getItem(userKey(alias)) !== null;
  SH.readUser = (alias) => read(LS, userKey(alias));
  SH.writeUser = (alias, obj) => { write(LS, userKey(alias), obj); if (userCache && userCache.alias === alias) userCache = obj; };
  SH.config.prototype = true; // shows the "nothing is sent anywhere" note on sign-in screens
  SH.hash = async (text) => {
    try {
      const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch (_) { return 'x' + text; }
  };
  SH.signOut = (message) => {
    if (SH.connectors) SH.connectors.disconnectAll();
    SS.removeItem(SESSION_KEY);
    userCache = null;
    clearTimeout(idleTimer);
    SH.flash = message || null;
    if (SH.here() === '/') render(); else SH.go('/');
  };
  SH.deleteAccount = () => {
    if (SH.connectors) SH.connectors.disconnectAll();
    const a = SH.alias();
    if (a) LS.removeItem(userKey(a));
    SS.clear();
    userCache = null;
    clearTimeout(idleTimer);
    SH.flash = 'Account deleted. Nothing is kept.';
    if (SH.here() === '/') render(); else SH.go('/');
  };

  /* ------------------------------------------------------------------ shield */
  // The four things that make up the Shield. Account protections weigh most.
  SH.shield = () => {
    const u = SH.user();
    const items = [
      { id: 'signin', label: '2-step sign-in on', w: 40, done: true },
      { id: 'discreet', label: 'Discreet mode on', w: 40, done: !!SH.prefs.discreet,
        task: { title: 'Turn on discreet mode', desc: 'Gives this tab a plain title and icon so it blends in with everything else you have open.', time: 'takes about 1 minute', href: '#/settings' } },
      { id: 'scan', label: 'Run your first scan', w: 10, done: u.scans.length > 0,
        task: { title: 'Run your first scan', desc: 'Drop in a photo or clip and see what it gives away before it goes anywhere.', time: 'takes about 2 minutes', href: '#/scan' } },
      { id: 'panic', label: 'Set a panic scene', w: 10, done: !!u.golive.panic,
        task: { title: 'Set a panic scene', desc: 'One button that blanks your screen and mutes your mic if something goes wrong mid-stream.', time: 'takes about 5 minutes', href: '#/golive?open=panic' } },
    ];
    const pct = items.reduce((n, i) => n + (i.done ? i.w : 0), 0);
    const left = items.filter((i) => !i.done);
    return { items, pct, left, next: left.length ? left[0].task : null };
  };

  /* ---------------------------------------------------------- misc utilities */
  SH.fmtDate = (t) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(t));
  SH.fmtAgo = (t) => {
    const m = Math.round((Date.now() - t) / 6e4);
    if (m < 2) return 'now';
    if (m < 60) return m + ' minutes ago';
    const h = Math.round(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.round(h / 24);
    return d + (d === 1 ? ' day ago' : ' days ago');
  };
  SH.fmtBytes = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB');
  SH.fmtTime = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  SH.numWord = (n) => ['No', 'One', 'Two', 'Three', 'Four', 'Five'][n] || String(n);
  SH.randomCode = (groups, len, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => {
    const buf = new Uint32Array(groups * len);
    crypto.getRandomValues(buf);
    const chars = Array.from(buf, (n) => alphabet[n % alphabet.length]);
    const out = [];
    for (let g = 0; g < groups; g++) out.push(chars.slice(g * len, g * len + len).join(''));
    return out.join('-');
  };
  // Save a file. Inside a viewer that supplies a "downloads" capability, use it; otherwise a normal download.
  SH.saveFile = async (data, filename) => {
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename, data }); return; }
    } catch (e) { if (e && e.code === 'declined') return; }
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  SH.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'offscreen';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* ignore */ }
      ta.remove(); return ok;
    }
  };
  // CSP forbids style="" in markup, so dynamic numbers travel as data-* and are applied here.
  SH.applyDyn = (root) => {
    $$('[data-d]', root).forEach((e) => e.style.setProperty('--d', e.dataset.d + 'ms'));
    $$('[data-w]', root).forEach((e) => { e.style.width = e.dataset.w + '%'; });
    $$('[data-p]', root).forEach((e) => { e.style.left = e.dataset.p + '%'; });
  };

  /* ------------------------------------------------------------ bulb geometry */
  // Evenly spaced points along a path made of lines and arcs.
  function samplePath(segs, n) {
    const lens = segs.map((s) => (s.t === 'L' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) : s.r * Math.abs(s.a1 - s.a0)));
    const total = lens.reduce((a, b) => a + b, 0);
    const pts = [];
    for (let i = 0; i < n; i++) {
      let d = (i / n) * total, k = 0;
      while (k < segs.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
      const s = segs[k], f = lens[k] ? d / lens[k] : 0;
      if (s.t === 'L') pts.push({ x: s.x1 + (s.x2 - s.x1) * f, y: s.y1 + (s.y2 - s.y1) * f });
      else { const a = s.a0 + (s.a1 - s.a0) * f; pts.push({ x: s.cx + s.r * Math.cos(a), y: s.cy + s.r * Math.sin(a) }); }
    }
    return { pts, total };
  }
  const f1 = (n) => Math.round(n * 10) / 10;
  const bulbCircle = (p, r, on, i, step, animate) =>
    `<circle class="b ${on ? 'on' : 'off'}${animate && on ? ' lightup' : ''}" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${r}" data-i="${i}"${animate && on ? ` data-d="${Math.round(i * step)}"` : ''}/>`;

  // The Shield: a ring of bulbs, lit clockwise from the top.
  SH.ring = (pct, { n = 24, size = 200, r = 84, bulb = 6.500 } = {}) => {
    const c = size / 2;
    const { pts } = samplePath([{ t: 'A', cx: c, cy: c, r, a0: -Math.PI / 2, a1: Math.PI * 1.5 }], n);
    const lit = Math.round((pct / 100) * n);
    return html`<svg class="ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="Shield status ${pct} percent" data-ring data-lit="${lit}" data-n="${n}">${raw(pts.map((p, i) => bulbCircle(p, bulb, i < lit, i, 0, false)).join(''))}</svg>`;
  };
  let lastLit;
  SH.mountRing = (root) => {
    const ring = $('[data-ring]', root);
    if (!ring) return;
    const target = +ring.dataset.lit;
    const set = (k) => $$('.b', ring).forEach((c, i) => { c.classList.toggle('on', i < k); c.classList.toggle('off', i >= k); });
    const from = lastLit == null ? target : lastLit;
    lastLit = target;
    if (from === target || reduceMotion()) return;
    set(from);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      // light the new bulbs one after another
      for (let k = from; k !== target; k += k < target ? 1 : -1) {
        const next = k + (k < target ? 1 : -1);
        setTimeout(() => set(next), Math.abs(next - from) * 90);
      }
    }));
  };

  // A short row of bulbs (Go-Live progress).
  SH.bulbRow = (total, lit) =>
    html`<span class="bulb-row" aria-hidden="true">${Array.from({ length: total }, (_, i) => html`<svg viewBox="0 0 20 20" class="bulb-sm"><circle class="b ${i < lit ? 'on' : 'off'}" cx="10" cy="10" r="8"/></svg>`)}</span>`;

  // The gate's mirror: an arched glass framed by bulbs. Redrawn to the real box size.
  SH.mountMirror = (el) => {
    const svg = $('.mirror-svg', el);
    let animated = false;
    const draw = () => {
      const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight);
      if (!w || !h) return;
      const inset = 13, cr = 22, r = w / 2 - inset, cx = w / 2, topCy = inset + r;
      const L = inset, R = w - inset, B = h - inset;
      const segs = [
        { t: 'L', x1: L, y1: B - cr, x2: L, y2: topCy },
        { t: 'A', cx, cy: topCy, r, a0: Math.PI, a1: Math.PI * 2 },
        { t: 'L', x1: R, y1: topCy, x2: R, y2: B - cr },
        { t: 'A', cx: R - cr, cy: B - cr, r: cr, a0: 0, a1: Math.PI / 2 },
        { t: 'L', x1: R - cr, y1: B, x2: L + cr, y2: B },
        { t: 'A', cx: L + cr, cy: B - cr, r: cr, a0: Math.PI / 2, a1: Math.PI },
      ];
      const n = Math.max(16, Math.round(samplePath(segs, 1).total / 30));
      const { pts } = samplePath(segs, n);
      const g = 26, gr = w / 2 - g, gcy = g + gr, gB = h - g, gc = 14;
      const glass = `M${g} ${gB - gc} V${gcy} A${gr} ${gr} 0 0 1 ${w - g} ${gcy} V${gB - gc} Q${w - g} ${gB} ${w - g - gc} ${gB} H${g + gc} Q${g} ${gB} ${g} ${gB - gc}Z`;
      const rail = `M${L} ${B - cr} V${topCy} A${r} ${r} 0 0 1 ${R} ${topCy} V${B - cr} Q${R} ${B} ${R - cr} ${B} H${L + cr} Q${L} ${B} ${L} ${B - cr}Z`;
      const animate = !animated && !reduceMotion();
      const step = 1300 / n;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.innerHTML =
        `<defs><linearGradient id="glass-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdeef5"/><stop offset="1" stop-color="#f8d3e4"/></linearGradient><clipPath id="glass-clip"><path d="${glass}"/></clipPath></defs>` +
        `<path class="rail" d="${rail}"/>` +
        `<path d="${glass}" fill="url(#glass-fill)"/>` +
        `<g clip-path="url(#glass-clip)"><path class="glint" d="M${w * 0.5} 0H${w * 0.64}L${w * 0.14} ${h}H0Z"/><path class="glint" d="M${w * 0.72} 0H${w * 0.77}L${w * 0.27} ${h}H${w * 0.22}Z"/></g>` +
        `<path class="glass-edge" d="${glass}"/>` +
        pts.map((p, i) => bulbCircle(p, 5.500, true, i, step, animate)).join('');
      SH.applyDyn(svg);
      animated = true;
    };
    draw();
    if (!('ResizeObserver' in window)) return () => {};
    let t; let lastW = el.clientWidth, lastH = el.clientHeight;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === lastW && el.clientHeight === lastH) return;
      lastW = el.clientWidth; lastH = el.clientHeight;
      clearTimeout(t); t = setTimeout(draw, 80);
    });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(t); };
  };

  /* ---------------------------------------------------------------- pixel coin */
  const GLYPH = ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'];
  let coinSvg;
  SH.coin = () => {
    if (!coinSvg) {
      const S = 14, c = (S - 1) / 2; let rects = '';
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const d = Math.hypot(x - c, y - c);
        if (d > 6.900) continue;
        let fill = d > 5.800 ? '#9a6a12' : '#e9b949';
        if (d <= 5.800 && x + y <= 9 && d > 3.500) fill = '#ffe48a';
        if (d <= 5.800 && x + y >= 17) fill = '#cf9a2b';
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`;
      }
      GLYPH.forEach((row, gy) => [...row].forEach((ch, gx) => { if (ch === '#') rects += `<rect x="${4.500 + gx - 0.5 + 0.5}" y="${3 + gy}" width="1" height="1" fill="#7a4f0b"/>`; }));
      coinSvg = `<svg class="coin" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
    }
    return raw(coinSvg);
  };

  /* ------------------------------------------------------------ toast + dialog */
  SH.toast = (msg) => {
    const box = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), 4200);
  };

  SH.dialog = ({ title, body, actions = [], tone = '' }) => {
    const dlg = $('#dlg');
    dlg.className = tone;
    dlg.innerHTML = html`<form method="dialog" class="dlg-in"><h2 id="dlg-title">${title}</h2><div class="dlg-body">${body}</div><div class="dlg-actions">${actions.map((a, i) => html`<button type="button" class="btn ${a.kind || 'ghost'}" data-act="${i}">${a.label}</button>`)}</div></form>`.toString();
    const close = () => { if (dlg.open) dlg.close(); };
    $$('[data-act]', dlg).forEach((b) => b.addEventListener('click', () => { const a = actions[+b.dataset.act]; if (a.onClick) a.onClick(close, dlg); else close(); }));
    if (!dlg.open) dlg.showModal();
    return { close, el: dlg };
  };

  /* ------------------------------------------------- discreet mode + tab title */
  const NEUTRAL_ICON = $('#favicon').getAttribute('href');
  const BRAND_ICON = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='16' fill='#fce3ee'/><path d='M16 25C3 17 7 6 12 7.500c2 .6 3.400 2.200 4 3.800.6-1.600 2-3.200 4-3.800C25 6 29 17 16 25z' fill='#d4579a'/></svg>");
  let pageTitle = '';
  function applyDiscreet() {
    document.title = SH.prefs.discreet ? SH.config.neutralTitle : pageTitle ? pageTitle + ' – stupidhoe' : 'stupidhoe';
    $('#favicon').setAttribute('href', SH.prefs.discreet ? NEUTRAL_ICON : BRAND_ICON);
  }

  /* ----------------------------------------------------- quick exit + auto-logout */
  SH.quickExit = () => {
    // End any Twitch/Kick connection first (a keepalive request survives the navigation), then blank the page.
    try { if (SH.connectors) SH.connectors.disconnectAll(); } catch (_) { /* ignore */ }
    try { SS.clear(); } catch (_) { /* ignore */ }
    document.body.replaceChildren();
    document.body.style.background = '#fff';
    location.replace(SH.config.neutralUrl);
  };
  SH.capturing = false;
  window.addEventListener('keydown', (e) => {
    if (SH.capturing || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === SH.prefs.quickKey) { e.preventDefault(); e.stopPropagation(); SH.quickExit(); }
  }, true);

  let idleTimer;
  function armIdle() {
    clearTimeout(idleTimer);
    if (!SH.alias() || !SH.prefs.autoLogout) return;
    idleTimer = setTimeout(() => SH.signOut(`Signed out after ${SH.prefs.idleMins} minutes of no activity.`), SH.prefs.idleMins * 6e4);
  }
  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((ev) => window.addEventListener(ev, () => { if (idleTimer) armIdle(); }, { passive: true, capture: true }));

  /* ------------------------------------------------------------------ router */
  const routes = [
    ['/', 'gate', { layout: 'bare', open: true }],
    ['/enter', 'enter', { layout: 'bare', open: true }],
    ['/invite', 'invite', { layout: 'bare', open: true }],
    ['/home', 'home', { nav: 'home' }],
    ['/scan', 'scan', { nav: 'scan' }],
    ['/scan/result', 'result', { nav: 'scan' }],
    ['/golive', 'golive', { nav: 'golive' }],
    ['/library', 'library', { nav: 'library' }],
    ['/library/:slug', 'guide', { nav: 'library' }],
    ['/settings', 'settings', {}],
    ['/vault', 'vault', {}],
    ['/community', 'community', {}],
    ['/admin', 'admin', { admin: true }],
  ].map(([p, view, opts]) => ({ re: new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), path: p, view, ...opts }));

  // The current route is kept in memory, and mirrored into the hash when the browser allows it.
  // That way navigation still works in a frame that rewrites or ignores #/paths.
  let current = location.hash.slice(1) || '/';
  const parse = () => {
    const [path, qs] = current.split('?');
    return { path: path.replace(/\/+$/, '') || '/', params: new URLSearchParams(qs || '') };
  };
  SH.go = (path) => {
    if (path === current) return;
    current = path;
    try { location.hash = '#' + path; } catch (_) { /* hash is a nicety, not required */ }
    render();
  };
  SH.here = () => current;
  SH.refresh = () => render();
  // Swap the current route without a new history entry or a render (used to strip one-time values from the URL).
  SH.replaceRoute = (path) => {
    current = path;
    try { history.replaceState(null, '', '#' + path); } catch (_) { /* ignore */ }
  };

  const NAV = [['home', 'Home', 'home'], ['scan', 'Scan', 'scan'], ['golive', 'Go-Live', 'golive'], ['library', 'Library', 'library']];
  let cleanup = null;

  const quickBtn = html`<button type="button" class="btn quick" data-quick title="Leave right now">${icon('exit')}<span>Quick exit</span></button>`;

  function appShell(route, view, user) {
    const initial = (user.alias[0] || '?').toUpperCase();
    return html`
      <header class="top">
        <a class="brand" href="#/home" aria-label="stupidhoe home">${logo('sm', false)}</a>
        <nav class="mainnav" aria-label="Main">${NAV.map(([id, label]) => html`<a href="#/${id === 'home' ? 'home' : id}" ${route.nav === id ? raw('aria-current="page"') : ''}>${label}</a>`)}</nav>
        <div class="top-actions">
          ${quickBtn}
          <div class="acct">
            <button type="button" class="avatar" id="acct-btn" aria-haspopup="true" aria-expanded="false" aria-controls="acct-menu" aria-label="Account menu">${initial}</button>
            <div class="menu" id="acct-menu" hidden>
              <p class="menu-who">Signed in as <strong>${user.alias}</strong></p>
              <a href="#/settings">Settings</a>
              <a href="#/vault">Vault <span class="tag">Soon</span></a>
              <a href="#/community">Community <span class="tag">Soon</span></a>
              ${user.role === 'admin' ? html`<a href="#/admin">Admin</a>` : ''}
              <button type="button" data-signout>Sign out</button>
            </div>
          </div>
        </div>
      </header>
      <main id="main" tabindex="-1" class="wrap">${view.html}</main>
      <nav class="tabs" aria-label="Main">${NAV.map(([id, label, ic]) => html`<a href="#/${id}" ${route.nav === id ? raw('aria-current="page"') : ''}>${icon(ic)}<span>${label}</span></a>`)}</nav>`;
  }
  function bareShell(route, view) {
    return html`
      <header class="top top-bare">
        ${route.path === '/' ? '' : html`<a class="brand" href="#/">${logo('sm', false)}</a>`}
        <span class="grow"></span>
        ${quickBtn}
      </header>
      <main id="main" tabindex="-1" class="wrap wrap-bare">${view.html}</main>`;
  }

  function render() {
    if (cleanup) { try { cleanup(); } catch (_) { /* ignore */ } cleanup = null; }
    const { path, params } = parse();
    let route = routes.find((r) => r.re.test(path));
    if (!route) { SH.go('/'); return; }
    const user = SH.user();
    if (!route.open && !user) { SH.flash = SH.flash || null; SH.go('/enter'); return; }
    if (route.open && user && (path === '/' || path === '/enter')) { SH.go('/home'); return; }
    if (route.admin && !(user && user.role === 'admin')) route = routes.find((r) => r.view === 'adminDenied') || { view: 'adminDenied', nav: '', layout: 'app', re: /./, path };
    const groups = (path.match(route.re) || {}).groups || {};
    const ctx = { path, params, route, user, slug: groups.slug };
    const view = SH.views[route.view](ctx);
    if (!view) return; // the view redirected
    const app = $('#app');
    const shell = route.open ? bareShell(route, view) : appShell(route, view, user);
    app.innerHTML = shell.toString();
    app.dataset.screen = route.view;
    pageTitle = view.title || '';
    applyDiscreet();
    SH.applyDyn(app);
    bindShell(app);
    window.scrollTo(0, 0);
    const main = $('#main');
    if (main && route.view !== 'gate') main.focus({ preventScroll: true });
    if (view.mount) { const c = view.mount(main, ctx); if (typeof c === 'function') cleanup = c; }
  }
  SH.render = render;

  function bindShell(app) {
    $$('[data-quick]', app).forEach((b) => b.addEventListener('click', SH.quickExit));
    const btn = $('#acct-btn', app), menu = $('#acct-menu', app);
    if (btn && menu) {
      const setOpen = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
      btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(menu.hidden); });
      menu.addEventListener('click', (e) => { if (e.target.closest('a,button')) setOpen(false); });
      menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget) && e.relatedTarget !== btn) setOpen(false); });
      document.addEventListener('click', function off(e) {
        if (!document.contains(btn)) { document.removeEventListener('click', off); return; }
        if (!menu.contains(e.target)) setOpen(false);
      });
      $('[data-signout]', menu).addEventListener('click', () => SH.signOut());
    }
  }

  SH.start = () => {
    applyDiscreet();
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1) || '/'; if (h !== current && h.startsWith('/')) { current = h; render(); } });
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); SH.go(a.getAttribute('href').slice(1));
    });
    window.addEventListener('storage', (e) => { if (e.key === PREFS_KEY) { SH.prefs = Object.assign({}, DEFAULT_PREFS, read(LS, PREFS_KEY) || {}); applyDiscreet(); } });
    armIdle();
    render();
  };
})();
