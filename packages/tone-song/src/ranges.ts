import type { Part } from '@heygrady/tone-midi'

/** The parts that play notes of the scale. */
export type PitchedPart = Extract<Part, 'bass' | 'chords' | 'arp' | 'lead'>

/**
 * The lowest and the highest note that the composer gives to each part, as MIDI
 * notes. An instrument has to sound good from one end to the other. A note that
 * would be outside is moved by octaves.
 */
export const RANGES: Record<
  PitchedPart,
  { readonly low: number; readonly high: number }
> = {
  bass: { low: 28, high: 55 }, // E1 to G3
  chords: { low: 50, high: 76 }, // D3 to E5
  arp: { low: 48, high: 86 }, // C3 to D6
  lead: { low: 55, high: 91 }, // G3 to G6
}

/** Where `1` is: the first octave from this note up. */
export const FIRST_ROOT = { bass: 28, arp: 57, lead: 62 } as const
