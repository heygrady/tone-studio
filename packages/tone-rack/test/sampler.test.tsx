import { renderChannels as renderSolid } from '@heygrady/solid-tone/components'
import { renderChannels } from '@heygrady/tone-core/nodes'
import { getContext } from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { dB, onset, peak, pitchAt, rms } from '../../../test/levels.ts'
import {
  createSampler,
  type Instrument,
  type Knobs,
  Sampler,
} from '../src/index.js'

const SAMPLE_RATE = 44_100

/** Build a clean 1-second 440 Hz AudioBuffer (pure sine or harmonic-rich). */
const makeTestBuffer = (
  freq = 440,
  seconds = 1,
  harmonics = false
): AudioBuffer => {
  const ctx = getContext().rawContext
  const length = Math.round(SAMPLE_RATE * seconds)
  const buffer = ctx.createBuffer(1, length, SAMPLE_RATE)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE
    data[i] = harmonics
      ? 0.25 * Math.sin(2 * Math.PI * freq * t) +
        0.18 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * freq * 4 * t) +
        0.1 * Math.sin(2 * Math.PI * freq * 6 * t)
      : 0.5 * Math.sin(2 * Math.PI * freq * t)
  }
  return buffer
}

type Key = readonly [from: number, to: number, note: number, loudness?: number]

const listenSampler = async (
  keys: readonly Key[],
  knobs: Partial<Knobs> = {},
  harmonics = false
) => {
  const seconds = Math.max(...keys.map(([, to]) => to)) + 1.2
  const [left, right] = await renderChannels(seconds, (speakers) => {
    const buffer = makeTestBuffer(440, 1.5, harmonics)
    const sampler = createSampler({
      urls: { A4: buffer },
      range: [48, 84],
      level: -6,
      attack: 0.005,
      release: 0.15,
      filter: { closed: 1800, resonance: 0.7 },
    })
    sampler.output.connect(speakers)
    for (const [knob, value] of Object.entries(knobs)) {
      sampler.turn(knob as keyof Knobs, value, 0.001)
    }
    const { transport } = getContext()
    for (const [from, to, note, loudness = 100] of keys) {
      transport.schedule((at) => {
        sampler.play({ kind: 'on', part: 'lead', at, note, loudness })
      }, from)
      transport.schedule((at) => {
        sampler.play({ kind: 'off', part: 'lead', at, note })
      }, to)
    }
    return () => sampler.dispose()
  })
  if (!left || !right) throw new Error('nothing was recorded')
  return { left, right }
}

const brightness = (samples: Float32Array, from: number, to: number) => {
  const moves = samples.map((x, i) => x - (samples[i - 1] ?? 0))
  return dB(rms(moves, from, to) / rms(samples, from, to))
}

const width = ({ left, right }: { left: Float32Array; right: Float32Array }) =>
  dB(
    rms(
      left.map((x, i) => x - (right[i] ?? 0)),
      0,
      0.5
    ) / rms(left, 0, 0.5)
  )

describe('createSampler', () => {
  it('ignores MIDI safely when no samples are loaded', async () => {
    await renderChannels(0.2, (speakers) => {
      const sampler = createSampler({ urls: {} })
      sampler.output.connect(speakers)
      sampler.turn('tone', 0.8, 0)
      sampler.turn('decay', 0.3, 0)
      sampler.turn('color', 0.5, 0)
      sampler.turn('space', 0.7, 0)
      sampler.play({ kind: 'on', part: 'lead', at: 0, note: 69, loudness: 100 })
      sampler.play({ kind: 'off', part: 'lead', at: 0.1, note: 69 })
      return () => sampler.dispose()
    })
    expect(true).toBe(true)
  })

  it('plays pitched AudioBuffer samples in range and ignores out-of-range notes', async () => {
    const { left } = await listenSampler([[0.1, 0.6, 69]])
    expect(onset(left)).toBeCloseTo(0.1, 2)
    expect(pitchAt(left, 0.35)).toBeCloseTo(440, 0)
    expect(peak(left, 1.3, 1.7)).toBeLessThan(0.001)

    const outOfRange = await listenSampler([[0.1, 0.4, 36]])
    expect(peak(outOfRange.left, 0, 1)).toBeLessThan(0.0001)
  })

  it('responds to tone, decay, color, and space knobs consistently', async () => {
    const note = [[0, 0.4, 69]] as const

    const dark = await listenSampler(note, { tone: 0.1 }, true)
    const bright = await listenSampler(note, { tone: 0.9 }, true)
    expect(
      brightness(bright.left, 0, 0.4) - brightness(dark.left, 0, 0.4)
    ).toBeGreaterThan(2)

    const short = await listenSampler(note, { decay: 0.1 }, true)
    const long = await listenSampler(note, { decay: 0.9 }, true)
    expect(
      dB(rms(long.left, 0.5, 0.7) / rms(short.left, 0.5, 0.7))
    ).toBeGreaterThan(8)

    const clean = await listenSampler(note, { color: 0 }, true)
    const rough = await listenSampler(note, { color: 1 }, true)
    const flatness = ({ left }: typeof clean) =>
      dB(peak(left, 0.05, 0.4) / rms(left, 0.05, 0.4))
    expect(flatness(clean) - flatness(rough)).toBeGreaterThan(1)

    expect(width(await listenSampler(note, { space: 0 }, true))).toBeLessThan(
      -80
    )
    expect(
      width(await listenSampler(note, { space: 1 }, true))
    ).toBeGreaterThan(-15)
  })
})

describe('<Sampler>', () => {
  it('mounts, plugs into the live room, and unplugs on cleanup', async () => {
    let plugged: Instrument | undefined
    let unplugged = false

    await renderSolid(
      0.1,
      () => (
        <Sampler
          urls={{}}
          knobs={{ tone: 0.7, space: 0.4 }}
          plug={(instrument) => {
            plugged = instrument
            return () => {
              unplugged = true
            }
          }}
        />
      ),
      { channels: 2 }
    )

    expect(plugged).toBeDefined()
    expect(unplugged).toBe(true)
  })
})
