/**
 * Validation utilities
 *
 * Type guards and validators for MIDI values.
 * Provides runtime safety for dynamic values and user input.
 */

import type {
  MidiChannel,
  MidiController,
  MidiNote,
  MidiValue,
  MidiVelocity,
  NoteName,
} from '../types'

// ===== Type Guards =====

/**
 * Check if value is a valid MIDI note number (0-127)
 *
 * Type guard for MidiNote branded type.
 *
 * @param value - Value to check
 * @returns true if value is valid MIDI note
 *
 * @example
 * ```typescript
 * isValidMidiNote(60)    // true
 * isValidMidiNote(-1)    // false
 * isValidMidiNote(128)   // false
 * isValidMidiNote(60.5)  // false
 * isValidMidiNote("60")  // false
 * ```
 */
export function isValidMidiNote(value: unknown): value is MidiNote {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 127
  )
}

/**
 * Check if value is a valid MIDI velocity (0-127)
 *
 * Type guard for MidiVelocity branded type.
 *
 * @param value - Value to check
 * @returns true if value is valid MIDI velocity
 *
 * @example
 * ```typescript
 * isValidMidiVelocity(64)   // true
 * isValidMidiVelocity(0)    // true
 * isValidMidiVelocity(127)  // true
 * isValidMidiVelocity(128)  // false
 * ```
 */
export function isValidMidiVelocity(value: unknown): value is MidiVelocity {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 127
  )
}

/**
 * Check if value is a valid MIDI value (0-127)
 *
 * Type guard for MidiValue branded type.
 * Used for CC values, program numbers, etc.
 *
 * @param value - Value to check
 * @returns true if value is valid MIDI value
 *
 * @example
 * ```typescript
 * isValidMidiValue(64)  // true
 * isValidMidiValue(-1)  // false
 * ```
 */
export function isValidMidiValue(value: unknown): value is MidiValue {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 127
  )
}

/**
 * Check if value is a valid MIDI channel (0-15)
 *
 * Type guard for MidiChannel branded type.
 *
 * @param value - Value to check
 * @returns true if value is valid MIDI channel
 *
 * @example
 * ```typescript
 * isValidMidiChannel(0)   // true
 * isValidMidiChannel(15)  // true
 * isValidMidiChannel(16)  // false
 * ```
 */
export function isValidMidiChannel(value: unknown): value is MidiChannel {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 15
  )
}

/**
 * Check if value is a valid MIDI controller number (0-127)
 *
 * Type guard for MidiController branded type.
 *
 * @param value - Value to check
 * @returns true if value is valid MIDI controller number
 *
 * @example
 * ```typescript
 * isValidMidiController(1)    // true (ModWheel)
 * isValidMidiController(127)  // true
 * isValidMidiController(128)  // false
 * ```
 */
export function isValidMidiController(value: unknown): value is MidiController {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 127
  )
}

/**
 * Check if value is a valid note name
 *
 * Type guard for NoteName branded type.
 * Validates format: [A-G][#|b]?[-]?[0-9]+
 *
 * @param value - Value to check
 * @returns true if value is valid note name
 *
 * @example
 * ```typescript
 * isValidNoteName("C4")   // true
 * isValidNoteName("C#4")  // true
 * isValidNoteName("Db4")  // true
 * isValidNoteName("C-1")  // true
 * isValidNoteName("X4")   // false
 * isValidNoteName(60)     // false
 * ```
 */
