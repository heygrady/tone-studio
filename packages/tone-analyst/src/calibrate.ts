import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDj, DJ_STATION_IDS, type DjStationId } from '@heygrady/tone-dj'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  resolveWasmKnobValue,
  WASM_CORE_GAIN_OFFSET_DB,
  WASM_PROFILE_PRESETS,
} from '@heygrady/tone-rack-wasm'
import {
  loadWasmSynth,
  WASM_SYNTH_PARAM_ID,
  type WasmSynthCoreName,
  type WasmSynthParam,
} from '@heygrady/tone-rack-wasm/worklet'
import {
  CAST_POOLS,
  DRUM_MACHINES,
  type DrumMachineName,
  SYNTHS,
  type SynthName,
} from '@heygrady/tone-rack/profiles'
import {
  grooveForStyle,
  mutateRig,
  resolveBarMixState,
  type Sound,
} from '@heygrady/tone-session'
import { getRigById, nightdrive } from '@heygrady/tone-session/rigs'
import { compose, startSong } from '@heygrady/tone-song'
import { outrunPack } from '@heygrady/tone-song/packs'
import { checkDnaSpread } from './audit.js'
import { renderDrumStem } from './drumsOffline.js'
import {
  crestDbOf,
  measure,
  SILENCE,
  type Spectral4,
  spectral4Of,
  subMonoCorrOf,
  truePeakOf,
} from './measure.js'

export const CALIBRATION_SAMPLE_RATE = 44100
export const CALIBRATION_PARTS = ['bass', 'chords', 'arp', 'lead'] as const
export type CalibrationPart = (typeof CALIBRATION_PARTS)[number]
export const ALL_TRACK_PARTS = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'effects',
] as const
export type TrackStemPart = (typeof ALL_TRACK_PARTS)[number]

/** Preset roster audited by `yarn calibrate` (derived from `CAST_POOLS`). */
export const CALIBRATION_PRESETS: Readonly<
  Record<CalibrationPart, readonly SynthName[]>
> = {
  lead: CAST_POOLS.lead,
  bass: CAST_POOLS.bass,
  chords: CAST_POOLS.chords,
  arp: CAST_POOLS.arp,
}

const DEFAULT_WASM_CANDIDATES = [
  fileURLToPath(
    new URL('../../tone-rack-wasm/wasm/tone_synth.wasm', import.meta.url)
  ),
  fileURLToPath(
    new URL(
      '../../../packages/tone-rack-wasm/wasm/tone_synth.wasm',
      import.meta.url
    )
  ),
]

const dbToGain = (db: number): number => 10 ** (db / 20)
const toDb = (power: number): number =>
  power <= 1e-12 ? SILENCE : Math.round(10 * Math.log10(power) * 10) / 10

function wasmVoiceGainParams(
  core: WasmSynthCoreName,
  voices: number | undefined
): { readonly maxVoices: number; readonly voiceNormDb: number } {
  if (core === 'mono-lead' || core === 'mono-bass') {
    return { maxVoices: 1, voiceNormDb: 0 }
  }
  const maxVoices = Math.max(1, Math.min(16, Math.round(voices ?? 8)))
  return {
    maxVoices,
    voiceNormDb: 20 * Math.log10(Math.max(1, maxVoices * 0.45)),
  }
}

function rmsDbOf(left: Float32Array, right: Float32Array): number {
  let sum = 0
  const len = Math.min(left.length, right.length)
  if (len === 0) return SILENCE
  for (let i = 0; i < len; i++) {
    const l = left[i] ?? 0
    const r = right[i] ?? 0
    sum += (l * l + r * r) * 0.5
  }
  return toDb(sum / len)
}

function peakDbOf(left: Float32Array, right: Float32Array): number {
  let peak = 0
  const len = Math.min(left.length, right.length)
  for (let i = 0; i < len; i++) {
    const l = Math.abs(left[i] ?? 0)
    const r = Math.abs(right[i] ?? 0)
    if (l > peak) peak = l
    if (r > peak) peak = r
  }
  return peak <= 1e-12 ? SILENCE : Math.round(20 * Math.log10(peak) * 10) / 10
}

function hasNaN(left: Float32Array, right: Float32Array): boolean {
  for (let i = 0; i < left.length; i++) {
    if (!Number.isFinite(left[i] ?? 0) || !Number.isFinite(right[i] ?? 0)) {
      return true
    }
  }
  return false
}

function applyBiquadCoeffsInPlace(
  samples: Float32Array,
  b0: number,
  b1: number,
  b2: number,
  a1: number,
  a2: number
): void {
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] ?? 0
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    samples[i] = y
  }
}

function applyBiquadInPlace(
  samples: Float32Array,
  type: 'highpass' | 'lowpass',
  frequency: number,
  q: number,
  sampleRate: number
): void {
  const clampedFreq = Math.max(10, Math.min(sampleRate * 0.45, frequency))
  const w0 = (2 * Math.PI * clampedFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const sinW0 = Math.sin(w0)
  const alpha = sinW0 / (2 * Math.max(0.1, q))
  const a0 = 1 + alpha
  const a1 = (-2 * cosW0) / a0
  const a2 = (1 - alpha) / a0
  const b0 = (type === 'highpass' ? (1 + cosW0) / 2 : (1 - cosW0) / 2) / a0
  const b1 = (type === 'highpass' ? -(1 + cosW0) : 1 - cosW0) / a0
  const b2 = b0
  applyBiquadCoeffsInPlace(samples, b0, b1, b2, a1, a2)
}

function applyEqBandInPlace(
  samples: Float32Array,
  type: 'lowshelf' | 'peaking' | 'highshelf',
  frequency: number,
  gainDb: number,
  q: number,
  sampleRate: number
): void {
  if (Math.abs(gainDb) < 0.01) return
  const clampedFreq = Math.max(10, Math.min(sampleRate * 0.45, frequency))
  const a = 10 ** (gainDb / 40)
  const w0 = (2 * Math.PI * clampedFreq) / sampleRate
  const cosW0 = Math.cos(w0)
  const sinW0 = Math.sin(w0)
  let b0: number
  let b1: number
  let b2: number
  let a0: number
  let a1: number
  let a2: number

  if (type === 'peaking') {
    const alpha = sinW0 / (2 * Math.max(0.1, q))
    b0 = 1 + alpha * a
    b1 = -2 * cosW0
    b2 = 1 - alpha * a
    a0 = 1 + alpha / a
    a1 = -2 * cosW0
    a2 = 1 - alpha / a
  } else {
    const alpha = (sinW0 / 2) * Math.SQRT2
    const twoSqrtAAlpha = 2 * Math.sqrt(a) * alpha
    if (type === 'lowshelf') {
      b0 = a * (a + 1 - (a - 1) * cosW0 + twoSqrtAAlpha)
      b1 = 2 * a * (a - 1 - (a + 1) * cosW0)
      b2 = a * (a + 1 - (a - 1) * cosW0 - twoSqrtAAlpha)
      a0 = a + 1 + (a - 1) * cosW0 + twoSqrtAAlpha
      a1 = -2 * (a - 1 + (a + 1) * cosW0)
      a2 = a + 1 + (a - 1) * cosW0 - twoSqrtAAlpha
    } else {
      b0 = a * (a + 1 + (a - 1) * cosW0 + twoSqrtAAlpha)
      b1 = -2 * a * (a - 1 + (a + 1) * cosW0)
      b2 = a * (a + 1 + (a - 1) * cosW0 - twoSqrtAAlpha)
      a0 = a + 1 - (a - 1) * cosW0 + twoSqrtAAlpha
      a1 = 2 * (a - 1 - (a + 1) * cosW0)
      a2 = a + 1 - (a - 1) * cosW0 - twoSqrtAAlpha
    }
  }
  applyBiquadCoeffsInPlace(samples, b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0)
}

let cachedWasmBytes: ArrayBuffer | undefined

/** Load the compiled `tone_synth.wasm` binary once for offline Node rendering. */
export function readWasmSynthBytes(wasmPath?: string): ArrayBuffer {
  if (wasmPath === undefined && cachedWasmBytes !== undefined) {
    return cachedWasmBytes
  }
  const path =
    wasmPath ??
    DEFAULT_WASM_CANDIDATES.find((candidate) => existsSync(candidate))
  if (path === undefined) {
    throw new Error(
      `Could not find tone_synth.wasm. Checked: ${DEFAULT_WASM_CANDIDATES.join(', ')}`
    )
  }
  const raw = readFileSync(path)
  const buffer = raw.buffer.slice(
    raw.byteOffset,
    raw.byteOffset + raw.byteLength
  )
  if (wasmPath === undefined) cachedWasmBytes = buffer
  return buffer
}

/**
 * Encode stereo floating-point audio (`-1..+1`) as a 16-bit signed PCM WAV file.
 */
export function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate = CALIBRATION_SAMPLE_RATE
): Uint8Array {
  const frames = Math.min(left.length, right.length)
  const channels = 2
  const bytesPerSample = 2
  const dataBytes = frames * channels * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataBytes)
  const view = new DataView(buffer)
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i))
    }
  }

  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeAscii(8, 'WAVE')
  writeAscii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * bytesPerSample, true)
  view.setUint16(32, channels * bytesPerSample, true)
  view.setUint16(34, 16, true) // 16-bit
  writeAscii(36, 'data')
  view.setUint32(40, dataBytes, true)

  let offset = 44
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i] ?? 0))
    const r = Math.max(-1, Math.min(1, right[i] ?? 0))
    view.setInt16(offset, Math.round(l < 0 ? l * 0x8000 : l * 0x7fff), true)
    view.setInt16(offset + 2, Math.round(r < 0 ? r * 0x8000 : r * 0x7fff), true)
    offset += 4
  }

  return new Uint8Array(buffer)
}

