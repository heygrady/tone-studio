import { describe, expect, it } from 'vite-plus/test'
import {
  bbsStringToStep,
  offsetBbs,
  parsePosition,
  positionToSixteenths,
  stepToBbsString,
} from '../../src/time/time.js'

describe('bbsStringToStep', () => {
  it('converts known BBS strings to step values', () => {
    expect(bbsStringToStep('0:0:0')).toBe(0)
    expect(bbsStringToStep('1:0:0')).toBe(16)
    expect(bbsStringToStep('4:2:3')).toBe(75)
    expect(bbsStringToStep('0:1:0')).toBe(4)
    expect(bbsStringToStep('0:0:1')).toBe(1)
  })

  it('matches positionToSixteenths(parsePosition(s)) for known values', () => {
    const cases = ['0:0:0', '1:0:0', '4:2:3', '2:3:1', '0:1:2', '7:3:3']
    for (const s of cases) {
      expect(bbsStringToStep(s)).toBe(positionToSixteenths(parsePosition(s)))
    }
  })
})

describe('stepToBbsString', () => {
  it('converts known step values to BBS strings', () => {
    expect(stepToBbsString(0)).toBe('0:0:0')
    expect(stepToBbsString(16)).toBe('1:0:0')
    expect(stepToBbsString(75)).toBe('4:2:3')
  })

  it('round-trips with bbsStringToStep for 0..63', () => {
    for (let n = 0; n < 64; n++) {
      expect(bbsStringToStep(stepToBbsString(n))).toBe(n)
    }
  })

  it('round-trips from string to step and back', () => {
    const cases = ['0:0:0', '1:0:0', '4:2:3', '2:3:1', '0:1:2']
    for (const s of cases) {
      expect(stepToBbsString(bbsStringToStep(s))).toBe(s)
    }
  })
})

describe('offsetBbs', () => {
  it('offsets the bar component while preserving beat and sixteenth', () => {
    expect(offsetBbs('0:2:3', 10)).toBe('10:2:3')
    expect(offsetBbs('1:0:0', 4)).toBe('5:0:0')
    expect(offsetBbs('0:0:0', 0)).toBe('0:0:0')
    expect(offsetBbs('3:1:2', 7)).toBe('10:1:2')
  })
})
