/**
 * Pitch domain types for harmony operations.
 *
 * Core MIDI types are re-exported from @heygrady/tone-midi.
 * This module adds harmony-specific types not in tone-midi.
 */

/**
 * Note letter (no accidental).
 * Harmony-specific type not in tone-midi.
 */
export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'

/**
 * Accidental modifier.
 * Harmony-specific type not in tone-midi.
 */
export type Accidental = '' | '#' | 'b'
