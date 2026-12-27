import type { Midi } from '@heygrady/tone-midi'
import type { ToneAudioNode } from 'tone'
import type { Knob } from './knobs.js'

/**
 * MIDI in, sound out. It knows nothing of chords, songs or how loud it is in a
 * mix.
 */
export interface Instrument {
  /** Start or end a note. Nothing happens for a note that it cannot play. */
  play: (midi: Midi) => void
  /**
   * Turn a knob to a value from 0 to 1.
   *
   * @param over - How many seconds it takes. Default 0.05, which does not click.
   * `decay` is heard from the next note on.
   */
  turn: (knob: Knob, value: number, over?: number) => void
  output: ToneAudioNode
  dispose: () => void
}
