import { type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Session } from '@heygrady/tone-session'
import { type Accessor, createEffect, createSignal } from 'solid-js'
import { getContext, immediate } from 'tone'
import { eachFrame } from './eachFrame.js'

const NONE: ReadonlySet<number> = new Set()

/** The notes of the clips that can be heard now. */
export function useClipNotes(
  session: Accessor<Session>,
  part: Accessor<Part>,
  playing: Accessor<boolean>
): Accessor<ReadonlySet<number>> {
  const [sounding, setSounding] = createSignal(NONE)

  createEffect(
    () => {
      let start = 0
      const notes = session()
        .clips.filter((clip) => clip.part === part())
        .flatMap((clip) => {
          const from = start
          start += clip.bars * STEPS_PER_BAR
          return clip.notes.map(({ note, step, length }) => ({
            note,
            from: from + step,
            to: from + step + length,
          }))
        })
      return { notes, round: start, playing: playing() }
    },
    ({ notes, round, playing }) => {
      if (!playing) return
      const { transport } = getContext()
      const stop = eachFrame(() => {
        const beats = transport.getTicksAtTime(immediate()) / transport.PPQ
        const step = (beats * 4) % round
        const now = notes.filter(({ from, to }) => step >= from && step < to)
        setSounding((before) =>
          before.size === now.length &&
          now.every(({ note }) => before.has(note))
            ? before
            : new Set(now.map(({ note }) => note))
        )
      })
      return () => {
        stop()
        setSounding(NONE)
      }
    }
  )
  return sounding
}
