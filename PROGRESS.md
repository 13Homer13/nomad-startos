# Progress — Project NOMAD → StartOS 0.4

## Step 01 — scaffold the package repo — done
- Changed: Dockerfile, patches/README.md, startos/manifest/index.ts, BUILD-TODO.md, .gitmodules, upstream submodule
- Decisions: root Dockerfile adds a `patched` stage that copies `upstream/` and applies `patches/*.patch` in numeric order with `git apply`; all later stages read from it. `CREATOR_PACKS_APP_KEY` build arg dropped, the env var left empty.
- Verified: `git submodule status` → v1.35.2; Dockerfile read side by side with `upstream/Dockerfile` (base, deps, production-deps, build, final, plus the patch stage) — pmtiles step and both SHA checks kept; `git apply --check` runs clean with no patches.
- Handed over: BUILD-TODO.md — `docker build .`

## Step 02 — Docker backend patch — done
- Changed: `patches/0001-startos-service-backend.patch` — adds `admin/app/services/startos_service_backend.ts`, guards `DockerService`; submodule left clean at v1.35.2.
- Decisions: flag `NOMAD_RUNTIME=startos`; `this.docker` is a Proxy that throws `managed by StartOS`; status probes the five bundled ports on 127.0.0.1 with a 2 s timeout (any HTTP response = `running`, connect failure/timeout = `stopped`); Ollama keeps the KV `ai.remoteOllamaUrl` lookup; storage root `/app/storage`; the DB `installed` flag is not touched here (later step seeds it).
- Uncovered `DockerService` methods, which fall through to the throwing stub: `pullImage`, `getAmdHsaOverride`, `_createContainer`, `_checkIfServiceContainerExists`, `_removeServiceContainer`, `_findContainerByName`, `_resolveHostStorageRoot`, `_parseContainerConfig`, `_demuxDockerLog`. Callers that use `this.docker` directly also hit it (`auto_update_service`, `system_service`, `ollama_service`).
- Verified: `git -C upstream apply --check ../patches/0001-*.patch` passes on clean v1.35.2; in the patched tree the only `new Docker` calls sit after the runtime flag in the constructor. Nothing built or run.
- Handed over: BUILD-TODO.md — `docker build .`

## Step 03 — providers + seeder patch — done
- Changed: `patches/0002-startos-providers-seeder.patch` — `isStartosRuntime()` early return in `boot()` for `gpu_passthrough_remediation_provider.ts`, `qdrant_restart_policy_provider.ts`, `kiwix_migration_provider.ts`; `runStartos()` branch in `service_seeder.ts`; submodule left clean at v1.35.2.
- Decisions: allow-list `STARTOS_BUNDLED_SERVICES` = Kiwix, Kolibri Gen 2, FlatNotes, CyberChef, Qdrant (seeded `installed: true`, `installation_status: 'idle'`), plus `SERVICE_NAMES.OLLAMA` seeded `installed: false`; the removed names (Supply Depot rows, legacy Kolibri, Translate) are never created or updated, so the per-boot catalog sync cannot re-add them or flip a bundled row back to uninstalled. Imports are relative (`../app/...`) because the `#services` subpath alias maps to `.js`, so `#services/startos_service_backend.js` would double the extension. No catalog merge runs under the flag — `container_config` is unused under StartOS.
- Migrations checked (`grep -rln "docker|container" upstream/admin/database/migrations`) — all DB-only, none imports `dockerode` or calls `DockerService`, so none needs a runtime guard: `1751086751801_create_services_table.ts`, `1771000000002_pin_latest_service_images.ts`, `1771100000001_migrate_kiwix_to_library_mode.ts`, `1772000000002_add_user_modified_to_services.ts`, `1776300000001_deprecate_legacy_kolibri.ts`, `1776400000001_sunset_meshtastic_daemon.ts`, `1776400000003_add_benchmark_platform_metadata.ts`, `1786000000001_add_is_link_tile_to_services.ts`, `1786000000003_restore_ollama_ui_location.ts`. `pin_latest_service_images` and `migrate_kiwix_to_library_mode` write image/command values that StartOS ignores.
- Verified: `git apply --check` passes for 0001 then 0002 in order on a clean v1.35.2 copy; the three `boot()` bodies return before any `dockerode` use and the seeder returns before the catalog-merge helpers. Nothing built or run.
- Handed over: BUILD-TODO.md — apply-check both patches in order, `docker build .`

