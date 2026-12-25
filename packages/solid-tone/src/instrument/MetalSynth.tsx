/**
 * MetalSynth - Metallic Percussion Physical Model
 *
 * Models metallic percussion (cymbals, hi-hats, bells) using FM synthesis
 * with high harmonicity for inharmonic/metallic timbres.
 *
 * Key characteristics:
 * - FM-based synthesis for metallic timbre
 * - High harmonicity creates inharmonic partials
 * - Percussive envelope (no sustain)
 * - Resonance filter adds brightness/ring
 *
 * Uses createInstrument with Registry integration.
 *
 * @example
 * ```tsx
 * // Hi-hat
 * <MetalSynth
 *   id="hihat"
 *   frequency={200}
 *   harmonicity={5.1}
 *   modulationIndex={32}
 *   resonance={4000}
 *   octaves={1.5}
 *   envelope={{ attack: 0.001, decay: 0.1, release: 0.05 }}
 * />
 *
 * // Crash cymbal
 * <MetalSynth
 *   id="crash"
 *   frequency={150}
 *   harmonicity={7.3}
 *   modulationIndex={48}
 *   resonance={5000}
 *   octaves={2.0}
 *   envelope={{ attack: 0.001, decay: 1.4, release: 0.3 }}
 * />
 * ```
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'
import type { MetalSynthProps } from './props.js'

// Re-export props type for consumers
export type { MetalSynthProps } from './props.js'

/**
 * Metallic percussion physical model for cymbals, hi-hats, and bells.
 *
 * MetalSynth uses FM synthesis with high harmonicity ratios to create
 * inharmonic partials that sound metallic. Perfect for synthesizing
 * percussion without samples.
 */
export function MetalSynth(props: MetalSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: (values) => {
      const synth = new Tone.MetalSynth()

      if (values.frequency !== undefined) {
        synth.frequency.value = values.frequency
      }

      if (values.harmonicity !== undefined) {
        synth.harmonicity = values.harmonicity
      }

      if (values.modulationIndex !== undefined) {
        synth.modulationIndex = values.modulationIndex
      }

      if (values.resonance !== undefined) {
        synth.resonance = values.resonance
      }

      if (values.octaves !== undefined) {
        synth.octaves = values.octaves
      }

      if (values.envelope) {
        synth.envelope.set(values.envelope)
      }

      // Apply volume
      if (values.volume !== undefined) {
        synth.volume.value = values.volume
      }

      return synth
    },
    polyphonic: false,
    sync: (node, values) => {
      syncInstrument(node, values)

      // MetalSynthOptions
      // frequency is inherited from Monophonic (Signal - use safeRamp)
      if (values.frequency !== undefined) {
        safeRamp(node.frequency, values.frequency, 0.1)
      }
      // harmonicity, modulationIndex, resonance, octaves are direct properties (not Signals)
      if (values.harmonicity !== undefined) {
        node.harmonicity = values.harmonicity
      }
      if (values.modulationIndex !== undefined) {
        node.modulationIndex = values.modulationIndex
      }
      if (values.resonance !== undefined) {
        node.resonance = values.resonance
      }
      if (values.octaves !== undefined) {
        node.octaves = values.octaves
      }
      if (values.envelope) {
        node.envelope.set(values.envelope)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
