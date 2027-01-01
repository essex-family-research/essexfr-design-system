import test from 'node:test'
import assert from 'node:assert/strict'

import { importDistModule, readDistText } from './helpers.js'

interface ChromeModel {
  pathname: string
  session: { state: 'guest' | 'authenticated'; name?: string; handle?: string }
  auth: {
    signInUrl: string
    signUpUrl: string
    profileUrl: string
    communityUrl: string
    signOutUrl?: string
  }
  labels?: Partial<Record<string, string>>
}

interface ChromeAdapter {
  menubarCss: string
  menubarScript: string
  footerCss: string
  renderMenubar(model: ChromeModel): string
  renderFooter(model: ChromeModel): string
}

const guestModel: ChromeModel = {
  pathname: '/learning/some-article/',
  session: { state: 'guest' },
  auth: {
    signInUrl: '/auth/sign-in',
    signUpUrl: '/auth/sign-up',
    profileUrl: '/account/profile',
    communityUrl: '/community',
  },
}

const authModel: ChromeModel = {
  pathname: '/',
  session: { state: 'authenticated', name: 'Ada Lovelace', handle: 'ada' },
  auth: {
    signInUrl: '/auth/sign-in',
    signUpUrl: '/auth/sign-up',
    profileUrl: '/account/profile',
    communityUrl: '/community',
    signOutUrl: '/auth/sign-out',
  },
}

async function adapters(): Promise<{ astro: ChromeAdapter; worker: ChromeAdapter }> {
  const astro = await importDistModule<ChromeAdapter>('adapters/astro.mjs')
  const worker = await importDistModule<ChromeAdapter>('adapters/worker.mjs')
  return { astro, worker }
}

test('guest Menubar v11 matches labels, panels, ARIA/inert contract and active state', async () => {
  const { astro } = await adapters()
  const html = astro.renderMenubar(guestModel)
  assert.match(html, /^<header id="top" class="site-header" data-menubar/)
  assert.match(html, /data-menubar-session="guest"/)
  assert.match(html, /data-session-state="guest"/)
  assert.match(html, /<nav aria-label="Main">/)
  for (const label of ['Home', 'Collections', 'Learning', 'Mysteries', 'Community']) {
    assert.ok(
      html.includes(`>${label}<button`) ||
        html.includes(`>${label}</a>`) ||
        html.includes(`>${label}</button>`),
    )
  }
  assert.match(html, /<a class="signin" href="\/auth\/sign-in">Sign in<\/a>/)
  assert.match(html, /<a class="cta" href="\/auth\/sign-up">Create account<\/a>/)
  assert.match(
    html,
    /data-menu="collections" aria-haspopup="true" aria-expanded="false" aria-controls="mega-collections"/,
  )
  assert.match(
    html,
    /data-menu="mysteries" aria-haspopup="true" aria-expanded="false" aria-controls="mega-mysteries"/,
  )
  assert.match(
    html,
    /data-menu="account" aria-haspopup="true" aria-expanded="false" aria-controls="mega-account" aria-label="Account menu"/,
  )
  assert.match(
    html,
    /data-menu="mobile" aria-haspopup="true" aria-expanded="false" aria-controls="mega-mobile" aria-label="Menu"/,
  )
  assert.match(html, /id="mega-collections" inert/)
  assert.match(html, /id="mega-mysteries" inert/)
  assert.match(html, /id="mega-account" inert/)
  assert.match(html, /id="mega-mobile" aria-label="Menu" inert/)
  assert.match(html, /<a href="\/learning\/" class="current" aria-current="page">Learning<\/a>/)
  assert.ok(html.includes('href="/maps/"'))
  assert.ok(html.includes('href="/wills/"'))
  assert.ok(html.includes('Explore Collections'))
  assert.ok(html.includes('How to read a will'))
  assert.ok(html.includes('data-account-name data-default-name="Your account">Your account<'))
  assert.ok(html.includes('data-account-handle hidden'))
  assert.ok(
    html.includes('<p class="kicker">Account</p>\n        <span class="big" data-account-name'),
  )
  assert.ok(
    html.includes(
      '<a href="/community">Notifications <span aria-hidden="true">&rsaquo;</span></a>',
    ),
  )
  assert.ok(html.includes('<svg'))
  assert.equal(html.includes('&#9776;'), false)
  assert.equal(html.includes('\u2630'), false)
  assert.equal(html.includes('Ada Lovelace'), false, 'guest must not show profile data')
})

