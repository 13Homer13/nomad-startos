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

## Step 05 — disk info / GPU / benchmark patch

- `git -C upstream apply --check ../patches/0001-startos-service-backend.patch`
- `git -C upstream apply --check ../patches/0002-startos-providers-seeder.patch`
- `git -C upstream apply --check ../patches/0003-startos-remove-depot-updates.patch`
- `git -C upstream apply --check ../patches/0004-startos-disk-gpu-benchmark.patch` — expect clean apply in order on `v1.35.2`.
- `docker build -t nomad-test . && docker run --rm -e NOMAD_RUNTIME=startos --entrypoint sysbench nomad-test --version` — expect the sysbench version line.
- `cd upstream/admin && npm ci && npm run typecheck` — on the patched tree, expect no errors from the disk provider, the StartOS GPU branches or the local sysbench path.
- On a running box with `NOMAD_RUNTIME=startos`: Settings → System shows the disk from `/app/storage/nomad-disk-info.json` (file refreshed every 2 min), shows "GPU is handled by the Ollama package" instead of the passthrough banner, and a System Benchmark completes with local sysbench numbers and leaves no `/app/storage/.nomad-benchmark` behind.

## Step 06 — manifest, volumes, secrets

- `npm ci && npm run check && make x86` — expect an `.s9pk`; it may not start yet. Check that the manifest lists all 8 images, `main`/`content`/`db`/`startos` volumes and an Apache-2.0 license.

## Step 07 — core daemons

- `make x86 && make install`
- Expect the service to reach "running", and the logs to show the migrations and the seed finished.
- `start-cli package logs project-nomad | grep -E "docker.sock|ENOENT /var/run|managed by StartOS|dockerode"` — expect no matches. If any appear, stop and record them.

## Step 08 — app daemons

- `make x86 && make install`
- Expect all 8 daemons green on the device.
- The Command Center dashboard lists exactly Kiwix, Kolibri, FlatNotes and CyberChef as running (plus AI as unavailable).
- In the Command Center, download `wikipedia_en_100_mini` and confirm that `curl 127.0.0.1:8090` inside the container lists it without a restart.

## Step 09 — interfaces and auth gate

- `git -C upstream apply --check ../patches/0005-startos-plain-http-cookie.patch` after 0001–0004 — expect clean apply in order.
- `make x86 && make install`
- On a fresh install, expect the critical task to block start until the Set Web UI Password action runs.
- Each of the five UI interfaces asks for username `nomad` + that password, then opens the right app, over LAN https and over Tor.
- A Kolibri interactive exercise loads (the zip-content iframe on port 8311); record it if it does not.
- Open the UI over plain `http://` and confirm the session survives (cookie is not `Secure`).

## Step 10 — app links

- `git -C upstream apply --check ../patches/0006-startos-links.patch` after 0001–0005 — expect clean apply in order.
- `make x86 && make install`
- From a LAN https session and from a Tor session, click every tile on the Command Center: each must open the matching app on the same kind of address the session is using (LAN IP/.local, or the onion).

## Step 11 — Ollama dependency

- `git -C upstream apply --check ../patches/0007-startos-ollama.patch` after 0001–0006 — expect clean apply in order.
- `make x86 && make install`
- Without Ollama: the dashboard is fine, AI shows unavailable, and the logs have no errors.
- Install the `ollama` package: NOMAD restarts once, pull a small model, chat, and upload a KB file — confirm it gets embedded into Qdrant.

## Step 12 — backups, versions, docs

- `make` (both arches) — expect both `.s9pk` builds to succeed.
- Backup the service, uninstall, restore the backup: notes, settings, Kolibri progress, the knowledge base and its Qdrant embeddings must come back; content must not be in the backup.
