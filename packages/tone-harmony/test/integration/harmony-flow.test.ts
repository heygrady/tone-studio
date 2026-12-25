import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  buildAndValidate,
  generatePath,
  generateTonicPhrase,
  randomWalk,
  SYNTHWAVE_TOPOLOGY,
  voiceLeadProgressionMidi,
} from '../../src'

describe('integration/harmony-flow', () => {
  describe('Full harmony chain', () => {
    it('generates voice-led progression from graph', () => {
      const graph = buildAndValidate(SYNTHWAVE_TOPOLOGY)
      const rng = new Rng('chain-seed')

      // Generate path
      const path = generatePath('i', 'VII', graph, rng)
      expect(path.length).toBeGreaterThan(0)
      expect(path[0]).toBe('i')

      // Convert to voicings (simplified - root position triads)
      const voicings: Record<string, number[]> = {
        i: [45, 48, 52], // A minor (A2, C3, E3)
        III: [48, 52, 55], // C major (C3, E3, G3)
        IV: [53, 57, 60], // F major (F3, A3, C4)
        VI: [53, 57, 60], // F major
        VII: [55, 59, 62], // G major (G3, B3, D4)
        iv: [53, 56, 60], // F minor
        v: [52, 55, 59], // E minor
        V: [55, 59, 62], // G major
      }

      const chords = path.map((id) => voicings[id] ?? [60, 64, 67])

      // Voice lead the progression
      const voiceLed = voiceLeadProgressionMidi(chords)
      expect(voiceLed.length).toBe(chords.length)

      // All voice-led chords should have 3 notes
      for (const chord of voiceLed) {
        expect(chord.length).toBe(3)
      }
    })
  })

  describe('Graph traversal with voice leading', () => {
    it('random walk produces voice-led progression', () => {
      const graph = buildAndValidate(SYNTHWAVE_TOPOLOGY)
      const rng = new Rng('walk-seed')

      // Generate random walk
      const walk = randomWalk('i', 8, graph, rng)
      expect(walk.length).toBe(8)
      expect(walk[0]).toBe('i')

      // Convert to voicings
      const voicings: Record<string, number[]> = {
        i: [45, 48, 52],
        III: [48, 52, 55],
        IV: [53, 57, 60],
        VI: [53, 57, 60],
        VII: [55, 59, 62],
        iv: [53, 56, 60],
        v: [52, 55, 59],
        V: [55, 59, 62],
      }

      const chords = walk.map((id) => voicings[id] ?? [60, 64, 67])
      const voiceLed = voiceLeadProgressionMidi(chords)

      expect(voiceLed.length).toBe(8)
    })

    it('tonic phrase ends on i', () => {
      const graph = buildAndValidate(SYNTHWAVE_TOPOLOGY)
      const rng = new Rng('tonic-seed')

      const phrase = generateTonicPhrase('i', 8, graph, rng)
      expect(phrase[phrase.length - 1]).toBe('i')
    })
  })
})
