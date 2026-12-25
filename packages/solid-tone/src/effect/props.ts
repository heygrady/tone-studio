/**
 * Effect prop interfaces for @heygrady/solid-tone
 *
 * These interfaces mirror Tone.js class hierarchies:
 * - EffectProps: Base for all wet/dry effects
 * - FeedbackEffectProps: Effects with feedback (delays)
 *
 * Non-effect components (Filter, Compressor, EQ3) have their own interfaces
 * since they don't extend Effect in Tone.js.
 */

import type { JSX } from '@solidjs/web'
import type { FilterRollOff } from 'tone/build/esm/component/filter/Filter.js'
import type {
  Decibels,
  Frequency,
  NormalRange,
  Positive,
  Seconds,
  Time,
} from 'tone/build/esm/core/type/Units.js'

/**
 * Base props for all Tone.js effects (extends Effect class).
 * Effects have wet/dry mixing capability.
 */
export interface EffectProps {
  /** Wet/dry mix (0 = fully dry, 1 = fully wet) */
  wet?: NormalRange
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Props for feedback-based effects (FeedbackDelay, etc.)
 */
export interface FeedbackEffectProps extends EffectProps {
  /** Feedback amount (0-1) */
  feedback?: NormalRange
}

/**
 * Props for Reverb component.
 * Convolution reverb with generated impulse response.
 */
export interface ReverbProps extends EffectProps {
  /** Decay time in seconds (how long the reverb tail lasts) */
  decay?: Seconds
  /** Pre-delay time in seconds (time before reverb starts) */
  preDelay?: Seconds
  /** Callback when reverb impulse response is ready */
  onReady?: () => void
}

/**
 * Props for FeedbackDelay component.
 * Delay with feedback loop.
 */
export interface FeedbackDelayProps extends FeedbackEffectProps {
  /** Delay time (can be time value like "8n" or seconds) */
  delayTime?: Time
  /** Maximum delay time (constructor-only, sets buffer size) */
  maxDelay?: Time
}

/**
 * Props for PingPongDelay component.
 * Stereo ping-pong delay effect.
 */
export interface PingPongDelayProps extends FeedbackEffectProps {
  /** Delay time between left and right echos */
  delayTime?: Time
  /** Maximum delay time (constructor-only) */
  maxDelay?: Seconds
}

/**
 * Props for Distortion component.
 * Waveshaping distortion effect.
 */
export interface DistortionProps extends EffectProps {
  /** Distortion amount (0-1 nominal range, can go higher) */
  distortion?: number
  /** Oversampling factor for anti-aliasing ("none", "2x", "4x") */
  oversample?: OverSampleType
}

/**
 * Props for Filter component.
 * Biquad filter with variable rolloff.
 *
 * Note: Filter is a ToneAudioNode, not an Effect (no wet/dry).
 */
export interface FilterProps {
  /** Filter type */
  type?: BiquadFilterType
  /** Cutoff frequency in Hz */
  frequency?: Frequency
  /** Q factor (resonance) */
  Q?: Positive
  /** Gain in dB (for peaking/shelving filters) */
  gain?: Decibels
  /** Detune in cents */
  detune?: number
  /**
   * Rolloff slope in dB/octave (-12, -24, -48, -96).
   * Note: Changing rolloff rebuilds internal filter chain (constructor-only).
   */
  rolloff?: FilterRollOff
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Props for Compressor component.
 * Dynamic range compressor.
 *
 * Note: Compressor is a ToneAudioNode, not an Effect (no wet/dry).
 */
export interface CompressorProps {
  /** Threshold in dB (compression starts above this level) */
  threshold?: Decibels
  /** Compression ratio (e.g., 4 means 4:1 ratio) */
  ratio?: Positive
  /** Attack time (how quickly compression engages) */
  attack?: Time
  /** Release time (how quickly compression releases) */
  release?: Time
  /** Knee width in dB (softness of compression onset) */
  knee?: Decibels
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Props for EQ3 component.
 * Three-band equalizer with low/mid/high bands.
 *
 * Note: EQ3 is a ToneAudioNode, not an Effect (no wet/dry).
 */
export interface EQ3Props {
  /** Low band gain in dB */
  low?: Decibels
  /** Mid band gain in dB */
  mid?: Decibels
  /** High band gain in dB */
  high?: Decibels
  /** Low-mid crossover frequency */
  lowFrequency?: Frequency
  /** Mid-high crossover frequency */
  highFrequency?: Frequency
  /** Children (for effects chain) */
  children?: JSX.Element
}
