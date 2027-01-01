/**
 * Canonical shadow and divider tokens.
 */
export interface ShadowToken {
  value: string
  cssVar: string
  source: string
}

export const shadows = {
  card: {
    value: '0 18px 38px rgba(60, 30, 20, 0.12)',
    cssVar: '--efr-shadow-card',
    source: 'static-page global.css --shadow-card',
  },
  divider: {
    value: '1px solid rgba(29, 29, 31, 0.08)',
    cssVar: '--efr-divider',
    source: 'static-page global.css --divider',
  },
  skip: {
    value: '0 1px 2px rgba(32, 24, 27, 0.05), 0 14px 30px -14px rgba(32, 24, 27, 0.16)',
    cssVar: '--efr-shadow-skip',
    source: 'static-page global.css .skip',
  },
} as const satisfies Record<string, ShadowToken>

export type ShadowTokenName = keyof typeof shadows
