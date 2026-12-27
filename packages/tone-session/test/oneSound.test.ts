/** One bass, all the way from a note to the speakers. */
import type { ClipNote, Midi } from '@heygrady/tone-midi'
import { expect, it } from 'vite-plus/test'
import { biggestStep, dB, onset, peak, rms } from '../../../test/levels.ts'
import { readSession, record, type Session, type Tape } from '../src/index.js'

/** A step takes exactly 0.16 seconds. */
const TEMPO = 93.75
const STEP = 0.16
const NOTES: ClipNote[] = [
  { step: 0, length: 2, note: 33, loudness: 110 },
  { step: 3, length: 1, note: 45, loudness: 80 },
  { step: 4, length: 3, note: 33, loudness: 100 },
  { step: 6, length: 4, note: 40, loudness: 100 },
  { step: 12, length: 2, note: 36, loudness: 120 },
]

/** A bass at -6 dB in a group, and the change that a test makes. */
const bass = (change: (session: Session) => void = () => {}): Session => {
  const { session, errors } = readSession({
    tempo: TEMPO,
    clips: [{ part: 'bass', bars: 1, notes: NOTES }],
    rig: {
      parts: {
        bass: {
          profile: 'rolling-saw',
          channel: { level: -6, group: 'rhythm', sends: { reverb: -12 } },
        },
      },
      groups: { rhythm: {} },
    },
  })
  if (!session) throw new Error(errors.join('\n'))
  change(session)
  return session
}
const loudness = ({ mix }: Tape) => dB(rms(mix.left, 0, 2.5))
/** After the last note, only the reverb is left. */
const reverb = ({ mix }: Tape) => dB(rms(mix.left, 2.7, 3.2))
const quieter = (from: Tape, to: Tape) => loudness(from) - loudness(to)

it('sounds the same from a key and from a clip', async () => {
  const clip = await record(bass())
  const keys = NOTES.flatMap(({ step, length, note, loudness }): Midi[] => [
    { kind: 'on', part: 'bass', at: step * STEP, note, loudness },
    { kind: 'off', part: 'bass', at: (step + length) * STEP, note },
  ]).toSorted((a, b) => a.at - b.at)
  const played = await record(
    bass((session) => {
      // An empty bar, so that both tapes are as long.
      session.clips = [{ part: 'bass', bars: 1, notes: [] }]
    }),
    { keys }
  )
  const difference = clip.mix.left.map(
    (sample, i) => sample - (played.mix.left[i] ?? 0)
  )

  expect(peak(clip.mix.left, 0, 1)).toBeGreaterThan(0.05)
  expect(peak(difference, 0, 5)).toBeLessThan(0.0001)
})

it('makes the same tape twice', async () => {
  const [first, second] = [await record(bass()), await record(bass())]

  expect(reverb(first)).toBeGreaterThan(-80)
  // Not `toEqual`, which compares for minutes when they are different.
  expect(second.mix.left.every((x, i) => x === first.mix.left[i])).toBe(true)
})

it('goes through channel, group, return and master', async () => {
  const before = await record(bass())
  const channel = await record(
    bass(({ rig }) => {
      if (rig.parts.bass) rig.parts.bass.channel.level -= 12
    })
  )
  const group = await record(
    bass(({ rig }) => {
      rig.groups.rhythm = { level: -12 }
    })
  )
  const master = await record(
    bass(({ rig }) => {
      rig.master.level = -12
    })
  )
  const back = await record(
    bass(({ rig }) => {
      rig.returns.reverb.level = -12
    })
  )

  expect(quieter(before, channel)).toBeCloseTo(12, 0)
  expect(quieter(before, group)).toBeGreaterThan(9)
  expect(quieter(before, master)).toBeCloseTo(12, 0)
  expect(quieter(before, back)).toBeLessThan(1)

  expect(reverb(before) - reverb(channel)).toBeCloseTo(12, 0)
  expect(reverb(before) - reverb(group)).toBeCloseTo(0, 0)
  expect(reverb(before) - reverb(master)).toBeCloseTo(12, 0)
  expect(reverb(before) - reverb(back)).toBeCloseTo(12, 0)
})

it('turns the knobs of the instrument', async () => {
  const mellow = await record(
    bass(({ rig }) => {
      if (rig.parts.bass) rig.parts.bass.knobs.tone = 0.1
    })
  )
  const wide = await record(
    bass(({ rig }) => {
      if (rig.parts.bass) rig.parts.bass.knobs.space = 1
    })
  )
  const plain = await record(bass())
  const steepest = ({ parts }: Tape) =>
    biggestStep(parts.bass?.left ?? new Float32Array(), 0, 2.5)
  const sides = ({ parts }: Tape) =>
    parts.bass?.left.map((x, i) => x - (parts.bass?.right[i] ?? 0)) ??
    new Float32Array()

  expect(dB(steepest(plain) / steepest(mellow))).toBeGreaterThan(6)
  expect(peak(sides(plain), 0, 2.5)).toBeLessThan(0.0001)
  expect(peak(sides(wide), 0, 2.5)).toBeGreaterThan(0.05)
})

it('starts at once, and is silent in the end', async () => {
  const { mix, parts, pushed, seconds } = await record(bass())

  expect(seconds).toBeCloseTo(2.56, 5)
  expect(onset(mix.left)).toBeLessThan(0.01)
  expect(peak(parts.bass?.left ?? new Float32Array(), 3, 6)).toBeLessThan(
    0.0001
  )
  expect(peak(mix.left, 5.9, 6.06)).toBeLessThan(0.001)
  // The bass, and the reverb that the channel does not have.
  expect(peak(pushed.left, 0, 1)).toBeGreaterThan(0.05)
})
