/**
 * FeedbackDelay - Delay with Feedback Loop
 *
 * A delay effect where part of the output signal is fed back
 * into the delay input, creating repeating echoes.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { FeedbackDelayProps } from './props.js'

// Re-export props type for consumers
export type { FeedbackDelayProps } from './props.js'

/**
 * Delay effect with feedback control.
 *
 * @example
 * ```tsx
 * // Basic delay
 * <FeedbackDelay delayTime="8n" feedback={0.4} wet={0.3}>
 *   <Synth id="lead" />
 * </FeedbackDelay>
 *
 * // Longer delay with more repeats
 * <FeedbackDelay
 *   delayTime={0.5}
 *   feedback={0.6}
 *   wet={0.25}
 *   maxDelay={2}
 * >
 *   <Synth id="pad" />
 * </FeedbackDelay>
 * ```
 */
export function FeedbackDelay(props: FeedbackDelayProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.FeedbackDelayOptions> = {}

      if (values.delayTime !== undefined) {
        options.delayTime = values.delayTime
      }
      if (values.maxDelay !== undefined) {
        options.maxDelay = values.maxDelay
      }
      // Note: maxDelay is constructor-only (sets buffer size)

      return new Tone.FeedbackDelay(options)
    },
    sync: (node, values) => {
      if (values.delayTime !== undefined) {
        safeRamp(node.delayTime, values.delayTime, 0.1)
      }
      if (values.feedback !== undefined) {
        safeRamp(node.feedback, values.feedback, 0.1)
      }
      if (values.wet !== undefined) {
        safeRamp(node.wet, values.wet, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
