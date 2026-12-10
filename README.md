# 🍪 Christmas Cookie RSVP

Guests RSVP to the cookie party by designing a cookie. Each design becomes a short code (`CK1.…`) that they send to the host. The host pastes the codes into the **Host corner** and prints everyone's cookies.

This is a plain static site: no npm, no build step, no server.

This project was vibe coded with Claude: Claude wrote all of the code from plain-language requests. That made it easy to build a fun, one-off website for a party without spending weeks writing it by hand.

## Before you publish

Edit **`js/config.js`**:

| Setting | What it does |
| --- | --- |
| `HOST_NAME` | Shown in "send it to Matt" |
| `HOST_EMAIL` | Where **Email my RSVP** sends to. Leave it blank to hide that button. It is visible in the page source. |
| `PARTY_TITLE`, `PARTY_DATE`, `PARTY_TIME`, `PARTY_PLACE` | The header |
| `SITE_URL` | Your GitHub Pages address, used for "see my cookie" links in emails |

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

You can also double-click `index.html`.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repo.
2. Go to **Settings → Pages → Build and deployment**, choose *Deploy from a branch*, then pick `main` and `/ (root)`.
3. The site appears at `https://<username>.github.io/<repo>/`. Put that address in `SITE_URL`.

## Host corner

Open `…/#host` (there's also a link in the footer).

1. Paste in RSVP emails or codes. Any text works, even several emails at once, and codes that an email program split across lines are joined back together.
2. Click **Show cookies**.
3. Choose 1, 2, 4 or 6 cookies per page and click **Print**. You can also save the page as a PDF from the print dialog.

## Tests

Open `tests.html` while the site is running locally. It makes 200 random cookies and checks that each one survives encode → decode with an identical code and an identical drawing. It also checks that broken codes are rejected and that the host corner finds codes inside email text.

## How it works

| File | Purpose |
| --- | --- |
| `js/state.js` | Design model, validation, and the cookie codes. A code is the design as JSON, compressed with the browser's built-in deflate, then base64url-encoded. |
| `js/render.js` | Turns a design into SVG. All randomness (sprinkle positions, crumbs) comes from seeds stored in the design, so a code always redraws exactly the same cookie. |
| `js/shapes.js` | Cookie cutter shapes, faces, and geometry helpers |
| `js/font.js` | A small single-stroke font for piped text, so text looks the same on every computer |
| `js/ui.js` | The designer panels and preview interactions |
| `js/export.js` | PNG/SVG downloads, copying, and the mailto link |
| `js/host.js` | The host corner |

> ⚠️ Once guests start RSVPing, don't rename keys or option values in `state.js`, and don't remove palettes. Codes guests already sent would stop matching. `custom` is a reserved palette key: its six colors travel in the code as `cpal`.

## License

[CC0 1.0 Universal](LICENSE): public domain. Use, copy, change and share this code for any purpose, with no permission or credit needed. The fonts (Mountains of Christmas and Nunito) load from Google Fonts and keep their own license, the SIL Open Font License.
