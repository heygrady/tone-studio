import {
  parsePosition,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import { calculateGateTime, GATE_MULTIPLIERS } from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface LegatoProps {
  /** Overlap amount 0-1 (maps to gate multiplier above 1.0). Default: 0 */
  overlap?: number
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Duration transformer that extends notes to connect with the next note.
 * Uses `calculateGateTime()` from tone-rhythm with the 'legato' style.
 *
 * Priority: 150 (correction band)
 */
export const Legato: Component<LegatoProps> = (props) => {
  createTransformer(
    (events) => {
      const timeSig = props.timeSignature
      const sorted = [...events].sort(
        (a, b) =>
          positionToSixteenths(parsePosition(String(a.time)), timeSig) -
          positionToSixteenths(parsePosition(String(b.time)), timeSig)
      )
      return sorted.map((e, i) => {
        const nextEvent = sorted[i + 1]
        if (!nextEvent) return e

        const currentSixteenths = positionToSixteenths(
          parsePosition(String(e.time)),
          timeSig
        )
        const nextSixteenths = positionToSixteenths(
          parsePosition(String(nextEvent.time)),
          timeSig
        )
        const gap = nextSixteenths - currentSixteenths

        // Use calculateGateTime for base legato duration
        const gateDuration = calculateGateTime(gap, 'legato')
        // Apply overlap scaling
        const overlapFactor =
          1 + (props.overlap ?? 0) * (GATE_MULTIPLIERS.overlap - 1)
        const finalDuration = Math.max(0.25, gateDuration * overlapFactor)

        const newPos = sixteenthsToPosition(finalDuration, timeSig)
        return { ...e, duration: positionToString(newPos) }
      })
    },
    { priority: 150 }
  )
  return null
}
