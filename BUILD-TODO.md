# Build TODO

Commands to run on the build machine. Results are written back into `PROGRESS.md`.

## Step 01 — scaffold

- `docker build .` — expect success with an empty `patches/` (no patches to apply).

## Step 02 — Docker backend patch

- `git -C upstream apply --check ../patches/0001-startos-service-backend.patch` — expect clean apply on `v1.35.2`.
- `docker build .` — expect success with the patch applied.

## Step 03 — providers + seeder patch

- `git -C upstream apply --check ../patches/0001-startos-service-backend.patch`
- `git -C upstream apply --check ../patches/0002-startos-providers-seeder.patch` — expect clean apply in order on `v1.35.2`.
- `docker build .` — expect success with both patches applied.
