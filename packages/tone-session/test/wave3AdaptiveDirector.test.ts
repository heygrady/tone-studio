import { describe, expect, it } from 'vite-plus/test'
import { createMusicDirector } from '../src/director.js'
import { defaultMixEngineer, tonicSubHzFromKey } from '../src/mixEngineer.js'
import { nightdrive } from '../src/rigs/nightdrive.js'
import { nextSubdivisionOffsetSec } from '../src/StingerPlayer.js'

describe('Wave 3 adaptive mix & music director', () => {
  it('key-tracks ConsoleEq midHz cleanly across musical keys', () => {
    const keyE = tonicSubHzFromKey('E')
    const keyA = tonicSubHzFromKey('A')
    const keyC = tonicSubHzFromKey('C')

    expect(keyE.rootMidi).toBe(28)
    expect(keyE.tonicHz).toBeCloseTo(41.2, 1)
    expect(keyA.rootMidi).toBe(33)
    expect(keyA.tonicHz).toBeCloseTo(55, 1)
    expect(keyC.rootMidi).toBe(36)
    expect(keyC.tonicHz).toBeCloseTo(65.4, 1)

    const mixA = defaultMixEngineer(nightdrive, { tonicHz: keyA.tonicHz })
    const mixC = defaultMixEngineer(nightdrive, { tonicHz: keyC.tonicHz })

    expect(mixA.parts.bass?.channel.eq?.midHz).toBe(220)
    expect(mixC.parts.bass?.channel.eq?.midHz).toBe(262)
    expect(mixC.parts.chords?.channel.eq?.midHz).toBeGreaterThan(
      mixA.parts.chords?.channel.eq?.midHz ?? 0
    )
    expect(mixC.parts.arp?.channel.eq?.midHz).toBeGreaterThan(
      mixA.parts.arp?.channel.eq?.midHz ?? 0
    )
  })

  it('smooths Verse->Chorus energy lift with zero step discontinuity at 0.68', () => {
    const at67 = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.67, brightness: 0.5, space: 0.5 },
    })
    const at69 = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.69, brightness: 0.5, space: 0.5 },
    })
    const leadStep = Math.abs(
      (at69.parts.lead?.knobs.tone ?? 0) - (at67.parts.lead?.knobs.tone ?? 0)
    )
    const drumStep = Math.abs(
      (at69.parts.drums?.knobs.tone ?? 0) - (at67.parts.drums?.knobs.tone ?? 0)
    )
    // Smoothstep changes gradually across 0.67 -> 0.69 (far smaller than old 0.06/0.08 jumps).
    expect(leadStep).toBeLessThan(0.02)
    expect(drumStep).toBeLessThan(0.025)

    // Exact neutral invariant at energy === 0.50.
    const neutral = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
    })
    expect(neutral.parts.lead?.channel.level).toBe(
      nightdrive.parts.lead?.channel.level
    )
    expect(neutral.parts.lead?.knobs.tone).toBe(
      nightdrive.parts.lead?.knobs.tone
    )
  })

  it('stabilizes cue switching with createMusicDirector hysteresis and dwellMs', () => {
    let clockMs = 10_000
    const director = createMusicDirector({
      initialCue: 'cruise',
      dwellMs: 1500,
      hysteresis: 0.08,
      now: () => clockMs,
    })

    // Inside hysteresis deadband around 0.58 -> stays on 'cruise'.
    expect(director.update(0.6)).toBe('cruise')

    // Crosses build threshold cleanly -> switches to 'build'.
    expect(director.update(0.65)).toBe('build')

    // Rapid jitter right back down within dwellMs -> blocked by dwellMs!
    clockMs += 500
    expect(director.update(0.1)).toBe('build')

    // Explicit force bypasses dwellMs when a dramatic game event occurs.
    expect(director.request('peak', { force: true })).toBe('peak')

    // After dwellMs elapses and intensity drops clearly below peak-hysteresis -> returns to build.
    clockMs += 1600
    expect(director.update(0.7)).toBe('build')
    expect(director.moods().energy).toBeGreaterThan(0.6)
  })

  it('aligns beat-quantized stingers cleanly onto the next 8th-note grid', () => {
    // At 120 BPM, 1 eighth note = 0.25s.
    const offset = nextSubdivisionOffsetSec(1.1, 120)
    expect(offset).toBeCloseTo(0.15, 5)
    expect((1.1 + offset) % 0.25).toBeCloseTo(0, 5)

    // Right near a boundary (< 5ms) advances to the following subdivision.
    const nearEdge = nextSubdivisionOffsetSec(0.249, 120)
    expect(nearEdge).toBeGreaterThan(0.24)
  })
})
