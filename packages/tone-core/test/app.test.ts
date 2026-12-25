/**
 * Plays the example in the README, which uses no framework.
 */
import * as Tone from 'tone'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { biggestStep, onset, peak, pitchAt } from '../../../test/levels.ts'
import { hold, play, registerPlayer, release } from '../src/index.js'
import {
  createInstrumentControl,
  MembraneSynthNode,
  MonoNoiseSynthNode,
  renderOffline,
  SafeOutputNode,
  SoundNode,
} from '../src/nodes/index.js'

/** Two sounds behind one safe output: a layered hit, and one to hold. */
const buildSounds = (options: { copies?: number; volume?: number } = {}) => {
  const { copies = 2, volume = -12 } = options
  const output = new SafeOutputNode()

  const boom = new SoundNode({ duration: 0.2 }).connect(output)
  for (let copy = 0; copy < copies; copy++) {
    const voice = boom.addVoice()
    const drum = new MembraneSynthNode({
      volume,
      pitchDecay: 0.1,
      envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.01 },
    })
    drum.fall = { from: 600, to: 60 }
    drum.connect(voice.input)
    voice.addInstrument(createInstrumentControl(drum, { id: 'drum' }))
  }

  const engine = new SoundNode().connect(output)
  const voice = engine.addVoice()
  const noise = new MonoNoiseSynthNode({
    envelope: { attack: 0.02, decay: 0.01, sustain: 1, release: 0.05 },
  })
  noise.chain(new Tone.Filter(600, 'lowpass'), voice.input)
  voice.addInstrument(createInstrumentControl(noise, { id: 'noise' }))

  const players = [
    registerPlayer('boom', boom),
    registerPlayer('engine', engine),
  ]
  return {
    output,
    remove: () => {
      for (const forget of players) forget()
      for (const node of [boom, engine, output]) node.dispose()
    },
  }
}

const render = (
  seconds: number,
  events: ReadonlyArray<readonly [time: number, action: () => void]>,
  options?: Parameters<typeof buildSounds>[0]
) =>
  renderOffline(
    seconds,
    (destination) => {
      const { output, remove } = buildSounds(options)
      output.connect(destination)
      return remove
    },
    events
  )

afterEach(() => {
  release('engine')
  vi.restoreAllMocks()
})

describe('play', () => {
  it('sounds when it is played, and falls between the given pitches', async () => {
    const samples = await render(0.5, [[0.1, () => play('boom')]])

    expect(onset(samples)).toBeCloseTo(0.1, 1)
    expect(pitchAt(samples, 0.106) / 600).toBeCloseTo(1, 0)
    expect(pitchAt(samples, 0.21) / 60).toBeCloseTo(1, 1)
    expect(peak(samples, 0.45, 0.5)).toBeLessThan(0.0001)
  })

  it('loses no hit when every copy is busy', async () => {
    const times = Array.from({ length: 10 }, (_, i) => 0.1 + i * 0.05)
    const samples = await render(
      0.8,
      times.map((time) => [time, () => play('boom')] as const),
      { copies: 1 }
    )

    for (const time of times) {
      expect(peak(samples, time + 0.006, time + 0.03)).toBeGreaterThan(0.1)
    }
  })

  it('never clips', async () => {
    const samples = await render(
      0.4,
      Array.from({ length: 8 }, () => [0.1, () => play('boom')] as const),
      { copies: 8, volume: 6 }
    )

    expect(peak(samples, 0, 0.4)).toBeGreaterThan(0.5)
    expect(peak(samples, 0, 0.4)).toBeLessThanOrEqual(10 ** (-1 / 20))
  })
})

describe('hold and release', () => {
  it('sounds until it is released', async () => {
    const samples = await render(0.6, [
      [0.1, () => hold('engine')],
      [0.2, () => hold('engine')],
      [0.3, () => release('engine')],
    ])

    expect(peak(samples, 0, 0.09)).toBe(0)
    expect(peak(samples, 0.25, 0.3)).toBeGreaterThan(0.01)
    expect(peak(samples, 0.5, 0.6)).toBeLessThan(0.0001)
  })
})

it('mutes without a click', async () => {
  let output: SafeOutputNode | undefined
  const samples = await renderOffline(
    0.5,
    (destination) => {
      const tone = new Tone.Oscillator(220, 'sine').start(0)
      output = new SafeOutputNode()
      tone.chain(new Tone.Gain(0.1), output, destination)
      return undefined
    },
    [[0.2, () => output?.setMuted(true)]]
  )

  expect(peak(samples, 0.1, 0.2)).toBeGreaterThan(0.05)
  expect(peak(samples, 0.35, 0.5)).toBeLessThan(0.0001)
  expect(biggestStep(samples, 0.15, 0.5)).toBeLessThan(
    1.1 * biggestStep(samples, 0.1, 0.15)
  )
})

it('skips a second hit at the same time on one voice', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const hits: unknown[] = []
  await renderOffline(
    0.1,
    () => {
      const synth = new Tone.Synth()
      vi.spyOn(synth, 'triggerAttack').mockImplementation((note) => {
        hits.push(note)
        return synth
      })
      const control = createInstrumentControl(synth, { id: 'lead' })
      control.triggerAttack('C4', 0.05)
      control.triggerAttack('E4', 0.05)
      return control.dispose
    },
    []
  )

  expect(hits).toEqual(['C4'])
  expect(warn).toHaveBeenCalledOnce()
})