export interface PresetMixMeasurement {
  readonly profile: SynthName
  readonly core: WasmSynthCoreName
  readonly part: CalibrationPart
  readonly faderDb: number
  readonly rmsDb: number
  readonly peakDb: number
  readonly crestDb: number
  readonly hasNaN: boolean
}

export interface MeasurePresetOptions {
  readonly profile: SynthName
  readonly part: CalibrationPart
  readonly faderDb?: number | undefined
  readonly sampleRate?: number | undefined
  readonly wasmBytes?: ArrayBuffer | undefined
}

/**
 * Render a WASM preset through its real `nightdrive` Chorus fader (single-note
 * A1 for basses, A4 for leads/arps, 3-note Am for chords) and measure RMS, peak,
 * and crest factor.
 */
export async function measurePresetInMix(
  options: MeasurePresetOptions
): Promise<PresetMixMeasurement> {
  const { profile, part, sampleRate = CALIBRATION_SAMPLE_RATE } = options
  const preset = WASM_PROFILE_PRESETS[profile]
  if (preset === undefined) {
    throw new Error(`No WASM preset registered for profile "${profile}"`)
  }
  const spec = SYNTHS[profile]
  const baseFader = nightdrive.parts[part]?.channel.level ?? 0
  const faderDb = options.faderDb ?? baseFader
  const { maxVoices, voiceNormDb } = wasmVoiceGainParams(
    preset.core,
    spec.voices
  )
  const gainOffsetDb =
    WASM_CORE_GAIN_OFFSET_DB[preset.core] + (preset.gainTrimDb ?? 0)
  const totalGain = dbToGain(spec.level + voiceNormDb + gainOffsetDb + faderDb)

  const synth = await loadWasmSynth(options.wasmBytes ?? readWasmSynthBytes(), {
    sampleRate,
    core: preset.core,
    maxVoices,
  })

  for (const [param, value] of Object.entries(preset.params)) {
    if (value !== undefined && param in WASM_SYNTH_PARAM_ID) {
      synth.setParam(param as WasmSynthParam, value)
    }
  }
  const knobs = nightdrive.parts[part]?.knobs
  if (knobs !== undefined) {
    synth.setParam(
      'tone',
      resolveWasmKnobValue('tone', knobs.tone, preset.params)
    )
    synth.setParam(
      'decay',
      resolveWasmKnobValue('decay', knobs.decay, preset.params)
    )
    synth.setParam(
      'color',
      resolveWasmKnobValue('color', knobs.color, preset.params)
    )
    synth.setParam(
      'space',
      resolveWasmKnobValue('space', knobs.space, preset.params)
    )
  }

  const notes =
    part === 'bass'
      ? [33] // A1
      : part === 'chords'
        ? [57, 60, 64] // Am triad
        : [69] // A4
  const totalFrames = Math.round(sampleRate * 2.0)
  const releaseFrame = Math.round(sampleRate * 1.5)
  const left = new Float32Array(totalFrames)
  const right = new Float32Array(totalFrames)

  for (const note of notes) {
    synth.noteOn(note, 0.82)
  }

  let released = false
  const blockSize = synth.maxBlockFrames
  for (let frame = 0; frame < totalFrames; frame += blockSize) {
    if (!released && frame >= releaseFrame) {
      for (const note of notes) synth.noteOff(note)
      released = true
    }
    const count = Math.min(blockSize, totalFrames - frame)
    const out = synth.render(count)
    for (let i = 0; i < count; i++) {
      left[frame + i] = (out.left[i] ?? 0) * totalGain
      right[frame + i] = (out.right[i] ?? 0) * totalGain
    }
  }

  const rmsDb = rmsDbOf(left, right)
  const peakDb = peakDbOf(left, right)
  const sound: Sound = { left, right }
  const crestDb = crestDbOf(sound, sampleRate)

  return {
    profile,
    core: preset.core,
    part,
    faderDb: Math.round(faderDb * 100) / 100,
    rmsDb,
    peakDb,
    crestDb,
    hasNaN: hasNaN(left, right),
  }
}

export interface TrackStemReport {
  readonly part: TrackStemPart
  readonly profile: string
  readonly core: WasmSynthCoreName | 'drums' | 'effects'
  readonly faderDb: number
  readonly pan: number
  readonly rmsDb: number
  readonly peakDb: number
  readonly noteCount: number
}

export interface TrackWindowReport {
  readonly station: DjStationId
  readonly seed: string
  readonly track: number
  readonly trackSeed: string
  readonly sheet: string
  readonly style: string
  readonly form: string
  readonly rigId: string
  readonly key: string
  readonly tempo: number
  readonly bar: number
  readonly bars: number
  readonly loudness: number
  readonly truePeak: number
  readonly width: number
  readonly spectral4: Spectral4
  readonly subMonoCorr: number
  readonly crestDb: number
  readonly hasNaN: boolean
  readonly stems: readonly TrackStemReport[]
}

export interface RenderTrackWindowOptions {
  readonly station: DjStationId
  readonly seed: string
  readonly track: number
  readonly bar?: number | undefined
  readonly bars?: number | undefined
  readonly stems?: boolean | undefined
  readonly sampleRate?: number | undefined
  readonly wasmBytes?: ArrayBuffer | undefined
}

export interface RenderTrackWindowResult {
  readonly mixL: Float32Array
  readonly mixR: Float32Array
  readonly sampleRate: number
  readonly stems?:
    | Readonly<
        Partial<
          Record<
            TrackStemPart,
            { readonly left: Float32Array; readonly right: Float32Array }
          >
        >
      >
    | undefined
  readonly report: TrackWindowReport
}

const MASTER_TAPE_DRIVE = 0.22
const MASTER_CEILING_LINEAR = 10 ** (-1 / 20) // -1 dBFS = 0.89125

/**
 * Lightweight Schroeder stereo plate/hall reverb return:
 * 24 ms pre-delay → 250 Hz HPF → 4 stereo-detuned damped comb filters → 2 series allpass diffusers.
 */
