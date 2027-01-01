/**
 * Canonical colour tokens.
 *
 * Values preserve the verified static-page baseline (global.css and the
 * Menubar v11 / Footer implementations) plus the approved neutral semantic
 * tokens already used by essexfr-platform. Wills blue #0071e3, Wills green
 * #248a3d and the editor accent #7a1f2b are deliberately excluded; their
 * migration is a later owner-approved phase.
 */
export interface ColorToken {
  value: string
  cssVar: string
  source: string
}

export const colors = {
  accent: {
    value: '#8b071c',
    cssVar: '--efr-color-accent',
    source: 'static-page global.css --red',
  },
  accentBright: {
    value: '#a81735',
    cssVar: '--efr-color-accent-bright',
    source: 'static-page global.css --red-bright',
  },
  accentHover: {
    value: '#9d1628',
    cssVar: '--efr-color-accent-hover',
    source: 'static-page Menubar v11 navigation hover',
  },
  ink: {
    value: '#1d1d1f',
    cssVar: '--efr-color-ink',
    source: 'static-page global.css --ink',
  },
  title: {
    value: '#000000',
    cssVar: '--efr-color-title',
    source: 'static-page global.css --title',
  },
  gray: {
    value: '#5f5f64',
    cssVar: '--efr-color-gray',
    source: 'static-page global.css --gray',
  },
  muted: {
    value: '#6e6e73',
    cssVar: '--efr-color-muted',
    source: 'static-page Menubar v11 / Footer muted text',
  },
  bg: {
    value: '#fbfbfd',
    cssVar: '--efr-color-bg',
    source: 'static-page global.css --bg',
  },
  tile: {
    value: '#f5f5f7',
    cssVar: '--efr-color-tile',
    source: 'static-page global.css --tile',
  },
  cream: {
    value: '#fdf6f2',
    cssVar: '--efr-color-cream',
    source: 'static-page global.css --cream',
  },
  blue: {
    value: '#0066cc',
    cssVar: '--efr-color-blue',
    source: 'static-page inline-link blue',
  },
  surface: {
    value: '#ffffff',
    cssVar: '--efr-color-surface',
    source: 'essexfr-platform design tokens',
  },
  onAccent: {
    value: '#ffffff',
    cssVar: '--efr-color-on-accent',
    source: 'essexfr-platform design tokens',
  },
  menuBg: {
    value: '#fffdfa',
    cssVar: '--efr-color-menu-bg',
    source: 'essexfr-platform design tokens',
  },
  menubarBarBg: {
    value: 'rgba(251, 251, 253, 0.92)',
    cssVar: '--efr-color-menubar-bar-bg',
    source: 'static-page Menubar v11 frosted bar',
  },
  menubarPanelBg: {
    value: 'rgba(251, 251, 253, 0.96)',
    cssVar: '--efr-color-menubar-panel-bg',
    source: 'static-page Menubar v11 frosted dropdown panel',
  },
  footerBg: {
    value: '#eceef1',
    cssVar: '--efr-color-footer-bg',
    source: 'essexfr-platform design tokens',
  },
  footerGradientStart: {
    value: '#f2f3f5',
    cssVar: '--efr-color-footer-gradient-start',
    source: 'static-page Footer silver gradient stop 1',
  },
  footerGradientMid: {
    value: '#d8dade',
    cssVar: '--efr-color-footer-gradient-mid',
    source: 'static-page Footer silver gradient stop 2',
  },
  footerGradientDeep: {
    value: '#b9bcc2',
    cssVar: '--efr-color-footer-gradient-deep',
    source: 'static-page Footer silver gradient stop 3',
  },
  footerGradientLight: {
    value: '#e3e4e8',
    cssVar: '--efr-color-footer-gradient-light',
    source: 'static-page Footer silver gradient stop 4',
  },
  footerGradientEnd: {
    value: '#c9ccd2',
    cssVar: '--efr-color-footer-gradient-end',
    source: 'static-page Footer silver gradient stop 5',
  },
  footerText: {
    value: '#3f3f44',
    cssVar: '--efr-color-footer-text',
    source: 'essexfr-platform design tokens / static-page Footer',
  },
  footerMuted: {
    value: '#5f5f64',
    cssVar: '--efr-color-footer-muted',
    source: 'essexfr-platform design tokens',
  },
  footerLink: {
    value: '#424245',
    cssVar: '--efr-color-footer-link',
    source: 'static-page Footer column link',
  },
  footerNote: {
    value: '#86868b',
    cssVar: '--efr-color-footer-note',
    source: 'static-page Footer note',
  },
  footerBorder: {
    value: '#b9b9c0',
    cssVar: '--efr-color-footer-border',
    source: 'static-page Footer column divider',
  },
  articleBody: {
    value: '#333338',
    cssVar: '--efr-color-article-body',
    source: 'static-page .article-body text',
  },
} as const satisfies Record<string, ColorToken>

export const EXCLUDED_LEGACY_COLORS = ['#0071e3', '#248a3d', '#7a1f2b'] as const

export type ColorTokenName = keyof typeof colors
