/**
 * Version metadata for the shared design system.
 *
 * MAJOR changes break token, layout, markup or renderer contracts.
 * MINOR changes add tokens, icons, navigation entries or components.
 * PATCH changes fix behaviour or documentation without changing contracts.
 */
export const DESIGN_SYSTEM_VERSION = '1.0.0'
export const GENERATOR_VERSION = '1.0.0'
export const LAYOUT_CONTRACT_VERSION = '1.0.0'
export const STANDARDS_VERSION = '1.0.0'
export const MANIFEST_SCHEMA_VERSION = 1
export const LOCK_SCHEMA_VERSION = 1

const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

export function isValidSemver(version: string): boolean {
  return SEMVER_PATTERN.test(version)
}

export function assertSemver(version: string, label = 'version'): void {
  if (!isValidSemver(version)) {
    throw new Error(`${label} must be semantic version MAJOR.MINOR.PATCH, got "${version}"`)
  }
}
