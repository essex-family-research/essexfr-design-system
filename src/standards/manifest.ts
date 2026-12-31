import { STANDARDS_VERSION } from '../version.js'

/**
 * Identity of the canonical Engineering Standards publication. The generator
 * writes the readable document with a version/checksum manifest; consumers
 * pin this manifest and never maintain an independently edited standards copy.
 */
export const STANDARDS_PUBLICATION = {
  id: 'essexfr-engineering-standards',
  title: 'Essex Family Research — Engineering Standards',
  version: STANDARDS_VERSION,
  sourcePath: 'docs/engineering-standards.md',
  artifactName: 'engineering-standards.md',
  manifestName: 'engineering-standards.manifest.json',
} as const
