/**
 * Runs the sequencer on a real transport, faster than real time, and writes
 * down which notes reach the instruments and when.
 */
import { renderOffline } from '@heygrady/solid-tone/components'
import {
  registerInstrument,
  RoutingContext,
} from '@heygrady/solid-tone/primitives'
import type { InstrumentControl } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createEffect, createSignal, Show } from 'solid-js'
import { getDestination, getTransport } from 'tone'
import { beforeEach, expect, it, vi } from 'vite-plus/test'
import {
  Clip,
  createGenerator,
  Loop,
  Sequencer,
  Transport,
  TransportProvider,
  Transpose,
  useSequencer,
  useTransport,
} from '../src/index.js'

// At 120 beats per minute a beat lasts half a second, and a bar two seconds.
const BEAT = 0.5
let played: Array<[pitch: string | number, beat: number]> = []
let root = 60

const Recorder = () => {
  const ignore = () => {}
  const control: InstrumentControl = {
    triggerAttack: ignore,
    triggerRelease: ignore,
    triggerAttackRelease: (note, _duration, time = 0) => {
      played.push([note, Math.round((time / BEAT) * 10) / 10])
    },
    releaseAll: ignore,
    setNote: ignore,
    dispose: ignore,
    getParam: () => 0,
    setParam: ignore,
  }
  registerInstrument(() => 'recorder', control)
  return null
}

/** One note on every beat. The pitch says which bar, and which beat. */
const OnTheBeat = () =>
  createGenerator(({ barStart }) =>
    [0, 1, 2, 3].map((beat) => ({
      pitch: root + barStart * 10 + beat,
      time: `${barStart}:${beat}:0`,
      duration: '16n',
      velocity: 0.5,
    }))
  )

let sequencer: ReturnType<typeof useSequencer> | undefined
const Capture = () => {
  sequencer = useSequencer()
  return null
}

const Song = (props: { children?: JSX.Element }) => (
  <TransportProvider>
    <Transport bpm={120}>
      <RoutingContext
        value={{
          trackId: 'track',
          inputNode: getDestination(),
          outputNode: getDestination(),
        }}
      >
        <Sequencer>
          <Capture />
          <Clip>
            <OnTheBeat />
            {props.children}
          </Clip>
        </Sequencer>
        <Recorder />
      </RoutingContext>
    </Transport>
  </TransportProvider>
)
const bar = (number: number, from: number, pitch = 60) =>
  [0, 1, 2, 3].map((beat) => [pitch + number * 10 + beat, from + beat])

beforeEach(() => {
  played = []
  root = 60
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

it('plays every note once, on its beat', async () => {
  await renderOffline(7.9, () => <Song />, [])

  expect(played).toEqual([
    ...bar(0, 0),
    ...bar(1, 4),
    ...bar(2, 8),
    ...bar(3, 12),
  ])
})

it('plays a loop, and generates its notes again in every round', async () => {
  const LoopTwoBars = () => {
    getTransport().setLoopPoints(0, '2m').loop = true
    return null
  }
  await renderOffline(
    11.9,
    () => (
      <>
        <LoopTwoBars />
        <Song />
      </>
    ),
    [
      [
        2.6,
        () => {
          root = 160
        },
      ],
    ]
  )

  // The transport plays the first note before it reports the new round.
  expect(played).toEqual([
    ...bar(0, 0),
    ...bar(1, 4),
    [60, 8],
    ...bar(0, 8, 160).slice(1),
    ...bar(1, 12, 160),
    ...bar(0, 16, 160),
    ...bar(1, 20, 160),
  ])
})

it('plays changed notes from the bar that is playing', async () => {
  await renderOffline(7.9, () => <Song />, [
    [
      2.6,
      () => {
        root = 160
        sequencer?.invalidateImmediate()
      },
    ],
  ])

  expect(played.filter(([, beat]) => beat < 5)).toEqual([...bar(0, 0), [70, 4]])
  expect(played.filter(([, beat]) => beat >= 8)).toEqual([
    ...bar(2, 8, 160),
    ...bar(3, 12, 160),
  ])
})

it('goes on from another bar when an effect moves the transport', async () => {
  const [start, setStart] = createSignal('0:0:0')
  const Seek = () => {
    const { setPosition } = useTransport()
    createEffect(start, (position, before) => {
      if (before !== undefined) setPosition(position)
    })
    return null
  }
  await renderOffline(
    7.9,
    () => (
      <Song>
        <Seek />
      </Song>
    ),
    [[2.5, () => setStart('9:0:0')]]
  )

  expect(played).toEqual([
    ...bar(0, 0),
    [70, 4],
    ...bar(9, 5),
    ...bar(10, 9),
    ...bar(11, 13).slice(0, 3),
  ])
})

it('uses the transformers that are mounted', async () => {
  const [high, setHigh] = createSignal(false)
  await renderOffline(
    11.9,
    () => (
      <Song>
        <Show when={high()}>
          <Transpose semitones={12} />
        </Show>
      </Song>
    ),
    [[0.6, () => setHigh(true)]]
  )

  // The bars that are ready keep their notes. Later ones are transposed.
  expect(played.slice(0, 4)).toEqual(bar(0, 0))
  expect(played.slice(-4)).toEqual(bar(5, 20, 72))
})

it('goes on when a generator or a loop fails', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const Broken = () =>
    createGenerator(() => {
      throw new Error('Broken generator')
    })
  const beats: number[] = []
  await renderOffline(
    3.9,
    () => (
      <>
        <Song>
          <Broken />
        </Song>
        <Loop
          id="loop"
          interval="2n"
          callback={(time) => beats.push(time)}
          autoStart
        />
      </>
    ),
    []
  )

  expect(error).toHaveBeenCalled()
  expect(played).toEqual([...bar(0, 0), ...bar(1, 4)])
  expect(beats).toEqual([0, 1, 2, 3])
})
