import * as Tone from 'tone'
import {
  WASM_SYNTH_PARAM_ID,
  type WasmSynthCoreName,
  type WasmSynthParam,
  type WorkletMessage,
} from './worklet.js'

/** Structural MIDI event matching `@heygrady/tone-midi`'s `Midi` union. */
export type WasmMidiEvent =
  | {
      readonly kind: 'on'
      readonly at: number
      readonly note: number
      readonly loudness: number
    }
  | {
      readonly kind: 'off'
      readonly at: number
      readonly note: number
    }

/** Standard studio knob names mapped directly onto WASM core parameters. */
export type WasmKnob = 'tone' | 'decay' | 'color' | 'space'

/** Minimal synth profile fields needed to instantiate a WASM synth core. */
export interface WasmSynthProfileLike {
  readonly range: readonly [low: number, high: number]
  readonly level: number
  readonly voices?: number
}

/** Structural `Instrument` contract matching `@heygrady/tone-rack`. */
export interface WasmInstrument {
  readonly play: (midi: WasmMidiEvent) => void
  readonly turn: (knob: WasmKnob, value: number, over?: number) => void
  readonly output: Tone.ToneAudioNode
  readonly dispose: () => void
  /**
   * Optional hot-swap hook used by `RigConsole` to switch WASM cores/presets
   * in-place without tearing down the `AudioWorkletNode`. Returns `true` when
   * handled in-place, or `false` when the host should fall back to Web Audio.
   */
  readonly reconfigure?: (
    profile: WasmSynthProfileLike,
    profileName: string
  ) => boolean
}

/** Minimal `AudioWorkletNode` surface for real browsers and unit test mocks. */
export interface WorkletNodeLike {
  readonly port: {
    postMessage: (message: WorkletMessage) => void
  }
  connect: (destination: AudioNode) => unknown
  disconnect: () => void
}

/** Default mapping from studio synth profile names to Rust/WASM synth cores. */
export const WASM_CORE_PROFILE_MAP: Readonly<
  Record<string, WasmSynthCoreName>
> = {
  'cinema-strings': 'va-supersaw',
  'hybrid-strings': 'va-supersaw',
  'analog-brass': 'va-supersaw',
  'cs80-sweep': 'va-supersaw',
  'warm-pad': 'va-supersaw',
  'juno-poly': 'va-supersaw',
  'prophet-brass': 'va-supersaw',
  'trance-pluck': 'va-supersaw',
  'neon-lead': 'mono-lead',
  'sync-scream': 'mono-lead',
  'pwm-flute': 'mono-lead',
  'glass-pluck': 'fm-dx',
  'dream-bell': 'fm-dx',
  'dx7-ep': 'fm-dx',
  'fm-glass-lead': 'fm-dx',
  'fm-marimba': 'fm-dx',
  'modular-arp': 'wavetable',
  'formant-vox': 'wavetable',
  'glass-pad': 'wavetable',
  'chip-pulse': 'wavetable',
  'analog-harp': 'wavetable',
  'moog-bass': 'mono-bass',
  'sh101-bass': 'mono-bass',
  'acid-303': 'mono-bass',
  'sub-drone': 'mono-bass',
  'rolling-saw': 'mono-bass',
  'reese-dark': 'mono-bass',
  'fm-bass': 'fm-dx',
  'slap-bass': 'fm-dx',
  'funk-strat': 'plucked-string',
  'gilmour-lead': 'plucked-string',
  'pink-arp-guitar': 'plucked-string',
  'funk-clav': 'plucked-string',
  'electric-sitar': 'plucked-string',
  'nylon-pluck': 'plucked-string',
  'hammond-b3': 'drawbar-organ',
  'farfisa-prog': 'drawbar-organ',
  'disco-organ': 'drawbar-organ',
  'rhodes-suitcase': 'fm-dx',
}

/** Per-profile WASM synth preset shaping envelope, filter sweep, and glide. */
export interface WasmProfilePreset {
  readonly core: WasmSynthCoreName
  readonly params: Readonly<Partial<Record<WasmSynthParam, number>>>
  /** Optional preset gain trim in dB on top of `WASM_CORE_GAIN_OFFSET_DB[core]`. */
  readonly gainTrimDb?: number
}

/**
 * Curated per-profile presets so every mapped studio profile has its own
 * distinct envelope swell, filter sweep, resonance, expression, and glide.
 */
