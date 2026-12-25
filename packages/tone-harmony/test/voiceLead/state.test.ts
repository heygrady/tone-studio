import { describe, expect, it } from 'vite-plus/test'
import type { VoiceLeadingState } from '../../src/voiceLead'
import {
  advanceMotionIndex,
  createInitialVoiceLeadingState,
  updateVoiceLeadingState,
} from '../../src/voiceLead'

describe('voiceLead/state', () => {
  describe('createInitialVoiceLeadingState', () => {
    it('creates state with null previousNote', () => {
      const state = createInitialVoiceLeadingState()
      expect(state.previousNote).toBeNull()
      expect(state.lastIntervalSize).toBe(0)
      expect(state.lastDirection).toBe(0)
      expect(state.consecutiveSameDirection).toBe(0)
      expect(state.motionIndex).toBe(0)
    })
  })

  describe('updateVoiceLeadingState', () => {
    it('sets previousNote on first update', () => {
      const state = createInitialVoiceLeadingState()
      const newState = updateVoiceLeadingState(state, 60)

      expect(newState.previousNote).toBe(60)
      expect(newState.lastIntervalSize).toBe(0)
      expect(newState.lastDirection).toBe(0)
    })

    it('calculates ascending direction', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }
      const newState = updateVoiceLeadingState(state, 65)

      expect(newState.previousNote).toBe(65)
      expect(newState.lastIntervalSize).toBe(5)
      expect(newState.lastDirection).toBe(1)
    })

    it('calculates descending direction', () => {
      const state: VoiceLeadingState = {
        previousNote: 65,
        lastIntervalSize: 0,
        lastDirection: 0,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }
      const newState = updateVoiceLeadingState(state, 60)

      expect(newState.previousNote).toBe(60)
      expect(newState.lastIntervalSize).toBe(5)
      expect(newState.lastDirection).toBe(-1)
    })

    it('tracks consecutive same direction', () => {
      let state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 0,
        lastDirection: 1,
        consecutiveSameDirection: 0,
        motionIndex: 0,
      }

      // Move up
      state = updateVoiceLeadingState(state, 62)
      expect(state.consecutiveSameDirection).toBe(1)

      // Move up again
      state = updateVoiceLeadingState(state, 64)
      expect(state.consecutiveSameDirection).toBe(2)

      // Move down - resets
      state = updateVoiceLeadingState(state, 62)
      expect(state.consecutiveSameDirection).toBe(0)
    })

    it('handles same note (no movement)', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 2,
        lastDirection: 1,
        consecutiveSameDirection: 1,
        motionIndex: 0,
      }
      const newState = updateVoiceLeadingState(state, 60)

      expect(newState.lastDirection).toBe(0)
      expect(newState.lastIntervalSize).toBe(0)
      expect(newState.consecutiveSameDirection).toBe(0)
    })
  })

  describe('advanceMotionIndex', () => {
    it('increments motion index', () => {
      const state = createInitialVoiceLeadingState()
      const newState = advanceMotionIndex(state, 4)

      expect(newState.motionIndex).toBe(1)
    })

    it('wraps around at cycle length', () => {
      const state: VoiceLeadingState = {
        ...createInitialVoiceLeadingState(),
        motionIndex: 3,
      }
      const newState = advanceMotionIndex(state, 4)

      expect(newState.motionIndex).toBe(0)
    })

    it('preserves other state', () => {
      const state: VoiceLeadingState = {
        previousNote: 60,
        lastIntervalSize: 2,
        lastDirection: 1,
        consecutiveSameDirection: 1,
        motionIndex: 0,
      }
      const newState = advanceMotionIndex(state, 4)

      expect(newState.previousNote).toBe(60)
      expect(newState.lastIntervalSize).toBe(2)
      expect(newState.lastDirection).toBe(1)
      expect(newState.consecutiveSameDirection).toBe(1)
    })
  })
})
