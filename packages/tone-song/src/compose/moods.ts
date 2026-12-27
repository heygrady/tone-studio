import { isEighthNote, isStrongBeat } from '@heygrady/tone-rhythm'

/** How loud each sign is, as a MIDI velocity. */
export const LOUDNESS = { soft: 50, normal: 90, loud: 120 } as const

export type Mark = keyof typeof LOUDNESS

/**
 * How dense the music has to be for a note to be played. Notes on a beat and loud
 * notes always are. Then come the eighths between the beats, the sixteenths, and
 * the soft notes.
 */
export function neededDensity(step: number, mark: Mark): number {
  if (mark === 'loud') return 0
  if (mark === 'soft') return 0.75
  if (isStrongBeat(step)) return 0
  return isEighthNote(step) ? 0.25 : 0.5
}

/** Energy is how hard the notes are played: 0.5 is as written. */
export function playLoudness(mark: Mark, energy: number, change = 0): number {
  const loudness = LOUDNESS[mark] + (energy - 0.5) * 40 + change
  return Math.min(127, Math.max(1, Math.round(loudness)))
}

/** Only a note that is not on a beat and not loud may change from time to time. */
export function mayChange(step: number, mark: Mark): boolean {
  return !isStrongBeat(step) && mark !== 'loud'
}
