# Human Maintenance Guide

This guide lets a developer operate the Shared Design System without an AI
agent. Commands run from the repository root unless stated otherwise. `dist/`
is generated: change readable source, then run `npm run generate`; never edit
`dist/` by hand.

## 0. Find the official source and verify setup

- Canonical repository: `https://github.com/essex-family-research/essexfr-design-system`
- Requirements and phase plans: `essex-family-research/essexfr-platform`
  `openspec/` (master source). Do not create a second requirements source here.
- Design source map: `docs/architecture.md`.
- Initial setup:

  ```bash
  npm install --ignore-scripts
  npm run verify
  ```

What runs: Prettier check, Stylelint, TypeScript build, `node:test` suite,
canonical generator drift check. All must pass before pushing.

## 1. Change a colour token

1. Edit `src/tokens/colors.ts` (token name, value, `cssVar`, `source`).
2. Do not add excluded legacy accents (`#0071e3`, `#248a3d`, `#7a1f2b`) to
   the canonical palette without owner approval and a recorded migration plan.
3. Run `npm run generate` and `npm run verify`.
4. Tests: `tests/tokens.test.ts` validates required names/values/palette and
   `tests/version-checksum.test.ts` verifies checksums/headers.

Changing an existing approved colour value is a visual contract change: get
owner approval and record it in `CHANGELOG.md` (and bump version per
`docs/versioning-and-release.md`).

## 2. Change typography

1. Edit `src/tokens/typography.ts`.
2. For editorial presentation also edit `src/layout/editorial.css` if a rule
   uses the type scale directly.
3. Run `npm run generate && npm run verify`.
4. Tests: `tests/tokens.test.ts`, `tests/editorial-css.test.ts`.

## 3. Change article container size or padding

1. Edit `src/layout/contract.ts` (`containerMax`, `padding`) and
   `src/layout/editorial.css` (`--efr-editorial-container`,
   `--efr-editorial-padding`) together.
2. Update `tests/layout-contract.test.ts` expected values and the approved
   table in `docs/layout-contract.md`.
3. Run `npm run verify`.
4. Record owner approval; this is a layout contract change (bump
   `LAYOUT_CONTRACT_VERSION` and `DESIGN_SYSTEM_VERSION` if incompatible).

## 4. Change Reading / Wide / Full widths or breakpoints

1. Edit `src/layout/contract.ts` (`widths`, `breakpoints`) and matching values
   and media queries in `src/layout/editorial.css`.
2. Update `tests/layout-contract.test.ts`, `tests/editorial-css.test.ts` and
   the table in `docs/layout-contract.md`.
3. Run `npm run verify`.
4. Widths must remain responsive limits (`min(var(...), 100%)`), not fixed
   widths; mobile/tablet/desktop values must not exceed available width at the
   reference viewports.

## 5. Add, edit, remove or reorder a menu item

All Menubar v11, mobile panel and account navigation come from
`src/navigation/config.ts`; renderers only read that configuration.

1. Edit the relevant entry under `primary`, `megas.collections`,
   `megas.mysteries`, `labels` or `footer` in
   `src/navigation/config.ts`.
2. Preserve PR #12 relative `/maps/` and `/wills/` targets unless an owner
   approval changes navigation.
3. Never hardcode preview or production auth URLs in the config. Links that
   need the consumer's Community URL use `hrefPlaceholder: 'community'`;
   the renderer substitutes `model.auth.communityUrl`.
