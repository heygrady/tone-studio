/**
 * EQ3 - Three-Band Equalizer
 *
 * A simple three-band EQ with low, mid, and high gain controls.
 * Note: EQ3 is NOT an effect (no wet/dry) - it directly processes the signal.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { EQ3Props } from './props.js'

// Re-export props type for consumers
export type { EQ3Props } from './props.js'

/**
 * Three-band equalizer.
 *
 * Default crossover frequencies:
 * - Low/Mid: 400 Hz
 * - Mid/High: 2500 Hz
 *
 * @example
 * ```tsx
 * // Basic EQ adjustments
 * <EQ3 low={-3} mid={0} high={3}>
 *   <Synth id="lead" />
 * </EQ3>
 *
 * // Scooped mids
 * <EQ3 low={3} mid={-6} high={3}>
 *   <Synth id="guitar" />
 * </EQ3>
 *
 * // Custom crossover frequencies
 * <EQ3
 *   low={0}
 *   mid={-3}
 *   high={2}
 *   lowFrequency={300}
 *   highFrequency={3000}
 * >
 *   <Synth id="bass" />
 * </EQ3>
 * ```
 */
export function EQ3(props: EQ3Props): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      // EQ3Options is not exported from Tone, so we build inline
      const options: {
        low?: number
        mid?: number
        high?: number
        lowFrequency?: number
        highFrequency?: number
      } = {}

      if (values.low !== undefined) {
        options.low = values.low
      }
      if (values.mid !== undefined) {
        options.mid = values.mid
      }
      if (values.high !== undefined) {
        options.high = values.high
      }
      if (values.lowFrequency !== undefined) {
        options.lowFrequency = values.lowFrequency as number
      }
      if (values.highFrequency !== undefined) {
        options.highFrequency = values.highFrequency as number
      }

      return new Tone.EQ3(options)
    },
    sync: (node, values) => {
      if (values.low !== undefined) {
        safeRamp(node.low, values.low, 0.1)
      }
      if (values.mid !== undefined) {
        safeRamp(node.mid, values.mid, 0.1)
      }
      if (values.high !== undefined) {
        safeRamp(node.high, values.high, 0.1)
      }
      if (values.lowFrequency !== undefined) {
        safeRamp(node.lowFrequency, values.lowFrequency, 0.1)
      }
      if (values.highFrequency !== undefined) {
        safeRamp(node.highFrequency, values.highFrequency, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
