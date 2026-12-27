import { getContext, start } from 'tone'

export interface AudioWatch {
  /** Start audio. The browser only allows it during a click, key press or touch. */
  start: () => Promise<void>
  /** Whether there is sound now, and it is safe to play. */
  running: () => boolean
  /** Stop reporting. */
  stop: () => void
}

/**
 * Start audio, and report whenever the browser starts or suspends it, for
 * example during a phone call.
 *
 * Signals that are made before audio runs are only stand-ins. Tone.js replaces
 * them when it starts, which has two faults that this works around:
 *
 * - What was planned for a stand-in is not planned the same way for the real
 *   one. A note that starts too early may never end. So this reports a start
 *   only when the real ones are there, a moment after `state` has changed.
 * - It does the same again after every interruption, and keeps the old ones. All
 *   their values add up: louder, higher, brighter. So this lets it happen once.
 */
export function watchAudio(onChange: (running: boolean) => void): AudioWatch {
  const context = getContext()
  const { rawContext } = context
  // Tone.js uses an empty stand-in where there is no Web Audio, as on a server.
  // An offline context needs no permission, and runs from start to end.
  const events =
    'addEventListener' in rawContext && !context.isOffline
      ? rawContext
      : undefined
  let running = context.isOffline || context.state === 'running'

  // Comes after the listener of Tone.js, which is older.
  const report = () => {
    running = context.state === 'running'
    if (running) context.off('statechange')
    onChange(running)
  }
  events?.addEventListener('statechange', report)

  return {
    start: async () => {
      await start()
      // If it was not running before, the event reports it.
      if (running) onChange(true)
    },
    running: () => running,
    stop: () => events?.removeEventListener('statechange', report),
  }
}
