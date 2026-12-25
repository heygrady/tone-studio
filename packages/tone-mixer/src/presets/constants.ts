import type { DefaultSends } from './types.js'

/**
 * Safe authoring bounds for normalization/validation helpers.
 */
export const PRESET_VOLUME_RANGE = {
  min: -48,
  max: 6,
} as const

export const PRESET_PAN_RANGE = {
  min: -1,
  max: 1,
} as const

/**
 * Send levels use normalized linear amounts from 0..1.
 */
export const PRESET_SEND_RANGE = {
  min: 0,
  max: 1,
} as const

/**
 * Practical runtime guardrails for voice metadata.
 */
export const PRESET_POLYPHONY_RANGE = {
  min: 1,
  max: 16,
} as const

export const PRESET_PORTAMENTO_RANGE = {
  min: 0,
  max: 1,
} as const

/**
 * Prefer ambience on sends; insert chains are for character effects.
 */
export const DEFAULT_SENDS: Readonly<DefaultSends> = {
  reverb: 0,
  chorus: 0,
  delay: 0,
}
