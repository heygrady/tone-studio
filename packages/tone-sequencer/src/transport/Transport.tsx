/**
 * Transport - Timing Controller
 *
 * Configures Tone.Transport settings reactively.
 * Provides BPM, swing, and auto-start functionality.
 */

import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import type { Subdivision } from 'tone/build/esm/core/type/Units.js'
import { useTransport } from './TransportContext.js'

export interface TransportProps {
  /** Beats per minute */
  bpm?: number
  /** Swing amount (0-1) */
  swing?: number
  /** Swing subdivision */
  swingSubdivision?: Subdivision
  /** Auto-start transport on mount */
  autoStart?: boolean
  children?: JSX.Element
}

/**
 * Configures Tone.Transport settings reactively. Needs a `TransportProvider`.
 *
 * `bpm` is a starting value. Code that takes the 'arrangement' authority, such
 * as a song that sets its own tempo, wins over it.
 *
 * @example
 * ```tsx
 * <Transport bpm={120} swing={0.1} swingSubdivision="8n">
 *   <Destination>
 *     <Synth id="lead" />
 *   </Destination>
 * </Transport>
 * ```
 */
export function Transport(props: TransportProps): JSX.Element {
  const { transport, setBpm } = useTransport()

  // Routes through TransportService for a unified write path
  createAudioEffect(
    () => props.bpm,
    (bpm) => {
      if (bpm !== undefined) setBpm(bpm, 'bootstrap')
    }
  )
  createAudioEffect(
    () => props.swing,
    (swing) => {
      if (swing !== undefined) transport.swing = swing
    }
  )
  createAudioEffect(
    () => props.swingSubdivision,
    (swingSubdivision) => {
      if (swingSubdivision !== undefined) {
        transport.swingSubdivision = swingSubdivision
      }
    }
  )
  createAudioEffect(
    () => props.autoStart ?? false,
    (autoStart) => {
      if (!autoStart) return
      transport.start()
      return () => transport.stop()
    }
  )

  return <>{props.children}</>
}
