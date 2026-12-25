/**
 * PolySynth - Polyphonic Synthesizer
 *
 * Plays chords and overlapping notes on any single-voice instrument.
 * Uses `StealingPolySynth`, because `Tone.PolySynth` drops notes when it runs
 * out of voices.
 * Registers as PolyphonicControl with releaseAll and per-note release.
 *
 * Supports any Monophonic voice type: Synth, FMSynth, AMSynth, MonoSynth, etc.
 */

import {
  StealingPolySynth,
  type StealingPolySynthOptions,
} from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import type { Decibels } from 'tone/build/esm/core/type/Units.js'
import type { RecursivePartial } from 'tone/build/esm/core/util/Interface.js'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'

/**
 * Voice constructor type - any class that extends Monophonic
 */
// oxlint-disable-next-line typescript/no-explicit-any -- Tone.js uses any for voice types
type VoiceConstructor<V> = new (...args: any[]) => V

/**
 * Extract the options type for a given voice
 */
type VoiceOptions<T> = T extends Tone.Synth
  ? Tone.SynthOptions
  : T extends Tone.FMSynth
    ? Tone.FMSynthOptions
    : T extends Tone.AMSynth
      ? Tone.AMSynthOptions
      : T extends Tone.MonoSynth
        ? Tone.MonoSynthOptions
        : Tone.SynthOptions

/**
 * Props for PolySynth component.
 *
 * Note: PolySynth doesn't extend InstrumentProps because it has
 * different semantics - it wraps multiple voice instances rather
 * than being a single instrument.
 */
export interface PolySynthProps<Voice = Tone.Synth> {
  /** Unique ID for targeting this synth via actions */
  id: string
  /** Voice constructor (default: Tone.Synth). Changes require remount. */
  voice?: VoiceConstructor<Voice>
  /** Maximum number of voices (default 32). Can be changed reactively. */
  maxPolyphony?: number
  /** Options passed to each voice instance (matches voice's options type) */
  options?: RecursivePartial<VoiceOptions<Voice>>
  /** Volume in decibels */
  volume?: Decibels
  /** Detune in cents (applied to all voices) */
  detune?: number
  /** Oscillator type for all voices (convenience prop) */
  oscillatorType?: Tone.ToneOscillatorType
  /** Envelope options for all voices (convenience prop) */
  envelope?: Partial<Tone.EnvelopeOptions>
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Polyphonic synth with automatic voice allocation. When all voices are busy, a
 * new note fades one out in a few milliseconds and reuses it.
 *
 * @example
 * ```tsx
 * // Default Synth voice
 * <PolySynth
 *   id="pad"
 *   maxPolyphony={8}
 *   volume={-12}
 *   oscillatorType="sawtooth"
 * />
 *
 * // FMSynth voice with voice-specific options
 * <PolySynth
 *   id="fm-pad"
 *   voice={Tone.FMSynth}
 *   options={{ modulationIndex: 10, harmonicity: 3 }}
 * />
 *
 * // Control via Registry
 * const pad = useInstrumentControl(() => 'pad')
 * pad()?.triggerAttackRelease('C4', '2n')
 * pad()?.triggerAttackRelease('E4', '2n')
 * pad()?.triggerAttackRelease('G4', '2n')
 *
 * // Release all voices (polyphonic control)
 * pad()?.releaseAll()
 * ```
 */
export function PolySynth<Voice = Tone.Synth>(
  props: PolySynthProps<Voice>
): JSX.Element {
  const { Provider } = createInstrument(props, {
    polyphonic: true,
    factory: (values) => {
      return new StealingPolySynth({
        voice: (values.voice ??
          Tone.Synth) as StealingPolySynthOptions['voice'],
        maxPolyphony: values.maxPolyphony ?? 32,
        options: values.options as StealingPolySynthOptions['options'],
      })
    },
    sync: (node, values) => {
      syncInstrument(node, values)

      // PolySynthOptions
      if (values.maxPolyphony !== undefined) {
        node.maxPolyphony = values.maxPolyphony
      }

      // Use .setVoices() for voice-level parameters
      if (values.detune !== undefined) {
        node.setVoices({ detune: values.detune })
      }
      if (values.oscillatorType) {
        node.setVoices({ oscillator: { type: values.oscillatorType } })
      }
      if (values.envelope) {
        node.setVoices({ envelope: values.envelope })
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
