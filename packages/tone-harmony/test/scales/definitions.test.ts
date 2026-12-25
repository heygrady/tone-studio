import { describe, expect, it } from 'vite-plus/test'
import { SCALE_INTERVALS, SCALES } from '../../src/scales'

describe('SCALE_INTERVALS', () => {
  it('major alias has same intervals as ionian', () => {
    expect(SCALE_INTERVALS.major).toEqual(SCALE_INTERVALS.ionian)
  })

  it('minor alias has same intervals as aeolian', () => {
    expect(SCALE_INTERVALS.minor).toEqual(SCALE_INTERVALS.aeolian)
  })

  it('major intervals match SCALES.major', () => {
    expect(SCALE_INTERVALS.major).toEqual(SCALES.major)
  })

  it('minor intervals match SCALES.minor', () => {
    expect(SCALE_INTERVALS.minor).toEqual(SCALES.minor)
  })

  it('contains all seven modes plus major and minor aliases', () => {
    const keys = Object.keys(SCALE_INTERVALS)
    expect(keys).toHaveLength(9)
    expect(keys).toContain('major')
    expect(keys).toContain('minor')
    expect(keys).toContain('ionian')
    expect(keys).toContain('dorian')
    expect(keys).toContain('phrygian')
    expect(keys).toContain('lydian')
    expect(keys).toContain('mixolydian')
    expect(keys).toContain('aeolian')
    expect(keys).toContain('locrian')
  })
})
