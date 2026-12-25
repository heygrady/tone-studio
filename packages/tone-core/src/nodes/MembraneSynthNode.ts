import { MembraneSynth } from 'tone'
import type { Frequency, Time } from 'tone/build/esm/core/type/Units.js'

/** The pitches a hit falls between, in Hz. */
export interface PitchFall {
  from: number
  to: number
}

/**
 * `Tone.MembraneSynth` whose fall in pitch can be set in Hz.
 *
 * Setting both ends here means that they do not depend on what `octaves` means
 * in this version of Tone.js.
 */
export class MembraneSynthNode extends MembraneSynth {
  /** When set, the note and `octaves` are ignored. */
  fall: PitchFall | undefined

  override setNote(note: Frequency, time?: Time): this {
    const { fall } = this
    if (fall === undefined) return super.setNote(note, time)

    const { frequency } = this.oscillator
    const start = this.toSeconds(time)
    const end = start + this.toSeconds(this.pitchDecay)
    frequency.setValueAtTime(fall.from, start)
    frequency.exponentialRampToValueAtTime(fall.to, end)
    return this
  }
}
