import {
  createParallelBlend,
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
/** Maximum equal-power wet blend on the wide air path when `space = 1`. */
const SPACE_WET_MAX = 0.72
/** `decay` scales effect length by this factor at extremes. */
const DECAY_REACH = 2
/** Default reference tempo (BPM) for cached bar-aligned FX buffers. */
const DEFAULT_TEMPO = 120
/** Default tonic MIDI note (A1 = 55 Hz). */
const DEFAULT_ROOT_MIDI = 33
/** Maximum effect duration, in seconds. */
const MAX_DURATION = 12
/** Inharmonic square ratios for metallic reverse-cymbal & impact textures. */
const METAL = [1, 1.483, 1.932, 2.546, 2.63, 3.897]
/** Hard upper bound on concurrent one-shot FX sources (strict O(1) memory). */
const MAX_ACTIVE_FX = 8
/** Hard upper bound on cached PCM buffers (prevents unbounded growth across keys). */
const MAX_CACHE_ENTRIES = 24
/** Quantize decay knob into 5% buckets so micro-tweaks never thrash buffer synthesis. */
const DECAY_QUANT_STEPS = 20

/**
 * Fold any MIDI note / pitch class into the deep club sub-bass octave
 * `E1..D#2` (MIDI `28..39`, ~`41.2..77.8 Hz`).
 */
export function tonicSubHz(rootMidi = DEFAULT_ROOT_MIDI): number {
  const safe = Number.isFinite(rootMidi) ? rootMidi : DEFAULT_ROOT_MIDI
  const pc = ((Math.round(safe) % 12) + 12) % 12
  const midi = pc >= 4 ? 24 + pc : 36 + pc
  return 440 * 2 ** ((midi - 69) / 12)
}

function pitchClassOf(rootMidi: number): number {
  const safe = Number.isFinite(rootMidi) ? rootMidi : DEFAULT_ROOT_MIDI
  return ((Math.round(safe) % 12) + 12) % 12
}

function quantizeDecay(value: number): number {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.5))
  return Math.round(clamped * DECAY_QUANT_STEPS) / DECAY_QUANT_STEPS
}

export interface EffectsOptions {
  /** Beats per minute for tempo-synced risers, swells, and downlifters. Default 120. */
  tempo?: number | undefined
  /** Active song tonic MIDI note for key-locked sub-booms & tonal sweeps. Default 33 (A1). */
  rootMidi?: number | undefined
}

export interface EffectsStats {
  readonly cacheSize: number
  readonly synthCount: number
  readonly activeSources: number
}

