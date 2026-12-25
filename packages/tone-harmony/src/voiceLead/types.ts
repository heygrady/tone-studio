/**
 * Voice leading type definitions.
 *
 * Types for tracking state and configuring voice leading constraints.
 */

/**
 * Voice leading state tracked across notes for constraint enforcement.
 */
export interface VoiceLeadingState {
  /** Previous note MIDI number (null at phrase start) */
  previousNote: number | null
  /** Size of last interval in semitones */
  lastIntervalSize: number
  /** Direction of last interval: 1=up, -1=down, 0=same/start */
  lastDirection: 1 | -1 | 0
  /** Count of consecutive intervals in same direction */
  consecutiveSameDirection: number
  /** Current position in chord-motion array */
  motionIndex: number
}

/**
 * Result from voice leading constraint application.
 */
export interface VoiceLeadingResult {
  /** The validated/adjusted note */
  note: number
  /** Updated voice leading state */
  newState: VoiceLeadingState
  /** Whether the note was adjusted */
  wasAdjusted: boolean
  /** Reason for adjustment (debugging) */
  adjustmentReason?: string
}

/**
 * Voice leading constraint configuration.
 */
export interface VoiceLeadingConfig {
  /** Intervals larger than this are "large leaps" */
  largeLeapThreshold: number
  /** Max stepwise motion after a large leap */
  maxStepAfterLeap: number
  /** Max consecutive intervals in same direction */
  maxConsecutiveSameDirection: number
}

/**
 * Note range for voice leading.
 */
export interface NoteRange {
  min: number
  max: number
}
