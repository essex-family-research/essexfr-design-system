import { colors, EXCLUDED_LEGACY_COLORS } from './colors.js'
import { typography } from './typography.js'
import { spacing } from './spacing.js'
import { radii } from './radii.js'
import { breakpoints } from './breakpoints.js'
import { shadows } from './shadows.js'

export { colors, EXCLUDED_LEGACY_COLORS } from './colors.js'
export { typography } from './typography.js'
export { spacing } from './spacing.js'
export { radii } from './radii.js'
export { shadows } from './shadows.js'
export { breakpoints } from './breakpoints.js'

export interface DesignToken {
  value: string
  cssVar: string
  source: string
}

export interface TokenGroups {
  colors: Record<string, DesignToken>
  typography: Record<string, DesignToken>
  spacing: Record<string, DesignToken>
  radii: Record<string, DesignToken>
  shadows: Record<string, DesignToken>
  breakpoints: Record<string, DesignToken>
}

export const TOKENS: TokenGroups = {
  colors,
  typography,
  spacing,
  radii,
  shadows,
  breakpoints,
}

const REQUIRED_TOKEN_NAMES: Record<keyof TokenGroups, readonly string[]> = {
  colors: [
    'accent',
    'accentBright',
    'ink',
    'title',
    'gray',
    'bg',
    'tile',
    'cream',
    'blue',
    'surface',
    'footerBg',
    'footerText',
    'footerMuted',
    'onAccent',
    'menuBg',
    'articleBody',
  ],
  typography: [
    'fontSans',
    'fontSerif',
    'h1',
    'h2',
    'h3',
    'body',
    'small',
    'kicker',
    'h1Mobile',
    'h2Mobile',
    'h1LineHeight',
    'h2LineHeight',
    'h1LetterSpacing',
    'articleBody',
    'articleLineHeight',
    'articleLede',
  ],
  spacing: [
    'sectionPad',
    'shellMax',
    'shellPad',
    'shellPadSm',
    'shellTop',
    'shellBottom',
    'menubarHeight',
  ],
  radii: ['card', 'figure', 'control', 'pill'],
  shadows: ['card', 'divider'],
  breakpoints: ['mobileMax', 'tabletMin', 'tabletMax', 'desktopMin'],
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const RGBA_COLOR = /^rgba\(\s*\d{1,3},\s*\d{1,3},\s*\d{1,3},\s*(?:0|1|0?\.\d+)\s*\)$/i
const CSS_LENGTH = /^(?:\d+(?:\.\d+)?(?:px|em|rem|vw|vh|%)|clamp\(.+\))$/i

function isValidColor(value: string): boolean {
  return HEX_COLOR.test(value) || RGBA_COLOR.test(value)
}

function isCssLength(value: string): boolean {
  return CSS_LENGTH.test(value)
}

function isPxValue(value: string): number | null {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value)
  return match ? Number(match[1]) : null
}

/**
 * Validate the canonical token groups. Returns human-readable errors instead
 * of throwing so tests and generator callers can report every problem at once.
 */
export function validateTokens(groups: TokenGroups = TOKENS): string[] {
  const errors: string[] = []
  const groupNames = Object.keys(REQUIRED_TOKEN_NAMES) as Array<keyof TokenGroups>

  for (const groupName of groupNames) {
    const group = groups[groupName]
    if (!group || typeof group !== 'object') {
      errors.push(`missing token group: ${groupName}`)
      continue
    }
    for (const name of REQUIRED_TOKEN_NAMES[groupName]) {
      if (!group[name]) errors.push(`missing token: ${groupName}.${name}`)
    }
    for (const [name, token] of Object.entries(group)) {
      if (!token.value || !token.cssVar || !token.source) {
        errors.push(`token ${groupName}.${name} must define value, cssVar and source`)
        continue
      }
      if (!token.cssVar.startsWith('--efr-')) {
        errors.push(`token ${groupName}.${name} cssVar must start with --efr-`)
      }
      if (/(\r|\n)/.test(token.value)) {
        errors.push(`token ${groupName}.${name} value must be a single line`)
      }
    }
  }

  for (const [name, token] of Object.entries(groups.colors ?? {})) {
    if (!isValidColor(token.value)) {
      errors.push(`color token ${name} is not a hex or rgba colour: ${token.value}`)
    }
    for (const excluded of EXCLUDED_LEGACY_COLORS) {
      if (token.value.toLowerCase().includes(excluded)) {
        errors.push(`color token ${name} uses excluded legacy colour ${excluded}`)
      }
    }
  }

  for (const [name, token] of Object.entries(groups.spacing ?? {})) {
    if (!isCssLength(token.value)) errors.push(`spacing token ${name} is not a CSS length`)
  }
  for (const [name, token] of Object.entries(groups.radii ?? {})) {
    if (!isPxValue(token.value)) errors.push(`radius token ${name} must be a px length`)
  }
  for (const [name, token] of Object.entries(groups.breakpoints ?? {})) {
    if (isPxValue(token.value) === null) errors.push(`breakpoint ${name} must be a px length`)
  }
  const mobileMax = isPxValue(groups.breakpoints?.mobileMax?.value ?? '')
  const tabletMin = isPxValue(groups.breakpoints?.tabletMin?.value ?? '')
  const tabletMax = isPxValue(groups.breakpoints?.tabletMax?.value ?? '')
  const desktopMin = isPxValue(groups.breakpoints?.desktopMin?.value ?? '')
  if (
    mobileMax === null ||
    tabletMin === null ||
    tabletMax === null ||
    desktopMin === null ||
    mobileMax !== 760 ||
    tabletMin !== 761 ||
    tabletMax !== 999 ||
    desktopMin !== 1000
  ) {
    errors.push('breakpoints must be mobile <=760, tablet 761-999, desktop >=1000')
  }

  return errors
}

export function assertValidTokens(groups: TokenGroups = TOKENS): void {
  const errors = validateTokens(groups)
  if (errors.length > 0) {
    throw new Error(`Invalid design tokens:\n- ${errors.join('\n- ')}`)
  }
}
