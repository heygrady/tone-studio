import { describe, expect, it } from 'vite-plus/test'
import {
  createMixEngineer,
  cueMoods,
  defaultMixEngineer,
  MUSIC_CUES,
  resolveProduction,
  STUDIO_HUMANIZE,
  STUDIO_PRODUCTION,
} from '../src/index.js'
import { nightdrive } from '../src/rigs/index.js'

describe('Music Director (cueMoods)', () => {
  it('maps every semantic cue to bounded 0..1 moods with distinct energy profiles', () => {
    for (const cue of MUSIC_CUES) {
      const moods = cueMoods(cue)
      for (const value of Object.values(moods)) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
    }
    expect(cueMoods('calm').energy).toBeLessThan(cueMoods('cruise').energy ?? 0)
    expect(cueMoods('cruise').energy).toBeLessThan(
      cueMoods('build').energy ?? 0
    )
    expect(cueMoods('build').energy).toBeLessThan(cueMoods('peak').energy ?? 0)
    expect(cueMoods('tension').tension).toBeGreaterThan(
      cueMoods('breather').tension ?? 0
    )
  })

  it('returns fresh copies so mutating a cue snapshot does not affect future calls', () => {
    const a = cueMoods('peak')
    a.energy = 0
    expect(cueMoods('peak').energy).toBeGreaterThan(0.9)
  })
})

describe('Pluggable MixEngineer', () => {
  it('supports custom curves via createMixEngineer while keeping defaultMixEngineer calibrated', () => {
    const base = defaultMixEngineer(nightdrive, {})
    expect(base).toBe(nightdrive)

    const flat = createMixEngineer({
      toneReach: 0,
      colorReach: 0,
      sendReach: 0,
      arpPhraseSweep: 0,
      phraseEndThrowDb: 0,
      stemOffset: () => 0,
      masterCompensation: () => 0,
    })
    const result = flat(nightdrive, {
      moods: { energy: 1, brightness: 1, space: 1 },
      phrasePhase: 0.95,
    })
    expect(result.parts.lead?.knobs.tone).toBe(
      nightdrive.parts.lead?.knobs.tone
    )
    expect(result.parts.lead?.channel.sends.reverb).toBe(
      nightdrive.parts.lead?.channel.sends.reverb
    )
    expect(result.master.level).toBe(nightdrive.master.level)
  })
})

describe('resolveProduction', () => {
  it('defaults to calibrated studio production when omitted', () => {
    expect(resolveProduction(undefined)).toEqual(STUDIO_PRODUCTION)
    expect(resolveProduction('studio')).toEqual(STUDIO_PRODUCTION)
  })

  it('disables all production layers for production="raw"', () => {
    expect(resolveProduction('raw')).toEqual({
      humanize: undefined,
      effects: false,
      breathe: false,
      interlock: false,
      timbreDna: 0,
    })
  })

  it('supports custom ProductionOptions and fine-grained prop overrides', () => {
    const custom = resolveProduction(
      { timbreDna: 0.5, effects: false },
      { interlock: false, humanize: { timing: 0.01, velocity: 0.02 } }
    )
    expect(custom).toEqual({
      humanize: { timing: 0.01, velocity: 0.02 },
      effects: false,
      breathe: true,
      interlock: false,
      timbreDna: 0.5,
    })

    const rawWithEffects = resolveProduction('raw', {
      effects: true,
      humanize: true,
    })
    expect(rawWithEffects.effects).toBe(true)
    expect(rawWithEffects.humanize).toEqual(STUDIO_HUMANIZE)
    expect(rawWithEffects.timbreDna).toBe(0)
  })
})
