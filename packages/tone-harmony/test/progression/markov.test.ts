import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import { ChordMarkov, type ChordTransitionMatrix } from '../../src/progression'

describe('progression/markov', () => {
  // Simple test matrix
  const createTestMatrix = (): ChordTransitionMatrix => {
    return new Map([
      [
        'i',
        new Map([
          ['IV', 0.5],
          ['V', 0.3],
          ['i', 0.2],
        ]),
      ],
      [
        'IV',
        new Map([
          ['V', 0.6],
          ['i', 0.4],
        ]),
      ],
      [
        'V',
        new Map([
          ['i', 0.8],
          ['IV', 0.2],
        ]),
      ],
    ])
  }

  const testVoicings = {
    i: [60, 63, 67], // Am
    IV: [65, 69, 72], // F
    V: [67, 71, 74], // G
  }

  describe('constructor', () => {
    it('initializes with default values', () => {
      const rng = new Rng('test-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      expect(markov.getCurrentChord()).toBe('i')
      expect(markov.getCurrentVoicing()).toEqual([60, 63, 67])
    })

    it('respects initial chord', () => {
      const rng = new Rng('initial-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        initial: 'IV',
        rng,
      })

      expect(markov.getCurrentChord()).toBe('IV')
    })
  })

  describe('next', () => {
    it('returns a valid chord from transitions', () => {
      const rng = new Rng('valid-chord-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      const next = markov.next()
      expect(['i', 'IV', 'V']).toContain(next)
    })

    it('generates deterministic progression with same seed', () => {
      const rng1 = new Rng('deterministic-seed')
      const rng2 = new Rng('deterministic-seed')

      const markov1 = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng: rng1,
      })

      const markov2 = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng: rng2,
      })

      const seq1 = [markov1.next(), markov1.next(), markov1.next()]
      const seq2 = [markov2.next(), markov2.next(), markov2.next()]

      expect(seq1).toEqual(seq2)
    })

    it('tracks repeat count', () => {
      const rng = new Rng('repeat-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
        maxRepeats: 2,
      })

      // Start at 'i', repeat should be 0
      expect(markov.getCurrentChord()).toBe('i')

      // Call next multiple times
      for (let i = 0; i < 10; i++) {
        markov.next()
      }

      // Should still produce valid chords
      expect(['i', 'IV', 'V']).toContain(markov.getCurrentChord())
    })
  })

  describe('anti-stagnation', () => {
    it('forces change after max repeats', () => {
      // Matrix where i only goes to i
      const stagnantMatrix: ChordTransitionMatrix = new Map([
        [
          'i',
          new Map([
            ['i', 0.9],
            ['IV', 0.1],
          ]),
        ],
        ['IV', new Map([['i', 1.0]])],
      ])

      // Use a seed that would normally always pick 'i'
      const rng = new Rng('stagnant-seed-picks-first')
      const markov = new ChordMarkov({
        matrix: stagnantMatrix,
        voicings: testVoicings,
        maxRepeats: 2,
        rng,
      })

      // Call next repeatedly - eventually should be forced to IV
      const results: string[] = []
      for (let i = 0; i < 10; i++) {
        results.push(markov.next())
      }

      // Should contain IV at some point due to anti-stagnation
      expect(results).toContain('IV')
    })
  })

  describe('nextVoicing', () => {
    it('returns MIDI pitch arrays', () => {
      const rng = new Rng('voicing-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        voiceLeading: false,
        rng,
      })

      const voicing = markov.nextVoicing()
      expect(Array.isArray(voicing)).toBe(true)
      expect(voicing.length).toBe(3)
      expect(voicing.every((n) => typeof n === 'number')).toBe(true)
    })

    it('applies voice leading when enabled', () => {
      const rng = new Rng('voice-leading-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        voiceLeading: true,
        rng,
      })

      const voicing = markov.nextVoicing()
      // Voice leading should produce valid MIDI pitches
      expect(voicing.every((n) => n >= 0 && n <= 127)).toBe(true)
    })

    it('skips voice leading when disabled', () => {
      const rng = new Rng('no-voice-leading-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        voiceLeading: false,
        rng,
      })

      markov.nextVoicing() // Move to next chord
      const voicing = markov.getCurrentVoicing()

      // Should be the raw voicing (possibly transposed)
      expect(voicing.length).toBe(3)
    })
  })

  describe('getBassRoot', () => {
    it('returns bass note in octave 2', () => {
      const rng = new Rng('bass-root-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      const bass = markov.getBassRoot()
      expect(bass).toBeGreaterThanOrEqual(36) // C2
      expect(bass).toBeLessThan(48) // C3
    })
  })

  describe('getSeed', () => {
    it('returns the RNG seed', () => {
      const rng = new Rng('my-song-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      expect(markov.getSeed()).toBe('my-song-seed')
    })
  })

  describe('reset', () => {
    it('resets to first chord', () => {
      const rng = new Rng('reset-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      markov.next()
      markov.next()
      markov.reset()

      expect(markov.getCurrentChord()).toBe('i')
    })

    it('resets to specified chord', () => {
      const rng = new Rng('reset-to-V-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      markov.reset('V')
      expect(markov.getCurrentChord()).toBe('V')
    })
  })

  describe('setVoiceLeading', () => {
    it('toggles voice leading', () => {
      const rng = new Rng('toggle-vl-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        voiceLeading: true,
        rng,
      })

      markov.setVoiceLeading(false)
      // Should not throw
      const voicing = markov.nextVoicing()
      expect(voicing.length).toBe(3)
    })
  })

  describe('setMatrix', () => {
    it('updates transition matrix', () => {
      const rng = new Rng('set-matrix-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        rng,
      })

      const newMatrix: ChordTransitionMatrix = new Map([
        ['i', new Map([['V', 1.0]])],
        ['V', new Map([['i', 1.0]])],
      ])

      markov.setMatrix(newMatrix)
      const next = markov.next()
      expect(next).toBe('V')
    })
  })

  describe('setVoicings', () => {
    it('updates voicings', () => {
      const rng = new Rng('set-voicings-seed')
      const markov = new ChordMarkov({
        matrix: createTestMatrix(),
        voicings: testVoicings,
        voiceLeading: false,
        rng,
      })

      const newVoicings = {
        i: [48, 51, 55], // Lower Am
        IV: [53, 57, 60],
        V: [55, 59, 62],
      }

      markov.setVoicings(newVoicings)
      markov.reset()

      expect(markov.getCurrentVoicing()).toEqual([48, 51, 55])
    })
  })
})
