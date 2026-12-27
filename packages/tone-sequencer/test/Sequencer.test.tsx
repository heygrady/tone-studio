/** Runs the clock offline and looks at the MIDI that comes out. */
import { renderChannels } from '@heygrady/solid-tone/components'
import type { Clip, ClipNote, Midi } from '@heygrady/tone-midi'
import { createSignal, flush } from 'solid-js'
import { getContext } from 'tone'
import { expect, it } from 'vite-plus/test'
import { Clock, Sequencer } from '../src/index.js'

/** A step takes exactly 0.16 seconds. */
const TEMPO = 93.75
const STEP = 0.16
const steps = (seconds: number) => Math.round((seconds / STEP) * 1000) / 1000

const note = (step: number, length: number, pitch = 40): ClipNote => ({
  step,
  length,
  note: pitch,
  loudness: 100,
})
const bass = (...notes: ClipNote[]): Clip => ({ part: 'bass', bars: 1, notes })

interface Take {
  clips: Clip[]
  loop?: boolean
  steps: number
  /** What a person does, and at which step */
  events?: Array<[step: number, action: (take: Controls) => void]>
}
interface Controls {
  setClips: (clips: Clip[]) => void
  setTempo: (tempo: number) => void
  setPlaying: (playing: boolean) => void
}

const play = async (take: Take) => {
  const [clips, setClips] = createSignal(take.clips)
  const [tempo, setTempo] = createSignal(TEMPO)
  const [playing, setPlaying] = createSignal(true)
  const midi: Midi[] = []
  await renderChannels(
    take.steps * STEP,
    () => {
      for (const [step, action] of take.events ?? []) {
        getContext().setTimeout(() => {
          action({ setClips, setTempo, setPlaying })
          flush()
        }, step * STEP)
      }
      return (
        <Clock tempo={tempo()} playing={playing()}>
          <Sequencer
            clips={clips()}
            loop={take.loop}
            to={{ play: (message) => midi.push(message) }}
          />
        </Clock>
      )
    },
    { channels: 1 }
  )
  return midi
}
const short = (midi: Midi[]) =>
  midi.map(({ kind, note: pitch, at }) => [kind, pitch, steps(at)])

/** Every note that starts also ends, and not before it started. */
const expectNoHangingNote = (midi: Midi[]) => {
  const open: Midi[] = []
  for (const message of midi) {
    if (message.kind === 'on') open.push(message)
    else {
      const index = open.findIndex(({ note: pitch }) => pitch === message.note)
      const [on] = open.splice(index, 1)
      expect(message.at).toBeGreaterThanOrEqual(on?.at ?? Infinity)
    }
  }
  expect(open).toEqual([])
}

it('starts and ends every note in its place, round after round', async () => {
  const midi = await play({
    clips: [bass(note(0, 2), note(2, 1), note(14, 2, 43))],
    steps: 21,
  })

  expect(short(midi)).toEqual([
    ['on', 40, 0],
    ['off', 40, 2],
    ['on', 40, 2],
    ['off', 40, 3],
    ['on', 43, 14],
    ['off', 43, 16],
    ['on', 40, 16],
    ['off', 40, 18],
    ['on', 40, 18],
    ['off', 40, 19],
  ])
  expect(midi[0]).toEqual({
    kind: 'on',
    part: 'bass',
    at: 0,
    note: 40,
    loudness: 100,
  })
})

it('plays notes between the steps', async () => {
  const midi = await play({
    clips: [bass(note(1.5, 0.25), note(1.75, 1), note(4.25, 0.5))],
    steps: 6,
  })

  expect(short(midi)).toEqual([
    ['on', 40, 1.5],
    ['off', 40, 1.75],
    ['on', 40, 1.75],
    ['off', 40, 2.75],
    ['on', 40, 4.25],
    ['off', 40, 4.75],
  ])
})

it('plays clips of a part one after the other, and then ends', async () => {
  const midi = await play({
    clips: [bass(note(0, 1)), bass(note(12, 99, 41))],
    loop: false,
    steps: 50,
  })

  expect(short(midi)).toEqual([
    ['on', 40, 0],
    ['off', 40, 1],
    ['on', 41, 28],
    ['off', 41, 32],
  ])
})

it('plays a change in the same round, and never a note that was deleted', async () => {
  const midi = await play({
    clips: [bass(note(0, 1), note(8, 1))],
    steps: 25,
    events: [
      [4.5, ({ setClips }) => setClips([bass(note(0, 1), note(6, 1, 50))])],
    ],
  })

  expect(short(midi)).toEqual([
    ['on', 40, 0],
    ['off', 40, 1],
    ['on', 50, 6],
    ['off', 50, 7],
    ['on', 40, 16],
    ['off', 40, 17],
    ['on', 50, 22],
    ['off', 50, 23],
  ])
})

