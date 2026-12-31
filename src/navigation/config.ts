import type { NavigationConfig, NavLink } from './model.js'

/**
 * Single navigation configuration for the shared Menubar v11, mobile panel,
 * account dropdown and Footer.
 *
 * Seeded from the verified static-page origin/main Menubar v11 + Footer
 * (aeb0e311a3691b4e5d02a67fd65e62eabe8a406c) with PR #12's relative
 * /maps/ and /wills/ navigation targets preserved (c4404f0).
 *
 * Environment-dependent auth/profile/community URLs are NOT stored here; the
 * consumer supplies them through ChromeModel.auth. Preview worker.dev URLs
 * are never production defaults.
 */
const link = (label: string, href: string): NavLink => ({ label, href })

export const navigationConfig = {
  brand: {
    name: 'Essex Family Research',
    homeHref: '/',
    ariaLabel: 'Essex Family Research — home',
    logo: {
      src: '/wood-logo-288.webp',
      srcset: '/wood-logo-144.webp 144w, /wood-logo-288.webp 288w',
      sizes: '36px',
      width: 36,
      height: 36,
      alt: 'Essex Family Research logo',
    },
  },
  primary: [
    { type: 'link', id: 'home', label: 'Home', href: '/', activeFor: 'home' },
    {
      type: 'mega',
      id: 'collections',
      label: 'Collections',
      menuId: 'collections',
    },
    { type: 'link', id: 'learning', label: 'Learning', href: '/learning/', activeFor: 'learning' },
    {
      type: 'mega',
      id: 'mysteries',
      label: 'Mysteries',
      menuId: 'mysteries',
      activeFor: 'mysteries',
    },
    {
      type: 'link',
      id: 'community',
      label: 'Community',
      href: '',
      hrefPlaceholder: 'community',
    },
  ],
  megas: {
    collections: {
      id: 'collections',
      label: 'Collections',
      trigger: 'button',
      sections: [
        {
          kicker: 'Explore Collections',
          variant: 'big',
          links: [link('Maps', '/maps/'), link('Wills', '/wills/')],
        },
        {
          kicker: 'Browse',
          variant: 'small',
          links: [
            link('Search all records', 'https://essexfr.org/search'),
            // PR #12: relative canonical /maps/ target, not the old absolute URL.
            link('Parishes', '/maps/'),
            link('Archives', 'https://www.essexarchivesonline.co.uk/'),
          ],
        },
        {
          kicker: 'More from Collections',
          variant: 'small',
          links: [
            // PR #12: relative canonical /wills/ target, not the old absolute URL.
            link('How to read a will', '/wills/'),
            link('Map guides', '/learning/phillimore-atlas-and-the-borders-of-essex/'),
            link('Request help', 'https://essexfr.org/contact'),
          ],
        },
      ],
    },
    mysteries: {
      id: 'mysteries',
      label: 'Mysteries',
      trigger: 'button',
      sections: [
        {
          kicker: 'Explore Mysteries',
          variant: 'big',
          links: [
            link('Core Parishes', '/mysteries/#core-parishes'),
            link('Ring Project', '/mysteries/#ring-project'),
            link('All Mysteries', '/mysteries/'),
          ],
        },
        {
          kicker: 'Browse',
          variant: 'small',
          links: [
            link('Unsolved cases', '/mysteries/#reports'),
            link('New evidence', '/mysteries/#downloads'),
          ],
        },
        {
          kicker: 'More from Mysteries',
          variant: 'small',
          links: [
            link('Research methods', '/learning/#research-strategies'),
            { label: 'Contribute a clue', href: '', hrefPlaceholder: 'community' },
          ],
        },
      ],
    },
  },
  labels: {
    signIn: 'Sign in',
    signUp: 'Create account',
    accountMenu: 'Account menu',
    mobileMenu: 'Menu',
    accountKicker: 'Account',
    accountHeading: 'Your account',
    community: 'Community',
    notifications: 'Notifications',
    profile: 'Profile',
    signOut: 'Sign Out',
    sessionHeading: 'Session',
  },
  footer: {
    brandName: 'Essex Family Research',
    brandHref: '/',
    brandLogo: {
      src: '/logo-wood.svg',
      alt: '',
      width: 36,
      height: 36,
    },
    columns: [
      {
        title: 'Explore',
        links: [
          // PR #12: relative canonical /maps/ and /wills/ targets.
          link('Parish maps', '/maps/'),
          link('Historic wills', '/wills/'),
          link('Learning guides', '/learning/'),
          link('Unsolved mysteries', '/mysteries/'),
        ],
      },
      {
        title: 'About',
        links: [
          link('Our family story', 'https://essexfr.org/about'),
          link('Blog', 'https://essexfr.org/blog'),
          link('Contact us', 'https://essexfr.org/contact'),
          link('Create free account', 'https://essexfr.org/account'),
        ],
      },
      {
        title: 'Sources',
        text: 'Parish registers, wills and land records for Essex families before 1852, researched family to family.',
      },
    ],
    note: '© Essex Family Research · Wood Surname of Essex. Parish maps, wills and stories from centuries of Essex life.',
  },
} satisfies NavigationConfig

/**
 * Replace the two environment-dependent placeholders (Community nav link and
 * “Contribute a clue”) with the real consumer-supplied community URL.
 * The canonical config holds no preview or production auth URL.
 */
export function resolveNavigationConfig(
  config: NavigationConfig,
  model: { auth: { communityUrl: string } },
): NavigationConfig {
  const resolveLinks = (links: NavLink[]): NavLink[] =>
    links.map((item) => {
      if (item.hrefPlaceholder === 'community') {
        return { label: item.label, href: model.auth.communityUrl }
      }
      return { label: item.label, href: item.href }
    })
  const primary = config.primary.map((item) => {
    if (item.type !== 'link') return item
    if (item.hrefPlaceholder === 'community') {
      const { hrefPlaceholder: _placeholder, ...rest } = item
      return { ...rest, href: model.auth.communityUrl }
    }
    return item
  })
  const resolveMega = (mega: NavigationConfig['megas']['collections']) => ({
    ...mega,
    sections: mega.sections.map((section) => ({ ...section, links: resolveLinks(section.links) })),
  })
  return {
    ...config,
    primary,
    megas: {
      collections: resolveMega(config.megas.collections),
      mysteries: resolveMega(config.megas.mysteries),
    },
  }
}
