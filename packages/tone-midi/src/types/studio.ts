/**
 * What the boxes of the studio pass to each other. Plain data, so that an app,
 * an agent and a game can all read and write it. `docs/studio.md` has the boxes.
 */

import type { MeterSpec } from './meter.js'

/** The parts of a piece. Each is played by one instrument. */
export const PARTS = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'effects',
] as const

/** Alias for the standard studio band parts. */
export const STANDARD_PARTS = PARTS

export type Part = (typeof PARTS)[number]

/** Open role identifier for multi-genre arrangements (e.g. `'rhythm-guitar'`, `'horns'`). */
export type RoleId = string

/** A step is a sixteenth note, and a bar has four beats. */
export const STEPS_PER_BAR = 16

/** Optional expressive performance articulation for a note. */
export type NoteArticulation = 'normal' | 'staccato' | 'tenuto' | 'accent'

/** A note that starts or ends. This is all that an instrument is told. */
export type Midi =
  | {
      kind: 'on'
      part: Part
      /** When, in seconds on the clock of the audio context */
      at: number
      /** MIDI note number. 60 is middle C */
      note: number
      /** 1 to 127, as in MIDI (or normalized 0..1) */
      loudness: number
      /** True when overlapping smoothly from the previous note for fingered glide. */
      legato?: boolean | undefined
    }
  | { kind: 'off'; part: Part; at: number; note: number }

export interface ClipNote {
  /** Where it starts, in steps from the start of the clip */
  step: number
  /** How long it is held, in steps */
  length: number
  /** MIDI note number. 60 is middle C */
  note: number
  /** 1 to 127, as in MIDI (or normalized 0..1) */
  loudness: number
  /** When true, holds slightly past the next note's onset for fingered legato glide. */
  legato?: boolean | undefined
  /** Optional gate/loudness articulation shaping. */
  articulation?: NoteArticulation | undefined
  /** Optional MIDI 2.0 per-note pitch bend offset in semitones. */
  pitchBend?: number | undefined
  /** Optional MIDI 2.0 per-note expression level (`0..1`). */
  expression?: number | undefined
  /** Optional MIDI 2.0 per-note sustain hold flag. */
  sustain?: boolean | undefined
}

/** The notes of one part for some bars. */
export interface Clip {
  part: Part
  bars: number
  notes: ClipNote[]
  /** Optional meter specification for non-4/4 clips (defaults to `METER_4_4`). */
  meter?: MeterSpec | undefined
}
