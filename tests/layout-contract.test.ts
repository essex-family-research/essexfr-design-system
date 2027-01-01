import test from 'node:test'
import assert from 'node:assert/strict'

import {
  LAYOUT_CONTRACT,
  assertValidLayoutContract,
  validateLayoutContract,
} from '../src/layout/contract.js'
import { readDistText } from './helpers.js'

test('Editorial Layout Contract v1 matches the approved table', () => {
  assert.deepEqual(validateLayoutContract(), [])
  assert.doesNotThrow(() => assertValidLayoutContract())
  assert.equal(LAYOUT_CONTRACT.version, '1.0.0')
  assert.equal(LAYOUT_CONTRACT.containerMax, '1280px')
  assert.deepEqual(LAYOUT_CONTRACT.padding, { desktop: '22px', tablet: '22px', mobile: '16px' })
  assert.deepEqual(LAYOUT_CONTRACT.breakpoints, {
    mobileMax: '760px',
    tabletMin: '761px',
    tabletMax: '999px',
    desktopMin: '1000px',
  })
  assert.deepEqual(LAYOUT_CONTRACT.viewports, { desktop: 1440, tablet: 820, mobile: 390 })
  assert.deepEqual(LAYOUT_CONTRACT.widths.desktop, {
    reading: '800px',
    wide: '1000px',
    full: '1236px',
  })
  assert.deepEqual(LAYOUT_CONTRACT.widths.tablet, {
    reading: '752px',
    wide: '776px',
    full: '776px',
  })
  assert.deepEqual(LAYOUT_CONTRACT.widths.mobile, {
    reading: '358px',
    wide: '358px',
    full: '358px',
  })
})

test('invalid contract values fail validation', () => {
  const tooWide = {
    ...LAYOUT_CONTRACT,
    widths: {
      ...LAYOUT_CONTRACT.widths,
      desktop: { ...LAYOUT_CONTRACT.widths.desktop, full: '1300px' },
    },
  }
  assert.ok(validateLayoutContract(tooWide).some((error) => error.includes('exceeds available')))

  const badOrder = {
    ...LAYOUT_CONTRACT,
    widths: {
      ...LAYOUT_CONTRACT.widths,
      desktop: { ...LAYOUT_CONTRACT.widths.desktop, reading: '1200px' },
    },
  }
  assert.ok(
    validateLayoutContract(badOrder).some((error) => error.includes('reading <= wide <= full')),
  )

  const badPadding = {
    ...LAYOUT_CONTRACT,
    padding: { ...LAYOUT_CONTRACT.padding, mobile: '20px' },
  }
  assert.ok(validateLayoutContract(badPadding).some((error) => error.includes('mobile padding')))
})

test('generated editorial CSS exposes responsive limits and all width modes', () => {
  const css = readDistText('editorial.css')
  assert.match(css, /source-ref: 1\.0\.0\+tree\.[0-9a-f]{64}/)
  assert.match(css, /--efr-editorial-container: 1280px;/)
  assert.match(css, /--efr-editorial-padding: 22px;/)
  assert.match(css, /--efr-article-reading: 800px;/)
  assert.match(css, /--efr-article-wide: 1000px;/)
  assert.match(css, /--efr-article-full: 1236px;/)
  assert.match(css, /width: min\(var\(--efr-article-reading\), 100%\);/)
  assert.match(css, /\.efr-article\[data-efr-width='wide'\]/)
  assert.match(css, /\.efr-article\[data-efr-width='full'\]/)
  assert.match(css, /@media \(max-width: 760px\)/)
  assert.match(css, /@media \(min-width: 761px\) and \(max-width: 999px\)/)
  assert.match(css, /--efr-article-reading: 752px;/)
  assert.match(css, /--efr-article-wide: 776px;/)
  assert.match(css, /--efr-article-full: 776px;/)
  assert.match(css, /--efr-editorial-padding: 16px;/)
  assert.match(css, /--efr-article-reading: 358px;/)
  assert.match(css, /--efr-article-wide: 358px;/)
  assert.match(css, /--efr-article-full: 358px;/)
  assert.equal(css.includes('width: 800px'), false, 'widths must be responsive limits')
  assert.equal(css.includes('width: 358px'), false, 'widths must be responsive limits')
  assert.ok(css.split('\n').length > 100, 'CSS source must stay readable, not minified')
})
