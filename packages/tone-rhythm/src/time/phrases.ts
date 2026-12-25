/**
 * Phrase and fill window utilities.
 *
 * Phrases are groups of bars that form musical units (typically 4 or 8 bars).
 * Fill windows are the second half of the last bar of a phrase where fills typically occur.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'

import type { FillDensity } from './types.js'

/** Default phrase length in bars */
export const DEFAULT_PHRASE_LENGTH = 4

/** Step where fill window starts (second half of bar) */
export const FILL_WINDOW_START = 8

/** Steps that are part of the fill window (steps 8-15) */
export const FILL_WINDOW_STEPS = [8, 9, 10, 11, 12, 13, 14, 15] as const

/**
 * Check if a position is within the fill window.
 * The fill window is the second half (steps 8-15) of the last bar of a phrase.
 *
 * @param bar - Current bar number (0-indexed)
 * @param step - Step within the bar (0-15)
 * @param phraseLength - Length of phrase in bars (default: 4)
 * @returns true if the position is in a fill window
 */
export function isFillWindow(
  bar: number,
  step: number,
  phraseLength: number = DEFAULT_PHRASE_LENGTH
): boolean {
  if (!isPhraseEndBar(bar, phraseLength)) {
    return false
  }
  return step >= FILL_WINDOW_START
}

/**
 * Check if a bar is the last bar of a phrase.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Length of phrase in bars (default: 4)
 * @returns true if this is the last bar of a phrase
 */
export function isPhraseEndBar(
  bar: number,
  phraseLength: number = DEFAULT_PHRASE_LENGTH
): boolean {
  if (phraseLength <= 0) return false
  return (bar + 1) % phraseLength === 0
}

/**
 * Check if a bar is the first bar of a phrase.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Length of phrase in bars (default: 4)
 * @returns true if this is the first bar of a phrase
 */
export function isPhraseStartBar(
  bar: number,
  phraseLength: number = DEFAULT_PHRASE_LENGTH
): boolean {
  if (phraseLength <= 0) return false
  return bar % phraseLength === 0
}

/**
 * Get the steps that are part of the fill window.
 *
 * @param fillStart - Step where fill window starts (default: 8)
 * @returns Array of step indices in the fill window
 */
export function getFillWindowSteps(
  fillStart: number = FILL_WINDOW_START
): number[] {
  const steps: number[] = []
  for (let i = fillStart; i < 16; i++) {
    steps.push(i)
  }
  return steps
}

/**
 * Get the position of a bar within its phrase.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Length of phrase in bars (default: 4)
 * @returns Position within phrase (0 to phraseLength-1)
 */
export function getBarWithinPhrase(
  bar: number,
  phraseLength: number = DEFAULT_PHRASE_LENGTH
): number {
  if (phraseLength <= 0) return 0
  return bar % phraseLength
}

/**
 * Get the phrase number for a given bar.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Length of phrase in bars (default: 4)
 * @returns Phrase number (0-indexed)
 */
export function getPhraseNumber(
  bar: number,
  phraseLength: number = DEFAULT_PHRASE_LENGTH
): number {
  if (phraseLength <= 0) return 0
  return Math.floor(bar / phraseLength)
}

/**
 * Get the fill density based on phrase number.
 * Density increases with phrase progression within a song structure.
 *
 * @param phraseNumber - Current phrase number (0-indexed)
 * @returns Fill density level
 */
export function getFillDensity(phraseNumber: number): FillDensity {
  // Every 4th phrase (0, 4, 8...) = low
  // Every other even phrase (2, 6, 10...) = medium
  // Odd phrases (1, 3, 5, 7...) = high
  if (phraseNumber % 4 === 0) return 'low'
  if (phraseNumber % 2 === 0) return 'medium'
  return 'high'
}

/**
 * Determine if a fill should be played at this bar.
 * Fills are more likely at phrase boundaries with increasing probability
 * based on the bar's position within the phrase.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Length of phrase in bars
 * @param rng - Seeded RNG instance (REQUIRED)
 * @returns true if a fill should be played
 */
export function shouldPlayFill(
  bar: number,
  phraseLength: number,
  rng: Rng
): boolean {
  if (phraseLength <= 0) return false

  const barInPhrase = getBarWithinPhrase(bar, phraseLength)

  // Always play fill on last bar of phrase
  if (barInPhrase === phraseLength - 1) {
    return true
  }

  // Probability increases as we approach phrase end
  // Second-to-last bar has 50% chance
  // Third-to-last has 25% chance
  // etc.
  const barsFromEnd = phraseLength - 1 - barInPhrase
  if (barsFromEnd <= 0) return true

  const probability = 1 / 2 ** barsFromEnd
  return rng.next() < probability
}
