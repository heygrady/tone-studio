import { createSignal, Show } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { biggestStep, onset, peak } from '../../../test/levels.ts'
import {
  Filter,
  FMSynth,
  MembraneSynth,
  MetalSynth,
  NoiseSynth,
  renderOffline,
  Sound,
  Synth,
} from '../src/components.js'
import { hold, play, release } from '../src/index.js'
import { InstrumentRegistry } from '../src/primitives/index.js'

const SHORT = { attack: 0.001, decay: 0.05, sustain: 0, release: 0.01 }
const LONG = { attack: 0.005, decay: 0.1, sustain: 1, release: 0.05 }

const twice = (action: () => void) => () => {
  action()
  action()
}

const Blip = (props: { voices?: number }) => (
  <Sound id="blip" note={220} duration={0.05} voices={props.voices ?? 2}>
    {() => <Synth envelope={SHORT} />}
  </Sound>
)
const Tone = (props: { voices?: number; duration?: number }) => (
  <Sound
    id="tone"
    note={220}
    voices={props.voices ?? 1}
    duration={props.duration ?? 0.5}
  >
    {() => <Synth oscillator={{ type: 'sine' }} envelope={LONG} volume={-12} />}
  </Sound>
)
const Hiss = () => (
  <Sound id="hiss" voices={1}>
    {() => <NoiseSynth envelope={LONG} />}
  </Sound>
)

afterEach(() => {
  for (const id of ['blip', 'tone', 'hiss']) release(id)
  vi.restoreAllMocks()
})

describe('play', () => {
  it('is silent until an event, and silent again afterwards', async () => {
    const samples = await renderOffline(0.5, () => <Blip />, [
      [0.1, () => play('blip')],
    ])

    expect(peak(samples, 0, 0.099)).toBe(0)
    expect(peak(samples, 0.1, 0.15)).toBeGreaterThan(0.1)
    expect(peak(samples, 0.4, 0.5)).toBeLessThan(0.0001)
  })

  it('plays every layer, through its effects', async () => {
    const layered = (cutoff: number) =>
      renderOffline(
        0.2,
        () => (
          <Sound id="layers" note={3000}>
            {() => (
              <>
                <Synth volume={-100} />
                <Filter type="lowpass" frequency={cutoff} rolloff={-48}>
                  <Synth />
                </Filter>
              </>
            )}
          </Sound>
        ),
        [[0, () => play('layers')]]
      )

    expect(peak(await layered(10_000), 0, 0.2)).toBeGreaterThan(0.1)
    expect(peak(await layered(100), 0.02, 0.2)).toBeLessThan(0.01)
  })

  it('plays hits that come at the same instant', async () => {
    const together = await renderOffline(0.3, () => <Blip />, [
      [0.1, twice(() => play('blip'))],
    ])
    const alone = await renderOffline(0.3, () => <Blip />, [
      [0.1, () => play('blip')],
    ])

    expect(peak(together, 0.1, 0.2)).toBeGreaterThan(
      1.5 * peak(alone, 0.1, 0.2)
    )
  })

  it('plays at an exact later time', async () => {
    const samples = await renderOffline(1, () => <Blip />, [
      [0, () => play('blip', { time: 0.3 })],
      [0, () => play('blip', { time: 0.7 })],
    ])

    expect(onset(samples)).toBeCloseTo(0.3, 2)
    expect(peak(samples, 0.5, 0.699)).toBeLessThan(0.0001)
    expect(peak(samples, 0.7, 0.75)).toBeGreaterThan(0.1)
  })

  it('plays a hit now while its only copy is booked for later', async () => {
    const samples = await renderOffline(1, () => <Blip voices={1} />, [
      [0, () => play('blip', { time: 0.8 })],
      [0.2, () => play('blip')],
    ])

    expect(onset(samples)).toBeCloseTo(0.2, 2)
    expect(peak(samples, 0.8, 0.85)).toBeGreaterThan(0.1)
  })
})

