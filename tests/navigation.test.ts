import test from 'node:test'
import assert from 'node:assert/strict'

import { navigationConfig } from '../src/navigation/config.js'
import type { ChromeModel, NavigationConfig, NavLink } from '../src/navigation/model.js'
import { renderMenubarFromConfig } from '../src/menubar/render.js'
import { renderIconFromRegistry } from '../src/icons/render.js'
import { iconRegistry } from '../src/icons/registry.js'
import type { IconRegistry } from '../src/icons/render.js'
import { readDistJson, readDistText } from './helpers.js'

function allLinks(links: NavLink[]): NavLink[] {
  return [...links]
}

test('single navigation configuration preserves Menubar v11 menu order and groups', () => {
  assert.deepEqual(
    navigationConfig.primary.map((item) => [item.type, item.label]),
    [
      ['link', 'Home'],
      ['mega', 'Collections'],
      ['link', 'Learning'],
      ['mega', 'Mysteries'],
      ['link', 'Community'],
    ],
  )
  assert.deepEqual(
    navigationConfig.megas.collections.sections.map((section) => section.kicker),
    ['Explore Collections', 'Browse', 'More from Collections'],
  )
  assert.deepEqual(
    navigationConfig.megas.mysteries.sections.map((section) => section.kicker),
    ['Explore Mysteries', 'Browse', 'More from Mysteries'],
  )
  assert.equal(navigationConfig.footer.columns.length, 3)
  assert.deepEqual(
    navigationConfig.footer.columns.map((column) => column.title),
    ['Explore', 'About', 'Sources'],
  )
})

test('PR #12 relative /maps/ and /wills/ targets are preserved everywhere', () => {
  const collections = navigationConfig.megas.collections
  assert.deepEqual(
    collections.sections[0]!.links.map((item) => [item.label, item.href]),
    [
      ['Maps', '/maps/'],
      ['Wills', '/wills/'],
    ],
  )
  assert.ok(
    collections.sections[1]!.links.some(
      (item) => item.label === 'Parishes' && item.href === '/maps/',
    ),
  )
  assert.ok(
    collections.sections[2]!.links.some(
      (item) => item.label === 'How to read a will' && item.href === '/wills/',
    ),
  )
  const explore = navigationConfig.footer.columns[0]!.links ?? []
  assert.deepEqual(
    explore.slice(0, 2).map((item) => [item.label, item.href]),
    [
      ['Parish maps', '/maps/'],
      ['Historic wills', '/wills/'],
    ],
  )
  const serialized = JSON.stringify(navigationConfig)
  assert.equal(serialized.includes('https://essexfr.org/maps'), false)
  assert.equal(serialized.includes('https://essexfr.org/wills'), false)
  assert.equal(serialized.includes('workers.dev'), false)
  assert.equal(serialized.includes('essexfr-platform-preview'), false)
})

test('environment-dependent auth/community URLs are config placeholders, not hardcoded', () => {
  const community = navigationConfig.primary.find((item) => item.id === 'community')
  assert.ok(community && community.type === 'link')
  assert.equal(community.href, '')
  assert.equal(community.hrefPlaceholder, 'community')
  const contribute = navigationConfig.megas.mysteries.sections[2]!.links.find(
    (item) => item.label === 'Contribute a clue',
  )
  assert.equal(contribute?.href, '')
  assert.equal(contribute?.hrefPlaceholder, 'community')
})

test('adding a menu item requires only a config edit and regeneration', () => {
  const config: NavigationConfig = JSON.parse(JSON.stringify(navigationConfig)) as NavigationConfig
  const collectionSection = config.megas.collections.sections[2]!
  collectionSection.links.push({ label: 'Open data', href: '/open-data/' })
  const model: ChromeModel = {
    pathname: '/',
    session: { state: 'guest' },
    auth: {
      signInUrl: '/login',
      signUpUrl: '/signup',
      profileUrl: '/profile',
      communityUrl: '/community',
    },
  }
  const html = renderMenubarFromConfig(config, model, (id, options) =>
    renderIconFromRegistry(iconRegistry as unknown as IconRegistry, id, options),
  )
  assert.ok(html.includes('Open data'))
  assert.ok(html.includes('href="/open-data/"'))
  assert.equal(html.indexOf('Open data') > html.indexOf('More from Collections'), true)
})

test('generated navigation artifact matches canonical configuration and metadata', () => {
  const json = readDistJson<{
    meta: { designSystemVersion: string; sourceRef: string }
    navigation: NavigationConfig
  }>('navigation.json')
  assert.equal(json.meta.designSystemVersion, '1.0.0')
  assert.match(json.meta.sourceRef, /^1\.0\.0\+tree\.[0-9a-f]{64}$/)
  assert.deepEqual(
    json.navigation,
    JSON.parse(JSON.stringify(navigationConfig)) as NavigationConfig,
  )

  const menubarModule = readDistText('menubar.mjs')
  assert.ok(menubarModule.includes('/maps/'))
  assert.ok(menubarModule.includes('/wills/'))
  assert.equal(menubarModule.includes('workers.dev'), false)
})
