/**
 * Canonical border-radius tokens.
 */
export interface RadiusToken {
  value: string
  cssVar: string
  source: string
}

export const radii = {
  card: {
    value: '18px',
    cssVar: '--efr-radius-card',
    source: 'static-page global.css --radius-card',
  },
  figure: {
    value: '10px',
    cssVar: '--efr-radius-figure',
    source: 'static-page global.css --radius-fig',
  },
  control: {
    value: '12px',
    cssVar: '--efr-radius-control',
    source: 'approved platform control radius',
  },
  pill: {
    value: '999px',
    cssVar: '--efr-radius-pill',
    source: 'static-page pill controls',
  },
} as const satisfies Record<string, RadiusToken>

export type RadiusTokenName = keyof typeof radii