## Step 04 — patch: remove Supply Depot, self-updates and Dozzle — done
- Changed: `patches/0003-startos-remove-depot-updates.patch` — `admin/start/routes.ts`, `admin/commands/queue/work.ts`, `admin/config/inertia.ts`, `admin/inertia/hooks/useManagedByStartos.ts` (new), `useUpdateAvailable.ts`, `SettingsLayout.tsx`, `pages/home.tsx`, `pages/easy-setup/index.tsx`, `pages/settings/apps.tsx`, `pages/settings/update.tsx`, `components/GpuPassthroughAlert.tsx`; submodule left clean at v1.35.2.
- Decisions: frontend reads the runtime through the Inertia shared prop `managedBy` (`'startos'` when flagged) via `useManagedByStartos()`, never by testing `NOMAD_RUNTIME`. `CheckUpdateJob`, `CheckServiceUpdatesJob`, `AutoUpdateJob`, `AppAutoUpdateJob` are not scheduled; `ContentAutoUpdateJob` and `/content/auto-update/status` stay live. `/settings/update` and its nav entry are kept because that page is the only route to the content-update sections — under StartOS only the system-update UI and the Core/App auto-update sections are hidden. `/settings/apps` serves `SettingsController.apps` instead of redirecting to the Depot (which is not registered), and its rows show only Open. `GpuPassthroughAlert` is hidden because its fix action calls the gated `forceReinstallService`.
- Verified: `git apply --check` passes for 0001 → 0002 → 0003 in order on a clean v1.35.2 copy, and the applied tree matches the edits; grepping the patched tree shows every removed route sits inside `if (!isStartosRuntime())`. No `node_modules` in `upstream/admin`, so `npx tsc --noEmit` was not run — imports checked by hand (`~/hooks/useManagedByStartos`, `#services/startos_service_backend` alias). Nothing built or run.
- Handed over: BUILD-TODO.md — apply-check all three patches in order, `docker build .`, `cd upstream/admin && npm ci && npm run typecheck`, plus the StartOS-box checks.
- Blocked: none. The `npx tsc --noEmit` check is deferred to the build machine.
- Step 05a: added `admin/providers/startos_disk_info_provider.ts`, registered it after `drug_install_row_provider`, and made the disk reader resolve `/app/storage/nomad-disk-info.json` under StartOS.
- Verified for 05a: provider writes only the `/app/storage` `fsSize` entry from `df -P -B1`; `calculateDiskUsage()` returns `[]` for empty `blockdevices`, so the UI remains safe. No build/install run yet.

## Step 05 — patch: disk info, GPU detection, benchmark — done
- Changed: `patches/0004-startos-disk-gpu-benchmark.patch` extended past 05a — the provider also reads `zim`/`maps`; `system_service.ts` skips the Ollama-container/`docker.info()`/`docker.version()` probes under the flag and returns `gpuHealth` with a new `managedByStartos`; `system.tsx`/`models.tsx` show "GPU is handled by the Ollama package" and hide the passthrough/unsupported banners; `docker_service._detectGPUType` returns `none`; `benchmark_service` runs sysbench locally in `/app/storage/.nomad-benchmark` (no image pull/inspect), `system_controller.getHostArch` uses `process.arch`; `Dockerfile` installs `sysbench`.
- Decisions: local sysbench is Debian 12's 1.0.20+ds-5, the same build as the pinned image, so `_resolveSysbenchDigest` keeps reporting the pinned digest; the scratch dir is removed after every run. Leaderboard submission was already manual-only (Share with Community, no auto-submit), so nothing changed. Disk JSON keeps the sidecar shape with empty `blockdevices`; the UI falls back to `fsSize`.
- Outbound calls seen: api.github.com, 1.1.1.1, api.projectnomad.us (internet check, update check, release-notes subscribe); benchmark.projectnomad.us (submit/stats); raw.githubusercontent.com, nomad-packs-worker.chris-556.workers.dev, api.fda.gov, opds.library.kiwix.org, protomaps, project-nomad-maps GitHub, mini-ZIM GitHub (catalog/content); auth.docker.io/ghcr.io/api.github.com only for Depot registry checks; Ollama HTTP at the local URL or `ai.remoteOllamaUrl`.
- Verified: `git apply --check` passes 0001 → 0004 in order on a clean v1.35.2 copy; every remaining `docker.` use in the touched paths is behind `isStartosRuntime()`; benchmark command arrays unchanged, only the runner swaps.
- Handed over: BUILD-TODO.md — apply-check, `docker build` + `sysbench --version`, typecheck, box checks (disk file refresh, GPU notice, system benchmark).
- Blocked: none. `getServiceURL(OLLAMA)` stays `null` until step 11, so AI/full benchmarks have no AI channel yet.

