import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { exportPin } from '../src/consumer/export-pin.js'
import { verifyDesignSystem } from '../src/consumer/check-design-system.js'
import { makeTempDir, removeTempDir, repoRoot, runNode } from './helpers.js'

interface LockShape {
  schemaVersion: number
  package: string
  version: string
  designSystemVersion: string
  standardsVersion: string
  layoutContractVersion: string
  sourceRef: string
  sourceTreeSha256: string
  generatorVersion: string
  manifestSha256: string
  generatedDir: string
  checkScript: { path: string; sha256: string; bytes: number }
  artifacts: Array<{ path: string; sha256: string; bytes: number }>
}

test('exportPin writes complete UI generated artifacts and a valid lock file', async () => {
  const temp = makeTempDir('efr-ds-export-')
  try {
    const consumer = join(temp, 'consumer')
    const result = exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    assert.equal(result.version, '1.0.0')
    assert.equal(result.generatedDir, 'src/generated/design-system')
    assert.equal(result.checkScript, 'scripts/check-design-system.mjs')
    assert.equal(existsSync(join(consumer, 'design-system.lock.json')), true)
    assert.equal(existsSync(join(consumer, 'scripts/check-design-system.mjs')), true)

    const lock = JSON.parse(
      readFileSync(join(consumer, 'design-system.lock.json'), 'utf8'),
    ) as LockShape
    assert.equal(lock.schemaVersion, 1)
    assert.equal(lock.package, 'design-system')
    assert.equal(lock.version, '1.0.0')
    assert.equal(lock.designSystemVersion, '1.0.0')
    assert.equal(lock.standardsVersion, '1.0.0')
    assert.equal(lock.layoutContractVersion, '1.0.0')
    assert.match(lock.sourceRef, /^1\.0\.0\+tree\.[0-9a-f]{64}$/)
    assert.match(lock.manifestSha256, /^[0-9a-f]{64}$/)
    assert.equal(lock.checkScript.path, 'scripts/check-design-system.mjs')
    assert.equal(
      lock.artifacts.some((artifact) => artifact.path === 'manifest.json'),
      true,
    )
    assert.equal(
      lock.artifacts.some((artifact) => artifact.path === 'tokens.css'),
      true,
    )
    assert.equal(
      lock.artifacts.some((artifact) => artifact.path === 'adapters/astro.mjs'),
      true,
    )
    assert.equal(
      lock.artifacts.some((artifact) => artifact.path === 'engineering-standards.md'),
      true,
    )
    assert.equal(
      lock.artifacts.some((artifact) => artifact.path === 'check-design-system.mjs'),
      false,
    )

    const resultVerify = await verifyDesignSystem({ root: consumer })
    assert.equal(resultVerify.ok, true, resultVerify.errors.join('\n'))
  } finally {
    removeTempDir(temp)
  }
})

test('consumer check detects missing artifact and tampered check script', async () => {
  const temp = makeTempDir('efr-ds-consumer-tamper-')
  try {
    const consumer = join(temp, 'consumer')
    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    const checkPath = join(consumer, 'scripts/check-design-system.mjs')
    writeFileSync(checkPath, `${readFileSync(checkPath, 'utf8')}\n// tampered\n`)
    const tampered = await verifyDesignSystem({ root: consumer })
    assert.equal(tampered.ok, false)
    assert.ok(tampered.errors.some((error) => error.includes('check script checksum mismatch')))

    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    const generated = join(consumer, 'src/generated/design-system')
    writeFileSync(join(generated, 'extra.txt'), 'extra')
    const extra = await verifyDesignSystem({ root: consumer })
    assert.equal(extra.ok, false)
    assert.ok(extra.errors.some((error) => error.includes('unexpected file')))
  } finally {
    removeTempDir(temp)
  }
})

test('standards-only consumer receives Engineering Standards artifact and check only', async () => {
  const temp = makeTempDir('efr-ds-standards-consumer-')
  try {
    const consumer = join(temp, 'consumer')
    const result = exportPin({
      canonicalRoot: repoRoot,
      consumerRoot: consumer,
      mode: 'engineering-standards',
    })
    assert.equal(result.generatedDir, 'src/generated/engineering-standards')
    const generated = join(consumer, result.generatedDir)
    assert.equal(existsSync(join(generated, 'engineering-standards.md')), true)
    assert.equal(existsSync(join(generated, 'engineering-standards.manifest.json')), true)
    assert.equal(existsSync(join(generated, 'tokens.css')), false)
    assert.equal(existsSync(join(generated, 'menubar.mjs')), false)
    const lock = JSON.parse(
      readFileSync(join(consumer, 'design-system.lock.json'), 'utf8'),
    ) as LockShape
    assert.equal(lock.package, 'engineering-standards')
    assert.equal(lock.artifacts.length, 2)
    assert.equal(lock.version, '1.0.0')

    const verify = await verifyDesignSystem({ root: consumer })
    assert.equal(verify.ok, true, verify.errors.join('\n'))
    const official = join(repoRoot, 'dist/engineering-standards.manifest.json')
    const trusted = await verifyDesignSystem({ root: consumer, officialManifest: official })
    assert.equal(trusted.ok, true, trusted.errors.join('\n'))

    const cli = runNode(
      [join(consumer, 'scripts/check-design-system.mjs'), '--root', consumer],
      consumer,
    )
    assert.match(cli, /design-system pin OK/)

    const standardsPath = join(generated, 'engineering-standards.md')
    writeFileSync(standardsPath, `${readFileSync(standardsPath, 'utf8')}\nmanual edit\n`)
    const tampered = await verifyDesignSystem({ root: consumer })
    assert.equal(tampered.ok, false)
    assert.ok(tampered.errors.some((error) => error.includes('engineering-standards.md')))
  } finally {
    removeTempDir(temp)
  }
})

test('consumer check requires no runtime access to the design-system repository', async () => {
  const temp = makeTempDir('efr-ds-offline-')
  try {
    const consumer = join(temp, 'consumer')
    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    const throwingFetch = (async () => {
      throw new Error('network access forbidden in consumer check')
    }) as unknown as typeof fetch
    const result = await verifyDesignSystem({ root: consumer, fetchImpl: throwingFetch })
    assert.equal(result.ok, true, result.errors.join('\n'))
    const generated = join(consumer, 'src/generated/design-system')
    for (const file of ['tokens.css', 'menubar.mjs', 'footer.mjs', 'adapters/astro.mjs']) {
      const text = readFileSync(join(generated, file), 'utf8')
      assert.equal(
        text.includes(repoRoot),
        false,
        `${file} must not contain canonical absolute paths`,
      )
    }
  } finally {
    removeTempDir(temp)
  }
})
