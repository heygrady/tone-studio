import { describe, expect, it } from 'vite-plus/test'
import {
  getPhraseArcModulation,
  getPhraseIntensity,
  getRegionForBar,
  isPhraseBoundary,
  isTransitionRegion,
  REGION_TARGETS,
} from '../../src/phraseArc/arc.js'

describe('getRegionForBar', () => {
  it('returns establish for bar 0', () => {
    expect(getRegionForBar(0, 4)).toBe('establish')
  })

  it('returns build for bar 1', () => {
    expect(getRegionForBar(1, 4)).toBe('build')
  })

  it('returns peak for bar 2', () => {
    expect(getRegionForBar(2, 4)).toBe('peak')
  })

  it('returns transition for bar 3', () => {
    expect(getRegionForBar(3, 4)).toBe('transition')
  })

  it('wraps correctly for phrases', () => {
    expect(getRegionForBar(4, 4)).toBe('establish') // Bar 4 = bar 0 of next phrase
    expect(getRegionForBar(5, 4)).toBe('build')
    expect(getRegionForBar(6, 4)).toBe('peak')
    expect(getRegionForBar(7, 4)).toBe('transition')
  })

  it('handles 8-bar phrases', () => {
    expect(getRegionForBar(0, 8)).toBe('establish')
    expect(getRegionForBar(1, 8)).toBe('establish') // Still in first quarter
    expect(getRegionForBar(2, 8)).toBe('build')
    expect(getRegionForBar(4, 8)).toBe('peak')
    expect(getRegionForBar(6, 8)).toBe('transition')
  })

  it('defaults to 4-bar phrases', () => {
    expect(getRegionForBar(0)).toBe('establish')
    expect(getRegionForBar(3)).toBe('transition')
  })
})

describe('getPhraseArcModulation', () => {
  it('returns valid modulation at phrase start', () => {
    const mod = getPhraseArcModulation(0, 0)
    expect(mod.region).toBe('establish')
    expect(mod.phraseProgress).toBe(0)
    expect(mod.regionProgress).toBe(0)
    expect(mod.densityModulation).toBeGreaterThan(0)
    expect(mod.velocityModulation).toBeGreaterThan(0)
  })

  it('returns peak region for bar 2', () => {
    const mod = getPhraseArcModulation(2, 0)
    expect(mod.region).toBe('peak')
    expect(mod.densityModulation).toBeGreaterThan(1) // Peak is energized
  })

  it('returns transition region for bar 3', () => {
    const mod = getPhraseArcModulation(3, 0)
    expect(mod.region).toBe('transition')
    expect(mod.densityModulation).toBeLessThan(1) // Transition pulls back
  })

  it('respects custom phrase length', () => {
    const mod = getPhraseArcModulation(1, 0, { phraseLength: 8 })
    // Bar 1 in an 8-bar phrase should be in 'establish' (first quarter: bars 0-1)
    expect(mod.region).toBe('establish')

    // Bar 2 in an 8-bar phrase should be in 'build' (second quarter: bars 2-3)
    const mod2 = getPhraseArcModulation(2, 0, { phraseLength: 8 })
    expect(mod2.region).toBe('build')
  })

  it('respects custom density range', () => {
    const mod = getPhraseArcModulation(2, 0, { densityRange: [0.5, 2.0] })
    expect(mod.densityModulation).toBeGreaterThanOrEqual(0.5)
    expect(mod.densityModulation).toBeLessThanOrEqual(2.0)
  })

  it('respects custom velocity range', () => {
    const mod = getPhraseArcModulation(2, 0, { velocityRange: [0.7, 1.3] })
    expect(mod.velocityModulation).toBeGreaterThanOrEqual(0.7)
    expect(mod.velocityModulation).toBeLessThanOrEqual(1.3)
  })

  it('calculates correct phrase progress', () => {
    // Bar 0, step 0 = 0% through phrase
    expect(getPhraseArcModulation(0, 0).phraseProgress).toBeCloseTo(0)

    // Bar 1, step 0 = 25% through phrase (16 steps per bar)
    expect(getPhraseArcModulation(1, 0).phraseProgress).toBeCloseTo(0.25)

    // Bar 2, step 0 = 50% through phrase
    expect(getPhraseArcModulation(2, 0).phraseProgress).toBeCloseTo(0.5)

    // Bar 3, step 8 = 87.5% through phrase
    expect(getPhraseArcModulation(3, 8).phraseProgress).toBeCloseTo(0.875)
  })

  it('calculates correct region progress', () => {
    // Start of establish region
    expect(getPhraseArcModulation(0, 0).regionProgress).toBeCloseTo(0)

    // Middle of establish region
    expect(getPhraseArcModulation(0, 8).regionProgress).toBeCloseTo(0.5)

    // End of establish region
    expect(getPhraseArcModulation(0, 15).regionProgress).toBeCloseTo(0.9375)
  })

  it('clamps region progress to 0-1', () => {
    for (let bar = 0; bar < 8; bar++) {
      for (let step = 0; step < 16; step++) {
        const mod = getPhraseArcModulation(bar, step)
        expect(mod.regionProgress).toBeGreaterThanOrEqual(0)
        expect(mod.regionProgress).toBeLessThanOrEqual(1)
      }
    }
  })
})

