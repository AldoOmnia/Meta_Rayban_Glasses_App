# Hub framework (Meta Display Web Apps)

## What ships today

- **One HTTPS web app** = one runtime surface on glasses. There is no iframe “multiplex” across unrelated origins for arbitrary tenants.
- This repo models a **hub**: discovery/catalog UX + **internal routes** (screens) for your own experiences, plus **metadata for external URLs** users install separately via Meta AI.

## Layout

| Piece | Role |
|--------|------|
| `app/catalog.json` | Curated list: built-in screens (`kind: internal`) and external app URLs (`kind: external`). |
| `app/index.html` + `app.js` | Hub UI, starter flow, sensors/display demo. |
| Static hosting | Same-origin `catalog.json` fetch; swap file or point to your CMS/API later. |

## Scaling later

- Replace `catalog.json` with **`GET /api/catalog`** (your backend).
- Add **one deploy per satellite app** (each gets its own HTTPS URL + Meta AI entry). The hub links/instructs; installs stay in Meta’s flow unless they expose programmatic APIs.
- Optional **QR generation** using toolkit `qr-code` skill + `fb-viewapp://web_app_deep_link?...` for each satellite URL after deploy.

## Local dev / glasses

- Local preview: `npm start` in `app/` (defaults to **port 8765**, not 3000).
- On-device: deploy with HTTPS (e.g. Vercel); see toolkit **test-on-device** / **publish-to-vercel** skills.
