/**
 * Studio - Root Container for the DAW Architecture
 *
 * The Studio component is the top-level container that:
 * - Wraps AudioRoot internally
 * - Provides StudioContext to all children
 * - Monitors AudioContext state changes (browser autoplay handling)
 * - Exposes the Master Bus node for visualizers and metering
 *
 * Domain: Studio
 * Responsibility: Session-level state management and audio infrastructure
 */

import { AudioRoot, Destination } from '@heygrady/solid-tone/components'
import {
  AudioContext,
  connect,
  createAudioEffect,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createEffect, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { StudioProvider, useStudio, useStudioActions } from './context.js'
import type { StudioProps } from './props.js'
import type { AudioContextState } from './types.js'

/**
 * Internal component that syncs props with StudioContext
 * and monitors AudioContext state changes
 */
function StudioSync(props: StudioProps): JSX.Element {
  const actions = useStudioActions()

  createEffect(
    () => props.masterVolume,
    (volume) => {
      if (volume !== undefined) actions.setMasterVolume(volume)
    }
  )

  createAudioEffect(
    () => undefined,
    () => {
      const context = Tone.getContext()
      const report = () =>
        actions.setAudioContextState(context.state as AudioContextState)
      const onStateChange = () => {
        report()
        if (context.state === 'running') props.onReady?.()
      }
      report()
      context.rawContext.addEventListener('statechange', onStateChange)
      return () =>
        context.rawContext.removeEventListener('statechange', onStateChange)
    }
  )

  return <>{props.children}</>
}

/**
 * Internal component that creates the master gain node, and shows it in the
 * StudioContext for visualizers and external routing.
 */
function MasterBus(props: {
  /** In dB */
  volume: number
  children: JSX.Element
}): JSX.Element {
  const { setMasterNode } = useStudio()
  const masterGain = new Tone.Gain(1)
  onCleanup(() => disposeNode(masterGain))

  createAudioEffect(
    () => undefined,
    () => connect(masterGain, Tone.getDestination())
  )
  createAudioEffect(
    () => props.volume,
    (volume) => safeRamp(masterGain.gain, Tone.dbToGain(volume), 0.1)
  )
  createEffect(
    () => undefined,
    () => {
      setMasterNode(masterGain)
      return () => setMasterNode(null)
    }
  )

  return <AudioContext value={masterGain}>{props.children}</AudioContext>
}

/**
 * Studio - Root container for the DAW architecture
 *
 * Wraps AudioRoot and Destination while providing
 * StudioContext to all children. This is the top-level component
 * for building a music production interface.
 *
 * Features:
 * - AudioContext state monitoring (browser autoplay handling)
 * - Master gain node exposed for visualizers/metering
 * - Reactive volume synchronization
 *
 * It knows nothing about tempo. The transport is in `@heygrady/tone-sequencer`.
 *
 * @example
 * ```tsx
 * <Studio masterVolume={-6} onReady={() => console.log('Ready!')}>
 *   <Track id="synth-track">
 *     <DeviceChain>
 *       <Filter frequency={800}>
 *         <Synth />
 *       </Filter>
 *     </DeviceChain>
 *     <ChannelStrip volume={-3} />
 *   </Track>
 * </Studio>
 * ```
 *
 * @example Using masterNode for visualizers
 * ```tsx
 * function Visualizer() {
 *   const { masterNode } = useStudio()
 *   // masterNode() can be connected to an Analyser
 *   return <WaveformDisplay node={masterNode()} />
 * }
 * ```
 */
export function Studio(props: StudioProps): JSX.Element {
  return (
    <AudioRoot>
      <StudioProvider
        masterVolume={props.masterVolume}
        soloMode={props.soloMode}
      >
        <StudioSync masterVolume={props.masterVolume} onReady={props.onReady}>
          <Destination>
            <MasterBus volume={props.masterVolume ?? 0}>
              {props.children}
            </MasterBus>
          </Destination>
        </StudioSync>
      </StudioProvider>
    </AudioRoot>
  )
}
