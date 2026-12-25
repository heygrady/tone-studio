/**
 * MonoNoiseSynthNode - Monophonic-compatible noise synthesizer
 *
 * Extends Tone.Monophonic to provide a standard instrument API (triggerAttackRelease
 * with note, duration, time, velocity) for noise-based sounds. This allows noise
 * instruments to participate in DrumRack/DrumPad routing and voice pools.
 *
 * Key design: The noise source starts once on first trigger and stays running.
 * The AmplitudeEnvelope gates audio output. This eliminates "Start time must be
 * strictly greater than previous start time" errors that plague Tone.NoiseSynth.
 */

import {
  AmplitudeEnvelope,
  type EnvelopeOptions,
  Noise,
  type NoiseOptions,
  Signal,
} from 'tone'
import type {
  Frequency,
  NormalRange,
  Time,
} from 'tone/build/esm/core/type/Units.js'
import { optionsFromArguments } from 'tone/build/esm/core/util/Defaults.js'
import type { RecursivePartial } from 'tone/build/esm/core/util/Interface.js'
import {
  Monophonic,
  type MonophonicOptions,
} from 'tone/build/esm/instrument/Monophonic.js'

/** Seconds between two starts of the same noise source. */
const MIN_START_GAP = 0.001

export interface MonoNoiseSynthNodeOptions extends MonophonicOptions {
  noise: Partial<Omit<NoiseOptions, 'context'>>
  envelope: Partial<Omit<EnvelopeOptions, 'context'>>
}

/**
 * MonoNoiseSynthNode wraps noise + envelope in a Monophonic-compatible interface.
 *
 * Unlike Tone.NoiseSynth (which extends Instrument directly), this extends
 * Monophonic, giving it the standard triggerAttackRelease(note, duration, time, velocity)
 * signature needed by createInstrument and DrumPad routing.
 *
 * The noise source is started once and kept running — the envelope gates audio.
 * This prevents "Start time must be strictly greater" errors on rapid re-triggers.
 */
export class MonoNoiseSynthNode extends Monophonic<MonoNoiseSynthNodeOptions> {
  override readonly name = 'MonoNoiseSynthNode'
  readonly noise: Noise
  readonly envelope: AmplitudeEnvelope
  readonly frequency: Signal<'frequency'>
  readonly detune: Signal<'cents'>
  private _lastStart = Number.NEGATIVE_INFINITY

  constructor(options?: RecursivePartial<MonoNoiseSynthNodeOptions>)
  constructor(...args: unknown[]) {
    const options = optionsFromArguments(
      MonoNoiseSynthNode.getDefaults(),
      args as unknown as IArguments,
      ['noise', 'envelope']
    )
    super(options)

    // Dummy signals for Monophonic interface (noise has no pitch)
    this.frequency = new Signal({
      context: this.context,
      value: 440,
      units: 'frequency',
    })
    this.detune = new Signal({
      context: this.context,
      value: 0,
      units: 'cents',
    })

    // Create Noise with onstop callback for voice recycling
    this.noise = new Noise(
      Object.assign(
        {
          context: this.context,
          onstop: () => {
            this.onsilence(this)
          },
        },
        options.noise
      )
    )

    this.envelope = new AmplitudeEnvelope(
      Object.assign({ context: this.context }, options.envelope)
    )

    // Chain: noise → envelope → output
    this.noise.chain(this.envelope, this.output)
  }

  static override getDefaults(): MonoNoiseSynthNodeOptions {
    return Object.assign(Monophonic.getDefaults(), {
      noise: { type: 'white' as const },
      envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.01 },
    })
  }

  override setNote(_note: Frequency, _time?: Time): this {
    return this // No-op: noise has no pitch
  }

  protected override _triggerEnvelopeAttack(
    time: number,
    velocity: NormalRange
  ): void {
    // Two events can read the same audio time, and Tone.js throws when a source
    // starts twice at once. Move the second one along instead of losing it.
    const start = Math.max(time, this._lastStart + MIN_START_GAP)
    this._lastStart = start
    this.envelope.triggerAttack(start, velocity)
    this.noise.start(start)
  }

  protected override _triggerEnvelopeRelease(time: number): void {
    const release = Math.max(time, this._lastStart)
    this.envelope.triggerRelease(release)
    const stopTime = release + this.toSeconds(this.envelope.release)
    this.noise.stop(stopTime)
  }

  override getLevelAtTime(time: number): NormalRange {
    return this.envelope.getValueAtTime(time)
  }

  override dispose(): this {
    super.dispose()
    this.noise.dispose()
    this.envelope.dispose()
    this.frequency.dispose()
    this.detune.dispose()
    return this
  }
}