function renderStereoReverbSend(
  inL: Float32Array,
  inR: Float32Array,
  sampleRate: number
): { readonly left: Float32Array; readonly right: Float32Array } {
  const len = inL.length
  const workL = new Float32Array(inL)
  const workR = new Float32Array(inR)
  applyBiquadInPlace(workL, 'highpass', 280, Math.SQRT1_2, sampleRate)
  applyBiquadInPlace(workR, 'highpass', 280, Math.SQRT1_2, sampleRate)

  const preDelay = Math.max(1, Math.round(0.024 * sampleRate))
  const combMsL = [29.7, 37.1, 41.1, 43.7] as const
  const combMsR = [30.4, 37.8, 41.8, 44.4] as const
  const feedback = 0.78
  const damp = 0.35

  const processChannel = (
    input: Float32Array,
    combMs: readonly number[]
  ): Float32Array => {
    const sum = new Float32Array(len)
    for (const ms of combMs) {
      const delay = Math.max(1, Math.round((ms / 1000) * sampleRate))
      const buf = new Float32Array(delay)
      let idx = 0
      let lp = 0
      for (let i = 0; i < len; i++) {
        const x = i >= preDelay ? (input[i - preDelay] ?? 0) : 0
        const y = buf[idx] ?? 0
        lp = y * (1 - damp) + lp * damp
        buf[idx] = x + lp * feedback
        idx = (idx + 1) % delay
        sum[i] = (sum[i] ?? 0) + y * 0.25
      }
    }
    // Two series Schroeder allpass diffusers (5.0 ms and 1.7 ms)
    for (const ms of [5.0, 1.7] as const) {
      const delay = Math.max(1, Math.round((ms / 1000) * sampleRate))
      const buf = new Float32Array(delay)
      let idx = 0
      const g = 0.5
      for (let i = 0; i < len; i++) {
        const x = sum[i] ?? 0
        const bufOut = buf[idx] ?? 0
        const y = -g * x + bufOut
        buf[idx] = x + g * bufOut
        idx = (idx + 1) % delay
        sum[i] = y
      }
    }
    return sum
  }

  const outL = processChannel(workL, combMsL)
  const outR = processChannel(workR, combMsR)
  // Post-diffuser HPF clears comb-filter sub buildup below 240 Hz (24 dB/oct total).
  applyBiquadInPlace(outL, 'highpass', 240, Math.SQRT1_2, sampleRate)
  applyBiquadInPlace(outR, 'highpass', 240, Math.SQRT1_2, sampleRate)
  return { left: outL, right: outR }
}

function applyChannelFiltersInPlace(
  stemL: Float32Array,
  stemR: Float32Array,
  inserts:
    | readonly (
        | {
            readonly type: 'highpass' | 'lowpass'
            readonly frequency: number
            readonly Q?: number | undefined
          }
        | { readonly type: string }
      )[]
    | undefined,
  eq:
    | {
        readonly lowDb?: number | undefined
        readonly midDb?: number | undefined
        readonly midHz?: number | undefined
        readonly highDb?: number | undefined
      }
    | undefined,
  sampleRate: number
): void {
  for (const insert of inserts ?? []) {
    if (
      (insert.type === 'highpass' || insert.type === 'lowpass') &&
      'frequency' in insert
    ) {
      const q = insert.Q ?? Math.SQRT1_2
      applyBiquadInPlace(stemL, insert.type, insert.frequency, q, sampleRate)
      applyBiquadInPlace(stemR, insert.type, insert.frequency, q, sampleRate)
    }
  }
  if (eq !== undefined) {
    if (eq.lowDb !== undefined) {
      applyEqBandInPlace(stemL, 'lowshelf', 80, eq.lowDb, 0.707, sampleRate)
      applyEqBandInPlace(stemR, 'lowshelf', 80, eq.lowDb, 0.707, sampleRate)
    }
    if (eq.midDb !== undefined) {
      const midHz = eq.midHz ?? 1000
      applyEqBandInPlace(stemL, 'peaking', midHz, eq.midDb, 1.0, sampleRate)
      applyEqBandInPlace(stemR, 'peaking', midHz, eq.midDb, 1.0, sampleRate)
    }
    if (eq.highDb !== undefined) {
      applyEqBandInPlace(
        stemL,
        'highshelf',
        10000,
        eq.highDb,
        0.707,
        sampleRate
      )
      applyEqBandInPlace(
        stemR,
        'highshelf',
        10000,
        eq.highDb,
        0.707,
        sampleRate
      )
    }
  }
}

function reverbSendGain(
  sends: Readonly<Record<string, number | undefined>> | undefined
): number {
  if (sends === undefined) return 0
  let total = 0
  if (sends.reverb !== undefined && sends.reverb > -60) {
    total += dbToGain(sends.reverb)
  }
  if (sends.plate !== undefined && sends.plate > -60) {
    total += dbToGain(sends.plate)
  }
  return total
}

function delaySendGain(
  sends: Readonly<Record<string, number | undefined>> | undefined
): number {
  if (sends === undefined) return 0
  if (sends.delay !== undefined && sends.delay > -60) {
    return dbToGain(sends.delay)
  }
  return 0
}

/**
 * Tempo-synced stereo ping-pong delay return matching `RigConsole`'s `delay`
 * return bus (280 Hz HPF + 5.5 kHz LPF + cross-coupled stereo feedback).
 */
function renderStereoDelaySend(
  inL: Float32Array,
  inR: Float32Array,
  delaySeconds: number,
  feedback: number,
  returnLevelDb: number,
  sampleRate: number
): { readonly left: Float32Array; readonly right: Float32Array } {
  const len = inL.length
  const outL = new Float32Array(len)
  const outR = new Float32Array(len)
  if (returnLevelDb <= -60 || len === 0) {
    return { left: outL, right: outR }
  }
  const workL = new Float32Array(inL)
  const workR = new Float32Array(inR)
  applyBiquadInPlace(workL, 'highpass', 280, Math.SQRT1_2, sampleRate)
  applyBiquadInPlace(workR, 'highpass', 280, Math.SQRT1_2, sampleRate)
  applyBiquadInPlace(workL, 'lowpass', 5500, Math.SQRT1_2, sampleRate)
  applyBiquadInPlace(workR, 'lowpass', 5500, Math.SQRT1_2, sampleRate)

  const delaySamples = Math.max(1, Math.round(delaySeconds * sampleRate))
  const fb = Math.max(0, Math.min(0.85, feedback))
  const gain = dbToGain(returnLevelDb)
  const bufL = new Float32Array(delaySamples)
  const bufR = new Float32Array(delaySamples)
  let idx = 0
  for (let i = 0; i < len; i++) {
    const tapL = bufL[idx] ?? 0
    const tapR = bufR[idx] ?? 0
    const xL = workL[i] ?? 0
    const xR = workR[i] ?? 0
    bufL[idx] = xL + tapR * fb
    bufR[idx] = xR + tapL * fb
    idx = (idx + 1) % delaySamples
    outL[i] = tapL * gain
    outR[i] = tapR * gain
  }
  return { left: outL, right: outR }
}

/**
 * Reconstruct a deterministic DJ track window (`createDj` + `compose` with
 * `effects`, `breathe`, `interlock` + `mutateRig` + `turnKnobs`) and render the
 * full melodic stereo mix offline through real Rust/WASM synths.
 */
