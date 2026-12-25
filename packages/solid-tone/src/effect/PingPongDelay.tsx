/**
 * PingPongDelay - Stereo Ping-Pong Delay
 *
 * A feedback delay where the echo alternates between
 * left and right channels, creating a stereo bouncing effect.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { PingPongDelayProps } from './props.js'

// Re-export props type for consumers
export type { PingPongDelayProps } from './props.js'

/**
 * Stereo ping-pong delay effect.
 *
 * @example
 * ```tsx
 * // Basic ping-pong
 * <PingPongDelay delayTime="4n" feedback={0.3} wet={0.4}>
 *   <Synth id="lead" />
 * </PingPongDelay>
 *
 * // Rhythmic delay
 * <PingPongDelay
 *   delayTime="8n."
 *   feedback={0.5}
 *   wet={0.3}
 * >
 *   <Synth id="arp" />
 * </PingPongDelay>
 * ```
 */
export function PingPongDelay(props: PingPongDelayProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.PingPongDelayOptions> = {}

      if (values.delayTime !== undefined) {
        options.delayTime = values.delayTime
      }
      if (values.maxDelay !== undefined) {
        options.maxDelay = values.maxDelay
      }
      // Note: maxDelay is constructor-only (sets buffer size)

      return new Tone.PingPongDelay(options)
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
