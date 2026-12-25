import { describe, expect, it } from 'vite-plus/test'
import { createWindowKey, parseWindowKey } from '../src/utils.js'

describe('createWindowKey', () => {
  it('creates a colon-delimited key from components', () => {
    expect(createWindowKey('clip-1', 0, 4)).toBe('clip-1:0:4')
    expect(createWindowKey('clip-abc', 10, 14)).toBe('clip-abc:10:14')
  })

  it('handles clipIds that contain colons', () => {
    expect(createWindowKey('track:clip', 2, 6)).toBe('track:clip:2:6')
  })
})

describe('parseWindowKey', () => {
  it('parses a simple window key into its components', () => {
    const result = parseWindowKey('clip-1:0:4')
    expect(result.windowKey).toBe('clip-1:0:4')
    expect(result.clipId).toBe('clip-1')
    expect(result.barStart).toBe(0)
    expect(result.barEnd).toBe(4)
  })

  it('handles clipIds that contain colons', () => {
    const result = parseWindowKey('track:clip:2:6')
    expect(result.windowKey).toBe('track:clip:2:6')
    expect(result.clipId).toBe('track:clip')
    expect(result.barStart).toBe(2)
    expect(result.barEnd).toBe(6)
  })

  it('round-trips with createWindowKey', () => {
    const cases: [string, number, number][] = [
      ['clip-1', 0, 4],
      ['clip-abc', 10, 14],
      ['track:clip', 2, 6],
      ['a:b:c', 0, 1],
    ]
    for (const [clipId, barStart, barEnd] of cases) {
      const key = createWindowKey(clipId, barStart, barEnd)
      const parsed = parseWindowKey(key)
      expect(parsed.clipId).toBe(clipId)
      expect(parsed.barStart).toBe(barStart)
      expect(parsed.barEnd).toBe(barEnd)
      expect(parsed.windowKey).toBe(key)
    }
  })

  it('handles numeric barStart and barEnd correctly', () => {
    const result = parseWindowKey('clip-x:100:104')
    expect(result.barStart).toBe(100)
    expect(result.barEnd).toBe(104)
  })
})
