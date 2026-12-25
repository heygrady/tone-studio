import { describe, expect, it } from 'vite-plus/test'

import { bjorklund, euclidean } from '../../src/euclidean/bjorklund.js'

describe('euclidean', () => {
  it('generates correct pattern for E(3,8) tresillo', () => {
    const pattern = euclidean(3, 8)
    expect(pattern).toEqual([
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      false,
    ])
  })

  it('generates correct pattern for E(5,8) cinquillo', () => {
    const pattern = euclidean(5, 8)
    // E(5,8) distributes 5 hits evenly across 8 steps
    // Bresenham produces x.x.xx.x
    expect(pattern).toEqual([true, false, true, false, true, true, false, true])
  })

  it('returns all true when hits >= steps', () => {
    expect(euclidean(8, 8)).toEqual(Array(8).fill(true))
    expect(euclidean(10, 8)).toEqual(Array(8).fill(true))
  })

  it('returns all false when hits <= 0', () => {
    expect(euclidean(0, 8)).toEqual(Array(8).fill(false))
    expect(euclidean(-1, 8)).toEqual(Array(8).fill(false))
  })

  it('returns empty array when steps <= 0', () => {
    expect(euclidean(3, 0)).toEqual([])
    expect(euclidean(3, -1)).toEqual([])
  })

  it('applies rotation correctly', () => {
    const base = euclidean(3, 8)
    const rotated = euclidean(3, 8, 1)
    expect(rotated).toEqual([...base.slice(1), base[0]])
  })

  it('handles rotation larger than steps', () => {
    const base = euclidean(3, 8)
    const rotated = euclidean(3, 8, 9) // 9 % 8 = 1
    expect(rotated).toEqual([...base.slice(1), base[0]])
  })

  it('handles negative rotation', () => {
    const base = euclidean(3, 8)
    const rotated = euclidean(3, 8, -1)
    expect(rotated).toEqual([base[base.length - 1], ...base.slice(0, -1)])
  })

  it('preserves hit count after rotation', () => {
    const rotated = euclidean(5, 16, 7)
    const hitCount = rotated.filter(Boolean).length
    expect(hitCount).toBe(5)
  })
})

describe('bjorklund', () => {
  it('produces mathematically correct Bjorklund pattern', () => {
    const pattern = bjorklund(5, 13)
    const hitCount = pattern.filter(Boolean).length
    expect(hitCount).toBe(5)
    expect(pattern.length).toBe(13)
  })

  it('handles edge case of k=0', () => {
    // 0 hits in 8 steps = 8 rests
    expect(bjorklund(0, 8)).toEqual(Array(8).fill(false))
  })

  it('handles edge case of n=0', () => {
    expect(bjorklund(3, 0)).toEqual([])
  })

  it('handles k >= n', () => {
    expect(bjorklund(8, 8)).toEqual(Array(8).fill(true))
    expect(bjorklund(10, 8)).toEqual(Array(8).fill(true))
  })

  it('handles rotation', () => {
    const base = bjorklund(3, 8)
    const rotated = bjorklund(3, 8, 2)
    expect(rotated).toEqual([...base.slice(2), ...base.slice(0, 2)])
  })
})
