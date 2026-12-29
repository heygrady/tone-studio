import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { Clip } from '@heygrady/tone-midi'
import type { JSX } from '@solidjs/web'
import { onCleanup, untrack } from 'solid-js'
import { useClock } from './Clock.js'
import type { Playable } from './createPatchBay.js'
import { createSequencer, type SequencerOptions } from './createSequencer.js'

export interface SequencerProps extends SequencerOptions {
  /** The music. A change is heard at the next step */
  clips: readonly Clip[]
  /** Where the notes go: a patch bay. It keeps the one it was mounted with */
  to: Playable
}

/** Reads every note, so that a change to one of them in a store is noticed. */
const copy = (clips: readonly Clip[]) =>
  clips.map((clip): Clip => ({
    ...clip,
    notes: clip.notes.map((note) => ({ ...note })),
  }))

/** Plays clips while the clock around it runs. */
export function Sequencer(props: SequencerProps): JSX.Element {
  const sequencer = createSequencer(
    untrack(() => props.to),
    useClock()
  )
  onCleanup(() => sequencer.dispose())
  createAudioEffect(
    () => ({
      clips: copy(props.clips),
      loop: props.loop,
      from: props.from,
      backbeatDelayMs: props.backbeatDelayMs,
      chordStrumMs: props.chordStrumMs,
      meter: props.meter,
    }),
    ({ clips, ...options }) => sequencer.load(clips, options)
  )
  return null
}
