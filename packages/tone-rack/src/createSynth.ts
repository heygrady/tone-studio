import { disposeNode, safeRamp, withoutRamps } from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import { createVoice, type Voice } from './createVoice.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import type { SynthProfile } from './profiles/types.js'
import { rightNow } from './rightNow.js'

/** What is lower than this stays in the middle, in Hz. */
const WIDE_FROM = 220
/** `space` adds this much of the wide sound. */
const SPACE_REACH = 0.9

/** Plays notes on voices. The range is checked before. */
interface Hands {
  start: (at: number, note: number, loudness: number) => void
  end: (at: number, note: number) => void
}

/**
 * One voice: the last key that was pressed. When it is let go, the one before
 * sounds again if it is still held.
 */
function playOneNote(voice: Voice, glide: number): Hands {
  /** The notes that are held, the newest last. One may be in here twice. */
  const held: number[] = []

  return {
    start(at, note, loudness) {
      voice.start(at, note, loudness, held.length > 0 ? glide : 0)
      held.push(note)
    },
    end(at, note) {
      const index = held.lastIndexOf(note)
      if (index < 0) return
      const wasSounding = index === held.length - 1
      held.splice(index, 1)
      const before = held.at(-1)
      if (before === undefined) voice.end(at)
      else if (wasSounding) voice.slideTo(at, before, glide)
    },
  }
}

/** Many voices: each note takes the one that has been free for the longest. */
function playChords(voices: readonly Voice[]): Hands {
  const seats = voices.map((voice) => ({
    voice,
    note: undefined as number | undefined,
    /** When its note started, or ended if none is held */
    since: -1,
  }))

  return {
    start(at, note, loudness) {
      const free = seats.filter((seat) => seat.note === undefined)
      const seat = (free.length > 0 ? free : seats).reduce((oldest, next) =>
        next.since < oldest.since ? next : oldest
      )
      Object.assign(seat, { note, since: at })
      seat.voice.start(at, note, loudness)
    },
    end(at, note) {
      const seat = seats
        .filter((own) => own.note === note)
        .toSorted((a, b) => a.since - b.since)
        .at(0)
      if (seat === undefined) return
      Object.assign(seat, { note: undefined, since: at })
      seat.voice.end(at)
    },
  }
}

/**
 * A synth. With one voice, a new note takes over from the one before, and slides
 * if that one is still held. With more, it plays chords.
 *
 * ```
 * voices → color ─┬──────────────→ output
 *                 └→ highs → chorus ─┘
 * ```
 */
export function createSynth(profile: SynthProfile): Instrument {
  const { range, voices: count = 1, glide = 0 } = profile
  const color = createColor()
  const highs = new Tone.Filter({ type: 'highpass', frequency: WIDE_FROM })
  // The movement of a chorus has to be started, or it is only a delay.
  const chorus = new Tone.Chorus({
    frequency: 0.7,
    delayTime: 4,
    depth: 0.6,
    wet: 1,
  }).start()
  const wide = new Tone.Gain(0)
  const output = new Tone.Volume(profile.level)
  color.output.connect(output)
  color.output.chain(highs, chorus, wide, output)

  const first = createVoice(profile, color.input)
  const voices = [
    first,
    ...Array.from({ length: count - 1 }, () =>
      createVoice(profile, color.input)
    ),
  ]
  const hands = count === 1 ? playOneNote(first, glide) : playChords(voices)

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone: (value, over) => {
      for (const voice of voices) voice.turnTone(value, over)
    },
    decay: (value) => {
      for (const voice of voices) voice.turnDecay(value)
    },
    color: color.turn,
    space(value, over) {
      safeRamp(wide.gain, value * SPACE_REACH, over, rightNow())
    },
  }
  withoutRamps(() => {
    for (const knob of KNOBS) turns[knob](PLAIN_KNOBS[knob], 0)
  })

  return {
    play(midi) {
      const { at, note } = midi
      if (note < range[0] || note > range[1]) return
      if (midi.kind === 'on') hands.start(at, note, midi.loudness)
      else hands.end(at, note)
    },
    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    dispose() {
      for (const voice of voices) voice.dispose()
      color.dispose()
      for (const node of [highs, chorus, wide, output]) disposeNode(node)
    },
  }
}
