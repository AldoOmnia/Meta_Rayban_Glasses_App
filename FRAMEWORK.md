# Hub framework (Meta Display Web Apps)

## What ships today

- **One HTTPS web app** = one runtime surface on glasses. There is no iframe “multiplex” across unrelated origins for arbitrary tenants.
- This repo models a **hub**: discovery/catalog UX + **internal routes** (screens) for your own experiences, plus **metadata for external URLs** users install separately via Meta AI.

## Layout

| Piece | Role |
|--------|------|
| `app/catalog.json` | Curated list: `kind: internal` (screens in this hub) or `external` (HTTPS URLs). Optional `launchHint` (short line per row), `setupNote`, `launchDetail` (external detail screen). |
| `app/index.html` + `app.js` | Hub UI, starter flow, sensors/display demo. |
| Static hosting | Same-origin `catalog.json` fetch; swap file or point to your CMS/API later. |

## Scaling later

- Replace `catalog.json` with **`GET /api/catalog`** (your backend).
- Add **one deploy per satellite app** (each gets its own HTTPS URL + Meta AI entry). The hub links/instructs; installs stay in Meta’s flow unless they expose programmatic APIs.
- Optional **QR generation** using toolkit `qr-code` skill + `fb-viewapp://web_app_deep_link?...` for each satellite URL after deploy.

## Local dev / glasses

- Local preview: `npm start` in `app/` (defaults to **port 8765**, not 3000).
- On-device: deploy with HTTPS (e.g. Vercel); see toolkit **test-on-device** / **publish-to-vercel** skills.
- **No internal scroll:** this hub UI is laid out for a fixed **600×600** frame — avoid `overflow: auto` in new screens; keep rows short or clip with ellipsis. If the catalogue grows, paginate or split rather than scrolling the list.

## Adding an app to this hub

### A — Built-in experience (same URL as the hub)

1. Add a **screen** in `app/index.html`: a `<div id="your-screen-id" class="screen hidden">…</div>` with header, `.content`, focusable controls, `data-action` buttons as needed.
2. Wire behavior in `app/app.js` (`handleAppAction`, optional `onScreenEnter` / `screenLeave`).
3. Register it in **`app/catalog.json`**:

```json
{
  "id": "my-feature",
  "name": "My feature",
  "description": "Short line shown in the hub list.",
  "kind": "internal",
  "internalScreen": "your-screen-id"
}
```

4. Deploy (or reload locally). Hub → **Reload catalog** picks up `catalog.json` after refresh/cache expiry.

Users open **one** web app URL (the hub); internal entries navigate inside that single install.

### B — Separate hosted web app (another HTTPS URL)

1. Build and deploy that app anywhere it is served over **HTTPS** (or under the **same static host** as the hub — see `path` below).
2. Add a row in **`app/catalog.json`** with `"kind": "external"` and either:
   - **`url`**: full `https://…` link to another deploy, or  
   - **`path`**: same-origin path such as `"/pong/index.html"`. The hub fills in `window.location.origin + path` on the detail screen so Meta AI setup matches your deploy.
3. On glasses, users **add that HTTPS URL** under Meta AI → Devices → Display Glasses → Web apps (each satellite stays its own entry).

**Important:** This hub cannot programmatically “jump” into another web app already saved on the glasses. After install, users open Pong (and similar) from **Meta AI → Web apps** on the phone — use **`launchHint`** (list row) and **`launchDetail`** (detail screen) in `catalog.json` to spell that out.

Repeat **B** for each satellite app; the hub acts as discovery/onboarding.

### C — Replacing the catalog source later

Point `CONFIG.catalogUrl` in `app/app.js` at your API (same-origin or CORS-enabled JSON). Keep the same shape: `{ "hubName?", "apps": [ … ] }`.
