/**
 * Canonical typography tokens from the verified static-page baseline.
 */
export interface TypographyToken {
  value: string
  cssVar: string
  source: string
}

export const typography = {
  fontSans: {
    value: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
    cssVar: '--efr-font-sans',
    source: 'static-page global.css body font',
  },
  fontSerif: {
    value: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    cssVar: '--efr-font-serif',
    source: 'static-page global.css --serif',
  },
  h1: {
    value: 'clamp(34px, 7vw, 76px)',
    cssVar: '--efr-type-h1',
    source: 'static-page global.css h1',
  },
  h2: {
    value: 'clamp(27px, 5vw, 56px)',
    cssVar: '--efr-type-h2',
    source: 'static-page global.css h2',
  },
  h3: {
    value: 'clamp(21px, 2.4vw, 28px)',
    cssVar: '--efr-type-h3',
    source: 'static-page baseline h3',
  },
  body: {
    value: 'clamp(15.5px, 2.4vw, 23px)',
    cssVar: '--efr-type-body',
    source: 'static-page global.css .sub',
  },
  small: {
    value: 'clamp(13.5px, 1.2vw, 15.5px)',
    cssVar: '--efr-type-small',
    source: 'static-page baseline small text',
  },
  kicker: {
    value: 'clamp(13px, 1.6vw, 15px)',
    cssVar: '--efr-type-kicker',
    source: 'static-page global.css .kicker',
  },
  h1Mobile: {
    value: 'clamp(30px, 8.6vw, 38px)',
    cssVar: '--efr-type-h1-mobile',
    source: 'approved mobile heading scale',
  },
  h2Mobile: {
    value: 'clamp(25px, 7vw, 32px)',
    cssVar: '--efr-type-h2-mobile',
    source: 'approved mobile heading scale',
  },
  h1LineHeight: {
    value: '1.04',
    cssVar: '--efr-type-line-h1',
    source: 'static-page global.css h1',
  },
  h2LineHeight: {
    value: '1.08',
    cssVar: '--efr-type-line-h2',
    source: 'static-page global.css h2',
  },
  h1LetterSpacing: {
    value: '-0.018em',
    cssVar: '--efr-type-track-h1',
    source: 'static-page global.css h1',
  },
  articleBody: {
    value: '19px',
    cssVar: '--efr-type-article-body',
    source: 'approved Editorial Layout Contract body size',
  },
  articleLineHeight: {
    value: '1.68',
    cssVar: '--efr-type-article-line',
    source: 'approved Editorial Layout Contract body leading',
  },
  articleLede: {
    value: '21px',
    cssVar: '--efr-type-article-lede',
    source: 'approved Editorial Layout Contract lede size',
  },
} as const satisfies Record<string, TypographyToken>

export type TypographyTokenName = keyof typeof typography