export interface EffectsInstrument extends Instrument {
  /** Update the active tempo (BPM) with zero cache flush or main-thread stalls. */
  setTempo: (bpm: number) => void
  /** Update the active tonic MIDI note so booms and tonal sweeps lock to the song key. */
  setKey: (rootMidi: number) => void
  /** Bone-dry mono output carrying sub-booms and impact low-end punch. */
  readonly subOutput: Tone.ToneAudioNode
  /** Wide stereo output carrying risers, swells, downlifters, and impact air. */
  readonly airOutput: Tone.ToneAudioNode
  /** Diagnostic counters for cache reuse and bounded active-source cleanup. */
  readonly getStats: () => EffectsStats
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

/** Deep cinematic key-locked sub-boom drop impact (MIDI 48). */
function makeBoom(
  rate: number,
  longer: number,
  rootMidi = DEFAULT_ROOT_MIDI
): Float32Array {
  const duration = Math.min(MAX_DURATION, 2.4 * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-boom')

  // Two-pole lowpass at 320 Hz for the impact thud noise layer.
  const g = Math.tan((Math.PI * 320) / rate)
  const a1 = 1 / (1 + g * (g + Math.SQRT2))
  let low = 0
  let band = 0

  const tonicHz = tonicSubHz(rootMidi)
  const startHz = tonicHz * 2.4
  let phase = 0
  const subDecay = 0.9 * longer
  const thudDecay = 0.16 * longer
  const attack = 0.005

  for (let i = 0; i < total; i++) {
    const t = i / rate
    const freq = tonicHz + (startHz - tonicHz) * Math.exp(-t / 0.22)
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

/** Layered cinematic impact: key-locked sub punch + metallic shimmer tail (MIDI 50). */
function makeImpact(
  rate: number,
  longer: number,
  rootMidi = DEFAULT_ROOT_MIDI
): Float32Array {
  const duration = Math.min(MAX_DURATION, 2.2 * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-impact')

  const tonicHz = tonicSubHz(rootMidi)
  const startHz = tonicHz * 2.2
  let phase = 0
  const waves = METAL.map((ratio) => ({
    step: (ratio * 520) / rate,
    phase: rng.next(),
  }))

  // 2-pole SVF for metallic air wash
  const cutoff = Math.min(rate * 0.42, 4200)
  const g = Math.tan((Math.PI * cutoff) / rate)
  const k = 1 / 1.2
  const a1 = 1 / (1 + g * (g + k))
  const a2 = g * a1
  const a3 = g * a2
  let ic1eq = 0
  let ic2eq = 0

  const subDecay = 0.55 * longer
  const crackDecay = 0.06 * longer
  const tailDecay = 0.85 * longer

  for (let i = 0; i < total; i++) {
    const t = i / rate
    const freq = tonicHz + (startHz - tonicHz) * Math.exp(-t / 0.14)
    phase += freq / rate
    const sub = Math.sin(2 * Math.PI * phase) * Math.exp(-t / subDecay)

    let metal = 0
    for (const wave of waves) {
      wave.phase = (wave.phase + wave.step) % 1
      metal += wave.phase < 0.5 ? 1 : -1
    }
    metal /= waves.length

    const white = rng.next() * 2 - 1
    const rawAir = metal * 0.45 + white * 0.55
    const v3 = rawAir - ic2eq
    const v1 = a1 * ic1eq + a2 * v3
    const v2 = ic2eq + a2 * ic1eq + a3 * v3
    ic1eq = 2 * v1 - ic1eq
    ic2eq = 2 * v2 - ic2eq
    const highpass = rawAir - k * v1 - v2

    const crack = white * Math.exp(-t / crackDecay) * 0.7
    const tail = highpass * Math.exp(-t / tailDecay) * 0.42
    const env = Math.min(1, t / 0.002)
    samples[i] = Math.tanh((sub * 0.95 + crack + tail) * 1.35) * env
  }
  return finalize(samples, rate, 0.03)
}

/** 2-bar filtered white-noise riser sweep with key-locked harmonic sheen (MIDI 60). */
function makeRiser(
  rate: number,
  longer: number,
  tempo = DEFAULT_TEMPO,
  rootMidi = DEFAULT_ROOT_MIDI
): Float32Array {
  const twoBarsSeconds = (8 * 60) / Math.max(40, Math.min(240, tempo))
  const duration = Math.min(MAX_DURATION, twoBarsSeconds * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-riser')

  const k = 1 / 2.6 // moderate resonance
  const sheenBaseHz = tonicSubHz(rootMidi) * 2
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

    // Key-locked rising harmonic sheen (2*tonic -> 16*tonic)
    const sheenFreq = sheenBaseHz * 8 ** progress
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

/** 2-bar falling filtered noise wash with key-locked tonal release (MIDI 64). */
function makeDownlifter(
  rate: number,
  longer: number,
  tempo = DEFAULT_TEMPO,
  rootMidi = DEFAULT_ROOT_MIDI
): Float32Array {
  const twoBarsSeconds = (8 * 60) / Math.max(40, Math.min(240, tempo))
  const duration = Math.min(MAX_DURATION, twoBarsSeconds * longer)
  const total = Math.ceil(duration * rate)
  const samples = new Float32Array(total)
  const rng = new Rng('fx-downlifter')

  const k = 1 / 2.2
  const sheenTopHz = tonicSubHz(rootMidi) * 8
  let ic1eq = 0
  let ic2eq = 0
  let sheenPhase = 0
  const attack = Math.max(1, Math.round(0.015 * rate))

  for (let i = 0; i < total; i++) {
    const progress = i / total
    // Inverse exponential sweep from 9500 Hz down to 260 Hz
    const cutoff = Math.min(rate * 0.42, 9500 * (260 / 9500) ** progress)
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

    const filtered = v1 * 0.65 + v2 * 0.45

    // Key-locked falling tonal tail (8*tonic -> 2*tonic)
    const sheenFreq = sheenTopHz * 0.25 ** progress
    sheenPhase += sheenFreq / rate
    const sheen = Math.sin(2 * Math.PI * sheenPhase) * 0.12

    const attackEnv = Math.min(1, i / attack)
    const decayEnv = Math.exp(-3.4 * progress)
    samples[i] = (filtered + sheen) * attackEnv * decayEnv
  }
  return finalize(samples, rate, 0.03)
}

/** Synthesize a deterministic one-shot effect buffer for a voice. */
export function makeEffect(
  voice: EffectVoice,
  rate: number,
  longer = 1,
  tempo = DEFAULT_TEMPO,
  rootMidi = DEFAULT_ROOT_MIDI
): Float32Array {
  if (voice === 'boom') return makeBoom(rate, longer, rootMidi)
  if (voice === 'impact') return makeImpact(rate, longer, rootMidi)
  if (voice === 'riser') return makeRiser(rate, longer, tempo, rootMidi)
  if (voice === 'downlifter')
    return makeDownlifter(rate, longer, tempo, rootMidi)
  return makeSwell(rate, longer, tempo)
}

function voiceForNote(
  note: number,
  range: readonly [number, number]
): EffectVoice | undefined {
  if (note < range[0] || note > range[1]) return undefined
  if (note === EFFECT_NOTES.impact) return 'impact'
  if (note === EFFECT_NOTES.boom || note <= 54) return 'boom'
  if (note === EFFECT_NOTES.downlifter || note >= 64) return 'downlifter'
  if (note === EFFECT_NOTES.swell || note >= 61) return 'swell'
  return 'riser'
}

const isTempoSyncedVoice = (voice: EffectVoice): boolean =>
  voice === 'riser' || voice === 'swell' || voice === 'downlifter'

const isKeyLockedVoice = (voice: EffectVoice): boolean =>
  voice === 'boom' ||
  voice === 'impact' ||
  voice === 'riser' ||
  voice === 'downlifter'

/**
 * Cinematic transition FX rack: triggers deterministic key-locked buffers for
 * sub-boom (48), layered impact (50), 2-bar noise riser (60), 1-bar reverse
 * cymbal swell (62), and 2-bar downlifter (64).
 *
 * - Tempo glides adjust `playbackRate` against reference-tempo buffers with
 *   ZERO cache flushes and ZERO main-thread buffer re-synthesis stalls.
 * - Exposes bone-dry mono `subOutput` and wide stereo `airOutput` alongside
 *   the backwards-compatible summed `output`.
 */
export function createEffects(
  profile: EffectsProfile,
  options: EffectsOptions = {}
): EffectsInstrument {
  const color = createColor()
  const subBus = new Tone.Gain(1)
  const impactAirHpf = new Tone.Filter({
    type: 'highpass',
    frequency: 480,
    Q: 0.707,
  })
  const toneFilter = new Tone.Filter({
    type: 'highshelf',
    frequency: TONE_FROM,
  })
  const spaceBlend = createParallelBlend({ initialWet: 0 })
  const subOutput = new Tone.Volume(profile.level)
  const airOutput = new Tone.Volume(profile.level)
  const output = new Tone.Gain(1)

  // Bone-dry mono sub path
  subBus.connect(subOutput)
  subOutput.connect(output)

  // Wide stereo air path (unity-compensated equal-power dry/wet blend);
  // chorus LFO is lazy-allocated only when `space > 0`.
  impactAirHpf.connect(toneFilter)
  toneFilter.connect(color.input)
  color.output.connect(spaceBlend.input)
  spaceBlend.output.connect(airOutput)
  airOutput.connect(output)

  let highs: Tone.Filter | undefined
  let chorus: Tone.Chorus | undefined
  let wideWired = false
  const ensureWideBranch = (): void => {
    if (wideWired) return
    wideWired = true
    highs = new Tone.Filter({ type: 'highpass', frequency: WIDE_FROM })
    chorus = new Tone.Chorus({
      frequency: 0.6,
      delayTime: 4.5,
      depth: 0.65,
      spread: 180,
      wet: 1,
    }).start()
    spaceBlend.wetSend.chain(highs, chorus, spaceBlend.wetReturn)
  }

  const { sampleRate } = Tone.getContext()
  let decayBucket = quantizeDecay(PLAIN_KNOBS.decay)
  let longer = DECAY_REACH ** (decayBucket * 2 - 1)
  let currentTempo = Math.max(40, Math.min(240, options.tempo ?? DEFAULT_TEMPO))
  let currentRootMidi = options.rootMidi ?? DEFAULT_ROOT_MIDI
  let currentPc = pitchClassOf(currentRootMidi)
  let synthCount = 0

  const cache = new Map<string, Tone.ToneAudioBuffer>()
  const activeSources = new Set<Tone.ToneBufferSource>()

  const getOrSynthesize = (voice: EffectVoice): Tone.ToneAudioBuffer => {
    const keyPart = isKeyLockedVoice(voice) ? currentPc : 0
    const cacheKey = `${voice}:${decayBucket}:${keyPart}`
    const existing = cache.get(cacheKey)
    if (existing !== undefined) {
      // Refresh LRU insertion order
      cache.delete(cacheKey)
      cache.set(cacheKey, existing)
      return existing
    }
    while (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value
      if (oldestKey === undefined) break
      const oldestBuf = cache.get(oldestKey)
      cache.delete(oldestKey)
      oldestBuf?.dispose()
    }
    const buffer = Tone.ToneAudioBuffer.fromArray(
      makeEffect(voice, sampleRate, longer, DEFAULT_TEMPO, currentRootMidi)
    )
    synthCount += 1
    cache.set(cacheKey, buffer)
    return buffer
  }

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      const gain = (value * 2 - 1) * TONE_REACH
      safeRamp(toneFilter.gain, gain, over, rightNow())
    },
    decay(value) {
      decayBucket = quantizeDecay(value)
      longer = DECAY_REACH ** (decayBucket * 2 - 1)
    },
    color: color.turn,
    space(value, over) {
      if (value <= 0 && !wideWired) return
      ensureWideBranch()
      spaceBlend.setWet(value * SPACE_WET_MAX, over)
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
      const buffer = getOrSynthesize(voice)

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

      const playbackRate = isTempoSyncedVoice(voice)
        ? currentTempo / DEFAULT_TEMPO
        : 1
      const source = new Tone.ToneBufferSource({
        url: buffer,
        playbackRate,
        fadeOut: 0.02,
      })
      if (voice === 'boom') {
        source.connect(subBus)
      } else if (voice === 'impact') {
        source.connect(subBus)
        source.connect(impactAirHpf)
      } else {
        source.connect(toneFilter)
      }
      trackNodeCreated()
      activeSources.add(source)
      source.onended = () => {
        activeSources.delete(source)
        disposeNode(source)
      }
      source.start(midi.at, 0, undefined, (midi.loudness / 110) ** 1.4)
    },
    setTempo(bpm) {
      if (!Number.isFinite(bpm)) return
      currentTempo = Math.max(40, Math.min(240, bpm))
    },
    setKey(rootMidi) {
      if (!Number.isFinite(rootMidi)) return
      currentRootMidi = rootMidi
      currentPc = pitchClassOf(rootMidi)
    },
    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },
    output,
    subOutput,
    airOutput,
    getStats() {
      return {
        cacheSize: cache.size,
        synthCount,
        activeSources: activeSources.size,
      }
    },
    dispose() {
      for (const source of activeSources) {
        source.onended = () => {}
        try {
          source.stop()
        } catch {
          // Ignore if not started or already stopped.
        }
        disposeNode(source)
      }
      activeSources.clear()
      for (const buffer of cache.values()) buffer.dispose()
      cache.clear()
      spaceBlend.dispose()
      color.dispose()
      for (const node of [
        subBus,
        impactAirHpf,
        toneFilter,
        highs,
        chorus,
        subOutput,
        airOutput,
        output,
      ]) {
        if (node !== undefined) disposeNode(node)
      }
    },
  }
}
