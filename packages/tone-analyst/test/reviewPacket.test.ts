import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'
import {
  analyzeBarTimeline,
  formatReviewPacketMarkdown,
  loadTelemetryEntry,
  REVIEW_ANSWER_SCHEMA,
  REVIEW_ISSUE_KINDS,
  type ReviewPacket,
} from '../src/reviewPacket.js'

const SAMPLE_RATE = 44_100
const TEMPO = 120 // exactly 2.0s per bar

function makeTone(
  seconds: number,
  amplitude = 0.25
): {
  left: Float32Array
  right: Float32Array
} {
  const length = Math.round(SAMPLE_RATE * seconds)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const sample = amplitude * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE)
    left[i] = sample
    right[i] = sample
  }
  return { left, right }
}

describe('reviewPacket', () => {
  it('detects per-bar RMS, silence gaps (>= 1.5s), and NaN samples accurately', () => {
    // 4 bars at 120 BPM = 8.0s (2.0s per bar)
    const sound = makeTone(8, 0.25)
    // Zero out bar 1 and bar 2 (4.0s silence gap >= 1.5s)
    const b1Start = 2 * SAMPLE_RATE
    const b2End = 6 * SAMPLE_RATE
    sound.left.fill(0, b1Start, b2End)
    sound.right.fill(0, b1Start, b2End)
    // Inject NaN into bar 3
    sound.left[6 * SAMPLE_RATE + 10] = Number.NaN
    sound.right[6 * SAMPLE_RATE + 11] = Number.POSITIVE_INFINITY

    const result = analyzeBarTimeline(sound, SAMPLE_RATE, TEMPO, 4, [
      {
        bar: 0,
        sheet: 'test-1',
        section: 'intro',
        sectionRole: 'intro',
        barInSection: 0,
        sectionBars: 4,
        chord: 'Am',
        patterns: { chords: 'swell-1' },
      },
    ])

    expect(result.barTimeline).toHaveLength(4)
    expect(result.barTimeline[0]?.isSilent).toBe(false)
    expect(result.barTimeline[0]?.section).toBe('intro')
    expect(result.barTimeline[0]?.chord).toBe('Am')
    expect(result.barTimeline[0]?.patterns).toEqual({ chords: 'swell-1' })

    expect(result.barTimeline[1]?.isSilent).toBe(true)
    expect(result.barTimeline[2]?.isSilent).toBe(true)
    expect(result.silenceGaps).toEqual([
      { fromBar: 1, toBar: 3, startSec: 2, endSec: 6, durationSec: 4 },
    ])

    expect(result.barTimeline[3]?.hasNan).toBe(true)
    expect(result.nanCount).toBe(2)
  })

  it('formats raw non-circular Markdown without leaking verdicts', () => {
    const packet: ReviewPacket = {
      schemaVersion: '1',
      metadata: {
        name: 'demo-packet',
        sheet: 'nightdrive-1',
        style: 'nightdrive',
        rig: 'nightdrive',
        key: 'A minor',
        tempo: 100,
        seed: 's-1',
        bars: 2,
        production: 'studio',
        sampleRate: SAMPLE_RATE,
        durationSec: 4.8,
      },
      measures: {
        mix: {
          loudness: -15.4,
          loudest: -13.1,
          peak: -1.4,
          low: -5.2,
          middle: -3.1,
          high: -11.4,
          width: 24,
          lean: 0,
        },
        peakDbTp: -1.2,
        pushed: 0,
        parts: {
          bass: {
            loudness: -20.1,
            loudest: -18.5,
            peak: -6.2,
            low: -1.1,
            middle: -10.5,
            high: -28.0,
            width: 0,
            lean: 0,
          },
        },
      },
      barTimeline: [
        {
          bar: 0,
          startSec: 0,
          endSec: 2.4,
          rmsDb: -16.2,
          peakDbTp: -1.4,
          isSilent: false,
          hasNan: false,
          section: 'intro',
          sectionRole: 'intro',
          chord: 'Am',
          patterns: { bass: 'drone-1' },
        },
      ],
      silenceGaps: [],
      nanCount: 0,
    }

    const md = formatReviewPacketMarkdown(packet)
    expect(md).toContain('# Review Packet: demo-packet')
    expect(md).toContain('nightdrive-1')
    expect(md).toContain('bass:drone-1')
    expect(md).toContain('Am')
    // Non-circularity: no PASS / WARN / FAIL verdicts inside packet.
    expect(md).not.toMatch(/\b(PASS|WARN|FAIL)\b/)
  })

  it('defines a strict answer-schema.json covering all issue kinds and diagnostics', () => {
    expect(REVIEW_ANSWER_SCHEMA.required).toEqual([
      'description',
      'issues',
      'verdict',
      'sure',
      'diagnostics',
    ])
    expect(
      REVIEW_ANSWER_SCHEMA.properties.issues.items.properties.kind.enum
    ).toEqual([...REVIEW_ISSUE_KINDS])
    expect(REVIEW_ANSWER_SCHEMA.properties.diagnostics.required).toEqual([
      'honestFit',
      'tediousFormat',
      'handlerCouldDo',
      'formatImprovements',
      'shadowDomain',
    ])
  })

  it('loads a telemetry JSONL entry safely for reproduction', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'tone-telemetry-'))
    try {
      const path = join(dir, 'dj-telemetry.jsonl')
      const entry = {
        kind: 'sounds-bad',
        tags: ['dropout', 'bass'],
        note: 'cut out near bar 8',
        bar: 8,
        current: {
          style: 'grid',
          rigId: 'tron',
          seed: 'dj-42',
          sheet: { name: 'circuit-1' },
        },
      }
      await writeFile(path, `${JSON.stringify(entry)}\n`, 'utf8')
      const loaded = await loadTelemetryEntry(path, -1)
      expect(loaded.sheet).toBe('circuit-1')
      expect(loaded.style).toBe('grid')
      expect(loaded.rig).toBe('tron')
      expect(loaded.seed).toBe('dj-42')
      expect(loaded.report.tags).toEqual(['dropout', 'bass'])
      expect(loaded.report.note).toBe('cut out near bar 8')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
