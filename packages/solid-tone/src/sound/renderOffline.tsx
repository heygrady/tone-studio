import { renderOffline as renderNodesOffline } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { children, createEffect, createRoot, flush } from 'solid-js'
import { AudioContext } from '../context/AudioContext.js'

/**
 * Mount components without speakers and return the samples they produce, faster
 * than real time. Each event runs at its time in seconds.
 */
export function renderOffline(
  seconds: number,
  component: () => JSX.Element,
  events: ReadonlyArray<readonly [time: number, action: () => void]>,
  sampleRate?: number
): Promise<Float32Array> {
  return renderNodesOffline(
    seconds,
    (destination) => {
      const dispose = createRoot((disposeRoot) => {
        const sounds = children(() => (
          <AudioContext value={destination}>{component()}</AudioContext>
        ))
        // Nothing draws the components here, so this is what mounts them.
        createEffect(sounds, () => {})
        return disposeRoot
      })
      flush()
      return dispose
    },
    // Signals must change at the time of the event, and not a moment later.
    events.map(([time, action]) => [
      time,
      () => {
        action()
        flush()
      },
    ]),
    sampleRate
  )
}
