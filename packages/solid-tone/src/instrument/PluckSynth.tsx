/**
 * PluckSynth - Karplus-Strong Plucked String
 *
 * Models plucked strings using Karplus-Strong synthesis - a delay line
 * with feedback creates pitched noise that decays naturally.
 *
 * Key characteristics:
 * - Karplus-Strong algorithm (delay + feedback)
 * - Natural decay simulates string damping
 * - No envelope control (decay is inherent)
 * - Fast attack (instant pluck)
 * - Good for arpeggios and melodic patterns
 *
 * Uses createInstrument with Registry integration.
 *
 * @example
 * ```tsx
 * // Guitar
 * <PluckSynth
 *   id="guitar"
 *   attackNoise={1}
 *   dampening={4000}
 *   resonance={0.7}
 * />
 *
 * // Harp (brighter, longer sustain)
 * <PluckSynth
 *   id="harp"
 *   attackNoise={2}
 *   dampening={8000}
 *   resonance={0.9}
 * />
 *
 * // Usage with arpeggiator
 * const guitar = useInstrumentControl(() => 'guitar')
 * guitar()?.triggerAttackRelease('E3', '8n')
 * guitar()?.triggerAttackRelease('G3', '8n', '+8n')
 * guitar()?.triggerAttackRelease('B3', '8n', '+4n')
 * ```
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'
import type { PluckSynthProps } from './props.js'

// Re-export props type for consumers
export type { PluckSynthProps } from './props.js'

/**
 * Karplus-Strong plucked string synthesis for guitars, harps, and plucked bass.
 *
 * PluckSynth uses a delay line with feedback to create the sound of
 * plucked strings. The algorithm naturally produces the characteristic
 * decay of real strings without needing explicit envelope control.
 */
export function PluckSynth(props: PluckSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: (values) => {
      const synth = new Tone.PluckSynth()

      if (values.attackNoise !== undefined) {
        synth.attackNoise = values.attackNoise
      }

      if (values.dampening !== undefined) {
        synth.dampening = values.dampening
      }

      if (values.resonance !== undefined) {
        synth.resonance = values.resonance
      }

      // Apply volume
      if (values.volume !== undefined) {
        synth.volume.value = values.volume
      }

      return synth
    },
    // Note: PluckSynth is monophonic (no releaseAll) but naturally supports
    // overlapping notes due to its Karplus-Strong decay - good for arpeggios.
    // For true polyphony, wrap in PolySynth.
    polyphonic: false,
    sync: (node, values) => {
      syncInstrument(node, values)

      // PluckSynthOptions
      if (values.attackNoise !== undefined) {
        node.attackNoise = values.attackNoise
      }
      if (values.dampening !== undefined) {
        node.dampening = values.dampening
      }
      if (values.resonance !== undefined) {
        node.resonance = values.resonance
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
