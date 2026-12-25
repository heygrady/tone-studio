import { describe, expect, it } from 'vite-plus/test'

import {
  resolveMacro,
  resolveMacroPath,
  validateMacroPaths,
} from '../../src/presets/macros.js'
import { PRESET_REGISTRY } from '../../src/presets/registry.js'
import type { MacroMapping } from '../../src/presets/types.js'

function makeMapping(overrides: Partial<MacroMapping> = {}): MacroMapping {
  return {
    macro: 'timbre',
    path: 'options.filter.frequency',
    min: 200,
    max: 8000,
    ...overrides,
  }
}

describe('resolveMacro', () => {
  describe('linear taper (default)', () => {
    it('returns min at value 0', () => {
      const result = resolveMacro(0, makeMapping())

      expect(result).toBe(200)
    })

    it('returns max at value 1', () => {
      const result = resolveMacro(1, makeMapping())

      expect(result).toBe(8000)
    })

    it('returns midpoint at value 0.5', () => {
      const result = resolveMacro(0.5, makeMapping())

      expect(result).toBe(4100)
    })
  })

  describe('exponential taper', () => {
    const expMapping = makeMapping({ taper: 'exponential' })

    it('returns min at value 0', () => {
      const result = resolveMacro(0, expMapping)

      expect(result).toBe(200)
    })

    it('returns max at value 1', () => {
      const result = resolveMacro(1, expMapping)

      expect(result).toBe(8000)
    })

    it('returns geometric midpoint at value 0.5', () => {
      const result = resolveMacro(0.5, expMapping)

      // geometric mean of 200 and 8000: sqrt(200 * 8000) ≈ 1264.91
      expect(result).toBeCloseTo(Math.sqrt(200 * 8000), 2)
    })

    it('concentrates resolution at the low end of the range', () => {
      const atQuarter = resolveMacro(0.25, expMapping)
      const atHalf = resolveMacro(0.5, expMapping)
      const linearMidpoint = (200 + 8000) / 2

      expect(atHalf).toBeLessThan(linearMidpoint)
      expect(atQuarter).toBeLessThan(atHalf)
    })
  })

  describe('logarithmic taper', () => {
    const logMapping = makeMapping({ taper: 'logarithmic' })

    it('returns min at value 0', () => {
      const result = resolveMacro(0, logMapping)

      expect(result).toBe(200)
    })

    it('returns max at value 1', () => {
      const result = resolveMacro(1, logMapping)

      expect(result).toBe(8000)
    })

    it('returns value near max at 0.5 (mirror of exponential)', () => {
      const result = resolveMacro(0.5, logMapping)

      // logarithmic midpoint: min + max - sqrt(min * max) ≈ 6935.09
      const expected = 200 + 8000 - Math.sqrt(200 * 8000)
      expect(result).toBeCloseTo(expected, 2)
    })

    it('concentrates resolution at the high end of the range', () => {
      const atHalf = resolveMacro(0.5, logMapping)
      const atThreeQuarter = resolveMacro(0.75, logMapping)
      const linearMidpoint = (200 + 8000) / 2

      expect(atHalf).toBeGreaterThan(linearMidpoint)
      expect(atThreeQuarter).toBeGreaterThan(atHalf)
    })
  })

  describe('edge cases', () => {
    it('clamps input value below 0 to 0', () => {
      const result = resolveMacro(-0.5, makeMapping())

      expect(result).toBe(200)
    })

    it('clamps input value above 1 to 1', () => {
      const result = resolveMacro(1.5, makeMapping())

      expect(result).toBe(8000)
    })

    it('returns min when min equals max', () => {
      const result = resolveMacro(0.5, makeMapping({ min: 500, max: 500 }))

      expect(result).toBe(500)
    })

    it('falls back to linear when min is 0 with exponential taper', () => {
      const result = resolveMacro(
        0.5,
        makeMapping({ min: 0, max: 100, taper: 'exponential' })
      )

      expect(result).toBe(50)
    })

    it('falls back to linear when min is 0 with logarithmic taper', () => {
      const result = resolveMacro(
        0.5,
        makeMapping({ min: 0, max: 100, taper: 'logarithmic' })
      )

      expect(result).toBe(50)
    })

    it('falls back to linear when min is negative with exponential taper', () => {
      const result = resolveMacro(
        0.5,
        makeMapping({ min: -20, max: 0, taper: 'exponential' })
      )

      expect(result).toBe(-10)
    })

    it('falls back to linear when min is negative with logarithmic taper', () => {
      const result = resolveMacro(
        0.5,
        makeMapping({ min: -20, max: 0, taper: 'logarithmic' })
      )

      expect(result).toBe(-10)
    })
  })
})