export const WASM_PROFILE_PRESETS: Readonly<Record<string, WasmProfilePreset>> =
  {
    'cinema-strings': {
      core: 'va-supersaw',
      params: {
        tone: 0.5,
        decay: 0.68,
        color: 0.55,
        space: 0.85,
        attack: 0.68,
        sustain: 0.88,
        filterEnv: 0.2,
        resonance: 0.12,
        drift: 0.35,
        velocityFilter: 0.25,
      },
      gainTrimDb: -1.2,
    },
    'hybrid-strings': {
      core: 'va-supersaw',
      params: {
        tone: 0.52,
        decay: 0.66,
        color: 0.5,
        space: 0.82,
        attack: 0.56,
        sustain: 0.85,
        filterEnv: 0.3,
        resonance: 0.15,
        vibrato: 0.22,
        vibratoDelay: 0.45,
        drift: 0.3,
        velocityFilter: 0.3,
      },
      gainTrimDb: 0.2,
    },
    'warm-pad': {
      core: 'va-supersaw',
      params: {
        tone: 0.44,
        decay: 0.72,
        color: 0.35,
        space: 0.88,
        attack: 0.62,
        sustain: 0.9,
        filterEnv: 0.18,
        resonance: 0.1,
        drift: 0.45,
        velocityFilter: 0.2,
      },
      gainTrimDb: -1.3,
    },
    'juno-poly': {
      core: 'va-supersaw',
      params: {
        tone: 0.54,
        decay: 0.52,
        color: 0.48,
        space: 0.78,
        attack: 0.04,
        sustain: 0.58,
        filterEnv: 0.62,
        resonance: 0.24,
        drift: 0.35,
        velocityFilter: 0.55,
      },
      gainTrimDb: 2.0,
    },
    'prophet-brass': {
      core: 'va-supersaw',
      params: {
        tone: 0.56,
        decay: 0.56,
        color: 0.62,
        space: 0.74,
        attack: 0.14,
        sustain: 0.72,
        filterEnv: 0.72,
        resonance: 0.28,
        pitchEnv: 0.04,
        drift: 0.48,
        velocityFilter: 0.6,
      },
      gainTrimDb: 2.2,
    },
    'dx7-ep': {
      core: 'fm-dx',
      params: {
        tone: 0.54,
        decay: 0.65,
        color: 0.48,
        space: 0.7,
        attack: 0.01,
        sustain: 0.36,
        velocityFilter: 0.55,
        drift: 0.15,
      },
      gainTrimDb: 1.6,
    },
    'glass-pad': {
      core: 'wavetable',
      params: {
        tone: 0.56,
        decay: 0.7,
        color: 0.35,
        space: 0.86,
        attack: 0.48,
        sustain: 0.86,
        filterEnv: 0.42,
        resonance: 0.22,
        vibrato: 0.2,
        vibratoDelay: 0.5,
        drift: 0.35,
        velocityFilter: 0.4,
      },
      gainTrimDb: -0.4,
    },
    'analog-brass': {
      core: 'va-supersaw',
      params: {
        tone: 0.58,
        decay: 0.58,
        color: 0.6,
        space: 0.72,
        attack: 0.24,
        sustain: 0.72,
        filterEnv: 0.78,
        resonance: 0.3,
        vibrato: 0.32,
        vibratoDelay: 0.42,
        velocityFilter: 0.6,
        pitchEnv: 0.06,
        drift: 0.45,
      },
      gainTrimDb: 1.7,
    },
    'cs80-sweep': {
      core: 'va-supersaw',
      params: {
        tone: 0.6,
        decay: 0.62,
        color: 0.68,
        space: 0.76,
        attack: 0.36,
        sustain: 0.8,
        filterEnv: 0.86,
        resonance: 0.36,
        vibrato: 0.5,
        vibratoDelay: 0.38,
        velocityFilter: 0.75,
        pitchEnv: 0.05,
        drift: 0.55,
      },
      gainTrimDb: 2.4,
    },
    'neon-lead': {
      core: 'mono-lead',
      params: {
        tone: 0.62,
        decay: 0.56,
        color: 0.55,
        space: 0.64,
        attack: 0.03,
        sustain: 0.82,
        filterEnv: 0.55,
        glide: 0.16,
        resonance: 0.26,
        vibrato: 0.4,
        vibratoDelay: 0.46,
        velocityFilter: 0.55,
        pitchEnv: 0.08,
        drift: 0.35,
      },
      gainTrimDb: 3.0,
    },
    'sync-scream': {
      core: 'mono-lead',
      params: {
        tone: 0.66,
        decay: 0.54,
        color: 0.78,
        space: 0.58,
        attack: 0.015,
        sustain: 0.78,
        filterEnv: 0.78,
        glide: 0.14,
        resonance: 0.24,
        vibrato: 0.3,
        vibratoDelay: 0.48,
        velocityFilter: 0.7,
        pitchEnv: 0.06,
        drift: 0.2,
      },
      gainTrimDb: 3.9,
    },
    'pwm-flute': {
      core: 'mono-lead',
      params: {
        tone: 0.52,
        decay: 0.62,
        color: 0.18,
        space: 0.72,
        attack: 0.18,
        sustain: 0.85,
        filterEnv: 0.25,
        glide: 0.18,
        resonance: 0.12,
        vibrato: 0.36,
        vibratoDelay: 0.42,
        velocityFilter: 0.45,
        pitchEnv: 0.06,
        drift: 0.35,
      },
      gainTrimDb: -5.8,
    },
    'glass-pluck': {
      core: 'fm-dx',
      params: {
        tone: 0.64,
        decay: 0.34,
        color: 0.62,
        space: 0.68,
        attack: 0.01,
        sustain: 0.14,
        filterEnv: 0.5,
        drift: 0.15,
      },
      gainTrimDb: 5.7,
    },
    'dream-bell': {
      core: 'fm-dx',
      params: {
        tone: 0.62,
        decay: 0.48,
        color: 0.42,
        space: 0.74,
        attack: 0.008,
        sustain: 0.28,
        filterEnv: 0.45,
        vibrato: 0.16,
        vibratoDelay: 0.45,
        drift: 0.2,
      },
      gainTrimDb: 0.1,
    },
    'fm-glass-lead': {
      core: 'fm-dx',
      params: {
        tone: 0.64,
        decay: 0.58,
        color: 0.68,
        space: 0.68,
        attack: 0.012,
        sustain: 0.72,
        filterEnv: 0.6,
        vibrato: 0.34,
        vibratoDelay: 0.36,
        velocityFilter: 0.65,
        pitchEnv: 0.1,
        drift: 0.2,
      },
      gainTrimDb: 4.4,
    },
    'modular-arp': {
      core: 'wavetable',
      params: {
        tone: 0.62,
        decay: 0.36,
        color: 0.72,
        space: 0.62,
        attack: 0.02,
        sustain: 0.32,
        filterEnv: 0.65,
        resonance: 0.26,
        velocityFilter: 0.45,
      },
      gainTrimDb: 4.3,
    },
    'trance-pluck': {
      core: 'va-supersaw',
      params: {
        tone: 0.64,
        decay: 0.28,
        color: 0.65,
        space: 0.68,
        attack: 0.008,
        sustain: 0.16,
        filterEnv: 0.72,
        resonance: 0.22,
        pitchEnv: 0,
        velocityFilter: 0.55,
      },
      gainTrimDb: 0.9,
    },
    'fm-marimba': {
      core: 'fm-dx',
      params: {
        tone: 0.6,
        decay: 0.22,
        color: 0.34,
        space: 0.56,
        attack: 0.005,
        sustain: 0.06,
        pitchEnv: 0,
        velocityFilter: 0.5,
        drift: 0.1,
      },
      gainTrimDb: 2.6,
    },
    'chip-pulse': {
      core: 'wavetable',
      params: {
        tone: 0.68,
        decay: 0.18,
        color: 0.92,
        space: 0.48,
        attack: 0.004,
        sustain: 0.22,
        filterEnv: 0.55,
        resonance: 0.18,
        pitchEnv: 0,
        velocityFilter: 0.45,
      },
      gainTrimDb: 4.4,
    },
    'analog-harp': {
      core: 'wavetable',
      params: {
        tone: 0.58,
        decay: 0.58,
        color: 0.28,
        space: 0.74,
        attack: 0.012,
        sustain: 0.24,
        filterEnv: 0.48,
        resonance: 0.2,
        pitchEnv: 0,
        drift: 0.25,
        vibrato: 0.12,
        vibratoDelay: 0.48,
        velocityFilter: 0.45,
      },
      gainTrimDb: -2.7,
    },
    'formant-vox': {
      core: 'wavetable',
      params: {
        tone: 0.56,
        decay: 0.6,
        color: 0.62,
        space: 0.7,
        attack: 0.14,
        sustain: 0.82,
        filterEnv: 0.62,
        resonance: 0.52,
        vibrato: 0.42,
        vibratoDelay: 0.36,
        velocityFilter: 0.55,
        drift: 0.35,
      },
      gainTrimDb: 10.2,
    },
    'moog-bass': {
      core: 'mono-bass',
      params: {
        tone: 0.5,
        decay: 0.46,
        color: 0.45,
        space: 0.08,
        attack: 0.01,
        sustain: 0.65,
        filterEnv: 0.72,
        resonance: 0.42,
        glide: 0.14,
        pitchEnv: 0.08,
        velocityFilter: 0.55,
        drift: 0.25,
      },
      gainTrimDb: 1.7,
    },
    'sh101-bass': {
      core: 'mono-bass',
      params: {
        tone: 0.52,
        decay: 0.42,
        color: 0.62,
        space: 0.06,
        attack: 0.005,
        sustain: 0.52,
        filterEnv: 0.7,
        resonance: 0.4,
        glide: 0.08,
        pitchEnv: 0.04,
        velocityFilter: 0.68,
      },
      gainTrimDb: 2.7,
    },
    'acid-303': {
      core: 'mono-bass',
      params: {
        tone: 0.56,
        decay: 0.34,
        color: 0.72,
        space: 0.08,
        attack: 0.004,
        sustain: 0.42,
        filterEnv: 0.72,
        resonance: 0.58,
        glide: 0.2,
        pitchEnv: 0,
        velocityFilter: 0.65,
      },
      gainTrimDb: 4.2,
    },
    'sub-drone': {
      core: 'mono-bass',
      params: {
        tone: 0.26,
        decay: 0.72,
        color: 0.06,
        space: 0.04,
        attack: 0.015,
        sustain: 0.88,
        filterEnv: 0.22,
        resonance: 0.12,
        glide: 0.22,
        velocityFilter: 0.25,
      },
      gainTrimDb: -1.9,
    },
    'rolling-saw': {
      core: 'mono-bass',
      params: {
        tone: 0.54,
        decay: 0.48,
        color: 0.58,
        space: 0.1,
        attack: 0.006,
        sustain: 0.72,
        filterEnv: 0.68,
        resonance: 0.34,
        glide: 0.06,
        pitchEnv: 0,
        velocityFilter: 0.55,
      },
      gainTrimDb: -2.5,
    },
    'reese-dark': {
      core: 'mono-bass',
      params: {
        tone: 0.5,
        decay: 0.64,
        color: 0.92,
        space: 0.72,
        attack: 0.012,
        sustain: 0.84,
        filterEnv: 0.58,
        resonance: 0.38,
        glide: 0.18,
        velocityFilter: 0.58,
        drift: 0.4,
      },
      gainTrimDb: -1.4,
    },
    'fm-bass': {
      core: 'fm-dx',
      params: {
        tone: 0.54,
        decay: 0.44,
        color: 0.78,
        space: 0.08,
        attack: 0.005,
        sustain: 0.62,
        filterEnv: 0.6,
        glide: 0.08,
        velocityFilter: 0.65,
      },
      gainTrimDb: -2.0,
    },
    'slap-bass': {
      core: 'fm-dx',
      params: {
        tone: 0.58,
        decay: 0.32,
        color: 0.92,
        space: 0.1,
        attack: 0.004,
        sustain: 0.45,
        filterEnv: 0.72,
        glide: 0.04,
        pitchEnv: 0.04,
        velocityFilter: 0.75,
      },
      gainTrimDb: -2.4,
    },
    'funk-strat': {
      core: 'plucked-string',
      params: {
        tone: 0.76,
        decay: 0.22,
        color: 0.62,
        space: 0.45,
        attack: 0.01,
        sustain: 0.18,
        resonance: 0.52,
        filterEnv: 0.65,
        velocityFilter: 0.75,
        drift: 0.12,
      },
      gainTrimDb: -2.0,
    },
    'gilmour-lead': {
      core: 'plucked-string',
      params: {
        tone: 0.64,
        decay: 0.82,
        color: 0.34,
        space: 0.55,
        attack: 0.015,
        sustain: 0.88,
        resonance: 0.48,
        filterEnv: 0.45,
        glide: 0.12,
        vibrato: 0.45,
        vibratoDelay: 0.32,
        velocityFilter: 0.55,
        pitchEnv: 0.08,
        drift: 0.22,
      },
      gainTrimDb: 4.4,
    },
    'pink-arp-guitar': {
      core: 'plucked-string',
      params: {
        tone: 0.68,
        decay: 0.64,
        color: 0.42,
        space: 0.72,
        attack: 0.012,
        sustain: 0.52,
        resonance: 0.35,
        filterEnv: 0.4,
        velocityFilter: 0.58,
        drift: 0.18,
      },
      gainTrimDb: 1.5,
    },
    'funk-clav': {
      core: 'plucked-string',
      params: {
        tone: 0.84,
        decay: 0.26,
        color: 0.86,
        space: 0.38,
        attack: 0.005,
        sustain: 0.22,
        resonance: 0.68,
        filterEnv: 0.75,
        velocityFilter: 0.85,
        drift: 0.08,
      },
      gainTrimDb: -0.2,
    },
    'electric-sitar': {
      core: 'plucked-string',
      params: {
        tone: 0.78,
        decay: 0.72,
        color: 0.92,
        space: 0.52,
        attack: 0.01,
        sustain: 0.88,
        resonance: 0.82,
        filterEnv: 0.6,
        glide: 0.18,
        velocityFilter: 0.62,
        drift: 0.25,
      },
      gainTrimDb: 7.7,
    },
    'nylon-pluck': {
      core: 'plucked-string',
      params: {
        tone: 0.38,
        decay: 0.52,
        color: 0.14,
        space: 0.48,
        attack: 0.015,
        sustain: 0.3,
        resonance: 0.28,
        filterEnv: 0.3,
        velocityFilter: 0.45,
        drift: 0.14,
      },
      gainTrimDb: -1.4,
    },
    'hammond-b3': {
      core: 'drawbar-organ',
      params: {
        tone: 0.62,
        decay: 0.35,
        color: 0.48,
        space: 0.55,
        attack: 0.01,
        sustain: 0.96,
        filterEnv: 0.35,
        resonance: 0.72,
        velocityFilter: 0.3,
        drift: 0.12,
      },
      gainTrimDb: 0.5,
    },
    'farfisa-prog': {
      core: 'drawbar-organ',
      params: {
        tone: 0.78,
        decay: 0.28,
        color: 0.96,
        space: 0.42,
        attack: 0.008,
        sustain: 0.95,
        filterEnv: 0.15,
        resonance: 0.3,
        vibrato: 0.55,
        vibratoDelay: 0.18,
        velocityFilter: 0.22,
        drift: 0.18,
      },
      gainTrimDb: 0.5,
    },
    'disco-organ': {
      core: 'drawbar-organ',
      params: {
        tone: 0.72,
        decay: 0.24,
        color: 0.76,
        space: 0.48,
        attack: 0.006,
        sustain: 0.88,
        filterEnv: 0.55,
        resonance: 0.35,
        velocityFilter: 0.38,
        drift: 0.1,
      },
      gainTrimDb: 1.0,
    },
    'rhodes-suitcase': {
      core: 'fm-dx',
      params: {
        tone: 0.48,
        decay: 0.72,
        color: 0.42,
        space: 0.62,
        attack: 0.008,
        sustain: 0.45,
        velocityFilter: 0.72,
        drift: 0.16,
      },
      gainTrimDb: 1.0,
    },
  }

