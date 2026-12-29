/** Whole songs: the rig, the moods and the parts together. */
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'
import { describe, expect, it } from 'vite-plus/test'
import { biggestStep, dB, rms } from '../../../test/levels.ts'
import {
  readSession,
  record,
  type Session,
  songSession,
  type SoundMoods,
} from '../src/index.js'
import { moodsAt, phrasePhaseAt, turnKnobs } from '../src/mixEngineer.js'
import { outrun, RIGS } from '../src/rigs/index.js'

const { library, sheets } = readFolder(`${LIBRARY_FOLDER}/outrun`)
const [sheet] = sheets
if (!sheet) throw new Error('there is no song to play')

it('has a complete rig that can be read for every style', () => {
  for (const rig of Object.values(RIGS)) {
    const { session, errors } = readSession({ tempo: 100, clips: [], rig })

    expect(errors).toBeUndefined()
    expect(session?.rig).toEqual(rig)
  }
})

it('makes a session of a song that a file could hold', () => {
  const session = songSession(sheet, library, outrun, { bars: 12 })
  const { session: read, errors } = readSession(
    JSON.parse(JSON.stringify(session))
  )

  expect(errors).toBeUndefined()
  expect(read).toEqual(session)
  expect(session.moods?.length).toBe(13)
  expect(session.clips.every(({ bars }) => bars === 12)).toBe(true)
})

describe('the mix engineer', () => {
  const moods = (change: Partial<SoundMoods>): SoundMoods => ({
    energy: 0.5,
    brightness: 0.5,
    space: 0.5,
    ...change,
  })

  it('leaves the rig as it is in the middle, and moves it to both sides', () => {
    expect(turnKnobs(outrun, moods({}))).toEqual(outrun)
    const bright = turnKnobs(outrun, moods({ brightness: 1, space: 0 }))
    expect(bright.parts.lead?.knobs.tone).toBeCloseTo(
      (outrun.parts.lead?.knobs.tone ?? 0) + 0.2
    )
    expect(bright.parts.lead?.channel.sends).toEqual({
      reverb: (outrun.parts.lead?.channel.sends.reverb ?? 0) - 5,
      delay: (outrun.parts.lead?.channel.sends.delay ?? 0) - 5,
    })
    expect(bright.parts.lead?.channel.level).toBe(
      outrun.parts.lead?.channel.level
    )
  })

  it('layers stems vertically by energy and compensates master loudness', () => {
    const calm = turnKnobs(outrun, moods({ energy: 0.1 }))
    const peak = turnKnobs(outrun, moods({ energy: 1 }))

    // Calm withdraws drums while lifting chords and compensating master.
    expect(calm.parts.drums?.channel.level ?? 0).toBeLessThan(
      (outrun.parts.drums?.channel.level ?? 0) - 10
    )
    expect(calm.parts.chords?.channel.level ?? 0).toBeGreaterThan(
      outrun.parts.chords?.channel.level ?? 0
    )
    expect(calm.master.level).toBeGreaterThan(outrun.master.level)

    // High energy brings drums, lead, arp, bass forward and tucks master.
    expect(peak.parts.drums?.channel.level ?? 0).toBeGreaterThan(
      outrun.parts.drums?.channel.level ?? 0
    )
    expect(peak.parts.lead?.channel.level ?? 0).toBeGreaterThan(
      outrun.parts.lead?.channel.level ?? 0
    )
    expect(peak.parts.arp?.channel.level ?? 0).toBeGreaterThan(
      outrun.parts.arp?.channel.level ?? 0
    )
    expect(peak.master.level).toBeLessThan(outrun.master.level)
  })

  it('goes from bar to bar in a straight line, and stays at the last', () => {
    const list = [moods({ energy: 0 }), moods({ energy: 1 })]

    expect(moodsAt(list, 0)?.energy).toBe(0)
    expect(moodsAt(list, 4)?.energy).toBe(0.25)
    expect(moodsAt(list, 16)?.energy).toBe(1)
    expect(moodsAt(list, 99)?.energy).toBe(1)
    expect(moodsAt([], 3)).toBeUndefined()
    expect(moodsAt(undefined, 3)).toBeUndefined()
  })

  it('is heard: a pad opens over four bars, without a click', async () => {
    const pad = (brightness: number[]): Session => ({
      tempo: 120,
      clips: [
        {
          part: 'chords',
          bars: 4,
          notes: [{ step: 0, length: 64, note: 57, loudness: 100 }],
        },
      ],
      rig: { ...outrun, parts: { chords: outrun.parts.chords } },
      moods: brightness.map((value) => moods({ brightness: value })),
    })
    const still = await record(pad([0, 0]))
    const opens = await record(pad([0, 0.25, 0.5, 0.75, 1]))
    const brightness = (samples: Float32Array, from: number) =>
      dB(
        rms(
          samples.map((x, i) => x - (samples[i - 1] ?? 0)),
          from,
          from + 1
        ) / rms(samples, from, from + 1)
      )
    const gain = (from: number) =>
      brightness(opens.mix.left, from) - brightness(still.mix.left, from)

    expect(gain(1)).toBeLessThan(3)
    expect(gain(6.5)).toBeGreaterThan(4)
    expect(gain(6.5)).toBeGreaterThan(gain(3.5))
    // No faster than the pad itself when it is open.
    expect(biggestStep(opens.mix.left, 1, 7.5)).toBeLessThan(0.1)
  }, 20_000)

  it('performs an 8-bar arp filter sweep and phrase-end send throw', () => {
    expect(phrasePhaseAt(0)).toBe(0)
    expect(phrasePhaseAt(64)).toBe(0.5)
    expect(phrasePhaseAt(112)).toBe(0.875)
    expect(phrasePhaseAt(128)).toBe(0)

    const start = turnKnobs(outrun, moods({}), 0)
    const late = turnKnobs(outrun, moods({}), 0.9)

    // Arp filter opens smoothly across the 8-bar phrase.
    expect(start.parts.arp?.knobs.tone).toBeCloseTo(
      outrun.parts.arp?.knobs.tone ?? 0
    )
    expect(late.parts.arp?.knobs.tone ?? 0).toBeGreaterThan(
      (start.parts.arp?.knobs.tone ?? 0) + 0.08
    )

    // Phrase-end bar (>= 0.875) lifts lead & chords sends by +2 dB.
    expect(late.parts.lead?.channel.sends.reverb).toBeCloseTo(
      (outrun.parts.lead?.channel.sends.reverb ?? 0) + 2
    )
    expect(late.parts.lead?.channel.sends.delay).toBeCloseTo(
      (outrun.parts.lead?.channel.sends.delay ?? 0) + 3.5
    )
    expect(late.parts.chords?.channel.sends.reverb).toBeCloseTo(
      (outrun.parts.chords?.channel.sends.reverb ?? 0) + 2
    )
    // Bass sends stay tight (no phrase-end mud throw).
    expect(late.parts.bass?.channel.sends.reverb).toBe(
      outrun.parts.bass?.channel.sends.reverb
    )
  })

  it('supports cue and mixEngineer options for offline/live parity', () => {
    let seenEnergy: number | undefined
    const session = songSession(sheet, library, outrun, {
      bars: 4,
      cue: 'peak',
      mixEngineer: (rig, ctx) => {
        seenEnergy = ctx.moods?.energy
        return {
          ...rig,
          master: { ...rig.master, level: rig.master.level - 2 },
        }
      },
    })

    expect(seenEnergy).toBeGreaterThan(0.9)
    expect(session.rig.master.level).toBe(outrun.master.level - 2)
  })
})
