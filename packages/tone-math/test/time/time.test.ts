import { describe, expect, it } from 'vite-plus/test'
import {
  beatsToSeconds,
  DEFAULT_TIME_SIGNATURE,
  getSixteenthsPerBar,
  getSixteenthsPerBeat,
  noteValueToSixteenths,
  parsePosition,
  positionToBeats,
  positionToSeconds,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  sixteenthsToSeconds,
} from '../../src/time/time.js'

describe('DEFAULT_TIME_SIGNATURE', () => {
  it('is 4/4', () => {
    expect(DEFAULT_TIME_SIGNATURE).toEqual({ numerator: 4, denominator: 4 })
  })
})

describe('getSixteenthsPerBeat', () => {
  it('returns 4 for 4/4 time', () => {
    expect(getSixteenthsPerBeat({ numerator: 4, denominator: 4 })).toBe(4)
  })

  it('returns 2 for 6/8 time', () => {
    expect(getSixteenthsPerBeat({ numerator: 6, denominator: 8 })).toBe(2)
  })

  it('returns 8 for 2/2 time', () => {
    expect(getSixteenthsPerBeat({ numerator: 2, denominator: 2 })).toBe(8)
  })
})

describe('getSixteenthsPerBar', () => {
  it('returns 16 for 4/4 time', () => {
    expect(getSixteenthsPerBar({ numerator: 4, denominator: 4 })).toBe(16)
  })

  it('returns 12 for 3/4 time', () => {
    expect(getSixteenthsPerBar({ numerator: 3, denominator: 4 })).toBe(12)
  })

  it('returns 12 for 6/8 time', () => {
    expect(getSixteenthsPerBar({ numerator: 6, denominator: 8 })).toBe(12)
  })
})

describe('positionToSixteenths', () => {
  const ts44 = DEFAULT_TIME_SIGNATURE

  it('converts bar 0 beat 0 to 0', () => {
    expect(positionToSixteenths({ bar: 0, beat: 0, sixteenth: 0 }, ts44)).toBe(
      0
    )
  })

  it('converts bar 1 to 16', () => {
    expect(positionToSixteenths({ bar: 1, beat: 0, sixteenth: 0 }, ts44)).toBe(
      16
    )
  })

  it('converts beat 2 to 8', () => {
    expect(positionToSixteenths({ bar: 0, beat: 2, sixteenth: 0 }, ts44)).toBe(
      8
    )
  })

  it('converts complex position correctly', () => {
    expect(positionToSixteenths({ bar: 2, beat: 1, sixteenth: 3 }, ts44)).toBe(
      39
    )
  })
})

describe('sixteenthsToPosition', () => {
  const ts44 = DEFAULT_TIME_SIGNATURE

  it('converts 0 to bar 0', () => {
    expect(sixteenthsToPosition(0, ts44)).toEqual({
      bar: 0,
      beat: 0,
      sixteenth: 0,
    })
  })

  it('converts 16 to bar 1', () => {
    expect(sixteenthsToPosition(16, ts44)).toEqual({
      bar: 1,
      beat: 0,
      sixteenth: 0,
    })
  })

  it('converts 20 to bar 1 beat 1', () => {
    expect(sixteenthsToPosition(20, ts44)).toEqual({
      bar: 1,
      beat: 1,
      sixteenth: 0,
    })
  })

  it('converts 39 to bar 2 beat 1 sixteenth 3', () => {
    expect(sixteenthsToPosition(39, ts44)).toEqual({
      bar: 2,
      beat: 1,
      sixteenth: 3,
    })
  })
})

describe('beatsToSeconds', () => {
  it('converts 1 beat at 120 BPM to 0.5 seconds', () => {
    expect(beatsToSeconds(1, 120)).toBe(0.5)
  })

  it('converts 4 beats at 60 BPM to 4 seconds', () => {
    expect(beatsToSeconds(4, 60)).toBe(4)
  })

  it('converts 2 beats at 90 BPM correctly', () => {
    expect(beatsToSeconds(2, 90)).toBeCloseTo(1.333, 2)
  })
})

