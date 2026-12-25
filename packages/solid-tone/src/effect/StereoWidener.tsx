/**
 * StereoWidener - Stereo Enhancement
 *
 * Enhances the stereo width of a signal using mid/side processing.
 * Essential for mastering and bus processing to add width without
 * changing the fundamental sound.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { StereoWidenerProps } from './utility-props.js'

// Re-export props type for consumers
export type { StereoWidenerProps } from './utility-props.js'

/**
 * StereoWidener effect for enhancing stereo field.
 *
 * @example
 * ```tsx
 * // Master bus widening
 * <StereoWidener width={0.8}>
 *   <Bus id="master" />
 * </StereoWidener>
 *
 * // Individual track widening
 * <StereoWidener width={0.6}>
 *   <Synth id="pad" />
 * </StereoWidener>
 * ```
 */
export function StereoWidener(props: StereoWidenerProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.StereoWidenerOptions> = {}

      if (values.width !== undefined) {
        options.width = values.width
      }

      return new Tone.StereoWidener(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      if (values.width !== undefined) {
        safeRamp(node.width, values.width, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
