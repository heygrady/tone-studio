/**
 * Type exports for tone-midi
 *
 * Barrel export for all MIDI types.
 */

// Channel types
export type { ChannelConfig, ChannelRouting, MidiChannel } from './channels'
// Controller enum
export { MidiCC } from './controllers'

// Event types
export type {
  AftertouchEvent,
  CCEvent,
  MidiEvent,
  MidiEventType,
  MidiEventUnion,
  NoteOffEvent,
  NoteOnEvent,
  PitchBendEvent,
  ProgramChangeEvent,
} from './events'
// Note representations
export type {
  MidiController,
  MidiNote,
  MidiValue,
  MidiVelocity,
  NoteName,
  Octave,
  PitchClass,
  StepNote,
} from './notes'
// Meter specifications
export type { MeterName, MeterSpec, SwingSubdivision } from './meter'
export {
  METER_3_4,
  METER_4_4,
  METER_5_4,
  METER_6_8,
  METER_7_8,
  METERS,
} from './meter'
// What the boxes of the studio pass to each other
export type {
  Clip,
  ClipNote,
  Midi,
  NoteArticulation,
  Part,
  RoleId,
} from './studio'
export { PARTS, STANDARD_PARTS, STEPS_PER_BAR } from './studio'