## Step 06 — manifest, volumes, secrets — done
- Changed: `startos/manifest/index.ts` + `i18n.ts` (id/license/repos/5 descriptions/4 volumes/8 images), `startos/fileModels/store.json.ts` (new), `startos/init/generateSecrets.ts` (new) registered in `init/index.ts`, `LICENSE` → `upstream/LICENSE`, `icon.svg` → the upstream NOMAD mark, `package.json`/lock name → `nomad-startos`, `backups.ts` backs up `main` + `startos` so the store survives restore.
- Decisions: added the guide's 4th `startos` volume for `store.json` instead of the step's 3 — credentials stay out of `/app/storage`, which the app can read. The SDK (3.0.3) has no install-alert manifest field, so the disk/backup warning lives in `description.long` in all 5 locales. `packageRepo` is a placeholder (`13Homer13/nomad-startos`) until the repo gets a remote. Image ids match the daemon ids to be used in steps 07–08. `generateSecrets` reads the store with `.const()` and fills `appKey` (64 chars) and both DB passwords (32 chars) whenever empty, never `uiPassword`.
- Arch check (registry API, no Docker): `mysql:8.0` amd64+arm64; `redis:7-alpine` amd64+arm64; `qdrant/qdrant:v1.16` amd64+arm64; `ghcr.io/kiwix/kiwix-serve:3.8.1` amd64+arm64; `learningequality/kolibri:0.19.4` amd64+arm64; `dullage/flatnotes:v5.5.4` amd64+arm64; `ghcr.io/gchq/cyberchef:10.24.0` amd64+arm64. Both target arches everywhere; no drop needed.
- Verified: manifest read back against the 00-main table; every description within the short/long limits; `sdk.volumes.startos` type is derived from the declared volumes, so the store path is compile-checked. No `node_modules`, so `npx tsc --noEmit` was not run.
- Handed over: BUILD-TODO.md — `npm ci && npm run check && make x86`.
- Blocked: none.

## Step 07 — core daemons: MySQL, Redis, Qdrant, Command Center — done
- Changed: `startos/main.ts` — 4 daemons (`mysql` on `db` at `/var/lib/mysql`, `redis` ephemeral, `qdrant` on `main/qdrant`, `nomad` with `main` + `content/zim` + `content/maps`), upstream entrypoint for mysql/nomad/qdrant, `uiPort` → 8080, i18n keys for the new health strings.
- Decisions: mysql is ready on `mysqladmin ping` as root; redis on `redis-cli ping`; qdrant on `/readyz` via `checkWebUrl` (its image has no curl); nomad on `curl --fail /api/health` with a 5-minute grace period for first-boot migrations, `requires: ['mysql','redis']`. Env mirrors the compose admin block, including `DB_NAME`, `DB_SSL`, `LOG_LEVEL`, `DISABLE_COMPRESSION`; all hosts are `127.0.0.1`. Redis uses `--save '' --appendonly no` per the cache recipe and keeps no volume.
- Verified: reviewed every line of `entrypoint.sh` and the compose env block against `main.ts` — Redis wait, migrations and seed run from the entrypoint, and no Docker hostname (`mysql`, `redis`, `host.docker.internal`) is used; requires and mounts match 00-main. Hand-checked `useEntrypoint`, `runHealthScript`, `checkWebUrl` and `Mounts.of()` against the SDK source. No `node_modules`, so `npx tsc --noEmit` was not run.
- Handed over: BUILD-TODO.md — `make x86 && make install`, log check, docker-socket grep.
- Blocked: none.

