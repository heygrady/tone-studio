import { clampMidiNote } from '@heygrady/tone-midi'
import type { Component } from 'solid-js'
import { createTransformer } from '../hooks.js'

export interface InvertProps {
  /** MIDI note as inversion axis (default: 60 = middle C) */
  axis?: number
}

/**
 * Pitch transformer that mirrors pitches around an axis note.
 * Formula: `2 * axis - pitch`. Uses `clampMidiNote()` for bounds safety.
 * String pitches (e.g., "C4") are passed through unchanged.
 *
 * Priority: 20 (pre-processing band)
 */
export const Invert: Component<InvertProps> = (props) => {
  createTransformer(
    (events) => {
      const axis = props.axis ?? 60
      return events.map((e) => ({
        ...e,
        pitch:
          typeof e.pitch === 'number'
            ? clampMidiNote(2 * axis - e.pitch)
            : e.pitch,
      }))
    },
    { priority: 20 }
  )
  return null
}
