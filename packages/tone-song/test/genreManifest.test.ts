import { describe, expect, it } from 'vite-plus/test'
import {
  type GenreManifest,
  getGenreManifest,
  listGenreManifests,
  registerGenre,
  SYNTHWAVE_CAST,
  SYNTHWAVE_MANIFEST,
  SYNTHWAVE_METER,
  SYNTHWAVE_MIX_PROFILE,
  SYNTHWAVE_REFERENCE_TARGET,
  SYNTHWAVE_ROLE_GRAPH,
} from '../src/genre/index.js'
import { FORM_NAMES, outrunPack } from '../src/index.js'

describe('Genre Pack v2 contracts and registry', () => {
  it('exposes a complete SYNTHWAVE_MANIFEST wrapping existing synthwave assets', () => {
    expect(SYNTHWAVE_MANIFEST.id).toBe('synthwave')
    expect(SYNTHWAVE_MANIFEST.meter).toEqual(SYNTHWAVE_METER)
    expect(SYNTHWAVE_MANIFEST.meter.stepsPerBar).toBe(16)
    expect(SYNTHWAVE_MANIFEST.meter.beatsPerBar).toBe(4)
    expect(SYNTHWAVE_MANIFEST.meter.swingSubdivision).toBe('16n')

    expect(Object.keys(SYNTHWAVE_ROLE_GRAPH).toSorted()).toEqual([
      'arp',
      'bass',
      'chords',
      'drums',
      'effects',
      'lead',
    ])
    expect(SYNTHWAVE_ROLE_GRAPH.bass?.drySends).toBe(true)
    expect(SYNTHWAVE_ROLE_GRAPH.bass?.monoLowEnd).toBe(true)
    expect(SYNTHWAVE_ROLE_GRAPH.arp?.interlock?.yieldTo).toEqual(['lead'])

    expect(SYNTHWAVE_MIX_PROFILE.master.tapeDrive).toBe(0.22)
    expect(SYNTHWAVE_MIX_PROFILE.master.warmthLowpassHz).toBe(14_500)
    expect(SYNTHWAVE_MIX_PROFILE.master.compressor?.thresholdDb).toBe(-14)
    expect(SYNTHWAVE_MIX_PROFILE.master.reverbHighpassHz).toBe(250)
    expect(SYNTHWAVE_MIX_PROFILE.spatial.arp?.counterPanTo).toBe('lead')

    expect(SYNTHWAVE_REFERENCE_TARGET.lufsMin).toBe(-18.5)
    expect(SYNTHWAVE_REFERENCE_TARGET.lufsMax).toBe(-13.5)
    expect(SYNTHWAVE_REFERENCE_TARGET.subMonoCorrMin).toBe(0.85)

    expect(SYNTHWAVE_MANIFEST.library).toBe(outrunPack.library)
    expect(SYNTHWAVE_MANIFEST.sheets.length).toBe(outrunPack.sheets.length)
    expect(SYNTHWAVE_MANIFEST.forms).toEqual(FORM_NAMES)
    expect(SYNTHWAVE_CAST.defaults.drums).toBe('gated-80s')
  })

  it('pre-registers synthwave and supports registering custom GenreManifests', () => {
    expect(getGenreManifest('synthwave')).toBe(SYNTHWAVE_MANIFEST)
    expect(listGenreManifests().some((m) => m.id === 'synthwave')).toBe(true)

    const custom: GenreManifest = {
      ...SYNTHWAVE_MANIFEST,
      id: 'disco-test',
      name: 'Disco Test',
      mixProfile: {
        ...SYNTHWAVE_MIX_PROFILE,
        id: 'disco-test',
        master: {
          ...SYNTHWAVE_MIX_PROFILE.master,
          tapeDrive: 0.08,
          warmthLowpassHz: 18_500,
        },
      },
    }
    registerGenre(custom)
    expect(getGenreManifest('disco-test')?.mixProfile.master.tapeDrive).toBe(
      0.08
    )
    expect(listGenreManifests().some((m) => m.id === 'disco-test')).toBe(true)
  })
})