it('ends what sounds when it stops, and begins again from the start', async () => {
  const midi = await play({
    clips: [bass(note(0, 1), note(2, 8), note(3.5, 1, 41))],
    steps: 16,
    events: [
      [4.2, ({ setPlaying }) => setPlaying(false)],
      [10, ({ setPlaying }) => setPlaying(true)],
    ],
  })
  const stopped = midi.filter(({ at }) => at > 4 * STEP && at < 9 * STEP)

  expect(stopped.map(({ kind }) => kind)).toEqual(['off', 'off'])
  // The first round again, a little after step 10.
  expect(midi.at(6)).toMatchObject({ kind: 'on', note: 40 })
  expect(steps(midi.at(6)?.at ?? 0)).toBeCloseTo(10, 1)
  expectNoHangingNote(midi.filter(({ at }) => at < 9 * STEP))
})

it('holds a note for its steps when the tempo changes', async () => {
  const midi = await play({
    clips: [bass(note(0, 8))],
    steps: 9,
    events: [[3.5, ({ setTempo }) => setTempo(TEMPO * 2)]],
  })

  expect(midi.map(({ kind }) => kind)).toEqual(['on', 'off'])
  // Four steps, and four more in half the time.
  expect(steps(midi[1]?.at ?? 0)).toBeCloseTo(6, 1)
})

it('leaves no note hanging, whatever happens', async () => {
  let seed = 7
  const random = (max: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % max
  }
  const anyClip = () =>
    bass(
      ...Array.from({ length: 6 }, () =>
        note(random(64) / 4, (1 + random(40)) / 4, 40 + random(3))
      )
    )
  const midi = await play({
    clips: [anyClip()],
    steps: 200,
    events: [
      ...Array.from({ length: 60 }, (_, i): [number, (c: Controls) => void] => {
        const at = i * 3 + random(300) / 100
        const what = random(4)
        return [
          at,
          (take) => {
            if (what === 0) take.setClips([anyClip()])
            else if (what === 1) take.setTempo(60 + random(120))
            else take.setPlaying(what === 2)
          },
        ]
      }),
      [190, (take) => take.setPlaying(false)],
    ],
  })

  expect(midi.length).toBeGreaterThan(50)
  expectNoHangingNote(midi)
})

it('plays a sliding window with `from` and lets notes ring across the boundary', async () => {
  const [clips, setClips] = createSignal<Clip[]>([bass(note(14, 4, 43))])
  const [from, setFrom] = createSignal(0)
  const midi: Midi[] = []

  await renderChannels(
    24 * STEP,
    () => {
      // Slide to bar 1 right at bar 1, while note 43 (14..18) is still ringing.
      getContext().setTimeout(() => {
        setClips([bass(note(4, 2, 45))])
        setFrom(1)
        flush()
      }, 15.5 * STEP)
      return (
        <Clock tempo={TEMPO} playing>
          <Sequencer
            clips={clips()}
            from={from()}
            loop={false}
            to={{ play: (message) => midi.push(message) }}
          />
        </Clock>
      )
    },
    { channels: 1 }
  )

  expect(short(midi)).toEqual([
    ['on', 43, 14],
    ['off', 43, 18],
    ['on', 45, 20],
    ['off', 45, 22],
  ])
})

it('supports a per-bar tempo function and starting at a given step', async () => {
  const midi: Midi[] = []
  await renderChannels(
    8 * STEP,
    () => (
      <Clock
        tempo={(bar) => (bar >= 1 ? TEMPO * 2 : TEMPO)}
        playing
        startAt={14}
      >
        <Sequencer
          clips={[bass(note(14, 2, 40)), bass(note(0, 4, 42))]}
          loop={false}
          to={{ play: (message) => midi.push(message) }}
        />
      </Clock>
    ),
    { channels: 1 }
  )

  expect(short(midi)).toEqual([
    ['on', 40, 0],
    ['off', 40, 2],
    ['on', 42, 2],
    // Four steps in bar 1 at double tempo = 2 steps at TEMPO.
    ['off', 42, 4],
  ])
})

it('ends a stale same-pitch note before retriggering and never emits a premature off', async () => {
  // Cross-step overlap: first runs 0..3, second starts at 1 and runs 1..4.
  const cross = await play({
    clips: [bass(note(0, 3, 40), note(1, 3, 40))],
    loop: false,
    steps: 6,
  })
  expect(short(cross)).toEqual([
    ['on', 40, 0],
    ['off', 40, 1],
    ['on', 40, 1],
    ['off', 40, 4],
  ])
  expectNoHangingNote(cross)

  // Same-step overlap: first runs 0..0.8, second starts at 0.3 and runs 0.3..1.3.
  const sameStep = await play({
    clips: [bass(note(0, 0.8, 40), note(0.3, 1, 40))],
    loop: false,
    steps: 3,
  })
  expect(short(sameStep)).toEqual([
    ['on', 40, 0],
    ['off', 40, 0.3],
    ['on', 40, 0.3],
    ['off', 40, 1.3],
  ])
  expectNoHangingNote(sameStep)
})
