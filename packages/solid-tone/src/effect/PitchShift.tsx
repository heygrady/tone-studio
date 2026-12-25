/**
 * PitchShift - Pitch Transposition
 *
 * Shifts pitch up or down in semitones without changing playback speed.
 * Great for harmony, octave doubling, or shimmer reverb effects.
 *
 * Note: Real-time pitch shifting is CPU-intensive.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { PitchShiftProps } from './utility-props.js'

// Re-export props type for consumers
export type { PitchShiftProps } from './utility-props.js'

/**
 * PitchShift effect for pitch transposition.
 *
 * @example
 * ```tsx
 * // Octave up
 * <PitchShift pitch={12} wet={0.5}>
 *   <Synth id="lead" />
 * </PitchShift>
 *
 * // Shimmer reverb (pitch + reverb + feedback)
 * <Reverb decay={8} wet={0.5}>
 *   <PitchShift pitch={12} feedback={0.2} wet={0.3}>
 *     <Synth id="pad" />
 *   </PitchShift>
 * </Reverb>
 * ```
 */
export function PitchShift(props: PitchShiftProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const options: Partial<Tone.PitchShiftOptions> = {}

      if (values.pitch !== undefined) {
        options.pitch = values.pitch
      }

      // windowSize may be constructor-only (affects grain buffer allocation)
      if (values.windowSize !== undefined) {
        options.windowSize = values.windowSize
      }

      if (values.delayTime !== undefined) {
        options.delayTime = values.delayTime
      }

      if (values.feedback !== undefined) {
        options.feedback = values.feedback
      }

      return new Tone.PitchShift(options)
    },
    sync: (node, values) => {
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }

      // pitch is a direct property (not a Signal)
      if (values.pitch !== undefined) {
        node.pitch = values.pitch
      }

      if (values.delayTime !== undefined) {
        safeRamp(node.delayTime, values.delayTime, 0.1)
      }

      if (values.feedback !== undefined) {
        safeRamp(node.feedback, values.feedback, 0.1)
      }

      // Note: windowSize is constructor-only and not updated reactively
    },
  })

  return <Provider>{props.children}</Provider>
}
