import { watchAudio } from '@heygrady/tone-core/nodes'
import { type Accessor, createSignal, onCleanup } from 'solid-js'

/**
 * Whether there is sound now. A note that is sent before may never end:
 * `watchAudio` says why.
 */
export function useAudioRunning(): Accessor<boolean> {
  const audio = watchAudio((now) => setRunning(now))
  const [running, setRunning] = createSignal(audio.running())
  onCleanup(audio.stop)
  return running
}
