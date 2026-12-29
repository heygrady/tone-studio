import { describe, expect, it } from 'vite-plus/test'
import {
  bbsStringToStep,
  type MeterGrid,
  stepToBbsString,
} from '../src/index.js'

const METER_3_4: MeterGrid = { stepsPerBar: 12, beatsPerBar: 3 }
const METER_6_8: MeterGrid = { stepsPerBar: 12, beatsPerBar: 2 }
const METER_5_4: MeterGrid = { stepsPerBar: 20, beatsPerBar: 5 }
const METER_7_8: MeterGrid = { stepsPerBar: 14, beatsPerBar: 7 }

describe('meter-aware BBS string conversion', () => {
  it('preserves exact 4/4 default behavior when meter is omitted', () => {
    expect(bbsStringToStep('0:0:0')).toBe(0)
    expect(bbsStringToStep('1:0:0')).toBe(16)
    expect(bbsStringToStep('4:2:3')).toBe(75)
    expect(stepToBbsString(0)).toBe('0:0:0')
    expect(stepToBbsString(16)).toBe('1:0:0')
    expect(stepToBbsString(75)).toBe('4:2:3')
  })

  it('round-trips 3/4, 6/8, 5/4, and 7/8 meters accurately', () => {
    expect(bbsStringToStep('1:0:0', METER_3_4)).toBe(12)
    expect(bbsStringToStep('1:2:1', METER_3_4)).toBe(21)
    expect(stepToBbsString(21, METER_3_4)).toBe('1:2:1')

    expect(bbsStringToStep('1:1:3', METER_6_8)).toBe(21)
    expect(stepToBbsString(21, METER_6_8)).toBe('1:1:3')

    expect(bbsStringToStep('2:4:2', METER_5_4)).toBe(58)
    expect(stepToBbsString(58, METER_5_4)).toBe('2:4:2')

    expect(bbsStringToStep('1:5:1', METER_7_8)).toBe(25)
    expect(stepToBbsString(25, METER_7_8)).toBe('1:5:1')
  })
})
