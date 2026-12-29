import { describe, expect, it } from 'vite-plus/test'
import { createDj, createTelemetryEvent } from '../src/createDj.js'

describe('round 2 tone-dj polish', () => {
  it('keeps handoffTriggered true during handoff window and clears after HANDOFF_LEAD_BARS', () => {
    const dj = createDj({
      station: 'synthwave-fm',
      seed: 'handoff-test',
      barsPerTrack: 16,
    })
    expect(dj.snapshot().handoffTriggered).toBe(false)
    expect(dj.snapshot().baseSeed).toBe('handoff-test')

    // Triggers at bar 12 (16 - 4).
    expect(dj.onBar(12)).toBe(true)
    expect(dj.snapshot().handoffTriggered).toBe(true)
    expect(dj.onBar(14)).toBe(false)
    expect(dj.snapshot().handoffTriggered).toBe(true)

    // Settles after 4 bars on the new track (bar 16).
    expect(dj.onBar(16)).toBe(false)
    expect(dj.snapshot().handoffTriggered).toBe(false)
  })

  it('includes baseSeed on DjTelemetryEvent and varies Track 1 key across seeds', () => {
    const keys = new Set<string>()
    for (let i = 0; i < 12; i++) {
      const dj = createDj({ station: 'synthwave-fm', seed: `key-seed-${i}` })
      keys.add(dj.snapshot().current.key)
    }
    expect(keys.size).toBeGreaterThan(1)

    const dj = createDj({ station: 'outrun-arcade', seed: 'telemetry-seed' })
    const ev = createTelemetryEvent(dj.snapshot(), { kind: 'sounds-good' })
    expect(ev.baseSeed).toBe('telemetry-seed')
  })
})
