# patches

Every change to upstream Project NOMAD lives here as a numbered patch — the submodule is
never edited or forked.

- Name: `NNNN-short-name.patch`, four digits, e.g. `0002-docker-backend.patch`.
- Numbers are never reused; a superseded patch is deleted, not edited.
- Generate from the submodule with `git format-patch` or `git diff > patches/NNNN-name.patch`.
- Applied in numeric order by the `patched` stage of the root `Dockerfile`, with
  `git apply` against the repo root, before the build stages run.
- Patched behavior is gated on `NOMAD_RUNTIME=startos` so upstream behavior is untouched.
