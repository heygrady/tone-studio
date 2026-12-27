/**
 * Chorus - Width and Thickness Effect
 *
 * Creates stereo width and thickness by layering slightly detuned copies
 * of the input signal. Classic effect for pads, guitars, and leads.
 *
 * Uses an LFO to modulate delay times for natural detuning.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { ChorusProps } from './modulation-props.js'

// Re-export props type for consumers
export type { ChorusProps } from './modulation-props.js'

/**
 * Chorus effect for adding width and thickness to sounds.
 *
 * @example
 * ```tsx
 * // Subtle pad width
 * <Chorus frequency={0.5} depth={0.3} delayTime={3.5} wet={0.3}>
 *   <Synth id="pad" />
 * </Chorus>
 *
 * // Obvious 80s chorus
 * <Chorus frequency={2} depth={0.9} spread={180} wet={0.8}>
 *   <Synth id="lead" />
 * </Chorus>
 * ```
 */
export function Chorus(props: ChorusProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.ChorusOptions> = {}

      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      // delayTime is constructor-only (may not be modifiable after creation)
      if (values.delayTime !== undefined) {
        options.delayTime = values.delayTime
      }
      if (values.depth !== undefined) {
        options.depth = values.depth
      }
      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.spread !== undefined) {
        options.spread = values.spread
      }

      // Without a start it only delays, and nothing moves.
      return new Tone.Chorus(options).start()
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }

      // depth is a direct property (not a Signal)
      if (values.depth !== undefined) {
        node.depth = values.depth
      }

      if (values.type !== undefined) {
        node.type = values.type
      }

      if (values.spread !== undefined) {
        node.spread = values.spread
      }

      // delayTime is a direct property (mutable)
      if (values.delayTime !== undefined) {
        node.delayTime = values.delayTime
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