/**
 * Per-core gain calibration (in dB), layered on top of the exact inverse of
 * `lib.rs`'s `norm = 1 / max(1, max_voices * 0.45)`. Measured RMS for a 3-note
 * chord at `tone: 0.65, velocity: 0.8` lands cleanly in `-15..-9 dBFS` across
 * all presets and cores (matching Web Audio `createSynth` within ±2 dB).
 */
export const WASM_CORE_GAIN_OFFSET_DB: Readonly<
  Record<WasmSynthCoreName, number>
> = {
  'va-supersaw': 6,
  'fm-dx': -7,
  wavetable: 1,
  'mono-bass': 0,
  'mono-lead': 6.3,
  'plucked-string': 11.5,
  'drawbar-organ': 0,
}

/** Return whether a WASM synth core renders as a single monophonic voice. */
export function isMonoWasmCore(core: WasmSynthCoreName): boolean {
  return core === 'mono-lead' || core === 'mono-bass'
}

/** Resolve the voice count sent to `lib.rs` (`1` for mono cores, capped at `6` for `plucked-string`). */
export function resolveWasmMaxVoices(
  core: WasmSynthCoreName,
  voices?: number
): number {
  if (isMonoWasmCore(core)) return 1
  const cap = core === 'plucked-string' ? 6 : 16
  return Math.max(1, Math.min(cap, Math.round(voices ?? 8)))
}

