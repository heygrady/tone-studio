import {
  disposeNode,
  renderChannels,
  safeRamp,
  withoutRamps,
} from '@heygrady/tone-core/nodes'
import * as Tone from 'tone'
import { createColor } from './createColor.js'
import { createEnsemble, type Ensemble } from './createEnsemble.js'
import { createVoice } from './createVoice.js'
import type { EnsembleMode } from './engineBudget.js'
import type { Instrument } from './Instrument.js'
import { KNOBS, type Knob, PLAIN_KNOBS } from './knobs.js'
import type { SynthProfile } from './profiles/types.js'
import { rightNow } from './rightNow.js'

const DEFAULT_MIN_NOTE = 36 // C2
const DEFAULT_MAX_NOTE = 84 // C6
const DEFAULT_STEP_SEMITONES = 3 // minor 3rd
const DEFAULT_DURATION_SEC = 2.5
const DEFAULT_LOOP_START_SEC = 0.6
const DEFAULT_LOOP_END_SEC = 2.2
const DEFAULT_CROSSFADE_SEC = 0.15
const DEFAULT_MAX_VOICES = 8
const DEFAULT_STEAL_FADE_SEC = 0.015
const TONE_BASE_HZ = 1400
const TONE_MIN_HZ = 280
const TONE_MAX_HZ = 12_000
const DECAY_REACH = 4

export interface BakeMultisampleOptions {
  /** Lowest MIDI note to bake (inclusive). Default `36` (C2). */
  readonly minNote?: number | undefined
  /** Highest MIDI note to bake (inclusive). Default `84` (C6). */
  readonly maxNote?: number | undefined
  /** Semitone spacing between baked reference notes. Default `3` (minor 3rd). */
  readonly stepSemitones?: number | undefined
  /** Total offline render length per reference note, in seconds. Default `2.5`. */
  readonly durationSec?: number | undefined
  /** Sustain loop start point, in seconds. Default `0.6`. */
  readonly loopStartSec?: number | undefined
  /** Sustain loop end point, in seconds. Default `2.2`. */
  readonly loopEndSec?: number | undefined
  /** Equal-power loop seam crossfade length, in seconds. Default `0.15`. */
  readonly crossfadeSec?: number | undefined
  /** Optional override for un-clamped unison oscillator count during baking. */
  readonly unclampedCopies?: number | undefined
}

export interface BakedMultisampleNote {
  readonly note: number
  readonly buffer: Tone.ToneAudioBuffer
  readonly left: Float32Array
  readonly right: Float32Array
  readonly loopStart: number
  readonly loopEnd: number
  readonly duration: number
}

export interface MultisampleBank {
  readonly profile: SynthProfile
  readonly notes: readonly BakedMultisampleNote[]
  readonly sampleRate: number
  readonly dispose: () => void
}

export interface BakedSynthOptions {
  /** Maximum concurrent polyphonic voices. Default `8`. */
  readonly maxVoices?: number | undefined
  /** Optional shared 3-tap stereo BBD ensemble driven by the `space` knob. */
  readonly ensemble?: EnsembleMode | undefined
  /** Anti-click fade-out duration when stealing an active voice, in seconds. Default `0.015`. */
  readonly stealFadeSec?: number | undefined
}

export interface BakedSynth extends Instrument {
  /** Immediately release all active voices with a smooth fade-out. */
  readonly allNotesOff: (at?: number) => void
  /** Number of currently allocated voice slots in the bounded pool. */
  readonly activeVoiceCount: () => number
}

/**
 * Apply an equal-power crossfade across the sustain loop boundary so looped
 * baked pads/strings play seamlessly with zero clicks.
 */
function applyEqualPowerLoop(
  source: Float32Array,
  sampleRate: number,
  loopStartSec: number,
  loopEndSec: number,
  crossfadeSec: number
): Float32Array {
  const out = new Float32Array(source)
  const total = out.length
  const loopStart = Math.max(
    0,
    Math.min(total - 2, Math.round(loopStartSec * sampleRate))
  )
  const loopEnd = Math.max(
    loopStart + 2,
    Math.min(total - 1, Math.round(loopEndSec * sampleRate))
  )
  const loopLen = loopEnd - loopStart
  const fadeSamples = Math.max(
    1,
    Math.min(
      Math.round(crossfadeSec * sampleRate),
      Math.floor(loopLen / 2),
      total - loopEnd
    )
  )
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples
    const angle = t * Math.PI * 0.5
    const loopSample = out[loopStart + i] ?? 0
    const tailSample = out[loopEnd + i] ?? 0
    // Blend tail after loopEnd into loopStart so loopEnd -> loopStart is seamless.
    out[loopStart + i] =
      loopSample * Math.sin(angle) + tailSample * Math.cos(angle)
  }
  return out
}

