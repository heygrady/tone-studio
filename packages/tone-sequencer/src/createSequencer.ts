import {
  type Clip,
  type ClipNote,
  type MeterSpec,
  type Part,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import type { ClockControl, Step } from './createClock.js'
import type { Playable } from './createPatchBay.js'

export interface SequencerOptions {
  /** Start again at the end. Default true */
  loop?: boolean | undefined
  /** The bar in which the clips begin. Default 0 */
  from?: number | undefined
  /** Optional laid-back snare/clap backbeat delay on beats 2 & 4, in ms. Default 0. */
  backbeatDelayMs?: number | undefined
  /** Optional ascending micro-strum roll between simultaneous chord tones, in ms. Default 0. */
  chordStrumMs?: number | undefined
  /** Optional meter specification (defaults to clip meter or `METER_4_4`). */
  meter?: MeterSpec | undefined
}

export interface SequencerControl {
  /**
   * What to play from the next step on. Clips of the same part play one after
   * the other, and the parts play together. What sounds already goes on.
   */
  load: (clips: readonly Clip[], options?: SequencerOptions) => void
  dispose: () => void
}

interface PlannedNote extends ClipNote {
  part: Part
}

interface SoundingNote {
  part: Part
  note: number
  /** When it started, in seconds */
  at: number
  /** The step it ends at, counted like the steps of the clock */
  end: number
}

/** Puts the clips of each part one after the other, and sorts them by step. */
function lineUp(clips: readonly Clip[], defaultStepsPerBar = STEPS_PER_BAR) {
  const partSteps = new Map<Part, number>()
  const steps = new Map<number, PlannedNote[]>()
  for (const { part, bars: count, notes, meter } of clips) {
    const clipStepsPerBar = meter?.stepsPerBar ?? defaultStepsPerBar
    const start = partSteps.get(part) ?? 0
    partSteps.set(part, start + count * clipStepsPerBar)
    for (const note of notes) {
      const step = start + note.step
      const list = steps.get(Math.floor(step))
      const planned = { ...note, part, step }
      if (list) list.push(planned)
      else steps.set(Math.floor(step), [planned])
    }
  }
  return { steps, length: Math.max(0, ...partSteps.values()) }
}

/**
 * Plays clips by a clock: sends each note when it starts and when it ends.
 *
 * It sends what the clock reports and never more. So a change to the clips is
 * heard at the next step, and nothing has to be taken back.
 */
export function createSequencer(
  to: Playable,
  clock: ClockControl
): SequencerControl {
  const sounding = new Set<SoundingNote>()
  let { steps, length } = lineUp([])
  let looping = true
  let first = 0
  let backbeatDelaySec = 0
  let chordStrumSec = 0

  const end = (note: SoundingNote, at: number) => {
    if (!sounding.has(note)) return
    sounding.delete(note)
    // A note may have been sent that is still to come.
    const last = Math.max(at, note.at)
    to.play({ kind: 'off', part: note.part, at: last, note: note.note })
  }
  const endAll = (at: number) => {
    for (const note of sounding) end(note, at)
  }

  const onStep = ({ index, at, length: seconds, late }: Step) => {
    const position = index - first
    const over = position >= length && !looping
    if (length === 0 || over) return endAll(at)

    const changes: Array<{ when: number; run: (at: number) => void }> = []
    /** `when` is a step, with fractions. What is after this one has to wait. */
    const change = (when: number, run: (at: number) => void) => {
      if (when < index + 1) changes.push({ when: Math.max(when, index), run })
    }

    // Ends first: a note that is played again has to end before it starts.
    for (const note of sounding) change(note.end, (time) => end(note, time))
    const place = position % length
    const starting = late || position < 0 ? [] : (steps.get(place) ?? [])
    // Precompute ascending micro-strum order for simultaneous chord tones.
    const chordStrumOrder = new Map<PlannedNote, number>()
    if (chordStrumSec > 0) {
      const chordGroups = new Map<number, PlannedNote[]>()
      for (const note of starting) {
        if (note.part !== 'chords') continue
        const group = chordGroups.get(note.step)
        if (group) group.push(note)
        else chordGroups.set(note.step, [note])
      }
      for (const group of chordGroups.values()) {
        if (group.length < 2) continue
        const ordered = group.toSorted((a, b) => a.note - b.note)
        for (let i = 0; i < ordered.length; i++) {
          const item = ordered[i]
          if (item !== undefined) chordStrumOrder.set(item, i)
        }
      }
    }
    for (const planned of starting) {
      const {
        part,
        note,
        loudness,
        step,
        length: held,
        legato,
        articulation,
      } = planned
      const when = index + (step - place)
      const roundEnd = looping ? index - place + length : Infinity
      const gateScale =
        articulation === 'staccato'
          ? 0.45
          : articulation === 'tenuto'
            ? 0.98
            : 1
      const shapedLoudness =
        articulation === 'accent'
          ? loudness > 1
            ? Math.min(127, Math.round(loudness + 19))
            : Math.min(1, loudness + 0.15)
          : loudness
      // Fingered legato extends gate slightly past the next onset (~18ms)
      // so mono synths glide pitch without retriggering their envelopes.
      const legatoOverlapSteps =
        legato === true
          ? seconds > 0
            ? Math.min(0.35, 0.018 / seconds)
            : 0.15
          : 0
      // Subtle laid-back backbeat pocket on beats 2 & 4 snare (38) / clap (39).
      const isBackbeatSnare =
        backbeatDelaySec > 0 &&
        part === 'drums' &&
        (note === 38 || note === 39) &&
        place % 8 === 4
      const backbeatOffsetSteps =
        isBackbeatSnare && seconds > 0
          ? Math.min(0.25, backbeatDelaySec / seconds)
          : 0
      const strumIndex = chordStrumOrder.get(planned) ?? 0
      const strumOffsetSec = Math.min(0.024, strumIndex * chordStrumSec)
      const strumOffsetSteps =
        strumOffsetSec > 0 && seconds > 0
          ? Math.min(3, strumOffsetSec / seconds)
          : 0
      const whenShifted = when + backbeatOffsetSteps + strumOffsetSteps
      const playing = {
        part,
        note,
        at: 0,
        end: Math.min(
          whenShifted + held * gateScale + legatoOverlapSteps,
          roundEnd
        ),
      }
      change(whenShifted, (time) => {
        for (const stale of sounding) {
          if (stale.part === part && stale.note === note) {
            end(stale, Math.max(time, stale.at))
          }
        }
        playing.at = time
        sounding.add(playing)
        to.play({
          kind: 'on',
          part,
          at: time,
          note,
          loudness: shapedLoudness,
          ...(legato === true && { legato: true }),
        })
      })
      change(playing.end, (time) => end(playing, time))
    }

    for (const { when, run } of changes.toSorted((a, b) => a.when - b.when)) {
      run(late ? at : at + (when - index) * seconds)
    }
  }

  const leave = clock.listen({ onStep, onStop: endAll })

  return {
    load(
      clips,
      {
        loop = true,
        from = 0,
        backbeatDelayMs = 0,
        chordStrumMs = 0,
        meter,
      } = {}
    ) {
      const stepsPerBar =
        meter?.stepsPerBar ?? clips[0]?.meter?.stepsPerBar ?? STEPS_PER_BAR
      ;({ steps, length } = lineUp(clips, stepsPerBar))
      looping = loop
      first = from * stepsPerBar
      backbeatDelaySec = Math.max(0, backbeatDelayMs) / 1000
      chordStrumSec = Math.max(0, chordStrumMs) / 1000
    },
    dispose() {
      leave()
      endAll(0)
    },
  }
}
