import {
  parsePosition,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import { calculateGateTime } from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface StaccatoProps {
  /** Custom gate multiplier (0-1). Overrides the default staccato multiplier. */
  gate?: number
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Duration transformer that shortens notes using staccato articulation.
 * Uses `calculateGateTime()` from tone-rhythm with the 'staccato' style.
 *
 * Priority: 160 (correction band)
 */
export const Staccato: Component<StaccatoProps> = (props) => {
  createTransformer(
    (events) => {
      const timeSig = props.timeSignature
      return events.map((e) => {
        const durSixteenths = positionToSixteenths(
          parsePosition(String(e.duration)),
          timeSig
        )
        const gated =
          props.gate !== undefined
            ? durSixteenths * props.gate
            : calculateGateTime(durSixteenths, 'staccato')
        const newPos = sixteenthsToPosition(Math.max(0.25, gated), timeSig)
        return { ...e, duration: positionToString(newPos) }
      })
    },
    { priority: 160 }
  )
  return null
}
