# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS. Develop it inside a StartOS packaging workspace; start at `../../start-technologies/projects/start-sdk/docs/src/recipes.md`.

Keep `README.md` and `instructions.md` in sync with your changes; this file restates neither.

## This repo

- **Change ports in every place at once** — `startos/utils.ts`, `STARTOS_SERVICE_PORTS` in patch 0001, the seeder `ui_location`s, and the `startos-links.json` keys written in `main.ts`.
- **Keep the seeder's `container_image` pins equal to the manifest `dockerTag`s** — a mismatch makes the Command Center report the wrong image.
- **`VERSION` is set twice** — `startos/versions/current.ts` and the `buildArgs` in `startos/manifest/index.ts`; the app reports the build arg.
- **Never edit `upstream/`** — change behavior with a numbered patch in `patches/`, regenerated from a clean copy of the submodule.
- **Run `npm ci` only in this repo**, never inside `upstream/admin`; a host `node_modules` there is ignored by `.dockerignore` but dirties the submodule.
