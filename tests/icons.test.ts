import test from 'node:test'
import assert from 'node:assert/strict'

import {
  ICON_DISPLAY_SIZES,
  ICON_STROKE_WIDTH,
  ICON_VIEWBOX,
  iconRegistry,
} from '../src/icons/registry.js'
import {
  renderIconFromRegistry,
  validateIconGeometry,
  validateIconRegistry,
  type IconDefinition,
  type IconRegistry,
} from '../src/icons/render.js'
import { importDistModule, readDistJson, readDistText, repoRoot } from './helpers.js'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

interface GeneratedIconsModule {
  ICON_REGISTRY: IconRegistry
  renderIcon(id: string, options?: Record<string, unknown>): string
  hasIcon(id: string): boolean
  listIconIds(): string[]
}

const registry = iconRegistry as unknown as IconRegistry

test('canonical icon registry validates with consistent geometry and metadata', () => {
  assert.deepEqual(validateIconRegistry(registry), [])
  assert.deepEqual(validateIconGeometry(ICON_VIEWBOX, ICON_STROKE_WIDTH), [])
  assert.equal(ICON_VIEWBOX, '0 0 24 24')
  assert.equal(ICON_STROKE_WIDTH, 1.7)
  assert.deepEqual(ICON_DISPLAY_SIZES, { default: 18, ribbon: 22 })
  const ids = Object.keys(registry)
  assert.ok(ids.includes('account'))
  assert.ok(ids.includes('menu'))
  assert.ok(ids.includes('close'))
  assert.ok(ids.includes('list'))
  for (const id of ids) {
    assert.match(id, /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
    const icon = registry[id]!
    assert.equal(icon.id, id)
    assert.ok(icon.source.length > 0)
    assert.ok(icon.licence.length > 0)
  }
})

test('invalid icon geometry and malicious data are rejected', () => {
  assert.ok(validateIconGeometry('0 0 16 16', 1.7).some((error) => error.includes('viewBox')))
  assert.ok(validateIconGeometry('0 0 24 24', 2).some((error) => error.includes('stroke width')))

  const cases: Array<[string, IconDefinition]> = [
    [
      'script',
      {
        id: 'bad',
        paths: '<script>alert(1)</script>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'event hander',
      {
        id: 'bad',
        paths: '<path d="M1 1h2" onclick="alert(1)"/>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'external URL',
      {
        id: 'bad',
        paths: '<path d="M1 1h2" href="https://evil.example/x"/>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'style',
      {
        id: 'bad',
        paths: '<path d="M1 1h2" style="display:none"/>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'glyph substitute',
      {
        id: 'bad',
        paths: '\u2630',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'non-numeric circle',
      {
        id: 'bad',
        paths: '<circle cx="x" cy="8" r="4"/>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
    [
      'bad path data',
      {
        id: 'bad',
        paths: '<path d="alert(1)"/>',
        source: 'fixture',
        licence: 'fixture',
      },
    ],
  ]
  for (const [label, icon] of cases) {
    const errors = validateIconRegistry({ bad: icon })
    assert.ok(errors.length > 0, `${label} must be rejected`)
  }

  assert.ok(
    validateIconRegistry({ bad: { ...registry.menu!, id: 'bad', source: '', licence: '' } }).some(
      (error) => error.includes('source and licence'),
    ),
  )
  assert.ok(
    validateIconRegistry({ bad: { ...registry.menu!, id: 'other' } }).some((error) =>
      error.includes('must equal its id'),
    ),
  )
})

test('render helper emits safe decorative SVG and escapes control text', () => {
  const svg = renderIconFromRegistry(registry, 'menu')
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(svg, /viewBox="0 0 24 24"/)
  assert.match(svg, /stroke-width="1\.7"/)
  assert.match(svg, /stroke="currentColor"/)
  assert.match(svg, /aria-hidden="true"/)
  assert.match(svg, /focusable="false"/)
  assert.equal(svg.includes('<script'), false)

  const labelled = renderIconFromRegistry(registry, 'close', {
    size: 22,
    title: 'Close <now>',
    label: 'Close "viewer" & <script>',
    className: 'icon" onclick="x',
  })
  assert.match(labelled, /<title>Close &lt;now&gt;<\/title>/)
  assert.match(labelled, /aria-label="Close &quot;viewer&quot; &amp; &lt;script&gt;"/)
  assert.match(labelled, /class="icon&quot; onclick=&quot;x"/)
  assert.equal(labelled.includes('<script>'), false)
  assert.throws(() => renderIconFromRegistry(registry, 'missing'), /Unknown icon/)
  assert.throws(() => renderIconFromRegistry(registry, 'Bad ID'), /Invalid icon id/)
  assert.throws(
    () => renderIconFromRegistry(registry, 'menu', { size: 'wide' }),
    /Invalid icon size/,
  )
})

test('generated icons artifacts are deterministic, safe and manifest-listed', async () => {
  const json = readDistJson<{
    meta: { designSystemVersion: string; sourceRef: string }
    viewBox: string
    strokeWidth: number
    sizes: { default: number; ribbon: number }
    icons: IconRegistry
  }>('icons.json')
  assert.equal(json.meta.designSystemVersion, '1.0.0')
  assert.match(json.meta.sourceRef, /^1\.0\.0\+tree\.[0-9a-f]{64}$/)
  assert.equal(json.viewBox, ICON_VIEWBOX)
  assert.equal(json.strokeWidth, ICON_STROKE_WIDTH)
  assert.deepEqual(json.sizes, ICON_DISPLAY_SIZES)
  assert.deepEqual(Object.keys(json.icons).sort(), Object.keys(registry).sort())

  const mod = await importDistModule<GeneratedIconsModule>('icons.mjs')
  assert.equal(mod.hasIcon('menu'), true)
  assert.equal(mod.hasIcon('missing'), false)
  assert.deepEqual(mod.listIconIds(), Object.keys(registry).sort())
  const rendered = mod.renderIcon('menu', { size: 22 })
  assert.match(rendered, /width="22" height="22"/)
  assert.match(rendered, /stroke-width="1\.7"/)

  const manifest = readDistJson<{ artifacts: Array<{ path: string }> }>('manifest.json')
  assert.ok(manifest.artifacts.some((artifact) => artifact.path === 'icons.json'))
  assert.ok(manifest.artifacts.some((artifact) => artifact.path === 'icons.mjs'))
  const iconsMjs = readDistText('icons.mjs')
  assert.equal(iconsMjs.includes('workers.dev'), false)
  assert.equal(iconsMjs.includes('\u2630'), false)

  // Menubar markup uses the registered SVG menu icon instead of a glyph.
  const menubar = readDistText('menubar.mjs')
  assert.match(menubar, /renderIcon\('menu'/)
  assert.equal(menubar.includes('&#9776;'), false)
  assert.equal(menubar.includes('\u2630'), false)

  // Registry source contains no substitute glyphs in geometry.
  const source = readFileSync(join(repoRoot, 'src/icons/registry.ts'), 'utf8')
  for (const glyph of ['\u2630', '\u21e4', '\u21e5', '\u2195']) {
    assert.equal(source.includes(glyph), false)
  }
})
