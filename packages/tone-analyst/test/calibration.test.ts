import { describe, expect, it } from 'vite-plus/test'
import { checkDnaSpread } from '../src/audit.js'
import {
  checkFullBandStemBalance,
  compareStationToReference,
  renderTrackWindow,
  STATION_REFERENCE_TARGETS,
  type TrackWindowReport,
} from '../src/calibrate.js'
import { crestDbOf, spectral4Of, subMonoCorrOf } from '../src/measure.js'

const SR = 44_100

function makeSine(hz: number, seconds: number, invertRight = false) {
  const length = Math.round(SR * seconds)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const v = 0.5 * Math.sin((2 * Math.PI * hz * i) / SR)
    left[i] = v
    right[i] = invertRight ? -v : v
  }
  return { left, right }
}

describe('4-band calibration metrics', () => {
  it('classifies sub, lowMid, presence, and air bands accurately', () => {
    const sub = spectral4Of(makeSine(60, 0.5), SR)
    expect(sub.sub).toBeGreaterThan(-1)
    expect(sub.air).toBeLessThan(-20)

    const lowMid = spectral4Of(makeSine(250, 0.5), SR)
    expect(lowMid.lowMid).toBeGreaterThan(-1)

    const presence = spectral4Of(makeSine(1500, 0.5), SR)
    expect(presence.presence).toBeGreaterThan(-1)

    const air = spectral4Of(makeSine(8000, 0.5), SR)
    expect(air.air).toBeGreaterThan(-1)
  })

  it('measures sub-120Hz mono correlation near +1 for mono and -1 for inverted stereo', () => {
    expect(subMonoCorrOf(makeSine(60, 0.5, false), SR)).toBeGreaterThan(0.99)
    expect(subMonoCorrOf(makeSine(60, 0.5, true), SR)).toBeLessThan(-0.99)
  })

  it('computes finite positive crest factor for a steady sine wave', () => {
    const crest = crestDbOf(makeSine(440, 1), SR)
    expect(Number.isFinite(crest)).toBe(true)
    expect(crest).toBeGreaterThan(0)
    expect(crest).toBeLessThan(10)
  })
})

function makeMockReport(stems: TrackWindowReport['stems']): TrackWindowReport {
  return {
    station: 'french-disco',
    seed: 'test',
    track: 1,
    trackSeed: 'test-1',
    sheet: 'dj-1-disco',
    style: 'disco',
    form: 'verse-chorus',
    rigId: 'french-disco',
    key: 'G minor',
    tempo: 115,
    bar: 16,
    bars: 8,
    loudness: -14.2,
    truePeak: -1.4,
    width: 24,
    spectral4: { sub: -6, lowMid: -6, presence: -3, air: -12 },
    subMonoCorr: 0.98,
    crestDb: 12.5,
    hasNaN: false,
    stems,
  }
}

