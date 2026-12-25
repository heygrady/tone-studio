import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'

import {
  getBarWithinPhrase,
  getFillDensity,
  getFillWindowSteps,
  getPhraseNumber,
  isFillWindow,
  isPhraseEndBar,
  isPhraseStartBar,
  shouldPlayFill,
} from '../../src/time/index.js'

describe('isFillWindow', () => {
  it('returns true for last bar of phrase, steps 8-15', () => {
    expect(isFillWindow(3, 8)).toBe(true)
    expect(isFillWindow(3, 12)).toBe(true)
    expect(isFillWindow(3, 15)).toBe(true)
  })

  it('returns false for non-last bars', () => {
    expect(isFillWindow(0, 12)).toBe(false)
    expect(isFillWindow(1, 12)).toBe(false)
    expect(isFillWindow(2, 12)).toBe(false)
  })

  it('returns false for early steps in last bar', () => {
    expect(isFillWindow(3, 0)).toBe(false)
    expect(isFillWindow(3, 7)).toBe(false)
  })

  it('respects custom phrase length', () => {
    // 8-bar phrase: last bar is 7
    expect(isFillWindow(7, 8, 8)).toBe(true)
    expect(isFillWindow(3, 8, 8)).toBe(false)
  })

  it('works for subsequent phrases', () => {
    // Second phrase ends at bar 7
    expect(isFillWindow(7, 8)).toBe(true)
    // Third phrase ends at bar 11
    expect(isFillWindow(11, 8)).toBe(true)
  })
})

describe('isPhraseEndBar', () => {
  it('returns true for last bar of phrase', () => {
    expect(isPhraseEndBar(3)).toBe(true)
    expect(isPhraseEndBar(7)).toBe(true)
    expect(isPhraseEndBar(11)).toBe(true)
  })

  it('returns false for non-last bars', () => {
    expect(isPhraseEndBar(0)).toBe(false)
    expect(isPhraseEndBar(1)).toBe(false)
    expect(isPhraseEndBar(2)).toBe(false)
    expect(isPhraseEndBar(4)).toBe(false)
  })

  it('respects custom phrase length', () => {
    expect(isPhraseEndBar(7, 8)).toBe(true)
    expect(isPhraseEndBar(15, 8)).toBe(true)
    expect(isPhraseEndBar(3, 8)).toBe(false)
  })

  it('handles invalid phrase length', () => {
    expect(isPhraseEndBar(3, 0)).toBe(false)
    expect(isPhraseEndBar(3, -1)).toBe(false)
  })
})

describe('isPhraseStartBar', () => {
  it('returns true for first bar of phrase', () => {
    expect(isPhraseStartBar(0)).toBe(true)
    expect(isPhraseStartBar(4)).toBe(true)
    expect(isPhraseStartBar(8)).toBe(true)
  })

  it('returns false for non-first bars', () => {
    expect(isPhraseStartBar(1)).toBe(false)
    expect(isPhraseStartBar(2)).toBe(false)
    expect(isPhraseStartBar(3)).toBe(false)
    expect(isPhraseStartBar(5)).toBe(false)
  })

  it('respects custom phrase length', () => {
    expect(isPhraseStartBar(0, 8)).toBe(true)
    expect(isPhraseStartBar(8, 8)).toBe(true)
    expect(isPhraseStartBar(4, 8)).toBe(false)
  })

  it('handles invalid phrase length', () => {
    expect(isPhraseStartBar(0, 0)).toBe(false)
    expect(isPhraseStartBar(0, -1)).toBe(false)
  })
})

describe('getFillWindowSteps', () => {
  it('returns default fill window steps', () => {
    expect(getFillWindowSteps()).toEqual([8, 9, 10, 11, 12, 13, 14, 15])
  })

  it('respects custom fill start', () => {
    expect(getFillWindowSteps(12)).toEqual([12, 13, 14, 15])
    expect(getFillWindowSteps(14)).toEqual([14, 15])
  })

  it('returns empty array for fill start >= 16', () => {
    expect(getFillWindowSteps(16)).toEqual([])
    expect(getFillWindowSteps(20)).toEqual([])
  })
})

