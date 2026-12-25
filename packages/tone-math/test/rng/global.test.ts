import { describe, expect, it } from 'vite-plus/test'
import { globalRng } from '../../src/rng/global.js'

describe('globalRng', () => {
  it('has a fixed seed', () => {
    expect(globalRng.seed).toBe('tone-core-default')
  })

  it('produces values in valid range', () => {
    // Don't test exact values since global state can change between tests
    const val = globalRng.next()
    expect(val).toBeGreaterThanOrEqual(0)
    expect(val).toBeLessThan(1)
  })
})
