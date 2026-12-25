/**
 * Vibrato - Pitch Modulation Effect
 *
 * Pitch wobble effect using a modulated delay line. Creates natural
 * vibrato for vocal and string sounds, or exaggerated pitch warbles
 * for special effects.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { VibratoProps } from './modulation-props.js'

// Re-export props type for consumers
export type { VibratoProps } from './modulation-props.js'

/**
 * Vibrato effect for pitch modulation.
 *
 * @example
 * ```tsx
 * // Subtle vocal vibrato
 * <Vibrato frequency={5} depth={0.1} type="sine" wet={0.5}>
 *   <Synth id="vocal" />
 * </Vibrato>
 *
 * // Exaggerated wobble
 * <Vibrato frequency={2} depth={0.5} maxDelay={0.01} wet={1}>
 *   <Synth id="synth" />
 * </Vibrato>
 * ```
 */
export function Vibrato(props: VibratoProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.VibratoOptions> = {}

      // maxDelay is constructor-only (allocates delay buffer)
      if (values.maxDelay !== undefined) {
        options.maxDelay =
          typeof values.maxDelay === 'number'
            ? values.maxDelay
            : Tone.Time(values.maxDelay).toSeconds()
      }
      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.depth !== undefined) {
        options.depth = values.depth
      }
      if (values.type !== undefined) {
        options.type = values.type
      }

      return new Tone.Vibrato(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }

      if (values.depth !== undefined) {
        safeRamp(node.depth, values.depth, 0.1)
      }

      if (values.type !== undefined) {
        node.type = values.type
      }

      // Note: maxDelay is constructor-only and not updated reactively
    },
  })

  return <Provider>{props.children}</Provider>
}
