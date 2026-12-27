/**
 * What the boxes of the studio pass to each other. Plain data, so that an app,
 * an agent and a game can all read and write it. `docs/studio.md` has the boxes.
 */

/** The parts of a piece. Each is played by one instrument. */
export const PARTS = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'effects',
] as const

export type Part = (typeof PARTS)[number]

/** A step is a sixteenth note, and a bar has four beats. */
export const STEPS_PER_BAR = 16

/** A note that starts or ends. This is all that an instrument is told. */
export type Midi =
  | {
      kind: 'on'
      part: Part
      /** When, in seconds on the clock of the audio context */
      at: number
      /** MIDI note number. 60 is middle C */
      note: number
      /** 1 to 127, as in MIDI */
      loudness: number
    }
  | { kind: 'off'; part: Part; at: number; note: number }

export interface ClipNote {
  /** Where it starts, in steps from the start of the clip */
  step: number
  /** How long it is held, in steps */
  length: number
  /** MIDI note number. 60 is middle C */
  note: number
  /** 1 to 127, as in MIDI */
  loudness: number
}

/** The notes of one part for some bars. */
export interface Clip {
  part: Part
  bars: number
  notes: ClipNote[]
}