4. Run `npm run generate && npm run verify`.
5. Tests: `tests/navigation.test.ts` (order/groups/PR #12 links),
   `tests/menubar-footer.test.ts` (markup, ARIA/inert, active state, escaping).

## 6. Edit Menubar v11

- Markup: `src/menubar/render.ts` — reuse approved Menubar v11 structure,
  classes, ARIA and panel IDs; do not create a competing Menubar.
- CSS: `src/menubar/menubar.css` — readable, scoped under `.site-header`.
- Behaviour: `src/menubar/behaviour.ts` — preserve hover/click, outside click,
  Escape focus return, `inert`, mobile panel, page-behind hook and the real
  session hook. Do not probe auth endpoints or fabricate a login.
- After editing run `npm run generate && npm run verify`.
- Tests: `tests/menubar-footer.test.ts` (parity, safety, adapter parity) and
  `tests/menubar-footer.test.ts` CSS/behaviour contract.

Recorded Menubar/Footer differences from the static-page source to re-check in
Phase 2 visual QA:

- The burger uses the SVG `menu` icon (`renderIcon('menu')`) instead of the
  static page's `&#9776;` glyph, per the approved icon system. The account
  avatar uses the `account` SVG. No Unicode/emoji icon fallback is allowed.
- The renderer adds `data-default-name` (custom account label preservation)
  and `data-session-state` (`guest`/`authenticated`); CSS and behaviour still
  set `body.logged` for the dormant session hook, so both states work.
- The account heading kicker (`labels.accountKicker`, default `Account`) and
  account label (`labels.accountHeading`, default `Your account`) are separate
  configurable labels; the Notifications link keeps the v11 `›` caret with
  `aria-hidden` so the accessible name stays "Notifications".
- Auth/Community URLs come from the consumer `ChromeModel.auth`; preview or
  production URLs are never embedded in artifacts.
- The duplicate hidden `.foot-links` nav is not recreated; the Explore/About/
  Sources columns remain the single Footer link presentation.
- `.site-header + .page-behind` blur rules live in `menubar.css` (static-page
  kept them in `global.css`); consumers adopting shared chrome must not load
  duplicate rules. PR #12 relative `/maps/` and `/wills/` links are preserved.

## 7. Edit Footer

- Markup: `src/footer/render.ts`; CSS: `src/footer/footer.css`; content/links:
  `footer` in `src/navigation/config.ts`.
- Keep the approved structure: brand, Explore/About/Sources columns and note.
  Do not reintroduce a hidden duplicate link row.
- Run `npm run generate && npm run verify`.
- Tests: `tests/menubar-footer.test.ts` and `tests/navigation.test.ts`.

## 8. Add or replace an icon

1. Add an entry to `src/icons/registry.ts` with a stable kebab-case `id`,
   self-closing SVG geometry in `paths`, `source` and `licence`. Use the
   fixed 24×24 viewBox, stroke 1.7, round caps/joins and `currentColor`.
2. If replacing an existing icon, reuse the same id and keep the old geometry
   only if semantically correct. Reuse existing static-page/editor paths where
   appropriate; do not add an icon library.
3. Never use emoji/Unicode glyphs (for example menu/indent/line-spacing
   substitutes) for icons. Intentional typographic marks (B/I/U/S, x₂/x²) are
   handled by the owning control, not as substitute icons.
4. Run `npm run generate && npm run verify`.
5. Tests: `tests/icons.test.ts` validates IDs/source/licence/geometry,
   rejects scripts/events/external URLs/styles/glyphs, and checks safe render
   escaping. `icons.json` and `icons.mjs` are generated and manifest-listed.

The Menubar burger uses `renderIcon('menu')`; the account/avatar uses
`renderIcon('account')`. Add a test fixture/use in `tests/icons.test.ts` if the
new icon is part of shared chrome. Full Jodit ribbon icons are **pending Phase
4**; use this same registry then.

## 9. Regenerate and check artifacts

```bash
npm run generate   # compile source, write dist/
npm run check      # compile source, compare against dist/; fails on drift
npm run verify     # format + CSS lint + tests + drift check
```

`npm run check` fails on missing, modified, stale or extra files in `dist/`,
and on manifest/checksum/version/header mismatch. `tokens.json`, `icons.json`
and `navigation.json` include `meta.instructions` with the regenerate, check
and consumer-update commands; `manifest.json` and
`engineering-standards.manifest.json` carry the same instructions.

## 10. Release a new design-system version

Follow `docs/versioning-and-release.md` exactly:

1. Update version(s) in `src/version.ts` and `package.json`, and
   `CHANGELOG.md`.
2. `npm run generate && npm run verify`.
3. Open a feature-branch PR; owner approval is required before merge. Never
   push/merge to `main` yourself.
4. After owner approval/merge, create the immutable tag `vX.Y.Z` on the
   approved commit and publish the GitHub Release manifest files.
5. Consumers update independently through separate PRs.

## 11. Update a consumer repository

From `essexfr-design-system` at the approved release tag/branch:

```bash
npm run export:pin -- --consumer ../static-page
npm run export:pin -- --consumer ../collections
npm run export:pin -- --consumer ../platform
npm run export:pin -- --consumer ../editorial-studio --mode engineering-standards
```

This copies `dist/` artifacts and `scripts/check-design-system.mjs` into the
consumer and writes `design-system.lock.json`. Use the real local path for
each consumer checkout. Do not wire UI in Phase 1.

In the consumer:

```bash
node scripts/check-design-system.mjs --root .
node scripts/check-design-system.mjs --root . \
  --official-manifest https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/v1.0.0/dist/manifest.json
```

For `editorial-studio` use the standards manifest URL:

```text
https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/v1.0.0/dist/engineering-standards.manifest.json
```

Run the consumer's existing `typecheck`, tests, build and (where present)
Playwright/E2E/visual/accessibility/security checks. Open a dedicated consumer
PR; never combine across repositories. The official manifest URL is a
CI-time trusted check only, not a runtime/build dependency. The local check
without `--official-manifest` must perform no network access.

## 12. Check drift

- Canonical: `npm run check` (CI also runs `npm run verify`).
- Consumer local: `node scripts/check-design-system.mjs --root .` — verifies
  lock, headers, files, local manifest and check-script checksum offline.
- Consumer CI trusted: add `--official-manifest <release URL>` so editing
  artifacts + local manifest + lock together is caught.
- Optional manual audit: compare `design-system.lock.json` across consumer
  checkouts; no runtime service is needed.

## 13. Roll back a version

- Consumer: revert that consumer's pin/artifacts PR (or restore the previous
  `src/generated/...`, `scripts/check-design-system.mjs` and
  `design-system.lock.json`), then rerun `node scripts/check-design-system.mjs`
  and the consumer build/tests. Other consumers and canonical releases are
  untouched. Tested by `tests/rollback.test.ts`.