describe('resolveMacroPath', () => {
  it('resolves simple path', () => {
    expect(resolveMacroPath({ a: { b: 42 } }, 'a.b')).toBe(42)
  })

  it('resolves array index path', () => {
    expect(
      resolveMacroPath({ chain: [{ type: 'filter' }] }, 'chain.0.type')
    ).toBe('filter')
  })

  it('resolves nested array index path', () => {
    expect(
      resolveMacroPath(
        { chain: [{ options: { frequency: 2000 } }] },
        'chain.0.options.frequency'
      )
    ).toBe(2000)
  })

  it('returns null for missing segment', () => {
    expect(resolveMacroPath({ a: {} }, 'a.b.c')).toBeNull()
  })

  it('returns null for index beyond array length', () => {
    expect(resolveMacroPath({ chain: [] }, 'chain.0.type')).toBeNull()
  })

  it('returns null for path into primitive', () => {
    expect(resolveMacroPath({ a: 42 }, 'a.b')).toBeNull()
  })

  it('resolves root-level key', () => {
    expect(resolveMacroPath({ volume: -6 }, 'volume')).toBe(-6)
  })

  it('returns null for completely missing root key', () => {
    expect(resolveMacroPath({}, 'missing.path')).toBeNull()
  })

  it('resolves path to zero value', () => {
    expect(resolveMacroPath({ a: { b: 0 } }, 'a.b')).toBe(0)
  })

  it('resolves path to empty string', () => {
    expect(resolveMacroPath({ a: { b: '' } }, 'a.b')).toBe('')
  })

  it('resolves path to false', () => {
    expect(resolveMacroPath({ a: { b: false } }, 'a.b')).toBe(false)
  })

  it('resolves numeric string key on non-array object via property access', () => {
    expect(resolveMacroPath({ '0': 'val' }, '0')).toBe('val')
  })
})

describe('validateMacroPaths', () => {
  it('returns valid for preset with no macros', () => {
    const preset = {
      id: 'test.no.macros',
      name: 'Test',
      category: 'drums' as const,
      engine: 'MembraneSynth' as const,
      options: {},
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('returns valid when all macro paths resolve', () => {
    const preset = {
      id: 'test.valid.macros',
      name: 'Test',
      category: 'drums' as const,
      engine: 'NoiseSynth' as const,
      options: {
        envelope: { decay: 0.15 },
      },
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
      macros: [
        {
          macro: 'decay' as const,
          path: 'options.envelope.decay',
          min: 0.08,
          max: 0.3,
        },
      ],
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('rejects when macro path does not resolve', () => {
    const preset = {
      id: 'test.dead.knob',
      name: 'Test',
      category: 'drums' as const,
      engine: 'NoiseSynth' as const,
      options: {},
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
      macros: [
        {
          macro: 'timbre' as const,
          path: 'options.filter.frequency',
          min: 200,
          max: 4000,
        },
      ],
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(false)
    expect(result.errors[0]).toContain('timbre')
    expect(result.errors[0]).toContain('options.filter.frequency')
    expect(result.errors[0]).toContain('test.dead.knob')
  })

  it('validates chain-indexed macro paths', () => {
    const preset = {
      id: 'test.chain.macro',
      name: 'Test',
      category: 'drums' as const,
      engine: 'NoiseSynth' as const,
      options: { envelope: { decay: 0.15 } },
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
      chain: [{ type: 'filter' as const, options: { frequency: 2000 } }],
      macros: [
        {
          macro: 'color' as const,
          path: 'chain.0.options.frequency',
          min: 1200,
          max: 4000,
        },
      ],
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('reports only dead paths when some macros resolve and some do not', () => {
    const preset = {
      id: 'test.partial.fail',
      name: 'Test',
      category: 'drums' as const,
      engine: 'NoiseSynth' as const,
      options: {
        envelope: { decay: 0.15 },
      },
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
      macros: [
        {
          macro: 'decay' as const,
          path: 'options.envelope.decay',
          min: 0.08,
          max: 0.3,
        },
        {
          macro: 'timbre' as const,
          path: 'options.filter.frequency',
          min: 200,
          max: 4000,
        },
      ],
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('timbre')
    expect(result.errors[0]).toContain('options.filter.frequency')
  })

  it('rejects chain-indexed path when chain index is out of bounds', () => {
    const preset = {
      id: 'test.chain.oob',
      name: 'Test',
      category: 'drums' as const,
      engine: 'NoiseSynth' as const,
      options: {},
      voiceArchitecture: { mode: 'monophonic' as const },
      mix: { volume: -6 },
      chain: [],
      macros: [
        {
          macro: 'color' as const,
          path: 'chain.0.options.frequency',
          min: 1200,
          max: 4000,
        },
      ],
    }

    const result = validateMacroPaths(preset)

    expect(result.valid).toBe(false)
    expect(result.errors[0]).toContain('chain.0.options.frequency')
  })
})

describe('registry-wide macro path validation', () => {
  for (const [category, presets] of Object.entries(PRESET_REGISTRY)) {
    for (const [, preset] of presets) {
      it(`${category}/${preset.id}: all macro paths resolve`, () => {
        const result = validateMacroPaths(preset)

        expect(result.valid).toBe(true)
        if (!result.valid) {
          expect(result.errors).toEqual([])
        }
      })
    }
  }
})
