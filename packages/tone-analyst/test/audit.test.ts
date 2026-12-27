import { library, sheets } from '@heygrady/tone-song/outrun'
import { describe, expect, it } from 'vite-plus/test'
import {
  auditCatalog,
  checkDnaSpread,
  computeDynamicArc,
  computeInterlockMetrics,
  computeLeadRestRatio,
  evaluateSheet,
  formatScorecard,
  SYNTHWAVE_TARGETS,
} from '../src/audit.js'
import type { Listening } from '../src/faults.js'
import type { Measures } from '../src/measure.js'

function measures(overrides: Partial<Measures> = {}): Measures {
  return {
    loudness: -16.0,
    loudest: -12.0,
    peak: -2.0,
    low: -5.0,
    middle: -3.0,
    high: -10.0,
    width: 28,
    lean: 0,
    ...overrides,
  }
}

describe('tone-analyst audit', () => {
  it('passes a balanced synthwave sheet with zero masking or errors', () => {
    const result = evaluateSheet('balanced', {
      mix: measures(),
      pushed: -1.5,
      parts: {
        bass: measures({ low: -1.5 }),
        drums: measures({ low: -2.0 }),
        chords: measures({ low: -14.0 }),
        arp: measures({ low: -18.0 }),
      },
    })
    expect(result.status).toBe('PASS')
    expect(result.masking).toHaveLength(0)
    expect(result.recommendations).toHaveLength(0)
  })

  it('flags low-end masking on non-bass stems while ignoring bass and drums', () => {
    const result = evaluateSheet('muddy', {
      mix: measures({ low: -0.5 }),
      pushed: -1.2,
      parts: {
        bass: measures({ low: -1.0 }),
        drums: measures({ low: -2.0 }),
        chords: measures({ low: -3.5 }),
        lead: measures({ low: -4.2 }),
      },
    })
    expect(result.status).toBe('WARN')
    expect(result.masking.map((m) => m.part)).toEqual(['chords', 'lead'])
    expect(
      result.recommendations.some((r) => r.includes("high-pass 'chords'"))
    ).toBe(true)
  })

  it('fails clipping, pushed peaks, narrow stereo, and errors', () => {
    const result = evaluateSheet('broken', {
      mix: measures({ peak: 0.4, width: 4 }),
      pushed: 2.1,
      parts: {},
      errors: ['Clipping detected'],
    })
    expect(result.status).toBe('FAIL')
    expect(result.checks.find((c) => c.metric === 'peak')?.status).toBe('FAIL')
    expect(result.checks.find((c) => c.metric === 'width')?.status).toBe('FAIL')
    expect(result.checks.find((c) => c.metric === 'errors')?.status).toBe(
      'FAIL'
    )
  })

  it('computes catalog LUFS spread and formats a markdown scorecard', async () => {
    const [first, second] = sheets
    if (first === undefined || second === undefined) {
      throw new Error('Expected at least two sheets')
    }
    const stub = (loudness: number) =>
      ({
        session: { clips: [], rig: { parts: {} } },
        tape: {
          mix: { left: new Float32Array(), right: new Float32Array() },
          sampleRate: 48000,
          parts: {},
        },
        mix: measures({ loudness, loudest: loudness + 4 }),
        pushed: -1.5,
        parts: { bass: measures({ low: -2 }) },
      }) as unknown as Listening

    const audit = await auditCatalog([first, second], library, {} as never, {
      rigName: 'test-rig',
      bars: 8,
      targets: SYNTHWAVE_TARGETS,
      listenFn: async (sheet) => stub(sheet === first ? -23.0 : -15.5),
    })

    expect(audit.lufsSpread).toBe(7.5)
    expect(audit.spreadStatus).toBe('WARN')
    const md = formatScorecard(audit)
    expect(md).toContain('# Studio Audit Scorecard (test-rig, 8 bars)')
    expect(md).toContain(first.name)
    expect(md).toContain('Catalog LUFS spread is 7.5 dB')
  })

  it('computes melodic rest ratio and warns on wall-of-notes or sparse leads', () => {
    expect(
      computeLeadRestRatio([
        {
          part: 'lead',
          bars: 1,
          notes: [{ note: 69, step: 0, length: 16, loudness: 0.8 }],
        },
      ])
    ).toBe(0)
    expect(
      computeLeadRestRatio([
        {
          part: 'lead',
          bars: 1,
          notes: [{ note: 69, step: 0, length: 8, loudness: 0.8 }],
        },
      ])
    ).toBe(0.5)
    expect(
      computeLeadRestRatio([
        {
          part: 'bass',
          bars: 1,
          notes: [{ note: 45, step: 0, length: 16, loudness: 0.8 }],
        },
      ])
    ).toBeUndefined()

    const wall = evaluateSheet('wall', {
      mix: measures(),
      pushed: -1.5,
      parts: {},
      leadRestRatio: 0.05,
    })
    expect(wall.checks.find((c) => c.metric === 'leadRest')?.status).toBe(
      'WARN'
    )
    expect(wall.recommendations.some((r) => r.includes('too few rests'))).toBe(
      true
    )
  })

  it('measures dynamic arc and warns on flat brickwalled mixes', () => {
    const sampleRate = 48000
    const seconds = 4
    const left = new Float32Array(sampleRate * seconds)
    const right = new Float32Array(sampleRate * seconds)
    for (let i = 0; i < left.length; i++) {
      const amp = i < left.length / 2 ? 0.08 : 0.4
      const v = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * amp
      left[i] = v
      right[i] = v
    }
    expect(computeDynamicArc({ left, right }, sampleRate)).toBeGreaterThan(10)

    const flat = evaluateSheet('flat', {
      mix: measures(),
      pushed: -1.5,
      parts: {},
      dynamicArcDb: 0.6,
    })
    expect(flat.checks.find((c) => c.metric === 'dynamicArc')?.status).toBe(
      'WARN'
    )
    expect(
      flat.recommendations.some((r) => r.includes('dynamic arc is flat'))
    ).toBe(true)
  })

  it('computes interlocking metrics (hocket, voicing clearance, kick-bass lock)', () => {
    const clean = computeInterlockMetrics([
      {
        part: 'drums',
        bars: 1,
        notes: [
          { note: 36, step: 0, length: 1, loudness: 100 },
          { note: 36, step: 8, length: 1, loudness: 100 },
        ],
      },
      {
        part: 'bass',
        bars: 1,
        notes: [
          { note: 45, step: 0, length: 2, loudness: 90 },
          { note: 45, step: 2, length: 2, loudness: 80 },
          { note: 45, step: 8, length: 2, loudness: 90 },
        ],
      },
      {
        part: 'chords',
        bars: 1,
        notes: [{ note: 60, step: 0, length: 16, loudness: 70 }],
      },
      {
        part: 'arp',
        bars: 1,
        notes: [
          { note: 64, step: 2, length: 1, loudness: 70 },
          { note: 67, step: 6, length: 1, loudness: 70 },
        ],
      },
      {
        part: 'lead',
        bars: 1,
        notes: [
          { note: 72, step: 0, length: 4, loudness: 100 },
          { note: 76, step: 4, length: 4, loudness: 100 },
        ],
      },
    ])
    expect(clean.leadArpCollisionRatio).toBe(0)
    expect(clean.melodyChordClearance).toBe(12)
    expect(clean.kickBassLockRatio).toBe(1)

    const crowded = computeInterlockMetrics([
      {
        part: 'chords',
        bars: 1,
        notes: [{ note: 74, step: 0, length: 8, loudness: 80 }],
      },
      {
        part: 'arp',
        bars: 1,
        notes: [{ note: 69, step: 0, length: 1, loudness: 80 }],
      },
      {
        part: 'lead',
        bars: 1,
        notes: [{ note: 72, step: 0, length: 4, loudness: 100 }],
      },
    ])
    expect(crowded.leadArpCollisionRatio).toBe(1)
    expect(crowded.melodyChordClearance).toBe(-2)

    const warned = evaluateSheet('crowded', {
      mix: measures(),
      pushed: -1.5,
      parts: {},
      interlock: crowded,
    })
    expect(warned.checks.find((c) => c.metric === 'voicing')?.status).toBe(
      'WARN'
    )
    expect(
      warned.recommendations.some((r) => r.includes('chords rise above'))
    ).toBe(true)
  })

  it('gates Timbral DNA loudness spread within maxSpreadDb', () => {
    expect(checkDnaSpread([-17.2, -16.5, -18.0])).toEqual({
      spread: 1.5,
      ok: true,
    })
    expect(checkDnaSpread([-19.5, -15.8])).toEqual({
      spread: 3.7,
      ok: false,
    })
    expect(checkDnaSpread([-17.0])).toEqual({ spread: 0, ok: true })
  })

  it('warns when chords outweigh bass beyond chordsOverBassMaxDb and shows new scorecard columns', () => {
    const imbalanced = evaluateSheet('muddy-chords', {
      mix: measures(),
      truePeakDb: -0.5,
      pushed: -1.5,
      parts: {
        bass: measures({ loudness: -22 }),
        chords: measures({ loudness: -18 }),
      },
      leadRestRatio: 0.4,
      dynamicArcDb: 3.2,
      interlock: {
        leadArpCollisionRatio: 0.1,
        melodyChordClearance: 6,
        kickBassLockRatio: 0.9,
      },
    })

    const balanceCheck = imbalanced.checks.find(
      (c) => c.metric === 'bassVsChords'
    )
    expect(balanceCheck?.status).toBe('WARN')
    expect(imbalanced.bassVsChordsDb).toBeCloseTo(4.0, 1)

    const peakCheck = imbalanced.checks.find((c) => c.metric === 'peak')
    expect(peakCheck?.value).toContain('-0.5 dB')

    const md = formatScorecard({
      rigName: 'test-rig',
      bars: 8,
      targets: SYNTHWAVE_TARGETS,
      status: 'WARN',
      lufsMin: -16,
      lufsMax: -16,
      lufsSpread: 0,
      spreadStatus: 'PASS',
      sheets: [imbalanced],
      recommendations: [],
    })
    expect(md).toContain('Rest')
    expect(md).toContain('Arc')
    expect(md).toContain('Clearance')
  })
})
