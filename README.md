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


## Twitch and Kick connections (Go-Live Check)

The Go-Live Check can connect a member's Twitch or Kick channel, read-only, and verify things for them instead
of asking them to tick on trust. A tiny API in `server/` does the sign-in and the checks; the site talks to it only
after the member clicks Connect.

| What | How |
|---|---|
| Chat filter | Reads the channel's blocked words (Twitch). Compared against the member's private words in the browser. Auto-ticks only when every word is covered. Kick has no known endpoint for this, so it stays manual. |
| Stream title, tags, category | Checked in the browser against the private words. |
| Live frame | The preview image is relayed through the API in memory and shown only on request. "Scan this frame" runs the normal Shield Scan, so the verdict still can't be PASS until the frame check is connected. |

**Privacy rules the code enforces** (see the header of `server/index.js`): private words never leave the device;
tokens exist only AES-256-GCM sealed, with a one-hour TTL, in Render Key Value (persistence off);
Disconnect, sign-out and Quick exit revoke the token; nothing about a member or channel is logged.

**Demo mode:** with `SH.config.apiOrigin` empty (`js/core.js`) the module uses clearly labelled sample data and makes no network calls.

### Deploy on Render
1. Register the apps (you do this; the client secrets never go in chat or in git):
   - Twitch: dev.twitch.tv/console, new application. Redirect URL `https://stupidhoe-api.onrender.com/auth/twitch/callback`.
   - Kick: Kick developer settings (needs 2FA). Redirect URL `https://stupidhoe-api.onrender.com/auth/kick/callback`.
2. Push this branch and create a Blueprint from `render.yaml` (dashboard: New, Blueprint). It creates the site, the API and the Key Value store.
3. In the `stupidhoe-api` service's Environment tab, set `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`.
4. If Render gave the services different URLs (names are suffixed when taken), update `SITE_ORIGIN` / `API_ORIGIN` in `render.yaml`,
   `SH.config.apiOrigin` in `js/core.js`, and the `connect-src` in the CSP meta of `index.html`. These must all agree.
5. Adding the stupidhoe.com custom domain later: change `SITE_ORIGIN`, then redeploy.

Run locally: `cd server && npm ci && npm test`. For a manual run set `SITE_ORIGIN`, `API_ORIGIN`, `TOKEN_ENC_KEY` and the client ids;
with no `KEYVALUE_URL` sessions are held in memory.

### Not verified yet
- The Twitch and Kick endpoints and scopes were written from memory of their docs; the docs were unreachable when this was built. Check them before launch
  (`server/platforms/*.js` note each assumption). Kick is marked Beta in the UI for that reason.
- Nothing has been tried against the live platforms, only against a fake in `server/test/`.

### How it can fail
- Connections last an hour by design; the UI says "Connect again". A vendor API change shows as "The platform didn't answer".
- The starter plan has a monthly cost; the free plan sleeps and can drop an OAuth callback.
