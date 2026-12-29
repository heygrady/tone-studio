import type { DrumVoice } from '@heygrady/tone-midi'
import type { EnsembleMode } from '../engineBudget.js'

/** How something rises and falls, in seconds. `sustain` is from 0 to 1. */
export interface Envelope {
  attack: number
  decay: number
  sustain: number
  release: number
}

/**
 * How an instrument sounds. How loud it is in a mix, and how much reverb it has,
 * belongs to the channel.
 */
interface AnyProfile {
  /** One line for people who choose */
  description: string
  /** The lowest and the highest MIDI note that it plays */
  range: readonly [low: number, high: number]
  /**
   * In dB. Brings every profile to about -18 LUFS, so that one sound can take
   * the place of another
   */
  level: number
}

/** A synth: oscillators, a filter and a level, as in an analog one. */
export interface SynthProfile extends AnyProfile {
  kind: 'synth'
  /** How many notes it plays at once. Default 1: a new note takes over */
  voices?: number
  oscillator: {
    type: 'sawtooth' | 'square' | 'triangle' | 'sine'
    /** How many play together, a little out of tune */
    copies: number
    /** How far the outer ones are apart, in cents */
    spread: number
  }
  /** Optional DX7-style FM synthesis parameters (uses FMOscillator when set) */
  fm?: {
    harmonicity: number
    modulationIndex: number
  }
  /** A sine one octave lower, in dB. It stays in the middle and clean */
  sub?: number
  /** Quiet high-octave shimmer layer (one octave up), in dB */
  shimmer?: number
  /** Seconds to slide to the next note, when the last one is still held */
  glide?: number
  /** Optional fast pitch-attack transient (lip-bite / zap) in semitones & seconds. */
  pitchEnv?: {
    /** Starting pitch offset in semitones (e.g. `+2`). */
    amount: number
    /** Exponential decay time back to target pitch in seconds (e.g. `0.035`). */
    decay: number
  }
  /** 0..1: scales filter envelope octave reach by MIDI velocity */
  velocityFilter?: number
  /** Subtle slow LFO pitch drift (analog warmth) */
  drift?: {
    /** Rate in Hz */
    rate: number
    /** Depth in cents */
    depth: number
  }
  /** Delayed expressive vibrato that blooms after the initial note attack */
  vibrato?: {
    /** Rate in Hz */
    rate: number
    /** Peak depth in cents */
    depth: number
    /** Seconds after attack before vibrato begins blooming */
    delay: number
  }
  /** Optional high-pass filter cutoff in Hz to carve low-end mud from non-bass parts */
  highpass?: number
  /** Optional Juno-style stereo chorus tuning (scaled by the `space` knob) */
  chorus?: {
    frequency: number
    delayTime: number
    depth: number
    wet: number
  }
  /** Optional fixed O(1) 3-tap stereo BBD ensemble (`'juno' | 'solina'`). */
  ensemble?: EnsembleMode | undefined
  /** A lowpass that opens and closes with every note */
  filter: Envelope & {
    /** Where it is when it is closed, in Hz */
    closed: number
    /** How far it opens, in octaves */
    octaves: number
    /** How much it stresses the edge. 0 is none, 8 whistles */
    resonance: number
  }
  loudness: Envelope
}

/** One of the sounds that a drum is made of. */
export interface DrumLayer {
  /**
   * `sine` falls from one pitch to another, in Hz. `metal` is six squares that
   * are out of tune with each other, over a pitch in Hz
   */
  source:
    | { sine: readonly [from: number, to: number]; fall: number }
    | { metal: number }
    | 'noise'
  /** How strong it is, beside the other layers */
  level: number
  /** Seconds until it is at a third */
  decay: number
  /** Seconds before it starts */
  wait?: number
  /** Seconds after which it is cut off, as with a noise gate */
  gate?: number
  /** Leaves out what is lower than this, in Hz */
  above?: number
  /** Leaves out what is higher than this, in Hz */
  below?: number
}

export interface Drum {
  /** In dB, beside the other drums */
  level: number
  /** Where it stands when the knob `space` is at 1. From -1 to 1. Default 0 */
  pan?: number
  /** How hard it is pushed, so that its peaks get round. Default 0 */
  drive?: number
  layers: readonly DrumLayer[]
}

/** A drum machine. Every drum is worked out once, and then played as a sample. */
export interface DrumProfile extends AnyProfile {
  kind: 'drums'
  drums: Readonly<Record<DrumVoice, Drum>>
}

/** Procedural synthesis character for an `EffectsProfile`. */
export type EffectsCharacter = 'synthwave' | 'disco' | 'prog'

/** One-shot cinematic transition effect (riser, reverse swell, sub-boom). */
export interface EffectsProfile extends AnyProfile {
  kind: 'effects'
  /** Genre-authentic synthesis character (`'synthwave'`, `'disco'`, or `'prog'`). Defaults to `'synthwave'`. */
  character?: EffectsCharacter | undefined
}

export type Profile = SynthProfile | DrumProfile | EffectsProfile
