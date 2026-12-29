export interface Iso226Contour {
  /** Low-shelf boost around ~75 Hz in dB (`0..+3.5 dB`). */
  readonly lowShelfDb: number
  /** High-shelf boost around ~10 kHz in dB (`0..+2.0 dB`). */
  readonly highShelfDb: number
}

const REFERENCE_VOLUME_DB = -12
const CONTOUR_SPAN_DB = 36
const MAX_LOW_SHELF_DB = 3.5
const MAX_HIGH_SHELF_DB = 2.0

/**
 * Subtle perceptual Fletcher-Munson / ISO-226 loudness contour compensation:
 * flat (`0 dB`) at or above `-12 dB`, rising smoothly and monotonically up to
 * `+3.5 dB` low shelf / `+2.0 dB` high shelf as listening volume drops so quiet
 * background music remains warm and articulate.
 */
export function iso226ContourDb(volumeDb: number): Iso226Contour {
  if (!Number.isFinite(volumeDb) || volumeDb >= REFERENCE_VOLUME_DB) {
    return { lowShelfDb: 0, highShelfDb: 0 }
  }
  const normalized = Math.min(
    1,
    Math.max(0, (REFERENCE_VOLUME_DB - volumeDb) / CONTOUR_SPAN_DB)
  )
  const curve = normalized ** 0.85
  return {
    lowShelfDb: Math.round(curve * MAX_LOW_SHELF_DB * 100) / 100,
    highShelfDb: Math.round(curve * MAX_HIGH_SHELF_DB * 100) / 100,
  }
}
