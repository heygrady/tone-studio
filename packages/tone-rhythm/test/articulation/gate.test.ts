import { describe, expect, it } from 'vite-plus/test'
import {
  calculateGateTime,
  calculateGateTimeCustom,
  GATE_MULTIPLIERS,
  getArticulationForInterval,
  getArticulationFromGate,
  isGlideNote,
} from '../../src/articulation/gate.js'

describe('GATE_MULTIPLIERS', () => {
  it('has correct values', () => {
    expect(GATE_MULTIPLIERS.staccato).toBe(0.8)
    expect(GATE_MULTIPLIERS.legato).toBe(1.0)
    expect(GATE_MULTIPLIERS.overlap).toBe(1.1)
  })

  it('has staccato as shortest', () => {
    expect(GATE_MULTIPLIERS.staccato).toBeLessThan(GATE_MULTIPLIERS.legato)
  })

  it('has overlap as longest', () => {
    expect(GATE_MULTIPLIERS.overlap).toBeGreaterThan(GATE_MULTIPLIERS.legato)
  })
})

describe('calculateGateTime', () => {
  it('applies staccato multiplier', () => {
    expect(calculateGateTime(4, 'staccato')).toBe(3.2)
  })

  it('applies legato multiplier', () => {
    expect(calculateGateTime(4, 'legato')).toBe(4.0)
  })

  it('applies overlap multiplier', () => {
    expect(calculateGateTime(4, 'overlap')).toBe(4.4)
  })

  it('works with different base durations', () => {
    expect(calculateGateTime(1, 'staccato')).toBe(0.8)
    expect(calculateGateTime(8, 'legato')).toBe(8.0)
    expect(calculateGateTime(2, 'overlap')).toBe(2.2)
  })

  it('handles zero base duration', () => {
    expect(calculateGateTime(0, 'staccato')).toBe(0)
  })
})

describe('calculateGateTimeCustom', () => {
  it('applies custom multiplier', () => {
    expect(calculateGateTimeCustom(4, 0.5)).toBe(2.0)
    expect(calculateGateTimeCustom(4, 1.5)).toBe(6.0)
  })

  it('clamps negative multipliers to 0', () => {
    expect(calculateGateTimeCustom(4, -0.5)).toBe(0)
  })

  it('handles zero multiplier', () => {
    expect(calculateGateTimeCustom(4, 0)).toBe(0)
  })

  it('handles very large multipliers', () => {
    expect(calculateGateTimeCustom(4, 10)).toBe(40)
  })
})

describe('isGlideNote', () => {
  it('returns true when gate exceeds step duration', () => {
    expect(isGlideNote(4.4, 4)).toBe(true)
  })

  it('returns false when gate is less than step duration', () => {
    expect(isGlideNote(3.2, 4)).toBe(false)
  })

  it('returns false when gate equals step duration', () => {
    expect(isGlideNote(4, 4)).toBe(false)
  })

  it('handles edge case of just over', () => {
    expect(isGlideNote(4.001, 4)).toBe(true)
  })

  it('handles edge case of just under', () => {
    expect(isGlideNote(3.999, 4)).toBe(false)
  })
})

describe('getArticulationFromGate', () => {
  it('returns staccato for low multipliers', () => {
    expect(getArticulationFromGate(0.5)).toBe('staccato')
    expect(getArticulationFromGate(0.8)).toBe('staccato')
    expect(getArticulationFromGate(0.9)).toBe('staccato')
    expect(getArticulationFromGate(0.94)).toBe('staccato')
  })

  it('returns legato for ~1.0 multipliers', () => {
    expect(getArticulationFromGate(0.95)).toBe('legato')
    expect(getArticulationFromGate(1.0)).toBe('legato')
    expect(getArticulationFromGate(1.05)).toBe('legato')
  })

  it('returns overlap for high multipliers', () => {
    expect(getArticulationFromGate(1.06)).toBe('overlap')
    expect(getArticulationFromGate(1.1)).toBe('overlap')
    expect(getArticulationFromGate(1.5)).toBe('overlap')
  })

  it('handles zero multiplier', () => {
    expect(getArticulationFromGate(0)).toBe('staccato')
  })

  it('handles negative multiplier', () => {
    expect(getArticulationFromGate(-0.5)).toBe('staccato')
  })
})

describe('getArticulationForInterval', () => {
  it('returns default style for small intervals', () => {
    expect(getArticulationForInterval(2, 'staccato')).toBe('staccato')
    expect(getArticulationForInterval(5, 'legato')).toBe('legato')
  })

  it('returns overlap for large intervals', () => {
    expect(getArticulationForInterval(6, 'staccato')).toBe('overlap')
    expect(getArticulationForInterval(7, 'legato')).toBe('overlap')
    expect(getArticulationForInterval(12, 'staccato')).toBe('overlap')
  })

  it('uses legato as default style', () => {
    expect(getArticulationForInterval(3)).toBe('legato')
  })

  it('handles negative intervals (absolute value)', () => {
    expect(getArticulationForInterval(-7, 'staccato')).toBe('overlap')
    expect(getArticulationForInterval(-3, 'staccato')).toBe('staccato')
  })

  it('handles zero interval', () => {
    expect(getArticulationForInterval(0, 'staccato')).toBe('staccato')
  })

  it('handles boundary case of 5 semitones', () => {
    expect(getArticulationForInterval(5, 'staccato')).toBe('staccato')
  })

  it('handles boundary case of 6 semitones', () => {
    expect(getArticulationForInterval(6, 'staccato')).toBe('overlap')
  })
})
