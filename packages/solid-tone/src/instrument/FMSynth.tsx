/**
 * FMSynth - Frequency Modulation Synthesizer
 *
 * A monophonic FM synthesizer with carrier and modulator oscillators.
 * Classic FM synthesis for bells, electric pianos, and metallic sounds.
 *
 * Inherits from: FMSynth → ModulationSynth → Monophonic → Instrument
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncModulationSynth } from '../primitives/sync.js'
import type { FMSynthProps } from './props.js'

// Re-export props type for consumers
export type { FMSynthProps } from './props.js'

/**
 * FM synth with two-operator frequency modulation.
 *
 * @example
 * ```tsx
 * <FMSynth
 *   id="bells"
 *   volume={-6}
 *   harmonicity={3}
 *   modulationIndex={10}
 *   envelope={{ attack: 0.01, decay: 0.2, sustain: 0, release: 0.1 }}
 * />
 *
 * // With portamento for lead sounds
 * <FMSynth
 *   id="lead"
 *   portamento={0.1}
 *   oscillator={{ type: 'sine' }}
 *   modulation={{ type: 'triangle' }}
 * />
 *
 * // Control via Registry
 * const bells = useInstrumentControl(() => 'bells')
 * bells()?.triggerAttackRelease('C5', '8n')
 * ```
 */
export function FMSynth(props: FMSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: () => new Tone.FMSynth(),
    polyphonic: false,
    sync: (node, values) => {
      syncModulationSynth(node, values)

      // FMSynthOptions
      if (values.modulationIndex !== undefined) {
        safeRamp(node.modulationIndex, values.modulationIndex, 0.1)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
