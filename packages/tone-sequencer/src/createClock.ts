import { METER_4_4, type MeterSpec } from '@heygrady/tone-midi'
import { getContext } from 'tone'

/** A sixteenth note, just before it is due. */
export interface Step {
  /** Counted from the start of the music */
  index: number
  /** When it sounds, in seconds on the clock of the audio context */
  at: number
  /** How long it lasts, in seconds */
  length: number
  /**
   * Its time is past, because something kept the page busy for too long. No note
   * may start now, and `at` is the present
   */
  late: boolean
}

export interface ClockListener {
  onStep?: ((step: Step) => void) | undefined
  /** The clock has stopped, or has left out what nobody could hear. */
  onStop?: ((at: number) => void) | undefined
}

export interface ClockControl {
  /** Returns what takes the listener off again. */
  listen: (listener: ClockListener) => () => void
  /** @param step - Where to start. Default: at the beginning */
  start: (step?: number) => void
  stop: () => void
  /** Jump the playback position to `step`, ending currently sounding notes. */
  seek: (step: number) => void
  /** Which step is heard now, with fractions. Undefined while it stands still */
  position: () => number | undefined
}

export interface ClockOptions {
  /** Beats per minute in each bar. Read again at every step */
  tempo: (bar: number) => number
  /**
   * How many seconds before its time a step is reported. As long as the page is
   * never busy for longer, all is on time. Default: as much as Tone.js, 0.1
   */
  ahead?: number | undefined
  /** Optional meter specification (defaults to `METER_4_4`). */
  meter?: MeterSpec | undefined
}

/** Seconds until the first step, so that it is not late. */
const RUN_UP = 0.05
/** What an offline context can see ahead of itself: more than one block. */
const SHORTEST_AHEAD = 0.01

/**
 * Counts the steps of the music, by the clock of the audio context.
 *
 * It does not use the transport of Tone.js, which looks only as far ahead as
 * `lookAhead`. A game wants that short, so that its sounds come at once, and
 * music wants it long, so that a slow picture does not make it stumble.
 */
export function createClock({
  tempo,
  ahead,
  meter = METER_4_4,
}: ClockOptions): ClockControl {
  const context = getContext()
  const listeners = new Set<ClockListener>()
  const stepsPerBar = meter.stepsPerBar
  const stepsPerBeat = meter.stepsPerBar / meter.beatsPerBar
  const present = () =>
    context.isOffline ? context.now() : context.immediate()
  const lead = Math.max(ahead ?? context.lookAhead, SHORTEST_AHEAD)
  let next: { index: number; at: number } | undefined
  let startAt = 0
  /** The steps that were reported last, the newest at the end */
  let recent: Step[] = []
  let running = false

  const stopAll = () => {
    recent = []
    for (const { onStop } of listeners) onStop?.(present())
  }

  const run = () => {
    const now = present()
    if (next === undefined) {
      next = { index: startAt, at: now + (context.isOffline ? 0 : RUN_UP) }
    }
    while (running && next !== undefined && next.at < now + lead) {
      const { index, at }: { index: number; at: number } = next
      const bar = Math.floor(index / stepsPerBar)
      const length = 60 / tempo(bar) / stepsPerBeat
      next = { index: index + 1, at: at + length }

      if (at < now - length * stepsPerBar) {
        // The page was asleep. Fast-forward algebraically in O(1) instead of
        // iterating one 16th note at a time across minutes/hours of silence.
        if (recent.length > 0) stopAll()
        const skip = Math.max(1, Math.floor((now - at) / length))
        next = { index: index + skip, at: at + skip * length }
        continue
      }
      const late = at < now
      const step = { index, at: late ? now : at, length, late }
      while (recent.length > 0) {
        const head = recent[0]
        if (head !== undefined && head.at + head.length <= now) recent.shift()
        else break
      }
      recent.push(step)
      for (const { onStep } of listeners) onStep?.(step)
    }
  }

  return {
    listen(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    start(step = 0) {
      if (running) return
      running = true
      startAt = step
      next = undefined
      // The first step waits for a tick, so that all who follow are ready.
      context.on('tick', run)
    },
    stop() {
      if (!running) return
      running = false
      next = undefined
      context.off('tick', run)
      stopAll()
    },
    seek(step) {
      const target = Math.max(0, Math.floor(step))
      startAt = target
      if (!running) return
      stopAll()
      next = {
        index: target,
        at: present() + (context.isOffline ? 0 : RUN_UP),
      }
    },
    position() {
      const now = present()
      const step = recent.findLast(({ at }) => at <= now)
      return step && step.index + Math.min(1, (now - step.at) / step.length)
    },
  }
}
