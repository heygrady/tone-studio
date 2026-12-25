/**
 * Tremolo - Amplitude Modulation Effect
 *
 * Rhythmic volume pulsing, classic vintage amp tremolo effect.
 * Uses an LFO to modulate amplitude, creating rhythmic variations.
 *
 * Note: Tremolo has an internal LFO that must be started.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { TremoloProps } from './modulation-props.js'

// Re-export props type for consumers
export type { TremoloProps } from './modulation-props.js'

/**
 * Tremolo effect for rhythmic amplitude modulation.
 *
 * @example
 * ```tsx
 * // Classic guitar tremolo
 * <Tremolo frequency={5} depth={0.7} type="sine" wet={1}>
 *   <Synth id="guitar" />
 * </Tremolo>
 *
 * // Choppy square wave tremolo
 * <Tremolo frequency={8} depth={1} type="square" wet={1}>
 *   <Synth id="synth" />
 * </Tremolo>
 * ```
 */
export function Tremolo(props: TremoloProps): JSX.Element {
  const { instance, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.TremoloOptions> = {}

      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.depth !== undefined) {
        options.depth = values.depth
      }
      if (values.spread !== undefined) {
        options.spread = values.spread
      }

      const tremolo = new Tone.Tremolo(options)
      // Start the internal LFO
      tremolo.start()

      return tremolo
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }

      if (values.type !== undefined) {
        node.type = values.type
      }

      if (values.depth !== undefined) {
        safeRamp(node.depth, values.depth, 0.1)
      }

      // spread is a direct property (not a Signal)
      if (values.spread !== undefined) {
        node.spread = values.spread
      }
    },
  })

  // Stop the LFO on cleanup
  onCleanup(() => {
    instance.stop()
  })

  return <Provider>{props.children}</Provider>
}
