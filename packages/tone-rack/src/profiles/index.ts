/**
 * What the instruments sound like, as plain data. This entry does not load
 * Tone.js, so a list or a check can use it.
 *
 * @packageDocumentation
 */

import { rollingSaw } from './rollingSaw.js'
import type { Profile } from './types.js'

export * from '../knobs.js'
export type * from './types.js'

/** Every profile by its name. */
export const PROFILES = {
  'rolling-saw': rollingSaw,
} as const satisfies Record<string, Profile>

export type ProfileName = keyof typeof PROFILES

export const isProfileName = (name: unknown): name is ProfileName =>
  typeof name === 'string' && Object.hasOwn(PROFILES, name)