test('authenticated Menubar renders real session state, name/handle and sign-out target', async () => {
  const { astro } = await adapters()
  const html = astro.renderMenubar(authModel)
  assert.match(html, /data-session-state="authenticated"/)
  assert.match(html, /data-menubar-session="[^"]*Ada Lovelace/)
  assert.ok(html.includes('data-default-name="Your account">Ada Lovelace<'))
  assert.ok(html.includes('data-account-handle>@ada<'))
  assert.ok(html.includes('href="/auth/sign-out">Sign Out</a>'))
  assert.match(html, /class="signin" href="\/account\/profile">Profile<\/a>/)
  assert.match(html, /class="cta" href="\/auth\/sign-out">Sign Out<\/a>/)
})

test('Menubar active states mark Mysteries and Home correctly', async () => {
  const { astro } = await adapters()
  const mysteries = astro.renderMenubar({ ...guestModel, pathname: '/mysteries/' })
  assert.match(
    mysteries,
    /<button type="button" data-menu="mysteries" class="current" aria-current="page"/,
  )
  const home = astro.renderMenubar({ ...guestModel, pathname: '/' })
  assert.match(home, /<a href="\/" class="current" aria-current="page">Home<\/a>/)
})

test('Menubar and Footer renderers escape untrusted session/label text', async () => {
  const { astro } = await adapters()
  const hostile: ChromeModel = {
    ...authModel,
    session: {
      state: 'authenticated',
      name: '<script>alert("x")</script>',
      handle: '"><img src=x onerror=alert(1)>',
    },
    labels: {
      signIn: '<b>Bad</b>',
      signOut: '<i>Out</i>',
      accountKicker: '<u>K</u>',
      accountHeading: '<em>Akaun</em>',
    },
  }
  const html = astro.renderMenubar(hostile)
  assert.equal(html.includes('<script>'), false)
  assert.equal(html.includes('<img src=x'), false)
  assert.equal(html.includes('<b>Bad</b>'), false)
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'))
  assert.ok(html.includes('&lt;i&gt;Out&lt;/i&gt;'))
  assert.ok(html.includes('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;'))
  assert.ok(html.includes('data-default-name="&lt;em&gt;Akaun&lt;/em&gt;"'))
  assert.ok(html.includes('<p class="kicker">&lt;u&gt;K&lt;/u&gt;</p>'))
  assert.ok(html.includes('<p class="kicker">&lt;em&gt;Akaun&lt;/em&gt;</p>'))
  assert.ok(astro.menubarScript.includes('data-default-name'))
})

test('unsafe auth URLs and inconsistent session models are rejected', async () => {
  const { astro } = await adapters()
  const unsafe: ChromeModel = {
    ...guestModel,
    auth: { ...guestModel.auth, signInUrl: 'javascript:alert(1)' },
  }
  assert.throws(() => astro.renderMenubar(unsafe), /signInUrl/)
  const protocolRelative: ChromeModel = {
    ...guestModel,
    auth: { ...guestModel.auth, communityUrl: '//evil.example/community' },
  }
  assert.throws(() => astro.renderMenubar(protocolRelative), /protocol-relative/)
  const backslashRelative: ChromeModel = {
    ...guestModel,
    auth: { ...guestModel.auth, communityUrl: '/\\evil.example/community' },
  }
  assert.throws(() => astro.renderMenubar(backslashRelative), /backslashes are not allowed/)
  const guestWithName: ChromeModel = {
    ...guestModel,
    session: { state: 'guest', name: 'Fake User' },
  }
  assert.throws(
    () => astro.renderMenubar(guestWithName),
    /guest session must not contain profile data/,
  )
  const missingSignOut: ChromeModel = {
    ...authModel,
    auth: { ...authModel.auth, signOutUrl: undefined },
  }
  assert.throws(() => astro.renderMenubar(missingSignOut), /signOutUrl is required/)
  const authWithoutIdentity: ChromeModel = {
    ...authModel,
    session: { state: 'authenticated' },
  }
  assert.throws(() => astro.renderMenubar(authWithoutIdentity), /real name or handle/)
})