describe('sixteenthsToSeconds', () => {
  it('converts 4 sixteenths (1 beat) at 120 BPM to 0.5 seconds in 4/4', () => {
    expect(sixteenthsToSeconds(4, 120)).toBe(0.5)
  })

  it('converts 16 sixteenths (4 beats) at 60 BPM to 4 seconds in 4/4', () => {
    expect(sixteenthsToSeconds(16, 60)).toBe(4)
  })

  it('converts 2 sixteenths (1 beat) at 120 BPM to 0.5 seconds in 6/8', () => {
    const ts68 = { numerator: 6, denominator: 8 }
    expect(sixteenthsToSeconds(2, 120, ts68)).toBe(0.5)
  })

  it('converts 12 sixteenths (6 beats) at 60 BPM to 6 seconds in 6/8', () => {
    const ts68 = { numerator: 6, denominator: 8 }
    expect(sixteenthsToSeconds(12, 60, ts68)).toBe(6)
  })
})

describe('positionToBeats', () => {
  const ts44 = DEFAULT_TIME_SIGNATURE

  it('converts bar 0 beat 0 to 0 beats', () => {
    expect(positionToBeats({ bar: 0, beat: 0, sixteenth: 0 }, ts44)).toBe(0)
  })

  it('converts bar 1 to 4 beats in 4/4', () => {
    expect(positionToBeats({ bar: 1, beat: 0, sixteenth: 0 }, ts44)).toBe(4)
  })

  it('converts beat 2 to 2 beats in 4/4', () => {
    expect(positionToBeats({ bar: 0, beat: 2, sixteenth: 0 }, ts44)).toBe(2)
  })

  it('converts bar 1 to 6 beats in 6/8', () => {
    const ts68 = { numerator: 6, denominator: 8 }
    expect(positionToBeats({ bar: 1, beat: 0, sixteenth: 0 }, ts68)).toBe(6)
  })

  it('converts beat 3 to 3 beats in 6/8', () => {
    const ts68 = { numerator: 6, denominator: 8 }
    expect(positionToBeats({ bar: 0, beat: 3, sixteenth: 0 }, ts68)).toBe(3)
  })
})

describe('positionToSeconds', () => {
  const ts44 = DEFAULT_TIME_SIGNATURE

  it('converts bar 1 at 120 BPM to 2 seconds', () => {
    expect(
      positionToSeconds({ bar: 1, beat: 0, sixteenth: 0 }, 120, ts44)
    ).toBe(2)
  })

  it('converts beat 2 at 60 BPM to 2 seconds', () => {
    expect(positionToSeconds({ bar: 0, beat: 2, sixteenth: 0 }, 60, ts44)).toBe(
      2
    )
  })
})

describe('parsePosition', () => {
  it('parses "0:0:0"', () => {
    expect(parsePosition('0:0:0')).toEqual({ bar: 0, beat: 0, sixteenth: 0 })
  })

  it('parses "4:2:3"', () => {
    expect(parsePosition('4:2:3')).toEqual({ bar: 4, beat: 2, sixteenth: 3 })
  })

  it('parses "1:0" (optional sixteenth)', () => {
    expect(parsePosition('1:0')).toEqual({ bar: 1, beat: 0, sixteenth: 0 })
  })

  it('parses decimal values', () => {
    expect(parsePosition('1.5:2.5:3.5')).toEqual({
      bar: 1.5,
      beat: 2.5,
      sixteenth: 3.5,
    })
  })

  it('throws on invalid format', () => {
    expect(() => parsePosition('invalid')).toThrow(
      'Invalid BarsBeatsSixteenths'
    )
  })

  it('throws on empty string', () => {
    expect(() => parsePosition('')).toThrow('Invalid BarsBeatsSixteenths')
  })
})

describe('positionToString', () => {
  it('formats position as BBS string', () => {
    expect(positionToString({ bar: 1, beat: 2, sixteenth: 3 })).toBe('1:2:3')
  })

  it('formats zero position', () => {
    expect(positionToString({ bar: 0, beat: 0, sixteenth: 0 })).toBe('0:0:0')
  })
})

