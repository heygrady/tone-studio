import type { Midi } from '@heygrady/tone-midi'
import {
  type ClockControl,
  type ClockListener,
  createSequencer,
  type Step,
} from '@heygrady/tone-sequencer'
import { describe, expect, it } from 'vite-plus/test'
import { defaultMixEngineer } from '../src/mixEngineer.js'
import { BACKBEAT_DELAY_MS, grooveForStyle } from '../src/production.js'
import { nightdrive } from '../src/rigs/index.js'
import {
  DRUM_ROOM_ARCHETYPES,
  mutateRig,
  selectDrumRoom,
} from '../src/timbreDna.js'

describe('drums groove pocket, room archetypes, and chorus/riser mix', () => {
  it('assigns style-aware swing and keeps driving styles tight', () => {
    expect(grooveForStyle('dreamwave').swing).toBeGreaterThan(0.05)
    expect(grooveForStyle('nightdrive').swing).toBeGreaterThan(0.04)
    expect(grooveForStyle('starlight').swing).toBeGreaterThan(0.03)
    expect(grooveForStyle('grid').swing).toBe(0)
    expect(grooveForStyle('darksynth').swing).toBe(0)
    expect(grooveForStyle('outrun').swing).toBe(0)
    expect(BACKBEAT_DELAY_MS).toBeGreaterThanOrEqual(4)
    expect(BACKBEAT_DELAY_MS).toBeLessThanOrEqual(7)
  })

  it('delays snare backbeat on beats 2 & 4 when backbeatDelayMs is set', () => {
    let listener: ClockListener | undefined
    const clock: ClockControl = {
      start() {},
      stop() {},
      seek() {},
      position: () => 0,
      listen(next) {
        listener = next
        return () => {
          listener = undefined
        }
      },
    }
    const events: Midi[] = []
    const seq = createSequencer({ play: (m) => events.push(m) }, clock)
    seq.load(
      [
        {
          part: 'drums',
          bars: 1,
          notes: [
            { step: 0, length: 1, note: 36, loudness: 0.9 },
            { step: 4, length: 1, note: 38, loudness: 0.9 },
          ],
        },
      ],
      { loop: false, backbeatDelayMs: 6 }
    )
    for (let i = 0; i < 6; i++) {
      const step: Step = { index: i, at: i * 0.125, length: 0.125, late: false }
      listener?.onStep?.(step)
    }
    seq.dispose()

    const kick = events.find((e) => e.kind === 'on' && e.note === 36)
    const snare = events.find((e) => e.kind === 'on' && e.note === 38)
    expect(kick?.at).toBeCloseTo(0, 4)
    expect(snare?.at).toBeCloseTo(0.5 + 0.006, 4)
  })

  it('rotates drum kits and spans all 3 drum room archetypes across seeds', () => {
    const kits = new Set<string>()
    const rooms = new Set<string>()
    for (let i = 0; i < 40; i++) {
      const mutated = mutateRig(nightdrive, `drums-room-${i}`, 1)
      if (mutated.parts.drums?.profile) kits.add(mutated.parts.drums.profile)
      rooms.add(selectDrumRoom(`drums-room-${i}`))
    }
    expect(kits.size).toBeGreaterThanOrEqual(2)
    expect(rooms.size).toBe(DRUM_ROOM_ARCHETYPES.length)
  })

  it('applies Chorus drum punch lift and riser-drop HPF sweep', () => {
    const baseRig = {
      ...nightdrive,
      parts: {
        ...nightdrive.parts,
        drums: nightdrive.parts.drums && {
          ...nightdrive.parts.drums,
          channel: {
            ...nightdrive.parts.drums.channel,
            sends: { reverb: -12, plate: -14 },
          },
        },
      },
    }
    const verse = defaultMixEngineer(baseRig, {
      moods: { energy: 0.5, brightness: 0.5, space: 0.5 },
    })
    const chorus = defaultMixEngineer(baseRig, {
      moods: { energy: 0.85, brightness: 0.5, space: 0.5 },
    })
    expect(chorus.parts.drums?.knobs.tone ?? 0).toBeGreaterThan(
      (verse.parts.drums?.knobs.tone ?? 0) + 0.05
    )
    expect(chorus.parts.drums?.channel.sends.plate ?? -99).toBeGreaterThan(
      (verse.parts.drums?.channel.sends.plate ?? 0) + 1
    )

    const sweep = defaultMixEngineer(baseRig, {
      moods: { energy: 0.75, brightness: 0.6, space: 0.5 },
      transition: { style: 'riser-drop', progress: 0.8 },
    })
    const hpf = sweep.parts.drums?.channel.inserts?.find(
      (ins) => ins.type === 'highpass'
    )
    expect(hpf?.type === 'highpass' && hpf.frequency).toBeGreaterThan(150)
  })

  it('keeps drum energy curve studio-balanced across 0.25..1.0 while withdrawing drums below 0.15', () => {
    const baseLevel = nightdrive.parts.drums?.channel.level ?? 0
    const at = (energy: number) =>
      (defaultMixEngineer(nightdrive, {
        moods: { energy, brightness: 0.5, space: 0.5 },
      }).parts.drums?.channel.level ?? 0) - baseLevel

    expect(at(0.0)).toBeCloseTo(-18, 5)
    expect(at(0.1)).toBeLessThan(-10)
    expect(at(0.25)).toBeCloseTo(-3.5, 5)
    expect(at(0.35)).toBeCloseTo(-2.0, 5)
    expect(at(0.5)).toBe(0)
    expect(at(1.0)).toBeCloseTo(0.5, 5)
  })
})
