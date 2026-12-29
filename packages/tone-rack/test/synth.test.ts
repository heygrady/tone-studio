/** Plays the synth on a real Web Audio engine and listens to it. */
import { renderChannels } from '@heygrady/tone-core/nodes'
import { getContext } from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { dB, onset, peak, pitchAt, rms } from '../../../test/levels.ts'
import {
  createDrumMachine,
  createEffects,
  createSynth,
  type Knobs,
  type Profile,
  SYNTHS,
  type SynthProfile,
} from '../src/index.js'

type Key = readonly [from: number, to: number, note: number, loudness?: number]

/** Presses keys at some seconds, and records it in stereo. */
const listen = async (
  profile: Profile,
  keys: readonly Key[],
  knobs: Partial<Knobs> = {}
) => {
  const seconds = Math.max(...keys.map(([, to]) => to)) + 1
  const [left, right] = await renderChannels(seconds, (speakers) => {
    const synth =
      profile.kind === 'synth'
        ? createSynth(profile)
        : profile.kind === 'drums'
          ? createDrumMachine(profile)
          : createEffects(profile)
    synth.output.connect(speakers)
    for (const [knob, value] of Object.entries(knobs)) {
      synth.turn(knob as keyof Knobs, value, 0.001)
    }
    const { transport } = getContext()
    for (const [from, to, note, loudness = 100] of keys) {
      transport.schedule((at) => {
        synth.play({ kind: 'on', part: 'bass', at, note, loudness })
      }, from)
      transport.schedule((at) => {
        synth.play({ kind: 'off', part: 'bass', at, note })
      }, to)
    }
    return () => synth.dispose()
  })
  if (!left || !right) throw new Error('nothing was recorded')
  return { left, right }
}

describe('the keys', () => {
  const steady = { attack: 0.002, decay: 0.01, sustain: 1, release: 0.01 }
  /** One clean wave, so that its pitch is easy to read. */
  const plain: SynthProfile = {
    kind: 'synth',
    description: 'For tests',
    range: [36, 84],
    level: -6,
    oscillator: { type: 'triangle', copies: 1, spread: 0 },
    sub: -100,
    glide: 0.01,
    filter: { ...steady, closed: 2000, octaves: 1, resonance: 0 },
    loudness: steady,
  }
  const [A3, C4, E4] = [57, 60, 64]

  it('sounds on time, for as long as a key is held', async () => {
    const { left } = await listen(plain, [[0.2, 0.7, A3]])

    expect(onset(left)).toBeCloseTo(0.2, 2)
    expect(peak(left, 0.6, 0.7)).toBeGreaterThan(0.1)
    expect(pitchAt(left, 0.5)).toBeCloseTo(220, 0)
    expect(peak(left, 0.8, 1.7)).toBeLessThan(0.001)
  })

  it('plays the newest key, and goes back to one that is still held', async () => {
    const { left } = await listen(plain, [
      [0, 1.2, A3],
      [0.2, 0.8, C4],
      [0.4, 0.6, E4],
    ])

    expect(pitchAt(left, 0.15)).toBeCloseTo(220, 0)
    expect(pitchAt(left, 0.35)).toBeCloseTo(261.6, 0)
    expect(pitchAt(left, 0.55)).toBeCloseTo(329.6, 0)
    expect(pitchAt(left, 0.75)).toBeCloseTo(261.6, 0)
    expect(pitchAt(left, 1.1)).toBeCloseTo(220, 0)
    expect(peak(left, 1.3, 2)).toBeLessThan(0.001)
  })

  it('keeps the pitch when an older key is let go', async () => {
    const { left } = await listen(plain, [
      [0, 0.4, A3],
      [0.2, 0.8, C4],
    ])

    expect(pitchAt(left, 0.7)).toBeCloseTo(261.6, 0)
    expect(peak(left, 0.7, 0.8)).toBeGreaterThan(0.1)
  })

  it('ends a note that two hold when both have let go', async () => {
    const { left } = await listen(plain, [
      [0, 0.4, A3],
      [0.2, 0.8, A3],
    ])

    expect(peak(left, 0.7, 0.8)).toBeGreaterThan(0.1)
    expect(peak(left, 0.9, 1.8)).toBeLessThan(0.001)
  })

  it('handles same-tick overlapping note retriggers without throwing or dropping pitch', async () => {
    const noGlide: SynthProfile = { ...plain, glide: 0 }
    const { left } = await listen(noGlide, [
      [0.1, 0.2, A3],
      [0.1, 0.6, A3],
      [0.2, 0.5, C4],
    ])

    expect(peak(left, 0.35, 0.45)).toBeGreaterThan(0.1)
    expect(pitchAt(left, 0.55)).toBeCloseTo(220, 0)
    expect(peak(left, 0.7, 1.2)).toBeLessThan(0.001)
  })

  it('ends a note that is let go in the moment it starts', async () => {
    const { left } = await listen(plain, [[0.1, 0.1, A3]])

    expect(peak(left, 0.1, 0.2)).toBeGreaterThan(0.01)
    expect(peak(left, 0.3, 1)).toBeLessThan(0.001)
  })

  it('is louder for a harder press', async () => {
    const { left } = await listen(plain, [
      [0, 0.4, A3, 40],
      [0.5, 0.9, A3, 120],
    ])

    expect(dB(rms(left, 0.6, 0.9) / rms(left, 0.1, 0.4))).toBeGreaterThan(6)
  })

  it('leaves out what it cannot play', async () => {
    const { left } = await listen(plain, [
      [0, 0.4, 35],
      [0, 0.4, 85],
    ])

    expect(peak(left, 0, 1)).toBeLessThan(0.0001)
  })
})

