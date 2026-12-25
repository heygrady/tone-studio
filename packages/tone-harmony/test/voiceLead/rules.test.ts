import { describe, expect, it } from 'vite-plus/test'
import type { VoiceLeadingState } from '../../src/voiceLead'
import {
  applyVoiceLeadingConstraints,
  checkVoiceLeadingConstraints,
  createInitialVoiceLeadingState,
  DEFAULT_VOICE_LEADING_CONFIG,
  filterByVoiceLeading,
  findNearestChordTone,
  getPreferredDirection,
  scoreVoiceLeading,
} from '../../src/voiceLead'

describe('voiceLead/rules', () => {
  describe('DEFAULT_VOICE_LEADING_CONFIG', () => {
    it('has expected defaults', () => {
      expect(DEFAULT_VOICE_LEADING_CONFIG.largeLeapThreshold).toBe(5)
      expect(DEFAULT_VOICE_LEADING_CONFIG.maxStepAfterLeap).toBe(4)
      expect(DEFAULT_VOICE_LEADING_CONFIG.maxConsecutiveSameDirection).toBe(2)
    })
  })

  describe('checkVoiceLeadingConstraints', () => {
    const chordTones = [60, 64, 67, 72, 76, 79] // C major across octaves

    it('allows any note from initial state', () => {
      const state = createInitialVoiceLeadingState()
      expect(checkVoiceLeadingConstraints(72, state, chordTones)).toBe(true)
      expect(checkVoiceLeadingConstraints(55, state, chordTones)).toBe(true)
    })

    it('rejects large leap to non-chord-tone', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      // Large leap (>5) to non-chord-tone should fail
      expect(checkVoiceLeadingConstraints(66, state, chordTones)).toBe(false)
      // Large leap to chord-tone should pass
      expect(checkVoiceLeadingConstraints(67, state, chordTones)).toBe(true)
    })

    it('requires stepwise motion after large leap', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 7, // Just had a large leap
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      // Another large leap should fail
      expect(checkVoiceLeadingConstraints(67, state, chordTones)).toBe(false)
      // Stepwise should pass
      expect(checkVoiceLeadingConstraints(62, state, chordTones)).toBe(true)
    })

    it('limits consecutive same direction', () => {
      const state: VoiceLeadingState = {
        previousNote: 64,
        lastIntervalSize: 2,
        lastDirection: 1,
        consecutiveSameDirection: 2, // Already at max
        motionIndex: 0,
      }

      // Another upward motion should fail
      expect(checkVoiceLeadingConstraints(67, state, chordTones)).toBe(false)
      // Downward motion should pass
      expect(checkVoiceLeadingConstraints(62, state, chordTones)).toBe(true)
    })
  })

  describe('scoreVoiceLeading', () => {
    const chordTones = [60, 64, 67]

    it('returns base score for initial state', () => {
      const state = createInitialVoiceLeadingState()
      expect(scoreVoiceLeading(60, state, chordTones)).toBe(0.5)
    })

    it('prefers stepwise motion', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      const stepScore = scoreVoiceLeading(62, state, chordTones)
      const leapScore = scoreVoiceLeading(67, state, chordTones)
      expect(stepScore).toBeGreaterThan(leapScore)
    })

    it('prefers chord tones', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      const chordToneScore = scoreVoiceLeading(64, state, chordTones)
      const nonChordToneScore = scoreVoiceLeading(63, state, chordTones)
      expect(chordToneScore).toBeGreaterThan(nonChordToneScore)
    })

    it('prefers gap-fill after large leap', () => {
      const state: VoiceLeadingState = {
        previousNote: 67, // Just leaped up
        lastIntervalSize: 7,
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      const gapFillScore = scoreVoiceLeading(65, state, chordTones) // Down
      const continueScore = scoreVoiceLeading(69, state, chordTones) // Up
      expect(gapFillScore).toBeGreaterThan(continueScore)
    })

    it('penalizes same-direction motion progressively', () => {
      const state1: VoiceLeadingState = {
        previousNote: 64,
        lastIntervalSize: 2,
        lastDirection: 1,
        consecutiveSameDirection: 1,
        motionIndex: 0,
      }
      const state2 = { ...state1, consecutiveSameDirection: 2 }

      const score1 = scoreVoiceLeading(66, state1, chordTones) // Moving up again
      const score2 = scoreVoiceLeading(66, state2, chordTones) // Moving up third time

      expect(score2).toBeLessThan(score1)
    })

    it('returns score between 0 and 1', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      for (let note = 48; note <= 72; note++) {
        const score = scoreVoiceLeading(note, state, chordTones)
        expect(score).toBeGreaterThanOrEqual(0)
        expect(score).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('applyVoiceLeadingConstraints', () => {
    const chordTones = [60, 64, 67]
    const availableNotes = [60, 62, 64, 65, 67, 69, 71, 72]

    it('returns candidate when constraints satisfied', () => {
      const state = createInitialVoiceLeadingState()
      const result = applyVoiceLeadingConstraints(
        64,
        state,
        availableNotes,
        chordTones
      )

      expect(result.note).toBe(64)
      expect(result.wasAdjusted).toBe(false)
      expect(result.adjustmentReason).toBeUndefined()
    })

    it('adjusts when constraint violated', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 7, // Just had large leap
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      // Request another large leap - should be adjusted
      const result = applyVoiceLeadingConstraints(
        72,
        state,
        availableNotes,
        chordTones
      )

      expect(result.wasAdjusted).toBe(true)
      expect(result.adjustmentReason).toBe('constraint violation')
      expect(result.note).not.toBe(72)
    })

    it('updates state correctly', () => {
      const state = createInitialVoiceLeadingState()
      const result = applyVoiceLeadingConstraints(
        64,
        state,
        availableNotes,
        chordTones
      )

      expect(result.newState.previousNote).toBe(64)
    })

    it('returns original candidate if no available notes satisfy constraints', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 7, // Large leap
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      // Pool of notes that ALL violate constraints (e.g., all are large leaps)
      const availableNotes = [72, 74, 76]
      const chordTones = [60] // None of available match chord tones

      const result = applyVoiceLeadingConstraints(
        72,
        state,
        availableNotes,
        chordTones
      )

      expect(result.note).toBe(72)
      expect(result.wasAdjusted).toBe(false)
    })
  })

  describe('filterByVoiceLeading', () => {
    const chordTones = [60, 64, 67]

    it('returns all candidates from initial state', () => {
      const state = createInitialVoiceLeadingState()
      const candidates = [60, 64, 67, 72]

      const filtered = filterByVoiceLeading(candidates, state, chordTones)
      expect(filtered).toEqual(candidates)
    })

    it('filters candidates that violate constraints', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 7,
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      const candidates = [62, 64, 67, 72] // 62, 64 are steps; 67, 72 are leaps
      const filtered = filterByVoiceLeading(candidates, state, chordTones)

      // Large leaps should be filtered out
      expect(filtered).toContain(62)
      expect(filtered).toContain(64)
      expect(filtered).not.toContain(67)
      expect(filtered).not.toContain(72)
    })
  })

  describe('getPreferredDirection', () => {
    it('returns 0 for initial state', () => {
      const state = createInitialVoiceLeadingState()
      expect(getPreferredDirection(state)).toBe(0)
    })

    it('returns opposite direction after large leap', () => {
      const state: VoiceLeadingState = {
        previousNote: 67,
        lastIntervalSize: 7, // Large leap
        lastDirection: 1, // Up
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      expect(getPreferredDirection(state)).toBe(-1) // Prefer down
    })

    it('returns opposite direction after max consecutive', () => {
      const state: VoiceLeadingState = {
        previousNote: 67,
        lastIntervalSize: 2,
        lastDirection: 1,
        consecutiveSameDirection: 2, // At max
        motionIndex: 0,
      }

      expect(getPreferredDirection(state)).toBe(-1)
    })
  })

  describe('findNearestChordTone', () => {
    const chordTones = [48, 52, 55, 60, 64, 67, 72]

    it('returns original for empty chord tones', () => {
      expect(findNearestChordTone(60, [])).toBe(60)
    })

    it('finds nearest chord tone (no direction preference)', () => {
      expect(findNearestChordTone(61, chordTones)).toBe(60)
      expect(findNearestChordTone(63, chordTones)).toBe(64)
    })

    it('finds nearest chord tone upward', () => {
      expect(findNearestChordTone(61, chordTones, 1)).toBe(64)
      expect(findNearestChordTone(65, chordTones, 1)).toBe(67)
    })

    it('finds nearest chord tone downward', () => {
      expect(findNearestChordTone(63, chordTones, -1)).toBe(60)
      expect(findNearestChordTone(66, chordTones, -1)).toBe(64)
    })

    it('handles exact match', () => {
      expect(findNearestChordTone(60, chordTones)).toBe(60)
      expect(findNearestChordTone(64, chordTones, 1)).toBe(64)
      expect(findNearestChordTone(64, chordTones, -1)).toBe(64)
    })
  })
})