function buildReferenceNotes(
  minNote: number,
  maxNote: number,
  stepSemitones: number
): number[] {
  const low = Math.max(0, Math.min(127, Math.round(minNote)))
  const high = Math.max(low, Math.min(127, Math.round(maxNote)))
  const step = Math.max(1, Math.round(stepSemitones))
  const notes: number[] = []
  for (let note = low; note <= high; note += step) {
    notes.push(note)
  }
  if (notes.at(-1) !== high) notes.push(high)
  return notes
}

/**
 * Render a sparse set of stereo reference notes offline once with full
 * un-clamped unison intent and equal-power crossfaded sustain loop points.
 */
export async function bakeMultisampleBank(
  profile: SynthProfile,
  options: BakeMultisampleOptions = {}
): Promise<MultisampleBank> {
  const minNote = options.minNote ?? DEFAULT_MIN_NOTE
  const maxNote = options.maxNote ?? DEFAULT_MAX_NOTE
  const stepSemitones = options.stepSemitones ?? DEFAULT_STEP_SEMITONES
  const durationSec = Math.max(
    0.25,
    options.durationSec ?? DEFAULT_DURATION_SEC
  )
  const loopStartSec = Math.max(
    0.05,
    Math.min(durationSec - 0.1, options.loopStartSec ?? DEFAULT_LOOP_START_SEC)
  )
  const loopEndSec = Math.max(
    loopStartSec + 0.08,
    Math.min(durationSec - 0.02, options.loopEndSec ?? DEFAULT_LOOP_END_SEC)
  )
  const crossfadeSec = Math.max(
    0.01,
    options.crossfadeSec ?? DEFAULT_CROSSFADE_SEC
  )
  const refNotes = buildReferenceNotes(minNote, maxNote, stepSemitones)

  const renderProfile: SynthProfile =
    options.unclampedCopies !== undefined
      ? {
          ...profile,
          voices: 1,
          oscillator: {
            ...profile.oscillator,
            copies: Math.max(1, Math.round(options.unclampedCopies)),
          },
        }
      : { ...profile, voices: 1 }

  const bakedNotes: BakedMultisampleNote[] = []
  let sampleRate = 44_100

  for (const note of refNotes) {
    const [rawLeft, rawRight] = await renderChannels(
      durationSec,
      (speakers) => {
        const gain = new Tone.Volume(profile.level).connect(speakers)
        const voice = createVoice(renderProfile, gain)
        voice.start(0, note, 110)
        return () => {
          voice.dispose()
          disposeNode(gain)
        }
      },
      { channels: 2 }
    )
    const leftSrc =
      rawLeft ?? new Float32Array(Math.round(durationSec * sampleRate))
    const rightSrc = rawRight ?? new Float32Array(leftSrc.length)
    sampleRate = Math.max(8000, Math.round(leftSrc.length / durationSec))

    const loopedLeft = applyEqualPowerLoop(
      leftSrc,
      sampleRate,
      loopStartSec,
      loopEndSec,
      crossfadeSec
    )
    const loopedRight = applyEqualPowerLoop(
      rightSrc,
      sampleRate,
      loopStartSec,
      loopEndSec,
      crossfadeSec
    )
    const bufferCtx = new Tone.OfflineContext(2, 0.01, sampleRate)
    const rawBuffer = bufferCtx.createBuffer(2, loopedLeft.length, sampleRate)
    rawBuffer.getChannelData(0).set(loopedLeft)
    rawBuffer.getChannelData(1).set(loopedRight)
    const buffer = new Tone.ToneAudioBuffer(rawBuffer)
    bakedNotes.push({
      note,
      buffer,
      left: loopedLeft,
      right: loopedRight,
      loopStart: loopStartSec,
      loopEnd: loopEndSec,
      duration: durationSec,
    })
  }

  return {
    profile,
    notes: bakedNotes,
    sampleRate,
    dispose() {
      for (const entry of bakedNotes) entry.buffer.dispose()
    },
  }
}