/** How much of the sound is in fast movement. */
const brightness = (samples: Float32Array, from: number, to: number) => {
  const moves = samples.map((x, i) => x - (samples[i - 1] ?? 0))
  return dB(rms(moves, from, to) / rms(samples, from, to))
}
/** How loud the difference between left and right is, beside the rest. */
const width = ({ left, right }: { left: Float32Array; right: Float32Array }) =>
  dB(
    rms(
      left.map((x, i) => x - (right[i] ?? 0)),
      0,
      1
    ) / rms(left, 0, 1)
  )

describe.each(Object.entries(SYNTHS))('%s', (name, profile) => {
  const [low, high] = profile.range
  const middle = Math.round((low + high) / 2)
  const note = [[0, 0.5, middle]] as const
  const wholeRange = [
    [0, 0.3, low],
    [0.5, 0.8, middle],
    [1, 1.3, high],
  ] as const

  it('has every note in its range, starts at once and ends', async () => {
    const { left } = await listen(profile, wholeRange)
    const minPeakDb = name === 'pwm-flute' ? -28 : -20

    for (const [from, to] of wholeRange) {
      expect(dB(peak(left, from, to))).toBeGreaterThan(minPeakDb)
      expect(onset(left.subarray(from * 44_100))).toBeLessThan(0.01)
    }
    expect(dB(peak(left, 2, 2.3))).toBeLessThan(-70)
  })

  it('gets brighter with tone', async () => {
    const dark = await listen(profile, note, { tone: 0.2 })
    const bright = await listen(profile, note, { tone: 0.8 })

    expect(
      brightness(bright.left, 0, 0.5) - brightness(dark.left, 0, 0.5)
    ).toBeGreaterThan(3)
  })

  it('gets longer with decay', async () => {
    const short = await listen(profile, note, { decay: 0.1 })
    const long = await listen(profile, note, { decay: 0.9 })

    expect(
      dB(rms(long.left, 0.55, 0.75) / rms(short.left, 0.55, 0.75))
    ).toBeGreaterThan(10)
  })

  it('gets rougher with color, and not louder', async () => {
    const clean = await listen(profile, note)
    const rough = await listen(profile, note, { color: 1 })
    const flatness = ({ left }: typeof clean) =>
      dB(peak(left, 0, 0.5) / rms(left, 0, 0.5))

    // A short sound has high peaks anyway, so there is less to flatten.
    expect(flatness(clean) - flatness(rough)).toBeGreaterThan(2)
    expect(
      Math.abs(dB(rms(rough.left, 0, 0.5) / rms(clean.left, 0, 0.5)))
    ).toBeLessThan(3)
  })

  it('gets wider with space', async () => {
    expect(width(await listen(profile, note))).toBeLessThan(-80)
    expect(width(await listen(profile, note, { space: 1 }))).toBeGreaterThan(
      -15
    )
  })
})

