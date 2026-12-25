import { describe, expect, it } from 'vite-plus/test'

import {
  getAccentPattern,
  getMetricStrength,
  getStrongBeatPositions,
  isDownbeat,
  isEighthNote,
  isOffbeat,
  isOnBeat,
  isStrongBeat,
  METRIC_STRENGTH,
} from '../../src/metric/strength.js'

describe('METRIC_STRENGTH', () => {
  it('has 16 values', () => {
    expect(METRIC_STRENGTH).toHaveLength(16)
  })

  it('has strongest beat at position 0', () => {
    expect(METRIC_STRENGTH[0]).toBe(1.0)
  })

  it('has secondary stress at position 8', () => {
    expect(METRIC_STRENGTH[8]).toBe(0.8)
  })

  it('has weak beats at positions 4 and 12', () => {
    expect(METRIC_STRENGTH[4]).toBe(0.5)
    expect(METRIC_STRENGTH[12]).toBe(0.5)
  })

  it('has 8th note offbeats at 0.3', () => {
    expect(METRIC_STRENGTH[2]).toBe(0.3)
    expect(METRIC_STRENGTH[6]).toBe(0.3)
    expect(METRIC_STRENGTH[10]).toBe(0.3)
    expect(METRIC_STRENGTH[14]).toBe(0.3)
  })

  it('has 16th notes at 0.1', () => {
    expect(METRIC_STRENGTH[1]).toBe(0.1)
    expect(METRIC_STRENGTH[3]).toBe(0.1)
    expect(METRIC_STRENGTH[5]).toBe(0.1)
    expect(METRIC_STRENGTH[7]).toBe(0.1)
  })
})

describe('getMetricStrength', () => {
  it('returns correct strength for each position', () => {
    expect(getMetricStrength(0)).toBe(1.0)
    expect(getMetricStrength(4)).toBe(0.5)
    expect(getMetricStrength(8)).toBe(0.8)
  })

  it('wraps for positions > 15', () => {
    expect(getMetricStrength(16)).toBe(getMetricStrength(0))
    expect(getMetricStrength(20)).toBe(getMetricStrength(4))
  })

  it('handles negative positions', () => {
    expect(getMetricStrength(-1)).toBe(getMetricStrength(15))
    expect(getMetricStrength(-16)).toBe(getMetricStrength(0))
  })
})

describe('isStrongBeat', () => {
  it('returns true for beats 1, 2, 3, 4 (steps 0, 4, 8, 12)', () => {
    expect(isStrongBeat(0)).toBe(true)
    expect(isStrongBeat(4)).toBe(true)
    expect(isStrongBeat(8)).toBe(true)
    expect(isStrongBeat(12)).toBe(true)
  })

  it('returns false for weak positions', () => {
    expect(isStrongBeat(1)).toBe(false)
    expect(isStrongBeat(2)).toBe(false)
    expect(isStrongBeat(3)).toBe(false)
  })

  it('wraps for positions > 15', () => {
    expect(isStrongBeat(16)).toBe(true) // wraps to 0
    expect(isStrongBeat(17)).toBe(false) // wraps to 1
  })
})

describe('isDownbeat', () => {
  it('returns true for positions 0 and 8', () => {
    expect(isDownbeat(0)).toBe(true)
    expect(isDownbeat(8)).toBe(true)
  })

  it('returns false for other positions', () => {
    expect(isDownbeat(4)).toBe(false)
    expect(isDownbeat(12)).toBe(false)
    expect(isDownbeat(1)).toBe(false)
  })

  it('wraps correctly', () => {
    expect(isDownbeat(16)).toBe(true) // wraps to 0
    expect(isDownbeat(24)).toBe(true) // wraps to 8
  })
})

describe('isOnBeat', () => {
  it('returns true for quarter note positions', () => {
    expect(isOnBeat(0)).toBe(true)
    expect(isOnBeat(4)).toBe(true)
    expect(isOnBeat(8)).toBe(true)
    expect(isOnBeat(12)).toBe(true)
  })

  it('returns false for off-beat positions', () => {
    expect(isOnBeat(1)).toBe(false)
    expect(isOnBeat(2)).toBe(false)
    expect(isOnBeat(3)).toBe(false)
  })
})

describe('isEighthNote', () => {
  it('returns true for even positions', () => {
    expect(isEighthNote(0)).toBe(true)
    expect(isEighthNote(2)).toBe(true)
    expect(isEighthNote(4)).toBe(true)
    expect(isEighthNote(6)).toBe(true)
  })

  it('returns false for odd positions', () => {
    expect(isEighthNote(1)).toBe(false)
    expect(isEighthNote(3)).toBe(false)
    expect(isEighthNote(5)).toBe(false)
  })
})

describe('isOffbeat', () => {
  it('returns true for 8th note offbeats (default)', () => {
    expect(isOffbeat(2)).toBe(true)
    expect(isOffbeat(6)).toBe(true)
    expect(isOffbeat(10)).toBe(true)
    expect(isOffbeat(14)).toBe(true)
  })

  it('returns false for on-beat positions (default)', () => {
    expect(isOffbeat(0)).toBe(false)
    expect(isOffbeat(4)).toBe(false)
    expect(isOffbeat(8)).toBe(false)
    expect(isOffbeat(12)).toBe(false)
  })

  it('returns false for 16th note positions', () => {
    expect(isOffbeat(1)).toBe(false)
    expect(isOffbeat(3)).toBe(false)
  })

  it('handles resolution=4 for quarter note offbeats', () => {
    expect(isOffbeat(4, 4)).toBe(true) // beat 2
    expect(isOffbeat(12, 4)).toBe(true) // beat 4
    expect(isOffbeat(0, 4)).toBe(false) // beat 1
    expect(isOffbeat(8, 4)).toBe(false) // beat 3
  })
})

describe('getStrongBeatPositions', () => {
  it('returns positions with strength >= 0.5', () => {
    const positions = getStrongBeatPositions()
    expect(positions).toContain(0)
    expect(positions).toContain(4)
    expect(positions).toContain(8)
    expect(positions).toContain(12)
  })

  it('returns exactly 4 positions', () => {
    expect(getStrongBeatPositions()).toHaveLength(4)
  })

  it('does not include 8th note offbeats', () => {
    const positions = getStrongBeatPositions()
    expect(positions).not.toContain(2)
    expect(positions).not.toContain(6)
    expect(positions).not.toContain(10)
    expect(positions).not.toContain(14)
  })
})

describe('getAccentPattern', () => {
  it('returns an array of 16 values', () => {
    expect(getAccentPattern()).toHaveLength(16)
  })

  it('returns values matching the metric strength hierarchy', () => {
    const pattern = getAccentPattern()
    // Verify key positions match the metric strength hierarchy
    expect(pattern[0]).toBe(1.0) // Downbeat (strongest)
    expect(pattern[8]).toBe(0.8) // Beat 3 (secondary stress)
    expect(pattern[4]).toBe(0.5) // Beat 2 (weak)
    expect(pattern[12]).toBe(0.5) // Beat 4 (weak)
    expect(pattern[2]).toBe(0.3) // 8th note offbeat
    expect(pattern[1]).toBe(0.1) // 16th note (weakest)
  })
})
