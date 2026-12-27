import type { Part } from '@heygrady/tone-midi'
import { type Accessor, createSignal } from 'solid-js'
import { immediate } from 'tone'
import type { Playable } from './createPatchBay.js'

export interface Keyboard {
  /** Does nothing for a key that is down already. */
  press: (note: number, loudness?: number, at?: number) => void
  release: (note: number, at?: number) => void
  releaseAll: (at?: number) => void
  /** The notes that are down now */
  held: Accessor<ReadonlySet<number>>
}

/**
 * Sends the same MIDI as the sequencer, from keys that a person presses. Notes
 * go out at once: they do not wait for the time that Tone.js plans ahead.
 *
 * @param to - Where the notes go: a patch bay
 * @param part - The part it plays. Read at every key
 */
export function createKeyboard(to: Playable, part: Accessor<Part>): Keyboard {
  // A key ends the note where it began it, also when the part has changed.
  const down = new Map<number, Part>()
  const [held, setHeld] = createSignal<ReadonlySet<number>>(new Set())

  const release = (note: number, at = immediate()) => {
    const played = down.get(note)
    if (played === undefined) return
    down.delete(note)
    setHeld(new Set(down.keys()))
    to.play({ kind: 'off', part: played, at, note })
  }

  return {
    press(note, loudness = 100, at = immediate()) {
      if (down.has(note)) return
      const playing = part()
      down.set(note, playing)
      setHeld(new Set(down.keys()))
      to.play({ kind: 'on', part: playing, at, note, loudness })
    },
    release,
    releaseAll(at) {
      for (const note of down.keys()) release(note, at)
    },
    held,
  }
}
