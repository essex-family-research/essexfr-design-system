# Editorial Layout Contract v1

Source values: `src/layout/contract.ts`. Shared CSS source:
`src/layout/editorial.css`. Artifact: `dist/editorial.css`.

## Target contract (approved Phase 1)

| Viewport       | Reading Width | Wide Width | Full Width |
| -------------- | ------------: | ---------: | ---------: |
| Desktop 1440px |         800px |     1000px |     1236px |
| Tablet 820px   |         752px |      776px |      776px |
| Mobile 390px   |         358px |      358px |      358px |

- Container maximum: **1280px**.
- Side padding: **22px** on desktop and tablet; **16px** on mobile.
- Breakpoints: mobile ≤ 760px, tablet 761–999px, desktop ≥ 1000px.
- Widths are **responsive limits** (`width: min(var(--efr-article-*), 100%)`),
  not fixed widths. Narrower viewports shrink naturally.
- Full width on desktop is the container content width: 1280 − 2×22 = 1236px.
- Classes/attributes: `.efr-editorial` wrapper, `.efr-article` default reading,
  `.efr-article[data-efr-width="wide"]`, `.efr-article[data-efr-width="full"]`,
  plus `.efr-article-title`, `.efr-article-lede`, `.efr-article-body` and
  figure/table/blockquote/citation primitives using canonical tokens.

<!-- The width-mode attribute accepts reading, wide or full. -->

## Current static-page baseline vs target (Phase 1 records, does not change UI)

| Area                      | Current verified static-page baseline              | Phase 1 target                                                          | Adoption                                  |
| ------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- |
| Learning desktop prose    | `min(760px, calc(78% - 40px))`; 752px below 1000px | Reading/Wide/Full 800/1000/1236 desktop; 752/776/776 tablet; 358 mobile | Phase 2/3 owner-approved visual migration |
| Learning feature figures  | up to 960px; `.fig-pair` 880px                     | Wide/Full modes and figure primitives                                   | Phase 2/3                                 |
| Mysteries                 | intro 760px, TOC 772px, hero/chart 880px           | Shared Reading/Wide/Full limits                                         | Phase 2/3                                 |
| Width modes               | none                                               | `data-efr-width` reading / wide / full                                  | Phase 2/3 adds mode control               |
| Shell container           | 1280px, padding 22/22/16                           | Same                                                                    | Already aligned                           |
| Learning articles content | 21 articles in `src/data/learning/articles.json`   | Unchanged                                                               | No content edit in Phase 1                |

No consumer page imports or applies generated editorial CSS in Phase 1.
Learning/Mysteries content, images, captions, citations and sources are
unchanged.

## Recorded divergences (do not silently migrate)

| Area              | Current divergence                                                                             | Decision                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Wills palette     | blue `#0071e3`, green `#248a3d`                                                                | Excluded from canonical Phase 1 palette; owner-approved migration later                                 |
| Editor accent     | `#7a1f2b`                                                                                      | Excluded from canonical Phase 1 palette; Writing/Editor work is later phase                             |
| Platform tokens   | wrap 1120px, breakpoints 768/960/1120, subtle two-layer card shadow, different body font stack | Recorded for Phase 2+ owner-approved migration; canonical Phase 1 preserves static-page baseline values |
| Footer background | static-page silver gradient, platform `#eceef1`                                                | Shared Footer preserves the static-page gradient tokens; platform adoption reviewed in Phase 2          |

## How to change

1. Edit `src/layout/contract.ts` and `src/layout/editorial.css` together.
2. Update `tests/layout-contract.test.ts` expectations for approved values.
3. Run `npm run verify`.
4. Bump the layout contract version in `src/version.ts` and release notes when
   the approved contract changes; update `docs/human-maintenance-guide.md` if
   the procedure changes.

Changing a width/breakpoint is a contract change: record owner approval and
treat incompatible layout changes as a MAJOR design-system release unless the
release policy explicitly says otherwise.
