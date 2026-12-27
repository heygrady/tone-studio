import {
  type Clip,
  type ClipNote,
  type Part,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { getContext } from 'tone'
import type { Playable } from './createPatchBay.js'

export interface SequencerControl {
  /**
   * What to play from the next step on. Clips of the same part play one after
   * the other, and the parts play together. At the end it starts again, unless
   * `loop` is false.
   */
  load: (clips: readonly Clip[], loop?: boolean) => void
  dispose: () => void
}

interface PlannedNote extends ClipNote {
  part: Part
}

interface SoundingNote {
  part: Part
  note: number
  /** The step it ends at, counted like the steps of the transport */
  end: number
}

/** Puts the clips of each part one after the other. */
function lineUp(clips: readonly Clip[]) {
  const bars = new Map<Part, number>()
  const notes = clips.flatMap((clip): PlannedNote[] => {
    const start = bars.get(clip.part) ?? 0
    bars.set(clip.part, start + clip.bars)
    return clip.notes.map((note) => ({
      ...note,
      part: clip.part,
      step: start * STEPS_PER_BAR + note.step,
    }))
  })
  return { notes, length: Math.max(0, ...bars.values()) * STEPS_PER_BAR }
}

/**
 * Plays clips on the transport: sends each note when it starts and when it ends.
 *
 * It looks a step ahead and never further. So a change to the clips is heard at
 * the next step, and there is nothing planned that would have to be taken back.
 */
export function createSequencer(to: Playable): SequencerControl {
  const { transport } = getContext()
  const ticksPerStep = transport.PPQ / 4
  const sounding = new Set<SoundingNote>()
  const planned = new Set<number>()
  let { notes, length } = lineUp([])
  let looping = true
  let lastStep = -1
  let stopped = false

  const end = (note: SoundingNote, at: number) => {
    sounding.delete(note)
    to.play({ kind: 'off', part: note.part, at, note: note.note })
  }
  const endAll = (at: number) => {
    for (const id of planned) transport.clear(id)
    planned.clear()
    for (const note of sounding) end(note, at)
  }

  const later = (ticks: number, run: (at: number) => void) => {
    const id = transport.scheduleOnce((at) => {
      planned.delete(id)
      run(at)
    }, `${ticks}i`)
    planned.add(id)
  }

  const onStep = (time: number) => {
    // The transport reports a stop before the last ticks that came ahead of it.
    if (stopped) return
    const step = Math.round(transport.getTicksAtTime(time) / ticksPerStep)
    if (step !== lastStep + 1) endAll(time)
    lastStep = step
    if (length === 0 || (step >= length && !looping)) return endAll(time)

    const position = step % length
    const roundEnd = step - position + length
    const changes: Array<{ ticks: number; run: (at: number) => void }> = []
    /** Does nothing for what is after this step. */
    const change = (exact: number, run: (at: number) => void) => {
      const ticks = Math.max(0, Math.round((exact - step) * ticksPerStep))
      if (ticks < ticksPerStep) changes.push({ ticks, run })
    }

    // Ends first: a note that is played again has to end before it starts.
    for (const note of sounding) change(note.end, (at) => end(note, at))
    for (const { part, note, loudness, step: start, length: held } of notes) {
      if (Math.floor(start) !== position) continue
      const exact = step + (start - position)
      const playing = { part, note, end: Math.min(exact + held, roundEnd) }
      change(exact, (at) => {
        sounding.add(playing)
        to.play({ kind: 'on', part, at, note, loudness })
      })
      change(playing.end, (at) => end(playing, at))
    }

    for (const { ticks, run } of changes.toSorted(
      (a, b) => a.ticks - b.ticks
    )) {
      if (ticks === 0) run(time)
      else later(step * ticksPerStep + ticks, run)
    }
  }

  const onStart = () => {
    stopped = false
    lastStep = -1
  }
  const onStop = (time: number) => {
    stopped = true
    endAll(time)
  }
  transport.on('start', onStart)
  transport.on('stop', onStop)
  transport.on('pause', onStop)
  const repeat = transport.scheduleRepeat(onStep, `${ticksPerStep}i`, 0)

  return {
    load(clips, loop = true) {
      ;({ notes, length } = lineUp(clips))
      looping = loop
    },
    dispose() {
      transport.clear(repeat)
      transport.off('start', onStart)
      transport.off('stop', onStop)
      transport.off('pause', onStop)
      endAll(getContext().now())
    },
  }
}
