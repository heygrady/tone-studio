import type { Midi, Part } from '@heygrady/tone-midi'

/** Anything that can be played with MIDI. */
export interface Playable {
  play: (midi: Midi) => void
}

/** Knows which part goes to which instrument, and nothing else. */
export interface PatchBay extends Playable {
  /** Put an instrument on a part. Returns what takes it off again. */
  plug: (part: Part, instrument: Playable) => () => void
}

export function createPatchBay(): PatchBay {
  const instruments = new Map<Part, Playable>()
  const failed = new Set<Playable>()

  return {
    plug(part, instrument) {
      instruments.set(part, instrument)
      return () => {
        if (instruments.get(part) === instrument) instruments.delete(part)
      }
    },

    play(midi) {
      const instrument = instruments.get(midi.part)
      if (instrument === undefined) return
      try {
        instrument.play(midi)
      } catch (error) {
        // One broken instrument must not stop the clock for the others.
        if (failed.has(instrument)) return
        failed.add(instrument)
        console.error(`The instrument for ${midi.part} failed:`, error)
      }
    },
  }
}
