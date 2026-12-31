# Changelog

All notable changes to the Essex Family Research Shared Design System are
recorded here. Versions follow Semantic Versioning; release tags are immutable.

## 1.0.0 — 2026-12-31

Initial Phase 1 Shared Design System Foundation.

### Added

- Canonical readable source for colours, typography, spacing, radii, shadows,
  breakpoints and the Editorial Layout Contract v1 (container 1280px, padding
  22/16px, Reading/Wide/Full responsive limits for desktop/tablet/mobile).
- Shared editorial CSS source (`src/layout/editorial.css`) and generated
  artifact (`dist/editorial.css`) for future Phase 2/3 adoption; no consumer
  page is switched in Phase 1.
- Named SVG icon registry (24×24, stroke 1.7, `currentColor`) covering shared
  chrome: account, SVG menu/burger, close, list/TOC, chevron, arrows, external
  link and search; validation rejects scripts, events, URLs, styles and
  substitute glyphs.
- Single navigation configuration seeded from verified static-page Menubar v11
  and Footer, preserving PR #12 relative `/maps/` and `/wills/` links.
- Shared Menubar v11 renderer/CSS/behaviour and Footer renderer/CSS, with
  thin Astro and Worker SSR adapters; no competitor implementation and no live
  UI wiring in Phase 1. Account heading kicker/label are separately
  configurable; the Notifications `›` caret is preserved with an accessible
  name; Phase 2 parity notes are recorded in the Human Maintenance Guide.
- Deterministic generator producing readable artifacts, manifest, sourceRef,
  source-tree hash, generator/layout/standards versions and SHA-256 checksums;
  `npm run generate` and `npm run check` (drift detection). JSON artifacts
  carry `meta.instructions` for regeneration/check/consumer updates.
- Consumer pin export (`npm run export:pin`), lock file format and local
  verifier `check-design-system.mjs` supporting optional trusted
  `--official-manifest` verification in CI without runtime repository access.
- Engineering Standards v1.0.0 publication (`dist/engineering-standards.md`,
  `dist/engineering-standards.manifest.json`) and generated pins for all four
  consumers (separate PRs).
- Full Phase 1 test matrix, CI workflow, Human Maintenance Guide and rollback
  documentation.

### Consumer actions

- No website UI, content, authentication, database, DNS or routing change.
- Pin the release artifacts/lock and verify against the official release
  manifest in CI (see `docs/consumer-integration.md`). Update each consumer in
  a separate PR.
