/**
 * Preset data contracts.
 *
 * Presets must stay JSON-serializable plain data. They describe content only
 * and do not encode scheduling/runtime behavior.
 */

export type PresetCategory = 'drums' | 'bass' | 'leads' | 'pads' | 'arps'

export type ToneEngine =
  | 'MembraneSynth'
  | 'NoiseSynth'
  | 'MetalSynth'
  | 'MonoSynth'
  | 'FMSynth'
  | 'PolySynth'
  | 'Sampler'

export type EngineOptionsMap = {
  MembraneSynth: Record<string, unknown>
  NoiseSynth: Record<string, unknown>
  MetalSynth: Record<string, unknown>
  MonoSynth: Record<string, unknown>
  FMSynth: Record<string, unknown>
  PolySynth: Record<string, unknown>
  Sampler: Record<string, unknown>
}

export type VoiceArchitecture =
  | {
      mode: 'monophonic'
      portamento?: number
    }
  | {
      mode: 'polyphonic'
      maxVoices: number
    }

export interface SidechainProfile {
  isSource?: boolean
  isTarget?: boolean
}

/** The buses that a preset can send to */
export const VALID_SEND_KEYS = ['reverb', 'chorus', 'delay'] as const
export type SendKey = (typeof VALID_SEND_KEYS)[number]

export type DefaultSends = Partial<Record<SendKey, number>>

export interface MixDefaults {
  volume: number
  pan?: number
  defaultSends?: DefaultSends
  sidechain?: SidechainProfile
}

export const PRESET_MACRO_NAMES = [
  'timbre',
  'decay',
  'color',
  'space',
  'expression',
  'tension',
] as const

export type MacroName = (typeof PRESET_MACRO_NAMES)[number]

export type MacroTaper = 'linear' | 'exponential' | 'logarithmic'

export interface MacroMapping {
  macro: MacroName
  path: string
  min: number
  max: number
  taper?: MacroTaper
}

export type InsertEffectType =
  | 'filter'
  | 'eq'
  | 'distortion'
  | 'bitcrusher'
  | 'saturation'
  | 'waveshaper'
  | 'compressor'

export interface InsertEffectConfig {
  type: InsertEffectType
  options?: Record<string, unknown>
}

interface InstrumentPresetBase<E extends ToneEngine> {
  id: string
  name: string
  category: PresetCategory
  engine: E
  options: EngineOptionsMap[E]
  voiceArchitecture: VoiceArchitecture
  mix: MixDefaults
  chain?: InsertEffectConfig[]
  macros?: MacroMapping[]
  tags?: string[]
  description?: string
}

export type InstrumentPreset = {
  [E in ToneEngine]: InstrumentPresetBase<E>
}[ToneEngine]

/** Semantic alias for preset ID strings (e.g., `'drums.kick.miami'`). */
export type PresetId = string

/**
 * A drum kit composition that maps MIDI note numbers to preset IDs.
 *
 * Uses GM-style note mapping for future generator compatibility.
 * Pad entries reference preset IDs (e.g., `'drums.kick.miami'`),
 * not duplicated config bodies.
 *
 * Keys are strings because `JSON.parse` and `Object.keys()` always
 * return strings. Use `Number(key)` when numeric MIDI values are needed.
 */
export interface DrumKitPreset {
  id: PresetId
  name: string
  pads: Record<string, PresetId>
}