- Canonical: revert source change on a new feature branch, regenerate with
  `npm run generate`, verify, release a new version. Never rewrite an
  immutable tag.
- No database migration, content rollback or Worker rollback is introduced by
  Phase 1.

## 14. Worker build, deploy and rollback (consumer repositories)

The design system is not a Worker and has no deploy workflow. Consumer Worker
builds/deploys stay with each repository's existing reviewed workflow. For
every pin update: run the consumer's existing typecheck/tests/build and
`design-system:check` (plus the trusted CI step), and never add a production
route, custom domain, database migration, auth/DNS/routing change or secret to
this repository.

| Repository         | Build / local validation                                                                                                            | Preview / production deploy                                                                                                            | Rollback                                                                                                                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `static-page`      | `pnpm format:check && pnpm lint:css && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e`; pin check                       | Existing `.github/workflows/preview-deploy.yml` after merge to `main` (preview Worker only); no production deploy from this repository | Revert the pin PR and rerun pin check/build/E2E; redeploy the previous approved preview commit through the existing workflow                                                                 |
| `collections`      | `npm run typecheck && npm run test:unit && npm run build && npm run test:e2e && npm run bundle:validate`; pin check                 | Production via existing Cloudflare Workers Builds after owner-approved merge; GitHub Actions does not deploy production                | Dry-run rollback only with `npm run ci:rollback`; `--execute` only under an owner-approved incident and its safety guards; otherwise revert the pin PR and redeploy previous approved commit |
| `essexfr-platform` | `pnpm typecheck && pnpm test && pnpm build && pnpm exec wrangler deploy --dry-run --config wrangler.preview.jsonc`; pin check       | Existing `.github/workflows/preview-deploy.yml` preview only; no production route/domain without owner approval                        | Revert the pin PR, rerun gates, redeploy previous approved preview commit through existing workflow                                                                                          |
| `editorial-studio` | `pnpm typecheck && pnpm test && pnpm build && pnpm exec wrangler deploy --dry-run --config wrangler.preview.jsonc`; standards check | Existing `.github/workflows/preview-deploy.yml` preview only; database migrations are separate and require owner approval              | Revert the standards pin PR and redeploy previous approved preview commit; no database/content rollback is needed for a pin update                                                           |

A design-system pin adds no runtime service; rolling back a pin must not touch
another repository, database schema, Learning/Mysteries content or production
routing. Confirm the pin check and existing smoke/E2E tests pass after any
rollback. Never auto-merge or deploy production for a design-system change.

## 15. Phase 1 verification commands (per PR)

```bash
cd essexfr-design-system && npm run verify
# consumer repositories: design-system pin check + existing gates
```

For each consumer PR record the exact final head SHA, check output, existing
typecheck/test/build/E2E/accessibility/visual/security results, and
Independent QA result from a separate agent. Do not merge without owner
approval.

## 16. Pending later-phase procedures (not delivered in Phase 1)

The following are intentionally **not implemented yet** and must not be
described as delivered:

- Phase 2: switching consumer pages to shared Menubar/Footer, real auth/session
  and sign-out integration, Platform sidebar coexistence, owner-approved
  visual comparison.
- Phase 3: Jodit Workspace Foundation adoption of editorial CSS.
- Phase 4+: full Jodit ribbon icon registry migration, Jodit button/command
  editing, editorial blocks, validation, E2E/visual-baseline procedures for
  the Writing/Editor.
- Phase 9: optional AI assistance requires separate approval and is not a
  blocker for mandatory Phases 0–8.

When those phases start, add their exact source files, commands and tests to
this guide rather than documenting speculative behaviour now.
