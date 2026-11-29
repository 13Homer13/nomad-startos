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

## Step 04 — Supply Depot / update patch

- `git -C upstream apply --check ../patches/0001-startos-service-backend.patch`
- `git -C upstream apply --check ../patches/0002-startos-providers-seeder.patch`
- `git -C upstream apply --check ../patches/0003-startos-remove-depot-updates.patch` — expect clean apply in order on `v1.35.2`.
- `docker build .` — expect success with all three patches applied.
- `cd upstream/admin && npm ci && npm run typecheck` — on the patched tree, expect no errors from the gated routes or the `useManagedByStartos` hook.
- On a running box with `NOMAD_RUNTIME=startos`: Settings → Apps lists the bundled apps with only an Open action, the Supply Depot nav entry is gone, Settings → Check for Updates shows only the content-update sections, and no update job runs overnight.
