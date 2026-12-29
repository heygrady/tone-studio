/** Plays the drum machine on a real Web Audio engine and listens to it. */
import { renderChannels } from '@heygrady/tone-core/nodes'
import { DRUM_NOTES, DRUM_VOICES, type DrumVoice } from '@heygrady/tone-midi'
import { getContext } from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { biggestStep, dB, onset, peak, rms } from '../../../test/levels.ts'
import {
  createDrumMachine,
  DRUM_MACHINES,
  type DrumInstrument,
  type DrumProfile,
  type Knobs,
} from '../src/index.js'

type Hit = readonly [at: number, drum: DrumVoice, loudness?: number]

/** Hits drums at some seconds, and records 3 seconds in stereo. */
const listen = async (
  profile: DrumProfile,
  hits: readonly Hit[],
  knobs: Partial<Knobs> = {},
  output: (machine: DrumInstrument) => DrumInstrument['output'] = (machine) =>
    machine.output
) => {
  const [left, right] = await renderChannels(3, (speakers) => {
    const machine = createDrumMachine(profile)
    output(machine).connect(speakers)
    for (const [knob, value] of Object.entries(knobs)) {
      machine.turn(knob as keyof Knobs, value, 0.001)
    }
    for (const [time, drum, loudness = 110] of hits) {
      const note = DRUM_NOTES[drum]
      getContext().transport.schedule((at) => {
        machine.play({ kind: 'on', part: 'drums', at, note, loudness })
        machine.play({ kind: 'off', part: 'drums', at: at + 0.01, note })
      }, time)
    }
    return () => machine.dispose()
  })
  if (!left || !right) throw new Error('nothing was recorded')
  return { left, right }
}

