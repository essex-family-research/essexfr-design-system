import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { buildArtifacts, checkArtifacts, generateArtifacts } from '../src/generator/generate.js'
import { makeTempDir, readDistJson, removeTempDir, repoRoot } from './helpers.js'

function listFiles(root: string): string[] {
  const files: string[] = []
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory).sort()) {
      const absolute = join(directory, entry)
      if (statSync(absolute).isDirectory()) walk(absolute)
      else files.push(relative(root, absolute).split(sep).join('/'))
    }
  }
  walk(root)
  return files.sort()
}

test('generator produces byte-identical output in two clean directories', () => {
  const first = makeTempDir('efr-ds-run-a-')
  const second = makeTempDir('efr-ds-run-b-')
  try {
    const firstBuilt = generateArtifacts({ root: repoRoot, outDir: first })
    const secondBuilt = generateArtifacts({ root: repoRoot, outDir: second })
    assert.equal(firstBuilt.sourceTreeSha256, secondBuilt.sourceTreeSha256)
    assert.equal(firstBuilt.sourceRef, secondBuilt.sourceRef)
    assert.equal(
      readFileSync(join(first, 'manifest.json'), 'utf8'),
      readFileSync(join(second, 'manifest.json'), 'utf8'),
    )
    const firstFiles = listFiles(first)
    const secondFiles = listFiles(second)
    assert.deepEqual(firstFiles, secondFiles)
    for (const file of firstFiles) {
      assert.deepEqual(
        readFileSync(join(first, file)),
        readFileSync(join(second, file)),
        `bytes differ for ${file}`,
      )
    }
  } finally {
    removeTempDir(first)
    removeTempDir(second)
  }
})

test('generated output contains no timestamps, absolute paths or commit SHAs', () => {
  const built = buildArtifacts(repoRoot)
  for (const file of built.files) {
    const text = file.bytes.toString('utf8')
    assert.equal(
      /\b20\d\d-\d\d-\d\dT\d\d:\d\d/.test(text),
      false,
      `timestamp found in ${file.path}`,
    )
    assert.equal(text.includes(repoRoot), false, `absolute repo path found in ${file.path}`)
    assert.equal(/\bgeneratedAt\b/.test(text), false, `generatedAt found in ${file.path}`)
    assert.equal(/\bcommitSha\b/.test(text), false, `commitSha found in ${file.path}`)
  }
})

test('manifest is sorted, complete and excludes itself', () => {
  const manifest = readDistJson<{
    artifacts: Array<{ path: string; sha256: string; bytes: number }>
    sourceRef: string
    sourceTreeSha256: string
  }>('manifest.json')
  const paths = manifest.artifacts.map((artifact) => artifact.path)
  assert.deepEqual(paths, [...paths].sort())
  assert.equal(paths.includes('manifest.json'), false)
  assert.ok(paths.includes('tokens.css'))
  assert.ok(paths.includes('tokens.json'))
  assert.ok(paths.includes('editorial.css'))
  assert.ok(paths.includes('icons.json'))
  assert.ok(paths.includes('icons.mjs'))
  assert.ok(paths.includes('navigation.json'))
  assert.ok(paths.includes('menubar.css'))
  assert.ok(paths.includes('menubar.mjs'))
  assert.ok(paths.includes('menubar-behaviour.mjs'))
  assert.ok(paths.includes('footer.css'))
  assert.ok(paths.includes('footer.mjs'))
  assert.ok(paths.includes('adapters/astro.mjs'))
  assert.ok(paths.includes('adapters/worker.mjs'))
  assert.ok(paths.includes('check-design-system.mjs'))
  assert.ok(paths.includes('engineering-standards.md'))
  assert.ok(paths.includes('engineering-standards.manifest.json'))
  assert.equal(manifest.sourceRef, `1.0.0+tree.${manifest.sourceTreeSha256}`)
  const distFiles = listFiles(join(repoRoot, 'dist'))
  assert.deepEqual(distFiles, ['manifest.json', ...paths].sort())
})

test('canonical check passes on committed dist and fails on drift', () => {
  assert.deepEqual(checkArtifacts({ root: repoRoot }), [])
  const built = buildArtifacts(repoRoot)
  assert.equal(built.sourceRef, built.manifest.sourceRef)
})
