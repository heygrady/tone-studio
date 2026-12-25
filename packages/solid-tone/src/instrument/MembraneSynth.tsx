/**
 * MembraneSynth - Drum Membrane Physical Model
 *
 * Models drum membranes (kick drums, toms, congas) using sine waves
 * with rapid pitch envelope for percussive "thump" sounds.
 *
 * Key characteristics:
 * - Rapidly descending pitch creates drum "thud"
 * - Short percussive envelope
 * - Designed for one-shot triggers
 * - No note tracking (percussive only)
 *
 * Uses createInstrument with Registry integration.
 *
 * @example
 * ```tsx
 * // Kick drum
 * <MembraneSynth
 *   id="kick"
 *   pitchDecay={0.05}
 *   octaves={10}
 *   envelope={{ attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4 }}
 * />
 *
 * // A falling zap, from 600 Hz to 60 Hz
 * <MembraneSynth id="zap" fall={{ from: 600, to: 60 }} pitchDecay={0.15} />
 *
 * // Tom drum
 * <MembraneSynth
 *   id="tom"
 *   pitchDecay={0.08}
 *   octaves={4}
 *   envelope={{ attack: 0.001, decay: 0.2, sustain: 0.05, release: 0.8 }}
 * />
 * ```
 */

import { MembraneSynthNode } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'
import type { MembraneSynthProps } from './props.js'

// Re-export props type for consumers
export type { MembraneSynthProps } from './props.js'

/**
 * Drum membrane physical model for kicks, toms, and congas.
 *
 * MembraneSynth uses sine waves with a rapid pitch envelope to simulate
 * the sound of a struck drum membrane. The pitch envelope creates the
 * characteristic "thump" or "thud" of percussive sounds.
 */
export function MembraneSynth(props: MembraneSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: (values) => {
      const synth = new MembraneSynthNode()

      synth.fall = values.fall
      if (values.pitchDecay !== undefined) {
        synth.pitchDecay = values.pitchDecay as number
      }

      if (values.octaves !== undefined) {
        synth.octaves = values.octaves
      }

      if (values.oscillator) {
        synth.oscillator.set(values.oscillator)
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

      // MembraneSynthOptions
      node.fall = values.fall
      if (values.pitchDecay !== undefined) {
        node.pitchDecay = values.pitchDecay as number
      }
      if (values.octaves !== undefined) {
        node.octaves = values.octaves
      }
      if (values.oscillator) {
        node.oscillator.set(values.oscillator)
      }
      if (values.envelope) {
        node.envelope.set(values.envelope)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
