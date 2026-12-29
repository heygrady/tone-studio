import { describe, expect, it } from 'vite-plus/test'
import {
  applySwing,
  bbsToStep,
  getSwingPositions,
  stepToBBS,
  type SwingMeter,
  swingOffset,
} from '../src/index.js'

const METER_4_4: SwingMeter = {
  stepsPerBar: 16,
  beatsPerBar: 4,
  swingSubdivision: '16n',
}
const METER_3_4: SwingMeter = {
  stepsPerBar: 12,
  beatsPerBar: 3,
  swingSubdivision: '8n',
}
const METER_6_8: SwingMeter = {
  stepsPerBar: 12,
  beatsPerBar: 2,
  swingSubdivision: '8t',
}
const METER_5_4: SwingMeter = {
  stepsPerBar: 20,
  beatsPerBar: 5,
  swingSubdivision: '16n',
}
const METER_7_8: SwingMeter = {
  stepsPerBar: 14,
  beatsPerBar: 7,
  swingSubdivision: '8n',
}

describe('meter-aware BBS and unified swing', () => {
  it('round-trips stepToBBS and bbsToStep across 4/4, 3/4, 6/8, 5/4, and 7/8', () => {
    expect(stepToBBS(16)).toEqual({ bar: 1, beat: 0, step: 0 })
    expect(bbsToStep({ bar: 1, beat: 2, step: 3 })).toBe(27)

    expect(stepToBBS(15, METER_3_4)).toEqual({ bar: 1, beat: 0, step: 3 })
    expect(bbsToStep({ bar: 1, beat: 2, step: 1 }, METER_3_4)).toBe(21)

    expect(stepToBBS(18, METER_6_8)).toEqual({ bar: 1, beat: 1, step: 0 })
    expect(bbsToStep({ bar: 1, beat: 1, step: 4 }, METER_6_8)).toBe(22)

    expect(stepToBBS(36, METER_5_4)).toEqual({ bar: 1, beat: 4, step: 0 })
    expect(bbsToStep({ bar: 1, beat: 4, step: 2 }, METER_5_4)).toBe(38)

    expect(stepToBBS(19, METER_7_8)).toEqual({ bar: 1, beat: 2, step: 1 })
    expect(bbsToStep({ bar: 1, beat: 2, step: 1 }, METER_7_8)).toBe(19)
  })

  it('unifies 8n, 16n, and 8t swing positions by MeterSpec while preserving legacy numeric API', () => {
    expect(getSwingPositions(16)).toEqual([2, 6, 10, 14])
    expect(getSwingPositions(8)).toEqual([1, 3, 5, 7])

    expect(getSwingPositions(METER_4_4)).toEqual([1, 3, 5, 7, 9, 11, 13, 15])
    expect(getSwingPositions(METER_3_4)).toEqual([2, 6, 10])
    expect(getSwingPositions(METER_6_8)).toEqual([1, 4, 7, 10])
    expect(getSwingPositions(METER_5_4)).toEqual([
      1, 3, 5, 7, 9, 11, 13, 15, 17, 19,
    ])
    expect(getSwingPositions(METER_7_8)).toEqual([1, 3, 5, 7, 9, 11, 13])

    expect(swingOffset(1, 0.6, METER_4_4)).toBeCloseTo(0.2, 5)
    expect(swingOffset(2, 0.6, METER_3_4)).toBeCloseTo(0.2, 5)
    expect(swingOffset(4, 0.6, METER_6_8)).toBeCloseTo(0.2, 5)

    const swung = applySwing(
      [
        { step: 0, duration: 1, isStrong: true },
        { step: 4, duration: 1, isStrong: false },
      ],
      0.6,
      METER_6_8
    )
    expect(swung[0]?.step).toBe(0)
    expect(swung[1]?.step).toBeCloseTo(4.2, 5)
  })
})