describe('default TimeSignature (4/4)', () => {
  it('positionToSixteenths defaults to 4/4 when timeSignature is omitted', () => {
    const result = positionToSixteenths({ bar: 1, beat: 0, sixteenth: 0 })
    expect(result).toBe(16)
  })

  it('sixteenthsToPosition defaults to 4/4 when timeSignature is omitted', () => {
    const result = sixteenthsToPosition(16)
    expect(result).toEqual({ bar: 1, beat: 0, sixteenth: 0 })
  })

  it('positionToBeats defaults to 4/4 when timeSignature is omitted', () => {
    const result = positionToBeats({ bar: 1, beat: 0, sixteenth: 0 })
    expect(result).toBe(4)
  })

  it('positionToSeconds defaults to 4/4 when timeSignature is omitted', () => {
    const result = positionToSeconds({ bar: 1, beat: 0, sixteenth: 0 }, 120)
    expect(result).toBe(2)
  })

  it('positionToSixteenths with default matches explicit 4/4', () => {
    const pos = { bar: 2, beat: 1, sixteenth: 3 }
    const withDefault = positionToSixteenths(pos)
    const withExplicit = positionToSixteenths(pos, DEFAULT_TIME_SIGNATURE)
    expect(withDefault).toBe(withExplicit)
  })

  it('sixteenthsToPosition with default matches explicit 4/4', () => {
    const withDefault = sixteenthsToPosition(39)
    const withExplicit = sixteenthsToPosition(39, DEFAULT_TIME_SIGNATURE)
    expect(withDefault).toEqual(withExplicit)
  })
})

describe('noteValueToSixteenths', () => {
  it('converts whole note to 16 sixteenths', () => {
    expect(noteValueToSixteenths('1n')).toBe(16)
  })

  it('converts half note to 8 sixteenths', () => {
    expect(noteValueToSixteenths('2n')).toBe(8)
  })

  it('converts quarter note to 4 sixteenths', () => {
    expect(noteValueToSixteenths('4n')).toBe(4)
  })

  it('converts eighth note to 2 sixteenths', () => {
    expect(noteValueToSixteenths('8n')).toBe(2)
  })

  it('converts sixteenth note to 1 sixteenth', () => {
    expect(noteValueToSixteenths('16n')).toBe(1)
  })

  it('converts thirty-second note to 0.5 sixteenths', () => {
    expect(noteValueToSixteenths('32n')).toBe(0.5)
  })

  it('converts dotted quarter to 6 sixteenths', () => {
    expect(noteValueToSixteenths('4n.')).toBe(6)
  })

  it('converts dotted eighth to 3 sixteenths', () => {
    expect(noteValueToSixteenths('8n.')).toBe(3)
  })

  it('converts dotted half to 12 sixteenths', () => {
    expect(noteValueToSixteenths('2n.')).toBe(12)
  })

  it('converts eighth triplet to 4/3 sixteenths', () => {
    expect(noteValueToSixteenths('8t')).toBeCloseTo(4 / 3)
  })

  it('converts quarter triplet to 8/3 sixteenths', () => {
    expect(noteValueToSixteenths('4t')).toBeCloseTo(8 / 3)
  })

  it('converts sixteenth triplet to 2/3 sixteenths', () => {
    expect(noteValueToSixteenths('16t')).toBeCloseTo(2 / 3)
  })

  it('throws for unrecognized note value', () => {
    expect(() => noteValueToSixteenths('invalid')).toThrow(
      'Unknown note value: "invalid"'
    )
  })

  it('throws for empty string', () => {
    expect(() => noteValueToSixteenths('')).toThrow('Unknown note value')
  })
})

describe('roundtrip', () => {
  it('parsePosition -> positionToString preserves format', () => {
    const input = '4:2:3'
    const position = parsePosition(input)
    expect(positionToString(position)).toBe(input)
  })

  it('sixteenthsToPosition -> positionToSixteenths preserves value', () => {
    const ts44 = DEFAULT_TIME_SIGNATURE
    const input = 39
    const position = sixteenthsToPosition(input, ts44)
    expect(positionToSixteenths(position, ts44)).toBe(input)
  })
})
