import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer, spotlightFromPlan } from '../src/mixEngineer.js'
import { nightdrive } from '../src/rigs/index.js'

const NEUTRAL_MOODS = { energy: 0.5, brightness: 0.5, space: 0.5 } as const

describe('MixEngineer expanded 13-role section automation', () => {
  it('spotlights lead with delay throw and tucks chords/arp during solo sections', () => {
    const base = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: true,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'verse',
      },
    })
    const solo = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: true,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'solo',
      },
    })

    expect(
      (solo.parts.lead?.channel.level ?? 0) -
        (base.parts.lead?.channel.level ?? 0)
    ).toBeCloseTo(1.0, 2)
    expect(
      (solo.parts.lead?.channel.sends.delay ?? 0) -
        (base.parts.lead?.channel.sends.delay ?? 0)
    ).toBeCloseTo(2.0, 2)
    expect(
      (solo.parts.chords?.channel.level ?? 0) -
        (base.parts.chords?.channel.level ?? 0)
    ).toBeCloseTo(-1.2, 2)
    expect(
      (solo.parts.arp?.channel.level ?? 0) -
        (base.parts.arp?.channel.level ?? 0)
    ).toBeCloseTo(-1.0, 2)
  })

  it('applies reprise bloom + wider Hall reverb, bridge width, and overture/coda space without build HPF', () => {
    const verse = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'verse',
      },
    })
    const reprise = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'reprise',
      },
    })
    const bridge = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'bridge',
      },
    })
    const coda = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'coda',
      },
    })
    const vamp = defaultMixEngineer(nightdrive, {
      moods: NEUTRAL_MOODS,
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'vamp',
      },
    })

    // Reprise boosts air EQ and reverb send vs verse.
    expect(reprise.parts.lead?.channel.eq?.highDb ?? 0).toBeGreaterThan(
      verse.parts.lead?.channel.eq?.highDb ?? 0
    )
    expect(reprise.parts.chords?.channel.sends.reverb ?? -60).toBeGreaterThan(
      verse.parts.chords?.channel.sends.reverb ?? -60
    )

    // Bridge lifts presence gently for harmonic contrast.
    expect(bridge.parts.chords?.channel.eq?.highDb ?? 0).toBeGreaterThan(
      verse.parts.chords?.channel.eq?.highDb ?? 0
    )

    // Coda widens reverb space and softens highs, never injecting a build HPF.
    expect(coda.parts.chords?.channel.sends.reverb ?? -60).toBeGreaterThan(
      verse.parts.chords?.channel.sends.reverb ?? -60
    )
    expect(coda.parts.chords?.channel.eq?.highDb ?? 0).toBeLessThan(
      verse.parts.chords?.channel.eq?.highDb ?? 0
    )
    expect(
      (coda.parts.drums?.channel.inserts ?? []).some(
        (ins) => ins.type === 'highpass'
      )
    ).toBe(false)

    // Vamp keeps a clean steady groove without HPF build sweep.
    expect(vamp.parts.drums?.channel.level).toBe(
      verse.parts.drums?.channel.level
    )

    // spotlightFromPlan preserves 'solo' sectionKind cleanly.
    const spot = spotlightFromPlan({
      bar: 24,
      sheet: 'astral-echo-1',
      section: 'solo',
      sectionRole: 'solo',
      barInSection: 0,
      sectionBars: 16,
      patterns: { lead: 'motif-b', bass: 'prog-bass-1', drums: 'prog-drums-1' },
    })
    expect(spot?.sectionKind).toBe('solo')
    expect(spot?.leadActive).toBe(true)
  })
})
