/** How something rises and falls, in seconds. `sustain` is from 0 to 1. */
export interface Envelope {
  attack: number
  decay: number
  sustain: number
  release: number
}

/**
 * A synth that plays one note at a time: oscillators, a filter and a level, as in
 * an analog bass or lead synth.
 *
 * It says how something sounds. How loud it is in a mix, and how much reverb it
 * has, belongs to the channel.
 */
export interface SynthProfile {
  /** One line for people who choose */
  description: string
  /** The lowest and the highest MIDI note that it plays */
  range: readonly [low: number, high: number]
  /**
   * In dB. Brings every profile to about -18 LUFS, so that one sound can take
   * the place of another
   */
  level: number
  oscillator: {
    type: 'sawtooth' | 'square' | 'triangle'
    /** How many play together, a little out of tune */
    copies: number
    /** How far the outer ones are apart, in cents */
    spread: number
  }
  /** A sine one octave lower, in dB. It stays in the middle and clean */
  sub: number
  /** Seconds to slide to the next note, when the last one is still held */
  glide: number
  /** A lowpass that opens and closes with every note */
  filter: Envelope & {
    /** Where it is when it is closed, in Hz */
    closed: number
    /** How far it opens, in octaves */
    octaves: number
    /** How much it stresses the edge. 0 is none, 8 whistles */
    resonance: number
  }
  loudness: Envelope
}

export type Profile = SynthProfile