/**
 * Exact dB compensation for `lib.rs`'s per-voice normalization:
 * mono cores use constant `norm = 0.95` (`0 dB`), while poly cores use
 * `norm = 1 / max(1, maxVoices * 0.45)`.
 */
export function computeWasmVoiceNormDb(
  core: WasmSynthCoreName,
  maxVoices: number
): number {
  if (isMonoWasmCore(core)) return 0
  return 20 * Math.log10(Math.max(1, maxVoices * 0.45))
}

const WASM_KNOB_NAMES: readonly WasmKnob[] = ['tone', 'decay', 'color', 'space']

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5

/**
 * Resolve the effective WASM parameter value for a studio macro knob.
 *
 * When a preset explicitly defines a base value for `knob` (e.g. `color`
 * selecting wavetable morph, `mono-lead` flute/saw/sync mode, or FM index),
 * the rig/automation knob modulates smoothly around that preset base instead
 * of clobbering the preset's synthesis identity.
 */
export function resolveWasmKnobValue(
  knob: WasmKnob,
  rigValue: number,
  presetParams?: Readonly<Partial<Record<WasmSynthParam, number>>>
): number {
  const clampedRig = clamp01(rigValue)
  const base = presetParams?.[knob]
  if (base === undefined || !Number.isFinite(base)) return clampedRig
  const reach = knob === 'color' ? 0.24 : 0.35
  return clamp01(base + (clampedRig - 0.5) * reach)
}

