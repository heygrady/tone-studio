/**
 * DrumPad - Individual Drum Pad with Signal Chain
 *
 * DrumPad is a single pad within a DrumRack that contains its own
 * signal chain (typically Sampler + Effects). It registers with
 * the parent DrumRack for note routing and choke group behavior.
 *
 * Signal Flow:
 * ```
 * DrumPad Trigger → Sampler → [Effects] → DrumRack Output → Track
 * ```
 *
 * Domain: Body (The "Instrument")
 */

import {
  createAudioEffect,
  createAudioNode,
  type InstrumentHost,
  InstrumentHostContext,
} from '@heygrady/solid-tone/primitives'
import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createSignal, createUniqueId, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { syncChannel } from '../../routing/syncChannel.js'
import { useDrumRack } from './context.js'
import type { DrumPadControl, DrumPadProps } from './types.js'
import { normalizeNote } from './types.js'

/**
 * DrumPad - Individual drum pad with per-pad signal chain
 *
 * Each DrumPad has its own audio chain and registers with the parent
 * DrumRack for note routing. When triggered, it plays its child
 * instrument (typically a Sampler) and can participate in choke groups.
 *
 * @example Basic pad
 * ```tsx
 * <DrumPad note="C1" name="Kick">
 *   <Sampler id="kick" urls={{ C1: "kick.wav" }} />
 * </DrumPad>
 * ```
 *
 * @example Pad with effects
 * ```tsx
 * <DrumPad note="D1" name="Snare">
 *   <Reverb wet={0.2} decay={0.3}>
 *     <Sampler id="snare" urls={{ D1: "snare.wav" }} />
 *   </Reverb>
 * </DrumPad>
 * ```
 *
 * @example Choke group (hi-hats)
 * ```tsx
 * <DrumPad note="F#1" name="Closed Hat" chokeGroup={1}>
 *   <Sampler id="hat-closed" urls={{ "F#1": "hat-closed.wav" }} />
 * </DrumPad>
 * <DrumPad note="A#1" name="Open Hat" chokeGroup={1}>
 *   <Sampler id="hat-open" urls={{ "A#1": "hat-open.wav" }} />
 * </DrumPad>
 * ```
 */
export function DrumPad(props: DrumPadProps): JSX.Element {
  const drumRack = useDrumRack()
  const padId = `pad-${createUniqueId()}`

  // Track playing state
  const [isPlaying, setIsPlaying] = createSignal(false)

  // Child instruments join through InstrumentHostContext
  const instruments = new Set<InstrumentControl>()
  const host: InstrumentHost = {
    addInstrument: (instrument) => {
      instruments.add(instrument)
      return () => instruments.delete(instrument)
    },
  }

  /**
   * Trigger the pad
   */
  const trigger = (
    velocity = 100,
    duration?: string | number,
    time?: number
  ): void => {
    if (props.enabled === false) return

    setIsPlaying(true)

    // Trigger choke group first (stop other pads)
    if (props.chokeGroup !== undefined && drumRack) {
      drumRack.triggerChokeGroup(props.chokeGroup, padId, time)
    }

    // Trigger all child instruments
    // DrumPad instruments are monophonic — note is passed through and
    // ignored by instruments that don't use it (NoiseSynth, MetalSynth)
    const noteStr = normalizeNote(props.note)
    const normalizedVelocity = velocity / 127

    for (const instrument of instruments) {
      if (duration !== undefined) {
        // When duration is available, let the instrument manage its own
        // oscillator lifecycle — avoids MetalSynth retrigger crashes
        instrument.triggerAttackRelease(
          noteStr,
          duration,
          time,
          normalizedVelocity
        )
      } else {
        // Fallback for durationless triggers (e.g., live MIDI input):
        // release first, then attack with tiny offset
        instrument.triggerRelease(noteStr, time)
        instrument.triggerAttack(
          noteStr,
          (time ?? 0) + 0.001,
          normalizedVelocity
        )
      }
    }
  }

  /**
   * Stop the pad (release)
   */
  const stop = (time?: number): void => {
    setIsPlaying(false)

    const noteStr = normalizeNote(props.note)
    for (const instrument of instruments) {
      instrument.triggerRelease(noteStr, time)
    }
  }

  /**
   * Choke the pad (immediate stop, used by choke groups)
   */
  const choke = (time?: number): void => {
    setIsPlaying(false)

    for (const instrument of instruments) instrument.releaseAll(time)
  }

  // Create the pad control interface
  const padControl: DrumPadControl = {
    trigger,
    stop,
    choke,
    getNote: () => props.note,
    getChokeGroup: () => props.chokeGroup,
    isPlaying: () => isPlaying(),
    dispose: () => instruments.clear(),
  }

  // Create a channel node for per-pad volume/pan
  const { Provider } = createAudioNode(props, {
    // One channel is the default, and makes stereo sounds mono.
    factory: () => new Tone.Channel({ channelCount: 2 }),
    sync: syncChannel,
  })

  if (drumRack) {
    createAudioEffect(
      () => ({ note: props.note, chokeGroup: props.chokeGroup }),
      ({ note, chokeGroup }) => {
        drumRack.registerPad(note, padId, padControl, chokeGroup)
        return () => drumRack.unregisterPad(note, padId)
      }
    )
  }
  onCleanup(() => padControl.dispose())

  return (
    <InstrumentHostContext value={host}>
      <Provider>{props.children}</Provider>
    </InstrumentHostContext>
  )
}
