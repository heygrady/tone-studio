import { Rng } from '@heygrady/tone-math'
import { shouldTrigger } from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface FilterProps {
  /** Keep only events within this MIDI pitch range */
  pitchRange?: { min: number; max: number }
  /** Keep only events within this velocity range */
  velocityRange?: { min: number; max: number }
  /** Random chance to keep each event (0-1). Uses Rng for determinism. */
  probability?: number
  /** Seed for deterministic randomness */
  seed?: string
}

/**
 * Polish transformer that removes events not matching criteria.
 * Uses `shouldTrigger()` from tone-rhythm with `Rng` for probabilistic filtering.
 *
 * Priority: 350 (polish band)
 */
export const Filter: Component<FilterProps> = (props) => {
  createTransformer(
    (events) => {
      const rng =
        props.probability !== undefined
          ? new Rng(props.seed ?? 'filter')
          : undefined

      return events.filter((e) => {
        if (props.pitchRange && typeof e.pitch === 'number') {
          if (e.pitch < props.pitchRange.min || e.pitch > props.pitchRange.max)
            return false
        }
        if (props.velocityRange) {
          if (
            e.velocity < props.velocityRange.min ||
            e.velocity > props.velocityRange.max
          )
            return false
        }
        if (props.probability !== undefined && rng) {
          if (!shouldTrigger(props.probability, rng)) return false
        }
        return true
      })
    },
    { priority: 350 }
  )
  return null
}