export async function renderTrackWindow(
  options: RenderTrackWindowOptions
): Promise<RenderTrackWindowResult> {
  const {
    station,
    seed,
    track: targetTrack,
    bar = 0,
    bars = 8,
    stems: includeStems = false,
    sampleRate = CALIBRATION_SAMPLE_RATE,
  } = options

  const dj = createDj({ station, seed })
  let snapshot = dj.snapshot()
  while (snapshot.current.index < targetTrack) {
    snapshot = dj.skipNext()
  }
  const active = snapshot.current
  const baseRig = getRigById(active.rigId)
  const mutated = mutateRig(baseRig, `${active.sheet.name}:${active.seed}`, 1)
  const moods = {
    energy: active.arcStep.moods.energy ?? 0.65,
    brightness: active.arcStep.moods.brightness ?? 0.5,
    space: active.arcStep.moods.space ?? 0.5,
  }
  const humanize = grooveForStyle(active.style)
  const song = startSong([active.sheet], outrunPack.library, active.seed, {
    humanize,
    effects: true,
    breathe: true,
    interlock: true,
  })
  const sampleBar = bar + Math.floor(bars / 2)
  const rig = resolveBarMixState(mutated, {
    moods,
    step: sampleBar * STEPS_PER_BAR,
    plan: song.findPlan(sampleBar),
    tonicRoot: song.findKey(sampleBar).root,
  }).rig

  const clips = compose(
    active.sheet,
    outrunPack.library,
    active.seed,
    { from: bar, to: bar + bars },
    { humanize, effects: true, breathe: true, interlock: true }
  )

  const secondsPerStep = 60 / active.tempo / 4
  const totalSteps = bars * STEPS_PER_BAR
  const tailSeconds = 0.6
  const totalFrames = Math.ceil(
    (totalSteps * secondsPerStep + tailSeconds) * sampleRate
  )
  const mixL = new Float32Array(totalFrames)
  const mixR = new Float32Array(totalFrames)
  const reverbInL = new Float32Array(totalFrames)
  const reverbInR = new Float32Array(totalFrames)
  const delayInL = new Float32Array(totalFrames)
  const delayInR = new Float32Array(totalFrames)
  const masterGain = dbToGain(rig.master.level)
  const wasmBytes = options.wasmBytes ?? readWasmSynthBytes()

  const stemReports: TrackStemReport[] = []
  const stemAudio: Partial<
    Record<
      TrackStemPart,
      { readonly left: Float32Array; readonly right: Float32Array }
    >
  > = {}

  // 1. Render pure-JS drum stem (`makeDrum` model) first so all 5 band stems are measured.
  const drumRig = rig.parts.drums
  if (drumRig !== undefined && drumRig.profile in DRUM_MACHINES) {
    const drumProfile = DRUM_MACHINES[drumRig.profile as DrumMachineName]
    const drumNotes = clips
      .filter((clip) => clip.part === 'drums')
      .flatMap((clip) => clip.notes)
    const rendered = renderDrumStem({
      profile: drumProfile,
      notes: drumNotes,
      secondsPerStep,
      totalSteps,
      totalFrames,
      sampleRate,
      decayKnob: drumRig.knobs.decay,
      spaceKnob: drumRig.knobs.space,
      channelLevelDb: drumRig.channel.level,
    })
    const toneDb = (drumRig.knobs.tone * 2 - 1) * 12
    applyEqBandInPlace(
      rendered.left,
      'highshelf',
      2500,
      toneDb,
      0.707,
      sampleRate
    )
    applyEqBandInPlace(
      rendered.right,
      'highshelf',
      2500,
      toneDb,
      0.707,
      sampleRate
    )
    applyChannelFiltersInPlace(
      rendered.left,
      rendered.right,
      drumRig.channel.inserts,
      drumRig.channel.eq,
      sampleRate
    )
    const sendGain = reverbSendGain(drumRig.channel.sends)
    const dlyGain = delaySendGain(drumRig.channel.sends)
    for (let i = 0; i < totalFrames; i++) {
      const l = rendered.left[i] ?? 0
      const r = rendered.right[i] ?? 0
      mixL[i] = (mixL[i] ?? 0) + l
      mixR[i] = (mixR[i] ?? 0) + r
      if (sendGain > 0) {
        reverbInL[i] = (reverbInL[i] ?? 0) + l * sendGain
        reverbInR[i] = (reverbInR[i] ?? 0) + r * sendGain
      }
      if (dlyGain > 0) {
        delayInL[i] = (delayInL[i] ?? 0) + l * dlyGain
        delayInR[i] = (delayInR[i] ?? 0) + r * dlyGain
      }
    }
    stemReports.push({
      part: 'drums',
      profile: drumRig.profile,
      core: 'drums',
      faderDb: Math.round(drumRig.channel.level * 100) / 100,
      pan: Math.round(drumRig.channel.pan * 100) / 100,
      rmsDb: rmsDbOf(rendered.left, rendered.right),
      peakDb: peakDbOf(rendered.left, rendered.right),
      noteCount: rendered.noteCount,
    })
    if (includeStems) {
      stemAudio.drums = { left: rendered.left, right: rendered.right }
    }
  }

  for (const part of CALIBRATION_PARTS) {
    const partRig = rig.parts[part]
    if (partRig === undefined) continue
    const profileName = partRig.profile
    const preset = WASM_PROFILE_PRESETS[profileName]
    const spec =
      profileName in SYNTHS ? SYNTHS[profileName as SynthName] : undefined
    if (preset === undefined || spec === undefined) continue

    const { maxVoices, voiceNormDb } = wasmVoiceGainParams(
      preset.core,
      spec.voices
    )
    const gainOffsetDb =
      WASM_CORE_GAIN_OFFSET_DB[preset.core] + (preset.gainTrimDb ?? 0)
    const partGain = dbToGain(
      spec.level + voiceNormDb + gainOffsetDb + partRig.channel.level
    )
    const pan = Math.max(-1, Math.min(1, partRig.channel.pan))
    const panAngle = ((pan + 1) * Math.PI) / 4
    const panL = Math.cos(panAngle) * partGain
    const panR = Math.sin(panAngle) * partGain

    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: preset.core,
      maxVoices,
    })
    for (const [param, value] of Object.entries(preset.params)) {
      if (value !== undefined && param in WASM_SYNTH_PARAM_ID) {
        synth.setParam(param as WasmSynthParam, value)
      }
    }
    synth.setParam(
      'tone',
      resolveWasmKnobValue('tone', partRig.knobs.tone, preset.params)
    )
    synth.setParam(
      'decay',
      resolveWasmKnobValue('decay', partRig.knobs.decay, preset.params)
    )
    synth.setParam(
      'color',
      resolveWasmKnobValue('color', partRig.knobs.color, preset.params)
    )
    synth.setParam(
      'space',
      resolveWasmKnobValue('space', partRig.knobs.space, preset.params)
    )

    interface ScheduledEvent {
      readonly frame: number
      readonly kind: 'on' | 'off'
      readonly note: number
      readonly velocity: number
    }
    const events: ScheduledEvent[] = []
    let noteCount = 0
    for (const clip of clips) {
      if (clip.part !== part) continue
      for (const note of clip.notes) {
        const relStep = note.step
        if (relStep < 0 || relStep >= totalSteps) continue
        noteCount++
        const onFrame = Math.floor(relStep * secondsPerStep * sampleRate)
        const offFrame = Math.min(
          totalFrames - 1,
          Math.floor((relStep + note.length) * secondsPerStep * sampleRate)
        )
        const velocity = Math.max(0.05, Math.min(1, note.loudness / 127))
        events.push({ frame: onFrame, kind: 'on', note: note.note, velocity })
        events.push({ frame: offFrame, kind: 'off', note: note.note, velocity })
      }
    }
    events.sort((a, b) => a.frame - b.frame || (a.kind === 'off' ? -1 : 1))

    const stemL = new Float32Array(totalFrames)
    const stemR = new Float32Array(totalFrames)
    let eventIdx = 0
    const blockSize = synth.maxBlockFrames
    for (let frame = 0; frame < totalFrames; frame += blockSize) {
      const blockEnd = Math.min(totalFrames, frame + blockSize)
      while (eventIdx < events.length) {
        const ev = events[eventIdx]
        if (ev === undefined || ev.frame >= blockEnd) break
        if (ev.kind === 'on') {
          synth.noteOn(ev.note, ev.velocity)
        } else {
          synth.noteOff(ev.note)
        }
        eventIdx++
      }
      const count = blockEnd - frame
      const out = synth.render(count)
      for (let i = 0; i < count; i++) {
        stemL[frame + i] = (out.left[i] ?? 0) * panL
        stemR[frame + i] = (out.right[i] ?? 0) * panR
      }
    }

    applyChannelFiltersInPlace(
      stemL,
      stemR,
      partRig.channel.inserts,
      partRig.channel.eq,
      sampleRate
    )

    const sendGain = part === 'bass' ? 0 : reverbSendGain(partRig.channel.sends)
    const dlyGain = part === 'bass' ? 0 : delaySendGain(partRig.channel.sends)
    for (let i = 0; i < totalFrames; i++) {
      const l = stemL[i] ?? 0
      const r = stemR[i] ?? 0
      mixL[i] = (mixL[i] ?? 0) + l
      mixR[i] = (mixR[i] ?? 0) + r
      if (sendGain > 0) {
        reverbInL[i] = (reverbInL[i] ?? 0) + l * sendGain
        reverbInR[i] = (reverbInR[i] ?? 0) + r * sendGain
      }
      if (dlyGain > 0) {
        delayInL[i] = (delayInL[i] ?? 0) + l * dlyGain
        delayInR[i] = (delayInR[i] ?? 0) + r * dlyGain
      }
    }

    stemReports.push({
      part,
      profile: profileName,
      core: preset.core,
      faderDb: Math.round(partRig.channel.level * 100) / 100,
      pan: Math.round(pan * 100) / 100,
      rmsDb: rmsDbOf(stemL, stemR),
      peakDb: peakDbOf(stemL, stemR),
      noteCount,
    })

    if (includeStems) {
      stemAudio[part] = { left: stemL, right: stemR }
    }
  }

  // Render optional `rig.layers` (e.g. `tron`'s `bass-bite`) through real WASM synths.
  for (const layer of Object.values(rig.layers ?? {})) {
    const profileName = layer.profile
    const preset = WASM_PROFILE_PRESETS[profileName]
    const spec =
      profileName in SYNTHS ? SYNTHS[profileName as SynthName] : undefined
    if (preset === undefined || spec === undefined) continue

    const { maxVoices, voiceNormDb } = wasmVoiceGainParams(
      preset.core,
      spec.voices
    )
    const gainOffsetDb =
      WASM_CORE_GAIN_OFFSET_DB[preset.core] + (preset.gainTrimDb ?? 0)
    const layerGain = dbToGain(
      spec.level + voiceNormDb + gainOffsetDb + layer.channel.level
    )
    const pan = Math.max(-1, Math.min(1, layer.channel.pan))
    const panAngle = ((pan + 1) * Math.PI) / 4
    const panL = Math.cos(panAngle) * layerGain
    const panR = Math.sin(panAngle) * layerGain

    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: preset.core,
      maxVoices,
    })
    for (const [param, value] of Object.entries(preset.params)) {
      if (value !== undefined && param in WASM_SYNTH_PARAM_ID) {
        synth.setParam(param as WasmSynthParam, value)
      }
    }
    for (const knob of ['tone', 'decay', 'color', 'space'] as const) {
      synth.setParam(
        knob,
        resolveWasmKnobValue(knob, layer.knobs[knob], preset.params)
      )
    }

    const events: {
      readonly frame: number
      readonly kind: 'on' | 'off'
      readonly note: number
      readonly velocity: number
    }[] = []
    for (const clip of clips) {
      if (clip.part !== layer.role) continue
      for (const note of clip.notes) {
        if (note.step < 0 || note.step >= totalSteps) continue
        const onFrame = Math.floor(note.step * secondsPerStep * sampleRate)
        const offFrame = Math.min(
          totalFrames - 1,
          Math.floor((note.step + note.length) * secondsPerStep * sampleRate)
        )
        const velocity = Math.max(0.05, Math.min(1, note.loudness / 127))
        events.push({ frame: onFrame, kind: 'on', note: note.note, velocity })
        events.push({ frame: offFrame, kind: 'off', note: note.note, velocity })
      }
    }
    if (events.length === 0) continue
    events.sort((a, b) => a.frame - b.frame || (a.kind === 'off' ? -1 : 1))

    const layerL = new Float32Array(totalFrames)
    const layerR = new Float32Array(totalFrames)
    let eventIdx = 0
    const blockSize = synth.maxBlockFrames
    for (let frame = 0; frame < totalFrames; frame += blockSize) {
      const blockEnd = Math.min(totalFrames, frame + blockSize)
      while (eventIdx < events.length) {
        const ev = events[eventIdx]
        if (ev === undefined || ev.frame >= blockEnd) break
        if (ev.kind === 'on') synth.noteOn(ev.note, ev.velocity)
        else synth.noteOff(ev.note)
        eventIdx++
      }
      const count = blockEnd - frame
      const out = synth.render(count)
      for (let i = 0; i < count; i++) {
        layerL[frame + i] = (out.left[i] ?? 0) * panL
        layerR[frame + i] = (out.right[i] ?? 0) * panR
      }
    }
    applyChannelFiltersInPlace(
      layerL,
      layerR,
      layer.channel.inserts,
      layer.channel.eq,
      sampleRate
    )
    const sendGain =
      layer.role === 'bass' ? 0 : reverbSendGain(layer.channel.sends)
    const dlyGain =
      layer.role === 'bass' ? 0 : delaySendGain(layer.channel.sends)
    for (let i = 0; i < totalFrames; i++) {
      const l = layerL[i] ?? 0
      const r = layerR[i] ?? 0
      mixL[i] = (mixL[i] ?? 0) + l
      mixR[i] = (mixR[i] ?? 0) + r
      if (sendGain > 0) {
        reverbInL[i] = (reverbInL[i] ?? 0) + l * sendGain
        reverbInR[i] = (reverbInR[i] ?? 0) + r * sendGain
      }
      if (dlyGain > 0) {
        delayInL[i] = (delayInL[i] ?? 0) + l * dlyGain
        delayInR[i] = (delayInR[i] ?? 0) + r * dlyGain
      }
    }
  }

  // Render lightweight offline `effects` stem (booms, risers, swells) when present.
  const fxRig = rig.parts.effects
  const fxNotes = clips
    .filter((clip) => clip.part === 'effects')
    .flatMap((clip) => clip.notes)
  if (fxRig !== undefined && fxNotes.length > 0) {
    const fxL = new Float32Array(totalFrames)
    const fxR = new Float32Array(totalFrames)
    const fxGain = dbToGain(fxRig.channel.level - 6)
    const sendGain = reverbSendGain(fxRig.channel.sends)
    const dlyGain = delaySendGain(fxRig.channel.sends)
    let fxCount = 0
    for (const note of fxNotes) {
      if (note.step < 0 || note.step >= totalSteps) continue
      fxCount++
      const startFrame = Math.floor(note.step * secondsPerStep * sampleRate)
      const durFrames = Math.min(
        totalFrames - startFrame,
        Math.max(1, Math.floor(note.length * secondsPerStep * sampleRate))
      )
      const vel = (note.loudness / 127) * fxGain
      const isBoom = note.note <= 50
      let phase = 0
      let seedState = (note.step * 2654435761 + note.note) >>> 0
      for (let i = 0; i < durFrames; i++) {
        const t = i / sampleRate
        const progress = i / durFrames
        let sample = 0
        if (isBoom) {
          const hz = 55 + 75 * Math.exp(-t / 0.18)
          phase += hz / sampleRate
          sample = Math.sin(2 * Math.PI * phase) * Math.exp(-t / 0.65) * vel
        } else {
          seedState = (Math.imul(seedState, 1664525) + 1013904223) >>> 0
          const white = (seedState / 4294967296) * 2 - 1
          const env = note.note === 64 ? 1 - progress : progress * progress
          sample = white * env * vel * 0.25
        }
        const f = startFrame + i
        fxL[f] = (fxL[f] ?? 0) + sample
        fxR[f] = (fxR[f] ?? 0) + sample
        mixL[f] = (mixL[f] ?? 0) + sample
        mixR[f] = (mixR[f] ?? 0) + sample
        if (!isBoom && sendGain > 0) {
          reverbInL[f] = (reverbInL[f] ?? 0) + sample * sendGain
          reverbInR[f] = (reverbInR[f] ?? 0) + sample * sendGain
        }
        if (!isBoom && dlyGain > 0) {
          delayInL[f] = (delayInL[f] ?? 0) + sample * dlyGain
          delayInR[f] = (delayInR[f] ?? 0) + sample * dlyGain
        }
      }
    }
    stemReports.push({
      part: 'effects',
      profile: fxRig.profile,
      core: 'effects',
      faderDb: Math.round(fxRig.channel.level * 100) / 100,
      pan: 0,
      rmsDb: rmsDbOf(fxL, fxR),
      peakDb: peakDbOf(fxL, fxR),
      noteCount: fxCount,
    })
    if (includeStems) {
      stemAudio.effects = { left: fxL, right: fxR }
    }
  }

  // Sum tempo-synced stereo ping-pong delay return into the mix and reverb bus.
  const delaySpec = rig.returns.delay
  const delayReturn = renderStereoDelaySend(
    delayInL,
    delayInR,
    delaySpec.steps * secondsPerStep,
    delaySpec.feedback,
    delaySpec.level,
    sampleRate
  )
  const delayReverbSend =
    delaySpec.reverb > -60 ? dbToGain(delaySpec.reverb) : 0
  for (let i = 0; i < totalFrames; i++) {
    const dl = delayReturn.left[i] ?? 0
    const dr = delayReturn.right[i] ?? 0
    mixL[i] = (mixL[i] ?? 0) + dl
    mixR[i] = (mixR[i] ?? 0) + dr
    if (delayReverbSend > 0) {
      reverbInL[i] = (reverbInL[i] ?? 0) + dl * delayReverbSend
      reverbInR[i] = (reverbInR[i] ?? 0) + dr * delayReverbSend
    }
  }

  // Sum stereo studio reverb return into the mix bus.
  const reverb = renderStereoReverbSend(reverbInL, reverbInR, sampleRate)
  for (let i = 0; i < totalFrames; i++) {
    mixL[i] = (mixL[i] ?? 0) + (reverb.left[i] ?? 0)
    mixR[i] = (mixR[i] ?? 0) + (reverb.right[i] ?? 0)
  }

  // Master stage: master.level + unity-slope tape soft-clip (drive=0.22) + -1 dBFS ceiling.
  const dryTape = 1 - MASTER_TAPE_DRIVE
  for (let i = 0; i < totalFrames; i++) {
    const rawL = (mixL[i] ?? 0) * masterGain
    const rawR = (mixR[i] ?? 0) * masterGain
    const tapeL =
      dryTape * rawL + MASTER_TAPE_DRIVE * (Math.tanh(rawL * 1.45) / 1.45)
    const tapeR =
      dryTape * rawR + MASTER_TAPE_DRIVE * (Math.tanh(rawR * 1.45) / 1.45)
    mixL[i] = Math.max(
      -MASTER_CEILING_LINEAR,
      Math.min(MASTER_CEILING_LINEAR, tapeL)
    )
    mixR[i] = Math.max(
      -MASTER_CEILING_LINEAR,
      Math.min(MASTER_CEILING_LINEAR, tapeR)
    )
  }

  const mixSound: Sound = { left: mixL, right: mixR }
  const measured = measure(mixSound, sampleRate)
  const report: TrackWindowReport = {
    station,
    seed,
    track: active.index,
    trackSeed: active.seed,
    sheet: active.sheet.name,
    style: active.style,
    form: active.form,
    rigId: active.rigId,
    key: active.key,
    tempo: active.tempo,
    bar,
    bars,
    loudness: measured.loudness,
    truePeak: Math.round(truePeakOf(mixSound) * 10) / 10,
    width: measured.width,
    spectral4: spectral4Of(mixSound, sampleRate),
    subMonoCorr: subMonoCorrOf(mixSound, sampleRate),
    crestDb: crestDbOf(mixSound, sampleRate),
    hasNaN: hasNaN(mixL, mixR),
    stems: stemReports,
  }

  return {
    mixL,
    mixR,
    sampleRate,
    ...(includeStems && {
      stems: stemAudio,
    }),
    report,
  }
}

