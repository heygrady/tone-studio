/**
 * Musical interval definitions and operations.
 */

/**
 * Musical interval definitions in semitones.
 */
export const INTERVALS = {
  // Simple intervals
  unison: 0,
  minor2nd: 1,
  major2nd: 2,
  minor3rd: 3,
  major3rd: 4,
  perfect4th: 5,
  tritone: 6,
  augmented4th: 6,
  diminished5th: 6,
  perfect5th: 7,
  minor6th: 8,
  major6th: 9,
  minor7th: 10,
  major7th: 11,
  octave: 12,

  // Compound intervals
  minor9th: 13,
  major9th: 14,
  minor10th: 15,
  major10th: 16,
  perfect11th: 17,
  augmented11th: 18,
  sharp11th: 18,
  perfect12th: 19,
  minor13th: 20,
  major13th: 21,
} as const

/**
 * Names of all defined intervals.
 */
export type IntervalName = keyof typeof INTERVALS

/**
 * Interval quality classification.
 */
export type IntervalQuality =
  | 'perfect'
  | 'major'
  | 'minor'
  | 'augmented'
  | 'diminished'

/**
 * Get the interval name from semitones (simple intervals only).
 *
 * @param semitones - Number of semitones (0-12)
 * @returns Interval name or undefined if not a standard interval
 *
 * @example
 * semitonesToInterval(7)  // → 'perfect5th'
 * semitonesToInterval(4)  // → 'major3rd'
 */
export function semitonesToInterval(
  semitones: number
): IntervalName | undefined {
  const normalized = ((semitones % 12) + 12) % 12
  const entries = Object.entries(INTERVALS) as [IntervalName, number][]
  const found = entries.find(([, value]) => value === normalized)
  return found?.[0]
}

/**
 * Apply an interval to a MIDI note.
 *
 * @param midi - Base MIDI note
 * @param interval - Interval name or semitones
 * @returns Resulting MIDI note
 *
 * @example
 * applyInterval(60, 'perfect5th')  // → 67
 * applyInterval(60, 7)             // → 67
 */
export function applyInterval(
  midi: number,
  interval: IntervalName | number
): number {
  const semitones =
    typeof interval === 'number' ? interval : INTERVALS[interval]
  return midi + semitones
}
