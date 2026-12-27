import { midiToNoteName, clampMidiNote } from '@heygrady/tone-midi'
import type { Keyboard } from '@heygrady/tone-sequencer'
import type { JSX } from '@solidjs/web'
import { createMemo, For } from 'solid-js'

export interface KeysProps {
  range: readonly [low: number, high: number]
  keyboard: Keyboard
  /** What the clip plays now */
  fromClip: ReadonlySet<number>
  /** The note of the A key of the computer */
  lowest: number
}

const BLACK = new Set([1, 3, 6, 8, 10])
const isBlack = (note: number) => BLACK.has(note % 12)
/** The keys of the computer play this many notes. */
const REACH = 16

/** Keys for a mouse and for fingers. Slide over them to play on. */
export function Keys(props: KeysProps): JSX.Element {
  const notes = createMemo(() => {
    const [low, high] = props.range
    return Array.from({ length: high - low + 1 }, (_, i) => low + i)
  })
  const whites = createMemo(() => notes().filter((note) => !isBlack(note)))
  /** Where a note is, in white keys from the left. */
  const place = (note: number) =>
    whites().filter((white) => white < note).length - (isBlack(note) ? 0.3 : 0)

  const pointers = new Map<number, number>()
  const letGo = ({ pointerId }: PointerEvent) => {
    const note = pointers.get(pointerId)
    pointers.delete(pointerId)
    if (note !== undefined) props.keyboard.release(note)
  }
  const press = (event: PointerEvent) => {
    const key = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-note]')
    const note = key ? Number(key.dataset.note) : undefined
    if (note === pointers.get(event.pointerId)) return
    const before = pointers.get(event.pointerId)
    if (key && note !== undefined) {
      const { top, height } = key.getBoundingClientRect()
      const depth = (event.clientY - top) / height
      pointers.set(event.pointerId, note)
      props.keyboard.press(note, Math.round(70 + depth * 50))
    } else pointers.delete(event.pointerId)
    // After the new note, so that one slides into the other.
    if (before !== undefined) props.keyboard.release(before)
  }

  return (
    <div
      class="keys"
      style={{ '--whites': whites().length }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        press(event)
      }}
      onPointerMove={(event) => {
        if (pointers.has(event.pointerId) || event.buttons) press(event)
      }}
      onLostPointerCapture={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      <For each={notes()}>
        {(note) => (
          <div
            data-note={note}
            aria-label={midiToNoteName(clampMidiNote(note))}
            style={{ '--place': place(note) }}
            class={{
              black: isBlack(note),
              clip: props.fromClip.has(note),
              hand: props.keyboard.held().has(note),
            }}
          />
        )}
      </For>
      <div
        class="reach"
        style={{
          '--place': place(props.lowest),
          '--width':
            place(Math.min(props.lowest + REACH, props.range[1])) -
            place(props.lowest) +
            1,
        }}
      />
    </div>
  )
}
