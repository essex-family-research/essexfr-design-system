import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'

import { normalizeNewlines, sha256Buffer } from './checksum.js'

export interface ArtifactFile {
  path: string
  bytes: Buffer
}

export interface ArtifactRecord {
  path: string
  sha256: string
  bytes: number
}

export function toArtifactRecord(file: ArtifactFile): ArtifactRecord {
  return {
    path: file.path,
    sha256: sha256Buffer(file.bytes),
    bytes: file.bytes.byteLength,
  }
}

export function sortArtifactFiles(files: ArtifactFile[]): ArtifactFile[] {
  return [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

export function normalizeArtifactText(text: string): string {
  const normalized = normalizeNewlines(text)
  return normalized.endsWith('\n') ? normalized : `${normalized}\n`
}

export function writeArtifacts(outDir: string, files: ArtifactFile[]): void {
  const sorted = sortArtifactFiles(files)
  const expected = new Set(sorted.map((file) => file.path))
  mkdirSync(outDir, { recursive: true })
  for (const file of sorted) {
    const destination = join(outDir, file.path)
    mkdirSync(dirname(destination), { recursive: true })
    writeFileSync(destination, file.bytes)
  }
  removeUnexpectedFiles(outDir, outDir, expected)
}

function removeUnexpectedFiles(root: string, directory: string, expected: Set<string>): void {
  for (const entry of readdirSync(directory).sort()) {
    const absolute = join(directory, entry)
    const stats = statSync(absolute)
    if (stats.isDirectory()) {
      removeUnexpectedFiles(root, absolute, expected)
      if (readdirSync(absolute).length === 0) rmSync(absolute, { recursive: true, force: true })
    } else {
      const relativePath = relative(root, absolute).split(sep).join('/')
      if (!expected.has(relativePath)) rmSync(absolute, { force: true })
    }
  }
}

export function readArtifacts(directory: string): Map<string, Buffer> {
  const files = new Map<string, Buffer>()
  walk(directory, directory, files)
  return files
}

function walk(root: string, directory: string, files: Map<string, Buffer>): void {
  let entries: string[]
  try {
    entries = readdirSync(directory).sort()
  } catch {
    return
  }
  for (const entry of entries) {
    const absolute = join(directory, entry)
    const stats = statSync(absolute)
    if (stats.isDirectory()) walk(root, absolute, files)
    else if (stats.isFile()) {
      const path = relative(root, absolute).split(sep).join('/')
      files.set(path, readFileSync(absolute))
    }
  }
}

export function compareArtifacts(expected: ArtifactFile[], actual: Map<string, Buffer>): string[] {
  const errors: string[] = []
  const expectedMap = new Map(sortArtifactFiles(expected).map((file) => [file.path, file.bytes]))
  for (const [path, bytes] of expectedMap) {
    const found = actual.get(path)
    if (!found) {
      errors.push(`missing artifact: ${path}`)
    } else if (!found.equals(bytes)) {
      errors.push(`stale or modified artifact: ${path}`)
    }
  }
  for (const path of [...actual.keys()].sort()) {
    if (!expectedMap.has(path)) errors.push(`unexpected artifact: ${path}`)
  }
  return errors
}
