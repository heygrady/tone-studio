import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { dreamwave } from '../src/rigs/dreamwave.js'
import { nightdrive } from '../src/rigs/nightdrive.js'

function chorusWet(rig: typeof nightdrive): number | undefined {
  const ins = rig.parts.chords?.channel.inserts?.find(
    (item) => item.type === 'chorus'
  )
  return ins !== undefined && ins.type === 'chorus' ? ins.wet : undefined
}

describe('arrangement spotlight automation & console EQ', () => {
  it('defines tailored 3-band EQ, drum crush, and bass grit on rigs', () => {
    expect(nightdrive.parts.drums?.channel.crush).toBe(0.28)
    expect(nightdrive.parts.drums?.channel.eq).toEqual({
      lowDb: 2,
      highDb: 1.5,
    })
    expect(dreamwave.parts.drums?.channel.crush).toBe(0.18)
    expect(dreamwave.parts.drums?.channel.eq).toEqual({
      lowDb: 1.5,
      highDb: 0.5,
    })
    expect(nightdrive.parts.bass?.channel.grit).toBe(0.15)
    expect(nightdrive.parts.bass?.channel.eq).toEqual({
      lowDb: 1,
      midDb: -1.5,
      midHz: 320,
    })
    expect(nightdrive.parts.chords?.channel.eq).toEqual({
      midDb: -2.5,
      midHz: 300,
      highDb: 1,
    })
    expect(nightdrive.parts.arp?.channel.eq).toEqual({
      midDb: -1.5,
      midHz: 350,
      highDb: 1.5,
    })
    expect(nightdrive.parts.lead?.channel.eq).toEqual({
      midDb: 1.5,
      midHz: 2800,
      highDb: 1,
    })
  })

  it('activates the chords/arp clarity pocket when spotlight.leadActive is true', () => {
    const base = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: false, bassSolo: false, drumBreak: false },
    })
    const active = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: true, bassSolo: false, drumBreak: false },
    })
    expect(
      (active.parts.chords?.channel.level ?? 0) -
        (base.parts.chords?.channel.level ?? 0)
    ).toBeCloseTo(-1.5, 5)
    expect(
      (active.parts.arp?.channel.level ?? 0) -
        (base.parts.arp?.channel.level ?? 0)
    ).toBeCloseTo(-1.0, 5)
  })

  it('leans into bassSolo with level, tone, color, and grit', () => {
    const base = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: false, bassSolo: false, drumBreak: false },
    })
    const solo = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: false, bassSolo: true, drumBreak: false },
    })
    expect(
      (solo.parts.bass?.channel.level ?? 0) -
        (base.parts.bass?.channel.level ?? 0)
    ).toBeCloseTo(1.5, 5)
    expect(
      (solo.parts.bass?.knobs.tone ?? 0) - (base.parts.bass?.knobs.tone ?? 0)
    ).toBeCloseTo(0.1, 5)
    expect(
      (solo.parts.bass?.knobs.color ?? 0) - (base.parts.bass?.knobs.color ?? 0)
    ).toBeCloseTo(0.15, 5)
    expect(solo.parts.bass?.channel.grit).toBe(0.75)
  })

  it('dries drum reverb and lifts crush on drumBreak', () => {
    const base = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: false, bassSolo: false, drumBreak: false },
    })
    const brk = defaultMixEngineer(nightdrive, {
      spotlight: { leadActive: false, bassSolo: false, drumBreak: true },
    })
    expect(
      (brk.parts.drums?.channel.sends.reverb ?? 0) -
        (base.parts.drums?.channel.sends.reverb ?? 0)
    ).toBeCloseTo(-3, 5)
    expect(brk.parts.drums?.channel.crush).toBe(0.45)
  })

  it('tightens pre-chorus tension and blooms chorus 3D width and air', () => {
    const baseWet = chorusWet(nightdrive) ?? 0
    const tension = defaultMixEngineer(nightdrive, {
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'pre-chorus',
      },
    })
    expect(chorusWet(tension)).toBeCloseTo(baseWet - 0.08, 5)
    expect(tension.parts.bass?.channel.eq?.lowDb).toBeCloseTo(-0.5, 5)

    const bloom = defaultMixEngineer(nightdrive, {
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'chorus',
      },
    })
    expect(chorusWet(bloom)).toBeCloseTo(baseWet + 0.06, 5)
    expect(bloom.parts.drums?.channel.eq?.highDb).toBeCloseTo(3, 5)
    expect(bloom.parts.lead?.channel.eq?.highDb).toBeCloseTo(2.5, 5)
    expect(bloom.parts.chords?.channel.eq?.highDb).toBeCloseTo(2, 5)
    expect(bloom.parts.arp?.channel.eq?.highDb).toBeCloseTo(2.5, 5)
  })
})
