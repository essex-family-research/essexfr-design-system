import { createHash } from 'node:crypto'

export function sha256Buffer(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

export function sha256Text(text: string): string {
  return sha256Buffer(Buffer.from(text, 'utf8'))
}

export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n')
}