const MAX_PEAK_DB = -0.5
const MAX_PRESET_DEVIATION_DB = 2.2
const MIN_SUB_MONO_CORR = 0.85
const MAX_DRUMS_OVER_MELODIC_DB = 2.0
const MAX_DRUMS_UNDER_MELODIC_DB = 4.5
const MAX_AMBIENT_DRUMS_UNDER_MELODIC_DB = 5.5
const MAX_STEM_BURIED_UNDER_DRUMS_DB = 6.5
const FULL_BAND_DRUM_MIN_RMS_DB = -32
const FULL_BAND_DRUM_MIN_NOTES = 60

export interface StationReferenceTarget {
  readonly lufs: readonly [min: number, max: number]
  readonly crestDb: readonly [min: number, max: number]
  readonly widthPct: readonly [min: number, max: number]
  readonly minSubMonoCorr: number
  /** Target stem levels in dB relative to drums (`0.0 dB`). */
  readonly relStems: Readonly<
    Record<CalibrationPart, readonly [min: number, max: number]>
  >
}

/**
 * Commercial mastering & 5-stem hierarchy reference targets for all 9 DJ
 * stations (derived from `reference-targets.md` / streaming `-14 LUFS` norms).
 */
export const STATION_REFERENCE_TARGETS: Readonly<
  Record<DjStationId, StationReferenceTarget>
