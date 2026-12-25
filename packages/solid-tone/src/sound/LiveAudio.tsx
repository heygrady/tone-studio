import type { AudioSession } from '@heygrady/tone-core'
import { connectSession } from '@heygrady/tone-core/nodes'
import { children, type ParentComponent } from 'solid-js'
import { AudioRoot } from '../core/AudioRoot.js'
import { Destination } from '../core/Destination.js'
import { createAudioEffect } from '../primitives/createAudioEffect.js'
import { SafeOutput } from './SafeOutput.js'

export interface LiveAudioProps {
  session: AudioSession
  muted: boolean
}

/** The half of `LazyAudio` that needs Tone.js. */
export const LiveAudio: ParentComponent<LiveAudioProps> = (props) => (
  <AudioRoot lookAhead={0.01}>
    <Connection session={props.session}>
      <Destination>
        <SafeOutput muted={props.muted}>{props.children}</SafeOutput>
      </Destination>
    </Connection>
  </AudioRoot>
)

/** Tells the session that the sounds are there. */
const Connection: ParentComponent<{ session: AudioSession }> = (props) => {
  const sounds = children(() => props.children)
  createAudioEffect(() => {
    // Mounts the sounds first, so that they are there when audio starts.
    sounds()
    return props.session
  }, connectSession)

  return <>{sounds()}</>
}
