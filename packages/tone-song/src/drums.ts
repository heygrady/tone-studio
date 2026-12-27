/**
 * The drums that a pattern can use, in the order in which they are written, and
 * the MIDI note of each. The numbers are those of General MIDI.
 */
export const DRUM_NOTES = {
  kick: 36,
  snare: 38,
  clap: 39,
  rim: 37,
  hat: 42,
  open: 46,
  tomhi: 48,
  tommid: 45,
  tomlo: 41,
  crash: 49,
  ride: 51,
  shaker: 70,
  tamb: 54,
  cowbell: 56,
} as const

export type DrumVoice = keyof typeof DRUM_NOTES

export const DRUM_VOICES = Object.keys(DRUM_NOTES) as DrumVoice[]

export function isDrumVoice(name: string): name is DrumVoice {
  return Object.hasOwn(DRUM_NOTES, name)
}
