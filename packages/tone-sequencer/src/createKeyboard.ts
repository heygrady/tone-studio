import { watchAudio } from '@heygrady/tone-core/nodes'
import type { Part } from '@heygrady/tone-midi'
import { type Accessor, createSignal, onCleanup } from 'solid-js'
import { immediate } from 'tone'
import type { Playable } from './createPatchBay.js'

export interface Keyboard {
  /** Does nothing for a key that is down already. */
  press: (note: number, loudness?: number) => void
  release: (note: number) => void
  releaseAll: () => void
  /** The notes that are down now */
  held: Accessor<ReadonlySet<number>>
}

/** A key that is down. */
interface Key {
  part: Part
  loudness: number
  /** Whether the instrument knows of it */
  sent: boolean
}

/**
 * Sends the same MIDI as the sequencer, from keys that a person presses. Notes
 * go out at once: they do not wait for the time that Tone.js plans ahead.
 *
 * The browser starts sound a moment after the first key. That key is sent when
 * there is sound, if it is still held. `watchAudio` says why.
 *
 * @param to - Where the notes go: a patch bay
 * @param part - The part it plays. Read at every key
 */
export function createKeyboard(to: Playable, part: Accessor<Part>): Keyboard {
  // A key ends the note where it began it, also when the part has changed.
  const down = new Map<number, Key>()
  const [held, setHeld] = createSignal<ReadonlySet<number>>(new Set())

  const sendWaiting = () => {
    if (!audio.running()) return
    for (const [note, key] of down) {
      if (key.sent) continue
      key.sent = true
      const { part: played, loudness } = key
      to.play({ kind: 'on', part: played, at: immediate(), note, loudness })
    }
  }
  const audio = watchAudio(sendWaiting)

  const release = (note: number) => {
    const key = down.get(note)
    if (key === undefined) return
    down.delete(note)
    setHeld(new Set(down.keys()))
    if (key.sent) {
      to.play({ kind: 'off', part: key.part, at: immediate(), note })
    }
  }
  const releaseAll = () => {
    for (const note of down.keys()) release(note)
  }
  onCleanup(() => {
    audio.stop()
    releaseAll()
  })

  return {
    press(note, loudness = 100) {
      if (down.has(note)) return
      down.set(note, { part: part(), loudness, sent: false })
      setHeld(new Set(down.keys()))
      sendWaiting()
    },
    release,
    releaseAll,
    held,
  }
}
