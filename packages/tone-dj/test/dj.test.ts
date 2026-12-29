import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  classifyHarmonicRelation,
  createDj,
  createTelemetryEvent,
  DJ_STATION_IDS,
  DJ_STATIONS,
  pickNextHarmonicKey,
} from '../src/index.js'

describe('Camelot harmonic mixing', () => {
  it('classifies key relationships accurately', () => {
    expect(classifyHarmonicRelation('A minor', 'A minor')).toBe('Same Key')
    expect(classifyHarmonicRelation('A minor', 'C major')).toBe(
      'Relative Major'
    )
    expect(classifyHarmonicRelation('C major', 'A minor')).toBe(
      'Relative Minor'
    )
    expect(classifyHarmonicRelation('A minor', 'E minor')).toBe('+5th Lift')
    expect(classifyHarmonicRelation('A minor', 'D minor')).toBe('-5th Warm')
    expect(classifyHarmonicRelation('A minor', 'A dorian')).toBe('+5th Lift')
    expect(classifyHarmonicRelation('A minor', 'D dorian')).toBe('Modal Shift')
    expect(classifyHarmonicRelation('A minor', 'F minor')).toBe('Modal Shift')
  })

  it('picks deterministic Camelot-compatible keys from candidates', () => {
    const rngA = new Rng('camelot-seed')
    const rngB = new Rng('camelot-seed')
    const candidates = ['A minor', 'C major', 'D minor', 'E minor', 'G minor']
    const first = pickNextHarmonicKey('A minor', rngA, candidates)
    const second = pickNextHarmonicKey('A minor', rngB, candidates)

    expect(first).toEqual(second)
    expect(candidates).toContain(first.key)
    expect(first.camelot).toMatch(/^(?:[1-9]|1[0-2])[AB]$/)
    expect([
      'Same Key',
      'Relative Minor',
      'Relative Major',
      '+5th Lift',
      '-5th Warm',
    ]).toContain(first.relation)
  })
})

describe('DJ stations', () => {
  it('defines all 9 stations with 6-step journey arcs and valid tempo windows', () => {
    expect(DJ_STATION_IDS).toEqual([
      'synthwave-fm',
      'nightdrive-radio',
      'tron-grid',
      'outrun-arcade',
      'deep-space',
      'solar-flare',
      'forge-dark',
      'french-disco',
      'space-prog',
    ])
    for (const id of DJ_STATION_IDS) {
      const station = DJ_STATIONS[id]
      expect(station.id).toBe(id)
      expect(station.arc).toHaveLength(6)
      const stepIds = station.arc.map((step) => step.id)
      expect(new Set(stepIds).size).toBe(6)
      for (const step of station.arc) {
        expect(step.label.length).toBeGreaterThan(0)
      }
      expect(station.maxTempoStep).toBeGreaterThan(0)
      expect(station.maxTempoStep).toBeLessThanOrEqual(8)
      expect(station.tempoRange[0]).toBeLessThan(station.tempoRange[1])
      expect(station.styles.length).toBeGreaterThan(0)
      expect(station.rigs.length).toBeGreaterThan(0)
      expect(station.keys.length).toBeGreaterThan(0)
    }
  })
})

