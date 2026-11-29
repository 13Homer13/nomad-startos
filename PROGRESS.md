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
