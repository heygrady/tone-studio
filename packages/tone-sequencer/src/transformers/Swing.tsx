import {
  parsePosition,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import { swingOffset } from '@heygrady/tone-rhythm'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface SwingProps {
  /** Swing amount 0–1. 1 = full triplet feel. Default: 0.3 */
  amount: number
  /**
   * Swing grid resolution (8 or 16).
   * - 16: swing on 16th-note offbeats (positions 2, 6, 10, 14)
   * - 8: swing on 8th-note offbeats (positions 1, 3, 5, 7)
   * Default: 16
   */
  resolution?: number
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Time transformer that delays off-beat notes to create groove feel.
 * Delegates swing offset calculation to `swingOffset()` from tone-rhythm.
 *
 * Priority: 120 (correction band)
 */
export const Swing: Component<SwingProps> = (props) => {
  createTransformer(
    (events) => {
      const timeSig = props.timeSignature
      return events.map((e) => {
        if (typeof e.time !== 'string') return e

        const pos = parsePosition(e.time)
        const sixteenths = positionToSixteenths(pos, timeSig)

        const offset = swingOffset(
          Math.round(sixteenths),
          props.amount,
          props.resolution
        )

        if (offset === 0) return e

        const newPos = sixteenthsToPosition(sixteenths + offset, timeSig)
        return { ...e, time: positionToString(newPos) }
      })
    },
    { priority: 120 }
  )
  return null
}
