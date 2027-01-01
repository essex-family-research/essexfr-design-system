# Versioning and Release

## Versions

| Version               | Source                                                   | Meaning                                                           |
| --------------------- | -------------------------------------------------------- | ----------------------------------------------------------------- |
| Design System         | `src/version.ts` `DESIGN_SYSTEM_VERSION`, `package.json` | Semver of tokens, icons, navigation, renderers, CSS and artifacts |
| Generator             | `src/version.ts` `GENERATOR_VERSION`                     | Semver of generator output format/behaviour                       |
| Layout Contract       | `src/version.ts` `LAYOUT_CONTRACT_VERSION`               | Semver of the approved editorial layout contract                  |
| Engineering Standards | `src/version.ts` `STANDARDS_VERSION`                     | Semver of canonical Engineering Standards publication             |

- **MAJOR**: breaking token, layout, markup, renderer or artifact-contract
  change.
- **MINOR**: additive tokens, icons, navigation entries or components.
- **PATCH**: fixes that do not change contracts.
- Release tags are `vX.Y.Z` and **immutable**. Never move or delete a tag.
- `sourceRef` in artifacts/manifests is deterministic:
  `X.Y.Z+tree.<sourceTreeSha256>`. The source-tree hash covers sorted files
  under `src/` plus `docs/engineering-standards.md` with LF-normalised bytes.
  Artifacts deliberately do not embed a git commit SHA or timestamp. The git
  tag `vX.Y.Z` and GitHub Release record the commit that produced the release.

## Releasing a version

1. Update readable source (and `docs/engineering-standards.md` if Standards
   changed).
2. Update `DESIGN_SYSTEM_VERSION` (and `GENERATOR_VERSION`/layout/standards
   versions if applicable) in `src/version.ts` and `package.json`.
3. Update `CHANGELOG.md` with what changed and required consumer actions.
4. Run `npm run generate` and commit both source and `dist/`.
5. Run `npm run verify`; all gates must pass without skipped/weakened tests.
6. Obtain owner approval for the feature-branch PR. Work stays on a feature
   branch; never push or merge into `main` without owner approval.
7. After merge, the owner approves creating the immutable tag on the approved
   commit (release automation, if added, must only act on owner-approved tags):
   `git tag vX.Y.Z <approved-commit>` and push the tag.
8. Publish the GitHub Release with the `dist/manifest.json`,
   `dist/engineering-standards.manifest.json` and source commit reference.
   Consumers verify against
   `https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/vX.Y.Z/dist/manifest.json`
   (and the standards manifest where applicable) without any repository
   secret.
9. Before the immutable tag exists, a consumer CI may verify against an
   immutable commit SHA URL on the canonical repository that contains the
   approved release commit/manifests. Never point CI at a mutable branch URL.
   After the tag is created and verified, switch consumer CI/docs from the
   pre-release commit SHA to the `vX.Y.Z` tag URL. If the owner merged with a
   merge/squash commit, verify the actual release commit and its artifacts
   first; do not assume the PR head SHA is the merged commit.

## Consumer pin

Each consumer repository commits:

- `src/generated/design-system/` (UI consumers) or
  `src/generated/engineering-standards/` (backend-only consumer), copied from
  the chosen release `dist/`;
- `scripts/check-design-system.mjs` (copied from `dist/check-design-system.mjs`);
- `design-system.lock.json` recording exact version/source/tree/generator/
  layout/standards fields, `manifestSha256`, the artifact checksums/byte counts
  and the check-script checksum.

A consumer build/test/deploy uses only its repository content and the pinned
artifacts. No runtime network call to this repository is allowed. CI runs the
local check and, in addition, passes the official release manifest URL via
`--official-manifest` so editing artifacts, local manifest and lock together
is still detected.

## Update a consumer

1. In this repository check out the approved release tag `vX.Y.Z` and run
   `npm ci --ignore-scripts && npm run verify`.
2. From an external shell (or this repository) run the export helper:

   ```bash
   npm run export:pin -- --consumer ../static-page
   # backend-only Standards pin:
   npm run export:pin -- --consumer ../editorial-studio --mode engineering-standards
   ```

   This copies the pinned artifacts, the check script and writes
   `design-system.lock.json`. It is a developer command, not a runtime
   dependency.

3. Inspect the consumer diff; no page UI should change in Phase 1.
4. Update consumer documentation/AGENTS/OpenSpec pins if the release changed
   them.
5. Run consumer checks (see `docs/consumer-integration.md`) and open a
   dedicated consumer PR. Each repository updates independently.

## Rollback

- **Consumer rollback**: revert the consumer PR (or restore the previous
  `src/generated/...`, `scripts/check-design-system.mjs` and
  `design-system.lock.json` commit) and rerun the consumer check/build. No
  canonical repository, Worker, database or content rollback is involved.
  Other consumers are unaffected.
- **Canonical rollback**: revert the faulty source/generator change on a new
  branch, regenerate deterministic `dist/` and publish a new PATCH/MINOR/MAJOR
  release. Never rewrite an immutable tag.
- **Phase 1 rollback**: no runtime/schema/auth/DNS/routing data changed; the
  canonical repo can be archived/removed only by owner decision after
  consumers are reverted. The same source/artifacts can move to the documented
  fallback `essexfr-platform/design-system/` without runtime impact.

## Release checklist

- [ ] `npm run verify` passes (format, CSS lint, build, tests, drift check)
- [ ] version fields agree with `package.json`
- [ ] `CHANGELOG.md` updated with consumer actions
- [ ] owner approval recorded on exact PR head SHA
- [ ] immutable tag created only after owner approval
- [ ] consumer PRs reference the released tag
- [ ] no production deploy, auth/session/DNS/routing/database change
