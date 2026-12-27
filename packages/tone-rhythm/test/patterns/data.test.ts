import { describe, expect, it } from 'vite-plus/test'

import {
  ALL_DRUM_PATTERNS,
  ALL_MELODIC_PATTERNS,
  ARP_PATTERNS,
  BASS_PATTERNS,
  HAT_PATTERNS,
  KICK_PATTERNS,
  LEAD_PATTERNS,
  SNARE_PATTERNS,
  TOM_PATTERNS,
} from '../../src/patterns/data/index.js'
import { gridFromPattern } from '../../src/probability/index.js'

describe('KICK_PATTERNS', () => {
  it('has four-on-floor pattern', () => {
    const fof = KICK_PATTERNS.find((p) => p.id === 'kick-four-on-floor')
    expect(fof).toBeDefined()
    expect(fof?.grid.filter((v) => v === 1).length).toBe(4)
  })

  it('all patterns have valid features', () => {
    KICK_PATTERNS.forEach((p) => {
      expect(p.features.density).toBeGreaterThanOrEqual(0)
      expect(p.features.density).toBeLessThanOrEqual(1)
      expect(p.features.variation).toBeGreaterThanOrEqual(0)
      expect(p.features.syncopation).toBeGreaterThanOrEqual(0)
    })
  })

  it('all patterns have 16-step grids', () => {
    KICK_PATTERNS.forEach((p) => {
      expect(p.grid.length).toBe(16)
    })
  })

  it('all patterns have unique IDs', () => {
    const ids = KICK_PATTERNS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('SNARE_PATTERNS', () => {
  it('has backbeat pattern', () => {
    const backbeat = SNARE_PATTERNS.find((p) => p.id === 'snare-backbeat')
    expect(backbeat).toBeDefined()
    // Backbeat hits at positions 4 and 12
    expect(backbeat?.grid[4]).toBe(1)
    expect(backbeat?.grid[12]).toBe(1)
  })

  it('ghost pattern has probability values', () => {
    const ghost = SNARE_PATTERNS.find((p) => p.id === 'snare-ghost')
    expect(ghost).toBeDefined()
    // Should have values between 0 and 1 for ghost notes
    const hasGhostNotes = ghost?.grid.some((v) => v > 0 && v < 1)
    expect(hasGhostNotes).toBe(true)
  })
})

describe('HAT_PATTERNS', () => {
  it('has offbeat pattern with high syncopation', () => {
    const offbeat = HAT_PATTERNS.find((p) => p.id === 'hat-offbeat')
    expect(offbeat).toBeDefined()
    expect(offbeat?.features.syncopation).toBe(1)
    expect(offbeat?.grid).toEqual(gridFromPattern('..x...x...x...x.'))
  })

  it('has sixteenth pattern with full density', () => {
    const sixteenth = HAT_PATTERNS.find((p) => p.id === 'hat-sixteenth')
    expect(sixteenth).toBeDefined()
    expect(sixteenth?.features.density).toBe(1)
    expect(sixteenth?.grid.every((v) => v === 1)).toBe(true)
  })

  it('eighth pattern has 8 hits', () => {
    const eighth = HAT_PATTERNS.find((p) => p.id === 'hat-eighth')
    expect(eighth).toBeDefined()
    expect(eighth?.grid.filter((v) => v === 1).length).toBe(8)
  })
})

describe('TOM_PATTERNS', () => {
  it('has basic fill pattern', () => {
    const fill = TOM_PATTERNS.find((p) => p.id === 'tom-fill-basic')
    expect(fill).toBeDefined()
    expect(fill?.features.variation).toBeGreaterThan(0.5) // Fills are variable
  })
})

describe('BASS_PATTERNS', () => {
  it('has patterns with note indices', () => {
    const withNotes = BASS_PATTERNS.filter((p) => p.notes !== undefined)
    expect(withNotes.length).toBeGreaterThan(0)
  })

  it('root pattern uses only root notes', () => {
    const root = BASS_PATTERNS.find((p) => p.id === 'bass-root')
    expect(root).toBeDefined()
    expect(root?.notes).toBeDefined()
    expect(root?.notes?.every((n) => n === 0)).toBe(true)
  })

  it('octave pattern uses root and octave', () => {
    const octave = BASS_PATTERNS.find((p) => p.id === 'bass-octave')
    expect(octave).toBeDefined()
    expect(octave?.notes).toBeDefined()
    expect(octave?.notes?.some((n) => n === 7)).toBe(true) // Octave above
  })
})

describe('ARP_PATTERNS', () => {
  it('has up pattern with chord tones', () => {
    const up = ARP_PATTERNS.find((p) => p.id === 'arp-up')
    expect(up).toBeDefined()
    expect(up?.notes).toBeDefined()
  })

  it('synth wave pattern has higher density', () => {
    const synth = ARP_PATTERNS.find((p) => p.id === 'arp-synth')
    expect(synth).toBeDefined()
    expect(synth?.features.density).toBeGreaterThan(0.5)
  })
})

describe('LEAD_PATTERNS', () => {
  it('has sparse and active patterns', () => {
    expect(LEAD_PATTERNS.length).toBeGreaterThanOrEqual(2)

    const sparse = LEAD_PATTERNS.find((p) => p.id === 'lead-sparse')
    const active = LEAD_PATTERNS.find((p) => p.id === 'lead-active')

    expect(sparse).toBeDefined()
    expect(active).toBeDefined()
    expect(sparse?.features.density).toBeLessThan(
      Number(active?.features.density)
    )
  })
})

describe('ALL_DRUM_PATTERNS', () => {
  it('combines all drum patterns', () => {
    const expectedCount =
      KICK_PATTERNS.length +
      SNARE_PATTERNS.length +
      HAT_PATTERNS.length +
      TOM_PATTERNS.length
    expect(ALL_DRUM_PATTERNS.length).toBe(expectedCount)
  })

  it('all patterns have unique IDs', () => {
    const ids = ALL_DRUM_PATTERNS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('ALL_MELODIC_PATTERNS', () => {
  it('combines all melodic patterns', () => {
    const expectedCount =
      BASS_PATTERNS.length + ARP_PATTERNS.length + LEAD_PATTERNS.length
    expect(ALL_MELODIC_PATTERNS.length).toBe(expectedCount)
  })

  it('all patterns have unique IDs', () => {
    const ids = ALL_MELODIC_PATTERNS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
