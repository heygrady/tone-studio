import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { MeterSpec } from '@heygrady/tone-midi'
import type { JSX } from '@solidjs/web'
import {
  createContext,
  createMemo,
  onCleanup,
  untrack,
  useContext,
} from 'solid-js'
import { type ClockControl, createClock } from './createClock.js'
import { useAudioRunning } from './useAudioRunning.js'

export interface ClockProps {
  /** Beats per minute, or what they are in each bar */
  tempo: number | ((bar: number) => number)
  /** Default false. It starts once there is sound */
  playing?: boolean | undefined
  /** The step to start at, whenever it starts (number or getter). Default 0 */
  startAt?: number | (() => number) | undefined
  /** How many seconds ahead it plans. It keeps the one it was mounted with */
  ahead?: number | undefined
  /** Optional meter specification. It keeps the one it was mounted with */
  meter?: MeterSpec | undefined
  children?: JSX.Element
}

const ClockContext = createContext<ClockControl>()

/** The clock around the calling component. */
export const useClock = (): ClockControl => useContext(ClockContext)

/**
 * The one place that sets the tempo, and that starts and stops the time. All that
 * follows it is inside.
 */
export function Clock(props: ClockProps): JSX.Element {
  const clock = createClock({
    tempo: (bar) =>
      untrack(() =>
        typeof props.tempo === 'function' ? props.tempo(bar) : props.tempo
      ),
    ahead: untrack(() => props.ahead),
    meter: untrack(() => props.meter),
  })
  onCleanup(clock.stop)
  const running = useAudioRunning()
  const playing = createMemo(() => running() && (props.playing ?? false))

  createAudioEffect(playing, (on) => {
    if (!on) return
    const startAt = untrack(() =>
      typeof props.startAt === 'function' ? props.startAt() : props.startAt
    )
    clock.start(startAt)
    return clock.stop
  })
  return <ClockContext value={clock}>{props.children}</ClockContext>
}
