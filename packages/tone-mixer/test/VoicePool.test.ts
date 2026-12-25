import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { type Voice, VoicePool } from '../src/devices/VoicePool.js'

describe('VoicePool', () => {
  let voices: Voice<string>[]
  let pool: VoicePool<string>

  beforeEach(() => {
    voices = Array.from({ length: 3 }, (_, i) => ({
      id: `v${i}`,
      node: `node${i}`,
      status: 'free' as const,
    }))
    pool = new VoicePool(voices)
  })

  it('should allocate a free voice', () => {
    const result = pool.allocate(60, 0.8, 10, 'none')
    expect(result).toBeDefined()
    expect(result?.voice.id).toBe('v0')
    expect(result?.voice.status).toBe('active')
    expect(result?.voice.note).toBe(60)
    expect(result?.stolen).toBe(false)
  })

  it('should find an existing voice for the same note', () => {
    pool.allocate(60, 0.8, 10, 'none')
    const result = pool.allocate(60, 0.9, 11, 'none')
    expect(result?.voice.id).toBe('v0')
    expect(result?.voice.velocity).toBe(0.9)
    expect(result?.stolen).toBe(false)
  })

  it('should steal the oldest voice', () => {
    pool.allocate(60, 0.8, 10, 'oldest') // v0
    pool.allocate(62, 0.8, 11, 'oldest') // v1
    pool.allocate(64, 0.8, 12, 'oldest') // v2

    // All full, next should steal v0 (oldest)
    const result = pool.allocate(65, 0.8, 13, 'oldest')
    expect(result?.voice.id).toBe('v0')
    expect(result?.stolen).toBe(true)
    expect(result?.previousNote).toBe(60)
    expect(pool.getVoiceByNote(60)).toBeUndefined()
    expect(pool.getVoiceByNote(65)).toBeDefined()
  })

  it('should steal the quietest voice', () => {
    pool.allocate(60, 0.9, 10, 'quietest') // v0
    pool.allocate(62, 0.5, 11, 'quietest') // v1
    pool.allocate(64, 0.8, 12, 'quietest') // v2

    // All full, next should steal v1 (quietest)
    const result = pool.allocate(65, 0.8, 13, 'quietest')
    expect(result?.voice.id).toBe('v1')
    expect(result?.stolen).toBe(true)
  })

  it('should return undefined if pool is full and stealMode is none', () => {
    pool.allocate(60, 0.8, 10, 'none') // v0
    pool.allocate(62, 0.8, 11, 'none') // v1
    pool.allocate(64, 0.8, 12, 'none') // v2

    const result = pool.allocate(65, 0.8, 13, 'none')
    expect(result).toBeUndefined()
  })

  it('should release a note', () => {
    pool.allocate(60, 0.8, 10, 'none')
    const voice = pool.releaseNote(60)
    expect(voice?.status).toBe('free')
    expect(pool.getVoiceByNote(60)).toBeUndefined()
  })

  it('should release all active voices', () => {
    pool.allocate(60, 0.8, 10, 'none')
    pool.allocate(62, 0.8, 11, 'none')
    const released = pool.releaseAll()
    expect(released.length).toBe(2)
    expect(released[0]?.status).toBe('free')
    expect(released[1]?.status).toBe('free')
    expect(pool.getVoiceByNote(60)).toBeUndefined()
  })

  it('should free a voice', () => {
    const result = pool.allocate(60, 0.8, 10, 'none')
    const voice = result?.voice
    if (voice) {
      pool.freeVoice(voice)
      expect(voice.status).toBe('free')
      expect(voice.note).toBeUndefined()
      expect(voice.expectedEndTime).toBeUndefined()
    }
    expect(pool.getVoiceByNote(60)).toBeUndefined()
  })

  it('should handle undefined startTime when stealing oldest', () => {
    // Manually set up voices to test edge case
    const v0 = voices[0]
    if (v0) {
      v0.status = 'active'
      v0.note = 60
      v0.startTime = undefined
    }

    const v1 = voices[1]
    if (v1) {
      v1.status = 'active'
      v1.note = 62
      v1.startTime = 100
    }

    const v2 = voices[2]
    if (v2) {
      v2.status = 'active'
      v2.note = 64
      v2.startTime = 110
    }

    // Should steal v0 because undefined defaults to 0 (oldest)
    const result = pool.allocate(65, 0.8, 120, 'oldest')
    expect(result?.voice.id).toBe('v0')
  })

  it('should handle undefined velocity when stealing quietest', () => {
    // Manually set up voices to test edge case
    const v0 = voices[0]
    if (v0) {
      v0.status = 'active'
      v0.note = 60
      v0.velocity = undefined // defaults to 1.0 (loudest)
    }

    const v1 = voices[1]
    if (v1) {
      v1.status = 'active'
      v1.note = 62
      v1.velocity = 0.5
    }

    const v2 = voices[2]
    if (v2) {
      v2.status = 'active'
      v2.note = 64
      v2.velocity = 0.8
    }

    // Should steal v1 because v0 is treated as 1.0 (loudest)
    const result = pool.allocate(65, 0.8, 120, 'quietest')
    expect(result?.voice.id).toBe('v1')
  })

  it('should treat voice with expired expectedEndTime as free during allocation', () => {
    pool.allocate(60, 0.8, 10, 'none') // v0
    pool.allocate(62, 0.8, 11, 'none') // v1
    pool.allocate(64, 0.8, 12, 'none') // v2

    // Set v0 to have an expired expectedEndTime
    const v0 = voices[0]
    if (v0) {
      v0.expectedEndTime = 15
    }

    // Allocate at time 20 — v0 should be reclaimed (expired at 15)
    const result = pool.allocate(65, 0.8, 20, 'none')
    expect(result).toBeDefined()
    expect(result?.voice.id).toBe('v0')
    expect(result?.stolen).toBe(false)
  })

  it('should steal the soonest-to-expire voice', () => {
    pool.allocate(60, 0.8, 10, 'soonest') // v0
    pool.allocate(62, 0.8, 11, 'soonest') // v1
    pool.allocate(64, 0.8, 12, 'soonest') // v2

    // v0 ends at 20, v1 ends at 15 (soonest), v2 ends at 25
    const v0 = voices[0]
    const v1 = voices[1]
    const v2 = voices[2]
    if (v0) v0.expectedEndTime = 20
    if (v1) v1.expectedEndTime = 15
    if (v2) v2.expectedEndTime = 25

    // Should steal v1 (soonest expectedEndTime)
    const result = pool.allocate(65, 0.8, 13, 'soonest')
    expect(result?.voice.id).toBe('v1')
    expect(result?.stolen).toBe(true)
  })

  it('should fall back to oldest when soonest voices have no expectedEndTime', () => {
    pool.allocate(60, 0.8, 10, 'soonest') // v0 - oldest
    pool.allocate(62, 0.8, 11, 'soonest') // v1
    pool.allocate(64, 0.8, 12, 'soonest') // v2

    // No expectedEndTime set (all Infinity) — tie-break by oldest startTime
    const result = pool.allocate(65, 0.8, 13, 'soonest')
    expect(result?.voice.id).toBe('v0')
    expect(result?.stolen).toBe(true)
  })

  it('should NOT treat voice with future expectedEndTime as free', () => {
    pool.allocate(60, 0.8, 10, 'none') // v0
    pool.allocate(62, 0.8, 11, 'none') // v1
    pool.allocate(64, 0.8, 12, 'none') // v2

    // Set v0 to have a future expectedEndTime
    const v0 = voices[0]
    if (v0) {
      v0.expectedEndTime = 30
    }

    // Allocate at time 20 — v0 is NOT expired yet, pool full, stealMode=none
    const result = pool.allocate(65, 0.8, 20, 'none')
    expect(result).toBeUndefined()
  })
})
