/**
 * Modulation effect prop interfaces for @heygrady/solid-tone
 *
 * These interfaces define props for modulation effects:
 * - Core modulation: Chorus, Phaser, Tremolo, Vibrato
 * - LFO/Envelope-driven: AutoFilter, AutoPanner, AutoWah
 */

import type {
  Decibels,
  Degrees,
  Frequency,
  NormalRange,
  Positive,
  Time,
} from 'tone/build/esm/core/type/Units.js'
import type { EffectProps } from './props.js'

/**
 * Props for Chorus component.
 * Creates width and thickness by layering slightly detuned copies.
 */
export interface ChorusProps extends EffectProps {
  /** LFO frequency (rate of modulation) */
  frequency?: Frequency
  /** Delay time in milliseconds (constructor-only) */
  delayTime?: number
  /** Modulation depth (0-1) */
  depth?: NormalRange
  /** LFO waveform type */
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'
  /** Stereo spread in degrees */
  spread?: Degrees
}

/**
 * Props for Phaser component.
 * Classic swirling effect using modulated notch filters.
 */
export interface PhaserProps extends EffectProps {
  /** LFO frequency (rate of modulation) */
  frequency?: Frequency
  /** Sweep range in octaves */
  octaves?: Positive
  /** Number of allpass filter stages (constructor-only, more = deeper effect) */
  stages?: number
  /** Filter resonance/Q factor */
  Q?: Positive
  /** Base frequency for the sweep */
  baseFrequency?: Frequency
}

/**
 * Props for Tremolo component.
 * Rhythmic volume pulsing (classic amp tremolo effect).
 */
export interface TremoloProps extends EffectProps {
  /** LFO frequency (rate of modulation) */
  frequency?: Frequency
  /** LFO waveform type */
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'
  /** Modulation depth (0-1) */
  depth?: NormalRange
  /** Stereo spread in degrees */
  spread?: Degrees
}

/**
 * Props for Vibrato component.
 * Pitch modulation for vocal/string wobble effects.
 */
export interface VibratoProps extends EffectProps {
  /** Maximum delay time (constructor-only, allocates delay buffer) */
  maxDelay?: Time
  /** LFO frequency (rate of modulation) */
  frequency?: Frequency
  /** Modulation depth (0-1) */
  depth?: NormalRange
  /** LFO waveform type */
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'
}

/**
 * Props for AutoFilter component.
 * Rhythmic sweeping filter effect (wah-wah, dubstep wobble).
 */
export interface AutoFilterProps extends EffectProps {
  /** LFO frequency (rate of modulation, can be note value like "4n") */
  frequency?: Frequency
  /** LFO waveform type */
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'
  /** Modulation depth (0-1) */
  depth?: NormalRange
  /** Base frequency for the sweep */
  baseFrequency?: Frequency
  /** Sweep range in octaves */
  octaves?: number
  /** Filter configuration (supports reactive signals for type and Q, rolloff is constructor-only) */
  filter?: {
    type?: BiquadFilterType
    rolloff?: -12 | -24 | -48 | -96
    Q?: Positive
  }
}

/**
 * Props for AutoPanner component.
 * Automatic stereo panning (helicopter effect).
 */
export interface AutoPannerProps extends EffectProps {
  /** LFO frequency (rate of modulation, can be note value like "4n") */
  frequency?: Frequency
  /** LFO waveform type */
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'
  /** Modulation depth (0-1) */
  depth?: NormalRange
}

/**
 * Props for AutoWah component.
 * Envelope-follower filter (classic funk guitar wah effect).
 */
export interface AutoWahProps extends EffectProps {
  /** Base frequency for the filter */
  baseFrequency?: Frequency
  /** Sweep range in octaves */
  octaves?: Positive
  /** Envelope follower sensitivity in dB (-40 to 0) */
  sensitivity?: Decibels
  /** Filter resonance/Q factor */
  Q?: Positive
  /** Output gain/makeup gain */
  gain?: number
  /** Envelope follower smoothing time */
  follower?: Time
}
