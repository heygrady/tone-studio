import type { JSX } from '@solidjs/web'
import type { ParentComponent } from 'solid-js'
import { onCleanup, untrack } from 'solid-js'
import * as Tone from 'tone'
import { AudioContext } from '../context/AudioContext.js'
import { CoreProvider } from '../context/CoreContext.js'

/**
 * Latency hint options for AudioRoot.
 *
 * - 'interactive': Prioritizes low latency (default). Best for live performance.
 * - 'playback': Prioritizes sustained playback. Best for non-interactive audio.
 * - 'balanced': Balances latency and performance.
 */
export type LatencyHint = 'interactive' | 'playback' | 'balanced'

export interface AudioRootProps {
  children?: JSX.Element

  /**
   * Latency hint for the audio context.
   *
   * - 'interactive' (default): Low latency, best for live performance
   * - 'playback': Higher latency, best for sustained playback
   * - 'balanced': Balance between latency and performance
   *
   * NOTE: This must be set before the audio context starts.
   * Changing this prop after mount will have no effect.
   *
   * @default 'interactive'
   */
  latencyHint?: LatencyHint

  /**
   * Seconds between "now" and when an event given no time is heard.
   *
   * Tone.js defaults to 0.1, which suits music scheduled ahead of time. For
   * sounds that answer a key press, use something near 0.01.
   *
   * NOTE: Read once, on mount.
   *
   * @default 0.1
   */
  lookAhead?: number
}

/**
 * AudioRoot is the top-level provider. Everything that makes sound goes inside.
 * It composes CoreProvider and AudioContext.
 *
 * @example Basic usage
 * ```tsx
 * <AudioRoot>
 *   <Destination>
 *     <Track id="lead-track">
 *       <Synth id="lead" />
 *     </Track>
 *   </Destination>
 * </AudioRoot>
 * ```
 *
 * @example With latencyHint for playback (non-interactive)
 * ```tsx
 * <AudioRoot latencyHint="playback">
 *   <Destination>
 *     <Player url="music.mp3" />
 *   </Destination>
 * </AudioRoot>
 * ```
 *
 * @example With balanced latency
 * ```tsx
 * <AudioRoot latencyHint="balanced">
 *   <Destination>
 *     <Synth id="pad" />
 *   </Destination>
 * </AudioRoot>
 * ```
 */
export const AudioRoot: ParentComponent<AudioRootProps> = (props) => {
  // Set up the audio context before any Tone.js node is made
  const latencyHint = untrack(() => props.latencyHint)
  const lookAhead = untrack(() => props.lookAhead)
  const context = untrack(() => {
    let created: Tone.Context | null = null
    if (latencyHint !== undefined) {
      // The latency hint cannot be changed later, so this needs a new context
      created = new Tone.Context({ latencyHint })
      Tone.setContext(created)
    }
    if (lookAhead !== undefined) Tone.getContext().lookAhead = lookAhead
    return created
  })

  // Dispose context on cleanup to prevent AudioContext leaks
  // (especially important during hot-reloading)
  onCleanup(() => {
    if (context) {
      context.dispose()
    }
  })

  // Get the Tone.js Destination as the root audio node
  const destination = Tone.getDestination()

  return (
    <CoreProvider>
      {/* AudioContext provides the root node for the audio graph */}
      <AudioContext value={destination}>{props.children}</AudioContext>
    </CoreProvider>
  )
}