/** Immediate send threshold in milliseconds before falling back to `setTimeout`. */
const IMMEDIATE_THRESHOLD_MS = 4
/** Default processor name registered by app worklet wrappers. */
const DEFAULT_PROCESSOR_NAME = 'tone-synth'
/** Control-rate ramp slice duration in milliseconds for smooth `turn(..., over)` ramps. */
const KNOB_RAMP_SLICE_MS = 16
/** Minimum `over` duration in seconds before interpolating knob ramps. */
const KNOB_RAMP_MIN_SEC = 0.02
/** Canonical compiled `wasm/tone_synth.wasm` size in bytes. */
export const WASM_SYNTH_BUNDLE_BYTES = 20_503
/** Canonical UI display badge for the compiled WASM synth binary. */
export const WASM_SYNTH_BUNDLE_LABEL = '20.5 KB (6.8 KB gz)'

/**
 * Return the recommended Rust/WASM synth core for a studio synth profile name,
 * or `undefined` when the profile should stay on Web Audio (e.g. bass/drums).
 */
export function selectWasmCore(
  profileName: string,
  overrides?: Readonly<Record<string, WasmSynthCoreName>>
): WasmSynthCoreName | undefined {
  if (overrides !== undefined && Object.hasOwn(overrides, profileName)) {
    return overrides[profileName]
  }
  if (Object.hasOwn(WASM_CORE_PROFILE_MAP, profileName)) {
    return WASM_CORE_PROFILE_MAP[profileName]
  }
  return undefined
}

