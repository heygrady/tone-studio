/**
 * Humanization types for organic rhythm variation.
 *
 * @packageDocumentation
 */

/**
 * Humanization parameters applied per-note for organic variation.
 */
export interface HumanizationConfig {
  /** 0-0.1: chance to omit a note entirely (micro-silence) */
  omitProbability: number
  /** 0-0.2: chance to add a quiet passing note on empty steps */
  ghostProbability: number
  /** 0-0.15: maximum velocity variance (+/-) */
  velocityVariance: number
  /** 0-0.02: maximum timing offset in seconds (optional) */
  timingVariance?: number | undefined
}

/**
 * Context for humanization decisions.
 */
export interface HumanizationContext {
  /** Is this a strong metric position? */
  isStrongBeat: boolean
  /** Previous MIDI note (for ghost note neighbor calculation) */
  previousMidi: number | null
  /** Available pitches for ghost notes (MIDI numbers) */
  availablePitches: number[]
  /** Current step position (0-15) */
  step: number
}

/**
 * Result from a ghost note decision.
 */
export interface GhostNoteResult {
  /** MIDI note number */
  pitch: number
  /** Duration in steps (typically 1) */
  durationSteps: number
  /** Velocity 0-1 (ghost notes are quiet: 0.3-0.4) */
  velocity: number
}

/**
 * Result from humanization pipeline.
 */
export interface HumanizationResult {
  /** Whether the note was omitted */
  wasOmitted: boolean
  /** Velocity after humanization (null if omitted) */
  velocity: number | null
  /** Ghost note to add (null if none) */
  ghostNote: GhostNoteResult | null
}

/**
 * Step data for batch humanization.
 */
export interface StepData {
  /** Whether there's a note at this step */
  hasNote: boolean
  /** MIDI pitch (null if rest) */
  pitch: number | null
  /** Velocity (ignored if rest) */
  velocity: number
}

/**
 * Humanized step result.
 */
export interface HumanizedStep {
  /** Whether there's a note at this step after humanization */
  hasNote: boolean
  /** MIDI pitch (null if rest or omitted) */
  pitch: number | null
  /** Velocity (null if rest or omitted) */
  velocity: number | null
  /** Whether this was originally a note that got omitted */
  wasOmitted: boolean
  /** Ghost note to add (null if none) */
  ghostNote: GhostNoteResult | null
}
