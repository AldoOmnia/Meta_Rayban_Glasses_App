# Meta Ray-Ban Display — Web Apps Hub

Hub-style web app for **Meta Ray-Ban Display** glasses (600×600, D-pad focus, HTTPS deploy). Includes a catalog pattern, built-in starter flow, and a sensors/display lab.

## Quick start

```bash
cd app
npm start
```

Open [http://localhost:8765](http://localhost:8765) (port **8765** by default).

## Docs

- [`FRAMEWORK.md`](./FRAMEWORK.md) — hub vs external apps, scaling the catalog.
- [`AGENTS.md`](./AGENTS.md) — glasses constraints (from Meta wearables toolkit install).

## Upstream toolkit

AI skills and references come from Meta’s open toolkit. To refresh or install skills elsewhere:

- [facebookincubator/meta-wearables-webapp](https://github.com/facebookincubator/meta-wearables-webapp)

The `toolkit/` folder in this repo is a **snapshot** of that project (without nested git metadata) for convenience.

## License

- **Your app code** in `app/` and project files: use your chosen license for your own work.
- **Meta `toolkit/`** content retains the [BSD license](https://github.com/facebookincubator/meta-wearables-webapp/blob/main/LICENSE) from the upstream repository.