> = {
  'synthwave-fm': {
    lufs: [-16.5, -10.5],
    crestDb: [9.0, 14.0],
    widthPct: [20, 36],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 3.5],
      chords: [-5.5, 2.5],
      arp: [-5.5, 3.0],
      lead: [-3.0, 3.5],
    },
  },
  'nightdrive-radio': {
    lufs: [-16.5, -10.5],
    crestDb: [9.0, 14.0],
    widthPct: [20, 38],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 2.5],
      chords: [-5.0, 2.5],
      arp: [-5.5, 4.0],
      lead: [-3.5, 2.5],
    },
  },
  'tron-grid': {
    lufs: [-17.5, -10.5],
    crestDb: [8.5, 14.5],
    widthPct: [22, 40],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 2.5],
      chords: [-5.5, 3.5],
      arp: [-5.5, 2.5],
      lead: [-3.5, 2.5],
    },
  },
  'outrun-arcade': {
    lufs: [-16.5, -10.5],
    crestDb: [8.5, 13.5],
    widthPct: [16, 35],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 2.5],
      chords: [-5.5, 1.5],
      arp: [-5.5, 1.5],
      lead: [-2.5, 2.5],
    },
  },
  'deep-space': {
    lufs: [-18.0, -11.0],
    crestDb: [9.5, 14.5],
    widthPct: [26, 46],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-3.0, 6.0],
      chords: [-4.0, 8.5],
      arp: [-5.5, 3.0],
      lead: [-4.5, 3.0],
    },
  },
  'solar-flare': {
    lufs: [-16.5, -10.5],
    crestDb: [9.0, 14.0],
    widthPct: [16, 42],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 2.5],
      chords: [-5.0, 1.5],
      arp: [-6.0, 1.5],
      lead: [-2.5, 2.5],
    },
  },
  'forge-dark': {
    lufs: [-16.5, -10.5],
    crestDb: [8.5, 14.0],
    widthPct: [16, 38],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 2.5],
      chords: [-5.5, 2.5],
      arp: [-5.5, 2.0],
      lead: [-2.5, 2.5],
    },
  },
  'french-disco': {
    lufs: [-16.5, -11.5],
    crestDb: [9.5, 15.0],
    widthPct: [18, 38],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-2.5, 3.0],
      chords: [-3.5, 3.0],
      arp: [-3.5, 4.0],
      lead: [-2.5, 3.5],
    },
  },
  'space-prog': {
    lufs: [-19.5, -12.0],
    crestDb: [10.0, 16.5],
    widthPct: [22, 46],
    minSubMonoCorr: 0.85,
    relStems: {
      bass: [-3.0, 4.5],
      chords: [-4.0, 4.5],
      arp: [-5.5, 4.5],
      lead: [-4.5, 4.5],
    },
  },
}

/**
 * Full-band 5-stem balance guard for a rendered Chorus window.
 * On any full-band groove (`drums.rmsDb > -32` and `drums.noteCount >= 60`):
 * - Drums must never exceed the loudest active melodic stem by more than `+2.0 dB`.
 * - No active melodic stem (`bass`, `chords`, `arp`, `lead`) may be buried more
 *   than `6.5 dB` below drums.
 */
