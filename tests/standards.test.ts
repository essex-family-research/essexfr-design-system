import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { sha256Buffer } from '../src/generator/checksum.js'
import { STANDARDS_PUBLICATION } from '../src/standards/manifest.js'
import { makeTempDir, readDistJson, readDistText, removeTempDir, repoRoot } from './helpers.js'

interface StandardsManifest {
  schemaVersion: number
  package: string
  version: string
  designSystemVersion: string
  standardsVersion: string
  sourceRef: string
  sourceTreeSha256: string
  generatorVersion: string
  artifact: { path: string; sha256: string; bytes: number }
  checkScript: { path: string; sha256: string; bytes: number }
  instructions: { regenerate: string; check: string; updateConsumer: string }
}

test('Engineering Standards canonical document is published with metadata and checksum', () => {
  assert.equal(STANDARDS_PUBLICATION.version, '1.0.0')
  const markdown = readDistText('engineering-standards.md')
  assert.match(markdown, /^<!--\n/)
  assert.match(markdown, /design-system-version: 1\.0\.0/)
  assert.match(markdown, /standard-version: 1\.0\.0|standards-version: 1\.0\.0/)
  assert.match(markdown, /source-ref: 1\.0\.0\+tree\.[0-9a-f]{64}/)
  assert.match(markdown, /^# Essex Family Research — Engineering Standards$/m)
  for (const topic of [
    'Readable Source Code — Optimized Production Build',
    'No monorepo, no private npm registry requirement',
    'Editorial Layout Contract v1',
    'Jodit architecture',
    'Human Maintenance Guide',
    'Independent QA',
    'Definition of Done',
    'OpenSpec process',
  ]) {
    assert.ok(markdown.includes(topic), `standards missing topic: ${topic}`)
  }

  const manifest = readDistJson<StandardsManifest>('engineering-standards.manifest.json')
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.package, 'engineering-standards')
  assert.equal(manifest.version, '1.0.0')
  assert.equal(manifest.designSystemVersion, '1.0.0')
  assert.equal(manifest.standardsVersion, '1.0.0')
  assert.equal(manifest.sourceRef.includes(manifest.sourceTreeSha256), true)
  assert.equal(manifest.artifact.path, 'engineering-standards.md')
  assert.equal(manifest.artifact.bytes, Buffer.byteLength(markdown))
  assert.equal(manifest.artifact.sha256, sha256Buffer(Buffer.from(markdown)))
  assert.equal(manifest.checkScript.path, 'check-design-system.mjs')
})

test('standards manifest is listed in the main design-system manifest', () => {
  const main = readDistJson<{ artifacts: Array<{ path: string; sha256: string }> }>('manifest.json')
  const standards = main.artifacts.find(
    (artifact) => artifact.path === 'engineering-standards.manifest.json',
  )
  const document = main.artifacts.find((artifact) => artifact.path === 'engineering-standards.md')
  assert.ok(standards)
  assert.ok(document)
  assert.equal(
    standards.sha256,
    sha256Buffer(Buffer.from(readDistText('engineering-standards.manifest.json'))),
  )
  assert.equal(document.sha256, sha256Buffer(Buffer.from(readDistText('engineering-standards.md'))))
})

test('canonical standards source and all repository AGENTS references pin v1.0.0', () => {
  const source = readFileSync(join(repoRoot, 'docs/engineering-standards.md'), 'utf8')
  assert.match(source, /^Version: 1\.0\.0$/m)
  const agents = readFileSync(join(repoRoot, 'AGENTS.md'), 'utf8')
  assert.match(agents, /Engineering Standards: pinned to \*\*v1\.0\.0\*\*/)
  assert.ok(agents.includes('docs/engineering-standards.md'))
  assert.ok(agents.includes('dist/engineering-standards.manifest.json'))
})

test('standards manifest tampering is detected by checksum and checkArtifacts', async () => {
  const { checkArtifacts } = await import('../src/generator/generate.js')
  const temp = makeTempDir('efr-ds-standards-tamper-')
  try {
    const dist = join(temp, 'dist')
    const { cpSync, writeFileSync } = await import('node:fs')
    cpSync(join(repoRoot, 'dist'), dist, { recursive: true })
    const manifestPath = join(dist, 'engineering-standards.manifest.json')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as StandardsManifest
    manifest.artifact.sha256 = '0'.repeat(64)
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
    const errors = checkArtifacts({ root: repoRoot, outDir: dist })
    assert.ok(errors.some((error) => error.includes('engineering-standards.manifest.json')))
  } finally {
    removeTempDir(temp)
  }
})
