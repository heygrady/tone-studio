import { type Accessor, onSettled } from 'solid-js'
import type { Keyboard } from './createKeyboard.js'

/**
 * Two rows of a computer keyboard as piano keys: A is the lowest note, and W is
 * the black key after it. By position, so it is the same on every layout.
 */
const KEYS = [
  'KeyA',
  'KeyW',
  'KeyS',
  'KeyE',
  'KeyD',
  'KeyF',
  'KeyT',
  'KeyG',
  'KeyY',
  'KeyH',
  'KeyU',
  'KeyJ',
  'KeyK',
  'KeyO',
  'KeyL',
  'KeyP',
  'Semicolon',
]

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(TEXTAREA|SELECT)$/.test(target.tagName) ||
    (target instanceof HTMLInputElement && target.type !== 'range'))

/**
 * Play a keyboard with the keys of the computer, for as long as the calling
 * component lives.
 *
 * @param lowest - The note of the A key
 */
export function useComputerKeys(
  keyboard: Keyboard,
  lowest: Accessor<number>
): void {
  onSettled(() => {
    // What each key started, so that it ends that note after an octave change.
    const playing = new Map<string, number>()
    const stopListening = new AbortController()
    const { signal } = stopListening

    const letGo = () => {
      playing.clear()
      keyboard.releaseAll()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      // While Command is down, macOS does not say when another key comes up.
      if (event.metaKey || event.ctrlKey || event.altKey) return letGo()
      const index = KEYS.indexOf(event.code)
      if (index < 0 || event.repeat || isTyping(event.target)) return
      event.preventDefault()
      const note = lowest() + index
      playing.set(event.code, note)
      keyboard.press(note)
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const note = playing.get(event.code)
      if (note === undefined) return
      playing.delete(event.code)
      keyboard.release(note)
    }

    window.addEventListener('keydown', onKeyDown, { signal })
    window.addEventListener('keyup', onKeyUp, { signal })
    // The window does not hear a key that comes up while it is not in front.
    window.addEventListener('blur', letGo, { signal })
    document.addEventListener('visibilitychange', letGo, { signal })
    return () => {
      stopListening.abort()
      letGo()
    }
  })
}
