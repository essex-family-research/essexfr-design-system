/**
 * Framework-agnostic navigation/chrome model and safe rendering helpers.
 *
 * This module deliberately has no runtime imports so the generator can inline
 * it into standalone Menubar and Footer artifacts.
 */
export type SessionState = 'guest' | 'authenticated'

export interface ChromeSession {
  state: SessionState
  name?: string
  handle?: string
}

export interface ChromeAuth {
  signInUrl: string
  signUpUrl: string
  profileUrl: string
  communityUrl: string
  signOutUrl?: string
}

export interface ChromeLabels {
  signIn: string
  signUp: string
  accountMenu: string
  mobileMenu: string
  accountKicker: string
  accountHeading: string
  accountHandleFallback?: string
  community: string
  notifications: string
  profile: string
  signOut: string
  sessionHeading: string
}

export interface ChromeModel {
  pathname: string
  session: ChromeSession
  auth: ChromeAuth
  labels?: Partial<ChromeLabels>
}

export interface NavLink {
  label: string
  href: string
  /** Config-only sentinel replaced with consumer-supplied auth.communityUrl. */
  hrefPlaceholder?: 'community'
}

export interface MegaSection {
  kicker: string
  variant: 'big' | 'small'
  links: NavLink[]
}

export interface MegaMenu {
  id: string
  label: string
  sections: MegaSection[]
  trigger: 'button'
}

export interface PrimaryNavLink {
  type: 'link'
  id: string
  label: string
  href: string
  hrefPlaceholder?: 'community'
  activeFor?: 'home' | 'learning' | 'mysteries'
}

export interface PrimaryNavMega {
  type: 'mega'
  id: string
  label: string
  menuId: string
  activeFor?: 'home' | 'learning' | 'mysteries'
}

export type PrimaryNavItem = PrimaryNavLink | PrimaryNavMega

export interface FooterLink {
  label: string
  href: string
}

export interface FooterColumn {
  title: string
  links?: FooterLink[]
  text?: string
}

export interface FooterConfig {
  brandName: string
  brandHref: string
  brandLogo: {
    src: string
    alt: string
    width: number
    height: number
  }
  columns: FooterColumn[]
  note: string
}

export interface NavigationConfig {
  brand: {
    name: string
    homeHref: string
    ariaLabel: string
    logo: {
      src: string
      srcset: string
      sizes: string
      width: number
      height: number
      alt: string
    }
  }
  primary: PrimaryNavItem[]
  megas: {
    collections: MegaMenu
    mysteries: MegaMenu
  }
  labels: ChromeLabels
  footer: FooterConfig
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function escapeAttribute(value: unknown): string {
  return escapeHtml(value)
}

/**
 * Accept only same-site relative URLs, hash links, or absolute HTTPS URLs.
 * Unsafe schemes and protocol-relative URLs are rejected.
 */
export function validateHref(href: string, context = 'link'): string {
  if (typeof href !== 'string' || href.trim() === '') {
    throw new Error(`${context}: href must be a non-empty string`)
  }
  const value = href.trim()
  if (/[\u0000-\u001f\u007f\s]/.test(value)) {
    throw new Error(`${context}: href contains whitespace or control characters`)
  }
  // Browsers normalise backslashes to slashes in URLs, so "/\evil.example"
  // would become a protocol-relative off-site URL. Reject backslashes entirely.
  if (value.includes('\\')) {
    throw new Error(`${context}: backslashes are not allowed in URLs`)
  }
  if (value.startsWith('/')) {
    if (value.startsWith('//'))
      throw new Error(`${context}: protocol-relative URLs are not allowed`)
    return value
  }
  if (value.startsWith('#')) return value
  if (value.startsWith('https://')) return value
  throw new Error(`${context}: href must be relative, a fragment or https:// (got "${href}")`)
}

export function safeHref(href: string, context = 'link'): string {
  return escapeAttribute(validateHref(href, context))
}

function normalizedPathname(pathname: string): string {
  if (!pathname) return '/'
  const withoutQuery = pathname.split(/[?#]/)[0] ?? '/'
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1)
  }
  return withoutQuery || '/'
}

export function isActivePath(
  pathname: string,
  activeFor: PrimaryNavItem['activeFor'] | undefined,
): boolean {
  if (!activeFor) return false
  const path = normalizedPathname(pathname)
  if (activeFor === 'home') return path === '/'
  return path === `/${activeFor}` || path.startsWith(`/${activeFor}/`)
}

export function resolveActiveLabel(
  pathname: string,
  activeFor: PrimaryNavItem['activeFor'] | undefined,
): string | undefined {
  return isActivePath(pathname, activeFor) ? 'current' : undefined
}

export function resolveAriaCurrent(
  pathname: string,
  activeFor: PrimaryNavItem['activeFor'] | undefined,
): string | undefined {
  return isActivePath(pathname, activeFor) ? 'page' : undefined
}

export function validateChromeModel(model: ChromeModel): string[] {
  const errors: string[] = []
  if (!model || typeof model !== 'object') return ['chrome model must be an object']
  if (typeof model.pathname !== 'string' || !model.pathname.startsWith('/')) {
    errors.push('pathname must start with /')
  }
  if (
    !model.session ||
    (model.session.state !== 'guest' && model.session.state !== 'authenticated')
  ) {
    errors.push('session.state must be guest or authenticated')
  }
  if (!model.auth || typeof model.auth !== 'object') {
    errors.push('auth context is required')
    return errors
  }
  const authFields: Array<keyof ChromeAuth> = [
    'signInUrl',
    'signUpUrl',
    'profileUrl',
    'communityUrl',
  ]
  for (const field of authFields) {
    try {
      validateHref(model.auth[field] ?? '', `auth.${field}`)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error))
    }
  }
  if (model.session?.state === 'authenticated') {
    if (!model.auth.signOutUrl) {
      errors.push('auth.signOutUrl is required when session.state is authenticated')
    } else {
      try {
        validateHref(model.auth.signOutUrl, 'auth.signOutUrl')
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error))
      }
    }
  } else if (model.auth.signOutUrl) {
    try {
      validateHref(model.auth.signOutUrl, 'auth.signOutUrl')
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error))
    }
  }
  if (model.session?.state === 'authenticated') {
    if (!model.session.name && !model.session.handle) {
      errors.push('authenticated session must supply a real name or handle')
    }
  } else if (model.session?.name || model.session?.handle) {
    errors.push('guest session must not contain profile data')
  }
  return errors
}

export function assertValidChromeModel(model: ChromeModel): void {
  const errors = validateChromeModel(model)
  if (errors.length > 0) throw new Error(`Invalid chrome model:\n- ${errors.join('\n- ')}`)
}

export function modelLabels(config: NavigationConfig, model: ChromeModel): ChromeLabels {
  return { ...config.labels, ...(model.labels ?? {}) }
}

export function sessionDisplay(
  model: ChromeModel,
  labels: ChromeLabels,
): {
  name: string
  handle: string
  initials: string
} {
  if (model.session.state !== 'authenticated') {
    return { name: labels.accountHeading, handle: '', initials: '' }
  }
  const rawName = model.session.name || model.session.handle || ''
  const rawHandle = (model.session.handle || '').replace(/^@/, '')
  const name = rawName || labels.accountHeading
  const handle = rawHandle ? `@${rawHandle}` : ''
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
  return { name, handle, initials }
}