export function isValidNoteName(value: unknown): value is NoteName {
  if (typeof value !== 'string') {
    return false
  }

  // Single regex with capture groups for format validation and octave extraction
  const match = value.match(/^[A-Ga-g][#b]?([-]?)(\d+)$/)
  if (!match) {
    return false
  }

  // Validate octave range (-1 to 9)
  const [, negativeSign, octaveStr] = match
  if (!octaveStr) {
    return false
  }
  const octaveNum = Number.parseInt(octaveStr, 10)
  const octave = negativeSign === '-' ? -octaveNum : octaveNum

  return octave >= -1 && octave <= 9
}

/**
 * Check if value is a valid pitch bend value (-8192 to 8191)
 *
 * MIDI pitch bend uses 14-bit signed integer.
 *
 * @param value - Value to check
 * @returns true if value is valid pitch bend
 *
 * @example
 * ```typescript
 * isValidPitchBend(0)      // true (center)
 * isValidPitchBend(-8192)  // true (min)
 * isValidPitchBend(8191)   // true (max)
 * isValidPitchBend(8192)   // false (too high)
 * ```
 */
export function isValidPitchBend(value: unknown): boolean {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= -8192 &&
    value <= 8191
  )
}

// ===== Clamping Functions =====

/**
 * Clamp value to MIDI note range (0-127)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid MidiNote.
 *
 * @param value - Value to clamp
 * @returns Clamped MIDI note (0-127)
 *
 * @example
 * ```typescript
 * clampMidiNote(60)     // 60
 * clampMidiNote(-10)    // 0
 * clampMidiNote(150)    // 127
 * clampMidiNote(60.7)   // 61 (rounded)
 * ```
 */
export function clampMidiNote(value: number): MidiNote {
  const rounded = Math.round(value)
  return Math.max(0, Math.min(127, rounded)) as MidiNote
}

/**
 * Clamp value to MIDI velocity range (0-127)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid MidiVelocity.
 *
 * @param value - Value to clamp
 * @returns Clamped MIDI velocity (0-127)
 *
 * @example
 * ```typescript
 * clampMidiVelocity(64)    // 64
 * clampMidiVelocity(-5)    // 0
 * clampMidiVelocity(200)   // 127
 * ```
 */
export function clampMidiVelocity(value: number): MidiVelocity {
  const rounded = Math.round(value)
  return Math.max(0, Math.min(127, rounded)) as MidiVelocity
}

/**
 * Clamp value to MIDI value range (0-127)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid MidiValue.
 *
 * @param value - Value to clamp
 * @returns Clamped MIDI value (0-127)
 *
 * @example
 * ```typescript
 * clampMidiValue(64)   // 64
 * clampMidiValue(-1)   // 0
 * clampMidiValue(128)  // 127
 * ```
 */
export function clampMidiValue(value: number): MidiValue {
  const rounded = Math.round(value)
  return Math.max(0, Math.min(127, rounded)) as MidiValue
}

/**
 * Clamp value to MIDI channel range (0-15)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid MidiChannel.
 *
 * @param value - Value to clamp
 * @returns Clamped MIDI channel (0-15)
 *
 * @example
 * ```typescript
 * clampMidiChannel(0)    // 0
 * clampMidiChannel(9)    // 9
 * clampMidiChannel(-1)   // 0
 * clampMidiChannel(20)   // 15
 * ```
 */
export function clampMidiChannel(value: number): MidiChannel {
  const rounded = Math.round(value)
  return Math.max(0, Math.min(15, rounded)) as MidiChannel
}

/**
 * Clamp value to MIDI controller range (0-127)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid MidiController.
 *
 * @param value - Value to clamp
 * @returns Clamped MIDI controller (0-127)
 *
 * @example
 * ```typescript
 * clampMidiController(1)    // 1
 * clampMidiController(-1)   // 0
 * clampMidiController(200)  // 127
 * ```
 */
export function clampMidiController(value: number): MidiController {
  const rounded = Math.round(value)
  return Math.max(0, Math.min(127, rounded)) as MidiController
}

/**
 * Clamp value to pitch bend range (-8192 to 8191)
 *
 * Rounds to nearest integer and clamps to valid range.
 * Never throws - always returns valid pitch bend value.
 *
 * @param value - Value to clamp
 * @returns Clamped pitch bend (-8192 to 8191)
 *
 * @example
 * ```typescript
 * clampPitchBend(0)       // 0 (center)
 * clampPitchBend(-10000)  // -8192 (min)
 * clampPitchBend(10000)   // 8191 (max)
 * ```
 */
export function clampPitchBend(value: number): number {
  const rounded = Math.round(value)
  return Math.max(-8192, Math.min(8191, rounded))
}
