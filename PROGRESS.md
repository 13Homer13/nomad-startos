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
