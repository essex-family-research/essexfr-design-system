/**
 * Safe SVG icon validation and rendering.
 *
 * This module has no runtime imports so the generator can emit it directly
 * into dist/icons.mjs with the canonical registry inlined.
 */
export interface IconDefinition {
  id: string
  paths: string
  source: string
  licence: string
}

export type IconRegistry = Record<string, IconDefinition>

export interface IconRenderOptions {
  size?: number | string
  className?: string
  title?: string
  label?: string
}

const ICON_ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const ALLOWED_ELEMENTS = new Set([
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
])
const ALLOWED_ATTRIBUTES = new Set([
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'width',
  'height',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
])
const ELEMENT_PATTERN = /^<([a-z]+)((?:\s+[a-z-]+="[^"<>]*")*)\s*\/>$/
const ATTRIBUTE_PATTERN = /\s+([a-z-]+)="([^"<>]*)"/g
const PATH_DATA_PATTERN = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/
const NUMBER_ATTRIBUTES = new Set([
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'width',
  'height',
  'x1',
  'y1',
  'x2',
  'y2',
])
const FORBIDDEN_TEXT =
  /(?:<script|javascript:|data:|url\s*\(|https?:\/\/|on[a-z]+\s*=|style\s*=|href\s*=)/i
const SUBSTITUTE_GLYPHS = ['\u2630', '\u21e4', '\u21e5', '\u2195', '\u{1F5FF}']

function validateElementText(paths: string): string[] {
  const errors: string[] = []
  if (!paths.trim()) return ['paths must not be empty']
  if (FORBIDDEN_TEXT.test(paths))
    return ['paths contains a forbidden script, event, URL or style pattern']
  const elements = paths.match(/<[^>]+>/g) ?? []
  if (elements.join('') !== paths) {
    errors.push('paths must contain only self-closing SVG geometry elements without text')
    return errors
  }
  for (const element of elements) {
    const match = ELEMENT_PATTERN.exec(element)
    if (!match) {
      errors.push(`malformed SVG element: ${element}`)
      continue
    }
    const tag = match[1]!
    if (!ALLOWED_ELEMENTS.has(tag)) {
      errors.push(`SVG element <${tag}> is not allowed`)
      continue
    }
    const attrText = match[2] ?? ''
    let consumed = 0
    for (const attrMatch of attrText.matchAll(ATTRIBUTE_PATTERN)) {
      consumed += attrMatch[0].length
      const name = attrMatch[1]!
      const value = attrMatch[2]!
      if (!ALLOWED_ATTRIBUTES.has(name)) {
        errors.push(`SVG attribute ${name} is not allowed`)
      }
      if (NUMBER_ATTRIBUTES.has(name) && !/^-?\d+(?:\.\d+)?$/.test(value)) {
        errors.push(`SVG attribute ${name} must be numeric`)
      }
      if (name === 'd') {
        if (!PATH_DATA_PATTERN.test(value) || !/^[Mm]/.test(value)) {
          errors.push('path d attribute must use safe SVG path data starting with M or m')
        }
      }
      if (name === 'points' && !/^[0-9.,\s-]+$/.test(value)) {
        errors.push('polygon/polyline points must be numeric coordinates')
      }
    }
    if (consumed !== attrText.length) {
      errors.push(`malformed attributes in SVG element: ${element}`)
    }
  }
  return errors
}

/**
 * Validate registry metadata and geometry. Returns every error found.
 */
export function validateIconGeometry(viewBox: string, strokeWidth: number): string[] {
  const errors: string[] = []
  if (viewBox !== '0 0 24 24') errors.push(`icon viewBox must be 0 0 24 24, got "${viewBox}"`)
  if (strokeWidth !== 1.7) errors.push(`icon stroke width must be 1.7, got ${strokeWidth}`)
  return errors
}

export function validateIconRegistry(registry: IconRegistry): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  if (!registry || typeof registry !== 'object' || Object.keys(registry).length === 0) {
    return ['icon registry must contain at least one icon']
  }
  for (const [key, icon] of Object.entries(registry)) {
    if (!icon || typeof icon !== 'object') {
      errors.push(`icon ${key} must be an object`)
      continue
    }
    if (!ICON_ID_PATTERN.test(icon.id)) {
      errors.push(`icon key ${key} has invalid id "${icon.id}"`)
    }
    if (key !== icon.id) errors.push(`icon key ${key} must equal its id "${icon.id}"`)
    if (seen.has(icon.id)) errors.push(`duplicate icon id "${icon.id}"`)
    seen.add(icon.id)
    if (!icon.source || !icon.licence) {
      errors.push(`icon ${icon.id} must record source and licence`)
    }
    if (typeof icon.paths !== 'string') {
      errors.push(`icon ${icon.id} paths must be a string`)
      continue
    }
    for (const glyph of SUBSTITUTE_GLYPHS) {
      if (icon.paths.includes(glyph)) errors.push(`icon ${icon.id} uses a substitute glyph`)
    }
    for (const error of validateElementText(icon.paths)) {
      errors.push(`icon ${icon.id}: ${error}`)
    }
  }
  return errors
}

export function escapeXmlAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

export function escapeXmlText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/**
 * Render one registered icon as safe, decorative SVG. Controls supply their
 * own accessible name/tooltip; a title is only emitted when explicitly given.
 */
export function renderIconFromRegistry(
  registry: IconRegistry,
  id: string,
  options: IconRenderOptions = {},
): string {
  if (!ICON_ID_PATTERN.test(id)) throw new Error(`Invalid icon id: ${id}`)
  const icon = registry[id]
  if (!icon) throw new Error(`Unknown icon id: ${id}`)
  const errors = validateIconRegistry({ [id]: icon })
  if (errors.length > 0) throw new Error(`Invalid icon ${id}: ${errors.join('; ')}`)
  const size = options.size ?? 18
  const numericSize = typeof size === 'number' ? String(size) : size
  if (!/^\d+(?:\.\d+)?(?:px)?$/.test(numericSize))
    throw new Error(`Invalid icon size: ${numericSize}`)
  const className = options.className ? ` class="${escapeXmlAttribute(options.className)}"` : ''
  const title = options.title ? `<title>${escapeXmlText(options.title)}</title>` : ''
  const ariaLabel = options.label
    ? ` aria-label="${escapeXmlAttribute(options.label)}" role="img"`
    : ''
  const ariaHidden = options.label ? '' : ' aria-hidden="true"'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${escapeXmlAttribute(numericSize)}" height="${escapeXmlAttribute(numericSize)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false"${ariaHidden}${ariaLabel}${className}>${title}${icon.paths}</svg>`
}

export function hasIconInRegistry(registry: IconRegistry, id: string): boolean {
  return Object.prototype.hasOwnProperty.call(registry, id)
}

export function listIconIdsFromRegistry(registry: IconRegistry): string[] {
  return Object.keys(registry).sort()
}
