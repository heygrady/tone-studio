/**
 * LFO - Low Frequency Oscillator
 *
 * Produces a modulation signal for controlling other parameters.
 * Note: LFO is a ToneAudioNode, not a Source - it has no volume control.
 * Uses createSource with Registry integration.
 *
 * LFO output should be connected to parameters of other nodes for modulation.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createSource } from '../primitives/createSource.js'
import type { LFOProps } from './props.js'

// Re-export props type for consumers
export type { LFOProps } from './props.js'

/**
 * Low-frequency oscillator for modulation.
 *
 * Generates a control signal between min and max values.
 * The output can be connected to AudioParams for modulation effects.
 *
 * It connects to the audio graph like other sources, not to a parameter.
 *
 * @example
 * ```tsx
 * // Auto-starting tremolo LFO
 * <LFO
 *   id="tremolo"
 *   frequency={4}
 *   min={0}
 *   max={1}
 *   autoStart
 * />
 *
 * // Vibrato LFO (pitch modulation)
 * <LFO
 *   id="vibrato"
 *   frequency="8n"
 *   type="sine"
 *   min={-10}
 *   max={10}
 * />
 *
 * // Control via Registry
 * const lfo = useSourceControl(() => 'vibrato')
 * lfo()?.start()
 * lfo()?.setParam('frequency', 6)
 * lfo()?.stop()
 * ```
 */
export function LFO(props: LFOProps): JSX.Element {
  const { Provider } = createSource(props, {
    factory: (values) => {
      // Create LFO with defaults, then set initial values
      const lfoNode = new Tone.LFO()

      if (values.type !== undefined) {
        lfoNode.type = values.type
      }
      if (values.frequency !== undefined) {
        lfoNode.frequency.value = values.frequency
      }
      if (values.min !== undefined) {
        lfoNode.min = values.min
      }
      if (values.max !== undefined) {
        lfoNode.max = values.max
      }
      if (values.amplitude !== undefined) {
        lfoNode.amplitude.value = values.amplitude
      }
      if (values.phase !== undefined) {
        lfoNode.phase = values.phase
      }

      return lfoNode
    },
    sync: (node, values) => {
      if (values.type !== undefined) {
        node.type = values.type
      }
      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }
      if (values.min !== undefined) {
        node.min = values.min
      }
      if (values.max !== undefined) {
        node.max = values.max
      }
      if (values.amplitude !== undefined) {
        safeRamp(node.amplitude, values.amplitude, 0.1)
      }
      if (values.phase !== undefined) {
        node.phase = values.phase
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
