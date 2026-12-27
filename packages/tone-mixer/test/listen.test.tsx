/**
 * Mounts the mixer on a real Web Audio engine and listens to what comes out.
 */
import {
  Chorus,
  Filter,
  renderChannels,
  renderOffline,
  Sound,
  Synth,
} from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createSignal } from 'solid-js'
import * as Tone from 'tone'
import { expect, it, vi } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  Bus,
  ChannelStrip,
  DeviceChain,
  DrumPad,
  DrumRack,
  Send,
  StudioProvider,
  Track,
  VoiceAllocator,
} from '../src/index.js'

/** A steady tone, so that a level is easy to compare. */
const STEADY = { attack: 0.001, decay: 0, sustain: 1, release: 0.005 }
const Tone1 = (props: { id: string }) => (
  <Synth id={props.id} envelope={STEADY} />
)
const start = (id: string) => () =>
  InstrumentRegistry.get(id)?.triggerAttack('C4')
const listen = (
  component: () => JSX.Element,
  events: Array<readonly [number, () => void]>
) => renderOffline(1, component, events)
const dB = (ratio: number) => 20 * Math.log10(ratio)

it('gives a track its volume, and follows the changes', async () => {
  const [volume, setVolume] = createSignal(0)
  const samples = await listen(
    () => (
      <Track id="track" volume={volume()}>
        <Tone1 id="a" />
      </Track>
    ),
    [
      [0, start('a')],
      [0.5, () => setVolume(-12)],
    ]
  )

  const loud = peak(samples, 0.3, 0.5)
  expect(loud).toBeGreaterThan(0.1)
  expect(dB(peak(samples, 0.8, 1) / loud)).toBeCloseTo(-12, 0)
})

/** Lets only low notes pass. */
const Lowpass = (props: { children: JSX.Element }) => (
  <Filter type="lowpass" frequency={200} rolloff={-24}>
    {props.children}
  </Filter>
)
const playing = async (note: string, component: () => JSX.Element) =>
  peak(
    await listen(component, [
      [0, () => InstrumentRegistry.get('a')?.triggerAttack(note)],
    ]),
    0.5,
    1
  )

it('plays an instrument through the effect around it, inside a track', async () => {
  const plain = () => (
    <Track id="track">
      <Tone1 id="a" />
    </Track>
  )
  const filtered = () => (
    <Track id="track">
      <Lowpass>
        <Tone1 id="a" />
      </Lowpass>
    </Track>
  )
  const change = async (note: string) =>
    dB((await playing(note, filtered)) / (await playing(note, plain)))

  expect(await change('C2')).toBeCloseTo(0, 0)
  expect(await change('C6')).toBeLessThan(-30)
})

it('keeps a stereo effect inside a track in stereo', async () => {
  const [left, right] = await renderChannels(
    1,
    () => (
      <Track id="track">
        <Chorus wet={1}>
          <Tone1 id="a" />
        </Chorus>
      </Track>
    ),
    { events: [[0, start('a')]] }
  )
  const sides = left?.map((sample, i) => sample - (right?.[i] ?? 0))

  expect(peak(sides ?? new Float32Array(), 0.3, 1)).toBeGreaterThan(0.1)
})

it('plays what is sent to a bus through the effect around it', async () => {
  // Only the bus is heard: the track itself is muted after its tap.
  const track = () => (
    <>
      <Track id="track" mute>
        <Tone1 id="a" />
      </Track>
      <Send sourceTrackId="track" to="bus" preFader />
    </>
  )
  const plain = await playing('C6', () => (
    <>
      <Bus id="bus" />
      {track()}
    </>
  ))
  const filtered = await playing('C6', () => (
    <>
      <Lowpass>
        <Bus id="bus" />
      </Lowpass>
      {track()}
    </>
  ))

  expect(dB(filtered / plain)).toBeLessThan(-30)
})

