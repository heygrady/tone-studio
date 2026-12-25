import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  applyVoiceLeadingMidi,
  ChordMarkov,
  computePitchSpace,
} from '../../src'

describe('integration/melody-workflow', () => {
  describe('ChordMarkov integration', () => {
    it('generates valid progressions', () => {
      const rng = new Rng('markov-seed')
      const matrix = new Map([
        [
          'i',
          new Map([
            ['III', 0.5],
            ['VI', 0.3],
            ['VII', 0.2],
          ]),
        ],
        [
          'III',
          new Map([
            ['VI', 0.6],
            ['VII', 0.4],
          ]),
        ],
        [
          'VI',
          new Map([
            ['VII', 0.5],
            ['i', 0.5],
          ]),
        ],
        [
          'VII',
          new Map([
            ['i', 0.8],
            ['III', 0.2],
          ]),
        ],
      ])

      const voicings = {
        i: [45, 48, 52],
        III: [48, 52, 55],
        VI: [53, 57, 60],
        VII: [55, 59, 62],
      }

      const markov = new ChordMarkov({ matrix, voicings, rng })

      const progression: number[][] = []
      for (let i = 0; i < 8; i++) {
        progression.push(markov.nextVoicing())
      }

      expect(progression.length).toBe(8)
      expect(progression.every((v) => v.length === 3)).toBe(true)
    })
  })

  describe('End-to-end melody workflow', () => {
    it('generates melody space from Markov progression', () => {
      const rng = new Rng('melody-space-seed')
      const matrix = new Map([
        [
          'i',
          new Map([
            ['III', 0.5],
            ['VI', 0.5],
          ]),
        ],
        [
          'III',
          new Map([
            ['VI', 0.5],
            ['i', 0.5],
          ]),
        ],
        ['VI', new Map([['i', 1.0]])],
      ])

      const voicings = {
        i: [45, 48, 52],
        III: [48, 52, 55],
        VI: [53, 57, 60],
      }

      const markov = new ChordMarkov({
        matrix,
        voicings,
        voiceLeading: true,
        rng,
      })

      // Generate 4 chords
      const progression: number[][] = []
      for (let i = 0; i < 4; i++) {
        progression.push(markov.nextVoicing())
      }

      // For each chord, compute pitch space
      const keyPc = 9 // A minor
      const mode = 'aeolian' as const

      for (const voicing of progression) {
        const space = computePitchSpace(voicing, keyPc, mode, 'minor', 60, 84)

        // Each space should have valid notes
        expect(space.chordTones.length).toBeGreaterThan(0)
        expect(space.all.length).toBeGreaterThan(0)

        // All notes in range
        expect(space.all.every((n) => n >= 60 && n <= 84)).toBe(true)
      }
    })

    it('voice leading minimizes movement between chords', () => {
      const chord1 = [60, 64, 67] // C major
      const chord2 = [62, 65, 69] // D minor

      const voiceLed = applyVoiceLeadingMidi(chord1, chord2)

      // Result should be an inversion of D minor that minimizes movement
      // 60->62 (+2), 64->65 (+1), 67->69 (+2) = 5 total semitones
      expect(voiceLed).toEqual([62, 65, 69])
      expect(voiceLed.length).toBe(3)
    })

    it('computes pitch space for melody generation', () => {
      const voicing = [45, 48, 52] // A minor
      const keyPc = 9 // A
      const mode = 'aeolian' as const
      const chordQuality = 'minor' as const

      const pitchSpace = computePitchSpace(
        voicing,
        keyPc,
        mode,
        chordQuality,
        60,
        84
      )

      expect(pitchSpace.chordTones.length).toBeGreaterThan(0)
      expect(pitchSpace.scaleTones.length).toBeGreaterThan(0)
      expect(pitchSpace.all.length).toBeGreaterThan(0)

      // All notes should be in range
      expect(pitchSpace.all.every((n) => n >= 60 && n <= 84)).toBe(true)
    })
  })
})
