import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { DRUM_VOICES } from '../drums.js'
import type { PatternPart } from '../types.js'

/** How a drummer counts the 16 steps of a bar. It is over every bar. */
export const COUNT = '1e+a 2e+a 3e+a 4e+a'

export const STEPS_PER_BEAT = 4
export const BEATS_PER_BAR = STEPS_PER_BAR / STEPS_PER_BEAT

/** A step as it is counted: step 6 is `2+`. */
export function countStep(step: number): string {
  const inBar = step % STEPS_PER_BAR
  const beat = Math.floor(inBar / STEPS_PER_BEAT) + 1
  return `${beat}${['', 'e', '+', 'a'][inBar % STEPS_PER_BEAT] ?? ''}`
}

/** The signs that a row can have, and how to explain them. */
export interface RowKind {
  signs: string
  help: string
}

const HITS: RowKind = {
  signs: 'xXo-.',
  help: '`x` hit, `X` loud, `o` soft, `-` goes on, `.` nothing',
}
const NOTES: RowKind = {
  signs: '123456789-~.',
  help: '`1` to `9` a step of the chord or key, `-` goes on, `~` goes on and slides into the next note, `.` nothing',
}
const OCTAVE: RowKind = {
  signs: '^v.',
  help: '`^` an octave up, `v` an octave down, `.` as it is',
}
const LOUD: RowKind = {
  signs: 'Xo.',
  help: '`X` loud, `o` soft, `.` normal',
}

const DRUM_ROWS = Object.fromEntries(DRUM_VOICES.map((v) => [v, HITS]))
const NOTE_ROWS = { notes: NOTES, octave: OCTAVE, loud: LOUD }

/** The rows of each part, in the order in which they are written. */
export const ROWS: Record<PatternPart, Record<string, RowKind>> = {
  drums: DRUM_ROWS,
  fill: DRUM_ROWS,
  chords: { chord: HITS },
  bass: NOTE_ROWS,
  arp: NOTE_ROWS,
  lead: NOTE_ROWS,
}

export function hasNotes(part: PatternPart): boolean {
  return part === 'bass' || part === 'arp' || part === 'lead'
}

/** Rows that may be left out where they say nothing. */
export const MARK_ROWS = ['octave', 'loud']

export const EMPTY_ROW = '.'.repeat(STEPS_PER_BAR)

export function isNote(sign: string | undefined): boolean {
  return sign !== undefined && !'-~.'.includes(sign)
}

/** Write 16 signs in groups of a beat. */
export function groupSteps(steps: string): string {
  return steps.match(/.{1,4}/g)?.join(' ') ?? ''
}

export function writeRow(label: string, steps: string): string {
  return `${label.padEnd(8)}${groupSteps(steps)}`
}
