/**
 * Gain - Basic Volume Control
 *
 * A simple gain node for volume control.
 * Uses createAudioNode for lifecycle management.
 *
 * NOTE: Tone.Gain uses LINEAR units by default (0-1+), not decibels.
 * Use Tone.Volume or Tone.Channel for dB-based volume control.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import type { GainFactor } from 'tone/build/esm/core/type/Units.js'
import { createAudioNode } from '../primitives/createAudioNode.js'

export interface GainProps {
  /** Gain in linear units (0 = silence, 1 = unity, >1 = amplify) */
  gain?: GainFactor
  /** Mute the output */
  mute?: boolean
  children?: JSX.Element
}

/**
 * Basic gain node for volume control (linear units).
 *
 * NOTE: This uses linear gain (0-1+), not decibels.
 * - gain={1} = unity (no change)
 * - gain={0.5} = -6dB
 * - gain={0} = silence
 *
 * For dB-based control, use Tone.Volume or Channel instead.
 *
 * @example
 * ```tsx
 * // Unity gain (no change)
 * <Gain gain={1}>
 *   <Synth id="lead" />
 * </Gain>
 *
 * // 50% volume (-6dB)
 * <Gain gain={0.5}>
 *   <Synth id="lead" />
 * </Gain>
 *
 * // Muted
 * <Gain mute={true}>
 *   <Synth id="lead" />
 * </Gain>
 * ```
 */
export function Gain(props: GainProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Gain(),
    sync: (node, values) => {
      // Combine mute and gain: mute takes precedence
      // Default to 1 (unity gain), not 0 (silence)
      const targetGain = values.mute ? 0 : (values.gain ?? 1)
      safeRamp(node.gain, targetGain, 0.1)
    },
  })

  return <Provider>{props.children}</Provider>
}
