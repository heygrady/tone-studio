import { describe, expect, it } from 'vite-plus/test'
import {
  barToPosition,
  parseBarFromPosition,
  parseBeatFromPosition,
  parseFractionalBarFromPosition,
} from '../../src/transport/position.js'

describe('position utilities', () => {
  it('should parse bar from position string', () => {
    expect(parseBarFromPosition('4:2:3')).toBe(4)
    expect(parseBarFromPosition('0:0:0')).toBe(0)
    expect(parseBarFromPosition('')).toBe(0)
    expect(parseBarFromPosition('12i:0:0')).toBe(12)
  })

  it('should parse beat from position string', () => {
    expect(parseBeatFromPosition('4:2:3')).toBe(2)
    expect(parseBeatFromPosition('0:0:0')).toBe(0)
    expect(parseBeatFromPosition('')).toBe(0)
  })

  it('should parse fractional bar from position', () => {
    const ts = { numerator: 4, denominator: 4 }
    expect(parseFractionalBarFromPosition('1:2:0', ts)).toBe(1.5)
    expect(parseFractionalBarFromPosition('0:0:0', ts)).toBe(0)
  })

  it('should convert bar to position string', () => {
    const ts = { numerator: 4, denominator: 4 }
    expect(barToPosition(1.5, ts)).toBe('1:2:0')
    expect(barToPosition(0, ts)).toBe('0:0:0')
  })
})
