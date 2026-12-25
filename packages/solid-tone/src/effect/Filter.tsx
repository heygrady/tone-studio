/**
 * Filter - Biquad Filter Component
 *
 * A filter with all standard biquad types and variable rolloff.
 * Note: Filter is NOT an effect (no wet/dry) - it directly processes the signal.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import type { FilterProps } from './props.js'

// Re-export props type for consumers
export type { FilterProps } from './props.js'

/**
 * Biquad filter with variable rolloff.
 *
 * Filter types: lowpass, highpass, bandpass, lowshelf, highshelf, peaking, notch, allpass
 * Rolloff: -12, -24, -48, -96 dB/octave
 *
 * @example
 * ```tsx
 * // Basic lowpass
 * <Filter type="lowpass" frequency={1000} Q={1}>
 *   <Synth id="lead" />
 * </Filter>
 *
 * // Resonant highpass
 * <Filter type="highpass" frequency={200} Q={5}>
 *   <Synth id="bass" />
 * </Filter>
 *
 * // Steep lowpass
 * <Filter type="lowpass" frequency={2000} rolloff={-48}>
 *   <Synth id="pad" />
 * </Filter>
 *
 * // Peaking EQ boost
 * <Filter type="peaking" frequency={3000} gain={6} Q={2}>
 *   <Synth id="lead" />
 * </Filter>
 * ```
 */
export function Filter(props: FilterProps): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: (values) => {
      // Build options with only defined properties
      const options: Partial<Tone.FilterOptions> = {}

      if (values.type !== undefined) {
        options.type = values.type
      }
      if (values.frequency !== undefined) {
        options.frequency = values.frequency
      }
      if (values.Q !== undefined) {
        options.Q = values.Q
      }
      if (values.gain !== undefined) {
        options.gain = values.gain
      }
      if (values.detune !== undefined) {
        options.detune = values.detune
      }
      if (values.rolloff !== undefined) {
        options.rolloff = values.rolloff
      }

      return new Tone.Filter(options)
    },
    sync: (node, values) => {
      if (values.type !== undefined) {
        node.type = values.type
      }
      // Use safeRamp for all Signal properties (supports string notation like "C4")
      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }
      if (values.Q !== undefined) {
        safeRamp(node.Q, values.Q, 0.1)
      }
      if (values.gain !== undefined) {
        safeRamp(node.gain, values.gain, 0.1)
      }
      if (values.detune !== undefined) {
        safeRamp(node.detune, values.detune, 0.1)
      }
      // `rolloff` is only read by the constructor, because its setter rebuilds
      // the filters. To change it, mount the component again.
    },
  })

  return <Provider>{props.children}</Provider>
}
