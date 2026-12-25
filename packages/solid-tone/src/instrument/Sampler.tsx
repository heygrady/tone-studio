/**
 * Sampler - Multi-Sample Instrument
 *
 * A sample-based instrument that maps audio files to notes.
 * Automatically interpolates between samples for unmapped notes.
 * Registers as PolyphonicControl with per-note release.
 *
 * Note: Registry control methods are ignored until samples are loaded.
 */

import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import type { Decibels, Time } from 'tone/build/esm/core/type/Units.js'
import type { ToneBufferSourceCurve } from 'tone/build/esm/source/buffer/ToneBufferSource.js'
import { createInstrument } from '../primitives/createInstrument.js'
import { syncInstrument } from '../primitives/sync.js'

/**
 * Props for Sampler component.
 * Maps to Tone.SamplerOptions with component-specific additions.
 *
 * Note: Sampler extends Instrument directly (not Monophonic),
 * so it doesn't have portamento/detune.
 */
export interface SamplerProps {
  /** Unique ID for targeting this sampler via actions */
  id: string

  // Sample configuration (required)
  /** Sample URLs mapped to notes (e.g., { C4: "C4.mp3", "A#3": "As3.mp3" }) */
  urls: Record<string, string>

  // Sample configuration (optional)
  /** Base URL prepended to all sample URLs */
  baseUrl?: string

  // InstrumentOptions
  /** Volume in decibels */
  volume?: Decibels

  // SamplerOptions
  /** Attack time (fade in) */
  attack?: Time
  /** Release time (fade out) */
  release?: Time
  /** Attack/release curve shape ('linear' or 'exponential') */
  curve?: ToneBufferSourceCurve

  // Looping
  /** Whether samples should loop */
  loop?: boolean
  /** Loop start position (in seconds) */
  loopStart?: Time
  /** Loop end position (in seconds) */
  loopEnd?: Time

  // Callbacks
  /** Callback when all samples are loaded */
  onLoad?: () => void
  /** Callback when an error occurs during loading */
  onError?: (error: Error) => void

  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Multi-sample instrument with automatic pitch mapping.
 * Only responds to actions after samples are loaded.
 *
 * @example
 * ```tsx
 * <Sampler
 *   id="piano"
 *   urls={{
 *     C4: "C4.mp3",
 *     E4: "E4.mp3",
 *     G4: "G4.mp3"
 *   }}
 *   baseUrl="/samples/piano/"
 *   volume={-6}
 *   onLoad={() => console.log("Piano loaded")}
 *   onError={(err) => console.error("Failed to load:", err)}
 * />
 *
 * // With looping (for pads, drones)
 * <Sampler
 *   id="pad"
 *   urls={{ C3: "pad.mp3" }}
 *   loop={true}
 *   loopStart={0.5}
 *   loopEnd={2.5}
 * />
 *
 * // Control via Registry (wait for onLoad first)
 * const piano = useInstrumentControl(() => 'piano')
 * piano()?.triggerAttackRelease('C4', '4n')
 * ```
 */
export function Sampler(props: SamplerProps): JSX.Element {
  let loaded = false

  const { Provider } = createInstrument(props, {
    polyphonic: true,
    canRespond: () => loaded,
    factory: (values) => {
      // Build options object with only defined properties
      const options: Partial<Tone.SamplerOptions> = {
        urls: values.urls,
        onload: () => {
          loaded = true
          props.onLoad?.()
        },
      }

      if (values.baseUrl !== undefined) {
        options.baseUrl = values.baseUrl
      }
      if (values.attack !== undefined) {
        options.attack = values.attack
      }
      if (values.release !== undefined) {
        options.release = values.release
      }
      if (values.curve !== undefined) {
        options.curve = values.curve
      }
      if (values.loop !== undefined) {
        options.loop = values.loop
      }
      if (values.loopStart !== undefined) {
        options.loopStart = values.loopStart as number
      }
      if (values.loopEnd !== undefined) {
        options.loopEnd = values.loopEnd as number
      }
      if (values.onError !== undefined) {
        options.onerror = (error) => props.onError?.(error)
      }

      return new Tone.Sampler(options as Tone.SamplerOptions)
    },
    sync: (node, values) => {
      syncInstrument(node, values)

      // SamplerOptions (reactive)
      if (values.attack !== undefined) {
        node.attack = values.attack
      }
      if (values.release !== undefined) {
        node.release = values.release
      }
      if (values.curve !== undefined) {
        node.curve = values.curve
      }
      if (values.loop !== undefined) {
        node.loop = values.loop
      }
      if (values.loopStart !== undefined) {
        node.loopStart = values.loopStart
      }
      if (values.loopEnd !== undefined) {
        node.loopEnd = values.loopEnd
      }
    },
  })

  return <Provider>{props.children}</Provider>
}
