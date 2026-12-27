import { renderChannels } from '@heygrady/solid-tone/components'
import {
  AudioContext,
  connect,
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { disposeNode } from '@heygrady/tone-core/nodes'
import { Rng } from '@heygrady/tone-math'
import {
  type Clip,
  type Midi,
  type Part,
  PARTS,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { MASTER, useConsole } from '@heygrady/tone-mixer'
import type { JSX } from '@solidjs/web'
import { createMemo, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import type { Session } from './session.js'
import { Studio, usePatchBay } from './Studio.js'

/** Samples from -1 to 1. */
export interface Sound {
  left: Float32Array
  right: Float32Array
}

/** What the tape machine recorded. */
export interface Tape {
  sampleRate: number
  /** How long the clips are, in seconds. After that it only fades away */
  seconds: number
  /** What comes out of the speakers */
  mix: Sound
  /** Every channel alone, behind its fader, without reverb */
  parts: Partial<Record<Part, Sound>>
  /** The mix before the ceiling. Above 0 dBFS it is cut off */
  pushed: Sound
}

export interface RecordOptions {
  /** Seconds to record after the last bar. Default: until the reverb is gone */
  tail?: number | undefined
  /** Keys that a person presses, and when. In seconds from the start */
  keys?: readonly Midi[] | undefined
}

const SAMPLE_RATE = 44_100

/** How many bars a part has, with all its clips one after the other. */
export const barsOf = (clips: readonly Clip[], part: Part): number =>
  clips.reduce((bars, clip) => bars + (clip.part === part ? clip.bars : 0), 0)

const secondsOf = ({ clips, tempo }: Session) => {
  const bars = Math.max(...PARTS.map((part) => barsOf(clips, part)))
  return (bars * STEPS_PER_BAR * 60) / tempo / 4
}

/**
 * Noise and reverb are random. Here they get the same numbers every time, so
 * that a tape can be compared with the one before.
 */
async function withSameRandomNumbers<T>(work: () => Promise<T>): Promise<T> {
  const { random } = Math
  const startAgain = () => {
    const numbers = new Rng('tape')
    Math.random = () => numbers.next()
  }
  try {
    startAgain()
    // Tone.js makes its noise when it first needs it, and keeps it.
    await renderChannels(0.01, () => {
      new Tone.Noise().start().dispose()
      return null
    })
    startAgain()
    return await work()
  } finally {
    Math.random = random
  }
}

/**
 * The tape machine: plays a session once from start to end and records it,
 * faster than real time and without speakers. The same session always gives the
 * same tape.
 */
export async function record(
  session: Session,
  { tail = session.rig.returns.reverb.decay + 1, keys = [] }: RecordOptions = {}
): Promise<Tape> {
  const parts = PARTS.filter((part) => session.rig.parts[part])
  const tracks = [MASTER.out, MASTER.fader, ...parts]
  const seconds = secondsOf(session)
  const reverb = Promise.withResolvers<void>()
  let play: (midi: Midi) => void = () => {}

  /** The studio, with a cable from each strip to the tape and none to speakers. */
  const Recording = (): JSX.Element => {
    const tape = new Tone.Merge(tracks.length * 2)
    const nowhere = new Tone.Gain()
    useConnect(tape, useUpstream())
    onCleanup(() => [tape, nowhere].forEach(disposeNode))

    const Cables = () => {
      const patchBay = usePatchBay()
      play = (midi) => patchBay.play(midi)
      const { outputs } = useConsole()
      for (const [index, track] of tracks.entries()) {
        const sides = new Tone.Split(2)
        onCleanup(() => disposeNode(sides))
        sides.connect(tape, 0, index * 2)
        sides.connect(tape, 1, index * 2 + 1)
        const output = createMemo(() => outputs().get(track))
        createAudioEffect(output, (node) => node && connect(node, sides))
      }
      return null
    }
    return (
      <AudioContext value={nowhere}>
        <Studio session={session} loop={false} onReady={reverb.resolve}>
          <Cables />
        </Studio>
      </AudioContext>
    )
  }

  const channels = await withSameRandomNumbers(() =>
    renderChannels(seconds + tail, () => <Recording />, {
      channels: tracks.length * 2,
      sampleRate: SAMPLE_RATE,
      ready: () => reverb.promise,
      events: keys.map((midi) => [midi.at, () => play(midi)]),
    })
  )

  const sound = (track: (typeof tracks)[number]): Sound => {
    const left = channels[tracks.indexOf(track) * 2]
    const right = channels[tracks.indexOf(track) * 2 + 1]
    if (!left || !right) throw new Error(`${track} was not recorded`)
    return { left, right }
  }
  return {
    sampleRate: SAMPLE_RATE,
    seconds,
    mix: sound(MASTER.out),
    pushed: sound(MASTER.fader),
    parts: Object.fromEntries(parts.map((part) => [part, sound(part)])),
  }
}
