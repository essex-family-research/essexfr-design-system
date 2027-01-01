import test from 'node:test'
import assert from 'node:assert/strict'

import {
  EXCLUDED_LEGACY_COLORS,
  TOKENS,
  colors,
  spacing,
  typography,
  validateTokens,
  type TokenGroups,
} from '../src/tokens/index.js'
import { renderTokensCss, renderTokensJson } from '../src/tokens/emit.js'
import { ICON_DISPLAY_SIZES } from '../src/icons/registry.js'
import { readDistText } from './helpers.js'

test('canonical tokens validate and preserve the approved baseline values', () => {
  assert.deepEqual(validateTokens(), [])
  assert.equal(colors.accent.value, '#8b071c')
  assert.equal(colors.accentBright.value, '#a81735')
  assert.equal(colors.ink.value, '#1d1d1f')
  assert.equal(colors.gray.value, '#5f5f64')
  assert.equal(colors.bg.value, '#fbfbfd')
  assert.equal(colors.blue.value, '#0066cc')
  assert.equal(spacing.shellMax.value, '1280px')
  assert.equal(spacing.shellPad.value, '22px')
  assert.equal(spacing.shellPadSm.value, '16px')
  assert.equal(spacing.menubarHeight.value, '52px')
  assert.equal(typography.h1.value, 'clamp(34px, 7vw, 76px)')
  assert.equal(typography.articleBody.value, '19px')
  assert.equal(typography.articleLede.value, '21px')
  assert.equal(TOKENS.radii.card!.value, '18px')
  assert.equal(TOKENS.radii.figure!.value, '10px')
  assert.equal(TOKENS.shadows.card!.value, '0 18px 38px rgba(60, 30, 20, 0.12)')
})

test('canonical palette excludes Wills and editor legacy accents', () => {
  assert.deepEqual([...EXCLUDED_LEGACY_COLORS], ['#0071e3', '#248a3d', '#7a1f2b'])
  const serialized = JSON.stringify(TOKENS.colors).toLowerCase()
  for (const excluded of EXCLUDED_LEGACY_COLORS) {
    assert.equal(
      serialized.includes(excluded),
      false,
      `excluded colour must not be canonical: ${excluded}`,
    )
  }
})

test('icon sizes are tied to canonical spacing tokens', () => {
  assert.equal(spacing.iconDefault.value, `${ICON_DISPLAY_SIZES.default}px`)
  assert.equal(spacing.iconRibbon.value, `${ICON_DISPLAY_SIZES.ribbon}px`)
})

test('invalid token fixtures fail validation with clear errors', () => {
  const missing: TokenGroups = {
    ...TOKENS,
    colors: { ...TOKENS.colors },
    spacing: { ...TOKENS.spacing },
  }
  delete (missing.colors as Record<string, unknown>).accent
  assert.ok(validateTokens(missing).some((error) => error.includes('missing token: colors.accent')))

  const badColor: TokenGroups = {
    ...TOKENS,
    colors: {
      ...TOKENS.colors,
      accent: { ...TOKENS.colors.accent!, value: 'red' },
    },
  }
  assert.ok(validateTokens(badColor).some((error) => error.includes('not a hex or rgba colour')))

  const excluded: TokenGroups = {
    ...TOKENS,
    colors: {
      ...TOKENS.colors,
      accent: { ...TOKENS.colors.accent!, value: '#0071e3' },
    },
  }
  assert.ok(validateTokens(excluded).some((error) => error.includes('excluded legacy colour')))

  const badBreakpoints: TokenGroups = {
    ...TOKENS,
    breakpoints: {
      ...TOKENS.breakpoints,
      mobileMax: { ...TOKENS.breakpoints.mobileMax!, value: '900px' },
    },
  }
  assert.ok(validateTokens(badBreakpoints).some((error) => error.includes('breakpoints must be')))
})

test('token emission is readable CSS and deterministic sorted JSON', () => {
  const css = renderTokensCss(TOKENS)
  assert.match(css, /^:root \{\n/)
  assert.match(css, /^  --efr-color-accent: #8b071c;$/m)
  assert.match(css, /^  --efr-shell-max: 1280px;$/m)
  assert.ok(css.split('\n').length > 40)
  assert.equal(css.includes('--efr-color-accent:#8b071c'), false, 'CSS must not be minified')
  assert.equal(css, renderTokensCss(TOKENS))

  const json = renderTokensJson(TOKENS)
  assert.equal(json, renderTokensJson(TOKENS))
  const parsed = JSON.parse(json) as { colors: { accent: { value: string } } }
  assert.equal(parsed.colors.accent.value, '#8b071c')
  const keys = Object.keys(parsed.colors)
  assert.deepEqual(keys, [...keys].sort())
})

test('generated tokens artifacts carry metadata and match source', () => {
  const css = readDistText('tokens.css')
  assert.match(css, /source-ref: 1\.0\.0\+tree\.[0-9a-f]{64}/)
  assert.match(css, /--efr-color-accent: #8b071c;/)
  const json = JSON.parse(readDistText('tokens.json')) as {
    meta: { designSystemVersion: string; sourceRef: string }
    tokens: TokenGroups
  }
  assert.equal(json.meta.designSystemVersion, '1.0.0')
  assert.match(json.meta.sourceRef, /^1\.0\.0\+tree\.[0-9a-f]{64}$/)
  assert.equal(json.tokens.colors.accent?.value, '#8b071c')
})
