/**
 * AMSynth - Amplitude Modulation Synthesizer
 *
 * A monophonic synthesizer using amplitude modulation (AM) synthesis.
 * Creates bell-like, metallic timbres by modulating the amplitude of the carrier oscillator.
 *
 * Inherits from: AMSynth → ModulationSynth → Monophonic → Instrument
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncModulationSynth } from '../primitives/sync.js'
import type { AMSynthProps } from './props.js'

// Re-export props type for consumers
export type { AMSynthProps } from './props.js'

/**
 * Amplitude modulation synth with carrier and modulator oscillators.
 *
 * @example
 * ```tsx
 * <AMSynth
 *   id="bells"
 *   volume={-6}
 *   harmonicity={3}
 *   oscillator={{ type: 'sine' }}
 *   envelope={{ attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.5 }}
 *   modulation={{ type: 'square' }}
 *   modulationEnvelope={{ attack: 0.5, decay: 0, sustain: 1, release: 0.5 }}
 * />
 *
 * // With portamento for lead sounds
 * <AMSynth
 *   id="lead"
 *   portamento={0.1}
 *   oscillator={{ type: 'sawtooth' }}
 *   modulation={{ type: 'sine' }}
 * />
 *
 * // Control via Registry
 * const bells = useInstrumentControl(() => 'bells')
 * bells()?.triggerAttackRelease('C4', '8n')
 * ```
 */
export function AMSynth(props: AMSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: () => new Tone.AMSynth(),
    polyphonic: false,
    sync: (node, values) => syncModulationSynth(node, values),
  })

  return <Provider>{props.children}</Provider>
}
