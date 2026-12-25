/**
 * ChordMarkov - Probabilistic chord progression generator.
 *
 * Features:
 * - Voice leading aware transitions
 * - Anti-stagnation (forced change after max repeats)
 * - Seeded RNG for reproducibility
 */

import type { Rng } from '@heygrady/tone-math'
import { applyVoiceLeadingMidi } from '../voiceLead'
import type { ChordMarkovConfig, ChordTransitionMatrix } from './types'

/**
 * ChordMarkov - Probabilistic chord progression generator.
 *
 * Generates chord progressions using a Markov chain with:
 * - Weighted random selection based on transition probabilities
 * - Anti-stagnation to prevent endless loops
 * - Optional voice leading for smooth transitions
 *
 * @example
 * import { Rng } from '@heygrady/tone-math'
 *
 * const matrix = new Map([
 *   ['i', new Map([['IV', 0.5], ['V', 0.3], ['i', 0.2]])],
 *   ['IV', new Map([['V', 0.6], ['i', 0.4]])],
 *   ['V', new Map([['i', 0.8], ['IV', 0.2]])],
 * ])
 *
 * const voicings = {
 *   i: [60, 63, 67],   // Am
 *   IV: [65, 69, 72],  // F
 *   V: [67, 71, 74],   // G
 * }
 *
 * const rng = new Rng('my-song-seed')
 * const markov = new ChordMarkov({ matrix, voicings, rng })
 *
 * const chord1 = markov.next()           // Get next chord name
 * const voicing1 = markov.nextVoicing()  // Get next voicing with voice leading
 */
export class ChordMarkov {
  private matrix: ChordTransitionMatrix
  private voicings: Record<string, number[]>
  private current: string
  private repeatCount: number
  private maxRepeats: number
  private previousVoicing: number[]
  private voiceLeading: boolean
  private minOctave: number
  private maxOctave: number
  private rng: Rng

  constructor(config: ChordMarkovConfig) {
    this.matrix = config.matrix
    this.voicings = config.voicings
    this.rng = config.rng // REQUIRED - no fallback
    this.maxRepeats = config.maxRepeats ?? 2
    this.voiceLeading = config.voiceLeading ?? true
    this.minOctave = config.minOctave ?? 2
    this.maxOctave = config.maxOctave ?? 5

    // Initialize to first chord or specified initial
    const chords = Array.from(this.matrix.keys())
    this.current = config.initial ?? chords[0] ?? 'i'
    this.repeatCount = 0
    this.previousVoicing = this.voicings[this.current] ?? [60, 64, 67]
  }

  /**
   * Advance to next chord based on transition probabilities.
   *
   * @returns The name of the next chord
   */
  next(): string {
    const transitions = this.matrix.get(this.current)
    if (!transitions || transitions.size === 0) {
      return this.current
    }

    // Build weighted selection
    const candidates: { chord: string; weight: number }[] = []
    let totalWeight = 0

    for (const [chord, weight] of transitions) {
      // Reduce weight for current chord if at max repeats
      let adjustedWeight = weight
      if (chord === this.current && this.repeatCount >= this.maxRepeats) {
        adjustedWeight = 0 // Force change
      }
      candidates.push({ chord, weight: adjustedWeight })
      totalWeight += adjustedWeight
    }

    // If all weights are 0, pick any non-current chord
    if (totalWeight === 0) {
      const others = candidates.filter((c) => c.chord !== this.current)
      if (others.length > 0) {
        const selected = this.rng.pick(others)
        this.current = selected.chord
        this.repeatCount = 0
        return this.current
      }
      return this.current
    }

    // Weighted random selection (skip 0-weight candidates)
    let random = this.rng.next() * totalWeight
    for (const { chord, weight } of candidates) {
      if (weight === 0) continue // Skip zero-weight candidates
      random -= weight
      if (random <= 0) {
        if (chord === this.current) {
          this.repeatCount++
        } else {
          this.repeatCount = 0
        }
        this.current = chord
        return this.current
      }
    }

    return this.current
  }

  /**
   * Get next voicing with voice leading applied.
   *
   * @returns Array of MIDI pitches for the next chord voicing
   */
  nextVoicing(): number[] {
    const nextChord = this.next()
    const targetVoicing = this.voicings[nextChord] ?? [60, 64, 67]

    if (this.voiceLeading) {
      const voiceLed = applyVoiceLeadingMidi(
        this.previousVoicing,
        targetVoicing,
        this.minOctave,
        this.maxOctave
      )
      this.previousVoicing = voiceLed
      return voiceLed
    }

    this.previousVoicing = targetVoicing
    return targetVoicing
  }

  /**
   * Get current chord name.
   *
   * @returns Current chord symbol
   */
  getCurrentChord(): string {
    return this.current
  }

  /**
   * Get current voicing.
   *
   * @returns Current chord voicing as MIDI pitches
   */
  getCurrentVoicing(): number[] {
    return this.previousVoicing
  }

  /**
   * Get bass root (lowest note in octave 2).
   *
   * @returns MIDI pitch for bass note
   */
  getBassRoot(): number {
    const voicing = this.previousVoicing
    if (voicing.length === 0) return 48

    const root = Math.min(...voicing) % 12
    return 36 + root // Octave 2
  }

  /**
   * Get the RNG seed for saving/reproducing this progression.
   */
  getSeed(): string {
    return this.rng.seed
  }

  /**
   * Reset to initial state.
   *
   * @param chord - Optional chord to reset to (default: first in matrix)
   */
  reset(chord?: string): void {
    const chords = Array.from(this.matrix.keys())
    this.current = chord ?? chords[0] ?? 'i'
    this.repeatCount = 0
    this.previousVoicing = this.voicings[this.current] ?? [60, 64, 67]
  }

  /**
   * Set voice leading enabled/disabled.
   *
   * @param enabled - Whether to apply voice leading
   */
  setVoiceLeading(enabled: boolean): void {
    this.voiceLeading = enabled
  }

  /**
   * Update transition matrix.
   *
   * @param matrix - New transition matrix
   */
  setMatrix(matrix: ChordTransitionMatrix): void {
    this.matrix = matrix
  }

  /**
   * Update voicings.
   *
   * @param voicings - New voicings map
   */
  setVoicings(voicings: Record<string, number[]>): void {
    this.voicings = voicings
  }
}
