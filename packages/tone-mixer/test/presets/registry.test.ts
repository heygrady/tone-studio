import { describe, expect, it } from 'vite-plus/test'
import { validateMacroPaths } from '../../src/presets/macros.js'
import {
  getAllPresetIds,
  getPresetById,
  getPresetsByCategory,
  PRESET_REGISTRY,
} from '../../src/presets/registry.js'
import type {
  InstrumentPreset,
  PresetCategory,
} from '../../src/presets/types.js'
import { validatePreset } from '../../src/presets/validation.js'

const ALL_CATEGORIES: PresetCategory[] = [
  'drums',
  'bass',
  'leads',
  'pads',
  'arps',
]

const ALL_PRESETS: { id: string; preset: InstrumentPreset }[] =
  ALL_CATEGORIES.flatMap((category) =>
    [...PRESET_REGISTRY[category].entries()].map(([id, preset]) => ({
      id,
      preset,
    }))
  )

describe('PRESET_REGISTRY', () => {
  it('contains 24 drum presets', () => {
    expect(PRESET_REGISTRY.drums.size).toBe(24)
  })

  it('contains 12 bass presets', () => {
    expect(PRESET_REGISTRY.bass.size).toBe(12)
  })

  it('contains 12 lead presets', () => {
    expect(PRESET_REGISTRY.leads.size).toBe(12)
  })

  it('contains 28 pad presets', () => {
    expect(PRESET_REGISTRY.pads.size).toBe(28)
  })

  it('contains 8 arp presets', () => {
    expect(PRESET_REGISTRY.arps.size).toBe(8)
  })

  describe.each(ALL_PRESETS)('$id', ({ preset, id }) => {
    it('passes validatePreset without errors', () => {
      const result = validatePreset(preset)

      expect(result.valid, `preset ${id} should be valid`).toBe(true)
      expect(result.errors, `preset ${id} should have no errors`).toEqual([])
    })

    it('has all macro paths resolving', () => {
      const result = validateMacroPaths(preset)

      expect(result.valid, `preset ${id} macro paths should resolve`).toBe(true)
      expect(result.errors, `preset ${id} should have no dead knobs`).toEqual(
        []
      )
    })
  })

  it('has no duplicate IDs across categories', () => {
    const allIds = getAllPresetIds()

    expect(new Set(allIds).size).toBe(allIds.length)
  })
})

describe('getPresetById', () => {
  it('returns miami kick by ID', () => {
    const preset = getPresetById('drums.kick.miami')

    expect(preset?.id).toBe('drums.kick.miami')
    expect(preset?.name).toBe('Miami Kick')
  })

  it('returns sub bass by ID', () => {
    const preset = getPresetById('bass.sub.clean')

    expect(preset?.id).toBe('bass.sub.clean')
  })

  it('returns crockett lead by ID', () => {
    const preset = getPresetById('leads.crockett.guitar')

    expect(preset?.id).toBe('leads.crockett.guitar')
  })

  it('returns juno pad by ID', () => {
    const preset = getPresetById('pads.juno.warm')

    expect(preset?.id).toBe('pads.juno.warm')
  })

  it('returns undefined for unknown ID', () => {
    const preset = getPresetById('bass.unknown.missing')

    expect(preset).toBeUndefined()
  })
})

describe('getPresetsByCategory', () => {
  it('returns 12 bass presets', () => {
    const presets = getPresetsByCategory('bass')

    expect(presets).toHaveLength(12)
  })

  it('returns 24 drum presets', () => {
    const presets = getPresetsByCategory('drums')

    expect(presets).toHaveLength(24)
  })

  it('returns 12 lead presets', () => {
    const presets = getPresetsByCategory('leads')

    expect(presets).toHaveLength(12)
  })

  it('returns 28 pad presets', () => {
    const presets = getPresetsByCategory('pads')

    expect(presets).toHaveLength(28)
  })

  it('returns 8 arp presets', () => {
    const presets = getPresetsByCategory('arps')

    expect(presets).toHaveLength(8)
  })

  describe.each(ALL_CATEGORIES)('%s', (category) => {
    it('all returned presets have the correct category', () => {
      const presets = getPresetsByCategory(category)

      expect(presets.length).toBeGreaterThan(0)
      expect(presets.every((p) => p.category === category)).toBe(true)
    })
  })
})

describe('getAllPresetIds', () => {
  it('returns all registered preset IDs', () => {
    const ids = getAllPresetIds()

    expect(ids).toHaveLength(84)
  })

  it('includes IDs from every category', () => {
    const ids = getAllPresetIds()

    expect(ids.some((id) => id.startsWith('drums.'))).toBe(true)
    expect(ids.some((id) => id.startsWith('bass.'))).toBe(true)
    expect(ids.some((id) => id.startsWith('leads.'))).toBe(true)
    expect(ids.some((id) => id.startsWith('pads.'))).toBe(true)
    expect(ids.some((id) => id.startsWith('arps.'))).toBe(true)
  })
})
