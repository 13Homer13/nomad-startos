# Test Plan — Project NOMAD on StartOS

> Run this on the build machine and a **fresh** StartOS dev box. Paste the answers, including any failure output, under a `## Step 13 results` heading in `PROGRESS.md`. Do not paste secrets.

Record first: StartOS version and git hash (`start-cli -H <host> git-info`), box architecture, and the builder architecture.

Use a fresh install for the run. Where a check says *LAN https*, use the box's `.local` or LAN-IP `https://` address; where it says *Tor*, use the onion address with the Tor package installed.

## 1. Source checks

From the package repo:

```bash
git -C upstream apply --check ../patches/0001-startos-service-backend.patch
git -C upstream apply --check ../patches/0002-startos-providers-seeder.patch
git -C upstream apply --check ../patches/0003-startos-remove-depot-updates.patch
git -C upstream apply --check ../patches/0004-startos-disk-gpu-benchmark.patch
git -C upstream apply --check ../patches/0005-startos-plain-http-cookie.patch
git -C upstream apply --check ../patches/0006-startos-links.patch
git -C upstream apply --check ../patches/0007-startos-ollama.patch
```

Each must be clean. If any fails, stop and paste `git -C upstream status`.

```bash
cd upstream/admin && npm ci && npx tsc --noEmit && cd ../..
```

Expect no type errors. (`npm run check` is not a script in this scaffold; `npx tsc --noEmit` is the check.)

## 2. Build

```bash
make
```

Expect one `.s9pk` per architecture (`x86_64`, `aarch64`), both successful. Record the filenames and sizes.

```bash
docker build -t nomad-test . 
docker run --rm -e NOMAD_RUNTIME=startos --entrypoint sysbench nomad-test --version
```

Expect a sysbench version line (1.0.20). Record it.

```bash
start-cli s9pk inspect nomad_*_x86_64.s9pk
```

Confirm: 8 images, volumes `main`, `content`, `db`, `startos`, license Apache-2.0, and the optional `ollama` dependency. Record the output summary.

## 3. Install and the password gate

```bash
make x86 && make install
```

(Use `make arm` for the aarch64 box.)

- [ ] The service does **not** start. The service page shows a critical task: "Set the web UI password before starting Project NOMAD", and Start/Stop are unavailable.
- [ ] Run **Set Web UI Password**. The result shows username `nomad` and a password; copy them somewhere safe.
- [ ] The service starts: all eight daemons reach green (mysql, redis, qdrant, nomad, kiwix, kolibri, flatnotes, cyberchef).
- [ ] Logs show the migration and seed lines finishing, and the web UI health check goes green.
- [ ] Open the UI over plain `http://` (LAN), save the password in the browser, navigate between pages, and confirm the session survives (no loop back to the prompt).

Record anything that does not happen.

## 4. Interfaces, auth and tiles

- [ ] Each of the five UI addresses — Web UI, Information Library, Education Platform, Notes, Data Tools — prompts for username `nomad` + password and then opens the correct app. Check each over LAN https and over Tor.
- [ ] In the Command Center (LAN https), every tile opens the matching app on the **same kind of address** you are browsing from (LAN address, not onion; check `https://` against `https://`).
- [ ] Same from a Tor session: tiles must open the onion addresses.
- [ ] With a set custom URL on a tile (Settings → Apps → the app), the custom URL still wins.

## 5. No Docker, no Depot, no in-app updates

- [ ] Settings has no Supply Depot entry, and Settings → Apps lists the bundled apps with only an Open action.
- [ ] There are no install, uninstall, update or auto-update controls on those pages; Settings → Check for Updates shows only the content-update sections.
- [ ] No update job fires overnight (check the log after a day, or confirm the app scheduler lines are absent).
- [ ] Run:

```bash
start-cli package logs project-nomad | grep -E "docker.sock|ENOENT /var/run|managed by StartOS|dockerode"
```

Expect **no matches** (or only the expected "Resource usage is shown…" lines; paste anything else).

## 6. Disk, GPU and benchmark

- [ ] Settings → System shows real disk usage from `/app/storage/nomad-disk-info.json` and refreshes (wait 2 minutes; the file timestamp changes).
- [ ] The GPU banner reads "GPU is handled by the Ollama package" (no passthrough/reinstall banner).
- [ ] Run a System Benchmark to completion; scores populate and `/app/storage/.nomad-benchmark` is gone afterwards (`start-cli package attach project-nomad -n nomad-sub -- ls /app/storage`).

## 7. Kiwix

- [ ] In the Command Center, download `wikipedia_en_100_mini`.
- [ ] Without restarting anything:

```bash
start-cli package attach project-nomad -n nomad-sub -- curl -s 127.0.0.1:8090
```

Expect the ZIM to appear in the response. Open the Information Library and read a page.

## 8. Kolibri

- [ ] Import a channel and play an exercise; the iframe loads from port 8311.
- [ ] If it does not load, record whether the browser prompted for the password again, whether the iframe was blank, and the browser console's 401/403 lines.

## 9. Notes and Data Tools

- [ ] Create a note in Notes, restart the service, and confirm the note is still there.
- [ ] Open Data Tools and run an operation (e.g. Base64 encode a string).

## 10. Maps

- [ ] In the Command Center, download a small map region and open it on the Maps page; the extract renders.

## 11. Ollama absent, then present

Without the Ollama package:

- [ ] The dashboard is fine, AI shows as unavailable, and the log has no errors.

Install the `ollama` package:

- [ ] NOMAD restarts once and an AI Assistant tile appears.
- [ ] Pull a small model in the AI Assistant settings and send a chat message.
- [ ] Upload a file to the knowledge base; confirm it is embedded (its Qdrant collection gains the document, per the upload status).
- [ ] Uninstall Ollama: NOMAD restarts once and AI shows unavailable again.

## 12. Backups

- [ ] Create a backup. Record its size and whether content is present (it should not be).
- [ ] Uninstall the service, then restore the backup.
- [ ] Notes, settings, Kolibri progress, knowledge-base uploads and their Qdrant embeddings are back.
- [ ] Downloaded content is not back; the library shows the empty catalog until content is re-downloaded.

## 13. Manifest and docs

- [ ] README's subcontainer, volume, port and patch lists match what the installed package actually runs (compare with `start-cli package inspect project-nomad`).
- [ ] `instructions.md` renders and describes the flow you just followed.
