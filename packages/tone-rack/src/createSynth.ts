import {
  createParallelBlend,
  disposeNode,
  type ParallelBlend,
  withoutRamps,
} from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import { createEnsemble, type Ensemble } from './createEnsemble.js'
import { createVoice, type Voice } from './createVoice.js'
import { resolveVoiceBudget } from './engineBudget.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import type { SynthProfile } from './profiles/types.js'

/** What is lower than this stays bone-dry mono in the center, in Hz. */
const WIDE_FROM = 180
/** Maximum equal-power wet blend on the stereo branch when `space = 1`. */
const SPACE_WET_MAX = 0.55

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
      // FIFO removal so ending an overlapping older note never kills the newer one.
      const index = held.indexOf(note)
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
  const { range, glide = 0 } = profile
  const resolved = resolveVoiceBudget({
    voices: profile.voices ?? 1,
    copies: profile.oscillator.copies,
    ensemble: profile.ensemble,
  })
  const count = resolved.voices
  const deliveredProfile: SynthProfile =
    resolved.copies === profile.oscillator.copies
      ? profile
      : {
          ...profile,
          oscillator: { ...profile.oscillator, copies: resolved.copies },
        }
  const color = createColor()
  const highpass =
    profile.highpass !== undefined
      ? new Tone.Filter({
          type: 'highpass',
          frequency: profile.highpass,
          Q: 0.7,
        })
      : undefined
  const chorusSettings = profile.chorus
  const spaceWetMax =
    resolved.ensemble !== undefined
      ? 0.46
      : chorusSettings !== undefined
        ? Math.min(0.6, Math.max(0.4, chorusSettings.wet * 0.9))
        : SPACE_WET_MAX
  const output = new Tone.Volume(profile.level)
  const voiceTarget = highpass ?? color.input
  if (highpass !== undefined) highpass.connect(color.input)

  // Unity-compensated equal-power dry/wet blend: dry stays 100% pure and
  // phase-coherent while the lazy-allocated wet branch high-passes at 180 Hz
  // so sub-bass stays mono and `space: 0 -> 1` never jumps +4.5..+6 dB.
  const spaceBlend: ParallelBlend = createParallelBlend({ initialWet: 0 })
  color.output.connect(spaceBlend.input)
  spaceBlend.output.connect(output)

  // Lazy-allocate the stereo chorus/ensemble LFO branch only when `space > 0`
  // so mono bass and dry channels never run idle LFOs.
  let highs: Tone.Filter | undefined
  let chorus: Tone.Chorus | undefined
  let ensemble: Ensemble | undefined
  let wideWired = false
  const ensureWideBranch = (): void => {
    if (wideWired) return
    wideWired = true
    highs = new Tone.Filter({ type: 'highpass', frequency: WIDE_FROM })
    if (resolved.ensemble !== undefined) {
      ensemble = createEnsemble(resolved.ensemble, 1)
      spaceBlend.wetSend.chain(highs, ensemble.input)
      ensemble.output.connect(spaceBlend.wetReturn)
    } else {
      chorus = new Tone.Chorus({
        frequency: chorusSettings?.frequency ?? 0.7,
        delayTime: chorusSettings?.delayTime ?? 4,
        depth: chorusSettings?.depth ?? 0.6,
        spread: 180,
        wet: 1,
      }).start()
      spaceBlend.wetSend.chain(highs, chorus, spaceBlend.wetReturn)
    }
  }

  const first = createVoice(deliveredProfile, voiceTarget)
  const voices = [
    first,
    ...Array.from({ length: count - 1 }, () =>
      createVoice(deliveredProfile, voiceTarget)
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
      if (value <= 0 && !wideWired) return
      ensureWideBranch()
      spaceBlend.setWet(value * spaceWetMax, over)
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
      ensemble?.dispose()
      spaceBlend.dispose()
      color.dispose()
      for (const node of [highpass, highs, chorus, output]) {
        if (node !== undefined) disposeNode(node)
      }
    },
  }
}
