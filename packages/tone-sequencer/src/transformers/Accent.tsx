import {
  parsePosition,
  positionToSixteenths,
  type TimeSignature,
} from '@heygrady/tone-math'
import { computeMetricVelocity } from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface AccentProps {
  /** Accent strength 0-1. Controls how much strong beats are boosted. */
  strength: number
  /**
   * Custom beat positions to accent (0-indexed sixteenth steps within a bar).
   * If omitted, uses metric strength from tone-rhythm.
   */
  positions?: number[]
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Velocity transformer that boosts velocity on metrically strong positions.
 * Uses `computeMetricVelocity()` from tone-rhythm for natural accent patterns.
 *
 * Priority: 260 (performance band)
 */
export const Accent: Component<AccentProps> = (props) => {
  createTransformer(
    (events) => {
      const timeSig = props.timeSignature
      return events.map((e) => {
        const sixteenths = positionToSixteenths(
          parsePosition(String(e.time)),
          timeSig
        )
        const step = Math.round(sixteenths) % 16

        if (props.positions) {
          // Custom accent positions
          if (props.positions.includes(step)) {
            return {
              ...e,
              velocity: Math.min(1, e.velocity + props.strength),
            }
          }
          return e
        }

        // Use metric strength from tone-rhythm for natural accents
        const accentedVel = computeMetricVelocity(
          step,
          e.velocity,
          props.strength
        )
        return { ...e, velocity: Math.min(1, accentedVel) }
      })
    },
    { priority: 260 }
  )
  return null
}
