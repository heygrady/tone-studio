import { InstrumentRegistry, useTrackId } from '@heygrady/solid-tone/primitives'
import { bbsStringToStep } from '@heygrady/tone-math'
import { untrack } from 'solid-js'
import { getContext } from 'tone'
import type { NoteEvent } from './primitives/types.js'
import { _cascade } from './profiling/cascadeProfiler.js'

interface StepFrame {
  /** Transport event IDs (from transport.schedule()) */
  ids: number[]
  /** The BBS time this frame represents, e.g. "4:2:3" */
  time: string
  /** The window key these events belong to */
  windowKey: string
}

export const useTrack = () => {
  const trackId = useTrackId()

  // Track scheduled event IDs so we can cancel them on stop/restart
  const scheduledIds = new Set<number>()

  /** Events indexed by integer step position (bar * 16 + beat * 4 + sixteenth) */
  const stepFrameIndex = new Map<number, StepFrame>()

  /** Reverse index: window key -> set of step indices belonging to that window */
  const windowFrameIndex = new Map<string, Set<number>>()

  /**
   * Cancel all note events previously scheduled on the transport.
   * Called by the Sequencer before re-priming to prevent duplicate playback.
   */
  const clearScheduledEvents = () => {
    if (scheduledIds.size === 0) return
    const transport = getContext().transport
    for (const id of scheduledIds) {
      transport.clear(id)
    }
    scheduledIds.clear()
    stepFrameIndex.clear()
    windowFrameIndex.clear()
  }

  const clearScheduledEventsForWindow = (windowKey: string) => {
    const steps = windowFrameIndex.get(windowKey)
    if (!steps) return
    const transport = getContext().transport
    for (const step of steps) {
      const frame = stepFrameIndex.get(step)
      if (frame) {
        for (const id of frame.ids) {
          transport.clear(id)
          scheduledIds.delete(id)
        }
        stepFrameIndex.delete(step)
      }
    }
    windowFrameIndex.delete(windowKey)
  }

  const scheduleEvents = (events: NoteEvent[], windowKey?: string) => {
    // Schedules for the instruments that are there now
    const id = untrack(trackId)
    if (!id) {
      console.warn(
        `[tone-sequencer:schedule] events dropped — no trackId (${events.length} events)`
      )
      return
    }

    // InstrumentRegistry.getForTrack returns Map<string, InstrumentControl>
    const instrumentsMap = untrack(() => InstrumentRegistry.getForTrack(id))
    if (!instrumentsMap || instrumentsMap.size === 0) {
      console.warn(
        `[tone-sequencer:schedule] events dropped — no instruments for track=${id} (${events.length} events)`
      )
      return
    }

    const instruments = Array.from(instrumentsMap.values())

    // Schedule each event
    // We assume event.time is a Transport time (string or number)
    const transport = getContext().transport

    const t0Sched = performance.now()
    events.forEach((event) => {
      const eventId = transport.schedule((time) => {
        instruments.forEach((inst) => {
          inst.triggerAttackRelease(
            event.pitch,
            event.duration as string | number,
            time,
            event.velocity
          )
        })
      }, event.time)
      scheduledIds.add(eventId)

      // Populate step frame and window frame indexes
      if (windowKey) {
        const step = bbsStringToStep(event.time as string)

        let frame = stepFrameIndex.get(step)
        if (!frame) {
          frame = { ids: [], time: event.time as string, windowKey }
          stepFrameIndex.set(step, frame)
        } else {
          // Known gap: when two clips share a step, the frame keeps only the
          // window key of the first, so clearEventsAfterStep leaves the step in
          // the second window's index. Most steps have notes from one clip.
        }
        frame.ids.push(eventId)

        let windowSteps = windowFrameIndex.get(windowKey)
        if (!windowSteps) {
          windowSteps = new Set()
          windowFrameIndex.set(windowKey, windowSteps)
        }
        windowSteps.add(step)
      }
    })
    const schedDt = performance.now() - t0Sched
    _cascade.schedTime += schedDt
    _cascade.schedCount++
  }

  /** Clear all events at or after the given step position */
  const clearEventsAfterStep = (cutoverStep: number) => {
    const transport = getContext().transport
    for (const [step, frame] of stepFrameIndex) {
      if (step >= cutoverStep) {
        for (const id of frame.ids) {
          transport.clear(id)
          scheduledIds.delete(id)
        }
        stepFrameIndex.delete(step)
        // Clean up window reverse index; prune empty Sets to avoid accumulation
        const windowSteps = windowFrameIndex.get(frame.windowKey)
        if (windowSteps) {
          windowSteps.delete(step)
          if (windowSteps.size === 0) {
            windowFrameIndex.delete(frame.windowKey)
          }
        }
      }
    }
  }

  return {
    trackId,
    scheduleEvents,
    clearScheduledEvents,
    clearScheduledEventsForWindow,
    /** Alias used by Sequencer's QuickLRU onEviction */
    clearEventsForWindow: clearScheduledEventsForWindow,
    /** Clear all events at or after the given step */
    clearEventsAfterStep,
  }
}
