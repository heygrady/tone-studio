/**
 * DeviceChain - Container for Grouping Instruments and Effects
 *
 * DeviceChain is a **contextual grouping** component in the Body Domain.
 * It groups an instrument with its effects chain and provides context
 * for children to understand their grouping and track association.
 *
 * Key Design Decisions:
 *
 * 1. **No Audio Nodes Created** (in 'advisory' mode)
 *    DeviceChain does NOT create audio nodes itself. Child audio components
 *    (Synth, Filter, Reverb, etc.) handle their own connections via the
 *    createAudioNode primitive.
 *
 * 2. **Signal Flow to inputNode**
 *    Child audio nodes automatically connect to RoutingContext.inputNode
 *    when inside a Track. This is handled by createAudioNode:
 *
 *    ```typescript
 *    // From createAudioNode.tsx
 *    const connectionTarget = routing?.inputNode ?? upstreamNode
 *    ```
 *
 *    This means the signal flows:
 *    Synth → Filter → Reverb → inputNode → ChannelStrip → outputNode → Master
 *
 * 3. **Mute Modes**
 *    - 'advisory' (default): Sets context flag, effects must honor it
 *    - 'crossfade': Uses Tone.CrossFade for smooth mute transitions
 *
 * Domain: Body (The "Instrument")
 */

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
 * DeviceChain - Container for grouping instruments and effects
 *
 * Groups an instrument with its effects chain. When used inside a Track,
 * child audio components automatically connect to the Track's inputNode
 * (via the createAudioNode primitive).
 *
 * DeviceChain is a **contextual grouping** component in the Body Domain.
 * It does NOT create audio nodes itself - it provides context for children
 * to understand their grouping and track association.
 *
 * Signal Flow:
 * ```
 * ┌────────────────────────────────────────────────────────────┐
 * │                          TRACK                              │
 * │  ┌───────────────────────────────────────────────────────┐ │
 * │  │                     DeviceChain                        │ │
 * │  │   ┌───────┐    ┌────────┐    ┌──────────┐            │ │
 * │  │   │ Synth │───▶│ Filter │───▶│ Reverb   │────────────┤ │
 * │  │   └───────┘    └────────┘    └──────────┘            │ │
 * │  └──────────────────────────────────────────────────────┼─┘ │
 * │                                                          ▼   │
 * │                                          [RoutingContext.inputNode]
 * │                                                          │   │
 * │                                              ┌───────────┴─┐ │
 * │                                              │ ChannelStrip│ │
 * │                                              │ (Fader/Pan) │ │
 * │                                              └───────────┬─┘ │
 * │                                                          │   │
 * │                                          [RoutingContext.outputNode]
 * │                                                          ▼   │
 * │                                                   Master Bus │
 * └──────────────────────────────────────────────────────────────┘
 * ```
 *
 * @example Basic usage
 * ```tsx
 * <Track id="synth-track">
 *   <DeviceChain id="main-synth">
 *     <Synth />
 *     <Filter frequency={800} />
 *     <Reverb wet={0.3} />
 *   </DeviceChain>
 *   <ChannelStrip volume={-6} />
 * </Track>
 * ```
 *
 * @example With mute control
 * ```tsx
 * const [muteChain, setMuteChain] = createSignal(false)
 *
 * <Track id="synth-track">
 *   <DeviceChain id="synth" mute={muteChain()} muteMode="crossfade">
 *     <Synth />
 *     <Filter frequency={800} />  {/* Muted when muteChain() is true *\/}
 *   </DeviceChain>
 *   <ChannelStrip />
 * </Track>
 * ```
 *
 * @example Brain + Body + Mixer Pattern (5 Domains)
 * ```tsx
 * <Studio>
 *   {/* --- ROUTING DOMAIN --- *\/}
 *   <Track id="bass-1">
 *     {/* --- BRAIN DOMAIN --- *\/}
 *     <Sequencer>
 *       <Clip>
 *         <BassGenerator />  {/* User-provided component using useClip().emit *\/}
 *       </Clip>
 *     </Sequencer>
 *
 *     {/* --- BODY DOMAIN --- *\/}
 *     <DeviceChain id="bass-synth">
 *       <Synth id="bass" />
 *       <Filter frequency={200} />
 *     </DeviceChain>
 *
 *     {/* --- MIXER DOMAIN --- *\/}
 *     <ChannelStrip volume={-6} pan={0} />
 *   </Track>
 * </Studio>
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