describe.each(Object.entries(DRUM_MACHINES))('%s', (_name, profile) => {
  describe.each(DRUM_VOICES)('%s', (drum) => {
    it('is heard at once, and fades away without a click', async () => {
      const { left } = await listen(profile, [[0.2, drum]])

      expect(dB(peak(left, 0.2, 0.4))).toBeGreaterThan(-32)
      expect(onset(left)).toBeCloseTo(0.2, 1)
      expect(dB(peak(left, 2.95, 3))).toBeLessThan(-40)
    })
  })

  it('hits harder when it is played louder', async () => {
    const { left } = await listen(profile, [
      [0, 'snare', 50],
      [1, 'snare', 110],
    ])

    expect(dB(peak(left, 1, 1.5) / peak(left, 0, 0.5))).toBeGreaterThan(6)
  })

  it('cuts an open hat off with a closed one', async () => {
    const rings = await listen(profile, [[0, 'open']])
    const cut = await listen(profile, [
      [0, 'open'],
      [0.1, 'hat', 1],
    ])

    expect(dB(rms(rings.left, 0.15, 0.3))).toBeGreaterThan(-50)
    expect(dB(rms(cut.left, 0.15, 0.3))).toBeLessThan(-80)
  })

  it('turns its knobs', async () => {
    const beat: Hit[] = [
      [0, 'snare'],
      [0.5, 'tomhi'],
    ]
    const plain = await listen(profile, beat)
    const steep = ({ left }: typeof plain) =>
      dB(biggestStep(left, 0, 0.3) / rms(left, 0, 0.3))
    const bright = await listen(profile, beat, { tone: 1 })
    const dark = await listen(profile, beat, { tone: 0 })
    expect(steep(bright) - steep(dark)).toBeGreaterThan(4)

    const long = await listen(profile, beat, { decay: 1 })
    expect(
      dB(rms(long.left, 0.3, 0.45) / rms(plain.left, 0.3, 0.45))
    ).toBeGreaterThan(10)

    const wide = await listen(profile, beat, { space: 1 })
    const lean = ({ left, right }: typeof plain, from: number, to: number) =>
      dB(rms(left, from, to) / rms(right, from, to))
    expect(lean(plain, 0.5, 0.8)).toBeCloseTo(0, 3)
    expect(lean(wide, 0.5, 0.8)).toBeGreaterThan(3)
    expect(lean(wide, 0, 0.3)).toBeCloseTo(0, 1)
  })

  it('has an output that goes up and down with the kick, and only then', async () => {
    const { left } = await listen(
      profile,
      [
        [0.5, 'snare'],
        [1, 'kick'],
      ],
      {},
      ({ trigger }) => trigger
    )

    expect(peak(left, 0, 0.99)).toBeLessThan(0.001)
    expect(peak(left, 1, 1.05)).toBeGreaterThan(0.9)
    expect(left[Math.round(1.25 * 44_100)]).toBeLessThan(0.3)
    expect(peak(left, 2, 3)).toBeLessThan(0.001)
  })

  it('stages toms L -> C -> R with kick and snare centered', async () => {
    const leanOf = async (drum: DrumVoice) => {
      const { left, right } = await listen(profile, [[0, drum]], { space: 1 })
      return dB(rms(left, 0, 0.25) / rms(right, 0, 0.25))
    }

    expect(await leanOf('tomhi')).toBeGreaterThan(4)
    expect(await leanOf('tommid')).toBeCloseTo(0, 1)
    expect(await leanOf('tomlo')).toBeLessThan(-4)
    expect(await leanOf('kick')).toBeCloseTo(0, 1)
    expect(await leanOf('snare')).toBeCloseTo(0, 1)
  })

  it('applies deterministic round-robin micro-variation to hi-hats', async () => {
    const hits: Hit[] = [
      [0, 'hat'],
      [0.3, 'hat'],
    ]
    const first = await listen(profile, hits)
    const second = await listen(profile, hits)

    // Deterministic across runs.
    expect(first.left.every((sample, i) => sample === second.left[i])).toBe(
      true
    )
    // Consecutive hat hits vary subtly instead of cloning identically.
    const hit1 = first.left.subarray(0, 4410)
    const hit2 = first.left.subarray(
      Math.round(0.3 * 44_100),
      Math.round(0.3 * 44_100) + 4410
    )
    const diff = hit1.reduce(
      (max, s, i) => Math.max(max, Math.abs(s - (hit2[i] ?? 0))),
      0
    )
    expect(diff).toBeGreaterThan(0.001)
  })

  it('applies deterministic round-robin variation to snare, shaker, and toms', async () => {
    for (const voice of ['snare', 'shaker', 'tomhi'] as const) {
      const { left } = await listen(profile, [
        [0, voice],
        [0.4, voice],
      ])
      const hit1 = left.subarray(0, 4410)
      const hit2 = left.subarray(
        Math.round(0.4 * 44_100),
        Math.round(0.4 * 44_100) + 4410
      )
      const diff = hit1.reduce(
        (max, s, i) => Math.max(max, Math.abs(s - (hit2[i] ?? 0))),
        0
      )
      expect(diff).toBeGreaterThan(0.001)
    }
  })

  it('shapes soft ghost snare darker and tighter than hard backbeat', async () => {
    const soft = await listen(profile, [[0, 'snare', 50]])
    const hard = await listen(profile, [[0, 'snare', 110]])
    const ratio = (samples: Float32Array) =>
      biggestStep(samples, 0, 0.25) / Math.max(1e-6, rms(samples, 0, 0.25))
    expect(ratio(hard.left)).toBeGreaterThan(ratio(soft.left) * 1.05)
  })

  it('chokes multiple overlapping open hats with one closed hat', async () => {
    const rings = await listen(profile, [
      [0, 'open'],
      [0.05, 'open'],
    ])
    const cut = await listen(profile, [
      [0, 'open'],
      [0.05, 'open'],
      [0.12, 'hat', 1],
    ])
    expect(dB(rms(rings.left, 0.18, 0.35))).toBeGreaterThan(-55)
    expect(dB(rms(cut.left, 0.18, 0.35))).toBeLessThan(-75)
  })
})
