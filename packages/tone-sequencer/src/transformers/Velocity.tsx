import { clamp } from '@heygrady/tone-math'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface VelocityProps {
  /** Multiply existing velocity */
  scale?: number
  /** Add to velocity */
  offset?: number
  /** Minimum velocity floor */
  min?: number
  /** Maximum velocity ceiling */
  max?: number
  /** Override all velocities to this value */
  set?: number
}

/**
 * Velocity transformer that scales, offsets, or overrides velocity values.
 * Uses `clamp()` from tone-math for bounds safety.
 *
 * Priority: 250 (performance band)
 */
export const Velocity: Component<VelocityProps> = (props) => {
  createTransformer(
    (events) =>
      events.map((e) => {
        let vel = props.set ?? e.velocity
        if (props.scale !== undefined) vel *= props.scale
        if (props.offset !== undefined) vel += props.offset
        vel = clamp(vel, props.min ?? 0, props.max ?? 1)
        return { ...e, velocity: vel }
      }),
    { priority: 250 }
  )
  return null
}