## Step 08 — app daemons: Kiwix, Kolibri, FlatNotes, CyberChef — done
- Changed: `startos/main.ts` — `kiwix-library` oneshot (writes an empty valid `kiwix-library.xml` when missing), 4 daemons with ready checks; `assets/cyberchef.conf` (nginx `listen 8100`, `/usr/share/nginx/html`); `utils.ts` ports; i18n keys 11–22.
- Decisions: ports 8090/8310/8311/8200/8100 (none collides with 8080/3306/6379/6333/6334). Kiwix gets `PORT` plus `--port` because its `start.sh` builds the command from both. Kolibri's names verified from the image config (`KOLIBRI_HTTP_PORT`, `KOLIBRI_ZIP_CONTENT_PORT`); FlatNotes' from its config (`FLATNOTES_PORT`, plus `FLATNOTES_AUTH_TYPE=none`). CyberChef's conf replaces `/etc/nginx/conf.d/default.conf` entirely, so it does not depend on the image's default port. Internal images keep `display: null` where the app name adds nothing — each app still gets a users-facing display and HTTP ready check.
- Verified: ports unique by script; mounts match 00-main (`content/zim`, `main/kolibri-gen2`, `main/flatnotes`); images' entrypoints/CMD and port env names read from their registry configs; the library XML is the same empty shape `KiwixLibraryService._buildXml([])` produces. `npx tsc --noEmit` not run (no `node_modules`).
- Handed over: BUILD-TODO.md — `make x86 && make install`, all-green/4-apps checks, ZIM download + `curl 127.0.0.1:8090`.
- Blocked: none.

## Step 09 — interfaces and the auth gate — done
- Changed: `startos/actions/setPassword.ts`, `startos/init/watchPassword.ts`, `actions/index.ts`, `init/index.ts` (watcher last), `interfaces.ts` (5 UIs + Kolibri zip), `main.ts` (`URL` from the `ui` primary address via `.const()`), `utils.ts` (`uiUsername = 'nomad'`), `patches/0005-startos-plain-http-cookie.patch` (session cookie is not `Secure` under the flag), i18n keys 25–39.
- Addendum checklist: the file `CLAUDE-StartOS-Auth-Pattern-Addendum.md` is missing from the workspace, so the checklist in `AGENTS.local.md` § "Auto-generated admin credential / auth gate" was followed in its place — (1) no password in install seeds; (2) dedicated watcher, critical task, generates nothing, last in init; (3) one `set-password` action whose name/warning switch on existence and which generates + stores + displays once, `visibility: 'enabled'`; (4) `addSsl.auth` only when `uiPassword` exists; (5) every string through `i18n()` in all 5 locales. README/instructions flow is step 12.
- Kolibri 8311: its frontend builds the zip URL from `window.location.origin` at the runtime `ZIP_CONTENT_PORT` (verified in `packages/kolibri/urls.js` `generateUrl` and `utils/paths.py`), so it does follow the proxied host and scheme. The binding pins external 8311 on both legs and exports a separate `api` interface; it is gated like the UIs, so the device check must confirm a sandboxed iframe accepts the Basic challenge (no `allow-modals` in its sandbox attribute).
- Proxy pitfalls: Adonis has no host validation and CSRF is already disabled upstream; `ALLOWED_HOSTS` is `*` in Kolibri; Kiwix/FlatNotes/CyberChef use relative URLs. The one real defect was the production `Secure` session cookie failing on the plain LAN leg — patched in 0005.
- Verified: `git apply --check` passes 0001 → 0005 in order on clean v1.35.2; interface ports match `utils.ts`; no MySQL/Redis/Qdrant binding. `npx tsc --noEmit` not run (no `node_modules`).
- Handed over: BUILD-TODO.md — apply-check, install, critical-task/5-interface/8311/plain-HTTP checks.
- Blocked: none.

