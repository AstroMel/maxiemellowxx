/* Signed-in screens: home, scan, scan result, go-live, library, settings. */
(function () {
  'use strict';
  const SH = window.SH;
  const { html, raw, $, $$, icon } = SH;

  /* ------------------------------------------------------------------ guides */
  const GUIDES = [
    { slug: 'strip-photo-metadata', cat: 'Privacy', title: 'Strip photo metadata', blurb: 'Photos carry your location and phone model. Remove both before you post.', mins: 3, cta: { href: '#/scan', label: 'Run a scan' },
      body: [
        { p: 'Every photo and video your phone takes can carry hidden details: where you were standing, which phone you used and the exact time. Anyone who downloads the original file can read them.' },
        { h: 'What gets embedded' },
        { ul: ['GPS location, often accurate to a few metres', 'Phone make and model', 'The date and time you took it', 'Sometimes the app you edited it in'] },
        { h: 'Remove it before you post' },
        { ul: ['Run the file through Shield Scan. It shows what’s inside and gives you a clean copy.', 'Post the clean copy, never the original.', 'Turn off location tags in your camera settings so new photos start clean.', 'Scan screenshots too. They carry less, but not nothing.'] },
        { h: 'What a clean copy does not fix' },
        { p: 'Metadata is one way a photo gives you away. A street sign in a window, a parcel label or a reflection in a mirror show up in the picture itself. Look at the whole frame before you post.' },
      ] },
    { slug: 'if-police-contact-you', cat: 'Your rights', title: 'If police contact you', blurb: 'What to say, what to ask for and who to call.', mins: 5, outline: true,
      body: [
        { h: 'What this guide will cover' },
        { ul: ['Whether you have to answer questions', 'Asking for a lawyer', 'What officers can and can’t search', 'What to write down afterwards', 'Legal and support contacts for where you live'] },
      ] },
    { slug: 'keep-your-persona-separate', cat: 'Privacy', v: 2, title: 'Keep your persona separate', blurb: 'Work name, work phone, work everything. Keep it all apart from your own life.', mins: 4,
      body: [
        { p: 'Your persona is protected by distance. The fewer things that connect it to your legal name, the harder it is for anyone to link them.' },
        { h: 'Keep these apart' },
        { ul: ['A separate email address and phone number for work', 'A name and username you don’t use anywhere else', 'A browser profile for work, with no personal logins in it', 'Different photos, different backgrounds, different crops'] },
        { h: 'Watch what you let slip' },
        { ul: ['Local weather, local events and nearby shops narrow down where you are', 'Friends who tag you or know both names', 'Contact syncing, which can suggest your work account to people in your phone'] },
        { h: 'When you slip' },
        { p: 'It happens. Note what was shared and for how long, remove it, and tell a trusted member if it could point back to you.' },
      ] },
    { slug: 'contracts-and-ndas', cat: 'Business', title: 'Contracts and NDAs', blurb: 'What to read twice before you sign anything.', mins: 6, outline: true,
      body: [
        { h: 'What this guide will cover' },
        { ul: ['What to check before you sign', 'Clauses worth a second look', 'How NDAs work and what they can’t stop', 'When to ask for a lawyer’s review'] },
      ] },
    { slug: 'set-up-a-panic-scene', cat: 'Streaming', title: 'Set up a panic scene', blurb: 'One key that blanks your screen and mutes your mic.', mins: 4,
      body: [
        { p: 'If someone walks in, a delivery turns up or something on screen goes wrong, you need one move that cuts the picture and the sound. Set it up before you need it.' },
        { h: 'Build it' },
        { ul: ['In your streaming software, make a new scene. Call it Panic.', 'Add one source: a solid black colour that fills the canvas.', 'Mute your microphone in that scene, or add a mute rule for it.', 'Give the scene a hotkey you can hit without looking.'] },
        { h: 'Test it' },
        { ul: ['Go to your test stream or a private preview and switch to the scene.', 'Check the picture is black and nothing plays through your speakers or mic.', 'Practise switching back, too. Do it a few times until it’s automatic.'] },
      ] },
    { slug: 'sweep-your-room', cat: 'Streaming', v: 2, title: 'Sweep your room', blurb: 'The quick walk-round that catches what a camera will see.', mins: 3,
      body: [
        { p: 'Cameras see more than you do. Do this walk-round before every stream, from the camera’s point of view.' },
        { h: 'Look for' },
        { ul: ['Mail, parcels and packaging with an address or name on them', 'Windows: street signs, landmarks, a view only your building has', 'Mirrors and shiny things that show what’s behind the camera', 'Screens, including a second monitor and your phone', 'Photos, certificates, uniforms and anything with a logo'] },
        { h: 'Then' },
        { ul: ['Take one test photo from the camera’s position and look at it full size.', 'Run it through Shield Scan to catch what the file itself gives away.'] },
      ] },
  ];
  SH.guides = GUIDES;

  const pageHead = (title, sub, aside) => html`<div class="page-head"><div><h1>${title}</h1>${sub ? html`<p class="sub">${sub}</p>` : ''}</div>${aside || ''}</div>`;

  /* -------------------------------------------------------------------- home */
  SH.views.home = () => {
    const u = SH.user(), s = SH.shield();
    const n = s.left.length;
    const recent = u.scans.slice().sort((a, b) => b.t - a.t).slice(0, 4);
    const verdictCell = (r) => r.verdict === 'block'
      ? html`<span class="v v-block">BLOCK, ${r.leaks} ${r.leaks === 1 ? 'leak' : 'leaks'}</span>`
      : r.verdict === 'pass' ? html`<span class="v v-pass">PASS</span>` : html`<span class="v v-partial">PARTIAL</span>`;
    const nav = [
      ['#/scan', 'scan', 'Shield Scan', 'Clean a photo or clip'],
      ['#/golive', 'golive', 'Go-Live Check', 'Before every stream'],
      ['#/library', 'library', 'Library', 'Guides and templates'],
    ];
    return {
      title: 'Home',
      html: html`
        ${pageHead('Hi, ' + u.alias, n ? `Your shield is at ${s.pct}%. ${SH.numWord(n)} ${n === 1 ? 'thing' : 'things'} left.` : `Your shield is at ${s.pct}%. Nothing left to do.`)}
        <div class="home">
          <section class="shield" aria-labelledby="sh-t">
            <div class="ring-wrap">
              ${SH.ring(s.pct)}
              <p class="ring-c"><span class="pct">${s.pct}%</span><span class="lbl" id="sh-t">Shield status</span></p>
            </div>
            <ul class="tasks">${s.items.map((i) => html`<li class="${i.done ? 'done' : ''}"><span class="tick" aria-hidden="true">${i.done ? icon('check') : ''}</span><span>${i.label}<span class="sr-only">${i.done ? ', done' : ', not done'}</span></span></li>`)}</ul>
          </section>

          <section class="next" aria-labelledby="nx-t">
            <h2 id="nx-t">Next safety task</h2>
            ${s.next ? html`
              <p class="next-t">${s.next.title}</p>
              <p class="next-d">${s.next.desc}</p>
              <div class="next-f"><a class="btn primary" href="${s.next.href}">Start</a><span class="muted">${s.next.time}</span></div>`
            : html`
              <p class="next-t">You’re all set.</p>
              <p class="next-d">Every safety task is done. Scan new files before they go anywhere, and run Go-Live before each stream.</p>
              <div class="next-f"><a class="btn primary" href="#/scan">Run a scan</a></div>`}
          </section>

          <nav class="tri" aria-label="Tools">${nav.map(([href, ic, t, d]) => html`<a class="tool" href="${href}"><span class="tool-ic">${icon(ic)}</span><span class="tool-t">${t}</span><span class="tool-d">${d}</span>${icon('chevron', 'tool-go')}</a>`)}</nav>

          <section class="recent" aria-labelledby="rc-t">
            <h2 id="rc-t">Recent scans</h2>
            ${recent.length ? html`<ul class="rows">${recent.map((r) => html`<li><span class="d">${SH.fmtDate(r.t)}</span><span class="k">${r.kind}</span>${verdictCell(r)}</li>`)}</ul>`
              : html`<p class="empty">No scans yet. Run one and the result shows up here.</p>`}
            <p class="fine-l">Only the result of each scan is saved here. The files themselves are deleted.</p>
          </section>

          <section class="badges" aria-labelledby="bd-t">
            <h2 id="bd-t">Badges</h2>
            <div class="coins" role="img" aria-label="${u.demo ? '3 of 5 badges earned' : 'No badges earned yet'}">${[0, 1, 2, 3, 4].map((i) => (u.demo && i < 3 ? html`<span class="slot got">${SH.coin()}</span>` : html`<span class="slot"></span>`))}</div>
            <p class="muted">Badges are coming. You’ll earn them for safe habits.</p>
          </section>
        </div>

        <section class="from-lib" aria-labelledby="fl-t">
          <h2 id="fl-t">From the library</h2>
          <div class="mini-grid">${SH.guides.slice(0, 3).map((g) => html`<a class="mini" href="#/library/${g.slug}"><span class="mini-t">${g.title}</span><span class="mini-d">${g.blurb}</span></a>`)}</div>
        </section>`,
      mount: (root) => { SH.mountRing(root); },
    };
  };

  /* -------------------------------------------------------------------- scan */
  const CHECK_ROWS = [
    ['Metadata', 'GPS, device, time'], ['The frame', 'mirrors, mail, screens'], ['The audio', 'names, places'], ['Verdict', 'PASS or BLOCK'],
  ];
  const OK_TYPES = /^(image\/(jpeg|png|webp)|video\/(mp4|quicktime|webm))$/;

  SH.views.scan = () => ({
    title: 'Shield Scan',
    html: html`
      ${pageHead('Shield Scan', 'Clean a photo or clip before you post it anywhere.')}
      <div class="scan-grid">
        <div class="drop" data-drop>
          <input class="offscreen" type="file" id="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" tabindex="-1">
          <div class="drop-empty" data-empty>
            <span class="drop-ic">${icon('upload')}</span>
            <p class="drop-t">Drop a photo or video</p>
            <p class="drop-s">or <button type="button" class="link" data-browse>browse your files</button></p>
          </div>
          <div class="drop-picked" data-picked hidden>
            <div class="thumb" data-thumb></div>
            <p class="drop-t" data-name></p>
            <p class="muted" data-meta></p>
            <button type="button" class="link" data-browse>Choose a different file</button>
          </div>
        </div>
        <section class="checks" aria-labelledby="wc-t">
          <h2 id="wc-t">What we check</h2>
          <ol class="check-list">${CHECK_ROWS.map(([t, d], i) => html`<li data-step="${i}" data-state="idle"><span class="n"><span class="num">${i + 1}</span><span class="spin"></span>${icon('check', 'ok-ic')}<span class="dash"></span></span><span class="txt"><span class="t">${t}</span><span class="d">${d}</span></span></li>`)}</ol>
        </section>
      </div>
      <p class="banner">Files are cleaned, then deleted. Nothing is kept on our side.</p>
      <p class="err" id="scan-err" role="alert" hidden></p>
      <div class="actions">
        <button type="button" class="btn primary" data-start>Start scan</button>
        <a class="link" href="#/scan/result?sample=1">See a sample result</a>
      </div>
      <p class="sr-only" aria-live="polite" data-live></p>`,
    mount(root) {
      const drop = $('[data-drop]', root), input = $('#file', root), err = $('#scan-err', root), live = $('[data-live]', root);
      let file = null, thumbUrl = null, busy = false;
      const showErr = (m) => { err.textContent = m; err.hidden = !m; };

      const pick = (f) => {
        showErr('');
        if (!f) return;
        if (/heic|heif/i.test(f.type + f.name)) return showErr('HEIC photos can’t be read yet. In your camera settings choose “Most Compatible”, or convert the photo to JPEG, then try again.');
        if (!OK_TYPES.test(f.type)) return showErr('We can scan JPEG, PNG and WebP photos, and MP4, MOV and WebM videos.');
        file = f;
        if (thumbUrl) URL.revokeObjectURL(thumbUrl);
        thumbUrl = URL.createObjectURL(f);
        $('[data-empty]', root).hidden = true; $('[data-picked]', root).hidden = false;
        $('[data-thumb]', root).innerHTML = (f.type.startsWith('image/') ? html`<img src="${thumbUrl}" alt="Preview of your file">` : html`<div class="thumb-vid">${icon('play')}</div>`).toString();
        $('[data-name]', root).textContent = f.name;
        $('[data-meta]', root).textContent = SH.fmtBytes(f.size) + (f.type.startsWith('video/') ? ', video' : ', photo');
        drop.classList.add('has-file');
      };
      $$('[data-browse]', root).forEach((b) => b.addEventListener('click', () => input.click()));
      root.addEventListener('click', (e) => { if (e.target.matches('[data-browse]')) input.click(); });
      input.addEventListener('change', () => pick(input.files[0]));
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', (e) => pick(e.dataTransfer.files[0]));

      const setStep = (i, state) => {
        const li = $(`[data-step="${i}"]`, root); li.dataset.state = state;
        const d = $('.d', li);
        if (!d.dataset.orig) d.dataset.orig = d.textContent;
        d.textContent = state === 'skipped' ? 'Not connected yet' : d.dataset.orig;
        live.textContent = `${$('.t', li).textContent}: ${state === 'run' ? 'checking' : state === 'skipped' ? 'not connected yet' : 'done'}`;
      };

      $('[data-start]', root).addEventListener('click', async (e) => {
        if (busy) return;
        if (!file) { showErr('Choose a photo or video first.'); $('[data-browse]', root).focus(); return; }
        showErr(''); busy = true;
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Scanning…';
        if (SH.engine.last && SH.engine.last.url) URL.revokeObjectURL(SH.engine.last.url);
        const r = await SH.engine.scan(file, setStep);
        SH.engine.last = r;
        const u = SH.user();
        u.scans.unshift({ id: r.id, t: r.t, kind: r.kind, verdict: r.verdict, leaks: r.leaks });
        u.scans = u.scans.slice(0, 20);
        SH.save();
        setTimeout(() => SH.go('/scan/result'), SH.reduceMotion() ? 0 : 450);
      });
      return () => { if (thumbUrl) URL.revokeObjectURL(thumbUrl); };
    },
  });

  /* ------------------------------------------------------------ scan result */
  SH.views.result = (ctx) => {
    const r = ctx.params.get('sample') ? SH.engine.sample() : SH.engine.last;
    if (!r) { SH.go('/scan'); return null; }
    const n = r.leaks;
    const head = {
      block: ['BLOCK', `${n} ${n === 1 ? 'leak' : 'leaks'} found.`, 'Fix these before you post.'],
      pass: ['PASS', 'No leaks found.', 'Safe to post.'],
      partial: ['PARTIAL', r.meta && r.meta.found.length ? 'Metadata stripped.' : 'No metadata leaks found.', 'Frame and audio checks aren’t connected yet, so this isn’t a PASS. Look at the frame and listen to the audio yourself before you post.'],
    }[r.verdict];
    const hasMedia = r.sample || r.isVideo;
    const found = r.meta && r.meta.found.length ? r.meta.found.join(', ') : '';
    const download = !!r.clean || r.sample;
    const ranRows = [['Metadata', r.ran.metadata], ['The frame', r.ran.frame], ['The audio', r.ran.audio]];

    return {
      title: 'Scan result',
      html: html`
        <a class="back" href="#/scan">${icon('back')}<span>Scan</span></a>
        <div class="result">
          <section class="verdict v-${r.verdict}" aria-labelledby="vd-t">
            <p class="vd-word" id="vd-t">${head[0]}</p>
            <div><p class="vd-h">${head[1]}</p><p class="vd-s">${head[2]}</p></div>
          </section>

          <section class="preview" aria-label="Preview">
            ${r.sample ? html`<div class="sample-frame" role="img" aria-label="Sample clip"><span>Sample clip</span><span class="sample-time" data-time>0:00</span></div>`
              : r.isVideo ? html`<video class="media" src="${r.url}" controls playsinline preload="metadata"></video>`
              : html`<img class="media" src="${r.url}" alt="The file you scanned, shown only on this screen">`}
            ${hasMedia ? html`<div class="timeline" data-timeline><span class="playhead" data-playhead></span>${r.findings.filter((f) => f.time != null).map((f) => html`<button type="button" class="mark" data-t="${f.time}" data-p="${r.duration ? (f.time / r.duration) * 100 : 0}" aria-label="Jump to ${SH.fmtTime(f.time)}"></button>`)}</div>` : ''}
          </section>

          <section class="found" aria-labelledby="fd-t">
            <h2 class="sr-only" id="fd-t">What we found</h2>
            ${r.findings.length ? html`
              <table class="findings">
                <thead><tr><th scope="col">Time</th><th scope="col">What we found</th><th scope="col">Fix</th></tr></thead>
                <tbody>${r.findings.map((f) => html`<tr>
                  <td class="c-time">${f.time != null && hasMedia ? html`<button type="button" class="stamp" data-t="${f.time}">${SH.fmtTime(f.time)}</button>` : f.time != null ? SH.fmtTime(f.time) : 'file'}</td>
                  <td class="c-what">${f.text}</td>
                  <td class="c-fix ${f.tone}">${f.tone === 'ok' ? icon('check') : ''}<span>${f.fix}</span></td></tr>`)}</tbody>
              </table>` : html`<p class="empty">Nothing found in the parts we could check.</p>`}
            ${ranRows.every((x) => x[1]) ? '' : html`<ul class="ran">${ranRows.map(([t, ok]) => html`<li class="${ok ? 'ok' : 'no'}"><span>${t}</span><span>${ok ? 'Checked' : 'Not checked. Not connected yet.'}</span></li>`)}</ul>`}
          </section>

          <section class="meta-card" aria-labelledby="mt-t">
            <h2 id="mt-t">Metadata</h2>
            ${found
              ? html`<p><span class="b-a">Before: ${found}</span> <span class="b-b">${r.clean || r.sample ? 'After: clean' : 'After: not cleaned'}</span></p>${!r.clean && !r.sample ? html`<p class="muted">${r.isVideo ? 'Videos can’t be cleaned in your browser yet. Turn off location tags in your camera settings, then export the clip again.' : 'We couldn’t build a clean copy of this file.'}</p>` : ''}`
              : html`<p>${r.meta && r.meta.readable === false ? 'We couldn’t read this file’s metadata.' : 'Nothing to strip. This file had no readable metadata.'}</p>`}
            ${r.clean || r.sample ? icon('check', 'meta-ok') : ''}
          </section>

          <div class="actions result-actions">
            ${download ? html`<button type="button" class="btn primary" data-download>${icon('download')}<span>Download clean copy</span></button><a class="btn outline" href="#/scan">Scan again</a>` : html`<a class="btn primary" href="#/scan">Scan again</a>`}
          </div>
        </div>`,
      mount(root) {
        const video = $('video.media', root), playhead = $('[data-playhead]', root), time = $('[data-time]', root);
        const place = (t) => { const d = r.duration || (video && video.duration) || 0; if (d && playhead) { playhead.dataset.p = (t / d) * 100; SH.applyDyn(playhead.parentNode); } };
        if (video) {
          video.addEventListener('loadedmetadata', () => { r.duration = video.duration; $$('.mark', root).forEach((m) => { m.dataset.p = (+m.dataset.t / video.duration) * 100; }); SH.applyDyn(root); });
          video.addEventListener('timeupdate', () => place(video.currentTime));
        }
        $$('[data-t]', root).forEach((b) => b.addEventListener('click', () => {
          const t = +b.dataset.t;
          if (video) { video.currentTime = t; video.focus(); } else if (time) { time.textContent = SH.fmtTime(t); place(t); }
        }));
        const dl = $('[data-download]', root);
        if (dl) dl.addEventListener('click', () => {
          if (!r.clean) return SH.toast('This is a sample result, so there’s no file to download.');
          SH.saveFile(r.clean.blob, r.clean.name);
        });
      },
    };
  };

  /* ----------------------------------------------------------------- go-live */
  const GL = [
    { id: 'network', t: 'Network', s: 'VPN on, leak test passed', how: ['Turn your VPN on before you open anything else.', 'Run a leak test. The address it shows should not be your home or work network.', 'Test again if your connection drops or you change networks.'] },
    { id: 'device', t: 'Device', s: 'Stream-only browser profile, Do Not Disturb on', how: ['Use a browser profile that is only for streaming. No personal logins, bookmarks or saved passwords.', 'Turn on Do Not Disturb so no private message or name pops up on screen.', 'Close everything you don’t need, especially mail and chat apps.'] },
    { id: 'room', t: 'Room', s: 'Sweep for mail, windows, mirrors, screens', how: ['Look for mail, parcels and anything with your address or name on it.', 'Check windows for street signs, landmarks and views only your building has.', 'Find the mirrors and screens, and what they show.'], guide: 'sweep-your-room' },
    { id: 'panic', t: 'Panic scene', s: 'One button: blank screen + mic off', how: ['In your streaming software, make a scene with only a black source.', 'Mute your mic in that scene and give it a hotkey.', 'Test it before you go live.'], guide: 'set-up-a-panic-scene' },
    { id: 'chat', t: 'Chat filter', s: 'Your private words blocked in chat', how: ['Add words that must never show up in chat to your platform’s blocked-words list: your real name, street, city, workplace.', 'Include nicknames and common misspellings.', 'Send a test message with one of the words to check it’s caught.'] },
  ];

  SH.views.golive = (ctx) => {
    const u = SH.user();
    const open = ctx.params.get('open');
    const count = () => GL.filter((g) => u.golive[g.id]).length;
    return {
      title: 'Go-Live Check',
      html: html`
        ${pageHead('Go-Live Check', null, html`<p class="count" data-count aria-live="polite">${count()} of 5 done</p>`)}
        <div class="glbar" data-bar>${SH.bulbRow(5, count())}</div>
        <ul class="gl">${GL.map((g) => html`
          <li class="gl-row">
            <input class="gl-cb" type="checkbox" id="gl-${g.id}" data-id="${g.id}" ${u.golive[g.id] ? raw('checked') : ''}>
            <label class="gl-l" for="gl-${g.id}"><span class="box">${icon('check')}</span><span class="gl-txt"><span class="gl-t">${g.t}</span><span class="gl-s">${g.s}</span></span></label>
            <details class="gl-how" ${open === g.id ? raw('open') : ''} id="how-${g.id}">
              <summary>How to do this</summary>
              <ul>${g.how.map((h) => html`<li>${h}</li>`)}</ul>
              ${g.guide ? html`<a class="link" href="#/library/${g.guide}">Read the full guide</a>` : ''}
            </details>
          </li>`)}
        </ul>
        <section class="cx" aria-labelledby="cx-t">
          <h2 id="cx-t">Check it against your channel</h2>
          <p class="muted cx-lead">Optional. Connect Twitch or Kick and the site reads your chat filter and stream title for you, so you don’t have to tick them on trust. It is read-only: it can’t chat, post or change anything. The connection ends after an hour, when you disconnect, or when you leave.</p>
          ${SH.connectors.demo() ? html`<p class="cx-demo" role="note">Demo mode: this preview uses sample channel data and makes no network calls.</p>` : ''}
          <div class="field cx-words">
            <label for="cx-pw">Words that must never show up</label>
            <textarea id="cx-pw" rows="3" autocomplete="off" autocapitalize="none" spellcheck="false" data-words>${(u.privateWords || []).join('\n')}</textarea>
            <p class="muted">One per line: your real name, street, city, workplace. These stay on this device. They are never sent to the site’s server, Twitch or Kick.</p>
          </div>
          <div class="cx-cards">${SH.platforms.map((pl) => html`
            <div class="cx-card" data-p="${pl.id}">
              <div class="cx-head"><strong>${pl.name}</strong>${pl.beta ? html`<span class="tag">Beta</span>` : ''}<span class="muted" data-state>Not connected</span></div>
              <div class="cx-acts">
                <button type="button" class="btn outline sm" data-connect>Connect ${pl.name}</button>
                <button type="button" class="btn primary sm" data-run hidden>Check my channel</button>
                <button type="button" class="btn ghost sm" data-disconnect hidden>Disconnect</button>
              </div>
              <div class="cx-out" data-out aria-live="polite"></div>
            </div>`)}
          </div>
          <div class="cx-frame" data-frame hidden></div>
        </section>
        <div class="ready">
          <button type="button" class="btn ready-btn" data-ready aria-disabled="true" aria-describedby="rd-h">Ready to go live</button>
          <span class="muted" id="rd-h" data-hint>Unlocks when all five are done</span>
        </div>`,
      mount(root) {
        const update = () => {
          const n = count(), all = n === 5;
          $('[data-count]', root).textContent = `${n} of 5 done`;
          $('[data-bar]', root).innerHTML = SH.bulbRow(5, n).toString();
          const b = $('[data-ready]', root);
          b.setAttribute('aria-disabled', String(!all)); b.classList.toggle('primary', all);
          $('[data-hint]', root).textContent = all ? 'All five checks are done.' : 'Unlocks when all five are done';
        };
        $$('.gl-cb', root).forEach((cb) => cb.addEventListener('change', () => { u.golive[cb.dataset.id] = cb.checked; SH.save(); update(); }));

        /* ---- Twitch / Kick checks. Private words are compared here and never leave the device. */
        const CU = SH.connectorsUtil, CX = SH.connectors;
        const words = () => CU.parseWords($('[data-words]', root).value);
        $('[data-words]', root).addEventListener('change', () => { u.privateWords = words(); SH.save(); });
        const NOTE = {
          expired: 'The connection ended (they last an hour). Connect again.',
          offline: 'Couldn’t reach the site’s server. Check your connection and try again.',
          platform: 'The platform didn’t answer. Try again in a minute.',
          denied: 'You didn’t allow access, so nothing was connected.',
          state: 'That sign-in link had expired. Connect again.',
          failed: 'Couldn’t finish connecting. Try again.',
          unavailable: 'This connection isn’t switched on yet.',
        };
        const line = (tone, text) => html`<li class="cx-line ${tone}"><span class="cx-mark" aria-hidden="true">${tone === 'ok' ? icon('check') : tone === 'fix' ? '!' : '·'}</span><span>${text}</span></li>`;
        const frame = $('[data-frame]', root);
        let frameUrl = null;
        const closeFrame = () => { if (frameUrl) URL.revokeObjectURL(frameUrl); frameUrl = null; frame.hidden = true; frame.replaceChildren(); };

        const paint = (card, id, connected) => {
          $('[data-connect]', card).hidden = connected;
          $('[data-run]', card).hidden = !connected;
          $('[data-disconnect]', card).hidden = !connected;
          if (!connected) $('[data-state]', card).textContent = 'Not connected';
        };
        const runCheck = async (card, id) => {
          const out = $('[data-out]', card), state = $('[data-state]', card), btn = $('[data-run]', card);
          btn.disabled = true; out.textContent = 'Checking…';
          try {
            const st = await CX.status(id), w = words(), lines = [];
            state.textContent = `Connected as ${st.login}${st.demo ? ' (demo)' : ''}`;
            if (st.blockedTerms === null) lines.push(line('info', 'Chat filter: this platform doesn’t let us read your blocked words, so tick that one yourself.'));
            else if (!w.length) lines.push(line('info', 'Chat filter: add your private words above and we’ll check them against your blocked words.'));
            else {
              const miss = CU.uncovered(w, st.blockedTerms);
              if (miss.length) lines.push(line('fix', html`Chat filter: not blocked yet: <strong>${miss.join(', ')}</strong>. Add them to your blocked words, then check again.`));
              else { lines.push(line('ok', `Chat filter: all ${w.length} of your words are blocked.`)); if (!u.golive.chat) { u.golive.chat = true; SH.save(); $('#gl-chat', root).checked = true; update(); } }
            }
            const lk = CU.leaks(w, st.channel);
            if (lk.length) lines.push(line('fix', html`Stream title, tags or category mention <strong>${lk.join(', ')}</strong>. Change them before you go live.`));
            else lines.push(line('ok', w.length ? 'Stream title, tags and category are clean for your words.' : 'Stream title, tags and category: add your private words above to check them.'));
            if (st.canPreview) {
              lines.push(html`<li class="cx-line info"><span class="cx-mark" aria-hidden="true">·</span><span>You’re live. <button type="button" class="link" data-frame-go>Look at my live frame</button> <span class="muted">(the image passes through the site’s server in memory and is not kept)</span></span></li>`);
            } else lines.push(line('info', st.channel.isLive ? 'Live frame isn’t available on this platform yet.' : 'You’re not live, so there’s no frame to look at yet.'));
            out.innerHTML = `<ul class="cx-list">${lines.map(String).join('')}</ul>`;
            const fg = $('[data-frame-go]', out);
            if (fg) fg.addEventListener('click', () => showFrame(id, fg));
          } catch (e) {
            out.textContent = NOTE[e.code] || NOTE.platform;
            if (e.code === 'expired') paint(card, id, false);
          } finally { btn.disabled = false; }
        };
        const showFrame = async (id, trigger) => {
          trigger.disabled = true;
          try {
            const blob = await CX.preview(id);
            closeFrame(); frameUrl = URL.createObjectURL(blob);
            frame.innerHTML = `<figure><img class="cx-img" src="${frameUrl}" alt="Your current live frame"><figcaption class="muted">Look for mirrors, mail, screens and anything with your name or street. The automatic frame check isn’t connected yet, so a scan of this frame can’t come back as PASS.</figcaption></figure><div class="cx-acts"><button type="button" class="btn primary sm" data-scan-frame>Scan this frame</button><button type="button" class="btn ghost sm" data-close-frame>Close</button></div>`;
            frame.hidden = false;
            $('[data-close-frame]', frame).addEventListener('click', closeFrame);
            $('[data-scan-frame]', frame).addEventListener('click', async (e) => {
              e.currentTarget.disabled = true;
              const file = new File([blob], 'live-frame.jpg', { type: blob.type || 'image/jpeg' });
              if (SH.engine.last && SH.engine.last.url) URL.revokeObjectURL(SH.engine.last.url);
              const r = await SH.engine.scan(file, () => {});
              SH.engine.last = r;
              u.scans.unshift({ id: r.id, t: r.t, kind: r.kind, verdict: r.verdict, leaks: r.leaks }); u.scans = u.scans.slice(0, 20); SH.save();
              closeFrame(); SH.go('/scan/result');
            });
            frame.scrollIntoView({ block: 'center', behavior: SH.reduceMotion() ? 'auto' : 'smooth' });
          } catch (e) { SH.toast(e.code === 'not_live' ? 'You’re not live right now.' : NOTE[e.code] || NOTE.platform); trigger.disabled = false; }
        };
        $$('.cx-card', root).forEach((card) => {
          const id = card.dataset.p;
          paint(card, id, CX.isConnected(id));
          $('[data-connect]', card).addEventListener('click', async () => { await CX.connect(id); paint(card, id, true); runCheck(card, id); });
          $('[data-run]', card).addEventListener('click', () => runCheck(card, id));
          $('[data-disconnect]', card).addEventListener('click', async () => { await CX.disconnect(id); closeFrame(); $('[data-out]', card).textContent = ''; paint(card, id, false); SH.toast('Disconnected from ' + card.querySelector('strong').textContent + '.'); });
          if (CX.isConnected(id)) runCheck(card, id);
        });
        if (CX.lastError) { const msg = NOTE[CX.lastError] || NOTE.failed; CX.lastError = null; SH.toast(msg); }
        $('[data-ready]', root).addEventListener('click', () => {
          if (count() < 5) return;
          SH.dialog({
            title: 'You’re ready to go live',
            body: html`<p>All five checks are done. They stay ticked until you reset them, so run through them again before your next stream.</p>`,
            actions: [
              { label: 'Reset checks', kind: 'outline', onClick: (close) => { GL.forEach((g) => { u.golive[g.id] = false; $('#gl-' + g.id, root).checked = false; }); SH.save(); update(); close(); } },
              { label: 'Done', kind: 'primary' },
            ],
          });
        });
        update();
        if (open && $('#how-' + open, root)) $('#how-' + open, root).scrollIntoView({ block: 'center', behavior: SH.reduceMotion() ? 'auto' : 'smooth' });
        return closeFrame;
      },
    };
  };

  /* ----------------------------------------------------------------- library */
  const CATS = ['Privacy', 'Your rights', 'Business', 'Streaming'];
  const cover = (g) => html`<div class="cover cv-${g.cat.toLowerCase().replace(/\s+/g, '-')} v${g.v || 1}" aria-hidden="true"></div>`;

  SH.views.library = () => ({
    title: 'Library',
    html: html`
      ${pageHead('Library')}
      <div class="lib-bar">
        <div class="search">${icon('search')}<label class="sr-only" for="q">Search guides</label><input id="q" type="search" placeholder="Search guides" autocomplete="off"></div>
        <div class="chips" role="group" aria-label="Topics">${CATS.map((c) => html`<button type="button" class="chip" aria-pressed="false" data-cat="${c}">${c}</button>`)}</div>
      </div>
      <div class="guides" data-guides></div>
      <p class="fine-l">Original guides only. Nothing copied from books.</p>`,
    mount(root) {
      const q = $('#q', root), box = $('[data-guides]', root);
      let cat = '';
      const draw = () => {
        const term = q.value.trim().toLowerCase();
        const list = SH.guides.filter((g) => (!cat || g.cat === cat) && (!term || (g.title + ' ' + g.blurb + ' ' + g.cat).toLowerCase().includes(term)));
        box.innerHTML = (list.length ? html`<ul class="guide-grid">${list.map((g) => html`<li><a class="guide" href="#/library/${g.slug}">${cover(g)}<span class="g-t">${g.title}</span><span class="g-d">${g.blurb}</span><span class="g-m"><span>${g.cat}</span><span>${g.outline ? 'Outline only' : g.mins + ' min read'}</span></span></a></li>`)}</ul>`
          : html`<div class="empty-box"><p>No guides match${term ? ' “' + q.value.trim() + '”' : ''}.</p><button type="button" class="btn outline" data-clear>Clear search and topic</button></div>`).toString();
        const c = $('[data-clear]', box); if (c) c.addEventListener('click', () => { q.value = ''; cat = ''; sync(); draw(); q.focus(); });
      };
      const sync = () => $$('.chip', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
      q.addEventListener('input', draw);
      $$('.chip', root).forEach((b) => b.addEventListener('click', () => { cat = cat === b.dataset.cat ? '' : b.dataset.cat; sync(); draw(); }));
      draw();
    },
  });

  SH.views.guide = (ctx) => {
    const g = SH.guides.find((x) => x.slug === ctx.slug);
    if (!g) return { title: 'Guide not found', html: html`<a class="back" href="#/library">${icon('back')}<span>Library</span></a>${pageHead('We can’t find that guide', 'It may have been renamed or removed.')}<a class="btn primary" href="#/library">Browse the library</a>` };
    return {
      title: g.title,
      html: html`
        <a class="back" href="#/library">${icon('back')}<span>Library</span></a>
        <article class="guide-page">
          ${cover(g)}
          <header><p class="g-cat">${g.cat}</p><h1>${g.title}</h1><p class="sub">${g.outline ? 'Outline only' : g.mins + ' min read'}</p></header>
          ${g.outline ? html`<p class="banner warn">${icon('alert')}<span>This guide is an outline. We won’t publish the full text until someone who knows the law where members work has reviewed it. Laws differ by country and state.</span></p>` : ''}
          <div class="prose">${g.body.map((b) => b.h ? html`<h2>${b.h}</h2>` : b.p ? html`<p>${b.p}</p>` : html`<ul>${b.ul.map((i) => html`<li>${i}</li>`)}</ul>`)}</div>
          ${g.cta ? html`<a class="btn primary" href="${g.cta.href}">${g.cta.label}</a>` : ''}
        </article>`,
    };
  };

  /* ---------------------------------------------------------------- settings */
  const keyLabel = (k) => ({ Escape: 'Esc', ' ': 'Space', Backquote: '`' }[k] || (k.length === 1 ? k.toUpperCase() : k));
  const sw = (id, on, label) => html`<button type="button" role="switch" class="switch" id="${id}" aria-checked="${on}" aria-labelledby="${id}-l"><span class="knob"></span></button>`;

  SH.views.settings = () => {
    const u = SH.user(), p = SH.prefs;
    const phone = window.matchMedia('(pointer: coarse)').matches;
    return {
      title: 'Settings',
      html: html`
        ${pageHead('Settings')}
        <div class="settings">
          <div class="set-row">
            <div><p class="set-t" id="sw-discreet-l">Discreet mode</p><p class="set-d">Plain tab title and icon</p></div>
            ${sw('sw-discreet', p.discreet)}
          </div>
          <div class="set-row">
            <div><p class="set-t" id="sw-auto-l">Auto-logout</p><p class="set-d">Signs you out when idle</p></div>
            <div class="set-ctl">
              <label class="sr-only" for="idle">Sign out after</label>
              <select id="idle" ${p.autoLogout ? '' : raw('disabled')}>${[5, 10, 30, 60].map((m) => html`<option value="${m}" ${p.idleMins === m ? raw('selected') : ''}>${m} min</option>`)}</select>
              ${sw('sw-auto', p.autoLogout)}
            </div>
          </div>
          <div class="set-row">
            <div><p class="set-t" id="qk-l">Quick-exit key</p><p class="set-d" id="qk-d">${keyLabel(p.quickKey)} jumps to a neutral page</p></div>
            <button type="button" class="keycap" id="qk" aria-labelledby="qk-l qk-d">${keyLabel(p.quickKey)}</button>
          </div>

          <div class="set-block">
            <h2>Signed in on</h2>
            <ul class="devices">
              <li><span class="dot on"></span><span>${phone ? 'This phone' : 'This computer'}, now</span></li>
              ${u.demo ? html`<li><span class="dot"></span><span>Laptop, 2 days ago</span></li>` : ''}
            </ul>
            <button type="button" class="btn outline" data-everywhere>Sign out everywhere</button>
          </div>

          <div class="danger-zone">
            <h2>Delete account</h2>
            <p>Erases everything for good. It cannot be undone.</p>
            <button type="button" class="btn danger" data-delete>Delete account</button>
          </div>
        </div>`,
      mount(root) {
        const toggle = (id, key, extra) => {
          const b = $('#' + id, root);
          b.addEventListener('click', () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); SH.setPref(key, on); if (extra) extra(on); });
        };
        toggle('sw-discreet', 'discreet');
        toggle('sw-auto', 'autoLogout', (on) => { $('#idle', root).disabled = !on; });
        $('#idle', root).addEventListener('change', (e) => SH.setPref('idleMins', +e.target.value));

        const kc = $('#qk', root);
        kc.addEventListener('click', () => {
          kc.textContent = 'Press a key'; kc.classList.add('listening'); SH.capturing = true;
          const done = () => { SH.capturing = false; kc.classList.remove('listening'); window.removeEventListener('keydown', on, true); kc.removeEventListener('blur', cancel); };
          const on = (e) => {
            if (['Tab', 'Enter', ' ', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
            e.preventDefault(); e.stopPropagation();
            SH.setPref('quickKey', e.key); done();
            kc.textContent = keyLabel(e.key); $('#qk-d', root).textContent = keyLabel(e.key) + ' jumps to a neutral page';
            SH.toast('Quick-exit key is now ' + keyLabel(e.key) + '.');
          };
          const cancel = () => { done(); kc.textContent = keyLabel(SH.prefs.quickKey); };
          window.addEventListener('keydown', on, true); kc.addEventListener('blur', cancel);
        });

        $('[data-everywhere]', root).addEventListener('click', () => SH.signOut('Signed out everywhere.'));
        $('[data-delete]', root).addEventListener('click', () => {
          const d = SH.dialog({
            tone: 'danger',
            title: 'Delete your account?',
            body: html`<p>This erases your scans, checks and settings from this device. It cannot be undone.</p><div class="field"><label for="conf">Type <strong>${u.alias}</strong> to confirm</label><input id="conf" autocomplete="off" autocapitalize="none" spellcheck="false"></div>`,
            actions: [
              { label: 'Keep my account', kind: 'outline' },
              { label: 'Delete everything', kind: 'danger', onClick: (close, el) => { const v = $('#conf', el); if (SH.normAlias(v.value) !== u.alias) { v.setAttribute('aria-invalid', 'true'); v.focus(); return; } close(); SH.deleteAccount(); } },
            ],
          });
          $('#conf', d.el).focus();
        });
      },
    };
  };
})();