describe('isPhraseBoundary', () => {
  it('returns true at bar 0, step 0', () => {
    expect(isPhraseBoundary(0, 0)).toBe(true)
  })

  it('returns true at bar 4, step 0 (next phrase)', () => {
    expect(isPhraseBoundary(4, 0)).toBe(true)
  })

  it('returns true at bar 8, step 0', () => {
    expect(isPhraseBoundary(8, 0)).toBe(true)
  })

  it('returns false for step > 0', () => {
    expect(isPhraseBoundary(0, 1)).toBe(false)
    expect(isPhraseBoundary(4, 4)).toBe(false)
  })

  it('returns false for non-phrase-start bars', () => {
    expect(isPhraseBoundary(1, 0)).toBe(false)
    expect(isPhraseBoundary(2, 0)).toBe(false)
    expect(isPhraseBoundary(3, 0)).toBe(false)
  })

  it('respects custom phrase length', () => {
    expect(isPhraseBoundary(0, 0, 8)).toBe(true)
    expect(isPhraseBoundary(4, 0, 8)).toBe(false) // Mid-phrase in 8-bar
    expect(isPhraseBoundary(8, 0, 8)).toBe(true)
  })
})

describe('isTransitionRegion', () => {
  it('returns true for bar 3', () => {
    expect(isTransitionRegion(3, 4)).toBe(true)
  })

  it('returns true for bar 7 (second phrase)', () => {
    expect(isTransitionRegion(7, 4)).toBe(true)
  })

  it('returns false for non-transition bars', () => {
    expect(isTransitionRegion(0, 4)).toBe(false)
    expect(isTransitionRegion(1, 4)).toBe(false)
    expect(isTransitionRegion(2, 4)).toBe(false)
  })

  it('defaults to 4-bar phrases', () => {
    expect(isTransitionRegion(3)).toBe(true)
    expect(isTransitionRegion(2)).toBe(false)
  })

  it('handles 8-bar phrases', () => {
    expect(isTransitionRegion(6, 8)).toBe(true)
    expect(isTransitionRegion(7, 8)).toBe(true)
    expect(isTransitionRegion(3, 8)).toBe(false) // Still in build
  })
})

describe('getPhraseIntensity', () => {
  it('returns value between 0 and 1', () => {
    for (let bar = 0; bar < 8; bar++) {
      for (let step = 0; step < 16; step++) {
        const intensity = getPhraseIntensity(bar, step)
        expect(intensity).toBeGreaterThanOrEqual(0)
        expect(intensity).toBeLessThanOrEqual(1)
      }
    }
  })

  it('is higher during peak region', () => {
    const establishIntensity = getPhraseIntensity(0, 0)
    const peakIntensity = getPhraseIntensity(2, 0)
    expect(peakIntensity).toBeGreaterThan(establishIntensity)
  })

  it('is lower during transition region', () => {
    const peakIntensity = getPhraseIntensity(2, 0)
    const transitionIntensity = getPhraseIntensity(3, 0)
    expect(transitionIntensity).toBeLessThan(peakIntensity)
  })

  it('respects custom phrase length', () => {
    // In 8-bar phrase, bar 2 is still establish (low intensity)
    const intensity8 = getPhraseIntensity(2, 0, 8)
    // In 4-bar phrase, bar 2 is peak (high intensity)
    const intensity4 = getPhraseIntensity(2, 0, 4)
    expect(intensity4).toBeGreaterThan(intensity8)
  })
})

describe('REGION_TARGETS musical ordering', () => {
  it('peak has highest density target (musical climax)', () => {
    const [peakDensity] = REGION_TARGETS.peak
    const [establishDensity] = REGION_TARGETS.establish
    const [transitionDensity] = REGION_TARGETS.transition
    expect(peakDensity).toBeGreaterThan(establishDensity)
    expect(peakDensity).toBeGreaterThan(transitionDensity)
  })

  it('transition has lowest density target (musical rest)', () => {
    const [transitionDensity] = REGION_TARGETS.transition
    const [establishDensity] = REGION_TARGETS.establish
    const [buildDensity] = REGION_TARGETS.build
    const [peakDensity] = REGION_TARGETS.peak
    expect(transitionDensity).toBeLessThan(establishDensity)
    expect(transitionDensity).toBeLessThan(buildDensity)
    expect(transitionDensity).toBeLessThan(peakDensity)
  })
})
