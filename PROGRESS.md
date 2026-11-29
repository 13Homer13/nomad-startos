# Progress — Project NOMAD → StartOS 0.4

## Step 01 — scaffold the package repo — done
- Changed: Dockerfile, patches/README.md, startos/manifest/index.ts, BUILD-TODO.md, .gitmodules, upstream submodule
- Decisions: root Dockerfile adds a `patched` stage that copies `upstream/` and applies `patches/*.patch` in numeric order with `git apply`; all later stages read from it. `CREATOR_PACKS_APP_KEY` build arg dropped, the env var left empty.
- Verified: `git submodule status` → v1.35.2; Dockerfile read side by side with `upstream/Dockerfile` (base, deps, production-deps, build, final, plus the patch stage) — pmtiles step and both SHA checks kept; `git apply --check` runs clean with no patches.
- Handed over: BUILD-TODO.md — `docker build .`
