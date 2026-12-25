/**
 * Mounts the mixer on a real Web Audio engine and listens to what comes out.
 */
import { Sound, Synth, renderOffline } from '@heygrady/solid-tone/components'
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

it('fades a device chain out when it is muted', async () => {
  const [mute, setMute] = createSignal(false)
  const samples = await listen(
    () => (
      <DeviceChain mute={mute()} muteMode="crossfade">
        <Tone1 id="a" />
      </DeviceChain>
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