describe('createDj', () => {
  it('generates 24+ consecutive unique tracks with bounded tempo steps and rotation', () => {
    const dj = createDj({ station: 'synthwave-fm', seed: 'marathon-24' })
    const seenSeeds = new Set<string>()
    const seenSheets = new Set<string>()

    let prev = dj.snapshot().current
    seenSeeds.add(prev.seed)
    seenSheets.add(prev.sheet.name)

    for (let i = 0; i < 25; i++) {
      const snap = dj.skipNext()
      const current = snap.current
      expect(seenSeeds.has(current.seed)).toBe(false)
      expect(seenSheets.has(current.sheet.name)).toBe(false)
      seenSeeds.add(current.seed)
      seenSheets.add(current.sheet.name)

      expect(Math.abs(current.tempo - prev.tempo)).toBeLessThanOrEqual(8)
      expect(current.tempoDelta).toBe(current.tempo - prev.tempo)
      expect(current.style).not.toBe(prev.style)
      expect(current.rigId).not.toBe(prev.rigId)
      expect(current.form).not.toBe(prev.form)
      expect(current.camelot).toMatch(/^(?:[1-9]|1[0-2])[AB]$/)
      if (
        (current.transitionStyle === 'riser-drop' ||
          current.transitionStyle === 'bass-swap') &&
        current.arcStep.id !== 'warmup' &&
        current.arcStep.id !== 'cooldown'
      ) {
        const opening = current.sheet.sections[0]
        expect(opening?.layers.drums).toBeDefined()
        if (opening?.role === 'intro' || opening?.name === 'intro') {
          expect(opening.bars).toBeLessThanOrEqual(4)
        }
      }
      prev = current
    }

    expect(seenSeeds.size).toBe(26)
  })

  it('uses a deterministic non-repeating Markov chapter walk and energy-delta transitions', () => {
    const djA = createDj({ station: 'outrun-arcade', seed: 'markov-walk' })
    const djB = createDj({ station: 'outrun-arcade', seed: 'markov-walk' })
    const chaptersA: string[] = [djA.snapshot().current.arcStep.id]
    const chaptersB: string[] = [djB.snapshot().current.arcStep.id]

    let prev = djA.snapshot().current
    for (let i = 0; i < 18; i++) {
      const curr = djA.skipNext().current
      const currB = djB.skipNext().current
      expect(curr.arcStep.id).not.toBe(prev.arcStep.id)
      const delta =
        (curr.arcStep.moods.energy ?? 0.6) - (prev.arcStep.moods.energy ?? 0.6)
      if (delta >= 0.2) {
        expect(curr.transitionStyle).toBe('riser-drop')
      } else if (delta <= -0.2) {
        expect(['ambient-bridge', 'filter-wash']).toContain(
          curr.transitionStyle
        )
      } else if (curr.rigId !== prev.rigId) {
        expect(['filter-wash', 'riser-drop']).toContain(curr.transitionStyle)
      } else {
        expect(['bass-swap', 'filter-wash']).toContain(curr.transitionStyle)
      }
      chaptersA.push(curr.arcStep.id)
      chaptersB.push(currB.arcStep.id)
      prev = curr
    }

    expect(chaptersA).toEqual(chaptersB)
    // Not a rigid modulo-6 cycle.
    const firstSix = chaptersA.slice(0, 6).join(',')
    const nextSix = chaptersA.slice(6, 12).join(',')
    expect(firstSix).not.toBe(nextSix)
  })

  it('cues handoff at barsPerTrack - 4 without flipping current, then commits at switchBar', () => {
    const dj = createDj({
      station: 'nightdrive-radio',
      seed: 'handoff-test',
      barsPerTrack: 32,
    })
    const initial = dj.snapshot()
    expect(initial.current.index).toBe(1)
    expect(initial.next.index).toBe(2)

    expect(dj.onBar(0)).toBe(false)
    expect(dj.onBar(27)).toBe(false)
    expect(dj.snapshot().barsRemaining).toBe(5)

    // Bar 28 cues handoff while keeping Track 1 active during lead-out bars 28..31.
    expect(dj.onBar(28)).toBe(true)
    const cued = dj.snapshot()
    expect(cued.current.index).toBe(1)
    expect(cued.handoffTriggered).toBe(true)
    expect(cued.pendingHandoff?.switchBar).toBe(32)
    expect(cued.pendingHandoff?.target.index).toBe(2)

    // Bar 32 commits Deck B cleanly.
    expect(dj.onBar(32)).toBe(false)
    const after = dj.snapshot()
    expect(after.current.index).toBe(2)
    expect(after.next.index).toBe(3)
    expect(after.handoffTriggered).toBe(false)
    expect(after.pendingHandoff).toBeUndefined()
    expect(after.history[0]?.index).toBe(1)
  })

  it('supports setStation, setBarsPerTrack, and targetMoods', () => {
    const dj = createDj({ station: 'synthwave-fm', seed: 'controls-test' })
    const startMoods = dj.targetMoods()
    expect(startMoods.energy).toBeTypeOf('number')

    const updated = dj.setStation('deep-space')
    expect(updated.stationId).toBe('deep-space')
    expect(DJ_STATIONS['deep-space'].styles).toContain(updated.next.style)
    expect(DJ_STATIONS['deep-space'].rigs).toContain(updated.next.rigId)

    dj.setBarsPerTrack(8)
    expect(dj.snapshot().barsPerTrack).toBe(16)
    dj.setBarsPerTrack(200)
    expect(dj.snapshot().barsPerTrack).toBe(128)
  })

  it('serializes telemetry events cleanly to JSON', () => {
    const dj = createDj({ station: 'tron-grid', seed: 'telemetry-test' })
    const snap = dj.snapshot()
    const event = createTelemetryEvent(snap, {
      kind: 'sounds-good',
      tag: 'smooth-blend',
      note: 'Great transition energy',
      url: 'https://example.invalid/?station=tron-grid',
      liveState: { energy: 0.72, activeRig: snap.current.rigId },
    })

    const roundTrip = JSON.parse(JSON.stringify(event)) as typeof event
    expect(roundTrip.kind).toBe('sounds-good')
    expect(roundTrip.stationId).toBe('tron-grid')
    expect(roundTrip.tag).toBe('smooth-blend')
    expect(roundTrip.current.seed).toBe(snap.current.seed)
    expect(roundTrip.next.relation).toBe(snap.next.relation)
    expect(roundTrip.liveState).toEqual({
      energy: 0.72,
      activeRig: snap.current.rigId,
    })
  })

  it('auto-rotates stations every everyTracks tracks, resets on setStation, and locks when disabled', () => {
    const dj = createDj({
      station: 'synthwave-fm',
      seed: 'drift-test',
      autoRotate: { enabled: true, everyTracks: 3 },
    })
    expect(dj.snapshot().autoRotate).toEqual({
      enabled: true,
      everyTracks: 3,
      tracksRemaining: 2,
    })
    expect(dj.snapshot().stationId).toBe('synthwave-fm')
    expect(dj.snapshot().next.stationId).toBe('synthwave-fm')

    // Track 2: still on synthwave-fm, remaining = 1
    dj.skipNext()
    expect(dj.snapshot().stationId).toBe('synthwave-fm')
    expect(dj.snapshot().autoRotate.tracksRemaining).toBe(1)

    // Track 3: still on synthwave-fm, Deck B queued for a NEW station!
    dj.skipNext()
    expect(dj.snapshot().stationId).toBe('synthwave-fm')
    expect(dj.snapshot().autoRotate.tracksRemaining).toBe(0)
    const driftTarget = dj.snapshot().next.stationId
    expect(driftTarget).not.toBe('synthwave-fm')

    // Track 4: promotes Deck B and switches snapshot.stationId
    dj.skipNext()
    expect(dj.snapshot().stationId).toBe(driftTarget)
    expect(dj.snapshot().autoRotate.tracksRemaining).toBe(2)

    // Manual setStation resets counter and eventually drifts off tron-grid after 3 tracks
    dj.setStation('tron-grid')
    expect(dj.snapshot().stationId).toBe('tron-grid')
    expect(dj.snapshot().autoRotate.tracksRemaining).toBe(2)
    dj.skipNext()
    dj.skipNext()
    expect(dj.snapshot().stationId).toBe('tron-grid')
    expect(dj.snapshot().next.stationId).not.toBe('tron-grid')

    // Disabling autoRotate locks onto the current station indefinitely
    dj.setAutoRotate(false)
    expect(dj.snapshot().autoRotate.enabled).toBe(false)
    expect(dj.snapshot().next.stationId).toBe('tron-grid')
    for (let i = 0; i < 6; i++) {
      expect(dj.skipNext().stationId).toBe('tron-grid')
    }
  })

  it('varies phrase-locked track lengths deterministically when variableTrackLength is true', () => {
    const fixed = createDj({
      station: 'synthwave-fm',
      seed: 'var-len-seed',
      barsPerTrack: 48,
    })
    for (let i = 0; i < 8; i++) {
      expect(fixed.snapshot().barsPerTrack).toBe(48)
      fixed.skipNext()
    }

    const djA = createDj({
      station: 'synthwave-fm',
      seed: 'var-len-seed',
      barsPerTrack: 48,
      variableTrackLength: true,
    })
    const djB = createDj({
      station: 'synthwave-fm',
      seed: 'var-len-seed',
      barsPerTrack: 48,
      variableTrackLength: true,
    })
    const lengthsA: number[] = []
    const lengthsB: number[] = []
    for (let i = 0; i < 12; i++) {
      const lenA = djA.snapshot().barsPerTrack
      const lenB = djB.snapshot().barsPerTrack
      expect([32, 40, 48, 56, 64]).toContain(lenA)
      expect(lenA).toBe(lenB)
      lengthsA.push(lenA)
      lengthsB.push(lenB)
      djA.skipNext()
      djB.skipNext()
    }
    expect(new Set(lengthsA).size).toBeGreaterThanOrEqual(2)
  })
})
