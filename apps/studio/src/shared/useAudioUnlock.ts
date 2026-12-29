import { useStartAudio } from '@heygrady/solid-tone/components'
import { onSettled } from 'solid-js'

export interface AudioUnlockOptions {
  /** Called whenever a pointer or key gesture attempts to unlock audio. */
  readonly onUnlock?: (() => void) | undefined
  /** Optional Spacebar play/pause toggle callback. */
  readonly onToggleSpace?: (() => void) | undefined
  /** Ignore Spacebar when focus is inside `<input>` or `<button>`. Default `true`. */
  readonly ignoreInteractiveTargets?: boolean | undefined
}

/**
 * Shared browser audio-context unlock and Spacebar transport shortcut hook
 * used across Studio views (`DjPlayer`, `SoundtrackPlayer`, `Rack`).
 */
export function useAudioUnlock(
  options: AudioUnlockOptions = {}
): () => Promise<void> {
  const startAudio = useStartAudio()

  const unlock = () =>
    startAudio().then(() => {
      options.onUnlock?.()
    })

  onSettled(() => {
    const ask = () => {
      void unlock()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      ask()
      if (
        options.onToggleSpace === undefined ||
        event.code !== 'Space' ||
        event.repeat
      ) {
        return
      }
      if (options.ignoreInteractiveTargets !== false) {
        const target = event.target
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLButtonElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement
        ) {
          return
        }
      }
      event.preventDefault()
      options.onToggleSpace()
    }
    window.addEventListener('pointerdown', ask)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', ask)
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  return unlock
}
