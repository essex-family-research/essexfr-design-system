import { LAYOUT_CONTRACT_VERSION } from '../version.js'

/**
 * Editorial Layout Contract v1.
 *
 * These values are responsive limits, not fixed paragraph widths. The
 * viewport tiers are the approved reference widths (desktop 1440, tablet 820,
 * mobile 390); narrower viewports shrink naturally via min(max-width, 100%).
 */
export interface ResponsiveWidths {
  reading: string
  wide: string
  full: string
}

export interface LayoutContract {
  version: string
  containerMax: string
  padding: {
    desktop: string
    tablet: string
    mobile: string
  }
  breakpoints: {
    mobileMax: string
    tabletMin: string
    tabletMax: string
    desktopMin: string
  }
  viewports: {
    desktop: number
    tablet: number
    mobile: number
  }
  widths: {
    desktop: ResponsiveWidths
    tablet: ResponsiveWidths
    mobile: ResponsiveWidths
  }
}

export const LAYOUT_CONTRACT: LayoutContract = {
  version: LAYOUT_CONTRACT_VERSION,
  containerMax: '1280px',
  padding: {
    desktop: '22px',
    tablet: '22px',
    mobile: '16px',
  },
  breakpoints: {
    mobileMax: '760px',
    tabletMin: '761px',
    tabletMax: '999px',
    desktopMin: '1000px',
  },
  viewports: {
    desktop: 1440,
    tablet: 820,
    mobile: 390,
  },
  widths: {
    desktop: { reading: '800px', wide: '1000px', full: '1236px' },
    tablet: { reading: '752px', wide: '776px', full: '776px' },
    mobile: { reading: '358px', wide: '358px', full: '358px' },
  },
}

function px(value: string): number {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value)
  if (!match) throw new Error(`Expected px value, got "${value}"`)
  return Number(match[1])
}

/**
 * Validate the contract numbers and responsive limits against the approved
 * Phase 1 table. Returns all problems so callers can report them together.
 */
export function validateLayoutContract(contract: LayoutContract = LAYOUT_CONTRACT): string[] {
  const errors: string[] = []
  if (contract.version !== LAYOUT_CONTRACT_VERSION) {
    errors.push('layout contract version mismatch')
  }
  if (contract.containerMax !== '1280px') errors.push('container max must be 1280px')
  if (contract.padding.desktop !== '22px') errors.push('desktop padding must be 22px')
  if (contract.padding.tablet !== '22px') errors.push('tablet padding must be 22px')
  if (contract.padding.mobile !== '16px') errors.push('mobile padding must be 16px')

  const expectedBreakpoints = {
    mobileMax: '760px',
    tabletMin: '761px',
    tabletMax: '999px',
    desktopMin: '1000px',
  }
  for (const [key, value] of Object.entries(expectedBreakpoints)) {
    if (contract.breakpoints[key as keyof LayoutContract['breakpoints']] !== value) {
      errors.push(`breakpoint ${key} must be ${value}`)
    }
  }

  const expectedWidths: Record<'desktop' | 'tablet' | 'mobile', ResponsiveWidths> = {
    desktop: { reading: '800px', wide: '1000px', full: '1236px' },
    tablet: { reading: '752px', wide: '776px', full: '776px' },
    mobile: { reading: '358px', wide: '358px', full: '358px' },
  }
  for (const tier of ['desktop', 'tablet', 'mobile'] as const) {
    for (const mode of ['reading', 'wide', 'full'] as const) {
      if (contract.widths[tier][mode] !== expectedWidths[tier][mode]) {
        errors.push(`${tier} ${mode} width must be ${expectedWidths[tier][mode]}`)
      }
    }
  }

  try {
    const desktopAvailable = px(contract.containerMax) - 2 * px(contract.padding.desktop)
    const tabletAvailable = contract.viewports.tablet - 2 * px(contract.padding.tablet)
    const mobileAvailable = contract.viewports.mobile - 2 * px(contract.padding.mobile)
    if (px(contract.widths.desktop.full) > desktopAvailable) {
      errors.push('desktop full width exceeds available container width')
    }
    if (px(contract.widths.tablet.full) > tabletAvailable) {
      errors.push('tablet full width exceeds available width at 820px')
    }
    if (px(contract.widths.mobile.full) > mobileAvailable) {
      errors.push('mobile full width exceeds available width at 390px')
    }
    for (const tier of ['desktop', 'tablet', 'mobile'] as const) {
      const widths = contract.widths[tier]
      if (!(px(widths.reading) <= px(widths.wide) && px(widths.wide) <= px(widths.full))) {
        errors.push(`${tier} widths must satisfy reading <= wide <= full`)
      }
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }

  return errors
}

export function assertValidLayoutContract(contract: LayoutContract = LAYOUT_CONTRACT): void {
  const errors = validateLayoutContract(contract)
  if (errors.length > 0) {
    throw new Error(`Invalid Editorial Layout Contract:\n- ${errors.join('\n- ')}`)
  }
}
