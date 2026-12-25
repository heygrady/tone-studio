/**
 * Synth - Basic Subtractive Synthesizer
 *
 * A monophonic synthesizer with oscillator and envelope.
 * Uses createInstrument with Registry integration.
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncSynth } from '../primitives/sync.js'
import type { SynthProps } from './props.js'

// Re-export props type for consumers
export type { SynthProps } from './props.js'

/**
 * Basic subtractive synth with Registry integration.
 *
 * @example
 * ```tsx
 * <Synth
 *   id="lead"
 *   volume={-6}
 *   oscillator={{ type: 'sawtooth' }}
 *   envelope={{ attack: 0.1, decay: 0.2, sustain: 0.5, release: 0.8 }}
 * />
 *
 * // With portamento for legato leads
 * <Synth id="legato" portamento={0.1} detune={-5} />
 *
 * // Control via Registry
 * const lead = useInstrumentControl(() => 'lead')
 * lead()?.triggerAttackRelease('C4', '8n')
 * ```
 */
export function Synth(props: SynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: () => new Tone.Synth(),
    polyphonic: false,
    sync: (node, values) => syncSynth(node, values),
  })

  return <Provider>{props.children}</Provider>
}