it('gives a drum pad its own volume, inside a track', async () => {
  const samples = await listen(
    () => (
      <Track id="track">
        <DrumRack id="kit">
          <DrumPad note="C1">
            <Synth envelope={STEADY} />
          </DrumPad>
          <DrumPad note="D1" volume={-12}>
            <Synth envelope={STEADY} />
          </DrumPad>
        </DrumRack>
      </Track>
    ),
    ['C1', 'D1'].map((note, i) => [
      i * 0.5,
      () => InstrumentRegistry.get('kit')?.triggerAttackRelease(note, 0.4),
    ])
  )

  expect(dB(peak(samples, 0.7, 0.9) / peak(samples, 0.2, 0.4))).toBeCloseTo(
    -12,
    0
  )
})

it.each(['before', 'after'])(
  'sends a track to a bus that is %s it in the tree',
  async (place) => {
    const warn = vi.spyOn(console, 'warn')
    const bus = () => <Bus id="bus" volume={-6} />
    // Only the bus is heard: the track itself is silent after its tap.
    const samples = await listen(
      () => (
        <>
          {place === 'before' && bus()}
          <Track id="track" mute>
            <Tone1 id="a" />
          </Track>
          <Send sourceTrackId="track" to="bus" preFader />
          {place === 'after' && bus()}
        </>
      ),
      [[0, start('a')]]
    )

    expect(peak(samples, 0.3, 1)).toBeGreaterThan(0.1)
    expect(warn).not.toHaveBeenCalled()
  }
)

it('mutes the other tracks while one is soloed', async () => {
  const [solo, setSolo] = createSignal(false)
  const samples = await listen(
    () => (
      <StudioProvider>
        <Track id="a">
          <Tone1 id="a" />
          <ChannelStrip />
        </Track>
        <Track id="b">
          <ChannelStrip solo={solo()} />
        </Track>
      </StudioProvider>
    ),
    [
      [0, start('a')],
      [0.5, () => setSolo(true)],
    ]
  )

  expect(peak(samples, 0.3, 0.5)).toBeGreaterThan(0.1)
  expect(peak(samples, 0.8, 1)).toBeLessThan(0.001)
})

it('fades a device chain in a track out when it is muted', async () => {
  const [mute, setMute] = createSignal(false)
  const samples = await listen(
    () => (
      <Track id="track">
        <DeviceChain mute={mute()} muteMode="crossfade">
          <Tone1 id="a" />
        </DeviceChain>
      </Track>
    ),
    [
      [0, start('a')],
      [0.5, () => setMute(true)],
    ]
  )

  expect(peak(samples, 0.3, 0.5)).toBeGreaterThan(0.1)
  expect(peak(samples, 0.8, 1)).toBeLessThan(0.01)
})

it('plays the pad of a note, and chokes the pads in its group', async () => {
  const Pad = (props: { note: string; envelope: typeof STEADY }) => (
    <DrumPad note={props.note} chokeGroup="hats">
      <Synth envelope={props.envelope} />
    </DrumPad>
  )
  const hit = (note: string) => () =>
    InstrumentRegistry.get('kit')?.triggerAttackRelease(note, 2)
  const samples = await listen(
    () => (
      <DrumRack id="kit">
        <Pad note="C1" envelope={STEADY} />
        <Pad note="D1" envelope={{ ...STEADY, decay: 0.01, sustain: 0 }} />
      </DrumRack>
    ),
    [
      [0.1, hit('C1')],
      [0.5, hit('D1')],
    ]
  )

  expect(peak(samples, 0, 0.1)).toBe(0)
  expect(peak(samples, 0.3, 0.5)).toBeGreaterThan(0.1)
  expect(peak(samples, 0.7, 1)).toBeLessThan(0.001)
})

it('plays an allocator on its own, and inside a sound', async () => {
  const allocator = (id: string) => (
    <VoiceAllocator
      id={id}
      maxVoices={2}
      voiceFactory={() => new Tone.Synth({ envelope: STEADY })}
    />
  )
  const samples = await listen(
    () => (
      <>
        {allocator('a')}
        <Sound id="b">{() => allocator('b')}</Sound>
      </>
    ),
    [[0.1, start('a')]]
  )

  expect(peak(samples, 0, 0.1)).toBe(0)
  expect(peak(samples, 0.3, 1)).toBeGreaterThan(0.1)
})
