import { describe, expect, test } from 'vite-plus/test'

import {
  A440_MIDI,
  DRUM_CHANNEL,
  MIDDLE_C,
  MIDI_CHANNEL_COUNT,
  MIDI_NOTE_MAX,
  MIDI_NOTE_MIN,
  MidiCC,
  type MidiChannel,
  type MidiNote,
  type MidiVelocity,
  NOTE_NAMES,
  type NoteOnEvent,
  PITCH_BEND_CENTER,
} from '../src/index.js'

describe('tone-midi', () => {
  describe('constants', () => {
    test('MIDI note constants are correct', () => {
      expect(MIDDLE_C).toBe(60)
      expect(A440_MIDI).toBe(69)
      expect(MIDI_NOTE_MIN).toBe(0)
      expect(MIDI_NOTE_MAX).toBe(127)
    })

    test('MIDI channel constants are correct', () => {
      expect(MIDI_CHANNEL_COUNT).toBe(16)
      expect(DRUM_CHANNEL).toBe(9)
    })

    test('pitch bend constants are correct', () => {
      expect(PITCH_BEND_CENTER).toBe(0)
    })

    test('note names array has 12 entries', () => {
      expect(NOTE_NAMES).toHaveLength(12)
      expect(NOTE_NAMES[0]).toBe('C')
      expect(NOTE_NAMES[9]).toBe('A')
    })
  })

  describe('MidiCC enum', () => {
    test('standard CC numbers are defined', () => {
      expect(MidiCC.ModWheel).toBe(1)
      expect(MidiCC.Volume).toBe(7)
      expect(MidiCC.Pan).toBe(10)
      expect(MidiCC.Sustain).toBe(64)
      expect(MidiCC.ReverbLevel).toBe(91)
    })
  })

  describe('types', () => {
    test('NoteOnEvent type is usable', () => {
      const noteOn: NoteOnEvent = {
        type: 'noteOn',
        channel: 0 as MidiChannel,
        note: 60 as MidiNote,
        velocity: 100 as MidiVelocity,
        time: 0,
      }

      expect(noteOn.type).toBe('noteOn')
      expect(noteOn.note).toBe(60)
      expect(noteOn.velocity).toBe(100)
    })
  })
})