export interface CreateWasmSynthOptions {
  /** Compiled `tone_synth.wasm` module or bytes (pass a fresh `.slice(0)` if raw `ArrayBuffer`). */
  readonly wasmBytes: ArrayBuffer | WebAssembly.Module
  /** Active Rust/WASM synth core. */
  readonly core: WasmSynthCoreName
  /** Profile range, level (dB), and optional voice count. */
  readonly profile: WasmSynthProfileLike
  /** Optional initial preset params (applied immediately after `init`). */
  readonly presetParams?:
    | Readonly<Partial<Record<WasmSynthParam, number>>>
    | undefined
  /** Optional resolver enabling in-place `reconfigure(profile, profileName)` hot-swaps. */
  readonly resolveReconfigure?: (profileName: string) =>
    | {
        readonly core: WasmSynthCoreName
        readonly presetParams?:
          | Readonly<Partial<Record<WasmSynthParam, number>>>
          | undefined
        readonly gainOffsetDb: number
      }
    | undefined
  /** Registered `AudioWorkletProcessor` name. Default `'tone-synth'`. */
  readonly processorName?: string | undefined
  /** Optional `BaseAudioContext` override (defaults to `Tone.getContext().rawContext`). */
  readonly context?: BaseAudioContext | undefined
  /** Optional per-instance gain offset in dB (defaults to `WASM_CORE_GAIN_OFFSET_DB[core]`). */
  readonly gainOffsetDb?: number | undefined
  /** Optional clock reader in seconds (defaults to `Tone.getContext().currentTime`). */
  readonly now?: (() => number) | undefined
  /** Optional DI factory for creating the worklet node (used by unit tests). */
  readonly createWorkletNode?:
    | ((context: BaseAudioContext, processorName: string) => WorkletNodeLike)
    | undefined
}

/**
 * Wrap a Rust/WASM `AudioWorkletNode` in the studio `Instrument` contract.
 * Bridges audio into a calibrated `Tone.Volume`, enforces `profile.range`,
 * schedules note events cleanly with tracked timers, and maps all 4 studio
 * knobs to WASM parameters.
 */
