import { describe, expect, it } from 'vite-plus/test'

import { drumKitDefault } from '../../src/presets/drums/kits/index.js'
import { getAllPresetIds, PRESET_REGISTRY } from '../../src/presets/registry.js'
import type {
  DrumKitPreset,
  InstrumentPreset,
  PresetCategory,
} from '../../src/presets/types.js'
import { VALID_SEND_KEYS } from '../../src/presets/types.js'
import {
  validateDrumKit,
  validatePreset,
  validateSendKeys,
} from '../../src/presets/validation.js'

const ALL_CATEGORIES: PresetCategory[] = ['drums', 'bass', 'leads', 'pads']

const ALL_PRESETS: { id: string; preset: InstrumentPreset }[] =
  ALL_CATEGORIES.flatMap((category) =>
    [...PRESET_REGISTRY[category].entries()].map(([id, preset]) => ({
      id,
      preset,
    }))
  )

describe('validateSendKeys', () => {
  it('accepts undefined sends', () => {
    const result = validateSendKeys(undefined)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('accepts all canonical send keys', () => {
    const result = validateSendKeys({ reverb: 0.3, chorus: 0.2, delay: 0.1 })

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('accepts a subset of canonical send keys', () => {
    const result = validateSendKeys({ reverb: 0.3 })

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('rejects an invalid send key', () => {
    const result = validateSendKeys({ reverb: 0.3, plate: 0.5 })

    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('plate')
    expect(result.errors[0]).toContain('reverb, chorus, delay')
  })

  it('rejects multiple invalid send keys', () => {
    const result = validateSendKeys({ room: 0.4, plate: 0.5 })

    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(2)
  })

  it('accepts empty sends object', () => {
    const result = validateSendKeys({})

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })
})

describe('validateDrumKit', () => {
  const allPresetIds = new Set(getAllPresetIds())

  it('accepts the default kit', () => {
    const result = validateDrumKit(drumKitDefault, allPresetIds)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('rejects a kit with no pads', () => {
    const emptyKit: DrumKitPreset = {
      id: 'drums.kit.empty',
      name: 'Empty Kit',
      pads: {},
    }
    const result = validateDrumKit(emptyKit, allPresetIds)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain('Kit must have at least one pad')
  })

  it('rejects a kit referencing an unknown preset ID', () => {
    const badKit: DrumKitPreset = {
      id: 'drums.kit.bad',
      name: 'Bad Kit',
      pads: {
        '36': 'drums.kick.miami',
        '38': 'drums.snare.nonexistent',
      },
    }
    const result = validateDrumKit(badKit, allPresetIds)

    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('38')
    expect(result.errors[0]).toContain('drums.snare.nonexistent')
  })

  it('reports multiple invalid preset references', () => {
    const badKit: DrumKitPreset = {
      id: 'drums.kit.bad',
      name: 'Bad Kit',
      pads: {
        '36': 'drums.kick.fake',
        '38': 'drums.snare.fake',
      },
    }
    const result = validateDrumKit(badKit, allPresetIds)

    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(2)
  })
})

describe('validatePreset send-key integration', () => {
  it('rejects a preset with invalid send key via validatePreset', () => {
    const presetWithBadSend = {
      id: 'drums.kick.bad-send',
      name: 'Bad Send Kick',
      category: 'drums',
      engine: 'MembraneSynth',
      options: { octaves: 6, pitchDecay: 0.08 },
      voiceArchitecture: { mode: 'monophonic' },
      mix: {
        volume: -6,
        defaultSends: { reverb: 0.1, plate: 0.5 },
      },
    }

    const result = validatePreset(presetWithBadSend)

    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => e.includes('plate'))).toBe(true)
  })

  it('passes a preset with only canonical send keys', () => {
    const presetWithGoodSends = {
      id: 'drums.kick.good-send',
      name: 'Good Send Kick',
      category: 'drums',
      engine: 'MembraneSynth',
      options: { octaves: 6, pitchDecay: 0.08 },
      voiceArchitecture: { mode: 'monophonic' },
      mix: {
        volume: -6,
        defaultSends: { reverb: 0.1, chorus: 0.2, delay: 0.05 },
      },
    }

    const result = validatePreset(presetWithGoodSends)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })
})

describe('registry-wide send-key validation', () => {
  describe.each(ALL_PRESETS)('$id', ({ preset, id }) => {
    it('uses only canonical send keys', () => {
      if (!preset.mix.defaultSends) return

      const result = validateSendKeys(
        preset.mix.defaultSends as Record<string, number>
      )

      expect(result.valid, `preset ${id} has invalid send keys`).toBe(true)
    })
  })
})

describe('VALID_SEND_KEYS', () => {
  it('contains exactly reverb, chorus, delay', () => {
    expect([...VALID_SEND_KEYS]).toEqual(['reverb', 'chorus', 'delay'])
  })
})
