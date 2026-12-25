import { Gain, type Param, Volume } from 'tone'
import { ToneAudioNode } from 'tone/build/esm/core/context/ToneAudioNode.js'
import type { Monophonic } from 'tone/build/esm/instrument/Monophonic.js'
import { type Note, type PoolVoice, VoicePool } from './VoicePool.js'

// oxlint-disable-next-line typescript/no-explicit-any -- Tone.js uses any for voice types
type AnyVoice = Monophonic<any>
// oxlint-disable-next-line typescript/no-explicit-any -- Tone.js uses any for voice types
type VoiceClass = new (...args: any[]) => AnyVoice
type VoiceOptions = Record<string, unknown>

export interface StealingPolySynthOptions {
  /** Class of each voice, such as `Tone.Synth`. */
  voice: VoiceClass
  maxPolyphony: number
  /** Passed to every voice. */
  options?: VoiceOptions | undefined
}

/**
 * Chords and overlapping notes on any single-voice instrument.
 *
 * `Tone.PolySynth` drops notes when it runs out of voices. This reuses a voice
 * instead, by the rule in `VoicePool`.
 */
export class StealingPolySynth extends ToneAudioNode {
  override readonly name = 'StealingPolySynth'
  override readonly input = undefined
  override readonly output: Volume
  readonly volume: Param<'decibels'>

  /** Lowering this does not remove voices that already exist. */
  maxPolyphony: number

  private readonly voices: Array<{ synth: AnyVoice; gain: Gain }> = []
  private readonly pool: VoicePool

  constructor(private readonly settings: StealingPolySynthOptions) {
    super()
    this.output = new Volume({ context: this.context })
    this.volume = this.output.volume
    this.maxPolyphony = settings.maxPolyphony
    this.pool = new VoicePool(this, () => this.createVoice())
  }

  triggerAttack(note: Note | Note[], time?: number, velocity?: number): void {
    for (const each of [note].flat()) this.pool.attack(each, time, velocity)
  }

  triggerRelease(note: Note | Note[], time?: number): void {
    for (const each of [note].flat()) this.pool.release(each, time)
  }

  triggerAttackRelease(
    note: Note | Note[],
    duration: Note,
    time?: number,
    velocity?: number
  ): void {
    for (const each of [note].flat()) {
      this.pool.attackRelease(each, duration, time, velocity)
    }
  }

  releaseAll(time?: number): void {
    this.pool.release(undefined, time)
  }

  /** Change settings on every voice, now and for voices made later. */
  setVoices(options: VoiceOptions): void {
    this.settings.options = { ...this.settings.options, ...options }
    for (const { synth } of this.voices) synth.set(options)
  }

  override dispose(): this {
    super.dispose()
    this.pool.dispose()
    for (const { synth, gain } of this.voices) {
      synth.dispose()
      gain.dispose()
    }
    return this
  }

  private createVoice(): PoolVoice | undefined {
    if (this.voices.length >= this.maxPolyphony) return undefined

    const { voice: Voice, options } = this.settings
    const { context } = this
    const synth = new Voice({ ...options, context })
    const gain = new Gain({ context, gain: 1 })
    synth.chain(gain, this.output)
    this.voices.push({ synth, gain })
    return {
      gain,
      attack: (note, time, velocity) => {
        synth.triggerAttack(note, time, velocity)
      },
      attackRelease: (note, duration, time, velocity) => {
        synth.triggerAttackRelease(note, duration, time, velocity)
      },
      release: (_note, time) => {
        synth.triggerRelease(time)
      },
    }
  }
}
