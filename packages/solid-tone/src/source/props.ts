/**
 * Source prop interfaces for @heygrady/solid-tone
 *
 * These interfaces define props for audio source components.
 * Sources are audio generators that can be started/stopped.
 *
 * All sources share:
 * - id: Required for targeting via actions
 * - volume: Audio level in decibels
 * - autoStart: Start on mount
 * - children: For effects chain
 */

import type { JSX } from '@solidjs/web'
import type {
  Decibels,
  Degrees,
  Frequency,
  NormalRange,
  Positive,
  Time,
} from 'tone/build/esm/core/type/Units.js'
import type { ToneOscillatorType } from 'tone/build/esm/source/oscillator/OscillatorInterface.js'

/**
 * Base props shared by all source components.
 */
export interface SourceProps {
  /** Unique ID for targeting this source via actions */
  id: string
  /** Volume in decibels */
  volume?: Decibels
  /** Auto-start on mount */
  autoStart?: boolean
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Props for Oscillator component.
 * Basic waveform generator with frequency control.
 */
export interface OscillatorProps extends SourceProps {
  /** Oscillator waveform type */
  type?: ToneOscillatorType
  /** Frequency in Hz or note name */
  frequency?: Frequency
  /** Detune in cents */
  detune?: number
  /** Phase offset in degrees (0-360) */
  phase?: Degrees
}

/**
 * Props for Noise component.
 * White, pink, or brown noise generator.
 */
export interface NoiseProps extends SourceProps {
  /** Noise color type */
  type?: 'white' | 'pink' | 'brown'
  /** Playback rate (affects "frequency" of noise) */
  playbackRate?: Positive
  /** Fade in time */
  fadeIn?: Time
  /** Fade out time */
  fadeOut?: Time
}

/**
 * Props for Player component.
 * Audio buffer player with transport sync.
 */
export interface PlayerProps extends SourceProps {
  /** URL to audio file (constructor-only) */
  url: string
  /** Playback rate (1 = normal speed) */
  playbackRate?: Positive
  /** Loop the buffer */
  loop?: boolean
  /** Loop start time */
  loopStart?: Time
  /** Loop end time */
  loopEnd?: Time
  /** Fade in time */
  fadeIn?: Time
  /** Fade out time */
  fadeOut?: Time
  /** Reverse playback */
  reverse?: boolean
  /** Callback when buffer is loaded */
  onLoad?: () => void
  /** Callback when loading fails */
  onError?: (error: Error) => void
}

/**
 * Props for FatOscillator component.
 * SuperSaw/detuned oscillator bank for thick sounds.
 */
export interface FatOscillatorProps extends SourceProps {
  /** Oscillator waveform type */
  type?: 'sawtooth' | 'square' | 'triangle' | 'sine'
  /** Frequency in Hz or note name */
  frequency?: Frequency
  /** Detune in cents */
  detune?: number
  /** Phase offset in degrees (0-360) */
  phase?: Degrees
  /** Number of oscillators */
  count?: number
  /** Detune spread in cents */
  spread?: number
}

/**
 * Props for PulseOscillator component.
 * Variable pulse width oscillator.
 */
export interface PulseOscillatorProps extends SourceProps {
  /** Frequency in Hz or note name */
  frequency?: Frequency
  /** Detune in cents */
  detune?: number
  /** Phase offset in degrees (0-360) */
  phase?: Degrees
  /** Pulse width 0-1 (0.5 = square wave) */
  width?: NormalRange
}

/**
 * Props for PWMOscillator component.
 * Pulse width modulation oscillator.
 */
export interface PWMOscillatorProps extends SourceProps {
  /** Frequency in Hz or note name */
  frequency?: Frequency
  /** Detune in cents */
  detune?: number
  /** Phase offset in degrees (0-360) */
  phase?: Degrees
  /** LFO frequency for width modulation */
  modulationFrequency?: Frequency
}

/**
 * Props for LFO component.
 * Low-frequency oscillator for modulation.
 *
 * Note: LFO is NOT a Source in Tone.js - it extends ToneAudioNode.
 * It's included here because it has similar start/stop semantics.
 */
export interface LFOProps extends SourceProps {
  /** LFO waveform type */
  type?: ToneOscillatorType
  /** LFO frequency (e.g., "4n", 0.5) */
  frequency?: Frequency
  /** Minimum output value */
  min?: number
  /** Maximum output value */
  max?: number
  /** Amplitude (0-1) */
  amplitude?: NormalRange
  /** Phase offset in degrees (0-360) */
  phase?: Degrees
}
