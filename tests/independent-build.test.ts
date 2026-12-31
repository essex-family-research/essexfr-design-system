import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { exportPin } from '../src/consumer/export-pin.js'
import { verifyDesignSystem } from '../src/consumer/check-design-system.js'
import { makeTempDir, removeTempDir, repoRoot, runNode } from './helpers.js'

function walkJavaScript(root: string): string[] {
  const files: string[] = []
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory).sort()) {
      const absolute = join(directory, entry)
      if (statSync(absolute).isDirectory()) walk(absolute)
      else if (absolute.endsWith('.mjs')) files.push(absolute)
    }
  }
  walk(root)
  return files
}

test('a consumer can check, syntax-validate and import pinned UI artifacts independently', async () => {
  const temp = makeTempDir('efr-ds-independent-')
  try {
    const consumer = join(temp, 'consumer')
    exportPin({ canonicalRoot: repoRoot, consumerRoot: consumer })
    writeFileSync(
      join(consumer, 'package.json'),
      `${JSON.stringify({ name: 'fixture-consumer', private: true, type: 'module' }, null, 2)}\n`,
    )

    // A production-style build gate: syntax-check every copied module and
    // import the adapters without any design-system repo or network access.
    const jsFiles = walkJavaScript(join(consumer, 'src/generated/design-system'))
    assert.ok(jsFiles.length >= 6)
    for (const file of jsFiles) runNode(['--check', file], consumer)

    const verify = await verifyDesignSystem({
      root: consumer,
      fetchImpl: (async () => {
        throw new Error('no network allowed')
      }) as unknown as typeof fetch,
    })
    assert.equal(verify.ok, true, verify.errors.join('\n'))

    const probe = join(consumer, 'probe.mjs')
    writeFileSync(
      probe,
      `import { renderMenubar, renderFooter, menubarCss, menubarScript } from './src/generated/design-system/adapters/worker.mjs'
const model = {
  pathname: '/',
  session: { state: 'guest' },
  auth: { signInUrl: '/in', signUpUrl: '/up', profileUrl: '/me', communityUrl: '/community' },
}
const menubar = renderMenubar(model)
const footer = renderFooter(model)
if (!menubar.includes('data-menubar') || !footer.includes('efr-footer')) process.exit(2)
if (!menubarCss.includes('.site-header') || !menubarScript.includes('data-menubar')) process.exit(3)
console.log('independent consumer build OK')
`,
    )
    const output = runNode([probe], consumer)
    assert.match(output, /independent consumer build OK/)

    const cli = runNode(
      [join(consumer, 'scripts/check-design-system.mjs'), '--root', consumer],
      consumer,
    )
    assert.match(cli, /design-system pin OK/)
  } finally {
    removeTempDir(temp)
  }
})

test('a standards-only consumer can verify independently of UI artifacts', async () => {
  const temp = makeTempDir('efr-ds-independent-standards-')
  try {
    const consumer = join(temp, 'consumer')
    exportPin({
      canonicalRoot: repoRoot,
      consumerRoot: consumer,
      mode: 'engineering-standards',
    })
    const verify = await verifyDesignSystem({ root: consumer })
    assert.equal(verify.ok, true, verify.errors.join('\n'))
    const manifest = JSON.parse(
      readFileSync(
        join(consumer, 'src/generated/engineering-standards/engineering-standards.manifest.json'),
        'utf8',
      ),
    ) as { package: string; version: string }
    assert.equal(manifest.package, 'engineering-standards')
    assert.equal(manifest.version, '1.0.0')
    const files = walkJavaScript(join(consumer, 'scripts'))
    for (const file of files) runNode(['--check', file], consumer)
    assert.equal(
      relative(consumer, join(consumer, 'src/generated/engineering-standards')).split(sep).length >
        0,
      true,
    )
  } finally {
    removeTempDir(temp)
  }
})
