import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { chordStrumForStyle } from '../src/production.js'
import { dreamwave } from '../src/rigs/dreamwave.js'
import { grid } from '../src/rigs/grid.js'
import { nightdrive } from '../src/rigs/nightdrive.js'
import { outrun } from '../src/rigs/outrun.js'
import { tron } from '../src/rigs/tron.js'
import { mutateRig } from '../src/timbreDna.js'

function chorusWet(rig: typeof nightdrive): number | undefined {
  const ins = rig.parts.chords?.channel.inserts?.find(
    (item) => item.type === 'chorus'
  )
  return ins !== undefined && ins.type === 'chorus' ? ins.wet : undefined
}

describe('chords mix staging', () => {
  it('assigns style-aware chord micro-strum rolls', () => {
    expect(chordStrumForStyle('ambient')).toBe(9)
    expect(chordStrumForStyle('dreamwave')).toBe(8)
    expect(chordStrumForStyle('starlight')).toBe(7)
    expect(chordStrumForStyle('nightdrive')).toBe(6)
    expect(chordStrumForStyle('grid')).toBe(0)
    expect(chordStrumForStyle('darksynth')).toBe(0)
    expect(chordStrumForStyle('outrun')).toBe(0)
    expect(chordStrumForStyle(undefined)).toBe(0)
  })

  it('stages stereo chorus width and tiered chord reverb across all 5 rigs', () => {
    expect(chorusWet(dreamwave)).toBe(0.3)
    expect(chorusWet(nightdrive)).toBe(0.22)
    expect(chorusWet(tron)).toBe(0.2)
    expect(chorusWet(grid)).toBe(0.16)
    expect(chorusWet(outrun)).toBe(0.12)

    expect(outrun.parts.chords?.channel.sends.reverb).toBe(-7.5)
    expect(grid.parts.chords?.channel.sends.reverb).toBe(-7.5)
    expect(nightdrive.parts.chords?.channel.sends.reverb).toBe(-4.5)
    expect(tron.parts.chords?.channel.sends.reverb).toBe(-4.5)
    expect(dreamwave.parts.chords?.channel.sends.reverb).toBe(-4)
  })

  it('counter-pans chords gently and jitters chorus wet in mutateRig', () => {
    const pans = new Set<number>()
    const wets = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const mutated = mutateRig(nightdrive, `chord-stage:${i}`, 1)
      const pan = mutated.parts.chords?.channel.pan ?? 0
      expect(pan).toBeGreaterThanOrEqual(-0.12)
      expect(pan).toBeLessThanOrEqual(0.12)
      pans.add(pan)

      const wet = chorusWet(mutated) ?? 0
      expect(wet).toBeGreaterThanOrEqual(0.05)
      expect(wet).toBeLessThanOrEqual(0.45)
      wets.add(wet)
    }
    expect(pans.size).toBeGreaterThan(1)
    expect(wets.size).toBeGreaterThan(1)
  })

  it('blooms chord tone slightly brighter on Chorus energy', () => {
    const neutral = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
    })
    const chorus = defaultMixEngineer(nightdrive, {
      moods: { energy: 0.72, brightness: 0.5, space: 0.5 },
    })
    const baseTone = neutral.parts.chords?.knobs.tone ?? 0
    const chorusTone = chorus.parts.chords?.knobs.tone ?? 0
    expect(chorusTone - baseTone).toBeCloseTo(0.05, 5)
  })
})
