import { getContext, getDestination, OfflineContext, setContext } from 'tone'
import { setAudible } from '../playback/soundBoard.js'

/**
 * Play sounds without speakers and return the samples, faster than real time.
 *
 * `build` makes the nodes, connects them to the given destination, and may
 * return a function that disposes them. Each event runs at its time in seconds.
 */
export async function renderOffline(
  seconds: number,
  build: (
    destination: ReturnType<typeof getDestination>
  ) => (() => void) | undefined,
  events: ReadonlyArray<readonly [time: number, action: () => void]>,
  sampleRate = 44_100
): Promise<Float32Array> {
  // `Tone.Offline` puts the live context back before events run. Keep this one
  // until the end, so that everything reads the same clock.
  const live = getContext()
  const offline = new OfflineContext(1, seconds, sampleRate)
  setContext(offline)
  let dispose: (() => void) | undefined
  try {
    dispose = build(getDestination())
    setAudible(true)
    for (const [time, action] of events) {
      offline.transport.schedule(action, time)
    }
    offline.transport.start(0)
    const buffer = await offline.render()
    return buffer.getChannelData(0)
  } finally {
    setAudible(false)
    dispose?.()
    setContext(live)
  }
}
