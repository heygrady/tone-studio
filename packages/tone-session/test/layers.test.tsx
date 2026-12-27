import { renderChannels } from '@heygrady/solid-tone/components'
import type { SongSheet } from '@heygrady/tone-song'
import { nightdrivePack } from '@heygrady/tone-song/packs'
import { describe, expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  mutateRig,
  readSession,
  type Rig,
  songSession,
  Soundtrack,
  turnKnobs,
} from '../src/index.js'
import { nightdrive } from '../src/rigs/index.js'

describe('rig.layers (role-based extensible layers)', () => {
  it('validates rig.layers in readSession and rejects out-of-range transpose', () => {
    const valid = readSession({
      tempo: 108,
      clips: [],
      rig: {
        parts: { chords: { profile: 'warm-pad' } },
        layers: {
          'strings-halo': {
            role: 'chords',
            transpose: 12,
            profile: 'cinema-strings',
            channel: { level: -8, sends: { reverb: -6 } },
          },
        },
      },
    })
    expect(valid.errors).toBeUndefined()
    expect(valid.session?.rig.layers?.['strings-halo']?.role).toBe('chords')
    expect(valid.session?.rig.layers?.['strings-halo']?.transpose).toBe(12)

    const invalid = readSession({
      tempo: 108,
      clips: [],
      rig: {
        parts: {},
        layers: {
          bad: { role: 'chords', transpose: 36, profile: 'warm-pad' },
        },
      },
    })
    expect(invalid.errors?.length).toBeGreaterThan(0)
  })

  it('applies mixEngineer and mutateRig to rig.layers by role', () => {
    const layered: Rig = {
      ...nightdrive,
      layers: {
        'arp-sparkle': {
          role: 'arp',
          transpose: 12,
          profile: 'dream-bell',
          knobs: { tone: 0.5, decay: 0.5, color: 0.1, space: 0.8 },
          channel: {
            level: -9,
            pan: 0.35,
            mute: false,
            duck: 2,
            sends: { reverb: -8, delay: -10 },
          },
        },
        'chords-strings': {
          role: 'chords',
          transpose: 0,
          profile: 'cinema-strings',
          knobs: { tone: 0.6, decay: 0.6, color: 0, space: 1 },
          channel: {
            level: -10,
            pan: 0,
            mute: false,
            duck: 6,
            sends: { reverb: -6 },
          },
        },
        'bass-sub': {
          role: 'bass',
          transpose: -12,
          profile: 'sub-drone',
          knobs: { tone: 0.4, decay: 0.5, color: 0.1, space: 0 },
          channel: {
            level: -6,
            pan: 0,
            mute: false,
            duck: 5,
            sends: {},
          },
        },
      },
    }

    // MixEngineer applies arp sweep and chords phrase-end throw by role.
    const swept = turnKnobs(
      layered,
      { energy: 0.5, brightness: 0.5, space: 0.5 },
      0.9
    )
    expect(swept.layers?.['arp-sparkle']?.knobs.tone ?? 0).toBeGreaterThan(0.58)
    expect(swept.layers?.['chords-strings']?.channel.sends.reverb).toBeCloseTo(
      -4
    )

    // Timbral DNA mutates layers deterministically and keeps bass layer pan centered.
    const dnaA = mutateRig(layered, 'layer-seed', 1)
    const dnaB = mutateRig(layered, 'layer-seed', 1)
    expect(dnaA).toEqual(dnaB)
    expect(dnaA.layers?.['arp-sparkle']?.knobs.tone).not.toBe(
      layered.layers?.['arp-sparkle']?.knobs.tone
    )
    expect(dnaA.layers?.['bass-sub']?.channel.pan).toBe(0)
    expect(dnaA.layers?.['bass-sub']?.channel.level).toBe(-6)
  })
})

describe('songSession production parity', () => {
  it('defaults to studio production (effects + interlock + timbreDna) and supports raw', () => {
    const [sheet] = nightdrivePack.sheets
    if (!sheet) throw new Error('missing nightdrive sheet')

    const studio = songSession(sheet, nightdrivePack.library, nightdrive, {
      bars: 16,
      seed: 42,
    })
    const raw = songSession(sheet, nightdrivePack.library, nightdrive, {
      bars: 16,
      seed: 42,
      production: 'raw',
    })

    // Studio mutates the rig via Timbral DNA; raw leaves rig untouched.
    expect(raw.rig).toBe(nightdrive)
    expect(studio.rig).not.toEqual(nightdrive)
    // Studio clips differ from raw clips due to humanize/interlock/effects.
    expect(studio.clips).not.toEqual(raw.clips)
  })
})

describe('<Soundtrack pack={...} /> & self-contained sheets & rig.layers', () => {
  it('plays directly from pack without a library or sheet prop', async () => {
    const reverb = Promise.withResolvers<void>()
    const [left] = await renderChannels(
      1.8,
      () => (
        <Soundtrack
          rig={nightdrive}
          pack={nightdrivePack}
          seed={11}
          playing
          onReady={reverb.resolve}
        />
      ),
      { channels: 2, ready: () => reverb.promise }
    )
    expect(peak(left ?? new Float32Array(), 0.2, 1.7)).toBeGreaterThan(0.03)
  })

  it('plays a self-contained sheet with rig.layers and no library prop', async () => {
    const reverb = Promise.withResolvers<void>()
    const [baseSheet] = nightdrivePack.sheets
    if (!baseSheet) throw new Error('missing nightdrive sheet')
    const selfContained: SongSheet = {
      ...baseSheet,
      name: 'self-contained-1',
      patterns: nightdrivePack.library.patterns,
      progressions: nightdrivePack.library.progressions,
    }
    // A rig where ONLY a transposed layer plays chords (verifying LayerStrip audio).
    const layerOnlyRig: Rig = {
      parts: {},
      layers: {
        'chords-up': {
          role: 'chords',
          transpose: 12,
          profile: 'warm-pad',
          knobs: { tone: 0.65, decay: 0.55, color: 0, space: 0.8 },
          channel: {
            level: -2,
            pan: 0,
            mute: false,
            duck: 0,
            sends: { reverb: -10 },
          },
        },
      },
      groups: {},
      returns: {
        reverb: { level: 0, decay: 0.4 },
        delay: { level: -60, steps: 3, feedback: 0.2, reverb: -60 },
      },
      master: { level: 0 },
    }

    const [left] = await renderChannels(
      2.0,
      () => (
        <Soundtrack
          rig={layerOnlyRig}
          sheet={selfContained}
          seed={77}
          playing
          onReady={reverb.resolve}
        />
      ),
      { channels: 2, ready: () => reverb.promise }
    )
    expect(peak(left ?? new Float32Array(), 0.2, 1.9)).toBeGreaterThan(0.02)
  })
})