interface ActiveBakedVoice {
  readonly note: number
  readonly startedAt: number
  releasedAt: number | undefined
  readonly source: Tone.ToneBufferSource
  readonly env: Tone.AmplitudeEnvelope
  disposed: boolean
}

function findNearestSample(
  notes: readonly BakedMultisampleNote[],
  targetNote: number
): BakedMultisampleNote | undefined {
  let best = notes[0]
  if (best === undefined) return undefined
  let bestDist = Math.abs(best.note - targetNote)
  for (let i = 1; i < notes.length; i++) {
    const candidate = notes[i]
    if (candidate === undefined) continue
    const dist = Math.abs(candidate.note - targetNote)
    if (dist < bestDist) {
      best = candidate
      bestDist = dist
    }
  }
  return best
}

/**
 * Polyphonic instrument backed by a pre-baked `MultisampleBank`.
 *
 * Each playing note uses a single `ToneBufferSource` + ADSR `GainNode`
 * feeding shared `toneFilter`, `color`, and optional `createEnsemble` nodes —
 * delivering ultra-dense unison pads/brass at minimal real-time CPU cost.
 */
export function createBakedSynth(
  bank: MultisampleBank,
  options: BakedSynthOptions = {}
): BakedSynth {
  const { profile } = bank
  const maxVoices = Math.max(
    1,
    Math.round(options.maxVoices ?? DEFAULT_MAX_VOICES)
  )
  const stealFadeSec = Math.max(
    0.004,
    options.stealFadeSec ?? DEFAULT_STEAL_FADE_SEC
  )
  const ensembleMode = options.ensemble ?? profile.ensemble

  const color = createColor()
  const toneFilter = new Tone.Filter({
    type: 'lowpass',
    frequency: TONE_BASE_HZ,
    Q: profile.filter.resonance,
  })
  const output = new Tone.Volume(0)

  toneFilter.connect(color.input)
  let ensemble: Ensemble | undefined
  if (ensembleMode !== undefined) {
    ensemble = createEnsemble(ensembleMode, 0)
    color.output.connect(ensemble.input)
    ensemble.output.connect(output)
  } else {
    color.output.connect(output)
  }

  let decayScale = 1
  const voices: ActiveBakedVoice[] = []
  const ctxBuffers = new Map<number, Tone.ToneAudioBuffer>()
  const bufferForNote = (
    sample: BakedMultisampleNote
  ): Tone.ToneAudioBuffer => {
    const cached = ctxBuffers.get(sample.note)
    if (cached !== undefined) return cached
    const raw = Tone.getContext().rawContext.createBuffer(
      2,
      sample.left.length,
      bank.sampleRate
    )
    raw.getChannelData(0).set(sample.left)
    raw.getChannelData(1).set(sample.right)
    const wrapped = new Tone.ToneAudioBuffer(raw)
    ctxBuffers.set(sample.note, wrapped)
    return wrapped
  }

  const disposeVoice = (voice: ActiveBakedVoice) => {
    if (voice.disposed) return
    voice.disposed = true
    const idx = voices.indexOf(voice)
    if (idx >= 0) voices.splice(idx, 1)
    voice.source.onended = () => {}
    disposeNode(voice.source)
    disposeNode(voice.env)
  }

  const stealVoice = (at: number) => {
    if (voices.length === 0) return
    // Prefer oldest released voice, otherwise oldest active voice.
    let victim = voices[0]
    if (victim === undefined) return
    for (let i = 1; i < voices.length; i++) {
      const candidate = voices[i]
      if (candidate === undefined) continue
      const victimReleased = victim.releasedAt !== undefined
      const candReleased = candidate.releasedAt !== undefined
      if (candReleased && !victimReleased) {
        victim = candidate
      } else if (candReleased && victimReleased) {
        if ((candidate.releasedAt ?? 0) < (victim.releasedAt ?? 0)) {
          victim = candidate
        }
      } else if (!candReleased && !victimReleased) {
        if (candidate.startedAt < victim.startedAt) {
          victim = candidate
        }
      }
    }
    const idx = voices.indexOf(victim)
    if (idx >= 0) voices.splice(idx, 1)
    victim.source.onended = () => disposeVoice(victim)
    victim.env.release = stealFadeSec
    victim.env.triggerRelease(at)
    try {
      victim.source.stop(at + stealFadeSec + 0.01)
    } catch {
      disposeVoice(victim)
    }
  }

  const turns: Record<Knob, (value: number, over: number) => void> = {
    tone(value, over) {
      const freq = TONE_MIN_HZ * (TONE_MAX_HZ / TONE_MIN_HZ) ** value
      safeRamp(toneFilter.frequency, freq, over, rightNow())
    },
    decay(value) {
      decayScale = DECAY_REACH ** (value * 2 - 1)
    },
    color: color.turn,
    space(value, over) {
      ensemble?.setWet(value, over)
    },
  }
  withoutRamps(() => {
    for (const knob of KNOBS) turns[knob](PLAIN_KNOBS[knob], 0)
  })

  return {
    play(midi) {
      if (midi.note < profile.range[0] || midi.note > profile.range[1]) return
      const { at, note } = midi
      if (midi.kind === 'off') {
        const match = voices.find(
          (v) => v.note === note && v.releasedAt === undefined
        )
        if (match === undefined) return
        match.releasedAt = at
        const rel = Math.max(0.02, profile.loudness.release * decayScale)
        match.env.release = rel
        match.env.triggerRelease(at)
        try {
          match.source.stop(at + rel + 0.02)
        } catch {
          disposeVoice(match)
        }
        return
      }

      const sample = findNearestSample(bank.notes, note)
      if (sample === undefined) return
      while (voices.length >= maxVoices) {
        stealVoice(at)
      }
      const playbackRate = 2 ** ((note - sample.note) / 12)
      const peakGain = Math.min(1, Math.max(0.05, midi.loudness / 127))
      const env = new Tone.AmplitudeEnvelope({
        attack: Math.max(0.005, profile.loudness.attack),
        decay: Math.max(0.02, profile.loudness.decay * decayScale),
        sustain: Math.min(1, Math.max(0.05, profile.loudness.sustain)),
        release: Math.max(0.02, profile.loudness.release * decayScale),
      }).connect(toneFilter)
      const source = new Tone.ToneBufferSource({
        url: bufferForNote(sample),
        playbackRate,
        loop: true,
        loopStart: sample.loopStart,
        loopEnd: sample.loopEnd,
        fadeOut: 0.01,
      }).connect(env)

      const voice: ActiveBakedVoice = {
        note,
        startedAt: at,
        releasedAt: undefined,
        source,
        env,
        disposed: false,
      }
      source.onended = () => disposeVoice(voice)
      voices.push(voice)

      env.triggerAttack(at, peakGain)
      source.start(at)
    },

    allNotesOff(at = rightNow()) {
      const snapshot = [...voices]
      for (const voice of snapshot) {
        voice.releasedAt = at
        voice.env.release = stealFadeSec
        voice.env.triggerRelease(at)
      }
    },

    turn(knob, value, over = 0.05) {
      turns[knob](Math.min(1, Math.max(0, value)), over)
    },

    activeVoiceCount: () => voices.length,

    output,

    dispose() {
      while (voices.length > 0) {
        const voice = voices[0]
        if (voice === undefined) break
        disposeVoice(voice)
      }
      for (const buf of ctxBuffers.values()) buf.dispose()
      ctxBuffers.clear()
      ensemble?.dispose()
      color.dispose()
      for (const node of [toneFilter, output]) disposeNode(node)
    },
  }
}

/**
 * Convenience helper that bakes a lush offline multisample bank for `profile`
 * and immediately wraps it in a bounded polyphonic `BakedSynth`.
 */
export async function createBakedSynthFromProfile(
  profile: SynthProfile,
  options: BakeMultisampleOptions & BakedSynthOptions = {}
): Promise<{ synth: BakedSynth; bank: MultisampleBank }> {
  const bank = await bakeMultisampleBank(profile, options)
  const synth = createBakedSynth(bank, options)
  return { synth, bank }
}
