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
  const instruments = new Map<Part, Set<Playable>>()
  const failed = new Set<Playable>()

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

    play(midi) {
      const targets = instruments.get(midi.part)
      if (targets === undefined || targets.size === 0) return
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
    },
  }
}
