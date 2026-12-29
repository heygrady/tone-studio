import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { PROFILES } from '@heygrady/tone-rack/profiles'
import { describe, expect, it } from 'vite-plus/test'
import {
  computeWasmVoiceNormDb,
  resolveWasmKnobValue,
  resolveWasmMaxVoices,
  WASM_CORE_GAIN_OFFSET_DB,
  WASM_CORE_PROFILE_MAP,
  WASM_PROFILE_PRESETS,
} from '../src/createWasmSynth.js'
import { loadWasmSynth, type WasmSynthParam } from '../src/worklet.js'

const wasmUrl = new URL('../wasm/tone_synth.wasm', import.meta.url)
const wasmBytes = await readFile(fileURLToPath(wasmUrl))

const PART_GROUPS: Readonly<Record<string, readonly string[]>> = {
  bass: [
    'moog-bass',
    'sh101-bass',
    'acid-303',
    'sub-drone',
    'rolling-saw',
    'reese-dark',
    'fm-bass',
    'slap-bass',
  ],
  chords: [
    'cinema-strings',
    'hybrid-strings',
    'warm-pad',
    'juno-poly',
    'prophet-brass',
    'dx7-ep',
    'glass-pad',
    'funk-strat',
    'funk-clav',
    'hammond-b3',
    'farfisa-prog',
    'disco-organ',
    'rhodes-suitcase',
  ],
  arp: [
    'modular-arp',
    'glass-pluck',
    'trance-pluck',
    'fm-marimba',
    'chip-pulse',
    'analog-harp',
    'pink-arp-guitar',
    'nylon-pluck',
  ],
  lead: [
    'neon-lead',
    'sync-scream',
    'analog-brass',
    'cs80-sweep',
    'dream-bell',
    'fm-glass-lead',
    'pwm-flute',
    'formant-vox',
    'gilmour-lead',
    'electric-sitar',
  ],
}

const median = (values: readonly number[]): number => {
  const sorted = [...values].toSorted((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const a = sorted[mid] ?? 0
  if (sorted.length % 2 === 1) return a
  const b = sorted[mid - 1] ?? a
  return (a + b) / 2
}

const PART_KNOBS: Readonly<
  Record<string, { tone: number; decay: number; color: number; space: number }>
> = {
  bass: { tone: 0.52, decay: 0.55, color: 0.2, space: 0.05 },
  chords: { tone: 0.5, decay: 0.62, color: 0, space: 1 },
  arp: { tone: 0.62, decay: 0.48, color: 0.12, space: 0.9 },
  lead: { tone: 0.58, decay: 0.58, color: 0.2, space: 0.78 },
}

describe('WASM <-> Web Audio parity & pocket audit', () => {
  it('maps every WASM preset key to a real Web Audio profile in tone-rack', () => {
    for (const key of Object.keys(WASM_PROFILE_PRESETS)) {
      expect(Object.hasOwn(PROFILES, key)).toBe(true)
      expect(Object.hasOwn(WASM_CORE_PROFILE_MAP, key)).toBe(true)
    }
    for (const [key, core] of Object.entries(WASM_CORE_PROFILE_MAP)) {
      expect(WASM_PROFILE_PRESETS[key]?.core).toBe(core)
    }
  })

  it('renders finite zero-NaN zero-clipping stereo audio for every WASM preset', async () => {
    for (const [name, preset] of Object.entries(WASM_PROFILE_PRESETS)) {
      const isMono = preset.core === 'mono-lead' || preset.core === 'mono-bass'
      const isBass = preset.core === 'mono-bass' || name.includes('bass')
      const maxVoices = isMono ? 1 : 8
      const notes = isMono || isBass ? [isBass ? 33 : 69] : [57, 60, 64]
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
          synth.setParam(param as WasmSynthParam, value)
        }
      }
      for (const note of notes) synth.noteOn(note, 0.8)

      let sumSq = 0
      let peak = 0
      let count = 0
      let hasNan = false
      for (let b = 0; b < 80; b++) {
        const { left, right } = synth.render(128)
        for (let i = 0; i < left.length; i++) {
          const l = left[i] ?? 0
          const r = right[i] ?? 0
          if (!Number.isFinite(l) || !Number.isFinite(r)) hasNan = true
          peak = Math.max(peak, Math.abs(l), Math.abs(r))
          if (b >= 10) {
            sumSq += l * l + r * r
            count += 2
          }
        }
      }
      expect(hasNan, `${name} produced NaN`).toBe(false)
      expect(peak, `${name} clipped`).toBeLessThanOrEqual(1.0)
      expect(
        Math.sqrt(sumSq / Math.max(1, count)),
        `${name} silent`
      ).toBeGreaterThan(0.005)
    }
  })

  it.each(Object.entries(PART_GROUPS))(
    'keeps all %s presets tightly clustered within ±1.2 dB of part median',
    async (part, names) => {
      const levels: Array<{ name: string; db: number }> = []
      const isChord = part === 'chords'
      const isBass = part === 'bass'
      const notes = isChord ? [57, 60, 64] : [isBass ? 33 : 69]
      const knobs = PART_KNOBS[part] ?? {
        tone: 0.65,
        decay: 0.55,
        color: 0.5,
        space: 0.5,
      }
      const sampleRate = 44_100
      const totalFrames = Math.round(sampleRate * 2.0)
      const releaseFrame = Math.round(sampleRate * 1.5)

      for (const name of names) {
        const preset = WASM_PROFILE_PRESETS[name]
        expect(preset, `missing preset ${name}`).toBeDefined()
        if (preset === undefined) continue
        const profile = PROFILES[name as keyof typeof PROFILES]
        const profileVoices =
          profile !== undefined && 'voices' in profile
            ? profile.voices
            : undefined
        const maxVoices = resolveWasmMaxVoices(preset.core, profileVoices)
        const synth = await loadWasmSynth(wasmBytes, {
          sampleRate,
          core: preset.core,
          maxVoices,
        })
        for (const [param, value] of Object.entries(preset.params)) {
          if (value !== undefined) {
            synth.setParam(param as WasmSynthParam, value)
          }
        }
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
        for (const note of notes) synth.noteOn(note, 0.82)

        let sumSq = 0
        let count = 0
        let released = false
        for (
          let frame = 0;
          frame < totalFrames;
          frame += synth.maxBlockFrames
        ) {
          if (!released && frame >= releaseFrame) {
            for (const note of notes) synth.noteOff(note)
            released = true
          }
          const chunk = Math.min(synth.maxBlockFrames, totalFrames - frame)
          const { left, right } = synth.render(chunk)
          for (let i = 0; i < chunk; i++) {
            const l = left[i] ?? 0
            const r = right[i] ?? 0
            sumSq += l * l + r * r
            count += 2
          }
        }
        const rawDb = 20 * Math.log10(Math.max(1e-9, Math.sqrt(sumSq / count)))
        const voiceNormDb = computeWasmVoiceNormDb(preset.core, maxVoices)
        const profileLevel = profile?.level ?? 0
        levels.push({
          name,
          db:
            rawDb +
            profileLevel +
            voiceNormDb +
            WASM_CORE_GAIN_OFFSET_DB[preset.core] +
            (preset.gainTrimDb ?? 0),
        })
      }

      const med = median(levels.map((l) => l.db))
      for (const { name, db } of levels) {
        expect(
          Math.abs(db - med),
          `${part}/${name}: ${db.toFixed(2)} dB vs median ${med.toFixed(2)} dB`
        ).toBeLessThanOrEqual(1.2)
      }
    }
  )
})
