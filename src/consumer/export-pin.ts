#!/usr/bin/env node
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import { LOCK_SCHEMA_VERSION } from '../version.js'
import { stableStringify } from '../tokens/emit.js'

/**
 * Export a pinned artifact set from this canonical repository into a consumer
 * repository and write design-system.lock.json. This is an explicit human
 * update command (npm run export:pin); consumers never depend on this repo at
 * runtime or build time.
 */
export type PinMode = 'design-system' | 'engineering-standards'

export interface ExportPinOptions {
  canonicalRoot: string
  consumerRoot: string
  mode?: PinMode
  generatedDir?: string
  checkScript?: string
}

export interface ExportPinResult {
  lockPath: string
  generatedDir: string
  checkScript: string
  version: string
  manifestSha256: string
  files: string[]
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function walkFiles(root: string, directory: string): string[] {
  const files: string[] = []
  const walk = (current: string): void => {
    for (const entry of readdirSync(current).sort()) {
      const absolute = join(current, entry)
      const stats = statSync(absolute)
      if (stats.isDirectory()) walk(absolute)
      else if (stats.isFile()) files.push(relative(root, absolute).split(sep).join('/'))
    }
  }
  walk(directory)
  return files.sort()
}

function safeRelative(path: string, label: string): string {
  if (!path || isAbsolute(path) || path.includes('\\') || path.split('/').includes('..')) {
    throw new Error(`${label} must be a safe relative path`)
  }
  return path.split(sep).join('/')
}

function copyFile(source: string, destination: string): Buffer {
  const bytes = readFileSync(source)
  mkdirSync(dirname(destination), { recursive: true })
  writeFileSync(destination, bytes)
  return bytes
}

export function exportPin(options: ExportPinOptions): ExportPinResult {
  const canonicalRoot = resolve(options.canonicalRoot)
  const consumerRoot = resolve(options.consumerRoot)
  const mode: PinMode = options.mode ?? 'design-system'
  const generatedDir = safeRelative(
    options.generatedDir ??
      (mode === 'design-system'
        ? 'src/generated/design-system'
        : 'src/generated/engineering-standards'),
    'generatedDir',
  )
  const checkScript = safeRelative(
    options.checkScript ?? 'scripts/check-design-system.mjs',
    'checkScript',
  )
  const distRoot = join(canonicalRoot, 'dist')
  const destinationDir = join(consumerRoot, generatedDir)
  if (existsSync(destinationDir)) rmSync(destinationDir, { recursive: true, force: true })
  mkdirSync(destinationDir, { recursive: true })

  const checkSource = join(distRoot, 'check-design-system.mjs')
  if (!existsSync(checkSource)) throw new Error(`missing canonical check script: ${checkSource}`)
  const checkBytes = copyFile(checkSource, join(consumerRoot, checkScript))

  let manifestName: string
  let copied: Array<{ path: string; bytes: number; sha256: string }> = []
  if (mode === 'design-system') {
    manifestName = 'manifest.json'
    const manifestPath = join(distRoot, manifestName)
    if (!existsSync(manifestPath)) throw new Error(`missing canonical manifest: ${manifestPath}`)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      package: string
      version: string
      designSystemVersion: string
      standardsVersion: string
      layoutContractVersion: string
      sourceRef: string
      sourceTreeSha256: string
      generatorVersion: string
      artifacts: Array<{ path: string; sha256: string; bytes: number }>
    }
    if (manifest.package !== 'design-system') throw new Error('canonical manifest package mismatch')
    for (const artifact of manifest.artifacts) {
      if (artifact.path === 'check-design-system.mjs') continue
      const source = join(distRoot, artifact.path)
      if (!existsSync(source)) throw new Error(`missing canonical artifact: ${artifact.path}`)
      copyFile(source, join(destinationDir, artifact.path))
    }
    copyFile(manifestPath, join(destinationDir, manifestName))
    const files = walkFiles(destinationDir, destinationDir)
    copied = files.map((path) => {
      const bytes = readFileSync(join(destinationDir, path))
      return { path, bytes: bytes.byteLength, sha256: sha256(bytes) }
    })
    const manifestBytes = readFileSync(manifestPath)
    const lock = {
      schemaVersion: LOCK_SCHEMA_VERSION,
      package: 'design-system',
      version: manifest.version,
      designSystemVersion: manifest.designSystemVersion,
      standardsVersion: manifest.standardsVersion,
      layoutContractVersion: manifest.layoutContractVersion,
      sourceRef: manifest.sourceRef,
      sourceTreeSha256: manifest.sourceTreeSha256,
      generatorVersion: manifest.generatorVersion,
      manifestSha256: sha256(manifestBytes),
      generatedDir,
      checkScript: { path: checkScript, sha256: sha256(checkBytes), bytes: checkBytes.byteLength },
      artifacts: copied,
    }
    const lockPath = join(consumerRoot, 'design-system.lock.json')
    writeFileSync(lockPath, stableStringify(lock))
    return {
      lockPath,
      generatedDir,
      checkScript,
      version: manifest.version,
      manifestSha256: lock.manifestSha256,
      files,
    }
  }