export function checkFullBandStemBalance(
  report: TrackWindowReport
): readonly string[] {
  const issues: string[] = []
  const drumsStem = report.stems.find((s) => s.part === 'drums')
  if (
    drumsStem === undefined ||
    drumsStem.rmsDb <= FULL_BAND_DRUM_MIN_RMS_DB ||
    drumsStem.noteCount < FULL_BAND_DRUM_MIN_NOTES
  ) {
    return issues
  }
  const activeMelodic = CALIBRATION_PARTS.flatMap((part) => {
    const stem = report.stems.find((s) => s.part === part)
    return stem !== undefined && stem.noteCount > 0 && stem.rmsDb > -45
      ? [stem]
      : []
  })
  if (activeMelodic.length === 0) return issues
  const loudestMelodic = Math.max(...activeMelodic.map((s) => s.rmsDb))
  const drumLeadDb = Math.round((drumsStem.rmsDb - loudestMelodic) * 10) / 10
  if (drumLeadDb > MAX_DRUMS_OVER_MELODIC_DB) {
    issues.push(
      `drums>${MAX_DRUMS_OVER_MELODIC_DB.toFixed(1)}dB above band (+${drumLeadDb.toFixed(1)}dB)`
    )
  }
  const maxUnderDb =
    report.station === 'deep-space'
      ? MAX_AMBIENT_DRUMS_UNDER_MELODIC_DB
      : MAX_DRUMS_UNDER_MELODIC_DB
  if (drumLeadDb < -maxUnderDb) {
    issues.push(
      `drums buried ${drumLeadDb.toFixed(1)}dB under band (limit -${maxUnderDb.toFixed(1)}dB)`
    )
  }
  for (const stem of activeMelodic) {
    const deficitDb = Math.round((drumsStem.rmsDb - stem.rmsDb) * 10) / 10
    if (deficitDb > MAX_STEM_BURIED_UNDER_DRUMS_DB) {
      issues.push(
        `${stem.part} buried -${deficitDb.toFixed(1)}dB under drums (limit -${MAX_STEM_BURIED_UNDER_DRUMS_DB.toFixed(1)}dB)`
      )
    }
  }
  return issues
}

/** Compare a rendered station report against its commercial reference targets. */
export function compareStationToReference(
  report: TrackWindowReport,
  customTarget?: StationReferenceTarget
): readonly string[] {
  const ref = customTarget ?? STATION_REFERENCE_TARGETS[report.station]
  const notes: string[] = []
  if (report.loudness < ref.lufs[0]) {
    notes.push(`LUFS<${ref.lufs[0]}`)
  } else if (report.loudness > ref.lufs[1]) {
    notes.push(`LUFS>${ref.lufs[1]}`)
  }
  if (report.crestDb < ref.crestDb[0]) {
    notes.push(`Crest<${ref.crestDb[0]}`)
  } else if (report.crestDb > ref.crestDb[1]) {
    notes.push(`Crest>${ref.crestDb[1]}`)
  }
  if (report.width < ref.widthPct[0]) {
    notes.push(`W<${ref.widthPct[0]}%`)
  } else if (report.width > ref.widthPct[1]) {
    notes.push(`W>${ref.widthPct[1]}%`)
  }
  if (report.subMonoCorr < ref.minSubMonoCorr) {
    notes.push(`SubC<${ref.minSubMonoCorr}`)
  }
  const drumsStem = report.stems.find((s) => s.part === 'drums')
  if (drumsStem !== undefined && drumsStem.rmsDb > -45) {
    for (const part of CALIBRATION_PARTS) {
      const stem = report.stems.find((s) => s.part === part)
      if (stem === undefined || stem.noteCount === 0) continue
      const relDb = Math.round((stem.rmsDb - drumsStem.rmsDb) * 10) / 10
      const [lo, hi] = ref.relStems[part]
      if (relDb < lo) notes.push(`${part}<${lo}dB`)
      else if (relDb > hi) notes.push(`${part}>+${hi}dB`)
    }
  }
  return notes
}

