/**
 * DuoSynth - Dual Voice Monophonic Synthesizer
 *
 * A monophonic synthesizer with two voices playing in unison.
 * Perfect for thick lead sounds and rich bass lines.
 *
 * Inherits from: DuoSynth → Monophonic → Instrument
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncMonophonic } from '../primitives/sync.js'
import type { DuoSynthProps } from './props.js'

// Re-export props type for consumers
export type { DuoSynthProps } from './props.js'

/**
 * Dual voice synth for thick monophonic sounds.
 *
 * @example
 * ```tsx
 * <DuoSynth
 *   id="thick-lead"
 *   volume={-6}
 *   vibratoAmount={0.5}
 *   vibratoRate={5}
 *   harmonicity={1.5}
 *   voice0={{ volume: -10, portamento: 0, oscillator: { type: 'sine' } }}
 *   voice1={{ volume: -10, portamento: 0, oscillator: { type: 'sawtooth' } }}
 * />
 *
 * // Simple thick bass
 * <DuoSynth
 *   id="bass"
 *   harmonicity={1.01}
 *   voice0={{ oscillator: { type: 'square' } }}
 *   voice1={{ oscillator: { type: 'square' } }}
 * />
 *
 * // Control via Registry
 * const lead = useInstrumentControl(() => 'thick-lead')
 * lead()?.triggerAttackRelease('C4', '8n')
 * ```
 */
export function DuoSynth(props: DuoSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: (values) => {
      // Build initial options with voice configuration
      const options: Partial<Tone.DuoSynthOptions> = {}

      // Apply voice options at construction time (they cannot be changed after)
      if (values.voice0 !== undefined) {
        options.voice0 = values.voice0 as Tone.DuoSynthOptions['voice0']
      }
      if (values.voice1 !== undefined) {
        options.voice1 = values.voice1 as Tone.DuoSynthOptions['voice1']
      }

      return new Tone.DuoSynth(options)
    },
    polyphonic: false,
    sync: (node, values) => {
      syncMonophonic(node, values)

      // DuoSynthOptions
      if (values.vibratoAmount !== undefined) {
        safeRamp(node.vibratoAmount, values.vibratoAmount, 0.1)
      }
      if (values.vibratoRate !== undefined) {
        safeRamp(node.vibratoRate, values.vibratoRate, 0.1)
      }
      if (values.harmonicity !== undefined) {
        safeRamp(node.harmonicity, values.harmonicity, 0.1)
      }

      // Note: voice0 and voice1 are constructor-only in Tone.js
      // They cannot be updated after instantiation
    },
  })

  return <Provider>{props.children}</Provider>
}
