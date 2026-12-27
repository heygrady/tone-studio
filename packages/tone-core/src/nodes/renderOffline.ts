import { getContext, getDestination, OfflineContext, setContext } from 'tone'
import { setAudible } from '../playback/soundBoard.js'

type Destination = ReturnType<typeof getDestination>
type Dispose = (() => void) | undefined

/** What happens at which second. */
export type RenderEvents = ReadonlyArray<
  readonly [time: number, action: () => void]
>

export interface RenderChannelsOptions {
  /** How many channels to record, up to 32. Default 2: left and right. */
  channels?: number | undefined
  events?: RenderEvents | undefined
  sampleRate?: number | undefined
}

/**
 * Play sounds without speakers and return the samples of every channel, faster
 * than real time.
 *
 * `build` makes the nodes, connects them to the given destination, and may
 * return a function that disposes them. It may take its time, for example until
 * a reverb is ready. Each event runs at its time in seconds.
 */
export async function renderChannels(
  seconds: number,
  build: (destination: Destination) => Dispose | Promise<Dispose>,
  { channels = 2, events = [], sampleRate = 44_100 }: RenderChannelsOptions = {}
): Promise<Float32Array[]> {
  // `Tone.Offline` puts the live context back before events run. Keep this one
  // until the end, so that everything reads the same clock.
  const live = getContext()
  const offline = new OfflineContext(channels, seconds, sampleRate)
  setContext(offline)
  let dispose: Dispose
  try {
    dispose = await build(getDestination())
    setAudible(true)
    for (const [time, action] of events) {
      offline.transport.schedule(action, time)
    }
    offline.transport.start(0)
    const buffer = await offline.render()
    // A copy: in Node this is memory of the audio engine, which uses it again
    // as soon as the buffer is garbage.
    return Array.from({ length: channels }, (_, i) =>
      buffer.getChannelData(i).slice()
    )
  } finally {
    setAudible(false)
    dispose?.()
    setContext(live)
  }
}

/** `renderChannels` for one channel. Enough to hear levels, times and pitches. */
export async function renderOffline(
  seconds: number,
  build: (destination: Destination) => Dispose,
  events: RenderEvents,
  sampleRate?: number
): Promise<Float32Array> {
  const [samples] = await renderChannels(seconds, build, {
    channels: 1,
    events,
    sampleRate,
  })
  return samples ?? new Float32Array()
}
