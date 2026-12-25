/**
 * Shared prop interfaces for instrument components
 *
 * These mirror Tone.js's inheritance chain:
 * Instrument → Monophonic → Synth → ModulationSynth → FMSynth/AMSynth
 */

import type { PitchFall } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import type * as Tone from 'tone'
import type {
  Cents,
  Decibels,
  Frequency,
  NormalRange,
  Positive,
  Time,
} from 'tone/build/esm/core/type/Units.js'

/**
 * Base props for all instruments.
 * Maps to Tone.InstrumentOptions.
 */
export interface InstrumentProps {
  /** Unique ID for playing this instrument. Not needed inside a `Sound`. */
  id?: string
  /** Volume in decibels (supports reactive signals for automation) */
  volume?: Decibels
  /** Children (for effects chain) */
  children?: JSX.Element
}

/**
 * Props for monophonic instruments (single voice).
 * Maps to Tone.MonophonicOptions.
 */
export interface MonophonicProps extends InstrumentProps {
  /** Glide time between notes (portamento) */
  portamento?: Time
  /** Detune in cents */
  detune?: Cents
}

/**
 * Props for basic synth (oscillator + envelope).
 * Maps to Tone.SynthOptions.
 */
export interface SynthProps extends MonophonicProps {
  /** Oscillator options */
  oscillator?: Partial<Tone.OmniOscillatorOptions>
  /** Amplitude envelope options */
  envelope?: Partial<Tone.EnvelopeOptions>
}

/**
 * Props for modulation synths (carrier + modulator).
 * Maps to Tone.ModulationSynthOptions.
 * Used by FMSynth, AMSynth.
 */
export interface ModulationSynthProps extends SynthProps {
  /** Ratio between carrier and modulator frequencies */
  harmonicity?: Positive
  /** Modulator oscillator options */
  modulation?: Partial<Tone.OmniOscillatorOptions>
  /** Modulator envelope options */
  modulationEnvelope?: Partial<Tone.EnvelopeOptions>
}

/**
 * Props for FM synthesis.
 * Maps to Tone.FMSynthOptions.
 */
export interface FMSynthProps extends ModulationSynthProps {
  /** Amount of frequency modulation (higher = more metallic) */
  modulationIndex?: Positive
}

/**
 * Props for AM synthesis.
 * Maps to Tone.AMSynthOptions.
 * (No additional props beyond ModulationSynthProps)
 */
export type AMSynthProps = ModulationSynthProps

/**
 * Props for DuoSynth (dual voice synthesizer).
 * Maps to Tone.DuoSynthOptions.
 */
export interface DuoSynthProps extends MonophonicProps {
  /** Vibrato depth */
  vibratoAmount?: Positive
  /** Vibrato speed */
  vibratoRate?: Positive
  /** Pitch relationship between voices */
  harmonicity?: Positive
  /** Voice 0 configuration (constructor-only) */
  voice0?: Partial<Tone.MonoSynthOptions>
  /** Voice 1 configuration (constructor-only) */
  voice1?: Partial<Tone.MonoSynthOptions>
}

/**
 * Props for MembraneSynth (drum membrane physical model).
 * Maps to Tone.MembraneSynthOptions.
 * Uses InstrumentProps (not MonophonicProps) - drums don't need portamento.
 */
export interface MembraneSynthProps extends InstrumentProps {
  /** Pitch envelope decay time */
  pitchDecay?: Time
  /**
   * The pitch each hit falls from and to, in Hz, over `pitchDecay`. Every hit
   * sounds the same: the note played and `octaves` are ignored.
   */
  fall?: PitchFall
  /**
   * How many octaves above the note each hit starts.
   * Tone.js before 15.3.5 reads this as a multiple of the note instead.
   */
  octaves?: Positive
  /** Oscillator options */
  oscillator?: Partial<Tone.OmniOscillatorOptions>
  /** Amplitude envelope options */
  envelope?: Partial<Tone.EnvelopeOptions>
}

/**
 * Props for MetalSynth (metallic percussion physical model).
 * Maps to Tone.MetalSynthOptions.
 * Uses InstrumentProps (not MonophonicProps) - percussion doesn't need portamento.
 */
export interface MetalSynthProps extends InstrumentProps {
  /** Base frequency */
  frequency?: Frequency
  /** FM harmonic ratio (higher = more metallic) */
  harmonicity?: Positive
  /** FM depth (higher = harsher) */
  modulationIndex?: Positive
  /** Filter resonance frequency */
  resonance?: Frequency
  /** Pitch envelope range in octaves */
  octaves?: Positive
  /** Amplitude envelope options */
  envelope?: Partial<Tone.EnvelopeOptions>
}

/**
 * Props for PluckSynth (Karplus-Strong plucked string).
 * Maps to Tone.PluckSynthOptions.
 * Uses InstrumentProps (not MonophonicProps) - polyphonic, no portamento.
 */
export interface PluckSynthProps extends InstrumentProps {
  /** Noise burst intensity at attack */
  attackNoise?: number
  /** Low-pass damping frequency (brightness) */
  dampening?: Frequency
  /** Sustain/ring (0-1) */
  resonance?: NormalRange
}

/**
 * Props for noise synth (noise + envelope).
 * Maps to Tone.NoiseSynthOptions.
 * Uses InstrumentProps (not MonophonicProps) because noise has no pitch.
 */
export interface NoiseSynthProps extends InstrumentProps {
  /** Noise generator options */
  noise?: Partial<Tone.NoiseOptions>
  /** Amplitude envelope options */
  envelope?: Partial<Tone.EnvelopeOptions>
}
