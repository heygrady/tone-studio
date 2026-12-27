/**
 * Every instrument has these four knobs, and they mean the same on all of them.
 * Each goes from 0 to 1.
 */
export const KNOBS = [
  /** Dark to bright. In the middle it is as the profile says */
  'tone',
  /** Short to long notes. In the middle it is as the profile says */
  'decay',
  /** Clean to rough */
  'color',
  /** Narrow to wide */
  'space',
] as const

export type Knob = (typeof KNOBS)[number]
export type Knobs = Record<Knob, number>

/** An instrument as its profile was made, clean and narrow. */
export const PLAIN_KNOBS: Readonly<Knobs> = {
  tone: 0.5,
  decay: 0.5,
  color: 0,
  space: 0,
}
