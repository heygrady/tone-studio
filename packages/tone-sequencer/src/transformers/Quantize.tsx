import {
  lerp,
  noteValueToSixteenths,
  parsePosition,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  type TimeSignature,
} from '@heygrady/tone-math'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface QuantizeProps {
  /** Grid size in Tone.js notation: '4n', '8n', '16n' */
  grid: string
  /** Quantize strength 0–1. 1 = full snap, 0 = no change. Default: 1 */
  strength?: number
  /** Time signature for position conversion. Defaults to 4/4 via tone-math. */
  timeSignature?: TimeSignature
}

/**
 * Time transformer that snaps note times to a grid.
 * Uses `positionToSixteenths()`/`sixteenthsToPosition()` from tone-math.
 * Strength controls partial quantization via `lerp()`.
 *
 * Priority: 100 (correction band)
 */
export const Quantize: Component<QuantizeProps> = (props) => {
  createTransformer(
    (events) => {
      const strength = props.strength ?? 1
      const gridSize = noteValueToSixteenths(props.grid)
      const timeSig = props.timeSignature

      return events.map((e) => {
        if (typeof e.time !== 'string') return e

        const pos = parsePosition(e.time)
        const sixteenths = positionToSixteenths(pos, timeSig)
        const quantized = Math.round(sixteenths / gridSize) * gridSize
        const final = lerp(sixteenths, quantized, strength)
        const newPos = sixteenthsToPosition(final, timeSig)

        return { ...e, time: positionToString(newPos) }
      })
    },
    { priority: 100 }
  )
  return null
}
