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
// What the boxes of the studio pass to each other
export type { Clip, ClipNote, Midi, Part } from './studio'
export { PARTS, STEPS_PER_BAR } from './studio'
