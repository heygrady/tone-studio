import {
  type RenderChannelsOptions,
  type RenderEvents,
  renderChannels as renderNodes,
} from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { children, createEffect, createRoot, flush } from 'solid-js'
import { AudioContext } from '../context/AudioContext.js'

export interface RenderComponentOptions extends RenderChannelsOptions {
  /**
   * What to wait for after the components have mounted and before they play,
   * such as a reverb that computes its room.
   */
  ready?: (() => Promise<unknown>) | undefined
}

/**
 * Mount components without speakers and return the samples of every channel,
 * faster than real time. Each event runs at its time in seconds.
 */
export function renderChannels(
  seconds: number,
  component: () => JSX.Element,
  { events = [], ready, ...options }: RenderComponentOptions = {}
): Promise<Float32Array[]> {
  return renderNodes(
    seconds,
    async (destination) => {
      const dispose = createRoot((disposeRoot) => {
        const sounds = children(() => (
          <AudioContext value={destination}>{component()}</AudioContext>
        ))
        // Nothing draws the components here, so this is what mounts them.
        createEffect(sounds, () => {})
        return disposeRoot
      })
      flush()
      await ready?.()
      return dispose
    },
    {
      ...options,
      // Signals must change at the time of the event, and not a moment later.
      events: events.map(([time, action]) => [
        time,
        () => {
          action()
          flush()
        },
      ]),
    }
  )
}

/** `renderChannels` for one channel. Enough to hear levels, times and pitches. */
export async function renderOffline(
  seconds: number,
  component: () => JSX.Element,
  events: RenderEvents,
  sampleRate?: number
): Promise<Float32Array> {
  const [samples] = await renderChannels(seconds, component, {
    channels: 1,
    events,
    sampleRate,
  })
  return samples ?? new Float32Array()
}
