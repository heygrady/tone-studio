/**
 * Analysis prop interfaces for @heygrady/solid-tone
 *
 * These interfaces define props for audio analysis components.
 * Analysis components tap the audio signal without modifying it.
 *
 * Key characteristics:
 * - All analysis uses polling (Web Audio limitation)
 * - updateInterval controls polling frequency (default 50ms)
 * - Callbacks receive analysis data for visualization
 */

import type { JSX } from '@solidjs/web'
import type {
  NormalRange,
  PowerOfTwo,
  Time,
} from 'tone/build/esm/core/type/Units.js'

/**
 * Base props shared by all analysis components.
 */
export interface AnalysisProps {
  /** Update interval in milliseconds (default 50ms = ~20fps) */
  updateInterval?: number
  /** Children (for audio chain) */
  children?: JSX.Element
}

/**
 * Props for Meter component.
 * RMS level metering with smoothing.
 */
export interface MeterProps extends AnalysisProps {
  /** Smoothing factor 0-1 (default 0.8) */
  smoothing?: NormalRange
  /** Return normalized 0-1 range instead of dB (default false) */
  normalRange?: boolean
  /** Number of channels to analyze (default 1) */
  channelCount?: number
  /** Callback with current level (dB or normalized depending on normalRange) */
  onLevel?: (level: number | number[]) => void
}

/**
 * Props for Analyser component.
 * FFT or waveform analysis.
 */
export interface AnalyserProps extends AnalysisProps {
  /** Analysis type: "fft" for frequency, "waveform" for time domain (constructor-only) */
  type?: 'fft' | 'waveform'
  /** FFT size (power of 2, 16-16384, default 1024) */
  size?: PowerOfTwo
  /** Smoothing factor 0-1 (default 0.8) */
  smoothing?: NormalRange
  /** Number of channels to analyze (default 1) */
  channels?: number
  /** Callback with analysis data */
  onData?: (data: Float32Array | Float32Array[]) => void
}

/**
 * Props for Waveform component.
 * Simplified waveform display.
 */
export interface WaveformProps extends AnalysisProps {
  /** Buffer size (power of 2, default 1024) */
  size?: PowerOfTwo
  /** Callback with waveform data */
  onData?: (data: Float32Array) => void
}

/**
 * Props for Follower component.
 * Envelope follower - tracks signal amplitude.
 *
 * Note: Follower is a signal processor, not a data analyzer.
 * It outputs an audio signal that follows the input amplitude.
 * Use for sidechaining or connect to a Meter to read values.
 */
export interface FollowerProps {
  /** Smoothing time (default 0.05) */
  smoothing?: Time
  /** Children (for audio chain) */
  children?: JSX.Element
}