describe('full-band 5-stem balance guard & tightened station targets', () => {
  it('passes balanced full-band mixes and rejects all-drums / quiet-band mixes', () => {
    const balanced = makeMockReport([
      {
        part: 'drums',
        profile: 'linndrum',
        core: 'drums',
        faderDb: -5.5,
        pan: 0,
        rmsDb: -24.0,
        peakDb: -8,
        noteCount: 160,
      },
      {
        part: 'bass',
        profile: 'slap-bass',
        core: 'fm-dx',
        faderDb: 0,
        pan: 0,
        rmsDb: -22.0,
        peakDb: -10,
        noteCount: 64,
      },
      {
        part: 'chords',
        profile: 'rhodes-suitcase',
        core: 'fm-dx',
        faderDb: -2.5,
        pan: 0,
        rmsDb: -23.3,
        peakDb: -10,
        noteCount: 32,
      },
      {
        part: 'arp',
        profile: 'funk-strat',
        core: 'fm-dx',
        faderDb: -3,
        pan: -0.45,
        rmsDb: -22.5,
        peakDb: -9,
        noteCount: 96,
      },
      {
        part: 'lead',
        profile: 'disco-organ',
        core: 'va-supersaw',
        faderDb: 0,
        pan: 0.25,
        rmsDb: -21.0,
        peakDb: -8,
        noteCount: 48,
      },
    ])
    expect(checkFullBandStemBalance(balanced)).toEqual([])

    const allDrums = makeMockReport([
      {
        part: 'drums',
        profile: 'gated-80s',
        core: 'drums',
        faderDb: -4.5,
        pan: 0,
        rmsDb: -18.2,
        peakDb: -3,
        noteCount: 176,
      },
      {
        part: 'bass',
        profile: 'rolling-saw',
        core: 'mono-bass',
        faderDb: 0,
        pan: 0,
        rmsDb: -23.9,
        peakDb: -12,
        noteCount: 64,
      },
      {
        part: 'chords',
        profile: 'warm-pad',
        core: 'va-supersaw',
        faderDb: -6,
        pan: 0,
        rmsDb: -27.0,
        peakDb: -14,
        noteCount: 16,
      },
      {
        part: 'arp',
        profile: 'glass-pluck',
        core: 'fm-dx',
        faderDb: -1.5,
        pan: -0.55,
        rmsDb: -28.8,
        peakDb: -15,
        noteCount: 96,
      },
      {
        part: 'lead',
        profile: 'neon-lead',
        core: 'mono-lead',
        faderDb: -0.5,
        pan: 0.26,
        rmsDb: -23.2,
        peakDb: -11,
        noteCount: 40,
      },
    ])
    const failures = checkFullBandStemBalance(allDrums)
    expect(failures.some((f) => f.includes('above band'))).toBe(true)
    expect(failures.some((f) => f.includes('chords buried'))).toBe(true)
    expect(failures.some((f) => f.includes('arp buried'))).toBe(true)
  })

  it('tightens french-disco and space-prog reference targets to real studio bounds', () => {
    expect(
      STATION_REFERENCE_TARGETS['french-disco'].relStems.chords[0]
    ).toBeGreaterThanOrEqual(-4)
    expect(
      STATION_REFERENCE_TARGETS['french-disco'].relStems.arp[0]
    ).toBeGreaterThanOrEqual(-5)
    expect(
      STATION_REFERENCE_TARGETS['space-prog'].relStems.chords[0]
    ).toBeGreaterThanOrEqual(-5)
    expect(
      STATION_REFERENCE_TARGETS['space-prog'].relStems.arp[0]
    ).toBeGreaterThanOrEqual(-6)
  })

  it('enforces relStems bounds inside compareStationToReference', () => {
    const balanced = makeMockReport([
      {
        part: 'drums',
        profile: 'linndrum',
        core: 'drums',
        faderDb: -5.5,
        pan: 0,
        rmsDb: -22.0,
        peakDb: -8,
        noteCount: 160,
      },
      {
        part: 'bass',
        profile: 'slap-bass',
        core: 'fm-dx',
        faderDb: 0,
        pan: 0,
        rmsDb: -21.5,
        peakDb: -10,
        noteCount: 64,
      },
      {
        part: 'chords',
        profile: 'rhodes-suitcase',
        core: 'fm-dx',
        faderDb: -2.5,
        pan: 0,
        rmsDb: -23.0,
        peakDb: -10,
        noteCount: 32,
      },
      {
        part: 'arp',
        profile: 'funk-strat',
        core: 'fm-dx',
        faderDb: -3,
        pan: -0.45,
        rmsDb: -22.5,
        peakDb: -9,
        noteCount: 96,
      },
      {
        part: 'lead',
        profile: 'disco-organ',
        core: 'va-supersaw',
        faderDb: 0,
        pan: 0.25,
        rmsDb: -21.0,
        peakDb: -8,
        noteCount: 48,
      },
    ])
    expect(compareStationToReference(balanced)).toEqual([])

    const outOfPocket = makeMockReport([
      {
        part: 'drums',
        profile: 'linndrum',
        core: 'drums',
        faderDb: -5.5,
        pan: 0,
        rmsDb: -20.0,
        peakDb: -8,
        noteCount: 160,
      },
      {
        part: 'bass',
        profile: 'slap-bass',
        core: 'fm-dx',
        faderDb: 0,
        pan: 0,
        rmsDb: -26.0,
        peakDb: -14,
        noteCount: 64,
      },
      {
        part: 'lead',
        profile: 'disco-organ',
        core: 'va-supersaw',
        faderDb: 0,
        pan: 0.25,
        rmsDb: -12.0,
        peakDb: -3,
        noteCount: 48,
      },
    ])
    const notes = compareStationToReference(outOfPocket)
    expect(notes.some((n) => n.startsWith('bass<'))).toBe(true)
    expect(notes.some((n) => n.startsWith('lead>+'))).toBe(true)
  })

  it('gates multi-seed Timbral DNA spread with checkDnaSpread', () => {
    expect(checkDnaSpread([-14.0, -13.2, -16.8], 4.5)).toEqual({
      spread: 3.6,
      ok: true,
    })
    expect(checkDnaSpread([-12.0, -17.5, -14.2], 4.5)).toEqual({
      spread: 5.5,
      ok: false,
    })
  })
})

describe('offline parity for effects, rig.layers, and stereo delay return', () => {
  it('renders tron-grid (rig.layers + delay return) and synthwave-fm with finite stereo audio', async () => {
    const tron = await renderTrackWindow({
      station: 'tron-grid',
      seed: 'parity-test',
      track: 1,
      bar: 16,
      bars: 2,
      stems: true,
    })
    expect(tron.report.hasNaN).toBe(false)
    expect(tron.report.truePeak).toBeLessThanOrEqual(-0.5)
    expect(tron.report.subMonoCorr).toBeGreaterThanOrEqual(0.85)
    expect(tron.report.loudness).toBeGreaterThan(-25)
    expect(tron.report.stems.some((s) => s.part === 'drums')).toBe(true)
    expect(tron.report.stems.some((s) => s.part === 'bass')).toBe(true)

    // Render an opening window (bars 0..4) where effects/risers or impacts occur
    const fxWindow = await renderTrackWindow({
      station: 'synthwave-fm',
      seed: 'calibrate-sweep',
      track: 1,
      bar: 12,
      bars: 4,
      stems: true,
    })
    expect(fxWindow.report.hasNaN).toBe(false)
    expect(fxWindow.report.truePeak).toBeLessThanOrEqual(-0.5)
    expect(fxWindow.report.loudness).toBeGreaterThan(-25)
  })
})
