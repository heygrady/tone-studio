/**
 * Melodic voice leading constraints.
 *
 * Provides constraint enforcement for melodic lines including:
 * - Large leap landing on chord tones
 * - Gap-fill after large leaps
 * - Direction change limits
 */

import type {
  VoiceLeadingConfig,
  VoiceLeadingResult,
  VoiceLeadingState,
} from './types'

/**
 * Default voice leading configuration.
 */
export const DEFAULT_VOICE_LEADING_CONFIG: VoiceLeadingConfig = {
  largeLeapThreshold: 5,
  maxStepAfterLeap: 4,
  maxConsecutiveSameDirection: 2,
}

/**
 * Create initial voice leading state.
 */
export function createInitialVoiceLeadingState(): VoiceLeadingState {
  return {
    previousNote: null,
    lastIntervalSize: 0,
    lastDirection: 0,
    consecutiveSameDirection: 0,
    motionIndex: 0,
  }
}

/**
 * Update voice leading state with a new note.
 *
 * @param state - Current state
 * @param newNote - New MIDI note
 * @returns Updated state
 */
export function updateVoiceLeadingState(
  state: VoiceLeadingState,
  newNote: number
): VoiceLeadingState {
  if (state.previousNote === null) {
    return {
      ...state,
      previousNote: newNote,
      lastIntervalSize: 0,
      lastDirection: 0,
      consecutiveSameDirection: 0,
    }
  }

  const interval = newNote - state.previousNote
  const direction: 1 | -1 | 0 = interval > 0 ? 1 : interval < 0 ? -1 : 0
  const intervalSize = Math.abs(interval)

  const sameDirection = direction !== 0 && direction === state.lastDirection
  const consecutiveSameDirection = sameDirection
    ? state.consecutiveSameDirection + 1
    : 0

  return {
    previousNote: newNote,
    lastIntervalSize: intervalSize,
    lastDirection: direction,
    consecutiveSameDirection,
    motionIndex: state.motionIndex,
  }
}

/**
 * Check if a candidate note satisfies voice leading constraints.
 *
 * @param candidate - Candidate MIDI note
 * @param state - Current voice leading state
 * @param chordTones - Available chord tones
 * @param config - Voice leading configuration
 * @returns True if constraints satisfied
 */
export function checkVoiceLeadingConstraints(
  candidate: number,
  state: VoiceLeadingState,
  chordTones: number[],
  config: VoiceLeadingConfig = DEFAULT_VOICE_LEADING_CONFIG
): boolean {
  if (state.previousNote === null) return true

  const interval = Math.abs(candidate - state.previousNote)
  const direction =
    candidate > state.previousNote ? 1 : candidate < state.previousNote ? -1 : 0

  // Rule 1: Large leaps must land on chord tones
  if (interval > config.largeLeapThreshold) {
    const candidatePc = candidate % 12
    const isChordTone = chordTones.some((ct) => ct % 12 === candidatePc)
    if (!isChordTone) return false
  }

  // Rule 2: After large leap, prefer stepwise (gap-fill)
  if (state.lastIntervalSize > config.largeLeapThreshold) {
    if (interval > config.maxStepAfterLeap) return false
  }

  // Rule 3: Avoid too many consecutive intervals in same direction
  if (direction !== 0 && direction === state.lastDirection) {
    if (state.consecutiveSameDirection >= config.maxConsecutiveSameDirection) {
      return false
    }
  }

  return true
}

/**
 * Score a candidate note for voice leading quality.
 * Higher score = better voice leading.
 *
 * @param candidate - Candidate MIDI note
 * @param state - Current voice leading state
 * @param chordTones - Available chord tones
 * @param config - Voice leading configuration
 * @returns Score (0-1)
 */
export function scoreVoiceLeading(
  candidate: number,
  state: VoiceLeadingState,
  chordTones: number[],
  config: VoiceLeadingConfig = DEFAULT_VOICE_LEADING_CONFIG
): number {
  if (state.previousNote === null) return 0.5

  let score = 0.5

  const interval = Math.abs(candidate - state.previousNote)
  const direction = candidate > state.previousNote ? 1 : -1

  // Prefer stepwise motion
  if (interval <= 2) score += 0.3
  else if (interval <= 4) score += 0.1
  else if (interval > config.largeLeapThreshold) score -= 0.2

  // Prefer chord tones after leaps
  const candidatePc = candidate % 12
  const isChordTone = chordTones.some((ct) => ct % 12 === candidatePc)
  if (isChordTone) score += 0.2

  // Prefer gap-fill after large leap
  if (state.lastIntervalSize > config.largeLeapThreshold) {
    if (direction !== state.lastDirection) score += 0.3
  }

  // Penalize too much same-direction motion
  if (direction === state.lastDirection) {
    score -= state.consecutiveSameDirection * 0.1
  }

  return Math.max(0, Math.min(1, score))
}

