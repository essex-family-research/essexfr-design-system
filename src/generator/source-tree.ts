import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { normalizeNewlines } from './checksum.js'

const SOURCE_DIRECTORIES = ['src']
const SOURCE_FILES = ['docs/engineering-standards.md']

function posixPath(path: string): string {
  return path.split(sep).join('/')
}

function walkFiles(root: string, directory: string): string[] {
  const target = join(root, directory)
  let entries: string[]
  try {
    entries = readdirSync(target).sort()
  } catch {
    return []
  }
  const files: string[] = []
  for (const entry of entries) {
    const absolute = join(target, entry)
    const stats = statSync(absolute)
    if (stats.isDirectory()) {
      files.push(...walkFiles(root, join(directory, entry)))
    } else if (stats.isFile()) {
      files.push(posixPath(relative(root, absolute)))
    }
  }
  return files
}

/**
 * Hash the canonical design input tree: every file under src/ plus the
 * canonical Engineering Standards document. Paths are relative, sorted and
 * separated by NUL; line endings are normalised so the hash is stable across
 * platforms. Generated output, build output and package metadata are excluded.
 */
export function listSourceInputs(root: string): string[] {
  const files = new Set<string>()
  for (const directory of SOURCE_DIRECTORIES) {
    for (const file of walkFiles(root, directory)) files.add(file)
  }
  for (const file of SOURCE_FILES) {
    try {
      if (statSync(join(root, file)).isFile()) files.add(file)
    } catch {
      // Missing canonical inputs are reported by the generator validation.
    }
  }
  return [...files].sort()
}

export function computeSourceTreeSha256(root: string): string {
  const hash = createHash('sha256')
  for (const file of listSourceInputs(root)) {
    const bytes = Buffer.from(normalizeNewlines(readFileSync(join(root, file), 'utf8')), 'utf8')
    hash.update(`${file}\0`)
    hash.update(bytes)
    hash.update('\0')
  }
  return hash.digest('hex')
}
