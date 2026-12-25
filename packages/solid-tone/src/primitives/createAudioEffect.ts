import { createEffect } from 'solid-js'

/** Run something that touches audio. If it fails, say so and go on. */
function attempt<T>(action: () => T): T | undefined {
  try {
    return action()
  } catch (error) {
    console.error('Audio failed:', error)
    return undefined
  }
}

/**
 * `createEffect` for code that touches audio nodes.
 *
 * When an effect throws, Solid stops every update on the page, unless an
 * `<Errored>` is above it. A setting that Tone.js refuses must not do that, so
 * here an error goes to the console and everything else carries on.
 *
 * @param compute - Reads props and signals. Runs again when one of them changes.
 * @param apply - Changes audio with what `compute` returned. May return a
 * function that undoes it, which runs before the next time and at the end.
 */
export function createAudioEffect<T>(
  compute: () => T,
  apply: (value: T) => (() => void) | void
): void {
  createEffect(compute, (value) => {
    const undo = attempt(() => apply(value))
    return undo && (() => attempt(undo))
  })
}
