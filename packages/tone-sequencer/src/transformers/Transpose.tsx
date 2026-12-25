import { clampMidiNote, transposeNote } from '@heygrady/tone-midi'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface TransposeProps {
  /** Semitones to shift (positive = up, negative = down) */
  semitones: number
}

/**
 * Pitch transformer that shifts all numeric pitches by a semitone offset.
 * String pitches (e.g., "C4") are passed through unchanged.
 *
 * Priority: 10 (pre-processing band)
 */
export const Transpose: Component<TransposeProps> = (props) => {
  createTransformer(
    (events) =>
      events.map((e) => ({
        ...e,
        pitch:
          typeof e.pitch === 'number'
            ? transposeNote(clampMidiNote(e.pitch), props.semitones)
            : e.pitch,
      })),
    { priority: 10 }
  )
  return null
}