function median(values: readonly number[]): number {
  const sorted = [...values].toSorted((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length === 0) return 0
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

function flagValue(args: readonly string[], name: string): string | undefined {
  const idx = args.indexOf(name)
  if (idx === -1) return undefined
  return args[idx + 1]
}

async function runAudit(): Promise<number> {
  const failures: string[] = []
  console.log('# WASM Preset Pocket Audit\n')
  console.log(
    '| Part | Profile | Core | Fader (dB) | RMS (dBFS) | Median Δ | Peak (dBFS) | Crest (dB) | Status |'
  )
  console.log(
    '| ---- | ------- | ---- | ---------: | ---------: | -------: | ----------: | ---------: | ------ |'
  )

  const partMedians: Partial<Record<CalibrationPart, number>> = {}
  for (const part of CALIBRATION_PARTS) {
    const rows: PresetMixMeasurement[] = []
    for (const profile of CALIBRATION_PRESETS[part]) {
      rows.push(await measurePresetInMix({ profile, part }))
    }
    const med = median(rows.map((r) => r.rmsDb))
    partMedians[part] = Math.round(med * 10) / 10
    for (const row of rows) {
      const delta = Math.round((row.rmsDb - med) * 10) / 10
      const issues: string[] = []
      if (row.hasNaN) issues.push('NaN')
      if (row.peakDb > MAX_PEAK_DB) issues.push(`clip>${MAX_PEAK_DB}`)
      if (Math.abs(delta) > MAX_PRESET_DEVIATION_DB) {
        issues.push(`Δ>${MAX_PRESET_DEVIATION_DB}`)
      }
      const status = issues.length === 0 ? 'OK' : `FAIL (${issues.join(', ')})`
      if (issues.length > 0) failures.push(`${part}/${row.profile}: ${status}`)
      console.log(
        `| ${part} | ${row.profile} | ${row.core} | ${row.faderDb.toFixed(1)} | ${row.rmsDb.toFixed(1)} | ${delta >= 0 ? '+' : ''}${delta.toFixed(1)} | ${row.peakDb.toFixed(1)} | ${row.crestDb.toFixed(1)} | ${status} |`
      )
    }
  }

  const bassMed = partMedians.bass ?? SILENCE
  const chordsMed = partMedians.chords ?? SILENCE
  const arpMed = partMedians.arp ?? SILENCE
  const leadMed = partMedians.lead ?? SILENCE
  console.log('\n# Stem Hierarchy Check\n')
  console.log(
    `- Medians (dBFS): bass=${bassMed.toFixed(1)}  chords=${chordsMed.toFixed(1)}  arp=${arpMed.toFixed(1)}  lead=${leadMed.toFixed(1)}`
  )
  if (bassMed > leadMed + 1.5) {
    const msg = `hierarchy/bass: bassMedian (${bassMed.toFixed(1)}) > leadMedian + 1.5 (${(leadMed + 1.5).toFixed(1)})`
    failures.push(msg)
    console.log(`- FAIL: ${msg}`)
  } else {
    console.log(
      `- OK: bassMedian (${bassMed.toFixed(1)}) <= leadMedian + 1.5 (${(leadMed + 1.5).toFixed(1)})`
    )
  }
  if (arpMed < chordsMed - 3.5) {
    const msg = `hierarchy/arp-low: arpMedian (${arpMed.toFixed(1)}) < chordsMedian - 3.5 (${(chordsMed - 3.5).toFixed(1)})`
    failures.push(msg)
    console.log(`- FAIL: ${msg}`)
  } else if (arpMed > leadMed + 0.5) {
    const msg = `hierarchy/arp-high: arpMedian (${arpMed.toFixed(1)}) > leadMedian + 0.5 (${(leadMed + 0.5).toFixed(1)})`
    failures.push(msg)
    console.log(`- FAIL: ${msg}`)
  } else {
    console.log(
      `- OK: arpMedian (${arpMed.toFixed(1)}) in [${(chordsMed - 3.5).toFixed(1)}, ${(leadMed + 0.5).toFixed(1)}]`
    )
  }

  console.log('\n# Station 8-Bar Chorus Sweep\n')
  console.log(
    '| Station | Sheet | Key | BPM | LUFS | True Peak | Sub / LM / PRS / AIR | Sub Corr | Crest | Status |'
  )
  console.log(
    '| ------- | ----- | --- | --: | ---: | --------: | -------------------- | -------: | ----: | ------ |'
  )

  for (const station of DJ_STATION_IDS) {
    const { report } = await renderTrackWindow({
      station,
      seed: 'calibrate-sweep',
      track: 1,
      bar: 16,
      bars: 8,
    })
    const issues: string[] = []
    if (report.hasNaN) issues.push('NaN')
    if (report.truePeak > MAX_PEAK_DB) issues.push(`clip>${MAX_PEAK_DB}`)
    if (report.subMonoCorr < MIN_SUB_MONO_CORR) {
      issues.push(`subCorr<${MIN_SUB_MONO_CORR}`)
    }
    issues.push(...checkFullBandStemBalance(report))
    const status = issues.length === 0 ? 'OK' : `FAIL (${issues.join(', ')})`
    if (issues.length > 0) failures.push(`station/${station}: ${status}`)
    const s4 = `${report.spectral4.sub}/${report.spectral4.lowMid}/${report.spectral4.presence}/${report.spectral4.air}`
    console.log(
      `| ${station} | ${report.sheet} | ${report.key} | ${report.tempo} | ${report.loudness.toFixed(1)} | ${report.truePeak.toFixed(1)} | ${s4} | ${report.subMonoCorr.toFixed(3)} | ${report.crestDb.toFixed(1)} | ${status} |`
    )
  }

  // DNA spread check across 3 distinct seeds on synthwave-fm.
  const dnaLoudnesses: number[] = []
  for (const dnaSeed of ['dna-a', 'dna-b', 'dna-c'] as const) {
    const { report } = await renderTrackWindow({
      station: 'synthwave-fm',
      seed: dnaSeed,
      track: 1,
      bar: 16,
      bars: 4,
    })
    dnaLoudnesses.push(report.loudness)
  }
  const dnaSpread = checkDnaSpread(dnaLoudnesses, 4.5)
  console.log('\n# DNA Spread Check\n')
  console.log(
    `- synthwave-fm 3-seed spread: ${dnaSpread.spread.toFixed(1)} dB (${dnaSpread.ok ? 'OK' : 'FAIL (> 4.5 dB)'})`
  )
  if (!dnaSpread.ok) {
    failures.push(
      `dna/synthwave-fm: spread ${dnaSpread.spread.toFixed(1)} > 4.5 dB`
    )
  }

  if (failures.length > 0) {
    console.error(`\nCalibration FAILED (${failures.length} issues):`)
    for (const f of failures) console.error(`- ${f}`)
    return 1
  }
  console.log('\nCalibration PASSED.')
  return 0
}

async function runReplay(args: readonly string[]): Promise<number> {
  const station = (flagValue(args, '--station') ??
    'synthwave-fm') as DjStationId
  if (!DJ_STATION_IDS.includes(station)) {
    console.error(
      `Unknown station "${station}". Valid: ${DJ_STATION_IDS.join(', ')}`
    )
    return 1
  }
  const seed = flagValue(args, '--seed') ?? 'calibrate-replay'
  const track = Number.parseInt(flagValue(args, '--track') ?? '1', 10)
  const bar = Number.parseInt(flagValue(args, '--bar') ?? '0', 10)
  const bars = Number.parseInt(flagValue(args, '--bars') ?? '8', 10)
  const outDir = flagValue(args, '--out') ?? '.local/calibration'
  const includeStems = args.includes('--stems')

  const result = await renderTrackWindow({
    station,
    seed,
    track,
    bar,
    bars,
    stems: includeStems,
  })
  const { report } = result

  mkdirSync(outDir, { recursive: true })
  const baseName = `${station}-t${track}-b${bar}-${bars}bars`
  const mixPath = join(outDir, `${baseName}.wav`)
  writeFileSync(
    mixPath,
    encodeStereoWav(result.mixL, result.mixR, result.sampleRate)
  )

  const writtenFiles = [mixPath]
  if (includeStems && result.stems !== undefined) {
    for (const part of ALL_TRACK_PARTS) {
      const stem = result.stems[part]
      if (stem === undefined) continue
      const stemPath = join(outDir, `${baseName}-${part}.wav`)
      writeFileSync(
        stemPath,
        encodeStereoWav(stem.left, stem.right, result.sampleRate)
      )
      writtenFiles.push(stemPath)
    }
  }

  console.log(
    `Replay: ${station} seed=${seed} track=${track} bars=${bar}..${bar + bars} (${report.sheet}, ${report.style}, ${report.key}, ${report.tempo} BPM)`
  )
  console.log(
    `Mix: loudness=${report.loudness.toFixed(1)} LUFS  truePeak=${report.truePeak.toFixed(1)} dBTP  subCorr=${report.subMonoCorr.toFixed(3)}  crest=${report.crestDb.toFixed(1)} dB`
  )
  console.log(
    `Spectral4 (dB): sub=${report.spectral4.sub} lowMid=${report.spectral4.lowMid} presence=${report.spectral4.presence} air=${report.spectral4.air}`
  )
  console.log('Files:')
  for (const file of writtenFiles) console.log(`  - ${file}`)
  console.log('\nJSON:')
  console.log(JSON.stringify(report, null, 2))
  return 0
}

async function runStations(args: readonly string[]): Promise<number> {
  const seed = flagValue(args, '--seed') ?? 'calibrate-stations'
  const bar = Number.parseInt(flagValue(args, '--bar') ?? '16', 10)
  const bars = Number.parseInt(flagValue(args, '--bars') ?? '8', 10)
  const outDir = flagValue(args, '--out') ?? '.local/calibration/stations'
  mkdirSync(outDir, { recursive: true })

  console.log('# Full-Band 5-Piece Station Mastering Report\n')
  console.log(
    '| Station | Sheet | Key | BPM | LUFS | Peak | Width | Crest | Sub Corr | Sub/LM/PRS/AIR | Stems (D / B / C / A / L dBFS) | vs Ref |'
  )
  console.log(
    '| ------- | ----- | --- | --: | ---: | ---: | ----: | ----: | -------: | -------------- | ------------------------------ | ------ |'
  )

  for (const station of DJ_STATION_IDS) {
    const result = await renderTrackWindow({
      station,
      seed,
      track: 1,
      bar,
      bars,
    })
    const { report } = result
    const wavPath = join(outDir, `${station}.wav`)
    writeFileSync(
      wavPath,
      encodeStereoWav(result.mixL, result.mixR, result.sampleRate)
    )
    const stemDb = (part: TrackStemPart) => {
      const found = report.stems.find((s) => s.part === part)
      return found === undefined ? '—' : found.rmsDb.toFixed(1)
    }
    const s4 = `${report.spectral4.sub}/${report.spectral4.lowMid}/${report.spectral4.presence}/${report.spectral4.air}`
    const stemsCol = `${stemDb('drums')} / ${stemDb('bass')} / ${stemDb('chords')} / ${stemDb('arp')} / ${stemDb('lead')}`
    const refNotes = compareStationToReference(report)
    const vsRef = refNotes.length === 0 ? 'OK' : refNotes.join(', ')
    console.log(
      `| ${station} | ${report.sheet} | ${report.key} | ${report.tempo} | ${report.loudness.toFixed(1)} | ${report.truePeak.toFixed(1)} | ${report.width.toFixed(1)}% | ${report.crestDb.toFixed(1)} | ${report.subMonoCorr.toFixed(3)} | ${s4} | ${stemsCol} | ${vsRef} |`
    )
  }
  console.log(
    `\nWrote ${DJ_STATION_IDS.length} full-band station WAVs to ${outDir}/`
  )
  return 0
}

/** Run the calibration audit, station mastering export, or exact track replay CLI. */
export async function runCalibrationCli(
  args: readonly string[] = process.argv.slice(2)
): Promise<number> {
  const code =
    args[0] === 'stations' || args.includes('--all-stations')
      ? await runStations(args.slice(1))
      : args[0] === 'replay'
        ? await runReplay(args.slice(1))
        : await runAudit()
  process.exitCode = code
  return code
}

export { DJ_STATION_IDS, type DjStationId }
