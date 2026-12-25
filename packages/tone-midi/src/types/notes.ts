/**
 * MIDI note representations and types
 *
 * Provides type-safe representations for MIDI notes, velocities, and related values.
 * Uses branded types to prevent accidental mixing of similar numeric types.
 */

/**
 * MIDI note number (0-127)
 *
 * Range:
 * - 0 = C-1 (very low)
 * - 60 = C4 (middle C)
 * - 127 = G9 (very high)
 *
 * @example
 * ```typescript
 * const middleC = 60 as MidiNote
 * const a440 = 69 as MidiNote
 * ```
 */
export type MidiNote = number & { readonly __brand: 'MidiNote' }

/**
 * MIDI velocity (0-127)
 *
 * Represents note attack strength or release velocity.
 * - 0 = Silent (note off)
 * - 1-127 = Varying dynamics
 * - 64 = Default/medium velocity
 * - 127 = Maximum velocity
 *
 * @example
 * ```typescript
 * const soft = 32 as MidiVelocity
 * const medium = 64 as MidiVelocity
 * const hard = 127 as MidiVelocity
 * ```
 */
export type MidiVelocity = number & { readonly __brand: 'MidiVelocity' }

/**
 * MIDI value (0-127)
 *
 * Generic MIDI value for CC, program change, etc.
 * Uses same range as velocity but different semantic meaning.
 *
 * @example
 * ```typescript
 * const ccValue = 64 as MidiValue
 * ```
 */
export type MidiValue = number & { readonly __brand: 'MidiValue' }

/**
 * MIDI controller number (0-127)
 *
 * Identifies which controller is being changed.
 * See MidiCC enum for standard controller numbers.
 *
 * @example
 * ```typescript
 * const modWheel = 1 as MidiController
 * const volume = 7 as MidiController
 * ```
 */
export type MidiController = number & { readonly __brand: 'MidiController' }

/**
 * Note name (e.g., 'C4', 'F#5', 'Bb3')
 *
 * String representation of a note with octave.
 * Format: [A-G][#b]?[octave]
 * - Sharps: C#, D#, F#, G#, A#
 * - Flats: Db, Eb, Gb, Ab, Bb
 * - Octave: -1 to 9 (C4 = middle C)
 *
 * @example
 * ```typescript
 * const middleC: NoteName = 'C4' as NoteName
 * const fSharp5: NoteName = 'F#5' as NoteName
 * const bFlat3: NoteName = 'Bb3' as NoteName
 * ```
 */
export type NoteName = string & { readonly __brand: 'NoteName' }

/**
 * Octave number (-1 to 9)
 *
 * MIDI octave numbering where C4 = middle C.
 * - -1: C-1 (MIDI 0-11)
 * - 0: C0 (MIDI 12-23)
 * - 4: C4 (MIDI 60-71, middle C)
 * - 9: C9 (MIDI 120-127, partial octave)
 *
 * @example
 * ```typescript
 * const octave4 = 4 as Octave  // Middle octave
 * ```
 */
export type Octave = number & { readonly __brand: 'Octave' }

/**
 * Pitch class (0-11)
 *
 * Note within an octave, independent of octave number.
 * - 0 = C
 * - 1 = C# / Db
 * - 2 = D
 * - 3 = D# / Eb
 * - 4 = E
 * - 5 = F
 * - 6 = F# / Gb
 * - 7 = G
 * - 8 = G# / Ab
 * - 9 = A
 * - 10 = A# / Bb
 * - 11 = B
 *
 * @example
 * ```typescript
 * const c = 0 as PitchClass
 * const cSharp = 1 as PitchClass
 * const a = 9 as PitchClass
 * ```
 */
export type PitchClass = number & { readonly __brand: 'PitchClass' }

/**
 * Note with duration for step sequencing
 *
 * Represents a note event in a step sequencer with timing and expression.
 * Supports both single notes and chords.
 *
 * @example
 * ```typescript
 * // Single note
 * const kick: StepNote = {
 *   note: 36 as MidiNote,
 *   velocity: 100 as MidiVelocity,
 *   step: 0,
 *   durationSteps: 1
 * }
 *
 * // Chord
 * const majorChord: StepNote = {
 *   note: [60, 64, 67] as MidiNote[],
 *   velocity: 80 as MidiVelocity,
 *   step: 0,
 *   durationSteps: 4,
 *   probability: 1.0,
 *   gate: 0.9
 * }
 * ```
 */
export interface StepNote {
  /**
   * MIDI note number(s)
   *
   * Single note or array of notes (for chords).
   */
  note: MidiNote | MidiNote[]

  /**
   * Note velocity (0-127)
   *
   * Attack strength for note on.
   */
  velocity: MidiVelocity

  /**
   * Position in bar (0-indexed)
   *
   * For 16th note resolution:
   * - 0-15 = steps within a 4/4 bar
   * - Step 0 = downbeat
   * - Step 4 = beat 2
   * - Step 8 = beat 3
   * - Step 12 = beat 4
   */
  step: number

  /**
   * Length in steps
   *
   * Duration of the note in step units.
   * - 1 = 16th note
   * - 2 = 8th note
   * - 4 = quarter note
   * - 8 = half note
   * - 16 = whole note
   */
  durationSteps: number

  /**
   * Probability of playing (0-1)
   *
   * Optional generative variation parameter.
   * - 0.0 = never plays
   * - 0.5 = 50% chance
   * - 1.0 = always plays (default if omitted)
   */
  probability?: number

  /**
   * Gate percentage (0-1)
   *
   * Optional parameter for humanization/articulation.
   * Percentage of duration the note actually sounds.
   * - 0.0 = instant note off (staccato)
   * - 0.5 = plays for half the duration
   * - 1.0 = plays for full duration (legato, default if omitted)
   */
  gate?: number
}
