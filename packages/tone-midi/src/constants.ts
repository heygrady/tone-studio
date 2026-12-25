/**
 * MIDI constants
 *
 * Standard MIDI constants including note names, ranges, and default values.
 */

import type { MidiChannel, MidiNote, MidiVelocity } from './types'

/**
 * Note names by pitch class (sharps)
 *
 * Maps pitch class (0-11) to note name with sharp notation.
 * - 0 = C
 * - 1 = C#
 * - 2 = D
 * - ...
 * - 11 = B
 */
export const NOTE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const

/**
 * Note names by pitch class (flats)
 *
 * Maps pitch class (0-11) to note name with flat notation.
 * - 0 = C
 * - 1 = Db
 * - 2 = D
 * - ...
 * - 11 = B
 */
export const FLAT_NOTE_NAMES = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

/**
 * MIDI note number for A440
 *
 * A4 = MIDI note 69 = 440 Hz (concert pitch)
 */
export const A440_MIDI = 69 as MidiNote

/**
 * MIDI note number for middle C
 *
 * C4 = MIDI note 60 (middle C on piano)
 */
export const MIDDLE_C = 60 as MidiNote

/**
 * Minimum MIDI note number
 *
 * MIDI note 0 = C-1 (very low)
 */
export const MIDI_NOTE_MIN = 0 as MidiNote

/**
 * Maximum MIDI note number
 *
 * MIDI note 127 = G9 (very high)
 */
export const MIDI_NOTE_MAX = 127 as MidiNote

/**
 * Default velocity for note on
 *
 * 64 = Medium velocity (mid-range dynamics)
 */
export const DEFAULT_VELOCITY = 64 as MidiVelocity

/**
 * Maximum velocity
 *
 * 127 = Maximum velocity (fortissimo)
 */
export const MAX_VELOCITY = 127 as MidiVelocity

/**
 * Number of MIDI channels
 *
 * MIDI supports 16 channels (0-15)
 */
export const MIDI_CHANNEL_COUNT = 16

/**
 * Drum channel (General MIDI)
 *
 * Channel 9 (0-indexed) / Channel 10 (1-indexed display)
 * is traditionally reserved for drums in General MIDI.
 */
export const DRUM_CHANNEL = 9 as MidiChannel

/**
 * Pitch bend center value
 *
 * 0 = No pitch bend (center position)
 * Range: -8192 to +8191 (14-bit)
 */
export const PITCH_BEND_CENTER = 0

/**
 * Minimum pitch bend value
 *
 * -8192 = Maximum downward bend
 */
export const PITCH_BEND_MIN = -8192

/**
 * Maximum pitch bend value
 *
 * +8191 = Maximum upward bend
 */
export const PITCH_BEND_MAX = 8191
