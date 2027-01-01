# Third-Party Notices

The design-system repository has **no runtime dependencies** and does not
publish an npm package. The following development-only tools are used to
type-check, format, lint and test readable source code:

| Package                     | Version | Purpose                                                       | Licence    |
| --------------------------- | ------: | ------------------------------------------------------------- | ---------- |
| `typescript`                |   5.9.3 | Strict TypeScript compilation for source, generator and tests | Apache-2.0 |
| `prettier`                  |   3.6.2 | Deterministic source formatting checks                        | MIT        |
| `stylelint`                 | 16.23.1 | Readable CSS linting                                          | MIT        |
| `stylelint-config-standard` |  39.0.1 | Standard CSS lint rules                                       | MIT        |
| `@types/node`               | 22.18.0 | Node.js type definitions for TypeScript                       | MIT        |

No third-party icon library, UI framework or runtime package is included.
Icon geometry is project-owned and recorded in `src/icons/registry.ts`.
