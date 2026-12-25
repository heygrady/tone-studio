/**
 * Follower - Envelope Follower
 *
 * Tracks the amplitude of the input signal.
 * Unlike Meter/Analyser/Waveform, Follower is a signal processor
 * that outputs an audio-rate envelope signal.
 *
 * Use for sidechaining, dynamics control, or connect to a Meter
 * to read the envelope value.
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { FollowerProps } from './props.js'

// Re-export props type for consumers
export type { FollowerProps } from './props.js'

/**
 * Envelope follower for tracking signal amplitude.
 *
 * Outputs an audio signal that follows the input amplitude.
 * Implemented as lowpass filter on the absolute value of the input.
 *
 * Note: This is a signal processor, not a data analyzer.
 * It doesn't provide getValue() - instead it outputs a signal.
 * Connect to a Meter to read the envelope value.
 *
 * @example
 * ```tsx
 * // Basic envelope following
 * <Follower smoothing={0.1}>
 *   <Synth id="lead" />
 * </Follower>
 *
 * // With Meter to read envelope value
 * <Meter onLevel={(level) => console.log('Envelope:', level)}>
 *   <Follower smoothing={0.05}>
 *     <Synth id="lead" />
 *   </Follower>
 * </Meter>
 *
 * // Fast tracking for transients
 * <Follower smoothing={0.01}>
 *   <Player id="drums" url="/drums.wav" />
 * </Follower>
 * ```
 */
export function Follower(props: FollowerProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      const followerNode = new Tone.Follower()

      if (values.smoothing !== undefined) {
        followerNode.smoothing = values.smoothing
      }

      return followerNode
    },
    sync: (node, values) => {
      if (values.smoothing !== undefined) {
        node.smoothing = values.smoothing
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
