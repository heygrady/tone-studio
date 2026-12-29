import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { dreamwave } from '../src/rigs/dreamwave.js'
import { grid } from '../src/rigs/grid.js'
import { nightdrive } from '../src/rigs/nightdrive.js'
import { outrun } from '../src/rigs/outrun.js'
import { mutateRig } from '../src/timbreDna.js'

describe('arp mix staging', () => {
  it('counter-pans arp onto the opposite stereo side from lead across seeds', () => {
    let sawLeftArp = false
    let sawRightArp = false
    for (let i = 0; i < 60; i++) {
      const mutated = mutateRig(nightdrive, `arp-pan:${i}`, 1)
      const leadPan = mutated.parts.lead?.channel.pan ?? 0
      const arpPan = mutated.parts.arp?.channel.pan ?? 0

      if (leadPan < 0) {
        expect(arpPan).toBeGreaterThanOrEqual(0.46)
        expect(arpPan).toBeLessThanOrEqual(0.64)
        sawRightArp = true
      } else {
        expect(arpPan).toBeLessThanOrEqual(-0.46)
        expect(arpPan).toBeGreaterThanOrEqual(-0.64)
        sawLeftArp = true
      }
    }
    expect(sawLeftArp).toBe(true)
    expect(sawRightArp).toBe(true)
  })

  it('adds Chorus arp sparkle lift and a subtle phrase-end delay throw', () => {
    const neutral = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.1,
    })
    const chorus = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.72, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.1,
    })
    expect(
      (chorus.parts.arp?.knobs.tone ?? 0) - (neutral.parts.arp?.knobs.tone ?? 0)
    ).toBeCloseTo(0.05, 5)

    const phraseEnd = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.9,
    })
    expect(
      (phraseEnd.parts.arp?.channel.sends.delay ?? 0) -
        (neutral.parts.arp?.channel.sends.delay ?? 0)
    ).toBeCloseTo(1.5, 5)
  })

  it('keeps outrun and grid arp reverb drier than dreamwave', () => {
    expect(outrun.parts.arp?.channel.sends.reverb).toBe(-11)
    expect(grid.parts.arp?.channel.sends.reverb).toBe(-11)
    expect(dreamwave.parts.arp?.channel.sends.reverb).toBe(-7)
  })
})
