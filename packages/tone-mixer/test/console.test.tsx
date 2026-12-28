/** Mounts the console on a real Web Audio engine and listens to what comes out. */
import {
  Chorus,
  Filter,
  renderChannels,
  Synth,
} from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createSignal } from 'solid-js'
import * as Tone from 'tone'
import { expect, it } from 'vite-plus/test'
import { biggestStep, peak } from '../../../test/levels.ts'
import {
  Channel,
  Console,
  Ducker,
  Group,
  Master,
  Return,
} from '../src/index.js'

/** A steady tone, so that a level is easy to compare. */
const STEADY = { attack: 0.001, decay: 0, sustain: 1, release: 0.005 }
/** Quiet enough to stay clear of the ceiling. */
const Tone1 = (props: { id: string }) => (
  <Synth
    id={props.id}
    volume={-12}
    oscillator={{ type: 'sine' }}
    envelope={STEADY}
  />
)
const start =
  (id: string, note = 'C4') =>
  () =>
    InstrumentRegistry.get(id)?.triggerAttack(note)
const listen = async (
  component: () => JSX.Element,
  events: Array<readonly [number, () => void]>
) => {
  const [left, right] = await renderChannels(
    1,
    () => <Console>{component()}</Console>,
    { events }
  )
  if (!left || !right) throw new Error('nothing was recorded')
  return { left, right }
}
const dB = (ratio: number) => 20 * Math.log10(ratio)

it('turns each strip down on the way to the speakers', async () => {
  const [levels, setLevels] = createSignal({ channel: 0, group: 0, master: 0 })
  const { left } = await listen(
    () => (
      <Master level={levels().master}>
        <Group name="rhythm" level={levels().group}>
          <Channel name="bass" level={levels().channel}>
            <Tone1 id="a" />
          </Channel>
        </Group>
      </Master>
    ),
    [
      [0, start('a')],
      [0.25, () => setLevels({ channel: -12, group: 0, master: 0 })],
      [0.5, () => setLevels({ channel: 0, group: -12, master: 0 })],
      [0.75, () => setLevels({ channel: 0, group: 0, master: -12 })],
    ]
  )
  const loud = peak(left, 0.15, 0.25)

  expect(loud).toBeGreaterThan(0.1)
  for (const from of [0.4, 0.65, 0.9]) {
    expect(dB(peak(left, from, from + 0.1) / loud)).toBeCloseTo(-12, 0)
  }
  // No faster than the tone itself: a fader that jumps would click.
  expect(biggestStep(left, 0.2, 1)).toBeLessThan(0.02)
})

it.each(['before', 'after'])(
  'plays what is sent to a return that is %s the channel',
  async (place) => {
    const space = () => (
      <Filter type="lowpass" frequency={200} rolloff={-24}>
        <Return name="space" />
      </Filter>
    )
    const [muted, setMuted] = createSignal(false)
    const { left } = await listen(
      () => (
        <>
          {place === 'before' && space()}
          {/* The channel itself is not heard, only what it sends. */}
          <Silence>
            <Channel name="bass" sends={{ space: -6 }} mute={muted()}>
              <Tone1 id="low" />
              <Tone1 id="high" />
            </Channel>
          </Silence>
          {place === 'after' && space()}
        </>
      ),
      [
        [0, start('high', 'C7')],
        [0.3, start('low', 'C2')],
        [0.7, () => setMuted(true)],
      ]
    )

    expect(peak(left, 0.2, 0.3)).toBeLessThan(0.001)
    expect(peak(left, 0.5, 0.7)).toBeGreaterThan(0.05)
    expect(peak(left, 0.9, 1)).toBeLessThan(0.001)
  }
)
const Silence = (props: { children: JSX.Element }) => (
  <Master mute>{props.children}</Master>
)

it('puts a sound to one side', async () => {
  const { left, right } = await listen(
    () => (
      <Channel name="bass" pan={-1}>
        <Tone1 id="a" />
      </Channel>
    ),
    [[0, start('a')]]
  )

  expect(peak(left, 0.2, 1)).toBeGreaterThan(0.1)
  expect(peak(right, 0.2, 1)).toBeLessThan(0.001)
})