/**
 * Apply voice leading constraints, adjusting if needed.
 *
 * @param candidate - Initial candidate note
 * @param state - Current state
 * @param availableNotes - Pool of available notes
 * @param chordTones - Chord tones for landing
 * @param config - Configuration
 * @returns Result with adjusted note and new state
 */
export function applyVoiceLeadingConstraints(
  candidate: number,
  state: VoiceLeadingState,
  availableNotes: number[],
  chordTones: number[],
  config: VoiceLeadingConfig = DEFAULT_VOICE_LEADING_CONFIG
): VoiceLeadingResult {
  // Check if candidate passes constraints
  if (checkVoiceLeadingConstraints(candidate, state, chordTones, config)) {
    return {
      note: candidate,
      newState: updateVoiceLeadingState(state, candidate),
      wasAdjusted: false,
    }
  }

  // Find best alternative
  let bestNote = candidate
  let bestScore = -1

  for (const note of availableNotes) {
    if (checkVoiceLeadingConstraints(note, state, chordTones, config)) {
      const score = scoreVoiceLeading(note, state, chordTones, config)
      if (score > bestScore) {
        bestScore = score
        bestNote = note
      }
    }
  }

  const wasAdjusted = bestNote !== candidate
  const result: VoiceLeadingResult = {
    note: bestNote,
    newState: updateVoiceLeadingState(state, bestNote),
    wasAdjusted,
  }
  if (wasAdjusted) {
    result.adjustmentReason = 'constraint violation'
  }
  return result
}

/**
 * Filter candidates by voice leading constraints.
 *
 * @param candidates - Pool of candidates
 * @param state - Current state
 * @param chordTones - Chord tones
 * @param config - Configuration
 * @returns Filtered candidates that pass constraints
 */
export function filterByVoiceLeading(
  candidates: number[],
  state: VoiceLeadingState,
  chordTones: number[],
  config: VoiceLeadingConfig = DEFAULT_VOICE_LEADING_CONFIG
): number[] {
  return candidates.filter((c) =>
    checkVoiceLeadingConstraints(c, state, chordTones, config)
  )
}

/**
 * Get preferred direction based on state.
 *
 * @param state - Current state
 * @param config - Configuration
 * @returns Preferred direction (1=up, -1=down, 0=either)
 */
export function getPreferredDirection(
  state: VoiceLeadingState,
  config: VoiceLeadingConfig = DEFAULT_VOICE_LEADING_CONFIG
): 1 | -1 | 0 {
  // After large leap, prefer opposite direction
  if (state.lastIntervalSize > config.largeLeapThreshold) {
    return (state.lastDirection * -1) as 1 | -1 | 0
  }

  // After too many same direction, prefer change
  if (state.consecutiveSameDirection >= config.maxConsecutiveSameDirection) {
    return (state.lastDirection * -1) as 1 | -1 | 0
  }

  return 0 // No preference
}

/**
 * Find nearest chord tone in a direction.
 *
 * @param midi - Starting MIDI note
 * @param chordTones - Available chord tones
 * @param direction - Preferred direction (1=up, -1=down, 0=either)
 * @returns Nearest chord tone or original if none found
 */
export function findNearestChordTone(
  midi: number,
  chordTones: number[],
  direction: 1 | -1 | 0 = 0
): number {
  if (chordTones.length === 0) return midi

  const first = chordTones[0]
  if (first === undefined) return midi
  let nearest = first
  let minDistance = Infinity

  for (const ct of chordTones) {
    const distance = Math.abs(midi - ct)
    const correctDirection =
      direction === 0 ||
      (direction === 1 && ct >= midi) ||
      (direction === -1 && ct <= midi)

    if (distance < minDistance && correctDirection) {
      nearest = ct
      minDistance = distance
    }
  }

  return nearest
}

/**
 * Advance motion index for cyclic patterns.
 *
 * @param state - Current state
 * @param chordMotionLength - Length of chord motion cycle
 * @returns State with advanced motionIndex
 */
export function advanceMotionIndex(
  state: VoiceLeadingState,
  chordMotionLength: number
): VoiceLeadingState {
  return {
    ...state,
    motionIndex: (state.motionIndex + 1) % chordMotionLength,
  }
}
