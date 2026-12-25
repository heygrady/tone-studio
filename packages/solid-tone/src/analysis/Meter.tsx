/**
 * Meter - Level Meter
 *
 * Monitors RMS audio levels with smoothing.
 * Calls onLevel callback with current level (dB or normalized).
 */

import type { JSX } from '@solidjs/web'
import { createEffect } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { MeterProps } from './props.js'

// Re-export props type for consumers
export type { MeterProps } from './props.js'

/**
 * Level meter for monitoring audio levels.
 *
 * Measures RMS (Root Mean Square) of the incoming signal.
 * Can output in decibels or normalized 0-1 range.
 *
 * @example
 * ```tsx
 * // Monitor levels in dB
 * <Meter
 *   onLevel={(db) => console.log(`Level: ${db} dB`)}
 * >
 *   <Synth id="lead" />
 * </Meter>
 *
 * // Monitor normalized levels for visualization
 * <Meter
 *   normalRange
 *   onLevel={(level) => setMeterWidth(level * 100)}
 * >
 *   <Synth id="lead" />
 * </Meter>
 *
 * // Multi-channel metering
 * <Meter
 *   channelCount={2}
 *   onLevel={(levels) => {
 *     if (Array.isArray(levels)) {
 *       setLeftLevel(levels[0])
 *       setRightLevel(levels[1])
 *     }
 *   }}
 * >
 *   <Synth id="stereo" />
 * </Meter>
 * ```
 */
export function Meter(props: MeterProps): JSX.Element {
  const { instance: meter, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build constructor options (channelCount is constructor-only)
      const options: Partial<Tone.MeterOptions> = {}

      if (values.channelCount !== undefined) {
        options.channelCount = values.channelCount
      }
      if (values.smoothing !== undefined) {
        options.smoothing = values.smoothing
      }
      if (values.normalRange !== undefined) {
        options.normalRange = values.normalRange
      }

      return new Tone.Meter(options)
    },
    sync: (node, values) => {
      if (values.smoothing !== undefined) {
        node.smoothing = values.smoothing
      }
      if (values.normalRange !== undefined) {
        node.normalRange = values.normalRange
      }
    },
  })

  // Poll meter value at specified interval (only when callback is provided)
  // Note: Polling is required by Web Audio API - Meter has no event-based API
  createEffect(
    () => (props.onLevel ? (props.updateInterval ?? 50) : undefined),
    (interval) => {
      if (interval === undefined) return
      const timer = setInterval(() => {
        props.onLevel?.(meter.getValue())
      }, interval)
      return () => clearInterval(timer)
    }
  )

  return <Provider>{props.children}</Provider>
}