describe('getBarWithinPhrase', () => {
  it('returns position within first phrase', () => {
    expect(getBarWithinPhrase(0)).toBe(0)
    expect(getBarWithinPhrase(1)).toBe(1)
    expect(getBarWithinPhrase(2)).toBe(2)
    expect(getBarWithinPhrase(3)).toBe(3)
  })

  it('wraps around for subsequent phrases', () => {
    expect(getBarWithinPhrase(4)).toBe(0)
    expect(getBarWithinPhrase(5)).toBe(1)
    expect(getBarWithinPhrase(7)).toBe(3)
    expect(getBarWithinPhrase(8)).toBe(0)
  })

  it('respects custom phrase length', () => {
    expect(getBarWithinPhrase(7, 8)).toBe(7)
    expect(getBarWithinPhrase(8, 8)).toBe(0)
  })

  it('handles invalid phrase length', () => {
    expect(getBarWithinPhrase(5, 0)).toBe(0)
  })
})

describe('getPhraseNumber', () => {
  it('returns 0 for bars 0-3', () => {
    expect(getPhraseNumber(0)).toBe(0)
    expect(getPhraseNumber(1)).toBe(0)
    expect(getPhraseNumber(2)).toBe(0)
    expect(getPhraseNumber(3)).toBe(0)
  })

  it('increments for each phrase', () => {
    expect(getPhraseNumber(4)).toBe(1)
    expect(getPhraseNumber(7)).toBe(1)
    expect(getPhraseNumber(8)).toBe(2)
    expect(getPhraseNumber(12)).toBe(3)
  })

  it('respects custom phrase length', () => {
    expect(getPhraseNumber(7, 8)).toBe(0)
    expect(getPhraseNumber(8, 8)).toBe(1)
    expect(getPhraseNumber(16, 8)).toBe(2)
  })

  it('handles invalid phrase length', () => {
    expect(getPhraseNumber(5, 0)).toBe(0)
  })
})

describe('getFillDensity', () => {
  it('returns low for phrase 0', () => {
    expect(getFillDensity(0)).toBe('low')
  })

  it('returns high for phrase 1', () => {
    expect(getFillDensity(1)).toBe('high')
  })

  it('returns medium for phrase 2', () => {
    expect(getFillDensity(2)).toBe('medium')
  })

  it('returns high for phrase 3', () => {
    expect(getFillDensity(3)).toBe('high')
  })

  it('cycles through pattern', () => {
    // Pattern: low, high, medium, high, low, high, medium, high...
    expect(getFillDensity(4)).toBe('low')
    expect(getFillDensity(5)).toBe('high')
    expect(getFillDensity(6)).toBe('medium')
    expect(getFillDensity(7)).toBe('high')
    expect(getFillDensity(8)).toBe('low')
  })
})

describe('shouldPlayFill', () => {
  it('always returns true for last bar of phrase', () => {
    const rng = new Rng('test')
    // Bar 3 is last bar of 4-bar phrase
    for (let i = 0; i < 10; i++) {
      expect(shouldPlayFill(3, 4, rng)).toBe(true)
    }
  })

  it('returns false for invalid phrase length', () => {
    const rng = new Rng('test')
    expect(shouldPlayFill(3, 0, rng)).toBe(false)
    expect(shouldPlayFill(3, -1, rng)).toBe(false)
  })

  it('produces consistent results with same seed', () => {
    const results1: boolean[] = []
    const results2: boolean[] = []

    for (let i = 0; i < 10; i++) {
      const rng1 = new Rng('same-seed')
      const rng2 = new Rng('same-seed')

      // Bar 2 (second to last) has ~50% chance
      results1.push(shouldPlayFill(2, 4, rng1))
      results2.push(shouldPlayFill(2, 4, rng2))
    }

    expect(results1).toEqual(results2)
  })

  it('has decreasing probability farther from phrase end', () => {
    // Run many iterations to verify probability distribution
    const rng = new Rng('distribution-test')
    let fillsBar2 = 0
    let fillsBar1 = 0
    let fillsBar0 = 0
    const iterations = 1000

    for (let i = 0; i < iterations; i++) {
      if (shouldPlayFill(2, 4, rng)) fillsBar2++
      if (shouldPlayFill(1, 4, rng)) fillsBar1++
      if (shouldPlayFill(0, 4, rng)) fillsBar0++
    }

    // Bar 2: ~50% (second to last)
    // Bar 1: ~25% (third to last)
    // Bar 0: ~12.5% (fourth to last)
    expect(fillsBar2).toBeGreaterThan(fillsBar1)
    expect(fillsBar1).toBeGreaterThan(fillsBar0)

    // Rough probability checks (with tolerance for randomness)
    expect(fillsBar2 / iterations).toBeGreaterThan(0.4)
    expect(fillsBar2 / iterations).toBeLessThan(0.6)
    expect(fillsBar1 / iterations).toBeGreaterThan(0.15)
    expect(fillsBar1 / iterations).toBeLessThan(0.35)
  })
})
