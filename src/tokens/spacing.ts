/**
 * Canonical spacing and shell tokens from the verified static-page baseline.
 */
export interface SpacingToken {
  value: string
  cssVar: string
  source: string
}

export const spacing = {
  sectionPad: {
    value: 'clamp(64px, 9vw, 110px)',
    cssVar: '--efr-space-section-pad',
    source: 'static-page global.css --section-pad',
  },
  shellMax: {
    value: '1280px',
    cssVar: '--efr-shell-max',
    source: 'static-page global.css --shell-max',
  },
  shellPad: {
    value: '22px',
    cssVar: '--efr-shell-pad',
    source: 'static-page global.css --shell-pad',
  },
  shellPadSm: {
    value: '16px',
    cssVar: '--efr-shell-pad-sm',
    source: 'static-page global.css --shell-pad-sm',
  },
  shellTop: {
    value: '22px',
    cssVar: '--efr-shell-top',
    source: 'static-page global.css --shell-top',
  },
  shellBottom: {
    value: '22px',
    cssVar: '--efr-shell-bottom',
    source: 'static-page global.css --shell-bottom',
  },
  menubarHeight: {
    value: '52px',
    cssVar: '--efr-menubar-height',
    source: 'static-page Menubar v11 --menubar-h',
  },
  iconDefault: {
    value: '18px',
    cssVar: '--efr-icon-size-default',
    source: 'approved shared chrome icon size',
  },
  iconRibbon: {
    value: '22px',
    cssVar: '--efr-icon-size-ribbon',
    source: 'approved editor ribbon icon size',
  },
} as const satisfies Record<string, SpacingToken>

export type SpacingTokenName = keyof typeof spacing
