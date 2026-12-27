/**
 * Mounts the devices on a real Web Audio engine and listens to what comes out.
 */
import { renderOffline, Sound, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createSignal } from 'solid-js'
import * as Tone from 'tone'
import { expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  Channel,
  Console,
  DeviceChain,
  DrumPad,
  DrumRack,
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
) => renderOffline(1, () => <Console>{component()}</Console>, events)
const dB = (ratio: number) => 20 * Math.log10(ratio)

it('gives a drum pad its own volume, inside a channel', async () => {
  const samples = await listen(
    () => (
      <Channel name="drums">
        <DrumRack id="kit">
          <DrumPad note="C1">
            <Synth envelope={STEADY} />
          </DrumPad>
          <DrumPad note="D1" volume={-12}>
            <Synth envelope={STEADY} />
          </DrumPad>
        </DrumRack>
      </Channel>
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

it('fades a device chain in a channel out when it is muted', async () => {
  const [mute, setMute] = createSignal(false)
  const samples = await listen(
    () => (
      <Channel name="drums">
        <DeviceChain mute={mute()} muteMode="crossfade">
          <Tone1 id="a" />
        </DeviceChain>
      </Channel>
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
