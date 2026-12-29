import { describe, expect, it } from 'vite-plus/test'
import { readSession } from '../src/index.js'
import {
  dreamwave,
  grid,
  mutateRig,
  nightdrive,
  outrun,
  tron,
} from '../src/rigs/index.js'

describe('mutateRig (Per-Song Timbral DNA)', () => {
  it('is 100% deterministic for the same rig, seed, and strength', () => {
    const a = mutateRig(nightdrive, 'nightdrive-1:42', 1)
    const b = mutateRig(nightdrive, 'nightdrive-1:42', 1)
    expect(a).toEqual(b)
  })

  it('produces distinct timbral fingerprints across different seeds', () => {
    const songA = mutateRig(nightdrive, 'track:101', 1)
    const songB = mutateRig(nightdrive, 'track:202', 1)

    expect(songA).not.toEqual(songB)
    expect(songA.parts.lead?.knobs.tone).not.toBe(songB.parts.lead?.knobs.tone)
    expect(songA.returns.reverb.decay).toBe(nightdrive.returns.reverb.decay)
  })

  it('returns the original rig unchanged when strength is 0', () => {
    expect(mutateRig(outrun, 99, 0)).toBe(outrun)
  })

  it('scales offsets proportionally with strength', () => {
    const full = mutateRig(grid, 'scale-test', 1)
    const half = mutateRig(grid, 'scale-test', 0.5)

    const baseTone = grid.parts.arp?.knobs.tone ?? 0
    const fullDelta = (full.parts.arp?.knobs.tone ?? 0) - baseTone
    const halfDelta = (half.parts.arp?.knobs.tone ?? 0) - baseTone
    expect(halfDelta).toBeCloseTo(fullDelta * 0.5, 5)
  })

  it('keeps all mutations strictly bounded and preserves master/kick/bass headroom & center pan', () => {
    const rigs = [nightdrive, grid, outrun]
    for (const rig of rigs) {
      for (let seed = 0; seed < 50; seed++) {
        const mutated = mutateRig(rig, seed, 1)

        // Headroom and low-end mono focus are never touched.
        expect(mutated.master.level).toBe(rig.master.level)
        expect(mutated.parts.drums?.channel.level).toBe(
          rig.parts.drums?.channel.level
        )
        expect(mutated.parts.bass?.channel.level).toBe(
          rig.parts.bass?.channel.level
        )
        expect(mutated.parts.drums?.channel.pan).toBe(0)
        expect(mutated.parts.bass?.channel.pan).toBe(0)

        // Knob bounds.
        for (const name of [
          'drums',
          'bass',
          'chords',
          'arp',
          'lead',
          'effects',
        ] as const) {
          const base = rig.parts[name]
          const next = mutated.parts[name]
          if (!base || !next) continue
          expect(
            Math.abs(next.knobs.tone - base.knobs.tone)
          ).toBeLessThanOrEqual(0.0801)
          expect(
            Math.abs(next.knobs.color - base.knobs.color)
          ).toBeLessThanOrEqual(0.0801)
          expect(
            Math.abs(next.knobs.decay - base.knobs.decay)
          ).toBeLessThanOrEqual(0.0601)
          expect(next.knobs.space).toBe(base.knobs.space)
          expect(next.channel.level).toBe(base.channel.level)
        }

        // Pan bounds for arp (counter-panned opposite lead) and lead.
        if (rig.parts.arp && mutated.parts.arp) {
          const arpMag = Math.abs(mutated.parts.arp.channel.pan)
          expect(arpMag).toBeGreaterThanOrEqual(0.4599)
          expect(arpMag).toBeLessThanOrEqual(0.6401)
          if (mutated.parts.lead && mutated.parts.lead.channel.pan !== 0) {
            expect(
              mutated.parts.arp.channel.pan * mutated.parts.lead.channel.pan
            ).toBeLessThan(0)
          }
        }
        if (rig.parts.lead && mutated.parts.lead) {
          expect(Math.abs(mutated.parts.lead.channel.pan)).toBeLessThanOrEqual(
            0.2801
          )
        }

        // Room bounds.
        expect(mutated.returns.reverb.decay).toBeGreaterThanOrEqual(1.6)
        expect(mutated.returns.reverb.decay).toBeLessThanOrEqual(4.2)
        expect(mutated.returns.delay.feedback).toBeGreaterThanOrEqual(0.2)
        expect(mutated.returns.delay.feedback).toBeLessThanOrEqual(0.42)
      }
    }
  })

  it('deterministically rotates compatible bass, chords, arp, and lead cast voices at strength >= 0.65', () => {
    const bassCounts = new Map<string, number>()
    const chordsCounts = new Map<string, number>()
    const arpCounts = new Map<string, number>()
    const leadCounts = new Map<string, number>()
    for (let seed = 0; seed < 80; seed++) {
      const mutated = mutateRig(nightdrive, `cast-rot:${seed}`, 1)
      const bassProfile = mutated.parts.bass?.profile ?? ''
      const chordsProfile = mutated.parts.chords?.profile ?? ''
      const arpProfile = mutated.parts.arp?.profile ?? ''
      const leadProfile = mutated.parts.lead?.profile ?? ''
      bassCounts.set(bassProfile, (bassCounts.get(bassProfile) ?? 0) + 1)
      chordsCounts.set(
        chordsProfile,
        (chordsCounts.get(chordsProfile) ?? 0) + 1
      )
      arpCounts.set(arpProfile, (arpCounts.get(arpProfile) ?? 0) + 1)
      leadCounts.set(leadProfile, (leadCounts.get(leadProfile) ?? 0) + 1)

      // Drums rotate strictly within compatible kit pool.
      expect([
        'gated-80s',
        'cinema-drums',
        'linndrum',
        'tr-808',
        'tr-909',
        'simmons-hex',
        'industrial-forge',
      ]).toContain(mutated.parts.drums?.profile)
      // sub-drone in grid/tron now rotates within the expanded bass pool.
      expect([
        'fm-bass',
        'moog-bass',
        'sh101-bass',
        'rolling-saw',
        'sub-drone',
        'slap-bass',
        'acid-303',
        'reese-dark',
      ]).toContain(mutateRig(grid, `cast-rot:${seed}`, 1).parts.bass?.profile)
      expect([
        'fm-bass',
        'moog-bass',
        'sh101-bass',
        'rolling-saw',
        'sub-drone',
        'slap-bass',
        'acid-303',
        'reese-dark',
      ]).toContain(mutateRig(tron, `cast-rot:${seed}`, 1).parts.bass?.profile)
      // Below 0.65 strength, bass stays on base profile.
      expect(
        mutateRig(nightdrive, `cast-rot:${seed}`, 0.5).parts.bass?.profile
      ).toBe('fm-bass')
    }
    expect(bassCounts.size).toBeGreaterThanOrEqual(2)
    expect(chordsCounts.size).toBeGreaterThanOrEqual(2)
    expect(arpCounts.size).toBeGreaterThanOrEqual(2)
    expect(leadCounts.size).toBeGreaterThanOrEqual(2)
    // Base voice plus multiple rotated bass siblings appear across 80 seeds.
    expect(bassCounts.get('fm-bass') ?? 0).toBeGreaterThan(10)
    expect(bassCounts.size).toBeGreaterThanOrEqual(4)
  })

  it('validates tron and dreamwave multi-layer rigs via readSession', () => {
    for (const rig of [tron, dreamwave]) {
      const result = readSession({ tempo: 108, clips: [], rig })
      expect(result.errors).toBeUndefined()
    }
    expect(tron.layers?.['strings-halo']).toBeUndefined()
    expect(tron.layers?.['bass-bite']?.profile).toBe('moog-bass')
  })
})