export function createWasmSynth(
  options: CreateWasmSynthOptions
): WasmInstrument {
  const {
    wasmBytes,
    core,
    profile,
    processorName = DEFAULT_PROCESSOR_NAME,
    gainOffsetDb = WASM_CORE_GAIN_OFFSET_DB[core],
  } = options

  const toneContext = Tone.getContext()
  const rawContext =
    options.context ?? (toneContext.rawContext as BaseAudioContext)
  const getNow = options.now ?? (() => toneContext.currentTime)
  let [lowNote, highNote] = profile.range
  let activeCore = core
  let maxVoices = resolveWasmMaxVoices(activeCore, profile.voices)
  const output = new Tone.Volume(
    profile.level + computeWasmVoiceNormDb(activeCore, maxVoices) + gainOffsetDb
  )
  const pendingTimers = new Set<ReturnType<typeof setTimeout>>()

  let activePresetParams = options.presetParams
  const lastKnobs: Partial<Record<WasmKnob, number>> = {}
  const currentResolvedKnobs: Partial<Record<WasmKnob, number>> = {}
  const knobRampTimers = new Map<WasmKnob, ReturnType<typeof setInterval>>()
  let disposed = false
  let workletNode: WorkletNodeLike | undefined

  const cancelKnobRamp = (knob: WasmKnob) => {
    const timer = knobRampTimers.get(knob)
    if (timer !== undefined) {
      clearInterval(timer)
      knobRampTimers.delete(knob)
    }
  }

  const cancelAllKnobRamps = () => {
    for (const timer of knobRampTimers.values()) clearInterval(timer)
    knobRampTimers.clear()
  }

  const post = (message: WorkletMessage) => {
    if (disposed || workletNode === undefined) return
    workletNode.port.postMessage(message)
  }

  try {
    if (options.createWorkletNode !== undefined) {
      workletNode = options.createWorkletNode(rawContext, processorName)
      workletNode.connect(output.input as unknown as AudioNode)
    } else if (options.context === undefined) {
      // Tone.js v15 wraps the native AudioContext in standardized-audio-context.
      // Use toneContext.createAudioWorkletNode so the node matches Tone.connect().
      const node = toneContext.createAudioWorkletNode(processorName, {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      })
      Tone.connect(node as unknown as AudioNode, output)
      workletNode = node as unknown as WorkletNodeLike
    } else {
      const node = new AudioWorkletNode(rawContext, processorName, {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      })
      Tone.connect(node as unknown as AudioNode, output)
      workletNode = node as unknown as WorkletNodeLike
    }
  } catch (err) {
    output.dispose()
    throw err
  }

  post({
    type: 'init',
    wasmBytes,
    core,
    maxVoices,
    sampleRate: rawContext.sampleRate,
  })

  if (options.presetParams !== undefined) {
    for (const [param, value] of Object.entries(options.presetParams)) {
      if (value !== undefined && param in WASM_SYNTH_PARAM_ID) {
        post({
          type: 'setParam',
          param: param as WasmSynthParam,
          value: Math.max(0, Math.min(1, value)),
        })
      }
    }
  }

  const schedule = (at: number, run: () => void) => {
    if (disposed || workletNode === undefined) return
    const delayMs = Math.max(0, (at - getNow()) * 1000)
    if (delayMs <= IMMEDIATE_THRESHOLD_MS) {
      run()
      return
    }
    const timer = setTimeout(() => {
      pendingTimers.delete(timer)
      if (!disposed) run()
    }, delayMs)
    pendingTimers.add(timer)
  }

  return {
    output,

    reconfigure(nextProfile, nextProfileName) {
      if (disposed || options.resolveReconfigure === undefined) return false
      const resolved = options.resolveReconfigure(nextProfileName)
      if (resolved === undefined) return false
      for (const timer of pendingTimers) {
        clearTimeout(timer)
      }
      pendingTimers.clear()
      cancelAllKnobRamps()
      ;[lowNote, highNote] = nextProfile.range
      activeCore = resolved.core
      activePresetParams = resolved.presetParams
      maxVoices = resolveWasmMaxVoices(activeCore, nextProfile.voices)
      output.volume.value =
        nextProfile.level +
        computeWasmVoiceNormDb(activeCore, maxVoices) +
        resolved.gainOffsetDb
      post({
        type: 'reconfigure',
        core: resolved.core,
        maxVoices,
        sampleRate: rawContext.sampleRate,
      })
      if (activePresetParams !== undefined) {
        for (const [param, value] of Object.entries(activePresetParams)) {
          if (
            value !== undefined &&
            param in WASM_SYNTH_PARAM_ID &&
            !(WASM_KNOB_NAMES as readonly string[]).includes(param)
          ) {
            post({
              type: 'setParam',
              param: param as WasmSynthParam,
              value: clamp01(value),
            })
          }
        }
      }
      for (const knob of WASM_KNOB_NAMES) {
        const rigVal = lastKnobs[knob]
        const effective =
          rigVal !== undefined
            ? resolveWasmKnobValue(knob, rigVal, activePresetParams)
            : activePresetParams?.[knob] !== undefined
              ? clamp01(activePresetParams[knob])
              : undefined
        if (effective !== undefined) {
          currentResolvedKnobs[knob] = effective
          post({ type: 'setParam', param: knob, value: effective })
        }
      }
      return true
    },

    play(midi) {
      if (disposed || midi.note < lowNote || midi.note > highNote) return
      if (midi.kind === 'on') {
        const velocity =
          midi.loudness > 1
            ? Math.min(1, midi.loudness / 127)
            : Math.max(0, midi.loudness)
        schedule(midi.at, () => {
          post({ type: 'noteOn', midiNote: midi.note, velocity })
        })
      } else {
        schedule(midi.at, () => {
          post({ type: 'noteOff', midiNote: midi.note })
        })
      }
    },

    turn(knob, value, over = 0) {
      if (disposed) return
      const param: WasmSynthParam = knob
      if (!(param in WASM_SYNTH_PARAM_ID)) return
      lastKnobs[knob] = value
      const target = resolveWasmKnobValue(knob, value, activePresetParams)
      cancelKnobRamp(knob)
      const from = currentResolvedKnobs[knob]
      if (
        Number.isFinite(over) &&
        over > KNOB_RAMP_MIN_SEC &&
        from !== undefined &&
        Math.abs(target - from) > 1e-4
      ) {
        const steps = Math.max(
          2,
          Math.min(20, Math.round((over * 1000) / KNOB_RAMP_SLICE_MS))
        )
        const intervalMs = Math.max(4, Math.round((over * 1000) / steps))
        let step = 0
        const timer = setInterval(() => {
          if (disposed) {
            cancelKnobRamp(knob)
            return
          }
          step += 1
          const t = Math.min(1, step / steps)
          const next = from + (target - from) * t
          currentResolvedKnobs[knob] = next
          post({ type: 'setParam', param, value: next })
          if (step >= steps) cancelKnobRamp(knob)
        }, intervalMs)
        knobRampTimers.set(knob, timer)
        return
      }
      currentResolvedKnobs[knob] = target
      post({ type: 'setParam', param, value: target })
    },

    dispose() {
      if (disposed) return
      disposed = true
      for (const timer of pendingTimers) {
        clearTimeout(timer)
      }
      pendingTimers.clear()
      cancelAllKnobRamps()
      if (workletNode !== undefined) {
        try {
          workletNode.port.postMessage({ type: 'allNotesOff' })
          workletNode.port.postMessage({ type: 'dispose' })
          workletNode.disconnect()
        } catch {
          // Ignore teardown errors on already-closed contexts.
        }
        workletNode = undefined
      }
      output.dispose()
    },
  }
}

/** Factory signature compatible with `<Soundtrack synthFactory={...} />`. */
export type WasmSynthFactory = (
  profile: WasmSynthProfileLike,
  profileName: string
) => WasmInstrument | undefined

