import { describe, expect, it } from 'vite-plus/test'
import { grid, mutateRig, nightdrive, outrun } from '../src/rigs/index.js'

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
    expect(songA.returns.reverb.decay).not.toBe(songB.returns.reverb.decay)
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

        // Pan bounds for arp and lead.
        if (rig.parts.arp && mutated.parts.arp) {
          expect(
            Math.abs(mutated.parts.arp.channel.pan - rig.parts.arp.channel.pan)
          ).toBeLessThanOrEqual(0.1201)
        }
        if (rig.parts.lead && mutated.parts.lead) {
          expect(
            Math.abs(
              mutated.parts.lead.channel.pan - rig.parts.lead.channel.pan
            )
          ).toBeLessThanOrEqual(0.0801)
        }

        // Room bounds.
        expect(mutated.returns.reverb.decay).toBeGreaterThanOrEqual(1.6)
        expect(mutated.returns.reverb.decay).toBeLessThanOrEqual(4.2)
        expect(mutated.returns.delay.feedback).toBeGreaterThanOrEqual(0.2)
        expect(mutated.returns.delay.feedback).toBeLessThanOrEqual(0.42)
      }
    }
  })
})
