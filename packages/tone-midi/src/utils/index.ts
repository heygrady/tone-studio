/**
 * Utility exports for tone-midi
 *
 * Barrel export for all MIDI utilities.
 */

// Note conversion
export {
  frequencyToMidi,
  frequencyToMidiWithCents,
  getOctave,
  getPitchClass,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  parseNoteName,
  transposeNote,
} from './noteConversion'

// Validation
export {
  clampMidiChannel,
  clampMidiController,
  clampMidiNote,
  clampMidiValue,
  clampMidiVelocity,
  clampPitchBend,
  isValidMidiChannel,
  isValidMidiController,
  isValidMidiNote,
  isValidMidiValue,
  isValidMidiVelocity,
  isValidNoteName,
  isValidPitchBend,
} from './validation'
export type { VelocityCurve } from './velocityCurves'
// Velocity curves
export {
  velocityCurveCustom,
  velocityCurveExponential,
  velocityCurveLinear,
  velocityCurveLogarithmic,
  velocityTransform,
} from './velocityCurves'
