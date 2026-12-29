import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import { clampMidiNote, midiToFrequency } from '@heygrady/tone-midi'
import * as Tone from 'tone'
import type { SynthProfile } from './profiles/types.js'
import { rightNow } from './rightNow.js'

/** `tone` moves the filter this far up and down, in cents: two octaves. */
const TONE_REACH = 2400
/** `decay` makes notes this much shorter or longer. */
const DECAY_REACH = 4
/**
 * Seconds that a note lasts at least. Tone.js does not end a note in the moment
 * it starts, and then it sounds forever.
 */
const SHORTEST = 0.01

const hz = (note: number) => midiToFrequency(clampMidiNote(note))

/** One note of a synth at a time: waves → filter → level. */
export interface Voice {
  /** @param slide - Seconds to get there from the note before */
  start: (at: number, note: number, loudness: number, slide?: number) => void
  /** Go to another note without starting it */
  slideTo: (at: number, note: number, seconds: number) => void
  end: (at: number) => void
  turnTone: (value: number, over: number) => void
  turnDecay: (value: number) => void
  dispose: () => void
}

export function createVoice(
  profile: SynthProfile,
  output: Tone.ToneAudioNode
): Voice {
  const {
    oscillator,
    fm,
    filter: opening,
    loudness,
    velocityFilter = 0,
    drift,
    vibrato,
  } = profile

  const saws =
    fm !== undefined
      ? new Tone.FMOscillator({
          type: oscillator.type,
          modulationType: 'sine',
          harmonicity: fm.harmonicity,
          modulationIndex: fm.modulationIndex,
          volume: -6,
        })
      : new Tone.FatOscillator({
          type: oscillator.type,
          count: oscillator.copies,
          spread: oscillator.spread,
        })
  const sub =
    profile.sub === undefined
      ? undefined
      : new Tone.Oscillator({ type: 'sine', volume: profile.sub })
  const shimmer =
    profile.shimmer === undefined
      ? undefined
      : new Tone.Oscillator({ type: 'sine', volume: profile.shimmer })
  const driftLfo =
    drift === undefined
      ? undefined
      : new Tone.LFO({
          frequency: drift.rate,
          min: -drift.depth,
          max: drift.depth,
        })
  const vibratoOsc =
    vibrato === undefined
      ? undefined
      : new Tone.Oscillator({ type: 'sine', frequency: vibrato.rate })
  const vibratoGain = vibrato === undefined ? undefined : new Tone.Gain(0)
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

  cutoff.connect(filter.frequency)
  driftLfo?.connect(saws.detune)
  if (vibratoOsc !== undefined && vibratoGain !== undefined) {
    vibratoOsc.connect(vibratoGain)
    vibratoGain.connect(saws.detune)
  }
  saws.connect(filter)
  sub?.connect(filter)
  shimmer?.connect(filter)
  filter.chain(level, output)
  // They run all the time, like in an analog synth. A new note never cuts a
  // wave off in the middle, so it does not click.
  saws.start(0)
  sub?.start(0)
  shimmer?.start(0)
  driftLfo?.start(0)
  vibratoOsc?.start(0)
  let started = 0

  const slideTo: Voice['slideTo'] = (at, note, seconds) => {
    for (const [source, pitch] of [
      [saws, hz(note)],
      [sub, hz(note) / 2],
      [shimmer, hz(note) * 2],
    ] as const) {
      if (source === undefined) continue
      if (seconds === 0) {
        source.frequency.cancelScheduledValues(at)
        source.frequency.setValueAtTime(pitch, at)
      } else {
        try {
          source.frequency.cancelAndHoldAtTime(at)
        } catch {
          source.frequency.cancelScheduledValues(at)
        }
        source.frequency.exponentialRampTo(pitch, seconds, at)
      }
    }
  }

  return {
    slideTo,
    start(at, note, strength, slide = 0) {
      slideTo(at, note, slide)
      started = at
      const { pitchEnv } = profile
      if (
        pitchEnv !== undefined &&
        slide === 0 &&
        pitchEnv.amount !== 0 &&
        pitchEnv.decay > 0
      ) {
        const mult = 2 ** (pitchEnv.amount / 12)
        const baseHz = hz(note)
        for (const [source, pitch] of [
          [saws, baseHz],
          [sub, baseHz / 2],
          [shimmer, baseHz * 2],
        ] as const) {
          if (source === undefined) continue
          source.frequency.cancelScheduledValues(at)
          source.frequency.setValueAtTime(pitch * mult, at)
          source.frequency.exponentialRampToValueAtTime(
            pitch,
            at + pitchEnv.decay
          )
        }
      }
      const vel = Math.min(1, Math.max(0, strength / 127))
      const filterVel =
        velocityFilter > 0
          ? Math.min(
              1.25,
              Math.max(
                0.1,
                1 - velocityFilter + velocityFilter * (strength / 100)
              )
            )
          : 1
      level.triggerAttack(at, vel)
      cutoff.triggerAttack(at, filterVel)
      if (vibrato !== undefined && vibratoGain !== undefined) {
        vibratoGain.gain.cancelScheduledValues(at)
        vibratoGain.gain.setValueAtTime(0, at)
        vibratoGain.gain.setValueAtTime(0, at + vibrato.delay)
        vibratoGain.gain.linearRampToValueAtTime(
          vibrato.depth,
          at + vibrato.delay + 0.25
        )
      }
    },
    end(at) {
      const last = Math.max(at, started + SHORTEST)
      level.triggerRelease(last)
      cutoff.triggerRelease(last)
      if (vibratoGain !== undefined) {
        vibratoGain.gain.cancelScheduledValues(last)
        vibratoGain.gain.linearRampToValueAtTime(0, last + 0.05)
      }
    },
    turnTone(value, over) {
      const cents = (value * 2 - 1) * TONE_REACH
      safeRamp(filter.detune, cents, over, rightNow())
    },
    turnDecay(value) {
      const factor = DECAY_REACH ** (value * 2 - 1)
      level.decay = loudness.decay * factor
      level.release = loudness.release * factor
      cutoff.decay = opening.decay * factor
      cutoff.release = opening.release * factor
    },
    dispose() {
      for (const node of [
        saws,
        sub,
        shimmer,
        driftLfo,
        vibratoOsc,
        vibratoGain,
        filter,
        cutoff,
        level,
      ]) {
        if (node) disposeNode(node)
      }
    },
  }
}
