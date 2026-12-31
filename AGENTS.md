# AGENTS.md — essexfr-design-system

- This repository is the canonical source of the Essex Family Research Shared
  Design System. Master requirements and phase plans live in
  `essex-family-research/essexfr-platform` (`openspec/`); do not create a second
  requirements source here.
- Engineering Standards: pinned to **v1.0.0** in
  `docs/engineering-standards.md` and generated to
  `dist/engineering-standards.md` /
  `dist/engineering-standards.manifest.json`.
- Work on feature branches only. Never push or merge into `main`; the owner
  approves every merge and every release tag.
- No Cloudflare Worker, database, authentication, DNS or routing changes. This
  repository contains no research content, user data, auth logic or secrets.
- Runtime source must stay readable: no minified CSS/JS source, no UI framework,
  no runtime dependencies, no third-party icon library.
- Run `npm run verify` before pushing. Never edit files under `dist/` by hand;
  change readable source and run `npm run generate`.
- Every dependency needs a reason and a licence entry in
  `THIRD_PARTY_NOTICES.md`.
