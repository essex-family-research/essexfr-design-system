import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

export function distPath(relativePath: string): string {
  return join(repoRoot, 'dist', relativePath)
}

export function readDistText(relativePath: string): string {
  return readFileSync(distPath(relativePath), 'utf8')
}

export function readDistJson<T = unknown>(relativePath: string): T {
  return JSON.parse(readDistText(relativePath)) as T
}

export async function importDistModule<T = Record<string, unknown>>(
  relativePath: string,
): Promise<T> {
  return (await import(pathToFileURL(distPath(relativePath)).href)) as T
}

export function makeTempDir(prefix = 'efr-design-system-'): string {
  return mkdtempSync(join(tmpdir(), prefix))
}

export function removeTempDir(path: string): void {
  rmSync(path, { recursive: true, force: true })
}

export function copyDistTo(directory: string): string {
  const target = join(directory, 'dist')
  cpSync(join(repoRoot, 'dist'), target, { recursive: true })
  return target
}

export function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

export function runNode(args: string[], cwd = repoRoot): string {
  return execFileSync(process.execPath, args, { cwd, encoding: 'utf8' })
}
