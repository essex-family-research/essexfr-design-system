import {
  DESIGN_SYSTEM_VERSION,
  GENERATOR_VERSION,
  LAYOUT_CONTRACT_VERSION,
  MANIFEST_SCHEMA_VERSION,
  STANDARDS_VERSION,
} from '../version.js'
import type { ArtifactFile, ArtifactRecord } from './writers.js'
import { sortArtifactFiles, toArtifactRecord } from './writers.js'

export const MANIFEST_INSTRUCTIONS = {
  regenerate: 'In essexfr-design-system run: npm run generate',
  check: 'In essexfr-design-system run: npm run check',
  updateConsumer:
    'Copy dist/ artifacts to the consumer generated directory, copy dist/check-design-system.mjs to scripts/check-design-system.mjs, update design-system.lock.json and run the consumer design-system:check script.',
} as const

export interface DesignSystemManifest {
  schemaVersion: number
  package: 'design-system'
  version: string
  designSystemVersion: string
  standardsVersion: string
  sourceRef: string
  sourceTreeSha256: string
  generatorVersion: string
  layoutContractVersion: string
  instructions: typeof MANIFEST_INSTRUCTIONS
  artifacts: ArtifactRecord[]
}

export function buildDesignSystemManifest(
  sourceRef: string,
  sourceTreeSha256: string,
  files: ArtifactFile[],
): DesignSystemManifest {
  const artifacts = sortArtifactFiles(files).map(toArtifactRecord)
  return {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    package: 'design-system',
    version: DESIGN_SYSTEM_VERSION,
    designSystemVersion: DESIGN_SYSTEM_VERSION,
    standardsVersion: STANDARDS_VERSION,
    sourceRef,
    sourceTreeSha256,
    generatorVersion: GENERATOR_VERSION,
    layoutContractVersion: LAYOUT_CONTRACT_VERSION,
    instructions: MANIFEST_INSTRUCTIONS,
    artifacts,
  }
}
