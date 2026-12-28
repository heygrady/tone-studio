import {
  disposeNode,
  safeRamp,
  trackNodeCreated,
  withoutRamps,
} from '@heygrady/tone-core/nodes'
import { Rng } from '@heygrady/tone-math'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import { EFFECT_NOTES, type EffectVoice } from './profiles/riserFx.js'
import type { EffectsProfile } from './profiles/types.js'
import { rightNow } from './rightNow.js'

/** `tone` turns the highs this far up and down, in dB. */
const TONE_REACH = 12
/** What is higher than this gets brighter with `tone`, in Hz. */
const TONE_FROM = 2200
/** What is lower than this stays in the middle, in Hz. */
const WIDE_FROM = 180
/** `space` adds this much of the wide chorus signal. */
const SPACE_REACH = 1.25
/** `decay` scales effect length by this factor at extremes. */
const DECAY_REACH = 2
/** Default tempo used when calculating bar-aligned FX durations. */
const DEFAULT_TEMPO = 120
/** Maximum effect duration, in seconds. */
const MAX_DURATION = 12
/** Inharmonic square ratios for metallic reverse-cymbal texture. */
const METAL = [1, 1.483, 1.932, 2.546, 2.63, 3.897]
/** Hard upper bound on concurrent one-shot FX sources (strict O(1) memory). */
const MAX_ACTIVE_FX = 8

export interface EffectsOptions {
  /** Beats per minute for tempo-synced 2-bar risers and 1-bar swells. Default 120. */
  tempo?: number | undefined
}

export interface EffectsInstrument extends Instrument {
  /** Update the active tempo (BPM) so upcoming risers/swells land on barlines. */
  setTempo: (bpm: number) => void
}

/** Normalize a buffer to peak `target` with a short tail fadeout. */
function finalize(
  samples: Float32Array,
  rate: number,
  fadeSeconds: number,
  target = 0.92
): Float32Array {
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  const gain = peak > 0 ? target / peak : 1
  const fadeSamples = Math.max(1, Math.round(fadeSeconds * rate))
  const total = samples.length
  for (let i = 0; i < total; i++) {
    const tail = Math.min(1, (total - i) / fadeSamples)
    samples[i] = (samples[i] ?? 0) * gain * tail
  }
  return samples
}