it('keeps a stereo sound in stereo through every strip', async () => {
  const { left, right } = await listen(
    () => (
      <Master>
        <Group name="rhythm">
          <Channel name="bass">
            <Chorus wet={1}>
              <Tone1 id="a" />
            </Chorus>
          </Channel>
        </Group>
      </Master>
    ),
    [[0, start('a')]]
  )
  const sides = left.map((sample, i) => sample - (right[i] ?? 0))

  expect(peak(sides, 0.2, 1)).toBeGreaterThan(0.05)
})

it('lets nothing past the ceiling', async () => {
  const { left } = await listen(
    () => (
      <Master level={18}>
        <Channel name="bass">
          <Tone1 id="a" />
        </Channel>
      </Master>
    ),
    [[0, start('a')]]
  )
  const loudest = dB(peak(left, 0.2, 1))

  expect(loudest).toBeLessThan(-0.99)
  expect(loudest).toBeGreaterThan(-1.5)
})

it('clamps hot signals below 1.0 with zero NaN, supports ceiling={false} bypass, and limiter opt-in', async () => {
  const hot = await listen(
    () => (
      <Master level={12}>
        <Channel name="lead">
          <Synth
            id="hot"
            volume={0}
            oscillator={{ type: 'sine' }}
            envelope={STEADY}
          />
        </Channel>
      </Master>
    ),
    [[0, start('hot')]]
  )
  for (let i = 0; i < hot.left.length; i++) {
    expect(Number.isFinite(hot.left[i])).toBe(true)
    expect(Number.isFinite(hot.right[i])).toBe(true)
  }
  expect(peak(hot.left, 0, 1)).toBeLessThanOrEqual(1)
  expect(dB(peak(hot.left, 0.2, 1))).toBeLessThan(-0.99)

  const bypassed = await listen(
    () => (
      <Master level={12} ceiling={false}>
        <Channel name="lead">
          <Synth
            id="hot"
            volume={0}
            oscillator={{ type: 'sine' }}
            envelope={STEADY}
          />
        </Channel>
      </Master>
    ),
    [[0, start('hot')]]
  )
  expect(peak(bypassed.left, 0.2, 1)).toBeGreaterThan(2)

  const limited = await listen(
    () => (
      <Master level={12} limiter>
        <Channel name="lead">
          <Synth
            id="hot"
            volume={0}
            oscillator={{ type: 'sine' }}
            envelope={STEADY}
          />
        </Channel>
      </Master>
    ),
    [[0, start('hot')]]
  )
  expect(peak(limited.left, 0, 1)).toBeLessThanOrEqual(1)
  expect(dB(peak(limited.left, 0.2, 1))).toBeLessThan(-0.99)
})

it('pushes a sound down when something else asks for it', async () => {
  const [depth, setDepth] = createSignal(12)
  /** Goes to 1 at 0.3 and 0.7 seconds, for as long as a kick would. */
  const makePush = () =>
    new Tone.Signal(0)
      .setValueAtTime(1, 0.3)
      .setValueAtTime(0, 0.5)
      .setValueAtTime(1, 0.7)
  const { left } = await listen(
    () => (
      <Ducker depth={depth()} by={makePush()}>
        <Tone1 id="a" />
      </Ducker>
    ),
    [
      [0, start('a')],
      [0.6, () => setDepth(0)],
    ]
  )
  const loud = peak(left, 0.2, 0.3)

  expect(loud).toBeGreaterThan(0.1)
  expect(dB(peak(left, 0.35, 0.5) / loud)).toBeCloseTo(-12, 0)
  expect(dB(peak(left, 0.55, 0.7) / loud)).toBeCloseTo(0, 1)
  expect(dB(peak(left, 0.75, 1) / loud)).toBeCloseTo(0, 1)
})

it('supports Solo-in-Place (SIP) on Channel', async () => {
  const [soloBass, setSoloBass] = createSignal(false)
  const { left } = await listen(
    () => (
      <Master>
        <Channel name="lead" solo={false}>
          <Tone1 id="lead" />
        </Channel>
        <Channel name="bass" solo={soloBass()} level={-60}>
          <Tone1 id="bass" />
        </Channel>
      </Master>
    ),
    [
      [0, start('lead')],
      [0.4, () => setSoloBass(true)],
      [0.8, () => setSoloBass(false)],
    ]
  )

  // Lead is audible before solo, muted while bass is soloed, audible again after.
  expect(peak(left, 0.15, 0.35)).toBeGreaterThan(0.1)
  expect(peak(left, 0.55, 0.75)).toBeLessThan(0.001)
  expect(peak(left, 0.9, 1.0)).toBeGreaterThan(0.1)
})
