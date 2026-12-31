import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { checkArtifacts } from '../src/generator/generate.js'
import { exportPin } from '../src/consumer/export-pin.js'
import { verifyDesignSystem } from '../src/consumer/check-design-system.js'
import { makeTempDir, removeTempDir, repoRoot, runNode } from './helpers.js'

function createConsumer(temp: string): string {
  const consumer = join(temp, 'consumer')
  exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
  return consumer
}

test('canonical drift detection fails for modified, missing and extra artifacts', () => {
  const temp = makeTempDir('efr-ds-drift-')
  try {
    const dist = join(temp, 'dist')
    cpSync(join(repoRoot, 'dist'), dist, { recursive: true })
    assert.deepEqual(checkArtifacts({ root: repoRoot, outDir: dist }), [])

    writeFileSync(
      join(dist, 'tokens.css'),
      `${readFileSync(join(dist, 'tokens.css'), 'utf8')}\n/* drift */`,
    )
    assert.ok(
      checkArtifacts({ root: repoRoot, outDir: dist }).some((error) =>
        error.includes('tokens.css'),
      ),
    )

    cpSync(join(repoRoot, 'dist'), dist, { recursive: true, force: true })
    rmSync(join(dist, 'footer.css'))
    assert.ok(
      checkArtifacts({ root: repoRoot, outDir: dist }).some((error) =>
        error.includes('footer.css'),
      ),
    )

    cpSync(join(repoRoot, 'dist'), dist, { recursive: true, force: true })
    writeFileSync(join(dist, 'unexpected.txt'), 'drift')
    assert.ok(
      checkArtifacts({ root: repoRoot, outDir: dist }).some((error) =>
        error.includes('unexpected.txt'),
      ),
    )
  } finally {
    removeTempDir(temp)
  }
})

test('consumer check passes locally and fails on manual edit, missing file and version mismatch', async () => {
  const temp = makeTempDir('efr-ds-consumer-drift-')
  try {
    const consumer = createConsumer(temp)
    const clean = await verifyDesignSystem({ root: consumer })
    assert.equal(clean.ok, true, clean.errors.join('\n'))

    const tokenPath = join(consumer, 'src/generated/design-system/tokens.css')
    const original = readFileSync(tokenPath, 'utf8')
    writeFileSync(tokenPath, `${original}\n/* manual edit */\n`)
    const edited = await verifyDesignSystem({ root: consumer })
    assert.equal(edited.ok, false)
    assert.ok(edited.errors.some((error) => error.includes('tokens.css')))

    writeFileSync(tokenPath, original)
    rmSync(join(consumer, 'src/generated/design-system/footer.css'))
    const missing = await verifyDesignSystem({ root: consumer })
    assert.equal(missing.ok, false)
    assert.ok(missing.errors.some((error) => error.includes('footer.css')))

    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    const lockPath = join(consumer, 'design-system.lock.json')
    const lock = JSON.parse(readFileSync(lockPath, 'utf8')) as { version: string }
    lock.version = '9.9.9'
    writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`)
    const mismatch = await verifyDesignSystem({ root: consumer })
    assert.equal(mismatch.ok, false)
    assert.ok(mismatch.errors.some((error) => error.includes('version differs from lock')))
  } finally {
    removeTempDir(temp)
  }
})

test('real copied check script works standalone without network access', () => {
  const temp = makeTempDir('efr-ds-cli-')
  try {
    const consumer = createConsumer(temp)
    const script = join(consumer, 'scripts/check-design-system.mjs')
    const output = runNode([script, '--root', consumer], consumer)
    assert.match(output, /design-system pin OK/)
    const tokenPath = join(consumer, 'src/generated/design-system/tokens.css')
    writeFileSync(tokenPath, `${readFileSync(tokenPath, 'utf8')}\n/* hand edit */`)
    assert.throws(() => runNode([script, '--root', consumer], consumer), /design-system pin error/)
  } finally {
    removeTempDir(temp)
  }
})

test('official manifest verification catches coordinated artifact and checksum edits', async () => {
  const temp = makeTempDir('efr-ds-official-')
  try {
    const consumer = createConsumer(temp)
    const official = join(repoRoot, 'dist/manifest.json')
    const clean = await verifyDesignSystem({ root: consumer, officialManifest: official })
    assert.equal(clean.ok, true, clean.errors.join('\n'))

    // Edit an artifact, then consistently update the local lock and local
    // manifest so local-only checks pass. The official manifest must still fail.
    const generatedDir = join(consumer, 'src/generated/design-system')
    const tokenPath = join(generatedDir, 'tokens.css')
    const editedBytes = Buffer.from(`${readFileSync(tokenPath, 'utf8')}\n/* coordinated edit */\n`)
    writeFileSync(tokenPath, editedBytes)
    const { createHash } = await import('node:crypto')
    const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex')
    const lockPath = join(consumer, 'design-system.lock.json')
    const lock = JSON.parse(readFileSync(lockPath, 'utf8')) as {
      artifacts: Array<{ path: string; sha256: string; bytes: number }>
      manifestSha256: string
    }
    const lockEntry = lock.artifacts.find((artifact) => artifact.path === 'tokens.css')!
    lockEntry.sha256 = sha(editedBytes)
    lockEntry.bytes = editedBytes.byteLength
    const manifestPath = join(generatedDir, 'manifest.json')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      artifacts: Array<{ path: string; sha256: string; bytes: number }>
    }
    const manifestEntry = manifest.artifacts.find((artifact) => artifact.path === 'tokens.css')!
    manifestEntry.sha256 = sha(editedBytes)
    manifestEntry.bytes = editedBytes.byteLength
    const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`)
    writeFileSync(manifestPath, manifestBytes)
    const localManifestEntry = lock.artifacts.find((artifact) => artifact.path === 'manifest.json')!
    localManifestEntry.sha256 = sha(manifestBytes)
    localManifestEntry.bytes = manifestBytes.byteLength
    lock.manifestSha256 = sha(manifestBytes)
    writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`)

    const localOnly = await verifyDesignSystem({ root: consumer })
    assert.equal(localOnly.ok, true, localOnly.errors.join('\n'))
    const trusted = await verifyDesignSystem({ root: consumer, officialManifest: official })
    assert.equal(trusted.ok, false)
    assert.ok(
      trusted.errors.some((error) => error.includes('official release manifest checksum differs')),
    )
  } finally {
    removeTempDir(temp)
  }
})

test('official manifest https verification uses fetch only when requested', async () => {
  const temp = makeTempDir('efr-ds-fetch-')
  try {
    const consumer = createConsumer(temp)
    const officialBytes = readFileSync(join(repoRoot, 'dist/manifest.json'))
    let called = false
    const fetchImpl = (async () => {
      called = true
      return new Response(officialBytes, { status: 200 })
    }) as unknown as typeof fetch
    const result = await verifyDesignSystem({
      root: consumer,
      officialManifest: 'https://example.test/release/manifest.json',
      fetchImpl,
    })
    assert.equal(result.ok, true, result.errors.join('\n'))
    assert.equal(called, true)

    let networkCalled = false
    const local = await verifyDesignSystem({
      root: consumer,
      fetchImpl: (async () => {
        networkCalled = true
        throw new Error('network must not be called')
      }) as unknown as typeof fetch,
    })
    assert.equal(local.ok, true)
    assert.equal(networkCalled, false)
  } finally {
    removeTempDir(temp)
  }
})
