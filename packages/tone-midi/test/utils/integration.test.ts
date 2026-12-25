import { describe, expect, test } from 'vite-plus/test'

import {
  clampMidiNote,
  frequencyToMidi,
  isValidMidiNote,
  isValidMidiVelocity,
  type MidiNote,
  type MidiVelocity,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  velocityCurveExponential,
  velocityTransform,
} from '../../src/index.js'

describe('integration tests', () => {
  test('complete note workflow', () => {
    // Start with note name
    const noteName = 'C#4'

    // Convert to MIDI
    const midi = noteNameToMidi(noteName)
    expect(midi).toBe(61)

    // Convert to frequency
    const freq = midiToFrequency(midi as MidiNote)
    expect(freq).toBeCloseTo(277.18, 2)

    // Convert back to MIDI
    const midiBack = frequencyToMidi(freq)
    expect(midiBack).toBe(midi)

    // Convert back to name
    const nameBack = midiToNoteName(midiBack)
    expect(nameBack).toBe('C#4')
  })

  test('velocity curve workflow', () => {
    // Start with raw velocity
    const rawVelocity = 80 as MidiVelocity

    // Apply exponential curve
    const curved = velocityCurveExponential(rawVelocity)
    expect(curved).toBeLessThan(rawVelocity)

    // Apply transform
    const transformed = velocityTransform(curved, 5, 1.2)
    expect(transformed).toBeGreaterThanOrEqual(0)
    expect(transformed).toBeLessThanOrEqual(127)

    // Validate result
    expect(isValidMidiVelocity(transformed)).toBe(true)
  })

  test('validation and clamping workflow', () => {
    // Invalid user input
    const userInput = 150

    // Validate
    expect(isValidMidiNote(userInput)).toBe(false)

    // Clamp to valid range
    const clamped = clampMidiNote(userInput)
    expect(clamped).toBe(127)
    expect(isValidMidiNote(clamped)).toBe(true)
  })
})
