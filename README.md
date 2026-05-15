# Meta Ray-Ban Display — Web Apps Hub

Hub-style web app for **Meta Ray-Ban Display** glasses (600×600, D-pad focus, HTTPS deploy). Includes a catalog, built-in demos, and satellite apps such as **Pong** (`/pong/`).

## Quick start

```bash
cd app
npm start
```

Open [http://localhost:8765](http://localhost:8765) for the hub, or [http://localhost:8765/pong/index.html](http://localhost:8765/pong/index.html) for **Pong** while `npm start` is running. If **`/pong/`** returns 404, restart the server after updating (or use **`pong/index.html`**). Port **8765** by default.

## Docs

- [`FRAMEWORK.md`](./FRAMEWORK.md) — hub vs external apps, **how to register apps in `catalog.json`**, scaling the catalog.
- [`AGENTS.md`](./AGENTS.md) — glasses constraints (from Meta wearables toolkit install).

## Upstream toolkit

AI skills and references come from Meta’s open toolkit. To refresh or install skills elsewhere:

- [facebookincubator/meta-wearables-webapp](https://github.com/facebookincubator/meta-wearables-webapp)

The `toolkit/` folder in this repo is a **snapshot** of that project (without nested git metadata) for convenience.

## License

- **Your app code** in `app/` and project files: use your chosen license for your own work.
- **Meta `toolkit/`** content retains the [BSD license](https://github.com/facebookincubator/meta-wearables-webapp/blob/main/LICENSE) from the upstream repository.
