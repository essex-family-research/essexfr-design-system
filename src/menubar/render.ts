import type { IconRenderOptions } from '../icons/render.js'
import {
  assertValidChromeModel,
  escapeAttribute,
  escapeHtml,
  isActivePath,
  modelLabels,
  safeHref,
  sessionDisplay,
  type ChromeLabels,
  type ChromeModel,
  type NavigationConfig,
  type NavLink,
  type PrimaryNavItem,
} from '../navigation/model.js'

export type IconRenderer = (id: string, options?: IconRenderOptions) => string

function resolvedHref(
  item: { href: string; hrefPlaceholder?: 'community' },
  model: ChromeModel,
): string {
  if (item.hrefPlaceholder === 'community')
    return safeHref(model.auth.communityUrl, 'community link')
  return safeHref(item.href, 'navigation link')
}

function activeAttributes(item: PrimaryNavItem, pathname: string): string {
  if (!isActivePath(pathname, item.activeFor)) return ''
  const attrs = ['class="current"', 'aria-current="page"']
  return ` ${attrs.join(' ')}`
}

function renderMegaSection(
  section: NavigationConfig['megas']['collections']['sections'][number],
  model: ChromeModel,
): string {
  const wrapperClass = section.variant === 'small' ? ' class="small"' : ''
  const links = section.links
    .map((item: NavLink) => {
      const href = resolvedHref(item, model)
      const linkClass = section.variant === 'big' ? ' class="big"' : ''
      return `<a${linkClass} href="${href}">${escapeHtml(item.label)}</a>`
    })
    .join('\n          ')
  return `<div${wrapperClass}>
          <p class="kicker">${escapeHtml(section.kicker)}</p>
          ${links}
        </div>`
}

function renderPrimaryItem(
  item: PrimaryNavItem,
  config: NavigationConfig,
  model: ChromeModel,
): string {
  if (item.type === 'link') {
    const href = resolvedHref(item, model)
    return `<a href="${href}"${activeAttributes(item, model.pathname)}>${escapeHtml(item.label)}</a>`
  }
  const mega = config.megas[item.menuId as keyof NavigationConfig['megas']]
  if (!mega) throw new Error(`Unknown mega menu: ${item.menuId}`)
  return `<button type="button" data-menu="${escapeAttribute(mega.id)}"${activeAttributes(item, model.pathname)} aria-haspopup="true" aria-expanded="false" aria-controls="mega-${escapeAttribute(mega.id)}">${escapeHtml(item.label)}</button>`
}

function renderMega(mega: NavigationConfig['megas']['collections'], model: ChromeModel): string {
  return `<section class="mega" id="mega-${escapeAttribute(mega.id)}" inert>
    <div class="megaInner">
        ${mega.sections.map((section) => renderMegaSection(section, model)).join('\n        ')}
    </div>
  </section>`
}

function renderAccountMega(model: ChromeModel, labels: ChromeLabels): string {
  const display = sessionDisplay(model, labels)
  const authenticated = model.session.state === 'authenticated'
  const sessionHref = authenticated
    ? safeHref(model.auth.signOutUrl ?? '', 'auth.signOutUrl')
    : safeHref(model.auth.signInUrl, 'auth.signInUrl')
  const sessionLabel = authenticated ? labels.signOut : labels.signIn
  const handleHidden = display.handle ? '' : ' hidden'
  return `<section class="mega" id="mega-account" inert>
    <div class="megaInner">
      <div>
        <p class="kicker">${escapeHtml(labels.accountKicker)}</p>
        <span class="big" data-account-name data-default-name="${escapeAttribute(labels.accountHeading)}">${escapeHtml(display.name)}</span>
        <p class="handle" data-account-handle${handleHidden}>${escapeHtml(display.handle)}</p>
      </div>
      <div class="small">
        <p class="kicker">${escapeHtml(labels.accountHeading)}</p>
        <a href="${safeHref(model.auth.communityUrl, 'auth.communityUrl')}">${escapeHtml(labels.notifications)} <span aria-hidden="true">&rsaquo;</span></a>
        <a href="${safeHref(model.auth.profileUrl, 'auth.profileUrl')}">${escapeHtml(labels.profile)}</a>
      </div>
      <div class="small">
        <p class="kicker">${escapeHtml(labels.sessionHeading)}</p>
        <a href="${sessionHref}">${escapeHtml(sessionLabel)}</a>
      </div>
    </div>
  </section>`
}

