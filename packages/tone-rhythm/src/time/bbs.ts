/**
 * BBS (Bars-Beats-Steps) format utilities.
 *
 * BBS format uses 1-indexed display (musician-friendly) but 0-indexed internal representation.
 *
 * @packageDocumentation
 */

import type { MeterGrid } from '@heygrady/tone-math'
import type { BBSPosition } from './types.js'

/** Default steps per bar (16th notes in 4/4) */
export const DEFAULT_STEPS_PER_BAR = 16

/** Steps per beat (4 sixteenth notes per quarter note) */
export const STEPS_PER_BEAT = 4

function resolveGrid(meterOrSteps: number | MeterGrid): {
  stepsPerBar: number
  stepsPerBeat: number
} {
  if (typeof meterOrSteps === 'number') {
    return { stepsPerBar: meterOrSteps, stepsPerBeat: STEPS_PER_BEAT }
  }
  return {
    stepsPerBar: meterOrSteps.stepsPerBar,
    stepsPerBeat: meterOrSteps.stepsPerBar / meterOrSteps.beatsPerBar,
  }
}

/**
 * Convert a global step number to BBS position.
 *
 * @param globalStep - Global step number (0-indexed)
 * @param meterOrSteps - Meter spec or steps per bar (default: 16 for 4/4 time)
 * @returns BBS position (0-indexed)
 */
export function stepToBBS(
  globalStep: number,
  meterOrSteps: number | MeterGrid = DEFAULT_STEPS_PER_BAR
): BBSPosition {
  const { stepsPerBar, stepsPerBeat } = resolveGrid(meterOrSteps)
  const bar = Math.floor(globalStep / stepsPerBar)
  const stepInBar = globalStep - bar * stepsPerBar
  const beat = Math.floor(stepInBar / stepsPerBeat)
  const step = stepInBar - beat * stepsPerBeat

  return { bar, beat, step }
}

/**
 * Convert a BBS position to a global step number.
 *
 * @param position - BBS position (0-indexed)
 * @param meterOrSteps - Meter spec or steps per bar (default: 16 for 4/4 time)
 * @returns Global step number (0-indexed)
 */
export function bbsToStep(
  position: BBSPosition,
  meterOrSteps: number | MeterGrid = DEFAULT_STEPS_PER_BAR
): number {
  const { stepsPerBar, stepsPerBeat } = resolveGrid(meterOrSteps)
  const stepsFromBars = position.bar * stepsPerBar
  const stepsFromBeats = position.beat * stepsPerBeat
  return stepsFromBars + stepsFromBeats + position.step
}

/**
 * Format a BBS position as a string.
 * Output is 1-indexed for musician-friendly display (e.g., "1.1.1" for the first step).
 *
 * @param position - BBS position (0-indexed)
 * @returns Formatted string "bar.beat.step" (1-indexed)
 */
export function formatBBS(position: BBSPosition): string {
  return `${position.bar + 1}.${position.beat + 1}.${position.step + 1}`
}

/**
 * Parse a BBS string to a position.
 * Input is expected to be 1-indexed (e.g., "1.1.1" for the first step).
 *
 * @param str - BBS string in "bar.beat.step" format (1-indexed)
 * @returns BBS position (0-indexed)
 * @throws Error if the string format is invalid
 */
export function parseBBS(str: string): BBSPosition {
  const parts = str.split('.')
  if (parts.length !== 3) {
    throw new Error(`Invalid BBS format: "${str}". Expected "bar.beat.step"`)
  }

  const [barStr, beatStr, stepStr] = parts
  const bar = Number.parseInt(barStr ?? '', 10)
  const beat = Number.parseInt(beatStr ?? '', 10)
  const step = Number.parseInt(stepStr ?? '', 10)

  if (Number.isNaN(bar) || Number.isNaN(beat) || Number.isNaN(step)) {
    throw new Error(`Invalid BBS format: "${str}". All parts must be numbers`)
  }

  // Convert from 1-indexed to 0-indexed
  return {
    bar: bar - 1,
    beat: beat - 1,
    step: step - 1,
  }
}
