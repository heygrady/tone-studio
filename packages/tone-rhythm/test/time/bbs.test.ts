import { describe, expect, it } from 'vite-plus/test'

import {
  bbsToStep,
  formatBBS,
  parseBBS,
  stepToBBS,
} from '../../src/time/index.js'

describe('stepToBBS', () => {
  it('converts global step 0 to BBS', () => {
    expect(stepToBBS(0)).toEqual({ bar: 0, beat: 0, step: 0 })
  })

  it('converts global step 4 (first beat) to BBS', () => {
    expect(stepToBBS(4)).toEqual({ bar: 0, beat: 1, step: 0 })
  })

  it('converts global step 16 (second bar) to BBS', () => {
    expect(stepToBBS(16)).toEqual({ bar: 1, beat: 0, step: 0 })
  })

  it('converts arbitrary step correctly', () => {
    // Step 21 = bar 1, beat 1, step 1
    // 21 / 16 = 1 bar
    // 21 % 16 = 5
    // 5 / 4 = 1 beat
    // 5 % 4 = 1 step
    expect(stepToBBS(21)).toEqual({ bar: 1, beat: 1, step: 1 })
  })

  it('converts last step of bar correctly', () => {
    expect(stepToBBS(15)).toEqual({ bar: 0, beat: 3, step: 3 })
  })

  it('supports custom steps per bar', () => {
    // 12-step bar (3/4 time with 16ths)
    expect(stepToBBS(12, 12)).toEqual({ bar: 1, beat: 0, step: 0 })
    expect(stepToBBS(6, 12)).toEqual({ bar: 0, beat: 1, step: 2 })
  })
})

describe('bbsToStep', () => {
  it('converts BBS 0.0.0 to step 0', () => {
    expect(bbsToStep({ bar: 0, beat: 0, step: 0 })).toBe(0)
  })

  it('converts BBS 0.1.0 to step 4', () => {
    expect(bbsToStep({ bar: 0, beat: 1, step: 0 })).toBe(4)
  })

  it('converts BBS 1.0.0 to step 16', () => {
    expect(bbsToStep({ bar: 1, beat: 0, step: 0 })).toBe(16)
  })

  it('converts arbitrary BBS correctly', () => {
    expect(bbsToStep({ bar: 1, beat: 1, step: 1 })).toBe(21)
  })

  it('converts last position of bar correctly', () => {
    expect(bbsToStep({ bar: 0, beat: 3, step: 3 })).toBe(15)
  })

  it('is inverse of stepToBBS', () => {
    for (let step = 0; step < 64; step++) {
      expect(bbsToStep(stepToBBS(step))).toBe(step)
    }
  })
})

describe('formatBBS', () => {
  it('formats as "bar.beat.step" (1-indexed)', () => {
    expect(formatBBS({ bar: 0, beat: 0, step: 0 })).toBe('1.1.1')
  })

  it('formats arbitrary position correctly', () => {
    expect(formatBBS({ bar: 1, beat: 2, step: 3 })).toBe('2.3.4')
  })

  it('formats high bar numbers correctly', () => {
    expect(formatBBS({ bar: 99, beat: 3, step: 3 })).toBe('100.4.4')
  })
})

describe('parseBBS', () => {
  it('parses "1.1.1" to 0-indexed position', () => {
    expect(parseBBS('1.1.1')).toEqual({ bar: 0, beat: 0, step: 0 })
  })

  it('parses arbitrary string correctly', () => {
    expect(parseBBS('2.3.4')).toEqual({ bar: 1, beat: 2, step: 3 })
  })

  it('is inverse of formatBBS', () => {
    const positions = [
      { bar: 0, beat: 0, step: 0 },
      { bar: 1, beat: 2, step: 3 },
      { bar: 10, beat: 3, step: 2 },
    ]
    for (const pos of positions) {
      expect(parseBBS(formatBBS(pos))).toEqual(pos)
    }
  })

  it('throws for invalid format (wrong number of parts)', () => {
    expect(() => parseBBS('1.1')).toThrow('Invalid BBS format')
    expect(() => parseBBS('1.1.1.1')).toThrow('Invalid BBS format')
    expect(() => parseBBS('1')).toThrow('Invalid BBS format')
  })

  it('throws for non-numeric parts', () => {
    expect(() => parseBBS('a.1.1')).toThrow('Invalid BBS format')
    expect(() => parseBBS('1.b.1')).toThrow('Invalid BBS format')
    expect(() => parseBBS('1.1.c')).toThrow('Invalid BBS format')
  })
})
