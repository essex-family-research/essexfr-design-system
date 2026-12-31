/**
 * Named SVG icon registry.
 *
 * Every icon uses a 24x24 viewBox, stroke 1.7, round caps/joins and
 * currentColor. `paths` contains only self-closing SVG geometry elements;
 * scripts, event attributes, styles and external URLs are rejected by
 * src/icons/render.ts validation.
 *
 * Phase 1 covers shared chrome and navigation. Full Jodit ribbon icons are
 * migrated in Phase 4 through the same registry.
 */
export const ICON_VIEWBOX = '0 0 24 24'
export const ICON_STROKE_WIDTH = 1.7
export const ICON_DISPLAY_SIZES = {
  default: 18,
  ribbon: 22,
} as const

export interface IconDefinition {
  id: string
  paths: string
  source: string
  licence: string
}

export const iconRegistry = {
  account: {
    id: 'account',
    paths:
      '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.6-3.8 4.6-5.5 7.5-5.5s5.9 1.7 7.5 5.5"/>',
    source: 'static-page Menubar v11 avatar SVG geometry, normalised to stroke 1.7',
    licence: 'Project-owned — Essex Family Research',
  },
  menu: {
    id: 'menu',
    paths: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
    source: 'shared chrome SVG burger replacing the Unicode menu glyph',
    licence: 'Project-owned — Essex Family Research',
  },
  close: {
    id: 'close',
    paths: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    source: 'static-page image viewer close icon geometry, normalised to stroke 1.7',
    licence: 'Project-owned — Essex Family Research',
  },
  list: {
    id: 'list',
    paths:
      '<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    source: 'shared reader table-of-contents control',
    licence: 'Project-owned — Essex Family Research',
  },
  'chevron-down': {
    id: 'chevron-down',
    paths: '<path d="M5 9l7 7 7-7"/>',
    source: 'shared navigation disclosure indicator',
    licence: 'Project-owned — Essex Family Research',
  },
  'arrow-left': {
    id: 'arrow-left',
    paths: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    source: 'shared reader previous control',
    licence: 'Project-owned — Essex Family Research',
  },
  'arrow-right': {
    id: 'arrow-right',
    paths: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    source: 'shared reader next control',
    licence: 'Project-owned — Essex Family Research',
  },
  'external-link': {
    id: 'external-link',
    paths:
      '<path d="M14 5h5v5"/><path d="M10 14L19 5"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    source: 'shared navigation external-link indicator',
    licence: 'Project-owned — Essex Family Research',
  },
  search: {
    id: 'search',
    paths: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    source: 'shared navigation search control',
    licence: 'Project-owned — Essex Family Research',
  },
} as const satisfies Record<string, IconDefinition>

export type IconId = keyof typeof iconRegistry
