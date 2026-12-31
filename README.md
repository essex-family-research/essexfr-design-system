# Essex Family Research — Shared Design System

Canonical readable source for the shared design tokens, Editorial Layout
Contract styles, SVG icon registry, navigation configuration, Menubar v11,
Footer, thin Astro/Worker SSR adapters, Engineering Standards and the
deterministic artifact generator.

Consumers check in pinned generated artifacts and a lock file; they do not
depend on this repository at runtime or on a private npm registry.

## Quick start

```bash
npm install --ignore-scripts
npm run verify
```

`npm run verify` runs formatting, CSS lint, TypeScript build, unit/validation
tests and the canonical drift check. Change source, run `npm run generate`,
and commit both source and `dist/`.

## Repository visibility policy

The repository is public so consumer CI can verify pinned artifacts against the
official release manifest without secrets. It contains only design source,
generated UI artifacts, public documentation and open-source tooling notices;
it contains no research content, user data, authentication logic, database
logic or secrets. Visibility changes require owner approval.

## Documentation

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/layout-contract.md`](docs/layout-contract.md)
- [`docs/versioning-and-release.md`](docs/versioning-and-release.md)
- [`docs/consumer-integration.md`](docs/consumer-integration.md)
- [`docs/human-maintenance-guide.md`](docs/human-maintenance-guide.md)
- [`docs/engineering-standards.md`](docs/engineering-standards.md)

## Non-goals

No UI adoption in Phase 1, no Cloudflare Worker, no database, no auth/session/
DNS/routing changes, no Jodit ribbon migration (Phase 4), no production deploy.
