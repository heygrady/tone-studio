/**
 * Sync Helpers for Instrument Components
 *
 * Composable sync functions that match the Tone.js class hierarchy:
 * Instrument → Monophonic → Synth → ModulationSynth
 *
 * These eliminate boilerplate in instrument components by encapsulating
 * the common patterns for syncing reactive props to Tone.js nodes.
 */

import { safeRamp } from '@heygrady/tone-core/nodes'
import type * as Tone from 'tone'
import type {
  InstrumentProps,
  ModulationSynthProps,
  MonophonicProps,
  SynthProps,
} from '../instrument/props.js'

/**
 * Interface for rampable signals/params.
 * Matches both Tone.Signal and Tone.Param.
 */
interface RampableParam {
  cancelAndHoldAtTime(time: number): this
  rampTo(value: number, rampTime: number, startTime?: number): this
}

/**
 * Node interface for instruments with volume param.
 * Base interface for all Tone.js instruments.
 */
interface InstrumentNode {
  volume: RampableParam
}

/**
 * Node interface for monophonic instruments.
 * Extends InstrumentNode with portamento and detune.
 */
interface MonophonicNode extends InstrumentNode {
  portamento: number
  detune: RampableParam
}

/**
 * Node interface for synths with oscillator and envelope.
 * Extends MonophonicNode with oscillator and envelope.
 */
interface SynthNode extends MonophonicNode {
  oscillator: { set: (options: Partial<Tone.OmniOscillatorOptions>) => void }
  envelope: { set: (options: Partial<Tone.EnvelopeOptions>) => void }
}

/**
 * Node interface for modulation synths (AM/FM).
 * Extends SynthNode with harmonicity, modulation, and modulationEnvelope.
 */
interface ModulationSynthNode extends SynthNode {
  harmonicity: RampableParam
  modulation: { set: (options: Partial<Tone.OmniOscillatorOptions>) => void }
  modulationEnvelope: { set: (options: Partial<Tone.EnvelopeOptions>) => void }
}

/**
 * Sync InstrumentOptions (base for all instruments).
 * Syncs: volume (via safeRamp for smooth transitions)
 *
 * @example
 * ```typescript
 * sync: (node, values) => {
 *   syncInstrument(node, values)
 *   // ... instrument-specific sync
 * }
 * ```
 */
export function syncInstrument<T extends InstrumentNode>(
  node: T,
  props: InstrumentProps
): void {
  if (props.volume !== undefined) {
    safeRamp(node.volume, props.volume, 0.1)
  }
}

/**
 * Sync MonophonicOptions (extends Instrument).
 * Syncs: volume, portamento (direct), detune (via safeRamp)
 *
 * @example
 * ```typescript
 * sync: (node, values) => {
 *   syncMonophonic(node, values)
 *   // ... DuoSynth-specific sync (vibratoAmount, vibratoRate, harmonicity)
 * }
 * ```
 */
export function syncMonophonic<T extends MonophonicNode>(
  node: T,
  props: MonophonicProps
): void {
  syncInstrument(node, props)

  if (props.portamento !== undefined) {
    node.portamento = props.portamento as number
  }
  if (props.detune !== undefined) {
    safeRamp(node.detune, props.detune, 0.1)
  }
}

/**
 * Sync SynthOptions (extends Monophonic).
 * Syncs: volume, portamento, detune, oscillator (via set), envelope (via set)
 *
 * @example
 * ```typescript
 * sync: (node, values) => syncSynth(node, values)
 * ```
 */
export function syncSynth<T extends SynthNode>(
  node: T,
  props: SynthProps
): void {
  syncMonophonic(node, props)

  if (props.oscillator) {
    node.oscillator.set(props.oscillator)
  }
  if (props.envelope) {
    node.envelope.set(props.envelope)
  }
}

/**
 * Sync ModulationSynthOptions (extends Synth).
 * Syncs: volume, portamento, detune, oscillator, envelope,
 *        harmonicity (via value), modulation (via set), modulationEnvelope (via set)
 *
 * Used by AMSynth. FMSynth uses this plus additional modulationIndex sync.
 *
 * @example
 * ```typescript
 * // AMSynth
 * sync: (node, values) => syncModulationSynth(node, values)
 *
 * // FMSynth (has additional modulationIndex)
 * sync: (node, values) => {
 *   syncModulationSynth(node, values)
 *   if (values.modulationIndex !== undefined) {
 *     node.modulationIndex.value = values.modulationIndex
 *   }
 * }
 * ```
 */
export function syncModulationSynth<T extends ModulationSynthNode>(
  node: T,
  props: ModulationSynthProps
): void {
  syncSynth(node, props)

  if (props.harmonicity !== undefined) {
    safeRamp(node.harmonicity, props.harmonicity, 0.1)
  }
  if (props.modulation) {
    node.modulation.set(props.modulation)
  }
  if (props.modulationEnvelope) {
    node.modulationEnvelope.set(props.modulationEnvelope)
  }
}
