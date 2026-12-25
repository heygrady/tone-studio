/**
 * NoiseSynth - Noise Synth with Monophonic Interface
 *
 * A noise synthesizer (noise + envelope) using MonoNoiseSynthNode which
 * extends Monophonic for standard instrument API compatibility. This enables
 * proper DrumPad routing and eliminates "start time must be strictly greater"
 * errors on rapid re-triggers.
 *
 * Uses createInstrument with Registry integration.
 */

import { MonoNoiseSynthNode } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'
import type { NoiseSynthProps } from './props.js'

// Re-export props type for consumers
export type { NoiseSynthProps } from './props.js'

/**
 * Noise synth with standard instrument API.
 *
 * NoiseSynth wraps MonoNoiseSynthNode (extends Monophonic) and uses
 * createInstrument for automatic Registry integration and DrumPad-aware
 * registration. The noise source runs continuously with envelope gating
 * to prevent start-time conflicts.
 *
 * @example
 * ```tsx
 * // Basic noise drum hit
 * <NoiseSynth
 *   id="noise-drum"
 *   noise={{ type: 'white' }}
 *   envelope={{ attack: 0.001, decay: 0.2, sustain: 0 }}
 * />
 *
 * // Inside a DrumPad for proper voice routing
 * <DrumPad note={38} name="Snare">
 *   <NoiseSynth
 *     id="snare"
 *     noise={{ type: 'white' }}
 *     envelope={{ attack: 0.001, decay: 0.2, sustain: 0 }}
 *   />
 * </DrumPad>
 * ```
 */
export function NoiseSynth(props: NoiseSynthProps): JSX.Element {
  const { Provider } = createInstrument(props, {
    factory: (values) => {
      const synth = new MonoNoiseSynthNode()

      // Apply initial options
      if (values.volume !== undefined) {
        synth.volume.value = values.volume
      }
      if (values.noise) {
        synth.noise.set(values.noise)
      }
      if (values.envelope) {
        synth.envelope.set(values.envelope)
      }

      return synth
    },
    polyphonic: false,
    sync: (node, values) => {
      syncInstrument(node, values)

      // NoiseSynthOptions
      if (values.noise) {
        node.noise.set(values.noise)
      }
      if (values.envelope) {
        node.envelope.set(values.envelope)
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
