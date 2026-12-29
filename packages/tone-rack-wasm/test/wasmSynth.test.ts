import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { PROFILES } from '@heygrady/tone-rack/profiles'
import { describe, expect, it } from 'vite-plus/test'
import {
  computeWasmVoiceNormDb,
  createToneSynthWorkletClass,
  loadWasmSynth,
  resolveWasmMaxVoices,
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
      const isMono = core === 'mono-lead' || core === 'mono-bass'
      expect(synth.activeVoices()).toBe(isMono ? 1 : 5)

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
      const maxVoices = resolveWasmMaxVoices(core, 8)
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
      const voiceNormDb = computeWasmVoiceNormDb(core, maxVoices)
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
    'calibrates preset %s RMS into -20..-6 dBFS',
    async (name, preset) => {
      const isBass = preset.core === 'mono-bass' || name.includes('bass')
      const isMono = preset.core === 'mono-lead' || preset.core === 'mono-bass'
      const profile = PROFILES[name as keyof typeof PROFILES]
      const profileVoices =
        profile !== undefined && 'voices' in profile
          ? profile.voices
          : undefined
      const maxVoices = resolveWasmMaxVoices(preset.core, profileVoices ?? 8)
      const notes =
        isMono || maxVoices === 1
          ? [isBass ? 33 : 69]
          : isBass
            ? [33]
            : [57, 60, 64]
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
      const voiceNormDb = computeWasmVoiceNormDb(preset.core, maxVoices)
      const calibratedDb =
        rawRmsDb +
        voiceNormDb +
        WASM_CORE_GAIN_OFFSET_DB[preset.core] +
        (preset.gainTrimDb ?? 0)
      if (isMono || isBass) {
        expect(calibratedDb).toBeGreaterThanOrEqual(-22)
        expect(calibratedDb).toBeLessThanOrEqual(-6)
      } else {
        expect(calibratedDb).toBeGreaterThanOrEqual(-20)
        expect(calibratedDb).toBeLessThanOrEqual(-6)
      }
    }
  )

  it('performs true mono-legato glide without envelope retrigger on mono-bass', async () => {
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate: 44_100,
      core: 'mono-bass',
      maxVoices: 8,
    })
    synth.setParam('attack', 0.5)
    synth.setParam('sustain', 0.85)
    synth.setParam('glide', 0.35)
    synth.setParam('tone', 0.6)
    synth.setParam('color', 0.55)

    synth.noteOn(33, 0.85) // A1
    let sustainRms = 0
    for (let b = 0; b < 160; b++) {
      const { left } = synth.render(128)
      if (b === 159) {
        sustainRms = Math.sqrt(
          left.reduce((acc, s) => acc + s * s, 0) / left.length
        )
      }
    }
    expect(sustainRms).toBeGreaterThan(0.05)

    // Overlapping second note: stays single voice and keeps sustain (no re-attack dip).
    synth.noteOn(40, 0.85) // E2
    const { left: afterLegato } = synth.render(128)
    const legatoRms = Math.sqrt(
      afterLegato.reduce((acc, s) => acc + s * s, 0) / afterLegato.length
    )
    expect(legatoRms).toBeGreaterThan(sustainRms * 0.5)
    expect(synth.activeVoices()).toBe(1)

    // Last-note priority: releasing 40 while 33 is held stays active.
    synth.noteOff(40)
    expect(synth.activeVoices()).toBe(1)
    synth.noteOff(33)
    for (let b = 0; b < 300; b++) synth.render(128)
    expect(synth.activeVoices()).toBe(0)
  })

  it('produces stronger resonant squelch on acid-303 bass than low-resonance sub', async () => {
    const measurePeakRatio = async (resonance: number): Promise<number> => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: 'mono-bass',
        maxVoices: 1,
      })
      synth.setParam('tone', 0.45)
      synth.setParam('color', 0.72)
      synth.setParam('filterEnv', 0.95)
      synth.setParam('resonance', resonance)
      synth.noteOn(33, 0.9)

      let sumDiff = 0
      let sumSq = 0
      let prev = 0
      for (let b = 0; b < 40; b++) {
        const { left } = synth.render(128)
        for (let i = 0; i < left.length; i++) {
          const s = left[i] ?? 0
          sumDiff += (s - prev) * (s - prev)
          sumSq += s * s
          prev = s
        }
      }
      return Math.sqrt(sumDiff / Math.max(1e-9, sumSq))
    }

    const dry = await measurePeakRatio(0.1)
    const squelch = await measurePeakRatio(0.92)
    expect(squelch).toBeGreaterThan(dry * 1.15)
  })

  it('performs fingered legato glide without envelope retrigger on mono-lead overlap', async () => {
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate: 44_100,
      core: 'mono-lead',
      maxVoices: 1,
    })
    synth.setParam('attack', 0.5)
    synth.setParam('sustain', 0.85)
    synth.setParam('glide', 0.45)
    synth.setParam('tone', 0.7)
    synth.setParam('color', 0.55)

    // Let first note reach steady sustain.
    synth.noteOn(60, 0.85)
    let sustainRms = 0
    for (let b = 0; b < 160; b++) {
      const { left } = synth.render(128)
      if (b === 159) {
        sustainRms = Math.sqrt(
          left.reduce((acc, s) => acc + s * s, 0) / left.length
        )
      }
    }
    expect(sustainRms).toBeGreaterThan(0.05)

    // Overlapping second note: must stay at full sustain (no re-attack dip to 0).
    synth.noteOn(72, 0.85)
    const { left: afterLegato } = synth.render(128)
    const legatoRms = Math.sqrt(
      afterLegato.reduce((acc, s) => acc + s * s, 0) / afterLegato.length
    )
    expect(legatoRms).toBeGreaterThan(sustainRms * 0.5)
    expect(synth.activeVoices()).toBe(1)

    // Last-note priority: releasing 72 while 60 is still held keeps voice active.
    synth.noteOff(72)
    expect(synth.activeVoices()).toBe(1)
    synth.noteOff(60)
    for (let b = 0; b < 300; b++) synth.render(128)
    expect(synth.activeVoices()).toBe(0)
  })

  it('applies delayed LFO vibrato after vibratoDelay onset', async () => {
    const sampleRate = 44_100
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: 'mono-lead',
      maxVoices: 1,
    })
    synth.setParam('attack', 0.01)
    synth.setParam('sustain', 0.9)
    synth.setParam('tone', 0.75)
    synth.setParam('color', 0.1) // clean mono waveform for accurate zero-crossing freq
    synth.setParam('vibrato', 0.9)
    synth.setParam('vibratoDelay', 0.25) // ~168ms delay
    synth.setParam('drift', 0.0)
    synth.setParam('pitchEnv', 0.0)

    const measureFreq = (blocks: number): number => {
      let crossings = 0
      let prev = 0
      let totalSamples = 0
      for (let b = 0; b < blocks; b++) {
        const { left } = synth.render(128)
        for (let i = 0; i < left.length; i++) {
          const s = left[i] ?? 0
          if (prev <= 0 && s > 0) crossings += 1
          prev = s
        }
        totalSamples += left.length
      }
      return (crossings * sampleRate) / totalSamples
    }

    synth.noteOn(69, 0.85) // A4 = 440 Hz
    const earlyFreqs: number[] = []
    for (let w = 0; w < 3; w++) earlyFreqs.push(measureFreq(12))
    const earlySpread = Math.max(...earlyFreqs) - Math.min(...earlyFreqs)

    // Advance past vibrato delay + smoothstep ramp (~600ms total).
    for (let b = 0; b < 170; b++) synth.render(128)
    const lateFreqs: number[] = []
    for (let w = 0; w < 8; w++) lateFreqs.push(measureFreq(12))
    const lateSpread = Math.max(...lateFreqs) - Math.min(...lateFreqs)
    expect(lateSpread).toBeGreaterThan(Math.max(2.5, earlySpread))
  })

  it('scales filter brightness with velocity via velocityFilter', async () => {
    const renderBright = async (velocity: number): Promise<number> => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: 'mono-lead',
        maxVoices: 1,
      })
      synth.setParam('tone', 0.35)
      synth.setParam('color', 0.55)
      synth.setParam('sustain', 0.85)
      synth.setParam('filterEnv', 0.25)
      synth.setParam('velocityFilter', 1.0)
      synth.noteOn(57, velocity)

      let sumDiff = 0
      let sumSq = 0
      let prev = 0
      for (let b = 0; b < 40; b++) {
        const { left } = synth.render(128)
        if (b < 5) continue
        for (let i = 0; i < left.length; i++) {
          const s = left[i] ?? 0
          sumDiff += (s - prev) * (s - prev)
          sumSq += s * s
          prev = s
        }
      }
      // Normalized high-frequency energy ratio (independent of amplitude!).
      return Math.sqrt(sumDiff / Math.max(1e-9, sumSq))
    }

    const soft = await renderBright(0.2)
    const loud = await renderBright(1.0)
    expect(loud).toBeGreaterThan(soft * 1.2)
  })

  it('applies DX7 KLS, Nyquist-safe operator fade, and tone warmth LP to fm-dx at high register (MIDI 93 A6)', async () => {
    const renderFm = async (midiNote: number, tone: number) => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: 'fm-dx',
        maxVoices: 6,
      })
      synth.setParam('tone', tone)
      synth.setParam('decay', 0.48)
      synth.setParam('color', 0.85)
      synth.setParam('sustain', 0.35)
      synth.noteOn(midiNote, 0.9)

      let sumSq = 0
      let sumDiff = 0
      let peak = 0
      let prev = 0
      let count = 0
      for (let b = 0; b < 50; b++) {
        const { left, right } = synth.render(128)
        if (b < 2) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          expect(Number.isFinite(l) && Number.isFinite(r)).toBe(true)
          peak = Math.max(peak, Math.abs(l), Math.abs(r))
          sumSq += l * l
          sumDiff += (l - prev) * (l - prev)
          prev = l
          count += 1
        }
      }
      return {
        peak,
        rms: Math.sqrt(sumSq / Math.max(1, count)),
        hfRatio: Math.sqrt(sumDiff / Math.max(1e-9, sumSq)),
      }
    }

    const a6Warm = await renderFm(93, 0.25)
    const a6Bright = await renderFm(93, 0.9)
    // Bounded, non-silent, and tone knob audibly warms/brightens fm-dx
    expect(a6Bright.peak).toBeLessThanOrEqual(0.95)
    expect(a6Bright.rms).toBeGreaterThan(0.01)
    expect(a6Warm.hfRatio).toBeLessThan(a6Bright.hfRatio)
  })

  it('tracks pitch accurately across E2..E5 and stays safe at A6 for plucked-string', async () => {
    const sampleRate = 44_100
    // Measure fundamental period via autocorrelation on the steady waveguide ring.
    const measurePitchHz = async (midiNote: number): Promise<number> => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate,
        core: 'plucked-string',
        maxVoices: 6,
      })
      synth.setParam('tone', 0.45)
      synth.setParam('decay', 0.72)
      synth.setParam('color', 0.35)
      synth.setParam('sustain', 0.65)
      synth.setParam('attack', 0.01)
      synth.setParam('vibrato', 0)
      synth.setParam('drift', 0)
      synth.setParam('pitchEnv', 0)
      synth.noteOn(midiNote, 0.85)

      const buf: number[] = []
      for (let b = 0; b < 45; b++) {
        const { left } = synth.render(128)
        if (b >= 15) {
          for (let i = 0; i < left.length; i++) buf.push(left[i] ?? 0)
        }
      }
      const targetHz = 440 * 2 ** ((midiNote - 69) / 12)
      const expectedLag = sampleRate / targetHz
      const minLag = Math.max(12, Math.floor(expectedLag * 0.75))
      const maxLag = Math.min(buf.length - 64, Math.ceil(expectedLag * 1.25))
      let bestLag = minLag
      let bestCorr = -Infinity
      for (let lag = minLag; lag <= maxLag; lag++) {
        let corr = 0
        for (let i = 0; i < buf.length - lag; i++) {
          corr += (buf[i] ?? 0) * (buf[i + lag] ?? 0)
        }
        if (corr > bestCorr) {
          bestCorr = corr
          bestLag = lag
        }
      }
      return sampleRate / bestLag
    }

    for (const midiNote of [40, 57, 69, 76]) {
      const expected = 440 * 2 ** ((midiNote - 69) / 12)
      const measured = await measurePitchHz(midiNote)
      const cents = Math.abs(1200 * Math.log2(measured / expected))
      expect(
        cents,
        `MIDI ${midiNote}: measured ${measured.toFixed(2)} Hz vs ${expected.toFixed(2)} Hz`
      ).toBeLessThan(35)
    }

    // High-register A6 (MIDI 93) must be finite, non-silent, and bounded.
    const hi = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: 'plucked-string',
      maxVoices: 6,
    })
    hi.setParam('tone', 0.7)
    hi.setParam('decay', 0.55)
    hi.setParam('color', 0.5)
    hi.noteOn(93, 0.85)
    let sumSq = 0
    let peak = 0
    for (let b = 0; b < 30; b++) {
      const { left, right } = hi.render(128)
      for (let i = 0; i < left.length; i++) {
        const l = left[i] ?? 0
        const r = right[i] ?? 0
        expect(Number.isFinite(l) && Number.isFinite(r)).toBe(true)
        peak = Math.max(peak, Math.abs(l), Math.abs(r))
        sumSq += l * l + r * r
      }
    }
    expect(peak).toBeLessThanOrEqual(1.0)
    expect(Math.sqrt(sumSq / (30 * 128 * 2))).toBeGreaterThan(0.005)
  })

  it('supports legato sustain and pitch-compensated decay ordering in plucked-string', async () => {
    const sampleRate = 44_100
    const renderTailRms = async (decay: number): Promise<number> => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate,
        core: 'plucked-string',
        maxVoices: 6,
      })
      synth.setParam('tone', 0.6)
      synth.setParam('decay', decay)
      synth.setParam('sustain', 0.5)
      synth.setParam('attack', 0.01)
      synth.noteOn(64, 0.85)
      let sumSq = 0
      let count = 0
      for (let b = 0; b < 140; b++) {
        const { left } = synth.render(128)
        if (b >= 90) {
          for (let i = 0; i < left.length; i++) {
            const s = left[i] ?? 0
            sumSq += s * s
            count += 1
          }
        }
      }
      return Math.sqrt(sumSq / Math.max(1, count))
    }

    const shortTail = await renderTailRms(0.12)
    const longTail = await renderTailRms(0.88)
    expect(longTail).toBeGreaterThan(shortTail * 2)

    // Legato hammer-on keeps voice active and ringing smoothly.
    const lead = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: 'plucked-string',
      maxVoices: 6,
    })
    lead.setParam('tone', 0.64)
    lead.setParam('decay', 0.82)
    lead.setParam('sustain', 0.88)
    lead.setParam('glide', 0.14)
    lead.setParam('attack', 0.02)
    lead.noteOn(64, 0.85)
    for (let b = 0; b < 30; b++) lead.render(128)
    lead.noteOn(67, 0.85)
    let legatoSq = 0
    for (let b = 0; b < 30; b++) {
      const { left } = lead.render(128)
      for (let i = 0; i < left.length; i++) {
        const s = left[i] ?? 0
        legatoSq += s * s
      }
    }
    expect(lead.activeVoices()).toBe(1)
    expect(Math.sqrt(legatoSq / (30 * 128))).toBeGreaterThan(0.01)
  })

  it('folds back top-octave harmonics safely at MIDI 93 and morphs drawbars via color in drawbar-organ', async () => {
    const sampleRate = 44_100
    const renderOrgan = async (midiNote: number, color: number) => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate,
        core: 'drawbar-organ',
        maxVoices: 8,
      })
      synth.setParam('tone', 0.72)
      synth.setParam('color', color)
      synth.setParam('space', 0.5)
      synth.setParam('sustain', 0.95)
      synth.setParam('attack', 0.008)
      synth.setParam('filterEnv', 0.35)
      synth.noteOn(midiNote, 0.85)

      let sumSq = 0
      let sumDiff = 0
      let peak = 0
      let prev = 0
      let count = 0
      for (let b = 0; b < 50; b++) {
        const { left, right } = synth.render(128)
        if (b < 4) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          expect(Number.isFinite(l) && Number.isFinite(r)).toBe(true)
          peak = Math.max(peak, Math.abs(l), Math.abs(r))
          sumSq += l * l
          sumDiff += (l - prev) * (l - prev)
          prev = l
          count += 1
        }
      }
      return {
        peak,
        rms: Math.sqrt(sumSq / Math.max(1, count)),
        hfRatio: Math.sqrt(sumDiff / Math.max(1e-9, sumSq)),
      }
    }

    const warmJazz = await renderOrgan(60, 0.0)
    const brightFarfisa = await renderOrgan(60, 1.0)
    expect(brightFarfisa.hfRatio).toBeGreaterThan(warmJazz.hfRatio * 1.4)

    const topOctave = await renderOrgan(93, 1.0)
    expect(topOctave.peak).toBeLessThanOrEqual(1.0)
    expect(topOctave.rms).toBeGreaterThan(0.01)
  })
  it('soft-clips plucked-string pick transients so funk-strat never spikes (peak <= 0.98, crest <= 22 dB)', async () => {
    const preset = WASM_PROFILE_PRESETS['funk-strat']
    expect(preset).toBeDefined()
    if (preset === undefined) return
    for (const notes of [[57], [57, 60, 64, 67]]) {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate: 44_100,
        core: preset.core,
        maxVoices: 6,
      })
      for (const [param, value] of Object.entries(preset.params)) {
        if (value !== undefined) {
          synth.setParam(param as Parameters<typeof synth.setParam>[0], value)
        }
      }
      for (const note of notes) synth.noteOn(note, 0.95)
      let peak = 0
      let sumSq = 0
      let count = 0
      for (let b = 0; b < 120; b++) {
        const { left, right } = synth.render(128)
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          peak = Math.max(peak, Math.abs(l), Math.abs(r))
          if (b >= 10) {
            sumSq += l * l + r * r
            count += 2
          }
        }
      }
      const crestDb = 20 * Math.log10(peak / Math.sqrt(sumSq / count))
      expect(peak).toBeLessThanOrEqual(0.98)
      expect(crestDb, `${notes.length}-note crest`).toBeLessThanOrEqual(22)
    }
  })

  it('schedules noteOn/noteOff at exact sub-quantum sample offsets inside ToneSynthWorkletProcessor', async () => {
    const sampleRate = 44_100
    const posted: unknown[] = []
    class MockProcessor implements WorkletProcessorLike {
      readonly port: WorkletProcessorLike['port'] = {
        onmessage: null,
        postMessage(message) {
          posted.push(message)
        },
      }
    }

    const Ctor = createToneSynthWorkletClass(MockProcessor, sampleRate)
    const proc = new Ctor()
    const bytesCopy = wasmBytes.buffer.slice(
      wasmBytes.byteOffset,
      wasmBytes.byteOffset + wasmBytes.byteLength
    )

    proc.port.onmessage?.({
      data: {
        type: 'init',
        wasmBytes: bytesCopy,
        core: 'mono-lead',
        maxVoices: 1,
        sampleRate,
      },
    })
    await new Promise((resolve) => setTimeout(resolve, 25))
    expect(posted).toContainEqual({ type: 'ready', core: 'mono-lead' })

    proc.port.onmessage?.({
      data: { type: 'setParam', param: 'attack', value: 0 },
    })
    proc.port.onmessage?.({
      data: { type: 'setParam', param: 'tone', value: 0.9 },
    })

    // Queue out-of-order future events: noteOff at frame 300, noteOn at frame 192 (offset 64 in quantum 1).
    proc.port.onmessage?.({
      data: { type: 'noteOff', midiNote: 69, at: 300 / sampleRate },
    })
    proc.port.onmessage?.({
      data: {
        type: 'noteOn',
        midiNote: 69,
        velocity: 0.95,
        at: 192 / sampleRate,
      },
    })

    // Quantum 0: frames [0..128) must be completely silent (event is in the future!).
    const q0L = new Float32Array(128)
    const q0R = new Float32Array(128)
    proc.process([], [[q0L, q0R]])
    expect(measureBlocks(q0L, q0R).peak).toBe(0)

    // Quantum 1: frames [128..256) must be silent on [0..64) and sound starting at sample 64!
    const q1L = new Float32Array(128)
    const q1R = new Float32Array(128)
    proc.process([], [[q1L, q1R]])
    let prePeak = 0
    for (let i = 0; i < 64; i++) {
      prePeak = Math.max(prePeak, Math.abs(q1L[i] ?? 0), Math.abs(q1R[i] ?? 0))
    }
    let postPeak = 0
    for (let i = 64; i < 128; i++) {
      postPeak = Math.max(
        postPeak,
        Math.abs(q1L[i] ?? 0),
        Math.abs(q1R[i] ?? 0)
      )
    }
    expect(prePeak).toBe(0)
    expect(postPeak).toBeGreaterThan(0.02)

    // Verify noteOff fires at frame 300 and eventually decays to silence.
    const qL = new Float32Array(128)
    const qR = new Float32Array(128)
    for (let b = 0; b < 250; b++) {
      proc.process([], [[qL, qR]])
    }
    expect(measureBlocks(qL, qR).peak).toBeLessThan(0.001)

    proc.port.onmessage?.({ data: { type: 'dispose' } })
  })

  it('ramps parameters smoothly over `over` seconds inside Rust DSP without snapping', async () => {
    const sampleRate = 44_100
    const synth = await loadWasmSynth(wasmBytes, {
      sampleRate,
      core: 'va-supersaw',
      maxVoices: 4,
    })

    synth.setParam('tone', 0.1, 0)
    expect(synth.getParam('tone')).toBeCloseTo(0.1, 4)

    // Start a 0.1s linear ramp from 0.1 -> 0.9 (4410 frames).
    synth.setParam('tone', 0.9, 0.1)
    // Before rendering, parameter has NOT snapped.
    expect(synth.getParam('tone')).toBeCloseTo(0.1, 4)

    // Render ~50ms (17 blocks * 128 = 2176 frames ≈ 49.3% of 4410).
    for (let b = 0; b < 17; b++) synth.render(128)
    const mid = synth.getParam('tone')
    expect(mid).toBeGreaterThan(0.45)
    expect(mid).toBeLessThan(0.55)

    // Render another 20 blocks (past 0.1s total): must land cleanly on target 0.9.
    for (let b = 0; b < 20; b++) synth.render(128)
    expect(synth.getParam('tone')).toBeCloseTo(0.9, 4)
  })

  it('supports highpass and sub parameter parity in Rust WASM synths', async () => {
    const sampleRate = 44_100
    const renderRms = async (params: { highpass: number; sub: number }) => {
      const synth = await loadWasmSynth(wasmBytes, {
        sampleRate,
        core: 'va-supersaw',
        maxVoices: 4,
      })
      synth.setParam('tone', 0.35)
      synth.setParam('color', 0.2)
      synth.setParam('space', 0.0)
      synth.setParam('attack', 0.01)
      synth.setParam('sustain', 0.9)
      synth.setParam('highpass', params.highpass)
      synth.setParam('sub', params.sub)
      synth.noteOn(33, 0.85) // A1 = 55 Hz

      let sumSq = 0
      let count = 0
      for (let b = 0; b < 45; b++) {
        const { left, right } = synth.render(128)
        if (b < 8) continue
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          sumSq += l * l + r * r
          count += 2
        }
      }
      return Math.sqrt(sumSq / Math.max(1, count))
    }

    const dryRms = await renderRms({ highpass: 0, sub: 0 })
    const hpRms = await renderRms({ highpass: 0.75, sub: 0 }) // 300 Hz HPF on 55 Hz note
    const subRms = await renderRms({ highpass: 0, sub: 0.85 })

    // Highpass attenuates low-end 55 Hz energy significantly.
    expect(hpRms).toBeLessThan(dryRms * 0.6)
    // Sub oscillator adds clean low-octave body energy.
    expect(subRms).toBeGreaterThan(dryRms * 1.1)
  })
})
