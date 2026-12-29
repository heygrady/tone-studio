/**
 * Swing offset calculations.
 *
 * Swing (or shuffle) creates a lopsided rhythm by delaying every other
 * eighth note position. At full triplet swing, the offbeat is delayed
 * to the third triplet position (2/3 of the way through the beat pair).
 *
 * @packageDocumentation
 */

import type { MeterGrid } from '@heygrady/tone-math'
import type { RhythmStep } from '../types.js'

/** Minimal structural meter with optional swing subdivision compatible with `MeterSpec`. */
export interface SwingMeter extends MeterGrid {
  readonly swingSubdivision?: '8n' | '16n' | '8t'
}

/**
 * Default resolution for swing (16th notes).
 */
const DEFAULT_RESOLUTION = 16

/**
 * Maximum swing offset as a fraction of the beat pair.
 * Full triplet swing = 1/3 (the offbeat moves to the 3rd triplet position).
 */
const MAX_SWING_FRACTION = 1 / 3

/**
 * Get the swing positions for a resolution or `MeterSpec`.
 * These are the positions that get delayed when swing is applied.
 *
 * When given a numeric resolution (legacy):
 * - `16`: `[2, 6, 10, 14]` (8th-note offbeats on a 16th-note grid)
 * - `8`: `[1, 3, 5, 7]` (8th-note offbeats on an 8th-note grid)
 *
 * When given a `SwingMeter` / `MeterSpec`, positions follow `swingSubdivision`:
 * - `'8n'`: mid-beat offbeat of each beat (`b * stepsPerBeat + floor(stepsPerBeat / 2)`)
 * - `'16n'`: every odd 16th-note step (`1, 3, 5, ... < stepsPerBar`)
 * - `'8t'`: compound triplet offbeats (`step % 3 === 1`, e.g. `[1, 4, 7, 10]` in 6/8)
 */
export function getSwingPositions(
  resolutionOrMeter: number | SwingMeter = DEFAULT_RESOLUTION
): number[] {
  if (typeof resolutionOrMeter === 'number') {
    if (resolutionOrMeter === 8) {
      return [1, 3, 5, 7]
    }
    return [2, 6, 10, 14]
  }

  const {
    stepsPerBar,
    beatsPerBar,
    swingSubdivision = '8n',
  } = resolutionOrMeter
  const positions: number[] = []
  if (swingSubdivision === '16n') {
    for (let s = 1; s < stepsPerBar; s += 2) positions.push(s)
    return positions
  }
  if (swingSubdivision === '8t') {
    for (let s = 1; s < stepsPerBar; s += 3) positions.push(s)
    return positions
  }
  // '8n': delay the offbeat halfway through each beat
  const stepsPerBeat = Math.max(2, Math.round(stepsPerBar / beatsPerBar))
  const halfBeat = Math.floor(stepsPerBeat / 2)
  for (let b = 0; b < beatsPerBar; b++) {
    const pos = b * stepsPerBeat + halfBeat
    if (pos < stepsPerBar) positions.push(pos)
  }
  return positions
}

/**
 * Check if a step position is a swing position.
 */
function isSwingPosition(
  step: number,
  resolutionOrMeter: number | SwingMeter = DEFAULT_RESOLUTION
): boolean {
  const barLen =
    typeof resolutionOrMeter === 'number'
      ? resolutionOrMeter === 8
        ? 8
        : 16
      : resolutionOrMeter.stepsPerBar
  const wrappedStep = ((step % barLen) + barLen) % barLen
  const positions = getSwingPositions(resolutionOrMeter)
  return positions.includes(wrappedStep)
}

/**
 * Generate a swing timing offset for a step.
 */
export function swingOffset(
  step: number,
  amount: number,
  resolutionOrMeter: number | SwingMeter = DEFAULT_RESOLUTION
): number {
  if (amount <= 0) {
    return 0
  }

  if (!isSwingPosition(step, resolutionOrMeter)) {
    return 0
  }

  return amount * MAX_SWING_FRACTION
}

/**
 * Add swing to a rhythm pattern.
 * Shifts off-beat positions according to the resolution or `MeterSpec`.
 */
export function applySwing(
  rhythm: RhythmStep[],
  swingAmount: number,
  meter?: SwingMeter
): RhythmStep[] {
  if (swingAmount <= 0) {
    return rhythm.map((step) => ({ ...step }))
  }

  return rhythm.map((step) => {
    const offset = swingOffset(
      step.step,
      swingAmount,
      meter ?? DEFAULT_RESOLUTION
    )
    return {
      ...step,
      step: step.step + offset,
    }
  })
}
