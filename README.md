# stupidhoe.com

A private, members-only safety toolkit for women in the industry. This is the v1 site built from the
wireframes (entry and core screens, mobile, and the four screens that were left to draw: vault, community,
admin and invite).

No build step, no dependencies, no third-party requests. Fonts are self-hosted.

## Run it

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Any static host works. `vercel.json` adds `noindex`, no-referrer, no-store and a locked-down permissions policy.
`index.html` carries a strict CSP (no inline script or style, no network connections).

## Try it

Sign in with any alias. Two have sample data:

| Alias   | What you get |
| ------- | ------------ |
| `demo`  | The wireframe's home screen: three recent scans, three go-live steps ticked, three badges |
| `admin` | The same, plus `/admin` (invites and reports) |

`#/scan/result?sample=1` shows the BLOCK result from the wireframe.

## What is real and what is not

This is a front-end prototype. There is no server.

**Real, and runs entirely in the browser**
- Shield Scan reads GPS, phone make/model and capture time from JPEG, PNG and WebP photos, and makes a clean
  copy by redrawing the image (all embedded metadata is dropped). It checks videos for embedded GPS atoms.
  Files are never uploaded.
- Quick exit (button and rebindable key) clears the session and replaces the page with a neutral site.
  Set the destination in `SH.config.neutralUrl` (`js/core.js`).
- Discreet mode (plain tab title and icon, on by default), auto-logout on idle, sign out everywhere, delete account.
- Invite redeem flow (code, alias, passkey, recovery code). Recovery codes are random, shown once, and only a
  SHA-256 hash is stored.

**Simulated**
- Passkeys. No WebAuthn credential is created. Sign-in accepts any alias.
- Accounts, sessions, scan history, invites and reports live in this browser's storage.
- Vault and Community are phase 2 previews and say so on screen.

**Not connected yet: The frame and The audio**
The wireframe says these checks come from the privacy-shield spec, which was not available. Until they are
connected the scanner says so, and the verdict can never be PASS (it shows PARTIAL). To connect them, replace
`run` on the matching entry in `SH.engine.checks` (`js/engine.js`). It should resolve to
`{ ran: true, findings: [{ time, text, fix, tone }] }`.

## Notes for whoever builds the back end

- Routes use `#/hash` URLs on purpose: the server never sees which screens a member opens.
- Library guides on police contact and contracts are outlines only and are marked as needing legal review.
  The vault preview promises on-device encryption; make sure the real thing does that before shipping the copy.
- Copy, colour and type decisions are in `css/styles.css` (tokens at the top).

## Layout

```
index.html          shell, CSP
css/                fonts.css, styles.css
js/core.js          store, router, shell, bulbs, quick exit, idle logout
js/engine.js        Shield Scan
js/views-gate.js    gate, sign-in, invite
js/views-app.js     home, scan, result, go-live, library, settings
js/views-more.js    vault, community, admin
fonts/              Bodoni Moda, Instrument Sans (SIL OFL)
```
