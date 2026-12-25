/**
 * AutoWah - Envelope-Follower Filter Effect
 *
 * Envelope-follower wah effect that responds to input dynamics.
 * Classic funk guitar effect where louder signals sweep the filter
 * higher. Unlike auto effects, this doesn't need to be started as
 * the envelope follower is always active.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { AutoWahProps } from './modulation-props.js'

// Re-export props type for consumers
export type { AutoWahProps } from './modulation-props.js'

/**
 * AutoWah effect for envelope-follower filter.
 *
 * @example
 * ```tsx
 * // Classic funk guitar wah
 * <AutoWah
 *   baseFrequency={100}
 *   octaves={6}
 *   sensitivity={0}
 *   Q={2}
 *   wet={1}
 * >
 *   <Synth id="guitar" />
 * </AutoWah>
 *
 * // Aggressive bass wah
 * <AutoWah
 *   baseFrequency={50}
 *   octaves={8}
 *   sensitivity={-10}
 *   Q={5}
 *   gain={2}
 *   wet={0.8}
 * >
 *   <Synth id="bass" />
 * </AutoWah>
 * ```
 */
export function AutoWah(props: AutoWahProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.AutoWahOptions> = {}

      if (values.baseFrequency !== undefined) {
        options.baseFrequency = values.baseFrequency
      }
      if (values.octaves !== undefined) {
        options.octaves = values.octaves
      }
      if (values.sensitivity !== undefined) {
        options.sensitivity = values.sensitivity
      }
      if (values.Q !== undefined) {
        options.Q = values.Q
      }
      if (values.gain !== undefined) {
        options.gain = values.gain
      }
      if (values.follower !== undefined) {
        options.follower = values.follower
      }

      // AutoWah doesn't need .start() - envelope follower is always active
      return new Tone.AutoWah(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.baseFrequency !== undefined) {
        node.baseFrequency = values.baseFrequency
      }

      if (values.octaves !== undefined) {
        node.octaves = values.octaves
      }

      if (values.sensitivity !== undefined) {
        node.sensitivity = values.sensitivity
      }

      if (values.Q !== undefined) {
        safeRamp(node.Q, values.Q, 0.1)
      }

      if (values.gain !== undefined) {
        safeRamp(node.gain, values.gain, 0.1)
      }

      if (values.follower !== undefined) {
        node.follower = values.follower
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