describe('delayed vibrato', () => {
  it('stays steady on attack and blooms pitch modulation after delay', async () => {
    const steady = { attack: 0.002, decay: 0.01, sustain: 1, release: 0.01 }
    const withVibrato: SynthProfile = {
      kind: 'synth',
      description: 'Delayed vibrato test',
      range: [36, 84],
      level: -6,
      oscillator: { type: 'sine', copies: 1, spread: 0 },
      vibrato: { rate: 6, depth: 40, delay: 0.25 },
      filter: { ...steady, closed: 4000, octaves: 1, resonance: 0 },
      loudness: steady,
    }
    const { left } = await listen(withVibrato, [[0, 1.0, 69]])
    const samplePitches = (times: readonly number[]) =>
      times.map((t) => pitchAt(left, t))
    const spread = (values: readonly number[]) =>
      Math.max(...values) - Math.min(...values)

    // Clean, steady 440 Hz during attack before delay (0.04..0.18s).
    const earlySpread = spread(samplePitches([0.04, 0.08, 0.12, 0.16, 0.2]))
    expect(earlySpread).toBeLessThan(2)

    // Audible pitch modulation after delay + ramp (0.55..0.90s).
    const lateSpread = spread(
      samplePitches([0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9])
    )
    expect(lateSpread).toBeGreaterThan(8)
  })
})

describe('unity-compensated space blend', () => {
  it('widens chorus and ensemble synths from space 0 -> 1 with <= 1.5 dB loudness drift', async () => {
    for (const name of ['juno-poly', 'cinema-strings', 'neon-lead'] as const) {
      const profile = SYNTHS[name]
      const dry = await listen(profile, [[0, 0.8, 60]], { space: 0 })
      const wet = await listen(profile, [[0, 0.8, 60]], { space: 1 })
      const dryRms = Math.sqrt(
        (rms(dry.left, 0.1, 0.7) ** 2 + rms(dry.right, 0.1, 0.7) ** 2) * 0.5
      )
      const wetRms = Math.sqrt(
        (rms(wet.left, 0.1, 0.7) ** 2 + rms(wet.right, 0.1, 0.7) ** 2) * 0.5
      )
      const driftDb = Math.abs(dB(wetRms / dryRms))
      expect(
        driftDb,
        `${name} space drift ${driftDb.toFixed(2)} dB`
      ).toBeLessThanOrEqual(1.5)
    }
  })

  it('applies pitchEnv attack transient in Web Audio createVoice for brass/lead parity', async () => {
    const steady = { attack: 0.002, decay: 0.01, sustain: 1, release: 0.01 }
    const withPitchEnv: SynthProfile = {
      kind: 'synth',
      description: 'Pitch envelope test',
      range: [36, 84],
      level: -6,
      oscillator: { type: 'sine', copies: 1, spread: 0 },
      pitchEnv: { amount: 4, decay: 0.06 },
      filter: { ...steady, closed: 4000, octaves: 1, resonance: 0 },
      loudness: steady,
    }
    const { left } = await listen(withPitchEnv, [[0, 0.4, 69]])
    expect(pitchAt(left, 0.015)).toBeGreaterThan(465)
    expect(pitchAt(left, 0.25)).toBeCloseTo(440, 0)
  })
})
