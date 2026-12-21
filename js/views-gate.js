/* Public screens: the gate, sign-in, and redeeming an invite. */
(function () {
  'use strict';
  const SH = window.SH;
  const { html, raw, $, $$, icon, logo } = SH;

  const protoNote = () => SH.config.prototype
    ? html`<p class="proto">Prototype: nothing is sent anywhere and passkeys are simulated. Sign in with any alias. Try <strong>demo</strong> for sample data.</p>`
    : '';

  /* ------------------------------------------------------------------- gate */
  SH.views.gate = () => {
    const flash = SH.flash; SH.flash = null;
    return {
      title: 'Members only',
      html: html`
        <section class="gate">
          ${flash ? html`<p class="flash" role="status">${flash}</p>` : ''}
          <div class="mirror" data-mirror>
            <svg class="mirror-svg" aria-hidden="true"></svg>
            <div class="mirror-in">
              ${logo('lg')}
              <h1>Members only.</h1>
              <p class="lede">A private toolkit for women in the industry.</p>
              <a class="btn primary block" href="#/enter">Sign in</a>
              <a class="link" href="#/invite">Have an invite? Redeem it</a>
            </div>
          </div>
          <p class="fine">18+ only. No tracking. No ads.</p>
        </section>`,
      mount: (root) => SH.mountMirror($('[data-mirror]', root)),
    };
  };

  /* ------------------------------------------------------------------ enter */
  const aliasHelp = 'Use 2 to 24 letters or numbers. You can also use . _ and -';

  SH.views.enter = () => ({
    title: 'Sign in',
    html: html`
      <section class="auth">
        <div class="panel auth-panel" data-panel></div>
        <p class="fine">No email, no phone number, no legal name. Face ID or fingerprint instead of a password.</p>
        ${protoNote()}
      </section>`,
    mount(root) {
      const panel = $('[data-panel]', root);
      const showSignIn = () => {
        panel.innerHTML = html`
          <h1>Welcome back</h1>
          <form class="stack" novalidate data-form="signin">
            <div class="field">
              <label for="alias">Alias</label>
              <input id="alias" name="alias" autocomplete="username webauthn" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24" aria-describedby="alias-err">
              <p class="err" id="alias-err" role="alert" hidden></p>
            </div>
            <button class="btn primary block" type="submit">Sign in with passkey</button>
          </form>
          <p class="divider"><span>new here?</span></p>
          <form class="stack" novalidate data-form="redeem">
            <div class="field">
              <label for="code">Invite code</label>
              <input id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" aria-describedby="code-err">
              <p class="err" id="code-err" role="alert" hidden></p>
            </div>
            <button class="btn outline block" type="submit">Redeem invite</button>
          </form>
          <p class="center"><button type="button" class="link" data-recover>Lost your phone? Use a recovery code</button></p>`.toString();
        $('[data-form=signin]', panel).addEventListener('submit', onSignIn);
        $('[data-form=redeem]', panel).addEventListener('submit', onRedeem);
        $('[data-recover]', panel).addEventListener('click', showRecovery);
        SH.focusField($('#alias', panel));
      };

      const fail = (el, msg) => { el.textContent = msg; el.hidden = false; el.previousElementSibling.setAttribute('aria-invalid', 'true'); el.previousElementSibling.focus(); };
      const clear = (el) => { el.hidden = true; el.previousElementSibling.removeAttribute('aria-invalid'); };

      const onSignIn = (e) => {
        e.preventDefault();
        const input = $('#alias', panel), err = $('#alias-err', panel), btn = $('button[type=submit]', e.target);
        const alias = SH.normAlias(input.value);
        clear(err);
        if (!SH.validAlias(alias)) return fail(err, alias ? aliasHelp : 'Enter your alias.');
        btn.disabled = true; btn.textContent = 'Waiting for your passkey…';
        setTimeout(() => { SH.signIn(alias); SH.go('/home'); }, SH.reduceMotion() ? 0 : 750);
      };
      const onRedeem = (e) => {
        e.preventDefault();
        const input = $('#code', panel), err = $('#code-err', panel);
        clear(err);
        if (!input.value.trim()) return fail(err, 'Enter your invite code.');
        SH.go('/invite?c=' + encodeURIComponent(input.value.trim()));
      };

      const showRecovery = () => {
        panel.innerHTML = html`
          <h1>Use a recovery code</h1>
          <p class="sub">Enter the code you saved when you joined. Then you’ll set up a new passkey on this device.</p>
          <form class="stack" novalidate data-form="recover">
            <div class="field">
              <label for="r-alias">Alias</label>
              <input id="r-alias" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="24">
            </div>
            <div class="field">
              <label for="r-code">Recovery code</label>
              <input id="r-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" aria-describedby="r-err">
              <p class="err" id="r-err" role="alert" hidden></p>
            </div>
            <button class="btn primary block" type="submit">Recover my account</button>
          </form>
          <p class="center"><button type="button" class="link" data-back>Back to sign in</button></p>`.toString();
        $('[data-back]', panel).addEventListener('click', showSignIn);
        SH.focusField($('#r-alias', panel));
        $('[data-form=recover]', panel).addEventListener('submit', async (e) => {
          e.preventDefault();
          const alias = SH.normAlias($('#r-alias', panel).value);
          const code = $('#r-code', panel).value.toUpperCase().replace(/[^A-Z0-9]/g, '');
          const err = $('#r-err', panel), btn = $('button[type=submit]', e.target);
          clear(err);
          const u = SH.validAlias(alias) ? SH.readUser(alias) : null;
          const ok = u && u.recovery && u.recovery === (await SH.hash(code));
          if (!ok) return fail(err, 'That alias and code don’t match. Check for a typo, or ask an admin for a new invite.');
          btn.disabled = true; btn.textContent = 'Setting up a new passkey…';
          setTimeout(() => { SH.signIn(alias); SH.toast('New passkey saved on this device.'); SH.go('/home'); }, SH.reduceMotion() ? 0 : 900);
        });
      };
      showSignIn();
    },
  });

  /* ----------------------------------------------------------------- invite */
  const STEPS = ['Invite code', 'Alias', 'Passkey', 'Recovery code'];
  const ALPHABET = /^[A-HJ-NP-Z2-9]{12}$/;

  SH.views.invite = (ctx) => ({
    title: 'Redeem an invite',
    html: html`
      <section class="auth auth-wide">
        <div class="panel auth-panel" data-panel></div>
        ${protoNote()}
      </section>`,
    mount(root) {
      const panel = $('[data-panel]', root);
      const st = { step: 0, code: (ctx.params.get('c') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-'), alias: '', recovery: '' };

      const stepper = () => html`<ol class="steps" aria-label="Progress">${STEPS.map((s, i) => html`<li ${i === st.step ? raw('aria-current="step"') : ''} class="${i < st.step ? 'done' : ''}"><span class="n">${i < st.step ? icon('check') : i + 1}</span><span class="l">${s}</span></li>`)}</ol>`;
      const fail = (id, msg) => { const e = $('#' + id, panel); e.textContent = msg; e.hidden = false; const i = e.previousElementSibling; i.setAttribute('aria-invalid', 'true'); i.focus(); };

      const draw = () => {
        const body = [step1, step2, step3, step4][st.step]();
        panel.innerHTML = html`${stepper()}${body.html}`.toString();
        body.bind();
        const h = $('h1', panel); if (h) { h.setAttribute('tabindex', '-1'); if (st.step) h.focus({ preventScroll: true }); }
      };

      /* 1. code */
      const step1 = () => ({
        html: html`
          <h1>Redeem your invite</h1>
          <p class="sub">Someone who trusts you sent this code. It works once.</p>
          <form class="stack" novalidate>
            <div class="field">
              <label for="i-code">Invite code</label>
              <input id="i-code" value="${st.code}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" aria-describedby="i-err">
              <p class="err" id="i-err" role="alert" hidden></p>
            </div>
            <button class="btn primary block" type="submit">Check code</button>
          </form>`,
        bind() {
          const input = $('#i-code', panel); SH.focusField(input);
          $('form', panel).addEventListener('submit', (e) => {
            e.preventDefault();
            const c = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!ALPHABET.test(c)) return fail('i-err', 'That doesn’t look right. Codes are 12 letters and numbers, like K7QM-2WDX-9RHE.');
            st.code = c.replace(/(.{4})(?=.)/g, '$1-');
            const admin = SH.readUser('admin');
            const inv = admin && admin.invites.find((i) => i.code === st.code);
            if (inv && inv.status === 'redeemed') return fail('i-err', 'That invite has already been used. Ask for a new one.');
            if (inv && inv.status === 'revoked') return fail('i-err', 'That invite was cancelled. Ask for a new one.');
            if (inv && (inv.status === 'expired' || inv.expires < Date.now())) return fail('i-err', 'That invite has expired. Ask for a new one.');
            st.step = 1; draw();
          });
        },
      });

      /* 2. alias */
      const step2 = () => ({
        html: html`
          <h1>Choose your alias</h1>
          <p class="sub">It’s the only name anyone sees here. Don’t use your legal name, or a name you use anywhere else.</p>
          <form class="stack" novalidate>
            <div class="field">
              <label for="i-alias">Alias</label>
              <input id="i-alias" value="${st.alias}" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="24" aria-describedby="a-err">
              <p class="err" id="a-err" role="alert" hidden></p>
            </div>
            <button class="btn primary block" type="submit">Use this alias</button>
          </form>`,
        bind() {
          const input = $('#i-alias', panel); SH.focusField(input);
          $('form', panel).addEventListener('submit', (e) => {
            e.preventDefault();
            const a = SH.normAlias(input.value);
            if (!SH.validAlias(a)) return fail('a-err', a ? aliasHelp : 'Choose an alias.');
            if (SH.userExists(a) || a === 'demo' || a === 'admin') return fail('a-err', 'Someone already has that alias. Try another.');
            st.alias = a; st.step = 2; draw();
          });
        },
      });

      /* 3. passkey */
      const step3 = () => ({
        html: html`
          <h1>Create your passkey</h1>
          <p class="sub">Use Face ID, your fingerprint, or your device PIN to get in. There is no password to steal or forget.</p>
          <p class="note">${icon('lock')}<span>Your passkey stays on this device. We never see your face or fingerprint.</span></p>
          <button class="btn primary block" type="button" data-go>Create passkey</button>`,
        bind() {
          const b = $('[data-go]', panel); b.focus();
          b.addEventListener('click', () => {
            b.disabled = true; b.textContent = 'Creating your passkey…';
            setTimeout(() => { st.step = 3; draw(); }, SH.reduceMotion() ? 0 : 900);
          });
        },
      });

      /* 4. recovery code */
      const step4 = () => {
        if (!st.recovery) st.recovery = SH.randomCode(5, 4);
        return {
          html: html`
            <h1>Save your recovery code</h1>
            <p class="sub">If you lose your phone, this code is the only way back in. We can’t see it and we can’t reset it. Keep it somewhere only you can find.</p>
            <p class="code-box" aria-label="Your recovery code">${st.recovery}</p>
            <div class="row">
              <button class="btn outline" type="button" data-copy>${icon('copy')}<span>Copy code</span></button>
              <button class="btn outline" type="button" data-save>${icon('download')}<span>Save as text file</span></button>
            </div>
            <label class="check"><input type="checkbox" data-saved><span class="box">${icon('check')}</span><span>I’ve saved it somewhere safe</span></label>
            <button class="btn primary block" type="button" data-finish aria-disabled="true">Enter stupidhoe</button>
            <p class="err" id="f-err" role="alert" hidden>Save your code first. Then tick the box.</p>`,
          bind() {
            const saved = $('[data-saved]', panel), fin = $('[data-finish]', panel);
            saved.addEventListener('change', () => { fin.setAttribute('aria-disabled', String(!saved.checked)); $('#f-err', panel).hidden = true; });
            $('[data-copy]', panel).addEventListener('click', async () => SH.toast((await SH.copy(st.recovery)) ? 'Copied. Paste it somewhere private, then clear your clipboard.' : 'Couldn’t copy. Select the code and copy it by hand.'));
            $('[data-save]', panel).addEventListener('click', () => {
              const url = URL.createObjectURL(new Blob(['Recovery code: ' + st.recovery + '\n'], { type: 'text/plain' }));
              const a = document.createElement('a'); a.href = url; a.download = 'recovery-code.txt'; document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
            fin.addEventListener('click', async () => {
              if (!saved.checked) { $('#f-err', panel).hidden = false; saved.focus(); return; }
              const recovery = await SH.hash(st.recovery.replace(/-/g, ''));
              const admin = SH.readUser('admin');
              if (admin) { const inv = admin.invites.find((i) => i.code === st.code); if (inv) { inv.status = 'redeemed'; inv.by = st.alias; SH.writeUser('admin', admin); } }
              SH.signIn(st.alias, { recovery });
              SH.toast('Welcome, ' + st.alias + '.');
              SH.go('/home');
            });
          },
        };
      };
      draw();
    },
  });
})();