describe('when every copy is busy', () => {
  it('fades one out and reuses it, so no hit is lost', async () => {
    const times = Array.from({ length: 40 }, (_, i) => 0.1 + i * 0.02)
    const samples = await renderOffline(
      1.1,
      () => (
        <Sound id="blip" note={880} voices={1} duration={0.05}>
          {() => <Synth envelope={{ ...SHORT, decay: 0.015 }} />}
        </Sound>
      ),
      times.map((time) => [time, () => play('blip')] as const)
    )

    for (const time of times) {
      expect(peak(samples, time, time + 0.015)).toBeGreaterThan(0.1)
    }
  })

  it('does not click', async () => {
    const quiet = await renderOffline(1, () => <Tone duration={1} />, [
      [0.1, () => play('tone')],
    ])
    const stolen = await renderOffline(1, () => <Tone duration={1} />, [
      [0.1, () => play('tone')],
      [0.503, () => play('tone')],
    ])

    // Cutting a ringing tone off at its peak would be a jump of about 0.25.
    const smooth = biggestStep(quiet, 0.4, 0.6)
    expect(biggestStep(stolen, 0.45, 0.6)).toBeLessThan(smooth * 2)
    expect(peak(stolen, 0.52, 0.6)).toBeGreaterThan(0.1)
  })

  it('takes a released copy before a held one', async () => {
    const samples = await renderOffline(1, () => <Tone voices={2} />, [
      [0.1, () => hold('tone')],
      [0.2, () => play('tone', { note: 5, velocity: 0 })],
      [0.8, () => play('tone', { note: 5, velocity: 0 })],
    ])

    expect(peak(samples, 0.85, 1)).toBeGreaterThan(0.1)
  })
})

describe('hold and release', () => {
  it('sounds until it is released, however often it is held', async () => {
    const samples = await renderOffline(1, () => <Tone />, [
      ...Array.from(
        { length: 30 },
        (_, i) => [0.1 + i * 0.016, () => hold('tone')] as const
      ),
      [0.7, () => release('tone')],
    ])

    expect(peak(samples, 0.55, 0.7)).toBeGreaterThan(0.1)
    expect(biggestStep(samples, 0.2, 0.7)).toBeLessThan(0.02)
    expect(peak(samples, 0.8, 1)).toBeLessThan(0.0001)
  })

  it('starts a sound that mounts after it was held', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const [shown, setShown] = createSignal(false)
    const samples = await renderOffline(
      0.5,
      () => (
        <Show when={shown()}>
          <Tone />
        </Show>
      ),
      [
        [0.1, () => hold('tone')],
        [0.2, () => setShown(true)],
      ]
    )

    expect(peak(samples, 0, 0.19)).toBe(0)
    expect(peak(samples, 0.25, 0.5)).toBeGreaterThan(0.1)
  })

  it.each([
    ['tone', Tone],
    ['hiss', Hiss],
  ])('survives release and hold at one instant: %s', async (id, Component) => {
    const samples = await renderOffline(0.6, () => <Component />, [
      [
        0.1,
        () => {
          hold(id)
          release(id)
          hold(id)
        },
      ],
      [0.4, () => release(id)],
    ])

    expect(peak(samples, 0.2, 0.4)).toBeGreaterThan(0.1)
    expect(peak(samples, 0.5, 0.6)).toBeLessThan(0.0001)
  })
})

describe('mistakes and failures', () => {
  it('warns once about an unknown name, and never throws', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await renderOffline(0.1, () => <Blip />, [[0, twice(() => play('typo'))]])

    expect(warn).toHaveBeenCalledOnce()
  })

  it('warns once when Tone.js fails, and never throws', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await renderOffline(0.1, () => <Blip />, [
      [0, twice(() => play('blip', { note: 'not a note' }))],
    ])

    expect(warn).toHaveBeenCalledOnce()
  })
})

it('removes its instruments when it unmounts', async () => {
  await renderOffline(0.1, () => <Blip />, [
    [0, () => expect(InstrumentRegistry.getAll().size).toBe(3)],
  ])

  expect(InstrumentRegistry.getAll().size).toBe(0)
})

it.each([
  ['Synth', () => <Synth />],
  ['FMSynth', () => <FMSynth />],
  ['MembraneSynth', () => <MembraneSynth />],
  ['MetalSynth', () => <MetalSynth />],
  ['NoiseSynth', () => <NoiseSynth />],
])('%s can be heard, and ends', async (_, instrument) => {
  const samples = await renderOffline(
    3,
    () => (
      <Sound id="any" note="C3">
        {instrument}
      </Sound>
    ),
    [[0.1, () => play('any')]]
  )

  expect(peak(samples, 0.1, 0.3)).toBeGreaterThan(0.01)
  expect(peak(samples, 2.8, 3)).toBeLessThan(0.001)
})
