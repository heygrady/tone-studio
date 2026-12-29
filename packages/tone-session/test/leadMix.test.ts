import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { nightdrive } from '../src/rigs/index.js'
import { mutateRig } from '../src/timbreDna.js'

describe('lead stereo staging, clarity pocket & phrase throws', () => {
  it('stages lead pan across left, center, and right within [-0.28, +0.28]', () => {
    const pans = Array.from(
      { length: 40 },
      (_, seed) =>
        mutateRig(nightdrive, `lead-pan:${seed}`, 1).parts.lead?.channel.pan ??
        0
    )
    const minPan = Math.min(...pans)
    const maxPan = Math.max(...pans)
    expect(minPan).toBeLessThan(0)
    expect(maxPan).toBeGreaterThan(0)
    expect(minPan).toBeGreaterThanOrEqual(-0.28)
    expect(maxPan).toBeLessThanOrEqual(0.28)
  })

  it('ducks chords and arp subtly when leadActive is true', () => {
    const base = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
      leadActive: false,
    })
    const pocket = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
      leadActive: true,
    })

    const chordDelta =
      (pocket.parts.chords?.channel.level ?? 0) -
      (base.parts.chords?.channel.level ?? 0)
    const arpDelta =
      (pocket.parts.arp?.channel.level ?? 0) -
      (base.parts.arp?.channel.level ?? 0)

    expect(chordDelta).toBeCloseTo(-1.5, 1)
    expect(arpDelta).toBeCloseTo(-1.8, 1)
  })

  it('tucks lead warmer in verses, lifts presence on chorus energy, and throws delay at phrase tails', () => {
    const verse = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.42, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.1,
    })
    const neutral = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.1,
    })
    const chorusEnd = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.85, brightness: 0.5, space: 0.5 },
      phrasePhase: 0.9,
    })

    expect(verse.parts.lead?.channel.level ?? 0).toBeLessThan(
      neutral.parts.lead?.channel.level ?? 0
    )
    expect(verse.parts.lead?.knobs.tone ?? 0).toBeCloseTo(
      (nightdrive.parts.lead?.knobs.tone ?? 0) - 0.06,
      5
    )
    expect(chorusEnd.parts.lead?.channel.level ?? -99).toBeGreaterThan(
      (verse.parts.lead?.channel.level ?? 0) + 1.2
    )
    expect(chorusEnd.parts.lead?.channel.sends.delay ?? -99).toBeGreaterThan(
      (verse.parts.lead?.channel.sends.delay ?? 0) + 3
    )
  })
})