export interface PrepareWasmSynthEngineOptions {
  /** Bundler URL for the app's `AudioWorkletProcessor` wrapper module. */
  readonly workletUrl: string | URL
  /** Bundler URL for `tone_synth.wasm`. */
  readonly wasmUrl: string | URL
  /** Optional `BaseAudioContext` override (defaults to `Tone.getContext().rawContext`). */
  readonly context?: BaseAudioContext | undefined
  /** Registered `AudioWorkletProcessor` name. Default `'tone-synth'`. */
  readonly processorName?: string | undefined
  /** Optional profile-to-core overrides layered over `WASM_CORE_PROFILE_MAP`. */
  readonly coreMap?: Readonly<Record<string, WasmSynthCoreName>> | undefined
  /** Optional gain offsets per core in dB. */
  readonly gainOffsetsDb?:
    | Partial<Record<WasmSynthCoreName, number>>
    | undefined
}

const loadedWorklets = new WeakMap<BaseAudioContext, Set<string>>()
const wasmByteCache = new Map<string, Promise<ArrayBuffer>>()

function fetchWasmBytes(url: string): Promise<ArrayBuffer> {
  const existing = wasmByteCache.get(url)
  if (existing !== undefined) return existing
  const pending = fetch(url).then((res) => {
    if (!res.ok) {
      throw new Error(
        `Failed to fetch WASM synth binary (${res.status}): ${url}`
      )
    }
    return res.arrayBuffer()
  })
  wasmByteCache.set(url, pending)
  pending.catch(() => {
    wasmByteCache.delete(url)
  })
  return pending
}

const wasmModuleCache = new Map<
  string,
  Promise<WebAssembly.Module | ArrayBuffer>
>()

function fetchCompiledWasm(
  url: string
): Promise<WebAssembly.Module | ArrayBuffer> {
  const existing = wasmModuleCache.get(url)
  if (existing !== undefined) return existing
  const pending = fetchWasmBytes(url).then(async (bytes) => {
    if (typeof WebAssembly.compile === 'function') {
      try {
        return await WebAssembly.compile(bytes)
      } catch {
        // Fallback to raw bytes if compile() is unavailable or rejected.
        return bytes
      }
    }
    return bytes
  })
  wasmModuleCache.set(url, pending)
  pending.catch(() => {
    wasmModuleCache.delete(url)
  })
  return pending
}

/**
 * Load the app's `tone-synth` `AudioWorklet` module once per `AudioContext`,
 * fetch & compile `tone_synth.wasm` once into a reusable `WebAssembly.Module`,
 * and return a reusable `WasmSynthFactory` ready to pass into
 * `<Soundtrack synthFactory={...} />`.
 *
 * Returns `undefined` when `AudioWorklet` is unavailable (e.g. offline/SSR).
 */
export async function prepareWasmSynthEngine(
  options: PrepareWasmSynthEngineOptions
): Promise<WasmSynthFactory | undefined> {
  const toneContext = Tone.getContext()
  const rawContext =
    options.context ?? (toneContext.rawContext as BaseAudioContext)
  if (rawContext.audioWorklet === undefined) {
    return undefined
  }

  const workletHref = String(options.workletUrl)
  const wasmHref = String(options.wasmUrl)

  let loaded = loadedWorklets.get(rawContext)
  if (loaded === undefined) {
    loaded = new Set()
    loadedWorklets.set(rawContext, loaded)
  }
  if (!loaded.has(workletHref)) {
    if (options.context === undefined) {
      await toneContext.addAudioWorkletModule(workletHref)
    } else {
      await rawContext.audioWorklet.addModule(workletHref)
    }
    loaded.add(workletHref)
  }

  const compiledWasm = await fetchCompiledWasm(wasmHref)
  const processorName = options.processorName ?? DEFAULT_PROCESSOR_NAME

  const resolveForProfile = (profileName: string) => {
    const core = selectWasmCore(profileName, options.coreMap)
    if (core === undefined) return undefined
    const preset = Object.hasOwn(WASM_PROFILE_PRESETS, profileName)
      ? WASM_PROFILE_PRESETS[profileName]
      : undefined
    const presetCoreMatch = preset?.core === core ? preset : undefined
    const baseOffset =
      options.gainOffsetsDb?.[core] ?? WASM_CORE_GAIN_OFFSET_DB[core]
    const gainOffsetDb = baseOffset + (presetCoreMatch?.gainTrimDb ?? 0)
    return {
      core,
      presetParams: presetCoreMatch?.params,
      gainOffsetDb,
    }
  }

  return (profile, profileName) => {
    const resolved = resolveForProfile(profileName)
    if (resolved === undefined) return undefined
    const wasmPayload =
      compiledWasm instanceof WebAssembly.Module
        ? compiledWasm
        : compiledWasm.slice(0)
    try {
      return createWasmSynth({
        wasmBytes: wasmPayload,
        core: resolved.core,
        profile,
        processorName,
        presetParams: resolved.presetParams,
        gainOffsetDb: resolved.gainOffsetDb,
        resolveReconfigure: resolveForProfile,
        ...(options.context !== undefined && { context: options.context }),
      })
    } catch (err) {
      console.error(
        `[tone-rack-wasm] Falling back to Web Audio for "${profileName}":`,
        err
      )
      return undefined
    }
  }
}
