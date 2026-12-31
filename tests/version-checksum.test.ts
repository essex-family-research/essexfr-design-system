import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  DESIGN_SYSTEM_VERSION,
  GENERATOR_VERSION,
  LAYOUT_CONTRACT_VERSION,
  STANDARDS_VERSION,
  assertSemver,
  isValidSemver,
} from '../src/version.js'
import { sha256Buffer } from '../src/generator/checksum.js'
import { makeTempDir, readDistJson, readDistText, removeTempDir, repoRoot } from './helpers.js'

test('versions are semantic and agree with package.json', () => {
  for (const version of [
    DESIGN_SYSTEM_VERSION,
    GENERATOR_VERSION,
    LAYOUT_CONTRACT_VERSION,
    STANDARDS_VERSION,
  ]) {
    assert.equal(isValidSemver(version), true, version)
  }
  const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
    version: string
    dependencies?: Record<string, string>
  }
  assert.equal(pkg.version, DESIGN_SYSTEM_VERSION)
  assert.equal(pkg.dependencies, undefined)
  assert.throws(() => assertSemver('1.0'), /semantic version/)
  assert.throws(() => assertSemver('v1.0.0'), /semantic version/)
})

test('manifest carries version, source reference, generator and layout versions', () => {
  const manifest = readDistJson<{
    schemaVersion: number
    package: string
    version: string
    designSystemVersion: string
    standardsVersion: string
    sourceRef: string
    sourceTreeSha256: string
    generatorVersion: string
    layoutContractVersion: string
    instructions: { regenerate: string; check: string; updateConsumer: string }
    artifacts: Array<{ path: string; sha256: string; bytes: number }>
  }>('manifest.json')
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.package, 'design-system')
  assert.equal(manifest.version, DESIGN_SYSTEM_VERSION)
  assert.equal(manifest.designSystemVersion, DESIGN_SYSTEM_VERSION)
  assert.equal(manifest.standardsVersion, STANDARDS_VERSION)
  assert.equal(manifest.generatorVersion, GENERATOR_VERSION)
  assert.equal(manifest.layoutContractVersion, LAYOUT_CONTRACT_VERSION)
  assert.match(manifest.sourceTreeSha256, /^[0-9a-f]{64}$/)
  assert.equal(manifest.sourceRef, `${DESIGN_SYSTEM_VERSION}+tree.${manifest.sourceTreeSha256}`)
  assert.match(manifest.instructions.regenerate, /npm run generate/)
  assert.match(manifest.instructions.check, /npm run check/)
  assert.ok(manifest.instructions.updateConsumer.includes('design-system.lock.json'))
})

test('every manifest checksum matches exact committed artifact bytes', () => {
  const manifest = readDistJson<{
    sourceRef: string
    artifacts: Array<{ path: string; sha256: string; bytes: number }>
  }>('manifest.json')
  for (const artifact of manifest.artifacts) {
    const bytes = readFileSync(join(repoRoot, 'dist', artifact.path))
    assert.equal(bytes.byteLength, artifact.bytes, `byte count for ${artifact.path}`)
    assert.equal(sha256Buffer(bytes), artifact.sha256, `sha256 for ${artifact.path}`)
    const text = bytes.toString('utf8')
    if (!artifact.path.endsWith('.json')) {
      assert.ok(
        text.includes(`source-ref: ${manifest.sourceRef}`),
        `header source-ref for ${artifact.path}`,
      )
      assert.ok(
        text.includes(`generator-version: ${GENERATOR_VERSION}`),
        `header generator for ${artifact.path}`,
      )
      assert.ok(
        text.includes(`version: ${DESIGN_SYSTEM_VERSION}`),
        `header version for ${artifact.path}`,
      )
    }
  }
})

test('JSON artifacts carry metadata and regeneration instructions', () => {
  for (const artifact of ['tokens.json', 'icons.json', 'navigation.json']) {
    const json = readDistJson<{
      meta: {
        artifact: string
        sourceRef: string
        generatorVersion: string
        instructions: { regenerate: string; check: string; updateConsumer: string }
      }
    }>(artifact)
    assert.equal(json.meta.artifact, artifact)
    assert.match(json.meta.sourceRef, /^1\.0\.0\+tree\.[0-9a-f]{64}$/)
    assert.equal(json.meta.generatorVersion, GENERATOR_VERSION)
    assert.match(json.meta.instructions.regenerate, /npm run generate/)
    assert.match(json.meta.instructions.check, /npm run check/)
    assert.ok(json.meta.instructions.updateConsumer.includes('design-system.lock.json'))
  }
})

test('layout contract version is present in editorial CSS and manifest', () => {
  const manifest = readDistJson<{ layoutContractVersion: string }>('manifest.json')
  assert.equal(manifest.layoutContractVersion, '1.0.0')
  assert.match(readDistText('editorial.css'), /layout-contract-version: 1\.0\.0/)
})

test('tampered artifact and missing manifest are detected by checkArtifacts', async () => {
  const { checkArtifacts } = await import('../src/generator/generate.js')
  const temp = makeTempDir('efr-ds-check-')
  try {
    const target = join(temp, 'dist')
    const { cpSync, writeFileSync, rmSync } = await import('node:fs')
    cpSync(join(repoRoot, 'dist'), target, { recursive: true })
    const tokenPath = join(target, 'tokens.css')
    writeFileSync(tokenPath, `${readFileSync(tokenPath, 'utf8')}\n/* hand edit */\n`)
    const tampered = checkArtifacts({ root: repoRoot, outDir: target })
    assert.ok(tampered.some((error) => error.includes('tokens.css')))

    cpSync(join(repoRoot, 'dist'), target, { recursive: true, force: true })
    rmSync(join(target, 'manifest.json'))
    const missing = checkArtifacts({ root: repoRoot, outDir: target })
    assert.ok(missing.some((error) => error.includes('manifest.json')))
  } finally {
    removeTempDir(temp)
  }
})
