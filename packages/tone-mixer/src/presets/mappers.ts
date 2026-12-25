import type { InstrumentPreset, ToneEngine } from './types.js'

/**
 * Lightweight constructor options derived from preset metadata.
 */
export type InstrumentConstructorOptions = Record<string, unknown>

type EngineCapabilities = {
  supportsPolyphonicMode: boolean
  supportsPortamento: boolean
}

const ENGINE_CAPABILITIES: Record<ToneEngine, EngineCapabilities> = {
  MembraneSynth: {
    supportsPolyphonicMode: false,
    supportsPortamento: false,
  },
  NoiseSynth: {
    supportsPolyphonicMode: false,
    supportsPortamento: false,
  },
  MetalSynth: {
    supportsPolyphonicMode: false,
    supportsPortamento: false,
  },
  MonoSynth: {
    supportsPolyphonicMode: false,
    supportsPortamento: true,
  },
  FMSynth: {
    supportsPolyphonicMode: false,
    supportsPortamento: true,
  },
  PolySynth: {
    supportsPolyphonicMode: true,
    supportsPortamento: false,
  },
  Sampler: {
    supportsPolyphonicMode: true,
    supportsPortamento: false,
  },
}

function cloneJsonValue<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value)
  }
  return JSON.parse(JSON.stringify(value)) as T
}

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value
  }

  if (Object.isFrozen(value)) {
    return value
  }

  Object.freeze(value)

  for (const nested of Object.values(value)) {
    deepFreeze(nested)
  }

  return value
}

/**
 * Merge preset engine options with runtime-relevant voice architecture fields.
 */
export function getInstrumentOptions(
  preset: InstrumentPreset
): InstrumentConstructorOptions {
  const options = cloneJsonValue<InstrumentConstructorOptions>(preset.options)
  const capabilities = ENGINE_CAPABILITIES[preset.engine]

  if (preset.voiceArchitecture.mode === 'polyphonic') {
    if (!capabilities.supportsPolyphonicMode) {
      throw new Error(
        `Preset ${preset.id} declares polyphonic voice architecture, but ${preset.engine} does not support polyphonic mode`
      )
    }

    options.maxPolyphony = preset.voiceArchitecture.maxVoices
  }

  if (preset.voiceArchitecture.mode === 'monophonic') {
    if (
      preset.voiceArchitecture.portamento !== undefined &&
      !capabilities.supportsPortamento
    ) {
      throw new Error(
        `Preset ${preset.id} declares portamento, but ${preset.engine} does not support portamento`
      )
    }

    if (preset.voiceArchitecture.portamento !== undefined) {
      options.portamento = preset.voiceArchitecture.portamento
    }
  }

  return deepFreeze(options)
}
