import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vite-plus/test'
import {
  createToneSynthWorkletClass,
  loadWasmSynth,
  WASM_CORE_GAIN_OFFSET_DB,
  WASM_PROFILE_PRESETS,
  WASM_SYNTH_CORES,
  type WasmSynthCoreName,
  type WorkletProcessorLike,
} from '../src/index.js'

const WASM_PATH = fileURLToPath(
  new URL('../wasm/tone_synth.wasm', import.meta.url)
)
const wasmBytes = await readFile(WASM_PATH)

function measureBlocks(
  left: Float32Array,
  right: Float32Array
): { peak: number; diffRms: number; hasNan: boolean } {
  let peak = 0
  let diffSum = 0
  let hasNan = false
  for (let i = 0; i < left.length; i++) {
    const l = left[i] ?? 0
    const r = right[i] ?? 0
    if (!Number.isFinite(l) || !Number.isFinite(r)) hasNan = true
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    const d = l - r
    diffSum += d * d
  }
  return {
    peak,
    diffRms: Math.sqrt(diffSum / Math.max(1, left.length)),
    hasNan,
  }
}

describe('tone-rack-wasm', () => {
  it.each<WasmSynthCoreName>(WASM_SYNTH_CORES)(
    'renders non-silent, bounded, zero-NaN stereo audio for %s chord',
    async (core) => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core,
        maxVoices: 8,
      })

      for (const note of [48, 55, 60, 64, 67]) {
        synth.noteOn(note, 0.85)
      }
      expect(synth.activeVoices()).toBe(5)

      let maxPeak = 0
      let hasNan = false
      let totalDiff = 0
      for (let block = 0; block < 20; block++) {
        const { left, right } = synth.render(128)
        const stats = measureBlocks(left, right)
        maxPeak = Math.max(maxPeak, stats.peak)
        hasNan ||= stats.hasNan
        totalDiff += stats.diffRms
      }

      expect(hasNan).toBe(false)
      expect(maxPeak).toBeGreaterThan(0.05)
      expect(maxPeak).toBeLessThanOrEqual(1.0)
      expect(totalDiff).toBeGreaterThan(0.01)
    }
  )

  it('steals voices cleanly when exceeding maxVoices', async () => {
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate: 44_100,
      core: 'va-supersaw',
      maxVoices: 8,
    })

    for (let i = 0; i < 20; i++) {
      synth.noteOn(48 + i, 0.8)
    }
    expect(synth.activeVoices()).toBe(8)

    const { left, right } = synth.render(128)
    const stats = measureBlocks(left, right)
    expect(stats.hasNan).toBe(false)
    expect(stats.peak).toBeGreaterThan(0.02)
    expect(stats.peak).toBeLessThanOrEqual(1.0)
  })

  it('responds audibly to tone, color, and space parameters', async () => {
    const renderWith = async (tone: number, color: number, space: number) => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: 'va-supersaw',
        maxVoices: 8,
      })
      synth.setParam('tone', tone)
      synth.setParam('color', color)
      synth.setParam('space', space)
      synth.noteOn(60, 0.9)
      synth.noteOn(67, 0.85)
      let peak = 0
      let diff = 0
      for (let i = 0; i < 12; i++) {
        const { left, right } = synth.render(128)
        const stats = measureBlocks(left, right)
        peak = Math.max(peak, stats.peak)
        diff += stats.diffRms
      }
      return { peak, diff }
    }

    const dark = await renderWith(0.1, 0.1, 0.0)
    const bright = await renderWith(0.95, 0.95, 1.0)
    expect(bright.peak).toBeGreaterThan(dark.peak)
    expect(bright.diff).toBeGreaterThan(dark.diff)
  })

  it('renders 1 full second of 8-voice x 7-osc SuperSaw well under 50ms', async () => {
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate: 44_100,
      core: 'va-supersaw',
      maxVoices: 8,
    })
    for (let i = 0; i < 8; i++) synth.noteOn(48 + i * 3, 0.85)

    const start = performance.now()
    for (let block = 0; block < 345; block++) {
      synth.render(128)
    }
    const elapsedMs = performance.now() - start
    expect(elapsedMs).toBeLessThan(50)
  })

  it.each<WasmSynthCoreName>(WASM_SYNTH_CORES)(
    'calibrates %s 3-note chord RMS into -16..-6 dBFS with voice norm compensation',
    async (core) => {
      const maxVoices = 8
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core,
        maxVoices,
      })
      synth.setParam('tone', 0.65)
      synth.setParam('decay', 0.55)
      synth.setParam('color', 0.5)
      synth.setParam('space', 0.5)
      for (const note of [57, 60, 64]) synth.noteOn(note, 0.8)

      let sumSq = 0
      let count = 0
      for (let b = 0; b < 80; b++) {
        const { left, right } = synth.render(128)
        if (b < 15) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          sumSq += l * l + r * r
          count += 2
        }
      }
      const rawRmsDb = 20 * Math.log10(Math.max(1e-9, Math.sqrt(sumSq / count)))
      const voiceNormDb = 20 * Math.log10(Math.max(1, maxVoices * 0.45))
      const calibratedDb =
        rawRmsDb + voiceNormDb + WASM_CORE_GAIN_OFFSET_DB[core]
      expect(calibratedDb).toBeGreaterThanOrEqual(-16)
      expect(calibratedDb).toBeLessThanOrEqual(-6)
    }
  )

  it('queues setParam and noteOn messages received before init resolves and replays them in order', async () => {
    const posted: unknown[] = []
    class MockProcessor implements WorkletProcessorLike {
      readonly port: WorkletProcessorLike['port'] = {
        onmessage: null,
        postMessage(message) {
          posted.push(message)
        },
      }
    }

    const Ctor = createToneSynthWorkletClass(MockProcessor, 44_100)
    const proc = new Ctor()
    const bytesCopy = wasmBytes.buffer.slice(
      wasmBytes.byteOffset,
      wasmBytes.byteOffset + wasmBytes.byteLength
    )

    // Trigger async init, then immediately send knob + note before WASM resolves.
    proc.port.onmessage?.({
      data: {
        type: 'init',
        wasmBytes: bytesCopy,
        core: 'va-supersaw',
        maxVoices: 8,
      },
    })
    proc.port.onmessage?.({
      data: { type: 'setParam', param: 'tone', value: 0.9 },
    })
    proc.port.onmessage?.({
      data: { type: 'noteOn', midiNote: 60, velocity: 0.85 },
    })

    // Wait for init promise to settle and flush queued messages.
    await new Promise((resolve) => setTimeout(resolve, 25))
    expect(posted).toContainEqual({ type: 'ready', core: 'va-supersaw' })

    const outL = new Float32Array(128)
    const outR = new Float32Array(128)
    expect(proc.process([], [[outL, outR]])).toBe(true)
    const { peak } = measureBlocks(outL, outR)
    expect(peak).toBeGreaterThan(0.01)

    // Dispose stops the AudioWorkletProcessor immediately and clears its handler.
    proc.port.onmessage?.({ data: { type: 'dispose' } })
    expect(proc.port.onmessage).toBeNull()
    expect(proc.process([], [[outL, outR]])).toBe(false)
  })

  it('hot-reconfigures va-supersaw -> fm-dx -> wavetable in-place with valid audio', async () => {
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate: 44_100,
      core: 'va-supersaw',
      maxVoices: 8,
    })

    for (const nextCore of ['fm-dx', 'wavetable', 'va-supersaw'] as const) {
      synth.reconfigure(nextCore, 6)
      expect(synth.core).toBe(nextCore)
      expect(synth.maxVoices).toBe(6)
      expect(synth.activeVoices()).toBe(0)
      synth.noteOn(60, 0.85)
      synth.noteOn(64, 0.85)
      const { left, right } = synth.render(128)
      const stats = measureBlocks(left, right)
      expect(stats.hasNan).toBe(false)
      expect(stats.peak).toBeGreaterThan(0.01)
    }
  })

  it('shapes onset, sustain, filterEnv, and glide via params 5..8', async () => {
    const renderRms = async (
      setup: (s: Awaited<ReturnType<typeof loadWasmSynth>>) => void,
      skipBlocks: number,
      takeBlocks: number
    ) => {
      const s = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: 'va-supersaw',
        maxVoices: 1,
      })
      setup(s)
      let sumSq = 0
      let count = 0
      for (let b = 0; b < skipBlocks + takeBlocks; b++) {
        const { left, right } = s.render(128)
        if (b < skipBlocks) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          sumSq += l * l + r * r
          count += 2
        }
      }
      return Math.sqrt(sumSq / Math.max(1, count))
    }

    // Slow attack (0.8) must be quieter than fast attack (0.02) over the first ~23ms.
    const fastOnset = await renderRms(
      (s) => {
        s.setParam('attack', 0.02)
        s.noteOn(60, 0.85)
      },
      0,
      8
    )
    const slowOnset = await renderRms(
      (s) => {
        s.setParam('attack', 0.8)
        s.noteOn(60, 0.85)
      },
      0,
      8
    )
    expect(fastOnset).toBeGreaterThan(slowOnset * 2)

    // Low sustain (0.15) must drop below high sustain (0.9) after decay settles.
    const lowSus = await renderRms(
      (s) => {
        s.setParam('attack', 0.02)
        s.setParam('decay', 0.05)
        s.setParam('sustain', 0.15)
        s.noteOn(60, 0.85)
      },
      120,
      20
    )
    const highSus = await renderRms(
      (s) => {
        s.setParam('attack', 0.02)
        s.setParam('decay', 0.05)
        s.setParam('sustain', 0.9)
        s.noteOn(60, 0.85)
      },
      120,
      20
    )
    expect(highSus).toBeGreaterThan(lowSus * 2)

    // High filterEnv (0.9) must produce stronger output than low filterEnv (0.05).
    const flatEnv = await renderRms(
      (s) => {
        s.setParam('tone', 0.25)
        s.setParam('filterEnv', 0.05)
        s.noteOn(60, 0.85)
      },
      2,
      12
    )
    const deepEnv = await renderRms(
      (s) => {
        s.setParam('tone', 0.25)
        s.setParam('filterEnv', 0.9)
        s.noteOn(60, 0.85)
      },
      2,
      12
    )
    expect(deepEnv).toBeGreaterThan(flatEnv)

    // Glide retriggers smoothly without NaN or silence.
    const glideRms = await renderRms(
      (s) => {
        s.setParam('glide', 0.5)
        s.noteOn(60, 0.85)
        s.render(128)
        s.noteOn(72, 0.85)
      },
      0,
      16
    )
    expect(Number.isFinite(glideRms)).toBe(true)
    expect(glideRms).toBeGreaterThan(0.02)
  })

  it.each(Object.entries(WASM_PROFILE_PRESETS))(
    'calibrates preset %s RMS into -16..-6 dBFS',
    async (name, preset) => {
      const maxVoices = name === 'neon-lead' ? 1 : 8
      const notes = name === 'neon-lead' ? [69] : [57, 60, 64]
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: preset.core,
        maxVoices,
      })
      synth.setParam('tone', 0.65)
      synth.setParam('decay', 0.55)
      synth.setParam('color', 0.5)
      synth.setParam('space', 0.5)
      for (const [param, value] of Object.entries(preset.params)) {
        if (value !== undefined) {
          synth.setParam(param as Parameters<typeof synth.setParam>[0], value)
        }
      }
      for (const note of notes) synth.noteOn(note, 0.8)

      let sumSq = 0
      let count = 0
      for (let b = 0; b < 140; b++) {
        const { left, right } = synth.render(128)
        if (b < 25) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          sumSq += l * l + r * r
          count += 2
        }
      }
      const rawRmsDb = 20 * Math.log10(Math.max(1e-9, Math.sqrt(sumSq / count)))
      const voiceNormDb = 20 * Math.log10(Math.max(1, maxVoices * 0.45))
      const calibratedDb =
        rawRmsDb +
        voiceNormDb +
        WASM_CORE_GAIN_OFFSET_DB[preset.core] +
        (preset.gainTrimDb ?? 0)
      expect(calibratedDb).toBeGreaterThanOrEqual(-16)
      expect(calibratedDb).toBeLessThanOrEqual(-6)
    }
  )
})