## Step 10 — patch: Command Center links to the apps — done
- Changed: `startos/main.ts` writes `startos-links.json` on the main volume, keyed by each app's `ui_location` port, from the interfaces' `nonLocal` published URLs (`.const()`); `patches/0006-startos-links.patch` adds `GET /api/startos/links` and makes `getServiceLink` pick the URL with the browser's hostname, else the same protocol, else the first; `custom_url` keeps overriding.
- Decisions: keyed by port rather than service name so the one-argument `getServiceLink` call sites (home, apps, supply depot, AppUrlModal, logs) need no signature change. The endpoint is flag-guarded and returns `{}` without the file, so Docker behavior is untouched.
- Verified: `git apply --check` passes 0001 → 0006 in order on clean v1.35.2; the port keys match `utils.ts` and the seeder's `ui_location` values; `nonLocal` keeps LAN/.local/domain/onion and drops loopback/bridge.
- Handed over: BUILD-TODO.md — apply-check, LAN-https and Tor tile checks.
- Blocked: none.

## Step 11 — Ollama as an optional dependency — done
- Changed: `dependencies.ts` (`ollama` optional, `kind: 'running'`, `healthChecks: ['primary']`, range `>=0.31.2:2`, `enabled` on `NOMAD_OLLAMA_URL`), `main.ts` resolves `getBridgeAddress({packageId:'ollama', hostId:'api-multi', internalPort:11434, ssl:false}).const()` and sets `NOMAD_OLLAMA_URL` only when it resolves, `patches/0007-startos-ollama.patch` (`getServiceURL` prefers the env then KV, seeder toggles the row's `installed` with the env, `configureRemote` start/stop are StartOS-managed, remote-URL form hidden by a new `ollamaManaged` shared prop), i18n key 40.
- Decisions: host id `api-multi` and port `11434` verified in `Start9Labs/ollama-startos` `startos/utils.ts` and hardcoded with a comment. `ollama_compute.ts` has no URL resolution at v1.35.2 (log helpers only), so it needed no change. Generic start/stop (`/services/affect`) was already guarded by 0001.
- Verified: `git apply --check` passes 0001 → 0007 in order on clean v1.35.2; env is absent (not placeholder) without the package, matching the bridge-address rule; the dependency id used by the manifest equals the `getBridgeAddress` package id.
- Handed over: BUILD-TODO.md — apply-check, without-Ollama check, install/chat/KB-embed checks.
- Blocked: none.

## Step 12 — backups, versions, README and instructions — done
- Changed: `backups.ts` (`withMysqlDump` for `db` as `nomad_user` + `addVolume('main')` + `addVolume('startos')`, `content` excluded), `versions/current.ts` → `1.35.2:0` with real notes in 5 locales, full `README.md` rewrite (architecture, patch list, volumes, backups, bump recipe), `instructions.md` rewrite (password-first, easy setup, Ollama, backup caveat). The mysql ready check now authenticates as `nomad_user`, because `withMysqlDump`'s restore sets root's password to the dump account's.
- Decisions: no historical version file — `current.ts` carries an empty migration, so the guide's in-place bump rule applies and the step's `v1.35.2.0.ts` would duplicate it. Bump recipe in the README: move the submodule tag, refresh patches, re-pin the seeder images, redo the device checks.
- Verified: README headings are the required set in order and every claim matches `main.ts`, `interfaces.ts`, `backups.ts` and the patch list; ports/volumes in the README match the code; no image tags or upstream version in either doc.
- Handed over: BUILD-TODO.md — both-arch build, backup/restore check.
- Blocked: none.

## Step 13 — final test plan — handed over
- Changed: `TEST-PLAN.md` merging every open `BUILD-TODO.md` item in one ordered run, with exact commands/paths and expected results.
- Handed over: the whole plan; results go under `## Step 13 results` in this file, then `REPORT.md` is written next session.
- Blocked: waiting on device results.
