import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer, phrasePhaseAt } from '../src/mixEngineer.js'
import {
  backbeatDelayForStyle,
  chordStrumForStyle,
  grooveForStyle,
} from '../src/production.js'
import { dreamwave } from '../src/rigs/dreamwave.js'
import { grid } from '../src/rigs/grid.js'
import { nightdrive } from '../src/rigs/nightdrive.js'
import { outrun } from '../src/rigs/outrun.js'
import { tron } from '../src/rigs/tron.js'

function chorusWet(rig: typeof nightdrive): number | undefined {
  const ins = rig.parts.chords?.channel.inserts?.find(
    (item) => item.type === 'chorus'
  )
  return ins !== undefined && ins.type === 'chorus' ? ins.wet : undefined
}

describe('Wave 2 producer session & mix automation', () => {
  it('computes tempo-proportional style-aware backbeat delay and per-style groove/strum', () => {
    expect(backbeatDelayForStyle('nightdrive', 120)).toBeCloseTo(5.5, 1)
    expect(backbeatDelayForStyle('dreamwave', 90)).toBeGreaterThan(
      backbeatDelayForStyle('dreamwave', 140)
    )
    expect(backbeatDelayForStyle('starlight', 110)).toBeGreaterThan(5)
    expect(backbeatDelayForStyle('ambient', 80)).toBeGreaterThan(7)
    expect(backbeatDelayForStyle('outrun', 120)).toBe(0)
    expect(backbeatDelayForStyle('grid', 120)).toBe(0)
    expect(backbeatDelayForStyle('darksynth', 120)).toBe(0)

    expect(grooveForStyle('dreamwave').swing).toBeGreaterThan(0)
    expect(grooveForStyle('outrun').swing).toBe(0)
    expect(chordStrumForStyle('dreamwave')).toBeGreaterThan(0)
    expect(chordStrumForStyle('outrun')).toBe(0)
  })

  it('cycles phrasePhaseAt cleanly on 4-bar forms without 8-bar drift', () => {
    // 4 bars = 64 steps: step 0 and step 64 both wrap to phase 0.
    expect(phrasePhaseAt(0, 4)).toBe(0)
    expect(phrasePhaseAt(32, 4)).toBeCloseTo(0.5, 6)
    expect(phrasePhaseAt(64, 4)).toBe(0)
    // Invalid non-positive phraseBars safely falls back to 8 bars.
    expect(phrasePhaseAt(64, 0)).toBeCloseTo(0.5, 6)
  })

  it('drives real SECTION_ROLES build -> peak 3D bloom and intra-song pre-drop HPF sweep', () => {
    const baseWet = chorusWet(nightdrive) ?? 0
    const buildMid = defaultMixEngineer(nightdrive, {
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'build',
        buildTension: 0.8,
      },
    })
    expect(chorusWet(buildMid)).toBeCloseTo(baseWet - 0.08, 5)
    expect(buildMid.parts.bass?.channel.eq?.lowDb).toBeCloseTo(-0.5, 5)
    // Intra-song pre-drop HPF sweep on drums + reverb wash on chords (bass stays dry)
    const drumHp = buildMid.parts.drums?.channel.inserts?.find(
      (ins) => ins.type === 'highpass'
    )
    expect(drumHp).toBeDefined()
    if (drumHp !== undefined && 'frequency' in drumHp) {
      expect(drumHp.frequency).toBeGreaterThan(100)
      expect(drumHp.frequency).toBeLessThanOrEqual(280)
    }
    expect(
      (buildMid.parts.chords?.channel.sends.reverb ?? 0) -
        (nightdrive.parts.chords?.channel.sends.reverb ?? 0)
    ).toBeCloseTo(2, 5)
    expect(buildMid.parts.bass?.channel.sends).toEqual({})

    const peak = defaultMixEngineer(nightdrive, {
      spotlight: {
        leadActive: true,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'peak',
      },
    })
    expect(chorusWet(peak)).toBeCloseTo(baseWet + 0.06, 5)
    expect(peak.parts.drums?.channel.eq?.highDb).toBeCloseTo(3, 5)
    expect(peak.parts.lead?.channel.eq?.highDb).toBeCloseTo(2.5, 5)
  })

  it('routes effects channels with subsonic HPF protection across all 5 rigs and preserves layer grit on tron', () => {
    for (const rig of [dreamwave, grid, nightdrive, outrun, tron]) {
      const fxHp = rig.parts.effects?.channel.inserts?.find(
        (ins) => ins.type === 'highpass'
      )
      expect(fxHp).toEqual({ type: 'highpass', frequency: 32, Q: 0.7 })
    }

    const soloTron = defaultMixEngineer(tron, {
      spotlight: { leadActive: false, bassSolo: true, drumBreak: false },
    })
    expect(soloTron.layers?.['bass-bite']?.channel.grit).toBe(0.75)
  })
})
