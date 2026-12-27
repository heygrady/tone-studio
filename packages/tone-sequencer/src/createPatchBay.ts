import type { Midi, Part } from '@heygrady/tone-midi'
import { getContext } from 'tone'

/** Anything that can be played with MIDI. */
export interface Playable {
  play: (midi: Midi) => void
}

/** Knows which part goes to which instrument, and nothing else. */
export interface PatchBay extends Playable {
  /** Put an instrument on a part. Returns what takes it off again. */
  plug: (part: Part, instrument: Playable) => () => void
  /** Subscribe to every MIDI event passing through the patchbay (read-only). */
  tap: (listener: (midi: Midi) => void) => () => void
  /** Send `off` for every currently sounding note across all parts. */
  allNotesOff: (at?: number) => void
}

export function createPatchBay(): PatchBay {
  const instruments = new Map<Part, Set<Playable>>()
  const taps = new Set<(midi: Midi) => void>()
  const failed = new Set<Playable | ((midi: Midi) => void)>()
  const activeNotes = new Map<Part, Set<number>>()

  const dispatch = (midi: Midi) => {
    if (midi.kind === 'on') {
      let notes = activeNotes.get(midi.part)
      if (notes === undefined) {
        notes = new Set<number>()
        activeNotes.set(midi.part, notes)
      }
      notes.add(midi.note)
    } else {
      const notes = activeNotes.get(midi.part)
      if (notes !== undefined) {
        notes.delete(midi.note)
        if (notes.size === 0) activeNotes.delete(midi.part)
      }
    }

    const targets = instruments.get(midi.part)
    if (targets !== undefined && targets.size > 0) {
      for (const instrument of targets) {
        try {
          instrument.play(midi)
        } catch (error) {
          // One broken instrument must not stop siblings or the clock.
          if (failed.has(instrument)) continue
          failed.add(instrument)
          console.error(`The instrument for ${midi.part} failed:`, error)
        }
      }
    }

    for (const listener of taps) {
      try {
        listener(midi)
      } catch (error) {
        if (failed.has(listener)) continue
        failed.add(listener)
        console.error('A patchbay tap listener failed:', error)
      }
    }
  }

  return {
    plug(part, instrument) {
      let targets = instruments.get(part)
      if (targets === undefined) {
        targets = new Set<Playable>()
        instruments.set(part, targets)
      }
      targets.add(instrument)
      return () => {
        const current = instruments.get(part)
        if (current === undefined) return
        current.delete(instrument)
        if (current.size === 0) instruments.delete(part)
      }
    },

    tap(listener) {
      taps.add(listener)
      return () => {
        taps.delete(listener)
      }
    },

    allNotesOff(at) {
      const when = at ?? getContext().now()
      const snapshot = [...activeNotes.entries()].map(
        ([part, notes]) => [part, [...notes]] as const
      )
      for (const [part, notes] of snapshot) {
        for (const note of notes) {
          dispatch({ kind: 'off', part, at: when, note })
        }
      }
    },

    play: dispatch,
  }
}
