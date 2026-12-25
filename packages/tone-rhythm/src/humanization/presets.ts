/**
 * Humanization presets and pipeline functions.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'
import { Rng as RngClass } from '@heygrady/tone-math'
import { isStrongBeat } from '../metric/strength.js'
import { applyVelocityVariance, maybeGhostNote } from './ghost.js'
import { maybeOmit } from './omission.js'
import type {
  HumanizationConfig,
  HumanizationContext,
  HumanizationResult,
  HumanizedStep,
  StepData,
} from './types.js'

/**
 * Default humanization configuration.
 */
export const DEFAULT_HUMANIZATION: HumanizationConfig = {
  omitProbability: 0.05,
  ghostProbability: 0.1,
  velocityVariance: 0.1,
}

/**
 * Humanization config presets.
 */
export const HUMANIZATION_PRESETS: Record<string, HumanizationConfig> = {
  minimal: {
    omitProbability: 0.02,
    ghostProbability: 0.05,
    velocityVariance: 0.05,
  },
  normal: {
    omitProbability: 0.05,
    ghostProbability: 0.1,
    velocityVariance: 0.1,
  },
  expressive: {
    omitProbability: 0.08,
    ghostProbability: 0.15,
    velocityVariance: 0.15,
  },
  mechanical: {
    omitProbability: 0,
    ghostProbability: 0,
    velocityVariance: 0,
  },
} as const

/**
 * Apply full humanization pipeline to a note.
 *
 * @param hasNote - Whether there's a note at this step
 * @param velocity - Base velocity (0-1)
 * @param context - Humanization context
 * @param config - Humanization configuration
 * @param rng - Random number generator
 * @returns Humanization result
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { humanizeStep, HUMANIZATION_PRESETS } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * const context = {
 *   isStrongBeat: true,
 *   previousMidi: 60,
 *   availablePitches: [58, 62],
 *   step: 0,
 * }
 *
 * const result = humanizeStep(true, 0.8, context, HUMANIZATION_PRESETS.normal, rng)
 * if (!result.wasOmitted) {
 *   // Play note at result.velocity
 * }
 * ```
 */
export function humanizeStep(
  hasNote: boolean,
  velocity: number,
  context: HumanizationContext,
  config: HumanizationConfig = DEFAULT_HUMANIZATION,
  rng?: Rng
): HumanizationResult {
  const effectiveRng = rng ?? new RngClass(Date.now().toString())

  // If no note, try to add a ghost note (only on weak beats)
  if (!hasNote) {
    const ghostNote = !context.isStrongBeat
      ? maybeGhostNote(
          context.previousMidi,
          context.availablePitches,
          effectiveRng,
          config.ghostProbability
        )
      : null

    return {
      wasOmitted: false,
      velocity: null,
      ghostNote,
    }
  }

  // Check for omission
  if (maybeOmit(effectiveRng, config.omitProbability, context.isStrongBeat)) {
    return {
      wasOmitted: true,
      velocity: null,
      ghostNote: null,
    }
  }

  // Apply velocity variance
  const humanizedVelocity = applyVelocityVariance(
    velocity,
    config.velocityVariance,
    effectiveRng
  )

  return {
    wasOmitted: false,
    velocity: humanizedVelocity,
    ghostNote: null,
  }
}

/**
 * Humanize an array of steps for a bar.
 *
 * @param steps - Array of step data
 * @param availablePitches - MIDI pitches available for ghost notes
 * @param config - Humanization configuration
 * @param rng - Random number generator
 * @returns Array of humanized steps
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { humanizeBar } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * const steps = Array.from({ length: 16 }, (_, i) => ({
 *   hasNote: i % 4 === 0,
 *   pitch: i % 4 === 0 ? 60 : null,
 *   velocity: 0.8,
 * }))
 *
 * const humanized = humanizeBar(steps, [58, 62], undefined, rng)
 * ```
 */
export function humanizeBar(
  steps: StepData[],
  availablePitches: number[],
  config: HumanizationConfig = DEFAULT_HUMANIZATION,
  rng?: Rng
): HumanizedStep[] {
  const effectiveRng = rng ?? new RngClass(Date.now().toString())

  let previousMidi: number | null = null
  const results: HumanizedStep[] = []

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]
    if (step === undefined) {
      continue
    }

    const context: HumanizationContext = {
      isStrongBeat: isStrongBeat(i),
      previousMidi,
      availablePitches,
      step: i,
    }

    const result = humanizeStep(
      step.hasNote,
      step.velocity,
      context,
      config,
      effectiveRng
    )

    // Update previous MIDI for ghost note calculation
    if (step.hasNote && !result.wasOmitted && step.pitch !== null) {
      previousMidi = step.pitch
    }

    results.push({
      hasNote: step.hasNote && !result.wasOmitted,
      pitch: result.wasOmitted ? null : step.pitch,
      velocity: result.velocity,
      wasOmitted: result.wasOmitted,
      ghostNote: result.ghostNote,
    })
  }

  return results
}
