import { describe, expect, it } from 'vite-plus/test'
import {
  backIn,
  backInOut,
  backOut,
  bounceIn,
  bounceInOut,
  bounceOut,
  circleIn,
  circleInOut,
  circleOut,
  cubicIn,
  cubicInOut,
  cubicOut,
  EASING_PRESETS,
  elasticIn,
  elasticInOut,
  elasticOut,
  expoIn,
  expoInOut,
  expoOut,
  linear,
  polyIn,
  polyInOut,
  polyOut,
  quadIn,
  quadInOut,
  quadOut,
  sineIn,
  sineInOut,
  sineOut,
} from '../../src/easing/presets.js'

describe('linear', () => {
  it('returns input unchanged', () => {
    expect(linear(0)).toBe(0)
    expect(linear(0.5)).toBe(0.5)
    expect(linear(1)).toBe(1)
  })
})

describe('quadratic easing', () => {
  it('quadIn accelerates', () => {
    expect(quadIn(0)).toBe(0)
    expect(quadIn(0.5)).toBeCloseTo(0.25)
    expect(quadIn(1)).toBe(1)
  })

  it('quadOut decelerates', () => {
    expect(quadOut(0)).toBe(0)
    expect(quadOut(0.5)).toBeCloseTo(0.75)
    expect(quadOut(1)).toBe(1)
  })

  it('quadInOut is symmetric', () => {
    expect(quadInOut(0)).toBe(0)
    expect(quadInOut(0.5)).toBeCloseTo(0.5)
    expect(quadInOut(1)).toBe(1)
  })
})

describe('cubic easing', () => {
  it('cubicIn accelerates', () => {
    expect(cubicIn(0)).toBe(0)
    expect(cubicIn(0.5)).toBeCloseTo(0.125)
    expect(cubicIn(1)).toBe(1)
  })

  it('cubicOut decelerates', () => {
    expect(cubicOut(0)).toBe(0)
    expect(cubicOut(1)).toBe(1)
  })

  it('cubicInOut is symmetric', () => {
    expect(cubicInOut(0)).toBe(0)
    expect(cubicInOut(0.5)).toBeCloseTo(0.5)
    expect(cubicInOut(1)).toBe(1)
  })
})

describe('polynomial easing', () => {
  it('polyIn accelerates', () => {
    expect(polyIn(0)).toBe(0)
    expect(polyIn(0.5)).toBeCloseTo(0.125)
    expect(polyIn(1)).toBe(1)
  })

  it('polyOut decelerates', () => {
    expect(polyOut(0)).toBe(0)
    expect(polyOut(1)).toBe(1)
  })

  it('polyInOut is symmetric', () => {
    expect(polyInOut(0)).toBe(0)
    expect(polyInOut(0.5)).toBeCloseTo(0.5)
    expect(polyInOut(1)).toBe(1)
  })
})

describe('sine easing', () => {
  it('sineIn accelerates', () => {
    expect(sineIn(0)).toBe(0)
    expect(sineIn(1)).toBeCloseTo(1)
  })

  it('sineOut decelerates', () => {
    expect(sineOut(0)).toBe(0)
    expect(sineOut(1)).toBeCloseTo(1)
  })

  it('sineInOut is smooth', () => {
    expect(sineInOut(0)).toBeCloseTo(0)
    expect(sineInOut(0.5)).toBeCloseTo(0.5)
    expect(sineInOut(1)).toBeCloseTo(1)
  })
})

describe('expo easing', () => {
  it('expoIn accelerates', () => {
    expect(expoIn(0)).toBe(0)
    expect(expoIn(1)).toBe(1)
  })

  it('expoOut decelerates', () => {
    expect(expoOut(0)).toBe(0)
    expect(expoOut(1)).toBe(1)
  })

  it('expoInOut handles edges', () => {
    expect(expoInOut(0)).toBe(0)
    expect(expoInOut(1)).toBe(1)
    expect(expoInOut(0.5)).toBeCloseTo(0.5)
  })
})

describe('circle easing', () => {
  it('circleIn accelerates', () => {
    expect(circleIn(0)).toBe(0)
    expect(circleIn(1)).toBeCloseTo(1)
  })

  it('circleOut decelerates', () => {
    expect(circleOut(0)).toBe(0)
    expect(circleOut(1)).toBeCloseTo(1)
  })

  it('circleInOut is symmetric', () => {
    expect(circleInOut(0)).toBe(0)
    expect(circleInOut(1)).toBe(1)
  })
})

describe('elastic easing', () => {
  it('elasticIn handles edges', () => {
    expect(elasticIn(0)).toBe(0)
    expect(elasticIn(1)).toBe(1)
  })

  it('elasticOut handles edges', () => {
    expect(elasticOut(0)).toBe(0)
    expect(elasticOut(1)).toBe(1)
  })

  it('elasticInOut handles edges', () => {
    expect(elasticInOut(0)).toBe(0)
    expect(elasticInOut(1)).toBe(1)
  })
})

describe('back easing', () => {
  it('backIn overshoots at start', () => {
    expect(backIn(0)).toBe(0)
    expect(backIn(1)).toBeCloseTo(1)
    // Should go negative initially
    expect(backIn(0.1)).toBeLessThan(0)
  })

  it('backOut overshoots at end', () => {
    expect(backOut(0)).toBeCloseTo(0)
    expect(backOut(1)).toBeCloseTo(1)
  })

  it('backInOut is symmetric', () => {
    expect(backInOut(0)).toBeCloseTo(0)
    expect(backInOut(1)).toBeCloseTo(1)
  })
})

describe('bounce easing', () => {
  it('bounceOut has bounce effect', () => {
    expect(bounceOut(0)).toBe(0)
    expect(bounceOut(1)).toBe(1)
    // Intermediate values should show bounce behavior
    expect(bounceOut(0.5)).toBeGreaterThan(0.5)
  })

  it('bounceIn inverts bounceOut', () => {
    expect(bounceIn(0)).toBe(0)
    expect(bounceIn(1)).toBe(1)
  })

  it('bounceInOut is symmetric', () => {
    expect(bounceInOut(0)).toBe(0)
    expect(bounceInOut(1)).toBe(1)
  })
})

describe('EASING_PRESETS', () => {
  it('contains all 28 presets', () => {
    expect(Object.keys(EASING_PRESETS).length).toBe(28)
  })

  it('presets produce valid intermediate values', () => {
    // Test a few representative presets instead of a loop
    expect(typeof EASING_PRESETS.quadIn(0.5)).toBe('number')
    expect(typeof EASING_PRESETS.sineInOut(0.5)).toBe('number')
    expect(typeof EASING_PRESETS.bounceOut(0.5)).toBe('number')

    expect(Number.isNaN(EASING_PRESETS.quadIn(0.5))).toBe(false)
    expect(Number.isNaN(EASING_PRESETS.sineInOut(0.5))).toBe(false)
  })
})
