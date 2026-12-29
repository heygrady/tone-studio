/**
 * @heygrady/tone-midi
 *
 * MIDI event types and music representation primitives for music generation.
 *
 * This package provides pure TypeScript types and utilities for working with
 * MIDI semantics. NOT for WebMIDI API integration - this is for music generation.
 *
 * @packageDocumentation
 */

// ===== Type Exports =====

// Re-export all types from types barrel
export type {
  AftertouchEvent,
  CCEvent,
  ChannelConfig,
  ChannelRouting,
  Clip,
  ClipNote,
  MeterName,
  MeterSpec,
  // Channel types
  MidiChannel,
  MidiController,
  Midi,
  MidiEvent,
  // Event types
  MidiEventType,
  MidiEventUnion,
  // Note types
  MidiNote,
  MidiValue,
  MidiVelocity,
  NoteArticulation,
  NoteName,
  NoteOffEvent,
  NoteOnEvent,
  Octave,
  Part,
  PitchBendEvent,
  PitchClass,
  ProgramChangeEvent,
  RoleId,
  StepNote,
  SwingSubdivision,
} from './types'

// Re-export controller enum, meters, and the parts of the studio
export {
  METER_3_4,
  METER_4_4,
  METER_5_4,
  METER_6_8,
  METER_7_8,
  METERS,
  MidiCC,
  PARTS,
  STANDARD_PARTS,
  STEPS_PER_BAR,
} from './types'

// ===== Constant Exports =====

export {
  A440_MIDI,
  DEFAULT_VELOCITY,
  DRUM_CHANNEL,
  FLAT_NOTE_NAMES,
  MAX_VELOCITY,
  MIDDLE_C,
  MIDI_CHANNEL_COUNT,
  MIDI_NOTE_MAX,
  MIDI_NOTE_MIN,
  NOTE_NAMES,
  PITCH_BEND_CENTER,
  PITCH_BEND_MAX,
  PITCH_BEND_MIN,
} from './constants'

// ===== Drums =====

export { DRUM_NOTES, DRUM_VOICES, type DrumVoice, isDrumVoice } from './drums'

// ===== Utilities =====

export type { VelocityCurve } from './utils'
export {
  // Validation
  clampMidiChannel,
  clampMidiController,
  clampMidiNote,
  clampMidiValue,
  clampMidiVelocity,
  clampPitchBend,
  // Note conversion
  frequencyToMidi,
  frequencyToMidiWithCents,
  getOctave,
  getPitchClass,
  isValidMidiChannel,
  isValidMidiController,
  isValidMidiNote,
  isValidMidiValue,
  isValidMidiVelocity,
  isValidNoteName,
  isValidPitchBend,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  parseNoteName,
  transposeNote,
  // Velocity curves
  velocityCurveCustom,
  velocityCurveExponential,
  velocityCurveLinear,
  velocityCurveLogarithmic,
  velocityTransform,
} from './utils'
