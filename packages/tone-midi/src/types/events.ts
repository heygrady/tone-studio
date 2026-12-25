/**
 * MIDI event types
 *
 * Provides type-safe representations for all MIDI events using discriminated unions.
 * These types are for music generation, NOT for WebMIDI API integration.
 */

import type { MidiChannel } from './channels'
import type { MidiController, MidiNote, MidiValue, MidiVelocity } from './notes'

/**
 * MIDI event type discriminator
 *
 * Used for discriminated union type narrowing.
 */
export type MidiEventType =
  | 'noteOn'
  | 'noteOff'
  | 'cc'
  | 'pitchBend'
  | 'programChange'
  | 'aftertouch'

/**
 * Base MIDI event interface
 *
 * All MIDI events extend this base interface.
 */
export interface MidiEvent {
  /**
   * Event type discriminator
   *
   * Used for type narrowing in discriminated unions.
   */
  type: MidiEventType

  /**
   * Timestamp
   *
   * Time when event should occur (in transport time).
   * Units and reference depend on context (sequencer, arranger, etc.)
   */
  time: number

  /**
   * MIDI channel (0-15)
   *
   * Target channel for this event.
   */
  channel: MidiChannel
}

/**
 * Note On event
 *
 * Triggers a note to start playing.
 *
 * @example
 * ```typescript
 * const noteOn: NoteOnEvent = {
 *   type: 'noteOn',
 *   channel: 0 as MidiChannel,
 *   note: 60 as MidiNote,  // Middle C
 *   velocity: 100 as MidiVelocity,
 *   time: 0,
 *   duration: 0.5  // Optional: auto-schedule note off
 * }
 * ```
 */
export interface NoteOnEvent extends MidiEvent {
  type: 'noteOn'

  /**
   * MIDI note number (0-127)
   *
   * Pitch to play.
   */
  note: MidiNote

  /**
   * Velocity (0-127)
   *
   * Attack strength.
   * - 0 = Silent (effectively a note off)
   * - 1-127 = Varying dynamics
   */
  velocity: MidiVelocity

  /**
   * Duration in time units
   *
   * Optional duration for automatic note off scheduling.
   * If provided, sequencer can automatically schedule a note off event.
   * Units match the time field.
   */
  duration?: number
}

/**
 * Note Off event
 *
 * Stops a playing note.
 *
 * @example
 * ```typescript
 * const noteOff: NoteOffEvent = {
 *   type: 'noteOff',
 *   channel: 0 as MidiChannel,
 *   note: 60 as MidiNote,
 *   time: 0.5,
 *   velocity: 64 as MidiVelocity  // Optional release velocity
 * }
 * ```
 */
export interface NoteOffEvent extends MidiEvent {
  type: 'noteOff'

  /**
   * MIDI note number (0-127)
   *
   * Pitch to stop.
   */
  note: MidiNote

  /**
   * Release velocity (0-127)
   *
   * Optional release velocity.
   * Rarely used in practice (most instruments ignore it).
   * Defaults to 64 if omitted.
   */
  velocity?: MidiVelocity
}

/**
 * Control Change (CC) event
 *
 * Changes a controller value.
 *
 * @example
 * ```typescript
 * const modWheel: CCEvent = {
 *   type: 'cc',
 *   channel: 0 as MidiChannel,
 *   controller: 1 as MidiController,  // Mod wheel
 *   value: 64 as MidiValue,
 *   time: 0
 * }
 * ```
 */
export interface CCEvent extends MidiEvent {
  type: 'cc'

  /**
   * Controller number (0-127)
   *
   * Identifies which controller to change.
   * See MidiCC enum for standard controller numbers.
   */
  controller: MidiController

  /**
   * Controller value (0-127)
   *
   * New value for the controller.
   */
  value: MidiValue
}

/**
 * Pitch Bend event
 *
 * Applies pitch bend to all notes on the channel.
 *
 * @example
 * ```typescript
 * const pitchBend: PitchBendEvent = {
 *   type: 'pitchBend',
 *   channel: 0 as MidiChannel,
 *   value: 0,  // Center (no bend)
 *   time: 0
 * }
 * ```
 */
export interface PitchBendEvent extends MidiEvent {
  type: 'pitchBend'

  /**
   * Pitch bend value (-8192 to 8191)
   *
   * 14-bit pitch bend value.
   * - -8192 = Maximum downward bend
   * - 0 = No bend (center)
   * - 8191 = Maximum upward bend
   *
   * Actual pitch change depends on pitch bend range setting
   * (typically ±2 semitones by default).
   */
  value: number
}

/**
 * Program Change event
 *
 * Selects an instrument program/patch.
 *
 * @example
 * ```typescript
 * const selectPiano: ProgramChangeEvent = {
 *   type: 'programChange',
 *   channel: 0 as MidiChannel,
 *   program: 0,  // Acoustic Grand Piano in General MIDI
 *   time: 0
 * }
 * ```
 */
export interface ProgramChangeEvent extends MidiEvent {
  type: 'programChange'

  /**
   * Program number (0-127)
   *
   * Selects instrument patch.
   * In General MIDI: 0 = Acoustic Grand Piano, 24 = Acoustic Guitar, etc.
   */
  program: number
}

/**
 * Aftertouch (Channel Pressure) event
 *
 * Applies pressure after note onset to all notes on the channel.
 *
 * Note: This is Channel Aftertouch (affects all notes).
 * Polyphonic Aftertouch (per-note) is not included as it's rarely supported.
 *
 * @example
 * ```typescript
 * const aftertouch: AftertouchEvent = {
 *   type: 'aftertouch',
 *   channel: 0 as MidiChannel,
 *   pressure: 80 as MidiValue,
 *   time: 0
 * }
 * ```
 */
export interface AftertouchEvent extends MidiEvent {
  type: 'aftertouch'

  /**
   * Pressure value (0-127)
   *
   * Amount of pressure applied.
   * Typically used for vibrato, filter, or volume control.
   */
  pressure: MidiValue
}

/**
 * Union of all MIDI event types
 *
 * Use this type for functions that accept any MIDI event.
 * TypeScript will enable type narrowing based on the `type` field.
 *
 * @example
 * ```typescript
 * function handleEvent(event: MidiEventUnion) {
 *   switch (event.type) {
 *     case 'noteOn':
 *       // TypeScript knows this is NoteOnEvent
 *       console.log(`Note on: ${event.note} at velocity ${event.velocity}`)
 *       break
 *     case 'noteOff':
 *       // TypeScript knows this is NoteOffEvent
 *       console.log(`Note off: ${event.note}`)
 *       break
 *     case 'cc':
 *       // TypeScript knows this is CCEvent
 *       console.log(`CC: ${event.controller} = ${event.value}`)
 *       break
 *     // ... handle other types
 *   }
 * }
 * ```
 */
export type MidiEventUnion =
  | NoteOnEvent
  | NoteOffEvent
  | CCEvent
  | PitchBendEvent
  | ProgramChangeEvent
  | AftertouchEvent