/** Deep cinematic sub-boom drop impact (MIDI 48). */
function makeBoom(rate: number, longer: number): Float32Array {
  const duration = Math.min(MAX_DURATION, 2.4 * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-boom')

  // Two-pole lowpass at 320 Hz for the impact thud noise layer.
  const g = Math.tan((Math.PI * 320) / rate)
  const a1 = 1 / (1 + g * (g + Math.SQRT2))
  let low = 0
  let band = 0

  let phase = 0
  const subDecay = 0.9 * longer
  const thudDecay = 0.16 * longer
  const attack = 0.005

  for (let i = 0; i < total; i++) {
    const t = i / rate
    const freq = 28 + (94 - 28) * Math.exp(-t / 0.22)
    phase += freq / rate
    const sub = Math.sin(2 * Math.PI * phase) * Math.exp(-t / subDecay)

    const white = rng.next() * 2 - 1
    const v3 = white - low
    const v1 = a1 * (band + g * v3)
    const v2 = low + g * v1
    band = 2 * v1 - band
    low = 2 * v2 - low
    const thud = v2 * Math.exp(-t / thudDecay) * 0.65

    const env = Math.min(1, t / attack)
    samples[i] = Math.tanh((sub + thud) * 1.45) * env
  }
  return finalize(samples, rate, 0.03)
}

/** 2-bar filtered white-noise riser sweep (MIDI 60). */
function makeRiser(
  rate: number,
  longer: number,
  tempo = DEFAULT_TEMPO
): Float32Array {
  const twoBarsSeconds = (8 * 60) / Math.max(40, Math.min(240, tempo))
  const duration = Math.min(MAX_DURATION, twoBarsSeconds * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-riser')

  const k = 1 / 2.6 // moderate resonance
  let ic1eq = 0
  let ic2eq = 0
  let sheenPhase = 0

  for (let i = 0; i < total; i++) {
    const progress = i / total
    // Exponential sweep from 220 Hz to 8500 Hz
    const cutoff = Math.min(rate * 0.42, 220 * (8500 / 220) ** progress)
    const g = Math.tan((Math.PI * cutoff) / rate)
    const a1 = 1 / (1 + g * (g + k))
    const a2 = g * a1
    const a3 = g * a2

    const white = rng.next() * 2 - 1
    const v3 = white - ic2eq
    const v1 = a1 * ic1eq + a2 * v3
    const v2 = ic2eq + a2 * ic1eq + a3 * v3
    ic1eq = 2 * v1 - ic1eq
    ic2eq = 2 * v2 - ic2eq

    // Blend resonant bandpass and lowpass for a lush sweep
    const filtered = v1 * 0.7 + v2 * 0.45

    // Subtle rising harmonic sheen
    const sheenFreq = 110 * 8 ** progress
    sheenPhase += sheenFreq / rate
    const sheen = Math.sin(2 * Math.PI * sheenPhase) * 0.14

    const swell = progress ** 2.2
    samples[i] = (filtered + sheen) * swell
  }
  return finalize(samples, rate, 0.025)
}

/** 1-bar reverse-cymbal swell (MIDI 62). */
function makeSwell(
  rate: number,
  longer: number,
  tempo = DEFAULT_TEMPO
): Float32Array {
  const oneBarSeconds = (4 * 60) / Math.max(40, Math.min(240, tempo))
  const duration = Math.min(MAX_DURATION, oneBarSeconds * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-swell')

  const waves = METAL.map((ratio) => ({
    step: (ratio * 380) / rate,
    phase: rng.next(),
  }))

  let ic1eq = 0
  let ic2eq = 0
  const k = 1 / 1.4

  for (let i = 0; i < total; i++) {
    const progress = i / total
    let metal = 0
    for (const wave of waves) {
      wave.phase = (wave.phase + wave.step) % 1
      metal += wave.phase < 0.5 ? 1 : -1
    }
    metal /= waves.length

    const noise = rng.next() * 2 - 1
    const raw = metal * 0.55 + noise * 0.45

    // Sweeping high-band filter opening from 1400 Hz to 10000 Hz
    const cutoff = Math.min(rate * 0.42, 1400 * (10000 / 1400) ** progress)
    const g = Math.tan((Math.PI * cutoff) / rate)
    const a1 = 1 / (1 + g * (g + k))
    const a2 = g * a1
    const a3 = g * a2
    const v3 = raw - ic2eq
    const v1 = a1 * ic1eq + a2 * v3
    const v2 = ic2eq + a2 * ic1eq + a3 * v3
    ic1eq = 2 * v1 - ic1eq
    ic2eq = 2 * v2 - ic2eq
    const highpass = raw - k * v1 - v2

    // Reverse-exponential swell envelope
    const env = Math.exp(-4.5 * (1 - progress))
    samples[i] = (v1 * 0.5 + highpass * 0.5) * env
  }
  return finalize(samples, rate, 0.02)
}

/** Synthesize a deterministic one-shot effect buffer for a voice. */
export function makeEffect(
  voice: EffectVoice,
  rate: number,
  longer = 1,
  tempo = DEFAULT_TEMPO
): Float32Array {
  if (voice === 'boom') return makeBoom(rate, longer)
  if (voice === 'riser') return makeRiser(rate, longer, tempo)
  return makeSwell(rate, longer, tempo)
}

function voiceForNote(
  note: number,
  range: readonly [number, number]
): EffectVoice | undefined {
  if (note < range[0] || note > range[1]) return undefined
  if (note === EFFECT_NOTES.boom || note <= 54) return 'boom'
  if (note === EFFECT_NOTES.swell || note >= 61) return 'swell'
  return 'riser'
}

/**
 * Cinematic transition FX rack: triggers deterministic pre-rendered buffers
 * for sub-boom (MIDI 48), 2-bar noise riser (MIDI 60), and 1-bar reverse
 * cymbal swell (MIDI 62).
 */
export function createEffects(
  profile: EffectsProfile,
  options: EffectsOptions = {}
): EffectsInstrument {
  const color = createColor()
  const toneFilter = new Tone.Filter({
    type: 'highshelf',
    frequency: TONE_FROM,
  })
  const highs = new Tone.Filter({ type: 'highpass', frequency: WIDE_FROM })
  const chorus = new Tone.Chorus({
    frequency: 0.6,
    delayTime: 4.5,
    depth: 0.65,
    spread: 180,
    wet: 1,
  }).start()
  const wide = new Tone.Gain(0)
  const output = new Tone.Volume(profile.level)

  toneFilter.connect(color.input)
  color.output.connect(output)
  color.output.chain(highs, chorus, wide, output)

  const { sampleRate } = Tone.getContext()
  let longer = 1
  let currentTempo = options.tempo ?? DEFAULT_TEMPO
  const cache = new Map<
    EffectVoice,
    { buffer: Tone.ToneAudioBuffer; longer: number; tempo: number }
  >()
  const activeSources = new Set<Tone.ToneBufferSource>()

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      const gain = (value * 2 - 1) * TONE_REACH
      safeRamp(toneFilter.gain, gain, over, rightNow())
    },
    decay(value) {
      longer = DECAY_REACH ** (value * 2 - 1)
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
      if (midi.kind === 'off') return
      const voice = voiceForNote(midi.note, profile.range)
      if (voice === undefined) return
      let entry = cache.get(voice)
      if (
        entry === undefined ||
        entry.longer !== longer ||
        entry.tempo !== currentTempo
      ) {
        entry?.buffer.dispose()
        const buffer = Tone.ToneAudioBuffer.fromArray(
          makeEffect(voice, sampleRate, longer, currentTempo)
        )
        entry = { buffer, longer, tempo: currentTempo }
        cache.set(voice, entry)
      }
      while (activeSources.size >= MAX_ACTIVE_FX) {
        const oldest = activeSources.values().next().value
        if (oldest === undefined) break
        activeSources.delete(oldest)
        oldest.onended = () => {}
        try {
          oldest.stop(midi.at)
        } catch {
          // Ignore if already stopped.
        }
        disposeNode(oldest)
      }
      const source = new Tone.ToneBufferSource({
        url: entry.buffer,
        fadeOut: 0.02,
      }).connect(toneFilter)
      trackNodeCreated()
      activeSources.add(source)
      source.onended = () => {
        activeSources.delete(source)
        disposeNode(source)
      }
      source.start(midi.at, 0, undefined, (midi.loudness / 110) ** 1.4)
    },
    setTempo(bpm) {
      const clamped = Math.max(40, Math.min(240, bpm))
      if (clamped === currentTempo) return
      currentTempo = clamped
      for (const entry of cache.values()) entry.buffer.dispose()
      cache.clear()
    },
    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    dispose() {
      for (const source of activeSources) {
        source.onended = () => {}
        disposeNode(source)
      }
      activeSources.clear()
      for (const entry of cache.values()) entry.buffer.dispose()
      cache.clear()
      color.dispose()
      for (const node of [toneFilter, highs, chorus, wide, output]) {
        disposeNode(node)
      }
    },
  }
}
