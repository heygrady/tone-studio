/**
 * Chord type definitions.
 */

/**
 * Basic chord quality.
 */
export type ChordQuality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'suspended'

/**
 * Extended chord quality including 7th variations.
 */
export type ExtendedQuality =
  | ChordQuality
  | 'dominant7'
  | 'major7'
  | 'minor7'
  | 'diminished7'
  | 'halfDiminished7'
  | 'minorMajor7'

/**
 * Chord extension types.
 */
export type ChordExtension =
  | '7'
  | 'maj7'
  | '9'
  | 'maj9'
  | '11'
  | 'maj11'
  | '13'
  | 'maj13'

/**
 * Chord alteration types.
 */
export type ChordAlteration = 'b5' | '#5' | 'b9' | '#9' | '#11' | 'b13'

/**
 * Voicing type (how chord tones are arranged).
 */
export type VoicingType =
  | 'close'
  | 'spread'
  | 'drop2'
  | 'drop3'
  | 'quartal'
  | 'shell'
