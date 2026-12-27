import { library, sheets } from '@heygrady/tone-song/outrun'
import { describe, expect, it } from 'vite-plus/test'
import {
  auditCatalog,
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
})
