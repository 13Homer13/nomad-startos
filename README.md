<p align="center">
  <img src="icon.svg" alt="Project NOMAD Logo" width="21%">
</p>

# Project NOMAD on StartOS

> Everything not listed in this document should behave the same as upstream
> Project NOMAD. If a feature, setting, or behavior is not mentioned here,
> the upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Project NOMAD](https://github.com/Crosstalk-Solutions/project-nomad) is an offline-first knowledge and education server: a Command Center that manages an offline library, courses, notes, data tools and a local AI assistant. On StartOS every piece runs as a daemon of this one package, with no Docker socket.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The Command Center image is built from the pinned upstream submodule by the root `Dockerfile`, with `patches/*.patch` applied to a copy of the source in its `patched` stage; every other image is the upstream image. All run on x86_64 and aarch64, and every daemon uses its image's own entrypoint.

The patches, each applied in numeric order:

| Patch                                    | Purpose                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `0001-startos-service-backend.patch`     | Docker-free service backend: fixed ports, HTTP status probing, no `dockerode`   |
| `0002-startos-providers-seeder.patch`    | Skip boot-time Docker fixers; seed only the bundled apps and Ollama             |
| `0003-startos-remove-depot-updates.patch` | Remove the Supply Depot, Dozzle, and the self-update jobs and UI              |
| `0004-startos-disk-gpu-benchmark.patch`  | Write disk info and run the benchmark locally; GPU is the Ollama package's job  |
| `0006-startos-links.patch`               | Serve app links from this package's interface addresses instead of guessing     |
| `0007-startos-ollama.patch`              | Take Ollama from the package's bridge address; hide the remote-host setting     |
| `0008-startos-boot-races.patch`          | Resolve the logger at boot; tolerate only a late ioredis close after `db:seed`     |

| Subcontainer  | Image                    | Purpose                                                                |
| ------------- | ------------------------ | ---------------------------------------------------------------------- |
| `nomad-sub`   | this package's Dockerfile | The Command Center on 8080, and the one-shot that seeds the Kiwix library |
| `mysql-sub`   | `mysql`                  | The database on 3306                                                   |
| `redis-sub`   | `redis`                  | The queue and cache on 6379                                            |
| `qdrant-sub`  | `qdrant/qdrant`          | Embeddings for the knowledge base on 6333/6334                         |
| `kiwix-sub`   | `ghcr.io/kiwix/kiwix-serve` | Offline library on 8090                                             |
| `kolibri-sub` | `learningequality/kolibri` | Courses on 8310, zip content on 8311                                  |
| `flatnotes-sub` | `dullage/flatnotes`    | Notes on 8200                                                          |
| `cyberchef-sub` | `ghcr.io/gchq/cyberchef` | Data tools on 8100                                                    |

CyberChef's container gets a packaged nginx config that moves it off the image's default port; the others run their images unmodified.

## Volume and Data Layout

Four volumes. Only three are mounted into a subcontainer, and the `content` volume is the only one not backed up.

| Volume    | Mount point                          | Holds                                                                  |
| --------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `main`    | `/app/storage` (Command Center)      | Settings, notes, knowledge-base uploads, Qdrant, the Kolibri home, logs |
| `content` | `/app/storage/zim`, `/app/storage/maps`, `/data` (Kiwix) | ZIM libraries and map extracts                    |
| `db`      | `/var/lib/mysql` (MySQL)             | The database                                                           |
| `startos` | none                                 | `store.json` with the generated secrets                                |

`startos-links.json` is written to `main` on every start and read by the Command Center's link builder.

## File Models

`store.json` on the `startos` volume is the only model. It holds `appKey`, `mysqlRootPassword`, `mysqlPassword`, and `uiPassword`.

The first three are generated by init whenever they are empty, which is what a fresh install needs. A `store.json` lost while the database survives is not healed: MySQL applies its password only to a new data directory, so regenerated passwords no longer match the existing database, and a restore from backup is the fix. `uiPassword` is generated only by the Set Web UI Password action. Init never overwrites a value that exists, so a hand edit survives unless that key was emptied; writing one yourself must use the same character set and length the package generates.

`startos-links.json` on `main` has no model: `main.ts` rewrites it on every start and on any change to an interface address, and a hand edit is lost.

## Dependencies

One optional dependency, **Ollama**, `kind: running` with its `primary` health check. Its bridge address is resolved in `main.ts` and passed to the Command Center as `NOMAD_OLLAMA_URL`; nothing is written when it is absent, and the AI assistant simply reports itself unavailable. No package volume is mounted.

## Network Access and Interfaces

Six HTTP interfaces, every one behind the same StartOS basic-auth gate.

| Interface        | Id            | Type | Port |
| ---------------- | ------------- | ---- | ---- |
| Web UI           | `ui`          | ui   | 8080 |
| Information Library | `kiwix`    | ui   | 8090 |
| Education Platform | `kolibri`   | ui   | 8310 |
| Kolibri Content  | `kolibri-zip` | api  | 8311 |
| Notes            | `notes`       | ui   | 8200 |
| Data Tools       | `cyberchef`   | ui   | 8100 |

The Kolibri Content interface is the alternate origin Kolibri loads interactive exercises from. It asks for the same external port as its internal port so the page's derived URL reaches it, but StartOS treats that as a preference: the HTTPS address's port is the one that matches, and the plain-HTTP address may be given a different port. Interactive exercises therefore work from the HTTPS address; the interface is not meant to be opened directly.

MySQL, Redis and Qdrant are loopback listeners and publish no interface (MySQL runs with `--mysqlx=OFF` so the X Plugin does not listen on the bridge).

## Installation and First-Run Flow

A fresh install raises a critical task to set the web UI password; the service does not start until the action has run. After that the Command Center's entrypoint runs its database migrations and seeds the catalog, then serves the UI. No content is preloaded — the library starts empty with a valid empty Kiwix catalog.

The easy-setup wizard is available from the Command Center and is the intended path for choosing the first content collections.

## Actions

**Set Web UI Password** / **Reset Web UI Password** (one action whose name changes with state) — run it from the critical task on first install, or later to rotate the credential. It replaces `uiPassword` in `store.json`, so every interface starts challenging the new password immediately; browsers cache the old one, so a private window is the quickest way to see the change. It takes a moment and does not interrupt a running service beyond a proxy reconfiguration. Running it again is safe and always replaces the previous value; the new password is displayed once.

## Tasks

One task is created, the critical Set Web UI Password task, raised whenever `uiPassword` is empty. Running the action clears it. It returns if the password is cleared again.

No dependency tasks are created; an absent Ollama package is reported through the dependency itself and by the AI pages.

## Health Checks

Each daemon has one check. A failure means that daemon is not answering, not that the service is merely slow — the first place to look is the service log for the failing daemon.

| Daemon  | What it probes                                    | Notes                                                     |
| ------- | ------------------------------------------------- | --------------------------------------------------------- |
| `mysql` | `SELECT 1` as `nomad_user` over TCP               | Internal only; a failure also blocks the Command Center    |
| `redis` | `redis-cli ping`                                  | Internal only                                              |
| `qdrant` | `GET /readyz`                                    | Internal only                                              |
| `nomad` | `GET /api/health`                                 | Five-minute grace period while the first-start migrations run |
| apps    | each app's own HTTP root                          | The four app tiles also depend on this                     |

If `nomad` fails after the grace period, the entrypoint's migration or seed log lines give the cause. If an app fails, its own log does.

## Backups and Restore

The database is **dumped and replayed**, not copied: `withMysqlDump` runs `mysqldump` on backup and rebuilds the schema, the `nomad_user` account and the data on restore. The `main` and `startos` volumes are copied wholesale, so settings, notes, Kolibri progress, knowledge-base uploads, embeddings and the generated secrets come back.

The `content` volume is deliberately excluded — it is large and re-downloadable from the Command Center. A restored instance therefore starts with an empty library and maps until content is downloaded again, while the catalog, notes and AI knowledge base are intact. Ollama is not part of the backup; install it before or after a restore, and its models are re-downloaded through its own package.

## Limitations and Differences

1. **The Supply Depot is removed.** The bundled apps are fixed; there is no in-app install of extra containers and no custom-container support.
2. **There is no Dozzle log viewer.** Use the StartOS service log.
3. **Updates and start/stop come from StartOS.** In-app update buttons, auto-update schedules and the updater worker are gone; the update page retains only the content-update sections.
4. **Legacy Kolibri and Translate are not present.**
5. **GPU passthrough is not configured here.** Install the Ollama package; its package owns detection and device access.
6. **AI needs Ollama.** The AI settings pages work only when that package is installed.
7. **Downloaded content is not backed up**, and it can be many gigabytes; watch the disk usage on the System page.
8. **The benchmark leaderboard submission only accepts a run made entirely on this box.** A remote AI host blocks submission until it is cleared.

---

## Quick Reference for AI Consumers

```yaml
package_id: project-nomad
image: built from the root Dockerfile (requested image id: nomad)
architectures:
  - x86_64
  - aarch64
subcontainers:
  - nomad-sub # Command Center + kiwix-library oneshot
  - mysql-sub
  - redis-sub
  - qdrant-sub
  - kiwix-sub
  - kolibri-sub
  - flatnotes-sub
  - cyberchef-sub
volumes:
  main: /app/storage # plus content subpaths in nomad-sub
  content: /app/storage/zim, /app/storage/maps, /data
  db: /var/lib/mysql
  startos: unmounted; store.json
file_models:
  - startos/store.json
startos_managed_env_vars:
  - NOMAD_RUNTIME
  - APP_KEY
  - DB_PASSWORD
  - NOMAD_OLLAMA_URL # only while the Ollama package is installed
dependencies:
  - ollama # optional, running, health check primary
interfaces:
  ui: { type: ui, port: 8080 }
  kiwix: { type: ui, port: 8090 }
  kolibri: { type: ui, port: 8310 }
  kolibri-zip: { type: api, port: 8311 }
  notes: { type: ui, port: 8200 }
  cyberchef: { type: ui, port: 8100 }
actions:
  - set-password
tasks:
  - { action: set-password, severity: critical }
health_checks:
  - mysql
  - redis
  - qdrant
  - nomad
  - kiwix
  - kolibri
  - flatnotes
  - cyberchef
```
