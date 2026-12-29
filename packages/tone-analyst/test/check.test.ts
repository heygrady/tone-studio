/** Gives the analyst a good piece, and the same piece with one fault. */
import '../src/webAudio.js'
import { readSession, type Session } from '@heygrady/tone-session'
import { beforeAll, describe, expect, it } from 'vite-plus/test'
import {
  check,
  findErrors,
  findObservations,
  listen,
  type Listening,
} from '../src/index.js'

/** A bar of bass, and what a test changes about it. */
const piece = (change: (session: Session) => void = () => {}): Session => {
  const { session, errors } = readSession({
    tempo: 120,
    clips: [
      {
        part: 'bass',
        bars: 1,
        notes: [
          { step: 0, length: 3, note: 33, loudness: 100 },
          { step: 8, length: 4, note: 40, loudness: 100 },
        ],
      },
    ],
    rig: {
      parts: {
        bass: { profile: 'rolling-saw', channel: { sends: { reverb: -20 } } },
      },
      returns: { reverb: { decay: 0.5 } },
    },
  })
  if (!session) throw new Error(errors.join('\n'))
  change(session)
  return session
}
const bass = ({ rig }: Session) => {
  if (!rig.parts.bass) throw new Error('there is no bass')
  return rig.parts.bass
}
const notes = ({ clips }: Session) => clips[0]?.notes ?? []

it('has nothing to say about a good piece', async () => {
  const good = await listen(piece())

  expect(findErrors(good)).toEqual([])
  expect(findObservations(good)).toEqual([])
})

describe('errors', () => {
  it.each<[string, (session: Session) => void, string[]]>([
    [
      'a note that its instrument cannot play',
      (session) => {
        notes(session).push({ step: 4, length: 1, note: 62, loudness: 90 })
      },
      [
        'clips.0.notes.2.note is 62 (D4). rolling-saw plays 24 to 60 (C1 to C4).',
      ],
    ],
    [
      'a note after the end of its clip',
      (session) => {
        notes(session).push({ step: 16, length: 1, note: 33, loudness: 90 })
      },
      [
        'clips.0.notes.2.step is 16, after the end of its clip. 1 bar has the steps 0 to 15.',
      ],
    ],
    [
      'bars that do not add up',
      (session) => {
        session.rig.parts.lead = structuredClone(bass(session))
        session.clips.push({ part: 'lead', bars: 2, notes: [] })
      },
      [
        'The parts are not of the same length: bass has 1 bar, lead has 2 bars.',
      ],
    ],
    [
      'notes without an instrument',
      (session) => {
        session.clips.push({
          part: 'lead',
          bars: 1,
          notes: [{ step: 0, length: 1, note: 60, loudness: 90 }],
        })
      },
      ['lead has notes, and rig.parts.lead is missing.'],
    ],
    [
      'a group that is not there',
      (session) => {
        bass(session).channel.group = 'rhythm'
      },
      [
        'rig.parts.bass.channel.group is "rhythm", and rig.groups has no such group.',
      ],
    ],
    [
      'a layer referencing a missing group',
      (session) => {
        session.rig.layers = {
          sub: {
            profile: 'rolling-saw',
            role: 'bass',
            transpose: 0,
            channel: {
              level: 0,
              pan: 0,
              mute: false,
              duck: 0,
              group: 'missing',
              sends: {},
            },
            knobs: { tone: 0.5, decay: 0.5, color: 0.5, space: 0.5 },
          },
        }
      },
      [
        'rig.layers.sub.channel.group is "missing", and rig.groups has no such group.',
      ],
    ],
    [
      'a part that nobody hears',
      (session) => {
        bass(session).channel.level = -60
      },
      ['bass has notes and cannot be heard.'],
    ],
    [
      'a mix that clips',
      (session) => {
        session.rig.master.level = 12
      },
      [expect.stringMatching(/^The mix clips\. It is \d+(\.\d)? dB too loud/)],
    ],
  ])('finds %s', async (_, change, errors) => {
    expect(findErrors(await listen(piece(change)))).toEqual(errors)
  })

  it('finds a sound that never ends', async () => {
    const good = await listen(piece())
    const { left } = good.tape.mix
    const hanging: Listening = {
      ...good,
      tape: {
        ...good.tape,
        mix: { ...good.tape.mix, left: left.map((x) => x + 0.01) },
      },
    }

    expect(findErrors(hanging)).toEqual([
      'Something still sounds 1.5 seconds after the last bar.',
    ])
  })
})

/** With this master level, the peaks are between the ceiling and clipping. */
const PEAKS_AT_THE_CEILING = 5

describe('observations', () => {
  it.each<[string, (session: Session) => void, RegExp]>([
    [
      'two notes at once for an instrument that plays one',
      (session) => {
        notes(session).push({ step: 8, length: 1, note: 45, loudness: 90 })
      },
      /^clips\.0 \(bass\) starts more than one note on step 8\. rolling-saw plays one note at a time/,
    ],
    [
      'a muted part',
      (session) => {
        bass(session).channel.mute = true
      },
      /^bass is muted\.$/,
    ],
    [
      'peaks that reach the ceiling',
      (session) => {
        session.rig.master.level = PEAKS_AT_THE_CEILING
      },
      /^The loudest peaks are 0\.\d dB over the ceiling/,
    ],
    [
      'a mix that leans',
      (session) => {
        bass(session).channel.pan = 0.6
        bass(session).channel.level = -6
      },
      /^The mix leans to the right, by \d/,
    ],
  ])('mentions %s, without an error', async (_, change, message) => {
    const heard = await listen(piece(change))

    expect(findErrors(heard)).toEqual([])
    expect(findObservations(heard)).toEqual([expect.stringMatching(message)])
  })
})

describe('the report', () => {
  let first: Awaited<ReturnType<typeof check>>
  beforeAll(async () => {
    first = await check('one-bar', piece())
  })

  it('is the same for the same piece, with all its files', async () => {
    const second = await check('one-bar', piece())

    expect([...first.files.keys()]).toEqual([
      'report.md',
      'numbers.json',
      'score.png',
      'spectrum.png',
      'mix.wav',
      'bass.wav',
    ])
    for (const [name, content] of first.files) {
      const again = second.files.get(name) ?? ''
      expect([name, Buffer.from(content).equals(Buffer.from(again))]).toEqual([
        name,
        true,
      ])
    }
  })

  it('says what changed since the version before', async () => {
    const [score, spectrum] = ['score.png', 'spectrum.png'].map((name) =>
      Buffer.from(first.files.get(name) ?? '')
    )
    if (!score || !spectrum) throw new Error('there are no pictures')
    const { files, numbers } = await check(
      'one-bar',
      piece((session) => {
        bass(session).channel.level = -6
      }),
      () => ({ numbers: first.numbers, score, spectrum })
    )

    expect(numbers.bass?.loudness).toBeCloseTo(
      (first.numbers.bass?.loudness ?? 0) - 6,
      0
    )
    expect(files.get('report.md')).toMatch(/\| bass \| -\d+\.\d \(-6\.\d\) \|/)
    expect(files.has('before-after.png')).toBe(true)
  })

  it('puts errors first, and only those of a file that it cannot read', async () => {
    const wrong = await check('one-bar', { ...piece(), tempo: 'fast' })

    expect([...wrong.files.keys()]).toEqual(['report.md'])
    expect(wrong.files.get('report.md')).toContain(
      '## Errors\n\n- tempo has to be number, and is "fast"'
    )
  })
})
