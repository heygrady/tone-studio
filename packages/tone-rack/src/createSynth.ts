import { disposeNode, safeRamp, withoutRamps } from '@heygrady/tone-core/nodes'
import { midiToFrequency, clampMidiNote } from '@heygrady/tone-midi'
import * as Tone from 'tone'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import type { SynthProfile } from './profiles/types.js'

/** `tone` moves the filter this far up and down, in cents: two octaves. */
const TONE_REACH = 2400
/** `decay` makes notes this much shorter or longer. */
const DECAY_REACH = 4
/** How hard `color` pushes the sound into the shaper, in dB: clean to rough. */
const COLOR_REACH = [-12, 15] as const
/** About how strong the sound is there on average, from 0 to 1. */
const USUAL_LEVEL = 0.25
/** What the shaper can take. More than its input would be cut off. */
const HEADROOM = 16
/**
 * Seconds that a note lasts at least. Tone.js does not end a note in the moment
 * it starts, and then it sounds forever.
 */
const SHORTEST = 0.01
/** What is lower than this stays in the middle, in Hz. */
const WIDE_FROM = 220
/** `space` adds this much of the wide sound. */
const SPACE_REACH = 0.9

const hz = (note: number) => midiToFrequency(clampMidiNote(note))

/**
 * A synth that plays one note at a time: the last key that was pressed. When it
 * is let go, the one before sounds again if it is still held.
 *
 * ```
 * saws ─┐
 *       ├→ filter → level → shaper ─┬──────────────→ output
 * sub ──┘                           └→ highs → chorus ─┘
 * ```
 */
export function createSynth(profile: SynthProfile): Instrument {
  const { oscillator, filter: opening, loudness, range } = profile

  const saws = new Tone.FatOscillator({
    type: oscillator.type,
    count: oscillator.copies,
    spread: oscillator.spread,
  })
  const sub = new Tone.Oscillator({ type: 'sine', volume: profile.sub })
  const filter = new Tone.Filter({
    type: 'lowpass',
    rolloff: -24,
    Q: opening.resonance,
  })
  const cutoff = new Tone.FrequencyEnvelope({
    attack: opening.attack,
    decay: opening.decay,
    sustain: opening.sustain,
    release: opening.release,
    baseFrequency: opening.closed,
    octaves: opening.octaves,
    exponent: 2,
  })
  const level = new Tone.AmplitudeEnvelope(loudness)
  const push = new Tone.Gain(1)
  const shaper = new Tone.WaveShaper((x) => Math.tanh(x * HEADROOM), 8193)
  const pull = new Tone.Gain(1)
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

  cutoff.connect(filter.frequency)
  saws.connect(filter)
  sub.connect(filter)
  filter.chain(level, push, shaper, pull, output)
  pull.chain(highs, chorus, wide, output)
  // They run all the time, like in an analog synth. A new note never cuts a
  // wave off in the middle, so it does not click.
  saws.start(0)
  sub.start(0)

  /** The notes that are held, the newest last. One may be in here twice. */
  const held: number[] = []
  let started = 0

  const slideTo = (note: number, at: number, seconds: number) => {
    for (const [source, pitch] of [
      [saws, hz(note)],
      [sub, hz(note) / 2],
    ] as const) {
      source.frequency.cancelAndHoldAtTime(at)
      if (seconds === 0) source.frequency.setValueAtTime(pitch, at)
      else source.frequency.exponentialRampTo(pitch, seconds, at)
    }
  }

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      safeRamp(
        filter.detune,
        (value * 2 - 1) * TONE_REACH,
        over,
        Tone.immediate()
      )
    },
    decay(value) {
      const factor = DECAY_REACH ** (value * 2 - 1)
      level.decay = loudness.decay * factor
      level.release = loudness.release * factor
      cutoff.decay = opening.decay * factor
      cutoff.release = opening.release * factor
    },
    color(value, over) {
      const [clean, rough] = COLOR_REACH
      const pushed = Tone.dbToGain(clean + value * (rough - clean))
      safeRamp(push.gain, pushed / HEADROOM, over, Tone.immediate())
      // Takes back what the push adds, so that the knob is not a volume.
      const back = USUAL_LEVEL / Math.tanh(pushed * USUAL_LEVEL)
      safeRamp(pull.gain, back, over, Tone.immediate())
    },
    space(value, over) {
      safeRamp(wide.gain, value * SPACE_REACH, over, Tone.immediate())
    },
  }
  withoutRamps(() => {
    for (const knob of KNOBS) turns[knob](PLAIN_KNOBS[knob], 0)
  })

  return {
    play(midi) {
      const { note, at } = midi
      if (note < range[0] || note > range[1]) return

      if (midi.kind === 'on') {
        slideTo(note, at, held.length > 0 ? profile.glide : 0)
        held.push(note)
        started = at
        level.triggerAttack(at, midi.loudness / 127)
        cutoff.triggerAttack(at)
        return
      }

      const index = held.lastIndexOf(note)
      if (index < 0) return
      const wasSounding = index === held.length - 1
      held.splice(index, 1)
      const before = held.at(-1)
      if (before === undefined) {
        const end = Math.max(at, started + SHORTEST)
        level.triggerRelease(end)
        cutoff.triggerRelease(end)
      } else if (wasSounding) slideTo(before, at, profile.glide)
    },

    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },

    output,

    dispose() {
      for (const node of [
        saws,
        sub,
        filter,
        cutoff,
        level,
        push,
        shaper,
        pull,
        highs,
        chorus,
        wide,
        output,
      ]) {
        disposeNode(node)
      }
    },
  }
}
