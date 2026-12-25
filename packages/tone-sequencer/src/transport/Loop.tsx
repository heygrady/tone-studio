/**
 * Loop - Interval-Based Callback Scheduler
 *
 * Wraps Tone.Loop to provide declarative interval-based callbacks.
 * Useful for metronomes, click tracks, and clock-synced events.
 *
 * This is a logical component that registers itself in TransportRegistry
 * as a SourceControl (has start/stop methods).
 *
 * @example
 * ```tsx
 * // Metronome click
 * <Loop
 *   id="metronome"
 *   interval="4n"
 *   callback={(time) => {
 *     click.start(time)
 *   }}
 *   autoStart
 * />
 *
 * // Clock-synced visual update
 * <Loop
 *   id="clock"
 *   interval="16n"
 *   callback={(time) => {
 *     setCurrentTime(time)
 *   }}
 * />
 * ```
 */

import { createAudioEffect, useTrackId } from '@heygrady/solid-tone/primitives'
import type { SourceControl } from '@heygrady/tone-core/nodes'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import type { Time } from 'tone/build/esm/core/type/Units.js'
import { TransportRegistry } from './TransportRegistry.js'

export interface LoopProps {
  /** Unique ID for registry */
  id: string
  /** Loop interval (Tone.js time format) */
  interval: Time
  /** Callback function (receives scheduled time) */
  callback: (time: number) => void
  /** Auto-start on mount (default: false) */
  autoStart?: boolean
  /** Track ID for association (optional) */
  trackId?: string
}

/**
 * Loop - Interval-Based Callback Scheduler
 *
 * Wraps Tone.Loop for declarative interval-based callbacks.
 * Registers as SourceControl in TransportRegistry.
 *
 * @example
 * ```tsx
 * <Loop
 *   id="metronome"
 *   interval="4n"
 *   callback={(time) => console.log('Beat!', time)}
 *   autoStart
 * />
 * ```
 */
export function Loop(props: LoopProps): null {
  const trackId = useTrackId()
  const loop = new Tone.Loop()
  onCleanup(() => {
    loop.stop()
    loop.dispose()
  })

  const control: SourceControl = {
    start: (time) => loop.start(time),
    stop: (time) => loop.stop(time),
    dispose: () => loop.dispose(),
    setParam: (param, value) => {
      if (param === 'interval') loop.interval = value
    },
    getParam: (param) =>
      param === 'interval' ? (loop.interval as number) : undefined,
  }
  createAudioEffect(
    () => ({ id: props.id, trackId: props.trackId ?? trackId() }),
    (own) => {
      TransportRegistry.register(own.id, control, own.trackId)
      return () => TransportRegistry.unregister(own.id)
    }
  )
  createAudioEffect(
    () => props.callback,
    (callback) => {
      loop.callback = callback
    }
  )
  createAudioEffect(
    () => props.interval,
    (interval) => {
      loop.interval = interval
    }
  )
  createAudioEffect(
    () => props.autoStart ?? false,
    (autoStart) => {
      if (autoStart) loop.start()
    }
  )

  return null
}