test('Astro and Worker SSR adapters produce equivalent output for the same model', async () => {
  const { astro, worker } = await adapters()
  assert.equal(astro.renderMenubar(guestModel), worker.renderMenubar(guestModel))
  assert.equal(astro.renderMenubar(authModel), worker.renderMenubar(authModel))
  assert.equal(astro.renderFooter(guestModel), worker.renderFooter(guestModel))
  assert.equal(astro.menubarCss, worker.menubarCss)
  assert.equal(astro.menubarScript, worker.menubarScript)
  assert.equal(astro.footerCss, worker.footerCss)
  assert.equal(astro.menubarCss, readDistText('menubar.css'))
  assert.equal(astro.footerCss, readDistText('footer.css'))
  const behaviour = await importDistModule<{ MENUBAR_BEHAVIOUR: string }>('menubar-behaviour.mjs')
  assert.equal(astro.menubarScript, behaviour.MENUBAR_BEHAVIOUR)
  assert.ok(astro.menubarScript.includes('essexfr:session'))
  assert.ok(astro.menubarScript.includes('Escape'))
  assert.ok(astro.menubarScript.includes('inert'))
  assert.ok(astro.menubarScript.includes('data-session-state'))
})

test('Footer reuses approved structure without duplicate hidden foot-links', async () => {
  const { astro } = await adapters()
  const html = astro.renderFooter(guestModel)
  assert.match(html, /^<footer class="efr-footer">/)
  assert.match(html, /class="wrap foot"/)
  assert.match(html, /class="foot-brand"/)
  assert.match(html, /class="foot-cols"/)
  assert.match(html, /<h3>Explore<\/h3>/)
  assert.match(html, /<h3>About<\/h3>/)
  assert.match(html, /<h3>Sources<\/h3>/)
  assert.ok(html.includes('href="/maps/"'))
  assert.ok(html.includes('href="/wills/"'))
  assert.ok(html.includes('Parish registers, wills and land records'))
  assert.ok(html.includes('© Essex Family Research'))
  assert.equal(html.includes('foot-links'), false)
  assert.equal(html.includes('class="foot-note"'), true)
})

test('shared CSS and behaviour preserve Menubar v11 / Footer contracts readably', () => {
  const menubarCss = readDistText('menubar.css')
  const footerCss = readDistText('footer.css')
  for (const rule of [
    'position: fixed',
    'backdrop-filter',
    'body.menu-open .site-header + .page-behind',
    "data-session-state='authenticated'",
    ':focus-visible',
    '@media (max-width: 760px)',
  ]) {
    assert.ok(menubarCss.includes(rule), `Menubar CSS missing ${rule}`)
  }
  for (const rule of [
    'linear-gradient',
    '.efr-footer .foot-cols',
    'grid-template-columns: repeat(3, minmax(0, 1fr))',
    '@media (max-width: 760px)',
    ':focus-visible',
  ]) {
    assert.ok(footerCss.includes(rule), `Footer CSS missing ${rule}`)
  }
  assert.equal(footerCss.includes('foot-links'), false)
  assert.ok(menubarCss.split('\n').length > 100)
  assert.ok(footerCss.split('\n').length > 100)
  assert.equal(/\.site-header\{/.test(menubarCss), false, 'CSS must not be minified')
  assert.equal(/\.efr-footer\{/.test(footerCss), false, 'CSS must not be minified')
  for (const file of [
    'menubar.mjs',
    'footer.mjs',
    'menubar.css',
    'footer.css',
    'navigation.json',
  ]) {
    assert.equal(readDistText(file).includes('workers.dev'), false, `${file} leaks preview domain`)
  }
})
