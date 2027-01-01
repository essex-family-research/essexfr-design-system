import type { DesignToken, TokenGroups } from './index.js'

/**
 * Recursively sort object keys so generated JSON bytes never depend on
 * insertion order or property ordering in an engine implementation.
 */
export function stableStringify(value: unknown): string {
  return `${JSON.stringify(sortValue(value), null, 2)}\n`
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue)
  if (value && typeof value === 'object') {
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortValue((value as Record<string, unknown>)[key])
    }
    return sorted
  }
  return value
}

function cssVariableLines(group: Record<string, DesignToken>): string[] {
  return Object.keys(group)
    .sort()
    .map((name) => `  ${group[name]!.cssVar}: ${group[name]!.value};`)
}

/**
 * Emit readable CSS custom properties, one declaration per line.
 * No minification and no environment-dependent content.
 */
export function renderTokensCss(tokens: TokenGroups): string {
  const groups = [
    ['Colours', tokens.colors],
    ['Typography', tokens.typography],
    ['Spacing and shell', tokens.spacing],
    ['Border radius', tokens.radii],
    ['Shadows and dividers', tokens.shadows],
    ['Responsive breakpoints', tokens.breakpoints],
  ] as const

  const blocks = groups.map(([title, group]) => {
    return `  /* ${title} */\n${cssVariableLines(group).join('\n')}`
  })
  return `:root {\n${blocks.join('\n\n')}\n}\n`
}

/**
 * Emit a deterministic JSON token tree. Metadata is added by the generator;
 * this helper only renders the token groups and sorted keys.
 */
export function renderTokensJson(tokens: TokenGroups): string {
  return stableStringify(tokens)
}
