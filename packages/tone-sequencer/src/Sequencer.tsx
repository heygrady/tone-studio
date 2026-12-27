import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { Clip } from '@heygrady/tone-midi'
import type { JSX } from '@solidjs/web'
import { onCleanup, untrack } from 'solid-js'
import type { Playable } from './createPatchBay.js'
import { createSequencer } from './createSequencer.js'

export interface SequencerProps {
  /** The music. A change is heard at the next step */
  clips: readonly Clip[]
  /** Where the notes go: a patch bay. It keeps the one it was mounted with */
  to: Playable
  /** Start again at the end. Default true */
  loop?: boolean | undefined
}

/** Reads every note, so that a change to one of them in a store is noticed. */
const copy = (clips: readonly Clip[]) =>
  clips.map((clip): Clip => ({
    ...clip,
    notes: clip.notes.map((note) => ({ ...note })),
  }))

/** Plays clips while the clock runs. */
export function Sequencer(props: SequencerProps): JSX.Element {
  const sequencer = createSequencer(untrack(() => props.to))
  onCleanup(() => sequencer.dispose())
  createAudioEffect(
    () => ({ clips: copy(props.clips), loop: props.loop }),
    ({ clips, loop }) => sequencer.load(clips, loop)
  )
  return null
}
