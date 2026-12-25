import {
  PRESET_PAN_RANGE,
  PRESET_POLYPHONY_RANGE,
  PRESET_PORTAMENTO_RANGE,
  PRESET_SEND_RANGE,
  PRESET_VOLUME_RANGE,
} from './constants.js'
import type {
  DrumKitPreset,
  InstrumentPreset,
  MacroTaper,
  ToneEngine,
} from './types.js'
import { VALID_SEND_KEYS } from './types.js'

export interface ValidationResult {
  valid: boolean
  errors: string[]
}

export interface PresetValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
  normalizedPreset: InstrumentPreset | null
}

const PRESET_ID_PATTERN = /^[a-z]+(?:\.[a-z0-9-]+){2,}$/
const AMBIENCE_EFFECT_TYPES = new Set([
  'reverb',
  'delay',
  'chorus',
  'pingpongdelay',
  'freeverb',
])
const VALID_TAPERS = new Set<MacroTaper>([
  'linear',
  'exponential',
  'logarithmic',
])
const POLYPHONIC_ENGINES = new Set<ToneEngine>(['PolySynth', 'Sampler'])
const PORTAMENTO_ENGINES = new Set<ToneEngine>(['MonoSynth', 'FMSynth'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function clonePreset(preset: InstrumentPreset): InstrumentPreset {
  if (typeof structuredClone === 'function') {
    return structuredClone(preset)
  }
  return JSON.parse(JSON.stringify(preset)) as InstrumentPreset
}

function clamp(
  label: string,
  value: number,
  min: number,
  max: number,
  warnings: string[]
): number {
  if (value < min) {
    warnings.push(`${label} below minimum ${min}; clamped to ${min}`)
    return min
  }

  if (value > max) {
    warnings.push(`${label} above maximum ${max}; clamped to ${max}`)
    return max
  }

  return value
}

const VALID_SEND_KEY_SET = new Set<string>(VALID_SEND_KEYS)

/**
 * Validate that mix.defaultSends only uses canonical bus keys.
 * Rejects ad-hoc keys like 'plate' or 'room'.
 */
export function validateSendKeys(
  sends: Record<string, number> | undefined
): ValidationResult {
  if (!sends) return { valid: true, errors: [] }

  const errors: string[] = []
  for (const key of Object.keys(sends)) {
    if (!VALID_SEND_KEY_SET.has(key)) {
      errors.push(
        `Invalid send key '${key}'. Allowed: ${VALID_SEND_KEYS.join(', ')}`
      )
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Validate a DrumKitPreset:
 * - Kit must have at least one pad
 * - All pad values must reference existing preset IDs
 */
export function validateDrumKit(
  kit: DrumKitPreset,
  validPresetIds: Set<string>
): ValidationResult {
  const errors: string[] = []

  if (Object.keys(kit.pads).length === 0) {
    errors.push('Kit must have at least one pad')
  }

  for (const [key, presetId] of Object.entries(kit.pads)) {
    if (!validPresetIds.has(presetId)) {
      errors.push(`Pad ${key} references unknown preset: ${presetId}`)
    }
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Validate runtime preset shape and normalize safe numeric bounds.
 */
export function validatePreset(input: unknown): PresetValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!isRecord(input)) {
    return {
      valid: false,
      errors: ['Preset must be an object'],
      warnings,
      normalizedPreset: null,
    }
  }

  const requiredFields = [
    'id',
    'name',
    'category',
    'engine',
    'options',
    'voiceArchitecture',
    'mix',
  ] as const

  for (const field of requiredFields) {
    if (input[field] === undefined) {
      errors.push(`Missing required field: ${field}`)
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      normalizedPreset: null,
    }
  }

  const normalizedPreset = clonePreset(input as unknown as InstrumentPreset)

  if (!PRESET_ID_PATTERN.test(normalizedPreset.id)) {
    errors.push(
      'Preset id must follow category.family.variant (lowercase dot notation)'
    )
  }

  if (!isRecord(normalizedPreset.options)) {
    errors.push('options must be an object')
  }

  if (!isRecord(normalizedPreset.mix)) {
    errors.push('mix must be an object')
    return {
      valid: false,
      errors,
      warnings,
      normalizedPreset: null,
    }
  }

  if (!Number.isFinite(normalizedPreset.mix.volume)) {
    errors.push('mix.volume must be a finite number')
  } else {
    normalizedPreset.mix.volume = clamp(
      'mix.volume',
      normalizedPreset.mix.volume,
      PRESET_VOLUME_RANGE.min,
      PRESET_VOLUME_RANGE.max,
      warnings
    )
  }

  if (normalizedPreset.mix.pan !== undefined) {
    if (!Number.isFinite(normalizedPreset.mix.pan)) {
      errors.push('mix.pan must be a finite number when provided')
    } else {
      normalizedPreset.mix.pan = clamp(
        'mix.pan',
        normalizedPreset.mix.pan,
        PRESET_PAN_RANGE.min,
        PRESET_PAN_RANGE.max,
        warnings
      )
    }
  }

  if (normalizedPreset.mix.defaultSends !== undefined) {
    const sends = normalizedPreset.mix.defaultSends

    if (!isRecord(sends)) {
      errors.push('mix.defaultSends must be an object when provided')
    } else {
      const sendKeyResult = validateSendKeys(sends as Record<string, number>)
      errors.push(...sendKeyResult.errors)

      for (const key of VALID_SEND_KEYS) {
        const value = sends[key]
        if (value === undefined) {
          continue
        }
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          errors.push(`mix.defaultSends.${key} must be a finite number`)
          continue
        }
        sends[key] = clamp(
          `mix.defaultSends.${key}`,
          value,
          PRESET_SEND_RANGE.min,
          PRESET_SEND_RANGE.max,
          warnings
        )
      }
    }
  }

  const voiceArchitecture = normalizedPreset.voiceArchitecture
  if (
    !isRecord(voiceArchitecture) ||
    typeof voiceArchitecture.mode !== 'string'
  ) {
    errors.push('voiceArchitecture.mode is required')
  } else if (voiceArchitecture.mode === 'polyphonic') {
    if (!POLYPHONIC_ENGINES.has(normalizedPreset.engine)) {
      errors.push(
        `${normalizedPreset.engine} does not support polyphonic voice architecture`
      )
    }
    if (!Number.isFinite(voiceArchitecture.maxVoices)) {
      errors.push(
        'voiceArchitecture.maxVoices must be a finite number in polyphonic mode'
      )
    } else if (!Number.isInteger(voiceArchitecture.maxVoices)) {
      errors.push(
        'voiceArchitecture.maxVoices must be an integer in polyphonic mode'
      )
    } else {
      voiceArchitecture.maxVoices = clamp(
        'voiceArchitecture.maxVoices',
        voiceArchitecture.maxVoices,
        PRESET_POLYPHONY_RANGE.min,
        PRESET_POLYPHONY_RANGE.max,
        warnings
      )
    }
  } else if (voiceArchitecture.mode === 'monophonic') {
    if (voiceArchitecture.portamento !== undefined) {
      if (!PORTAMENTO_ENGINES.has(normalizedPreset.engine)) {
        errors.push(
          `${normalizedPreset.engine} does not support portamento in monophonic mode`
        )
      }
      if (!Number.isFinite(voiceArchitecture.portamento)) {
        errors.push(
          'voiceArchitecture.portamento must be a finite number when provided'
        )
      } else {
        voiceArchitecture.portamento = clamp(
          'voiceArchitecture.portamento',
          voiceArchitecture.portamento,
          PRESET_PORTAMENTO_RANGE.min,
          PRESET_PORTAMENTO_RANGE.max,
          warnings
        )
      }
    }
  } else {
    errors.push(
      "voiceArchitecture.mode must be either 'monophonic' or 'polyphonic'"
    )
  }

  if (normalizedPreset.chain !== undefined) {
    for (const [index, effect] of normalizedPreset.chain.entries()) {
      const effectType = `${effect.type}`.toLowerCase()
      if (AMBIENCE_EFFECT_TYPES.has(effectType)) {
        warnings.push(
          `chain[${index}] uses ambience effect '${effect.type}'; prefer mix.defaultSends for reverb/delay/chorus`
        )
      }
    }
  }

  if (normalizedPreset.macros !== undefined) {
    for (const [index, macro] of normalizedPreset.macros.entries()) {
      if (macro.path.trim().length === 0) {
        errors.push(`macros[${index}].path must be a non-empty string`)
      }
      if (!Number.isFinite(macro.min) || !Number.isFinite(macro.max)) {
        errors.push(`macros[${index}] min/max must be finite numbers`)
      } else if (macro.min > macro.max) {
        errors.push(`macros[${index}] min cannot be greater than max`)
      }
      if (
        macro.taper !== undefined &&
        !VALID_TAPERS.has(macro.taper as MacroTaper)
      ) {
        errors.push(
          `macros[${index}].taper must be 'linear', 'exponential', or 'logarithmic'`
        )
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    normalizedPreset: errors.length === 0 ? normalizedPreset : null,
  }
}
