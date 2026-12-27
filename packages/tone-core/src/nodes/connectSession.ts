import type { AudioSession } from '../playback/AudioSession.js'
import { watchAudio } from './watchAudio.js'

/**
 * Join an `AudioSession` to Tone.js. Call it once the sounds are built, before
 * audio runs. The session then starts audio and knows when it can be heard.
 *
 * Returns the function that takes them apart.
 */
export function connectSession(session: AudioSession): () => void {
  const audio = watchAudio((running) => session.setRunning(running))
  session.attach(audio.start)

  return () => {
    audio.stop()
    session.setRunning(false)
  }
}
