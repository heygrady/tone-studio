/**
 * BitCrusher - Lo-Fi / Digital Distortion
 *
 * Reduces bit depth for lo-fi, retro digital distortion effects.
 * Great for adding vintage video game character or aggressive digital
 * artifacts to clean sounds.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { BitCrusherProps } from './utility-props.js'

// Re-export props type for consumers
export type { BitCrusherProps } from './utility-props.js'

/**
 * BitCrusher effect for lo-fi digital distortion.
 *
 * @example
 * ```tsx
 * // Extreme lo-fi
 * <BitCrusher bits={2} wet={0.8}>
 *   <Synth id="lead" />
 * </BitCrusher>
 *
 * // Subtle digital flavor
 * <BitCrusher bits={8} wet={0.3}>
 *   <Synth id="pad" />
 * </BitCrusher>
 * ```
 */
export function BitCrusher(props: BitCrusherProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.BitCrusherOptions> = {}

      if (values.bits !== undefined) {
        options.bits = values.bits
      }

      return new Tone.BitCrusher(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      // bits is a Param (rampable), not constructor-only
      if (values.bits !== undefined) {
        safeRamp(node.bits, values.bits, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
