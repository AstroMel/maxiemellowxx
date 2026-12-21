/* Screens that were blank in the wireframes: vault, community, admin. */
(function () {
  'use strict';
  const SH = window.SH;
  const { html, raw, $, $$, icon } = SH;

  const head = (title, sub, aside) => html`<div class="page-head"><div><h1>${title}</h1>${sub ? html`<p class="sub">${sub}</p>` : ''}</div>${aside || ''}</div>`;
  const preview = (what) => html`<p class="banner soon">${icon('clock')}<span><strong>Preview.</strong> ${what} opens in phase 2. Nothing you see or do here is saved.</span></p>`;

  /* ------------------------------------------------------------------ vault */
  const VAULT = [
    { cat: 'Cleaned media', name: 'Cleaned photo set, week 50', added: 'Dec 14', size: '4.1 MB', ic: 'scan' },
    { cat: 'Contracts', name: 'Studio agreement, signed copy', added: 'Dec 9', size: '312 KB', ic: 'file' },
    { cat: 'Evidence', name: 'Screenshots of the messages', added: 'Dec 2', size: '1.8 MB', ic: 'flag' },
    { cat: 'Evidence', name: 'Notes on the night in November', added: 'Nov 30', size: '6 KB', ic: 'file' },
  ];
  const VAULT_CATS = ['All', 'Cleaned media', 'Contracts', 'Evidence'];

  SH.views.vault = () => ({
    title: 'Vault',
    html: html`
      ${head('Vault', 'A locked place for the things you need to keep and can’t leave in your camera roll.')}
      ${preview('The vault')}
      <div data-vault></div>`,
    mount(root) {
      const box = $('[data-vault]', root);
      let cat = 'All';
      const locked = () => {
        box.innerHTML = html`
          <section class="lockcard">
            <span class="lock-ic">${icon('lock')}</span>
            <h2>Your vault is locked</h2>
            <p>Open it with your passkey. Files are encrypted on your device before they’re stored, so nobody else can open them, including us.</p>
            <button type="button" class="btn primary" data-unlock>Unlock with passkey</button>
          </section>`.toString();
        $('[data-unlock]', box).addEventListener('click', unlocked);
        $('[data-unlock]', box).focus();
      };
      const unlocked = () => {
        const list = VAULT.filter((v) => cat === 'All' || v.cat === cat);
        box.innerHTML = html`
          <div class="vault-bar">
            <div class="chips" role="group" aria-label="Folders">${VAULT_CATS.map((c) => html`<button type="button" class="chip" aria-pressed="${c === cat}" data-cat="${c}">${c}</button>`)}</div>
            <button type="button" class="btn primary" data-add>${icon('plus')}<span>Add to vault</span></button>
          </div>
          <ul class="vault-list">${list.map((v) => html`<li><span class="v-ic">${icon(v.ic)}</span><span class="v-name"><span class="v-t">${v.name}</span><span class="v-m">${v.cat}, added ${v.added}</span></span><span class="v-size">${v.size}</span><button type="button" class="btn ghost sm" data-open>Open</button></li>`)}</ul>
          <div class="vault-foot"><p class="muted">12.1 MB used of 500 MB</p><button type="button" class="link" data-lock>Lock vault</button></div>`.toString();
        $$('.chip', box).forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; unlocked(); $('.chip[aria-pressed=true]', box).focus(); }));
        $('[data-add]', box).addEventListener('click', () => SH.toast('The vault isn’t open yet.'));
        $$('[data-open]', box).forEach((b) => b.addEventListener('click', () => SH.toast('The vault isn’t open yet.')));
        $('[data-lock]', box).addEventListener('click', () => { cat = 'All'; locked(); });
      };
      locked();
    },
  });

  /* -------------------------------------------------------------- community */
  const ROOMS = ['All rooms', 'Safety', 'Clients', 'Money', 'Platforms', 'Rest'];
  const THREADS = [
    { room: 'Safety', t: 'Anyone else seeing the same fake “verification” DMs?', by: 'velvet.fox', replies: 14, ago: '12 min ago', snip: 'Third one this week. Same wording each time, asks for a selfie with a date on paper.' },
    { room: 'Clients', t: 'How do you say no to a regular who keeps pushing?', by: 'nightjar', replies: 31, ago: '1 hour ago', snip: 'Nothing dramatic, just tired of explaining the same boundary every month.' },
    { room: 'Platforms', t: 'Payout hold after changing my display name', by: 'quiet.orchid', replies: 6, ago: '3 hours ago', snip: 'Support says it’s a routine review. Has anyone been through it, and how long did it take?' },
    { room: 'Rest', t: 'What are you doing on your day off this week?', by: 'marlow', replies: 22, ago: 'Yesterday', snip: 'I’m going to do absolutely nothing and I want company in that.' },
    { room: 'Money', t: 'Tax season: what do you wish you’d kept records of?', by: 'saltwater', replies: 18, ago: 'Yesterday', snip: 'Starting a simple routine for the new year and want to avoid my usual panic in April.' },
  ];

  SH.views.community = () => ({
    title: 'Community',
    html: html`
      ${head('Community', 'Members only, aliases only. Nobody here knows who anybody is.')}
      ${preview('Community')}
      <div class="comm">
        <nav class="rooms" aria-label="Rooms"><ul>${ROOMS.map((r, i) => html`<li><button type="button" data-room="${r}" aria-pressed="${i === 0}">${r}</button></li>`)}</ul></nav>
        <div class="comm-main">
          <p class="rules">${icon('shield')}<span>No real names, no places, no faces. Posts that name someone or somewhere are removed.</span></p>
          <button type="button" class="composer" data-compose><span>Start a thread</span><span class="btn primary sm" aria-hidden="true">Post</span></button>
          <ul class="threads" data-threads></ul>
        </div>
      </div>`,
    mount(root) {
      const list = $('[data-threads]', root);
      let room = 'All rooms';
      const draw = () => {
        const items = THREADS.filter((t) => room === 'All rooms' || t.room === room);
        list.innerHTML = (items.length ? items.map((t) => html`<li class="thread"><div><p class="th-room">${t.room}</p><p class="th-t">${t.t}</p><p class="th-s">${t.snip}</p><p class="th-m"><span>${t.by}</span><span>${t.replies} replies</span><span>${t.ago}</span></p></div><button type="button" class="btn ghost sm" data-report aria-label="Report: ${t.t}">${icon('flag')}<span>Report</span></button></li>`)
          : [html`<li class="empty">No threads in ${room} yet. Be the first.</li>`]).join('');
        $$('[data-report]', list).forEach((b) => b.addEventListener('click', () => SH.toast('Community isn’t open yet, so there’s nothing to report.')));
      };
      $$('[data-room]', root).forEach((b) => b.addEventListener('click', () => { room = b.dataset.room; $$('[data-room]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); }));
      $('[data-compose]', root).addEventListener('click', () => SH.toast('Community isn’t open yet.'));
      draw();
    },
  });

  /* ------------------------------------------------------------------ admin */
  const rel = (t) => {
    const d = Math.round((t - Date.now()) / 864e5);
    if (d === 0) return 'today';
    return d > 0 ? `in ${d} ${d === 1 ? 'day' : 'days'}` : `${-d} ${-d === 1 ? 'day' : 'days'} ago`;
  };
  const status = (i) => (i.status === 'unused' && i.expires < Date.now() ? 'expired' : i.status);

  SH.views.adminDenied = () => ({
    title: 'Admins only',
    html: html`${head('Admins only', 'This part of the site is for the people who run it.')}<a class="btn primary" href="#/home">Back to home</a>`,
  });

  SH.views.admin = () => {
    const u = SH.user();
    return {
      title: 'Admin',
      html: html`
        ${head('Admin', 'Invites and moderation. You see aliases only, never anything else.')}
        <div class="tabs-h" role="tablist" aria-label="Admin sections">
          <button type="button" role="tab" id="t-inv" aria-selected="true" aria-controls="p-inv" data-tab="inv">Invites</button>
          <button type="button" role="tab" id="t-rep" aria-selected="false" aria-controls="p-rep" data-tab="rep" tabindex="-1">Reports <span class="count-b" data-rc></span></button>
        </div>
        <section id="p-inv" role="tabpanel" aria-labelledby="t-inv" data-panel="inv">
          <form class="make" novalidate>
            <h2>Make an invite</h2>
            <div class="make-f">
              <div class="field"><label for="i-exp">Works for</label><select id="i-exp"><option value="1">24 hours</option><option value="7" selected>7 days</option><option value="30">30 days</option></select></div>
              <div class="field grow"><label for="i-note">Private note</label><input id="i-note" maxlength="60" autocomplete="off" placeholder="Only you see this. No real names."></div>
              <button class="btn primary" type="submit">Create invite</button>
            </div>
            <p class="muted">Each code works once.</p>
            <div class="fresh" data-fresh hidden></div>
          </form>
          <div data-invites></div>
        </section>
        <section id="p-rep" role="tabpanel" aria-labelledby="t-rep" data-panel="rep" hidden><div data-reports></div></section>`,
      mount(root) {
        const link = (code) => location.href.split('#')[0] + '#/invite?c=' + encodeURIComponent(code);
        const drawInvites = () => {
          const list = u.invites.slice().sort((a, b) => b.created - a.created);
          $('[data-invites]', root).innerHTML = (list.length ? html`
            <table class="inv-table">
              <thead><tr><th scope="col">Code</th><th scope="col">Note</th><th scope="col">Expires</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
              <tbody>${list.map((i) => { const s = status(i); return html`<tr>
                <td class="c-code">${i.code}</td>
                <td class="c-note">${i.note || html`<span class="muted">No note</span>`}</td>
                <td class="c-exp">${s === 'unused' ? rel(i.expires) : s === 'expired' ? 'Expired ' + rel(i.expires) : ''}</td>
                <td><span class="pill pill-${s}">${s === 'redeemed' ? 'Used by ' + i.by : s === 'unused' ? 'Unused' : s === 'revoked' ? 'Cancelled' : 'Expired'}</span></td>
                <td class="c-act">${s === 'unused' ? html`<button type="button" class="btn ghost sm" data-copy="${i.code}">Copy link</button><button type="button" class="btn ghost sm warn" data-revoke="${i.code}">Cancel</button>` : ''}</td></tr>`; })}</tbody>
            </table>` : html`<p class="empty-box">No invites yet. Make one above.</p>`).toString();
          $$('[data-copy]', root).forEach((b) => b.addEventListener('click', async () => SH.toast((await SH.copy(link(b.dataset.copy))) ? 'Invite link copied.' : 'Couldn’t copy. Select it by hand.')));
          $$('[data-revoke]', root).forEach((b) => b.addEventListener('click', () => {
            SH.dialog({
              title: 'Cancel this invite?', body: html`<p>The code <strong>${b.dataset.revoke}</strong> will stop working straight away.</p>`,
              actions: [{ label: 'Keep it', kind: 'outline' }, { label: 'Cancel invite', kind: 'danger', onClick: (close) => { u.invites.find((i) => i.code === b.dataset.revoke).status = 'revoked'; SH.save(); close(); drawInvites(); SH.toast('Invite cancelled.'); } }],
            });
          }));
        };

        $('.make', root).addEventListener('submit', (e) => {
          e.preventDefault();
          const days = +$('#i-exp', root).value, note = $('#i-note', root).value.trim();
          const code = SH.randomCode(3, 4);
          u.invites.push({ code, note, created: Date.now(), expires: Date.now() + days * 864e5, status: 'unused' });
          SH.save();
          const f = $('[data-fresh]', root);
          f.hidden = false;
          f.innerHTML = html`<p class="fresh-t">${icon('check')}<span>Invite created</span></p><p class="code-box sm">${code}</p><div class="row"><button type="button" class="btn outline sm" data-fc="${code}">Copy link</button><button type="button" class="btn outline sm" data-fcode="${code}">Copy code only</button></div>`.toString();
          $('[data-fc]', f).addEventListener('click', async () => SH.toast((await SH.copy(link(code))) ? 'Invite link copied.' : 'Couldn’t copy.'));
          $('[data-fcode]', f).addEventListener('click', async () => SH.toast((await SH.copy(code)) ? 'Code copied.' : 'Couldn’t copy.'));
          $('#i-note', root).value = '';
          drawInvites();
        });

        const drawReports = () => {
          const reps = u.reports;
          const rc = $('[data-rc]', root); rc.textContent = reps.length ? reps.length : ''; rc.hidden = !reps.length;
          $('[data-reports]', root).innerHTML = (reps.length ? html`<ul class="reports">${reps.map((r) => html`<li class="report">
            <div><p class="rp-h">${r.reason}</p><p class="rp-q">“${r.excerpt}”</p><p class="rp-m"><span>${r.room} room</span><span>Reported by ${r.by}</span><span>${SH.fmtAgo(r.t)}</span></p></div>
            <div class="rp-a"><button type="button" class="btn danger sm" data-remove="${r.id}">Remove post</button><button type="button" class="btn outline sm" data-dismiss="${r.id}">Dismiss</button></div></li>`)}</ul>`
            : html`<div class="empty-box"><p>No reports.</p><p class="muted">Reports from Community show up here once it opens.</p></div>`).toString();
          const act = (attr, msg) => $$(`[${attr}]`, root).forEach((b) => b.addEventListener('click', () => { u.reports = u.reports.filter((r) => r.id !== b.getAttribute(attr)); SH.save(); drawReports(); SH.toast(msg); }));
          act('data-remove', 'Post removed.'); act('data-dismiss', 'Report dismissed.');
        };

        const tabs = $$('[data-tab]', root);
        const select = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $(`[data-panel=${x.dataset.tab}]`, root).hidden = !on; });
        tabs.forEach((t, i) => {
          t.addEventListener('click', () => select(t));
          t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; select(n); n.focus(); } });
        });
        drawInvites(); drawReports();
      },
    };
  };
})();