function renderMobilePanel(
  config: NavigationConfig,
  model: ChromeModel,
  labels: ChromeLabels,
): string {
  const collections = config.megas.collections
  const mysteries = config.megas.mysteries
  const home = config.primary.find((item) => item.type === 'link' && item.id === 'home')
  const learning = config.primary.find((item) => item.type === 'link' && item.id === 'learning')
  const homeHref = home && home.type === 'link' ? resolvedHref(home, model) : '/'
  const learningHref =
    learning && learning.type === 'link' ? resolvedHref(learning, model) : '/learning/'
  const homeCurrent = isActivePath(model.pathname, 'home') ? ' aria-current="page"' : ''
  const learningCurrent = isActivePath(model.pathname, 'learning') ? ' aria-current="page"' : ''
  const bigLinks = (mega: NavigationConfig['megas']['collections']) =>
    mega.sections[0]?.links
      .map((item) => `<a href="${resolvedHref(item, model)}">${escapeHtml(item.label)}</a>`)
      .join('\n            ') ?? ''
  const authenticated = model.session.state === 'authenticated'
  const mobileAuth = authenticated
    ? `<a class="signin" href="${safeHref(model.auth.profileUrl, 'auth.profileUrl')}">${escapeHtml(labels.profile)}</a>
        <a class="cta" href="${safeHref(model.auth.signOutUrl ?? '', 'auth.signOutUrl')}">${escapeHtml(labels.signOut)}</a>`
    : `<a class="signin" href="${safeHref(model.auth.signInUrl, 'auth.signInUrl')}">${escapeHtml(labels.signIn)}</a>
        <a class="cta" href="${safeHref(model.auth.signUpUrl, 'auth.signUpUrl')}">${escapeHtml(labels.signUp)}</a>`
  const communityHref = safeHref(model.auth.communityUrl, 'auth.communityUrl')
  return `<section class="mega" id="mega-mobile" aria-label="${escapeAttribute(labels.mobileMenu)}" inert>
    <div class="megaInner">
      <div>
        <a class="big" href="${homeHref}"${homeCurrent}>${escapeHtml(home && home.type === 'link' ? home.label : 'Home')}</a>
      </div>
      <div>
        <p class="kicker">${escapeHtml(collections.label)}</p>
        <div class="small">
          ${bigLinks(collections)}
        </div>
      </div>
      <div>
        <a class="big" href="${learningHref}"${learningCurrent}>${escapeHtml(learning && learning.type === 'link' ? learning.label : 'Learning')}</a>
      </div>
      <div>
        <p class="kicker">${escapeHtml(mysteries.label)}</p>
        <div class="small">
          ${bigLinks(mysteries)}
        </div>
      </div>
      <div>
        <a class="big" href="${communityHref}">${escapeHtml(labels.community)}</a>
      </div>
      <div class="mm-auth">
        ${mobileAuth}
      </div>
    </div>
  </section>`
}

/**
 * Render the shared Menubar v11 markup from canonical navigation config and
 * consumer-supplied session/auth context. No preview or production auth URLs
 * are hardcoded here.
 */
export function renderMenubarFromConfig(
  config: NavigationConfig,
  model: ChromeModel,
  renderIcon: IconRenderer,
): string {
  assertValidChromeModel(model)
  const labels = modelLabels(config, model)
  const authenticated = model.session.state === 'authenticated'
  const sessionAttribute = authenticated
    ? JSON.stringify({
        logged: true,
        name: model.session.name ?? '',
        handle: model.session.handle ?? '',
      })
    : 'guest'
  const primaryLinks = config.primary
    .map((item) => renderPrimaryItem(item, config, model))
    .join('\n        ')
  const megas = [config.megas.collections, config.megas.mysteries]
    .map((mega) => renderMega(mega, model))
    .join('\n  ')
  const accountMega = renderAccountMega(model, labels)
  const mobilePanel = renderMobilePanel(config, model, labels)
  const avatarIcon = renderIcon('account', { size: 19 })
  const menuIcon = renderIcon('menu', { size: 22 })
  return `<header id="top" class="site-header" data-menubar data-menubar-session="${escapeAttribute(sessionAttribute)}" data-session-state="${authenticated ? 'authenticated' : 'guest'}">
  <div class="bar">
    <div class="barInner">
      <a class="brand" href="${safeHref(config.brand.homeHref, 'brand home')}" aria-label="${escapeAttribute(config.brand.ariaLabel)}">
        <img
          class="logoImg"
          src="${escapeAttribute(config.brand.logo.src)}"
          srcset="${escapeAttribute(config.brand.logo.srcset)}"
          sizes="${escapeAttribute(config.brand.logo.sizes)}"
          width="${config.brand.logo.width}"
          height="${config.brand.logo.height}"
          alt="${escapeAttribute(config.brand.logo.alt)}"
        />
        <span>${escapeHtml(config.brand.name)}</span>
      </a>

      <nav aria-label="Main">
        ${primaryLinks}
      </nav>

      <div class="account">
        <a class="signin" href="${safeHref(model.auth.signInUrl, 'auth.signInUrl')}">${escapeHtml(labels.signIn)}</a>
        <a class="cta" href="${safeHref(model.auth.signUpUrl, 'auth.signUpUrl')}">${escapeHtml(labels.signUp)}</a>
        <button class="avatarBtn" type="button" data-menu="account" aria-haspopup="true" aria-expanded="false" aria-controls="mega-account" aria-label="${escapeAttribute(labels.accountMenu)}">
          <span class="avatar">${avatarIcon}</span>
          <span class="tri" aria-hidden="true"></span>
        </button>
        <button class="burger" type="button" data-menu="mobile" aria-haspopup="true" aria-expanded="false" aria-controls="mega-mobile" aria-label="${escapeAttribute(labels.mobileMenu)}">${menuIcon}</button>
      </div>
    </div>
  </div>

  ${megas}

  ${accountMega}

  ${mobilePanel}
</header>`
}
