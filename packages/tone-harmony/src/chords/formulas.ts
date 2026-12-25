/**
 * Chord formulas as intervals from root.
 */

/**
 * Chord formula names for known chord types.
 */
export type ChordFormulaName =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'sus2'
  | 'sus4'
  | '7'
  | 'maj7'
  | 'm7'
  | 'dim7'
  | 'm7b5'
  | 'mMaj7'
  | 'aug7'
  | '6'
  | 'm6'
  | '9'
  | 'maj9'
  | 'm9'
  | '11'
  | 'm11'
  | '13'
  | 'add9'
  | 'madd9'
  | 'add11'
  | '5'

/**
 * Chord formulas as intervals from root (in semitones).
 *
 * Each chord type maps to an array of semitone offsets.
 * The root (0) is always included as the first element.
 */
export const CHORD_FORMULAS: Record<ChordFormulaName, readonly number[]> = {
  // Triads
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],

  // 7th chords
  '7': [0, 4, 7, 10], // Dominant 7th
  maj7: [0, 4, 7, 11], // Major 7th
  m7: [0, 3, 7, 10], // Minor 7th
  dim7: [0, 3, 6, 9], // Diminished 7th
  m7b5: [0, 3, 6, 10], // Half-diminished (minor 7 flat 5)
  mMaj7: [0, 3, 7, 11], // Minor-major 7th
  aug7: [0, 4, 8, 10], // Augmented 7th

  // 6th chords
  '6': [0, 4, 7, 9], // Major 6th
  m6: [0, 3, 7, 9], // Minor 6th

  // Extended chords
  '9': [0, 4, 7, 10, 14], // Dominant 9th
  maj9: [0, 4, 7, 11, 14], // Major 9th
  m9: [0, 3, 7, 10, 14], // Minor 9th
  '11': [0, 4, 7, 10, 14, 17], // Dominant 11th
  m11: [0, 3, 7, 10, 14, 17], // Minor 11th
  '13': [0, 4, 7, 10, 14, 17, 21], // Dominant 13th

  // Add chords (no 7th)
  add9: [0, 4, 7, 14], // Add 9 (no 7th)
  madd9: [0, 3, 7, 14], // Minor add 9
  add11: [0, 4, 7, 17], // Add 11

  // Power chord
  '5': [0, 7], // Power chord (root + 5th)
}

/**
 * Get the chord formula by name.
 *
 * @param name - Chord type name
 * @returns Array of semitone offsets or major triad if not found
 *
 * @example
 * getChordFormula('maj7')  // → [0, 4, 7, 11]
 * getChordFormula('unknown')  // → [0, 4, 7] (major triad)
 */
export function getChordFormula(name: string): readonly number[] {
  return (
    (CHORD_FORMULAS as Record<string, readonly number[] | undefined>)[name] ??
    CHORD_FORMULAS.major
  )
}
