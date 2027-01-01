# Consumer Integration

Phase 1 adds pins, checks, documentation and Standards references to consumer
repositories. It does **not** switch website UI to shared Menubar/Footer or
editorial CSS. Those adoptions are Phase 2/3 with owner-approved visual
verification.

## Repositories

| Repository         | Phase 1 content                                                                                                         | CI check                                                      | UI change                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------- |
| `static-page`      | `src/generated/design-system/`, `scripts/check-design-system.mjs`, `design-system.lock.json`, Engineering Standards pin | local check + official manifest verification + existing gates | None                                              |
| `collections`      | Same UI artifact/lock/check/standards pin                                                                               | Same                                                          | None; `maps.css` formatting debt remains separate |
| `essexfr-platform` | Same UI artifact/lock/check/standards pin                                                                               | Same                                                          | None; Editor/Pages unchanged                      |
| `editorial-studio` | `src/generated/engineering-standards/`, `scripts/check-design-system.mjs`, `design-system.lock.json` (standards-only)   | Standards check + existing gates                              | None (backend)                                    |

Each consumer PR is independent and rollbackable. No consumer imports the
canonical repository at runtime and no Worker depends on another Worker.

## Layout

UI consumers:

```
<consumer>/
  design-system.lock.json
  scripts/check-design-system.mjs
  src/generated/design-system/
    manifest.json
    tokens.css
    tokens.json
    editorial.css
    icons.json
    icons.mjs
    navigation.json
    menubar.css
    menubar.mjs
    menubar-behaviour.mjs
    footer.css
    footer.mjs
    adapters/astro.mjs
    adapters/worker.mjs
    engineering-standards.md
    engineering-standards.manifest.json
```

Standards-only consumer (`editorial-studio`):

```
<consumer>/
  design-system.lock.json
  scripts/check-design-system.mjs
  src/generated/engineering-standards/
    engineering-standards.md
    engineering-standards.manifest.json
```

## Lock file

`design-system.lock.json` is written by `npm run export:pin` in the canonical
repository. It contains:

- `schemaVersion: 1`, `package` (`design-system` or `engineering-standards`)
- `version`, `designSystemVersion`, `standardsVersion`,
  `layoutContractVersion`
- `sourceRef`, `sourceTreeSha256`, `generatorVersion`
- `manifestSha256` (hash of the generated manifest file)
- `generatedDir`, `checkScript` path + hash + bytes
- `artifacts`: sorted paths relative to `generatedDir` with `sha256` and
  `bytes` (includes the manifest file, excludes the check script which is
  pinned separately via `checkScript`)

Generated files must never be edited by hand. Change canonical source, run
`npm run generate`, release, and update the consumer with a new lock.

## Local check

```bash
node scripts/check-design-system.mjs
# optional explicit root:
node scripts/check-design-system.mjs --root .
# CI trusted-source check (official release manifest):
node scripts/check-design-system.mjs --official-manifest https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/v1.0.0/dist/manifest.json
```

What it verifies:

1. lock shape and safe relative paths;
2. every file exists with the exact bytes/SHA-256 and expected
   `source-ref`/`generator-version` header;
3. generated directory contains exactly the pinned files (no missing/extra);
4. local manifest matches the lock, all manifest artifacts and the check
   script hash;
5. optional `--official-manifest` (file path or HTTPS URL) bytes match
   `manifestSha256` and the manifest agrees with the lock. This catches edits
   to artifacts, local manifest and local lock together.

Without `--official-manifest`, the check performs **no network access**. The
official manifest fetch is a CI/trusted verification step only; consumer
builds and runtime never require the design-system repository.

For standards-only pins, pass
`https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/v1.0.0/dist/engineering-standards.manifest.json`.

The repository is public so public consumer CI can fetch the official release
manifest without secrets. It contains no content, user data, auth/database
logic or secrets. No consumer reads the canonical repository at runtime.

## CI addition

Add a step after dependency install, before/alongside existing gates:

```yaml
- name: Verify pinned design-system artifacts
  run: |
    node scripts/check-design-system.mjs \
      --official-manifest https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/v1.0.0/dist/manifest.json
```

Use the standards manifest URL for `editorial-studio`. The official manifest
URL must identify an immutable release reference: the protected `vX.Y.Z` tag
after release, or an immutable canonical commit SHA containing the approved
release artifacts before the tag is created. Never use a mutable branch URL.
Existing typecheck, test, build, E2E, accessibility, visual and security gates
must remain unchanged and pass.

## Phase 1 verification in each consumer

- `design-system:check` (or the direct Node command) passes on the committed
  pin and fails on a tampered artifact fixture.
- Existing `typecheck`, tests, build and (where present) Playwright E2E/
  visual/accessibility suites still pass unchanged.
- No live page markup/CSS/visual output is switched to shared chrome or
  editorial CSS in Phase 1.
- Learning/Mysteries content is untouched.

## Update and rollback

See `docs/versioning-and-release.md`. Update one consumer at a time with a
dedicated PR; rollback by reverting that consumer's pin PR and rerunning
check/build.
