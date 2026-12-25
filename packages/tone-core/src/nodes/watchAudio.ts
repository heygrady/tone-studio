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
 */
export function watchAudio(onChange: (running: boolean) => void): AudioWatch {
  const context = getContext()
  const { rawContext } = context
  const report = () => onChange(context.state === 'running')
  // Tone.js uses an empty stand-in where there is no Web Audio, as on a server.
  const events = 'addEventListener' in rawContext ? rawContext : undefined
  events?.addEventListener('statechange', report)

  return {
    start: async () => {
      await start()
      onChange(true)
    },
    stop: () => events?.removeEventListener('statechange', report),
  }
}
