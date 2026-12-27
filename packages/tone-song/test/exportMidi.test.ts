import { type Clip, DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import { exportMidi, importMidiPattern, readItems } from '../src/index.js'

describe('exportMidi', () => {
  it('exports Format 1 SMF that round-trips drums and pitched bass through importMidiPattern', () => {
    const drums: Clip = {
      part: 'drums',
      bars: 1,
      notes: [
        { step: 0, length: 1, note: DRUM_NOTES.kick, loudness: 118 },
        { step: 4, length: 1, note: DRUM_NOTES.kick, loudness: 115 },
        { step: 4, length: 1, note: DRUM_NOTES.snare, loudness: 110 },
        { step: 2, length: 1, note: DRUM_NOTES.hat, loudness: 50 },
      ],
    }
    const bass: Clip = {
      part: 'bass',
      bars: 1,
      notes: [
        { step: 0, length: 4, note: 45, loudness: 112 },
        { step: 4, length: 4, note: 48, loudness: 88 },
        { step: 8, length: 4, note: 52, loudness: 96 },
        { step: 12, length: 4, note: 57, loudness: 115 },
      ],
    }

    const bytes = exportMidi([drums, bass], {
      tempo: 104,
      name: 'Roundtrip Song',
    })

    // MThd magic, format 1, 3 tracks (conductor + drums + bass)
    expect(
      String.fromCharCode(
        bytes[0] ?? 0,
        bytes[1] ?? 0,
        bytes[2] ?? 0,
        bytes[3] ?? 0
      )
    ).toBe('MThd')
    expect((bytes[8] ?? 0) * 256 + (bytes[9] ?? 0)).toBe(1)
    expect((bytes[10] ?? 0) * 256 + (bytes[11] ?? 0)).toBe(3)

    // Track 1 = drums (GM channel 9)
    const importedDrums = importMidiPattern(bytes, {
      track: 1,
      name: 'rt-drums-1',
    })
    expect(importedDrums.tempo).toBe(104)
    expect(importedDrums.pattern.part).toBe('drums')
    expect(importedDrums.pattern.bars[0]?.kick).toBe('X...X...........')
    expect(importedDrums.pattern.bars[0]?.snare).toBe('....X...........')
    expect(importedDrums.pattern.bars[0]?.hat).toBe('..o.............')
    expect(readItems(importedDrums.text).problems).toEqual([])

    // Track 2 = bass (in: key, A minor)
    const importedBass = importMidiPattern(bytes, {
      track: 2,
      part: 'bass',
      key: 'A minor',
      name: 'rt-bass-1',
    })
    expect(importedBass.tempo).toBe(104)
    expect(importedBass.pattern.bars[0]?.notes).toBe('1---3---5---8---')
    expect(readItems(importedBass.text).problems).toEqual([])
  })

  it('produces a valid minimal conductor-only SMF when clips is empty', () => {
    const bytes = exportMidi([], { tempo: 120 })
    expect(bytes.length).toBeGreaterThan(14)
    expect((bytes[10] ?? 0) * 256 + (bytes[11] ?? 0)).toBe(1)
  })
})
