import { describe, expect, it } from 'vitest'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { dreamwave } from '../src/rigs/dreamwave.js'
import { grid } from '../src/rigs/grid.js'
import { nightdrive } from '../src/rigs/nightdrive.js'
import { outrun } from '../src/rigs/outrun.js'
import { tron } from '../src/rigs/tron.js'
import { mutateRig } from '../src/timbreDna.js'

const ALL_RIGS = [
  ['outrun', outrun],
  ['nightdrive', nightdrive],
  ['grid', grid],
  ['tron', tron],
  ['dreamwave', dreamwave],
] as const

describe('bass mix staging', () => {
  it('keeps bass strictly centered and bone-dry across all rigs, mutations, and transitions', () => {
    for (const [, rig] of ALL_RIGS) {
      expect(rig.parts.bass?.channel.pan).toBe(0)
      expect(rig.parts.bass?.channel.sends).toEqual({})

      const mutated = mutateRig(rig, 'bass-dry-seed', 1)
      expect(mutated.parts.bass?.channel.pan).toBe(0)
      expect(mutated.parts.bass?.channel.sends).toEqual({})

      for (const style of [
        'filter-wash',
        'ambient-bridge',
        'riser-drop',
        'bass-swap',
      ] as const) {
        const mixed = defaultMixEngineer(mutated, {
          moods: { energy: 0.9, brightness: 0.7, space: 1 },
          transition: { style, progress: 0.9 },
        })
        expect(mixed.parts.bass?.channel.sends).toEqual({})
      }
    }

    expect(tron.layers?.['bass-bite']?.channel.sends).toEqual({})
    const mutatedTron = mutateRig(tron, 'tron-dry-seed', 1)
    expect(mutatedTron.layers?.['bass-bite']?.channel.sends).toEqual({})

    // Even a custom rig with bass reverb/delay gets stripped bone-dry by mutateRig
    const wetCustom = {
      ...outrun,
      parts: {
        ...outrun.parts,
        bass: outrun.parts.bass && {
          ...outrun.parts.bass,
          channel: {
            ...outrun.parts.bass.channel,
            sends: { reverb: -18, delay: -12 },
          },
        },
      },
    }
    expect(
      mutateRig(wetCustom, 'strip-wet', 1).parts.bass?.channel.sends
    ).toEqual({})

    // Mix engineer must never boost bass reverb/plate/delay sends even if present
    const mixedWet = defaultMixEngineer(wetCustom, {
      moods: { energy: 0.8, brightness: 0.5, space: 1 },
      transition: { style: 'filter-wash', progress: 1 },
    })
    expect(mixedWet.parts.bass?.channel.sends).toEqual({
      reverb: -18,
      delay: -12,
    })
  })

  it('differentiates kick-bass sidechain duck depth by style', () => {
    expect(outrun.parts.bass?.channel.duck).toBe(8.5)
    expect(nightdrive.parts.bass?.channel.duck).toBe(7.5)
    expect(grid.parts.bass?.channel.duck).toBe(6)
    expect(tron.parts.bass?.channel.duck).toBe(5.5)
    expect(tron.layers?.['bass-bite']?.channel.duck).toBe(7)
    expect(dreamwave.parts.bass?.channel.duck).toBe(4.5)
  })

  it('rotates bass profiles across seeds for outrun, grid, and tron (including bass-bite layer)', () => {
    for (const [name, rig] of [
      ['outrun', outrun],
      ['grid', grid],
      ['tron', tron],
    ] as const) {
      const seen = new Set<string>()
      for (let i = 0; i < 40; i++) {
        const profile = mutateRig(rig, `${name}-seed-${i}`, 1).parts.bass
          ?.profile
        if (profile !== undefined) seen.add(profile)
      }
      expect(seen.size).toBeGreaterThan(1)
    }

    const layerProfiles = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const profile = mutateRig(tron, `tron-layer-${i}`, 1).layers?.[
        'bass-bite'
      ]?.profile
      if (profile !== undefined) layerProfiles.add(profile)
    }
    expect(layerProfiles.size).toBeGreaterThan(1)
  })

  it('adds subtle bass tone bite lift on Chorus energy', () => {
    const verse = defaultMixEngineer(outrun, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
    })
    const chorus = defaultMixEngineer(outrun, {
      moods: { energy: 0.72, brightness: 0.5, space: 0.5 },
    })
    const verseTone = verse.parts.bass?.knobs.tone ?? 0
    const chorusTone = chorus.parts.bass?.knobs.tone ?? 0
    expect(chorusTone - verseTone).toBeCloseTo(0.06, 5)
  })

  it('applies smoothstep bass-swap fade and riser-drop bass HPF pull', () => {
    const baseLevel = outrun.parts.bass?.channel.level ?? 0
    const swapMid = defaultMixEngineer(outrun, {
      transition: { style: 'bass-swap', progress: 0.75 },
    })
    const swapEnd = defaultMixEngineer(outrun, {
      transition: { style: 'bass-swap', progress: 1 },
    })
    expect((swapMid.parts.bass?.channel.level ?? 0) - baseLevel).toBeCloseTo(
      -5,
      4
    )
    expect((swapEnd.parts.bass?.channel.level ?? 0) - baseLevel).toBeCloseTo(
      -10,
      4
    )

    const riserEarly = defaultMixEngineer(outrun, {
      transition: { style: 'riser-drop', progress: 0.5 },
    })
    expect(
      riserEarly.parts.bass?.channel.inserts?.find((i) => i.type === 'highpass')
    ).toBeUndefined()

    const riserEnd = defaultMixEngineer(outrun, {
      transition: { style: 'riser-drop', progress: 1 },
    })
    const hpEnd = riserEnd.parts.bass?.channel.inserts?.find(
      (i) => i.type === 'highpass'
    )
    expect(hpEnd).toEqual({ type: 'highpass', frequency: 180, Q: 0.7 })

    // tron bass-bite starts at 95 Hz and must never be lowered below 95 Hz
    const tronMid = defaultMixEngineer(tron, {
      transition: { style: 'riser-drop', progress: 0.6 },
    })
    const biteHp = tronMid.layers?.['bass-bite']?.channel.inserts?.find(
      (i) => i.type === 'highpass'
    )
    expect(biteHp).toBeDefined()
    if (biteHp !== undefined && 'frequency' in biteHp) {
      expect(biteHp.frequency).toBeGreaterThanOrEqual(95)
    }
  })
})
