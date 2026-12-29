import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { nightdrive } from '../src/rigs/index.js'
import { readSession } from '../src/session.js'
import { mutateRig } from '../src/timbreDna.js'

describe('Wave B Lane 3 — Decoupled masterProfile & mixPolicy', () => {
  it('validates custom masterProfile and mixPolicy on RigSchema (including null opt-outs)', () => {
    const discoRig = {
      ...nightdrive,
      masterProfile: {
        tapeDrive: 0.08,
        warmthLowpassHz: 18_500,
        compressor: {
          thresholdDb: -12,
          ratio: 2,
          attackSec: 0.015,
          releaseSec: 0.14,
        },
        reverbHighpassHz: 220,
        ceilingDb: -1,
      },
      mixPolicy: {
        allowBuildHpfSweep: false,
        allowTransitionFx: true,
        dryBass: true,
        counterPanArp: false,
      },
    }
    const discoRes = readSession({ tempo: 122, clips: [], rig: discoRig })
    expect(discoRes.errors).toBeUndefined()
    expect(discoRes.session?.rig.masterProfile?.warmthLowpassHz).toBe(18_500)
    expect(discoRes.session?.rig.mixPolicy?.allowBuildHpfSweep).toBe(false)

    const progRig = {
      ...nightdrive,
      masterProfile: {
        tapeDrive: 0.05,
        warmthLowpassHz: null,
        compressor: null,
      },
      mixPolicy: {
        allowBuildHpfSweep: false,
        allowTransitionFx: false,
        dryBass: false,
        counterPanArp: false,
      },
    }
    const progRes = readSession({ tempo: 84, clips: [], rig: progRig })
    expect(progRes.errors).toBeUndefined()
    expect(progRes.session?.rig.masterProfile?.warmthLowpassHz).toBeNull()
    expect(progRes.session?.rig.masterProfile?.compressor).toBeNull()
  })

  it('respects mixPolicy opt-outs in defaultMixEngineer (no forced build HPF, transition FX, or bone-dry bass)', () => {
    const customRig = {
      ...nightdrive,
      parts: {
        ...nightdrive.parts,
        bass: nightdrive.parts.bass
          ? {
              ...nightdrive.parts.bass,
              channel: {
                ...nightdrive.parts.bass.channel,
                sends: { reverb: -12 },
              },
            }
          : undefined,
      },
      mixPolicy: {
        allowBuildHpfSweep: false,
        allowTransitionFx: false,
        dryBass: false,
      },
    }

    const mixed = defaultMixEngineer(customRig, {
      moods: { energy: 0.7, brightness: 0.6, space: 0.8 },
      spotlight: {
        leadActive: false,
        bassSolo: false,
        drumBreak: false,
        sectionKind: 'build',
        buildTension: 1,
      },
      transition: { style: 'riser-drop', progress: 1 },
    })

    // No forced highpass sweep inserted on drums when both build sweep & transition FX are opted out.
    expect(
      mixed.parts.drums?.channel.inserts?.some((i) => i.type === 'highpass') ??
        false
    ).toBe(false)
    // Bass reverb send moves upward with space instead of being pinned dry.
    expect(mixed.parts.bass?.channel.sends.reverb ?? -60).toBeGreaterThan(-12)
  })

  it('respects mixPolicy.counterPanArp: false and dryBass: false in mutateRig', () => {
    const customRig = {
      ...nightdrive,
      parts: {
        ...nightdrive.parts,
        bass: nightdrive.parts.bass
          ? {
              ...nightdrive.parts.bass,
              channel: {
                ...nightdrive.parts.bass.channel,
                sends: { reverb: -14 },
              },
            }
          : undefined,
        arp: nightdrive.parts.arp
          ? {
              ...nightdrive.parts.arp,
              channel: { ...nightdrive.parts.arp.channel, pan: -0.2 },
            }
          : undefined,
      },
      mixPolicy: {
        counterPanArp: false,
        dryBass: false,
      },
    }

    const mutated = mutateRig(customRig, 'wave-b-policy-seed', 1)
    expect(mutated.parts.arp?.channel.pan).toBe(-0.2)
    expect(mutated.parts.bass?.channel.sends.reverb).toBeDefined()
  })
})
