import { describe, expect, it } from 'vite-plus/test'
import { createDj, createTelemetryEvent } from '../src/createDj.js'

describe('round 2 tone-dj polish', () => {
  it('cues handoff at barsPerTrack - 4 and commits on switchBar or commitHandoff()', () => {
    const dj = createDj({
      station: 'synthwave-fm',
      seed: 'handoff-test',
      barsPerTrack: 16,
    })
    expect(dj.snapshot().handoffTriggered).toBe(false)
    expect(dj.snapshot().pendingHandoff).toBeUndefined()
    expect(dj.snapshot().baseSeed).toBe('handoff-test')

    // Cues at bar 12 (16 - 4) while keeping Track 1 active.
    expect(dj.onBar(12)).toBe(true)
    expect(dj.snapshot().handoffTriggered).toBe(true)
    expect(dj.snapshot().current.index).toBe(1)
    expect(dj.snapshot().pendingHandoff?.switchBar).toBe(16)
    expect(dj.snapshot().pendingHandoff?.target.index).toBe(2)

    // Still Track 1 at bar 14.
    expect(dj.onBar(14)).toBe(false)
    expect(dj.snapshot().current.index).toBe(1)
    expect(dj.snapshot().handoffTriggered).toBe(true)

    // Commits Track 2 cleanly at bar 16.
    expect(dj.onBar(16)).toBe(false)
    expect(dj.snapshot().current.index).toBe(2)
    expect(dj.snapshot().handoffTriggered).toBe(false)
    expect(dj.snapshot().pendingHandoff).toBeUndefined()

    // Explicit commitHandoff() also promotes cleanly when cued.
    expect(dj.onBar(28)).toBe(true)
    expect(dj.snapshot().current.index).toBe(2)
    const committed = dj.commitHandoff(30)
    expect(committed.current.index).toBe(3)
    expect(committed.handoffTriggered).toBe(false)
    expect(committed.pendingHandoff).toBeUndefined()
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

  it('honors ArrangementCueSheet.mixOutStartBar when useNaturalCueOut is enabled', () => {
    const dj = createDj({
      station: 'french-disco',
      seed: 'natural-cue-seed',
      barsPerTrack: 48,
      useNaturalCueOut: true,
    })
    const initial = dj.snapshot()
    const mixOut = initial.current.sheet.cueSheet?.mixOutStartBar
    expect(mixOut).toBeDefined()
    if (mixOut === undefined) return
    expect(dj.onBar(mixOut - 1)).toBe(false)
    expect(dj.snapshot().handoffTriggered).toBe(false)
    expect(dj.onBar(mixOut)).toBe(true)
    expect(dj.snapshot().handoffTriggered).toBe(true)
    expect(dj.snapshot().pendingHandoff?.switchBar).toBe(Math.round(mixOut + 4))
  })
})
