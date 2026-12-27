import {
  AudioContext,
  createAudioNode,
  useRouting,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createUniqueId, onCleanup, type ParentProps, Show } from 'solid-js'
import * as Tone from 'tone'
import {
  DeviceChainContext,
  type DeviceChainContextValue,
} from './DeviceChainContext.js'

/**
 * Mute mode for DeviceChain
 * - 'advisory': Context-based (effects honor muted flag)
 * - 'crossfade': Smooth mute with crossfade to silence
 */
export type MuteMode = 'advisory' | 'crossfade'

/**
 * Props for DeviceChain component
 */
export interface DeviceChainProps extends ParentProps {
  /**
   * Unique identifier for this device chain.
   * If not provided, a unique ID is auto-generated.
   */
  id?: string

  /**
   * Display name for the chain (for UI/debugging purposes).
   * Does not affect audio behavior.
   */
  name?: string

  /**
   * Mute the entire chain.
   *
   * Behavior depends on muteMode:
   * - 'advisory' (default): Sets context flag, effects must honor it
   * - 'crossfade': Uses Tone.CrossFade for smooth mute transitions
   *
   * @default false
   */
  mute?: boolean

  /**
   * Mute implementation mode.
   *
   * - 'advisory': No audio nodes created. Effects check DeviceChainContext.muted
   *   and disable their processing. This is a developer contract.
   *
   * - 'crossfade': Creates audio nodes for smooth mute. Uses Tone.CrossFade
   *   to smoothly fade to silence. Crossfade time is controlled by fadeTime prop.
   *
   * @default 'advisory'
   */
  muteMode?: MuteMode

  /**
   * Fade time in seconds when switching mute state.
   * Only used when muteMode is 'crossfade'.
   *
   * @default 0.05 (50ms)
   */
  fadeTime?: number
}

/**
 * An instrument and its effects as one unit, with one mute.
 *
 * It makes no sound path of its own: an effect goes around the instrument, and
 * the outermost one connects to the component around the chain, such as a track.
 *
 * @example
 * ```tsx
 * <Track id="lead">
 *   <DeviceChain mute={muted()} muteMode="crossfade">
 *     <Reverb wet={0.3}>
 *       <Filter frequency={800}>
 *         <Synth />
 *       </Filter>
 *     </Reverb>
 *   </DeviceChain>
 *   <ChannelStrip volume={-6} />
 * </Track>
 * ```
 */
export function DeviceChain(props: DeviceChainProps): JSX.Element {
  const routing = useRouting()
  const generatedId = createUniqueId()
  // Getters, so that a component below that reads them follows the changes.
  const context: DeviceChainContextValue = {
    get chainId() {
      return props.id ?? `chain-${generatedId}`
    },
    get trackId() {
      return routing?.trackId ?? null
    },
    get muted() {
      return props.mute ?? false
    },
  }

  return (
    <DeviceChainContext value={context}>
      <Show when={props.muteMode === 'crossfade'} fallback={props.children}>
        <CrossfadeMute
          mute={props.mute ?? false}
          fadeTime={props.fadeTime ?? 0.05}
        >
          {props.children}
        </CrossfadeMute>
      </Show>
    </DeviceChainContext>
  )
}

/**
 * Internal component that implements crossfade mute routing.
 *
 * This implementation provides smooth fade transitions when muting:
 * - mute=false (fade=1): Full signal passes through to output
 * - mute=true (fade=0): Signal fades to silence
 * - During transition: Smooth crossfade over fadeTime
 *
 * Signal Flow:
 * ```
 *                                    ┌─────────────────┐
 *              (silence) ───────────►│ A (muted)       │
 *                                    │                 │
 * Children ──► Output Gain ─────────►│ B (signal)      │──► Track
 *                                    │                 │
 *                                    │    CrossFade    │
 *                                    └─────────────────┘
 * ```
 *
 * NOTE: This is a "mute with crossfade" implementation that provides
 * click-free mute transitions. It is NOT true bypass (which would pass
 * dry signal through while effects are disabled).
 *
 * For true dry/wet bypass where the dry instrument signal passes through
 * while effects are disabled, use a Send component to route the instrument
 * output to a parallel bus before the effects chain.
 */
interface CrossfadeMuteProps {
  mute: boolean
  fadeTime: number
  children?: JSX.Element
}

function CrossfadeMute(props: CrossfadeMuteProps): JSX.Element {
  // fade=0 means input A (silent), fade=1 means input B (signal)
  const { instance: crossfade } = createAudioNode(props, {
    factory: ({ mute }) => new Tone.CrossFade(mute ? 0 : 1),
    sync: (node, { mute, fadeTime }) =>
      safeRamp(node.fade, mute ? 0 : 1, fadeTime),
  })
  const silentGain = new Tone.Gain(0)
  const outputGain = new Tone.Gain(1)
  silentGain.connect(crossfade.a)
  outputGain.connect(crossfade.b)
  onCleanup(() => {
    disposeNode(silentGain)
    disposeNode(outputGain)
  })

  // Children connect to outputGain, which feeds crossfade.b
  return <AudioContext value={outputGain}>{props.children}</AudioContext>
}
