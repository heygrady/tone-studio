import { getContext, start } from 'tone'

export interface AudioWatch {
  /** Start audio. The browser only allows it during a click, key press or touch. */
  start: () => Promise<void>
  /** Stop reporting. */
  stop: () => void
}

/**
 * Start audio, and report whenever the browser starts or suspends it, for
 * example during a phone call.
 *
 * Signals that are made before audio runs are only stand-ins, which Tone.js
 * replaces when it starts. This works around two faults in that:
 *
 * - Tone.js does it again after every interruption, and keeps the old ones. All
 *   their values add up: higher, brighter, louder. So this lets it happen once.
 * - What was planned for a stand-in is not planned the same way for the real
 *   one. A browser may say that audio runs before they are replaced, so this
 *   reports a start only after that.
 */
export function watchAudio(onChange: (running: boolean) => void): AudioWatch {
  const context = getContext()
  const { rawContext } = context
  // Tone.js uses an empty stand-in where there is no Web Audio, as on a server.
  const events = 'addEventListener' in rawContext ? rawContext : undefined
  let running =
    events === undefined || context.isOffline || context.state === 'running'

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
    stop: () => events?.removeEventListener('statechange', report),
  }
}
