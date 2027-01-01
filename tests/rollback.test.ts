import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { exportPin } from '../src/consumer/export-pin.js'
import { verifyDesignSystem } from '../src/consumer/check-design-system.js'
import { makeTempDir, removeTempDir, repoRoot, runNode } from './helpers.js'

test('consumer rollback restores the previous valid pinned artifacts and check/build', async () => {
  const temp = makeTempDir('efr-ds-rollback-')
  try {
    const consumer = join(temp, 'consumer')
    const backup = join(temp, 'previous-release')
    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })

    // Snapshot the currently pinned release; this is the rollback target.
    cpSync(join(consumer, 'src/generated/design-system'), join(backup, 'generated'), {
      recursive: true,
    })
    cpSync(join(consumer, 'scripts'), join(backup, 'scripts'), { recursive: true })
    cpSync(join(consumer, 'design-system.lock.json'), join(backup, 'design-system.lock.json'))

    const clean = await verifyDesignSystem({ root: consumer })
    assert.equal(clean.ok, true, clean.errors.join('\n'))

    // Simulate an incompatible manual change/tampered deployment.
    const tokenPath = join(consumer, 'src/generated/design-system/tokens.css')
    writeFileSync(tokenPath, `${readFileSync(tokenPath, 'utf8')}\n/* broken deploy */\n`)
    const broken = await verifyDesignSystem({ root: consumer })
    assert.equal(broken.ok, false)

    // Roll back: restore only this consumer's previous pin; canonical repo and
    // other consumers are untouched. No database/content migration is needed.
    rmSync(join(consumer, 'src/generated/design-system'), { recursive: true, force: true })
    cpSync(join(backup, 'generated'), join(consumer, 'src/generated/design-system'), {
      recursive: true,
    })
    cpSync(join(backup, 'scripts'), join(consumer, 'scripts'), { recursive: true })
    cpSync(join(backup, 'design-system.lock.json'), join(consumer, 'design-system.lock.json'))

    const restored = await verifyDesignSystem({ root: consumer })
    assert.equal(restored.ok, true, restored.errors.join('\n'))
    const cli = runNode(
      [join(consumer, 'scripts/check-design-system.mjs'), '--root', consumer],
      consumer,
    )
    assert.match(cli, /design-system pin OK/)
    const probe = join(consumer, 'rollback-probe.mjs')
    writeFileSync(
      probe,
      `import { renderMenubar } from './src/generated/design-system/adapters/astro.mjs'
const html = renderMenubar({ pathname: '/', session: { state: 'guest' }, auth: { signInUrl: '/in', signUpUrl: '/up', profileUrl: '/me', communityUrl: '/community' } })
if (!html.includes('site-header')) process.exit(1)
console.log('rollback build OK')
`,
    )
    assert.match(runNode([probe], consumer), /rollback build OK/)
  } finally {
    removeTempDir(temp)
  }
})

test('standards pin rollback restores the previous standards artifact', async () => {
  const temp = makeTempDir('efr-ds-rollback-standards-')
  try {
    const consumer = join(temp, 'consumer')
    const backup = join(temp, 'previous-standards')
    exportPin({
      canonicalRoot: repoRoot,
      consumerRoot: consumer,
      mode: 'engineering-standards',
    })
    cpSync(join(consumer, 'src/generated/engineering-standards'), join(backup, 'generated'), {
      recursive: true,
    })
    cpSync(join(consumer, 'scripts'), join(backup, 'scripts'), { recursive: true })
    cpSync(join(consumer, 'design-system.lock.json'), join(backup, 'design-system.lock.json'))

    const standardsPath = join(
      consumer,
      'src/generated/engineering-standards/engineering-standards.md',
    )
    writeFileSync(standardsPath, `${readFileSync(standardsPath, 'utf8')}\nbroken\n`)
    assert.equal((await verifyDesignSystem({ root: consumer })).ok, false)

    rmSync(join(consumer, 'src/generated/engineering-standards'), { recursive: true, force: true })
    cpSync(join(backup, 'generated'), join(consumer, 'src/generated/engineering-standards'), {
      recursive: true,
    })
    cpSync(join(backup, 'scripts'), join(consumer, 'scripts'), { recursive: true })
    cpSync(join(backup, 'design-system.lock.json'), join(consumer, 'design-system.lock.json'))
    const restored = await verifyDesignSystem({ root: consumer })
    assert.equal(restored.ok, true, restored.errors.join('\n'))
  } finally {
    removeTempDir(temp)
  }
})
