/**
 * Distortion - Waveshaping Distortion Effect
 *
 * A simple distortion effect using waveshaping.
 * Great for adding grit, warmth, or aggressive saturation.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { DistortionProps } from './props.js'

// Re-export props type for consumers
export type { DistortionProps } from './props.js'

/**
 * Waveshaping distortion effect.
 *
 * @example
 * ```tsx
 * // Light saturation
 * <Distortion distortion={0.2} wet={0.5}>
 *   <Synth id="bass" />
 * </Distortion>
 *
 * // Heavy distortion with anti-aliasing
 * <Distortion
 *   distortion={0.8}
 *   oversample="4x"
 *   wet={1}
 * >
 *   <Synth id="lead" />
 * </Distortion>
 * ```
 */
export function Distortion(props: DistortionProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.DistortionOptions> = {}

      if (values.distortion !== undefined) {
        options.distortion = values.distortion
      }
      if (values.oversample !== undefined) {
        options.oversample = values.oversample
      }

      return new Tone.Distortion(options)
    },
    sync: (node, values) => {
      if (values.distortion !== undefined) {
        node.distortion = values.distortion
      }
      if (values.oversample !== undefined) {
        node.oversample = values.oversample
      }
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
