import {
  parsePosition,
  positionToSixteenths,
  positionToString,
  Rng,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import {
  applyVelocityVariance,
  getTimingOffset,
  HUMANIZATION_PRESETS,
  type HumanizationConfig,
} from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

/** Actual preset keys from tone-rhythm HUMANIZATION_PRESETS */
export type HumanizePreset = 'minimal' | 'normal' | 'expressive' | 'mechanical'

export interface HumanizeProps {
  /** Preset from tone-rhythm HUMANIZATION_PRESETS */
  preset?: HumanizePreset
  /** Max timing offset in sixteenths. Overrides preset. */
  timing?: number
  /** Velocity variance 0-1. Overrides preset. */
  velocity?: number
  /** Seed for deterministic randomness */
  seed?: string
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Variation transformer that adds subtle random timing and velocity variation.
 * Uses `HUMANIZATION_PRESETS`, `getTimingOffset()`, and `applyVelocityVariance()`
 * from tone-rhythm with `Rng` from tone-math for deterministic randomness.
 *
 * `getTimingOffset()` uses the event's metric step position (not array index)
 * to produce metric-aware offsets — less variation on strong beats.
 *
 * Priority: 300 (polish band)
 */
export const Humanize: Component<HumanizeProps> = (props) => {
  createTransformer(
    (events) => {
      const rng = new Rng(props.seed ?? 'humanize')
      const timeSig = props.timeSignature

      // Use preset config or individual overrides
      const config: Partial<HumanizationConfig> = props.preset
        ? (HUMANIZATION_PRESETS[props.preset] ?? {})
        : {}
      const maxTimingOffset = props.timing ?? config.timingVariance ?? 0.1
      const velVariance = props.velocity ?? config.velocityVariance ?? 0.05

      return events.map((e) => {
        const sixteenths = positionToSixteenths(
          parsePosition(String(e.time)),
          timeSig
        )

        // Derive the event's metric step position for metric-aware timing variation
        // getTimingOffset produces less variation on strong beats when given the metric step
        const metricStep = Math.round(sixteenths) % 16
        const timingOffset = getTimingOffset(metricStep, rng, maxTimingOffset)
        const humanizedVel = applyVelocityVariance(e.velocity, velVariance, rng)

        const newPos = sixteenthsToPosition(
          Math.max(0, sixteenths + timingOffset),
          timeSig
        )
        return {
          ...e,
          time: positionToString(newPos),
          velocity: Math.max(0, Math.min(1, humanizedVel)),
        }
      })
    },
    { priority: 300 }
  )
  return null
}
