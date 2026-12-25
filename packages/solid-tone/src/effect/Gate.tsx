/**
 * Gate - Noise Gate
 *
 * Silences signal below a threshold level. Useful for:
 * - Cleaning up noisy recordings
 * - Creating rhythmic gating effects (trance gate)
 * - Removing background noise from vocals/instruments
 *
 * Note: Gate has no wet/dry mix - it's always 100% wet.
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { GateProps } from './utility-props.js'

// Re-export props type for consumers
export type { GateProps } from './utility-props.js'

/**
 * Gate effect for noise gating.
 *
 * @example
 * ```tsx
 * // Noise reduction
 * <Gate threshold={-40} smoothing={0.05}>
 *   <Player id="vocal" url="vocal.mp3" />
 * </Gate>
 *
 * // Rhythmic gating (trance gate)
 * <Gate threshold={-20} smoothing={0.001}>
 *   <Tremolo frequency={8} depth={1}>
 *     <Synth id="pad" />
 *   </Tremolo>
 * </Gate>
 * ```
 */
export function Gate(props: GateProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.GateOptions> = {}

      if (values.threshold !== undefined) {
        options.threshold = values.threshold
      }

      if (values.smoothing !== undefined) {
        options.smoothing = values.smoothing
      }

      return new Tone.Gate(options)
    },
    sync: (node, values) => {
      if (values.threshold !== undefined) {
        node.threshold = values.threshold
      }

      if (values.smoothing !== undefined) {
        node.smoothing = values.smoothing
      }
      // Note: Gate has no wet parameter - always 100% wet
    },
  })

  return <Provider>{props.children}</Provider>
}
