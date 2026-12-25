import { Gain } from 'tone'
import { ToneAudioNode } from 'tone/build/esm/core/context/ToneAudioNode.js'
import type { PlayOptions, SoundPlayer } from '../playback/soundBoard.js'
import type { InstrumentControl } from './controls.js'
import { type Note, VoicePool } from './VoicePool.js'

export interface SoundSettings {
  /** A note name such as `'C2'`, or a number in Hz. Default `'C3'`. */
  readonly note?: Note
  /** Seconds before the sound starts to fade when it is played. Default 0.1. */
  readonly duration?: number
}

/** One copy of a sound. */
export interface SoundVoice {
  /** Connect the instruments and effects of this copy here. */
  readonly input: Gain
  /**
   * Add an instrument that every hit on this copy plays. A copy can have
   * several, as layers. Returns the function that removes it.
   */
  addInstrument: (instrument: InstrumentControl) => () => void
}

/**
 * A sound made of one or more copies, so that hits can overlap.
 *
 * Give it to `registerPlayer` to play it by name. When every copy is busy, the
 * oldest fades out in a few milliseconds and plays again.
 */
export class SoundNode
  extends ToneAudioNode
  implements InstrumentControl, SoundPlayer
{
  override readonly name = 'SoundNode'
  override readonly input = undefined
  override readonly output: Gain

  private readonly pool = new VoicePool(this)
  private readonly gains: Gain[] = []
  private readonly instruments = new Set<InstrumentControl>()

  /** @param settings - Read at every hit, so changes to it count at once. */
  constructor(private readonly settings: SoundSettings = {}) {
    super()
    this.output = new Gain({ context: this.context, gain: 1 })
  }

  addVoice(): SoundVoice {
    const input = new Gain({ context: this.context, gain: 1 })
    input.connect(this.output)
    this.gains.push(input)

    const layers = new Set<InstrumentControl>()
    this.pool.add({
      gain: input,
      attack: (...hit) => {
        for (const layer of layers) layer.triggerAttack(...hit)
      },
      attackRelease: (...hit) => {
        for (const layer of layers) layer.triggerAttackRelease(...hit)
      },
      release: (...end) => {
        for (const layer of layers) layer.triggerRelease(...end)
      },
    })

    return {
      input,
      addInstrument: (instrument) => {
        layers.add(instrument)
        this.instruments.add(instrument)
        return () => {
          layers.delete(instrument)
          this.instruments.delete(instrument)
        }
      },
    }
  }

  /** Play once. */
  play(options: PlayOptions = {}): void {
    this.pool.attackRelease(
      options.note ?? this.note,
      this.settings.duration ?? 0.1,
      options.time,
      options.velocity
    )
  }

  /** Sound until `stop`. */
  start(): void {
    this.pool.attack(this.note)
  }

  stop(): void {
    this.pool.release()
  }

  triggerAttack(note: Note, time?: number, velocity?: number): void {
    this.pool.attack(note, time, velocity)
  }

  triggerRelease(note: Note, time?: number): void {
    this.pool.release(note, time)
  }

  triggerAttackRelease(
    note: Note,
    duration: Note,
    time?: number,
    velocity?: number
  ): void {
    this.pool.attackRelease(note, duration, time, velocity)
  }

  releaseAll(time?: number): void {
    this.pool.release(undefined, time)
  }

  /** Change the note of every instrument in every copy. */
  setNote(note: Note, time?: number): void {
    for (const instrument of this.instruments) instrument.setNote(note, time)
  }

  /** Change a setting of every instrument in every copy. */
  setParam(param: string, value: number, time?: number): void {
    for (const instrument of this.instruments) {
      instrument.setParam(param, value, time)
    }
  }

  /** Read a setting of the first instrument. */
  getParam(param: string): number | undefined {
    const [first] = this.instruments
    return first?.getParam(param)
  }

  /** Dispose the copies. The instruments belong to whoever added them. */
  override dispose(): this {
    super.dispose()
    this.pool.dispose()
    for (const gain of this.gains) gain.dispose()
    return this
  }

  private get note(): Note {
    return this.settings.note ?? 'C3'
  }
}
