/**
 * Reverb - Convolution Reverb Effect
 *
 * Generates an impulse response using decaying noise.
 * The IR is regenerated automatically when decay or preDelay change.
 *
 * Note: Audio may be dry until the impulse response is generated.
 * Use the onReady callback to know when reverb is active.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { ReverbProps } from './props.js'

// Re-export props type for consumers
export type { ReverbProps } from './props.js'

/**
 * Convolution reverb effect with generated impulse response.
 *
 * @example
 * ```tsx
 * <Reverb decay={2} preDelay={0.01} wet={0.3}>
 *   <Synth id="lead" />
 * </Reverb>
 *
 * // With ready callback
 * <Reverb
 *   decay={3}
 *   wet={0.5}
 *   onReady={() => console.log("Reverb ready")}
 * >
 *   <Synth id="pad" />
 * </Reverb>
 * ```
 */
export function Reverb(props: ReverbProps): JSX.Element {
  const { instance, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.ReverbOptions> = {}

      if (values.decay !== undefined) {
        options.decay = values.decay
      }
      if (values.preDelay !== undefined) {
        options.preDelay = values.preDelay
      }

      return new Tone.Reverb(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      // `decay` and `preDelay` are only read by the constructor, because their
      // setters compute the whole reverb again, which is slow. To change them,
      // mount the component again.
    },
  })

  // Resolves when the impulse response is made, which the constructor starts.
  void instance.ready.then(() => props.onReady?.())

  return <Provider>{props.children}</Provider>
}