  manifestName = 'engineering-standards.manifest.json'
  const manifestPath = join(distRoot, manifestName)
  if (!existsSync(manifestPath))
    throw new Error(`missing canonical standards manifest: ${manifestPath}`)
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    package: string
    version: string
    designSystemVersion: string
    standardsVersion: string
    layoutContractVersion: string
    sourceRef: string
    sourceTreeSha256: string
    generatorVersion: string
    artifact: { path: string; sha256: string; bytes: number }
  }
  if (manifest.package !== 'engineering-standards') {
    throw new Error('canonical standards manifest package mismatch')
  }
  copyFile(join(distRoot, manifest.artifact.path), join(destinationDir, manifest.artifact.path))
  copyFile(manifestPath, join(destinationDir, manifestName))
  const files = walkFiles(destinationDir, destinationDir)
  copied = files.map((path) => {
    const bytes = readFileSync(join(destinationDir, path))
    return { path, bytes: bytes.byteLength, sha256: sha256(bytes) }
  })
  const manifestBytes = readFileSync(manifestPath)
  const lock = {
    schemaVersion: LOCK_SCHEMA_VERSION,
    package: 'engineering-standards',
    version: manifest.version,
    designSystemVersion: manifest.designSystemVersion,
    standardsVersion: manifest.standardsVersion,
    layoutContractVersion: manifest.layoutContractVersion,
    sourceRef: manifest.sourceRef,
    sourceTreeSha256: manifest.sourceTreeSha256,
    generatorVersion: manifest.generatorVersion,
    manifestSha256: sha256(manifestBytes),
    generatedDir,
    checkScript: { path: checkScript, sha256: sha256(checkBytes), bytes: checkBytes.byteLength },
    artifacts: copied,
  }
  const lockPath = join(consumerRoot, 'design-system.lock.json')
  writeFileSync(lockPath, stableStringify(lock))
  return {
    lockPath,
    generatedDir,
    checkScript,
    version: manifest.version,
    manifestSha256: lock.manifestSha256,
    files,
  }
}

function usage(): string {
  return 'Usage: node build/src/consumer/export-pin.js --consumer <dir> [--mode design-system|engineering-standards] [--generated-dir <path>] [--check-script <path>]'
}

function runCli(argv: string[]): number {
  let consumerRoot: string | undefined
  let mode: PinMode = 'design-system'
  let generatedDir: string | undefined
  let checkScript: string | undefined
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h') {
      console.log(usage())
      return 0
    }
    if (arg === '--consumer') {
      consumerRoot = argv[++index]
      if (!consumerRoot) {
        console.error('--consumer requires a directory')
        return 2
      }
    } else if (arg === '--mode') {
      const value = argv[++index]
      if (value !== 'design-system' && value !== 'engineering-standards') {
        console.error('--mode must be design-system or engineering-standards')
        return 2
      }
      mode = value
    } else if (arg === '--generated-dir') {
      generatedDir = argv[++index]
    } else if (arg === '--check-script') {
      checkScript = argv[++index]
    } else {
      console.error(`Unknown argument: ${arg}\n${usage()}`)
      return 2
    }
  }
  if (!consumerRoot) {
    console.error(usage())
    return 2
  }
  const result = exportPin({
    canonicalRoot: process.cwd(),
    consumerRoot,
    mode,
    generatedDir,
    checkScript,
  })
  console.log(
    `exported ${result.files.length} pinned files to ${result.generatedDir}; lock: ${relative(process.cwd(), result.lockPath)} (version ${result.version})`,
  )
  return 0
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(resolve(process.argv[1]))).href
) {
  process.exitCode = runCli(process.argv.slice(2))
}
