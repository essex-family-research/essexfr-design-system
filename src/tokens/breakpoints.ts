/**
 * Canonical responsive breakpoints for Editorial Layout Contract v1.
 */
export interface BreakpointToken {
  value: string
  cssVar: string
  source: string
}

export const breakpoints = {
  mobileMax: {
    value: '760px',
    cssVar: '--efr-breakpoint-mobile-max',
    source: 'Editorial Layout Contract v1',
  },
  tabletMin: {
    value: '761px',
    cssVar: '--efr-breakpoint-tablet-min',
    source: 'Editorial Layout Contract v1',
  },
  tabletMax: {
    value: '999px',
    cssVar: '--efr-breakpoint-tablet-max',
    source: 'Editorial Layout Contract v1',
  },
  desktopMin: {
    value: '1000px',
    cssVar: '--efr-breakpoint-desktop-min',
    source: 'Editorial Layout Contract v1',
  },
} as const satisfies Record<string, BreakpointToken>

export type BreakpointTokenName = keyof typeof breakpoints
