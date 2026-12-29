import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { INSTRUMENT_CATALOG } from '@heygrady/tone-rack/profiles'
import * as Tone from 'tone'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test'
import {
  createWasmSynth,
  prepareWasmSynthEngine,
  resolveWasmKnobValue,
  selectWasmCore,
  WASM_CORE_GAIN_OFFSET_DB,
  WASM_CORE_PROFILE_MAP,
  WASM_PROFILE_PRESETS,
  WASM_SYNTH_BUNDLE_BYTES,
  WASM_SYNTH_BUNDLE_LABEL,
  type WorkletMessage,
  type WorkletNodeLike,
} from '../src/index.js'

function createMockWorklet() {
  const messages: WorkletMessage[] = []
  let connected = false
  let disconnected = false
  const node: WorkletNodeLike = {
    port: {
      postMessage(msg) {
        messages.push(msg)
      },
    },
    connect() {
      connected = true
    },
    disconnect() {
      disconnected = true
    },
  }
  return {
    node,
    messages,
    isConnected: () => connected,
    isDisconnected: () => disconnected,
  }
}

describe('createWasmSynth', () => {
  beforeAll(() => {
    Tone.setContext(new Tone.OfflineContext(2, 0.5, 44_100))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('maps lush synth profiles to the right WASM core and leaves bass/drums on Web Audio', () => {
    expect(selectWasmCore('cinema-strings')).toBe('va-supersaw')
    expect(selectWasmCore('hybrid-strings')).toBe('va-supersaw')
    expect(selectWasmCore('analog-brass')).toBe('va-supersaw')
    expect(selectWasmCore('cs80-sweep')).toBe('va-supersaw')
    expect(selectWasmCore('warm-pad')).toBe('va-supersaw')
    expect(selectWasmCore('juno-poly')).toBe('va-supersaw')
    expect(selectWasmCore('prophet-brass')).toBe('va-supersaw')
    expect(selectWasmCore('neon-lead')).toBe('mono-lead')
    expect(selectWasmCore('sync-scream')).toBe('mono-lead')
    expect(selectWasmCore('pwm-flute')).toBe('mono-lead')
    expect(selectWasmCore('glass-pluck')).toBe('fm-dx')
    expect(selectWasmCore('dream-bell')).toBe('fm-dx')
    expect(selectWasmCore('dx7-ep')).toBe('fm-dx')
    expect(selectWasmCore('fm-glass-lead')).toBe('fm-dx')
    expect(selectWasmCore('modular-arp')).toBe('wavetable')
    expect(selectWasmCore('trance-pluck')).toBe('va-supersaw')
    expect(selectWasmCore('fm-marimba')).toBe('fm-dx')
    expect(selectWasmCore('chip-pulse')).toBe('wavetable')
    expect(selectWasmCore('analog-harp')).toBe('wavetable')
    expect(selectWasmCore('formant-vox')).toBe('wavetable')
    expect(selectWasmCore('glass-pad')).toBe('wavetable')
    expect(selectWasmCore('moog-bass')).toBe('mono-bass')
    expect(selectWasmCore('sh101-bass')).toBe('mono-bass')
    expect(selectWasmCore('acid-303')).toBe('mono-bass')
    expect(selectWasmCore('sub-drone')).toBe('mono-bass')
    expect(selectWasmCore('rolling-saw')).toBe('mono-bass')
    expect(selectWasmCore('reese-dark')).toBe('mono-bass')
    expect(selectWasmCore('fm-bass')).toBe('fm-dx')
    expect(selectWasmCore('slap-bass')).toBe('fm-dx')
    expect(selectWasmCore('gated-80s')).toBeUndefined()
    expect(selectWasmCore('cinema-drums')).toBeUndefined()
    expect(selectWasmCore('fm-bass', { 'fm-bass': 'wavetable' })).toBe(
      'wavetable'
    )
  })

  it('initializes the worklet, calibrates output volume, clamps range, and maps knobs', () => {
    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'va-supersaw',
      profile: { range: [48, 72], level: -6, voices: 6 },
      now: () => 1.0,
      createWorkletNode: () => mock.node,
    })

    expect(mock.isConnected()).toBe(true)
    const vol = synth.output as Tone.Volume
    const voiceNormDb = 20 * Math.log10(Math.max(1, 6 * 0.45))
    expect(vol.volume.value).toBeCloseTo(
      -6 + voiceNormDb + WASM_CORE_GAIN_OFFSET_DB['va-supersaw'],
      1
    )

    expect(mock.messages[0]).toMatchObject({
      type: 'init',
      core: 'va-supersaw',
      maxVoices: 6,
    })

    // Out-of-range note is ignored.
    synth.play({ kind: 'on', at: 1.0, note: 36, loudness: 100 })
    expect(mock.messages).toHaveLength(1)

    // Normalized 0..1 loudness (as emitted by @heygrady/tone-midi) passes through directly.
    synth.play({ kind: 'on', at: 1.002, note: 60, loudness: 0.8 })
    expect(mock.messages[1]).toEqual({
      type: 'noteOn',
      midiNote: 60,
      velocity: 0.8,
    })

    // Raw 0..127 MIDI velocity is still normalized cleanly.
    synth.play({ kind: 'on', at: 1.002, note: 64, loudness: 127 })
    expect(mock.messages[2]).toEqual({
      type: 'noteOn',
      midiNote: 64,
      velocity: 1,
    })

    // Note off fires immediately too.
    synth.play({ kind: 'off', at: 1.003, note: 60 })
    expect(mock.messages[3]).toEqual({ type: 'noteOff', midiNote: 60 })

    // Knobs clamp to [0, 1] and map to setParam.
    synth.turn('tone', 1.5)
    synth.turn('space', -0.2)
    synth.turn('decay', 0.4)
    synth.turn('color', 0.7)
    expect(mock.messages.slice(4)).toEqual([
      { type: 'setParam', param: 'tone', value: 1 },
      { type: 'setParam', param: 'space', value: 0 },
      { type: 'setParam', param: 'decay', value: 0.4 },
      { type: 'setParam', param: 'color', value: 0.7 },
    ])

    synth.dispose()
    expect(mock.messages.slice(-2)).toEqual([
      { type: 'allNotesOff' },
      { type: 'dispose' },
    ])
    expect(mock.isDisconnected()).toBe(true)
  })

  it('schedules future notes with tracked timers and cancels them cleanly on dispose', () => {
    vi.useFakeTimers()
    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'fm-dx',
      profile: { range: [36, 96], level: -3, voices: 8 },
      now: () => 2.0,
      createWorkletNode: () => mock.node,
    })

    synth.play({ kind: 'on', at: 2.05, note: 64, loudness: 100 })
    synth.play({ kind: 'on', at: 2.2, note: 67, loudness: 90 })

    // Neither has fired yet.
    expect(mock.messages).toHaveLength(1)

    vi.advanceTimersByTime(60)
    expect(mock.messages).toHaveLength(2)
    expect(mock.messages[1]).toMatchObject({ type: 'noteOn', midiNote: 64 })

    // Dispose before the 200ms timer fires — must cancel cleanly.
    synth.dispose()
    vi.advanceTimersByTime(300)
    expect(
      mock.messages.some((msg) => msg.type === 'noteOn' && msg.midiNote === 67)
    ).toBe(false)
    expect(mock.messages.slice(-2)).toEqual([
      { type: 'allNotesOff' },
      { type: 'dispose' },
    ])
  })

  it('reconfigures in-place without recreating the worklet node and returns false for Web Audio profiles', () => {
    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'va-supersaw',
      profile: { range: [48, 84], level: -6, voices: 8 },
      now: () => 1.0,
      createWorkletNode: () => mock.node,
      resolveReconfigure: (name) =>
        name === 'glass-pluck'
          ? {
              core: 'fm-dx',
              presetParams: { attack: 0.01, sustain: 0.14 },
              gainOffsetDb: -7,
            }
          : undefined,
    })

    expect(
      synth.reconfigure?.(
        { range: [48, 96], level: -4, voices: 6 },
        'glass-pluck'
      )
    ).toBe(true)
    expect(
      mock.messages.some(
        (m) =>
          m.type === 'reconfigure' && m.core === 'fm-dx' && m.maxVoices === 6
      )
    ).toBe(true)
    expect(
      mock.messages.some(
        (m) =>
          m.type === 'setParam' && m.param === 'sustain' && m.value === 0.14
      )
    ).toBe(true)
    expect(synth.reconfigure?.({ range: [28, 72], level: -3 }, 'fm-bass')).toBe(
      false
    )

    synth.dispose()
  })

  it('interpolates turn(knob, value, over) smoothly and exports canonical WASM bundle metadata', () => {
    vi.useFakeTimers()
    expect(WASM_SYNTH_BUNDLE_BYTES).toBeGreaterThan(15_000)
    expect(WASM_SYNTH_BUNDLE_BYTES).toBeLessThanOrEqual(23_552)
    expect(WASM_SYNTH_BUNDLE_LABEL).toContain('20.5 KB')

    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'va-supersaw',
      profile: { range: [36, 96], level: -6, voices: 6 },
      now: () => 1.0,
      createWorkletNode: () => mock.node,
    })

    // First turn sets initial value immediately
    synth.turn('tone', 0.2, 0)
    // Subsequent turn with over = 0.08s ramps smoothly across multiple steps
    synth.turn('tone', 0.8, 0.08)
    vi.advanceTimersByTime(100)

    const toneValues = mock.messages
      .filter((m) => m.type === 'setParam' && m.param === 'tone')
      .map((m) => (m.type === 'setParam' ? m.value : -1))
    expect(toneValues.length).toBeGreaterThanOrEqual(4)
    expect(toneValues[0]).toBeCloseTo(0.2, 3)
    expect(toneValues.at(-1)).toBeCloseTo(0.8, 3)

    synth.dispose()
  })

  it('defines explicit tone, decay, color, and space MacroModulationSpec bases on 100% of INSTRUMENT_CATALOG presets', () => {
    const catalogKeys = Object.keys(INSTRUMENT_CATALOG)
    expect(catalogKeys.length).toBeGreaterThanOrEqual(29)

    for (const name of catalogKeys) {
      const entry = INSTRUMENT_CATALOG[name as keyof typeof INSTRUMENT_CATALOG]
      expect(WASM_CORE_PROFILE_MAP[name], `missing core map for ${name}`).toBe(
        entry.wasmCore
      )
      const preset = WASM_PROFILE_PRESETS[name]
      expect(preset, `missing WASM preset for ${name}`).toBeDefined()
      if (preset === undefined) continue
      expect(preset.core).toBe(entry.wasmCore)
      for (const knob of ['tone', 'decay', 'color', 'space'] as const) {
        const base = preset.params[knob]
        expect(
          typeof base === 'number' && Number.isFinite(base),
          `${name} missing explicit ${knob} base`
        ).toBe(true)
        expect(base).toBeGreaterThanOrEqual(0)
        expect(base).toBeLessThanOrEqual(1)
      }
    }
  })

  it('modulates macro knobs around presetParams base instead of clobbering synthesis identity', () => {
    const syncPreset = WASM_PROFILE_PRESETS['sync-scream']
    const flutePreset = WASM_PROFILE_PRESETS['pwm-flute']
    expect(syncPreset).toBeDefined()
    expect(flutePreset).toBeDefined()

    // Direct helper checks: sync-scream stays in hard-sync range even on low-color dreamwave rig
    expect(
      resolveWasmKnobValue('color', 0.15, syncPreset?.params)
    ).toBeGreaterThanOrEqual(0.65)
    // pwm-flute stays in flute range even on high-color outrun rig
    expect(
      resolveWasmKnobValue('color', 0.85, flutePreset?.params)
    ).toBeLessThanOrEqual(0.3)

    // Live createWasmSynth.turn() + reconfigure() preserves lastKnobs around the new preset base
    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'mono-lead',
      profile: { range: [48, 96], level: -9 },
      presetParams: syncPreset?.params,
      now: () => 1.0,
      createWorkletNode: () => mock.node,
      resolveReconfigure: (name) => {
        const p = WASM_PROFILE_PRESETS[name]
        if (p === undefined) return undefined
        return {
          core: p.core,
          presetParams: p.params,
          gainOffsetDb: WASM_CORE_GAIN_OFFSET_DB[p.core] + (p.gainTrimDb ?? 0),
        }
      },
    })

    synth.turn('color', 0.15)
    const syncColorMsg = [...mock.messages]
      .reverse()
      .find((m) => m.type === 'setParam' && m.param === 'color')
    expect(syncColorMsg).toBeDefined()
    if (syncColorMsg?.type === 'setParam') {
      expect(syncColorMsg.value).toBeGreaterThanOrEqual(0.65)
    }

    // Now turn color high (0.85) and hot-swap to pwm-flute: lastKnobs.color (0.85) must modulate around flute's 0.18 base!
    synth.turn('color', 0.85)
    expect(
      synth.reconfigure?.({ range: [48, 96], level: -6 }, 'pwm-flute')
    ).toBe(true)
    const fluteColorMsg = [...mock.messages]
      .reverse()
      .find((m) => m.type === 'setParam' && m.param === 'color')
    expect(fluteColorMsg).toBeDefined()
    if (fluteColorMsg?.type === 'setParam') {
      expect(fluteColorMsg.value).toBeLessThanOrEqual(0.3)
    }

    synth.dispose()
  })

  it('interpolates turn(knob, value, over) smoothly and exports canonical WASM bundle metadata', () => {
    vi.useFakeTimers()
    expect(WASM_SYNTH_BUNDLE_BYTES).toBeGreaterThan(15_000)
    expect(WASM_SYNTH_BUNDLE_BYTES).toBeLessThanOrEqual(23_552)
    expect(WASM_SYNTH_BUNDLE_LABEL).toContain('20.5 KB')

    const mock = createMockWorklet()
    const synth = createWasmSynth({
      wasmBytes: new ArrayBuffer(8),
      core: 'va-supersaw',
      profile: { range: [36, 96], level: -6, voices: 6 },
      now: () => 1.0,
      createWorkletNode: () => mock.node,
    })

    // First turn sets initial value immediately
    synth.turn('tone', 0.2, 0)
    // Subsequent turn with over = 0.08s ramps smoothly across multiple steps
    synth.turn('tone', 0.8, 0.08)
    vi.advanceTimersByTime(100)

    const toneValues = mock.messages
      .filter((m) => m.type === 'setParam' && m.param === 'tone')
      .map((m) => (m.type === 'setParam' ? m.value : -1))
    expect(toneValues.length).toBeGreaterThanOrEqual(4)
    expect(toneValues[0]).toBeCloseTo(0.2, 3)
    expect(toneValues.at(-1)).toBeCloseTo(0.8, 3)

    synth.dispose()
  })

  it('defines explicit tone, decay, color, and space MacroModulationSpec bases on 100% of INSTRUMENT_CATALOG presets', () => {
    const catalogKeys = Object.keys(INSTRUMENT_CATALOG)
    expect(catalogKeys.length).toBeGreaterThanOrEqual(29)

    for (const name of catalogKeys) {
      const entry = INSTRUMENT_CATALOG[name as keyof typeof INSTRUMENT_CATALOG]
      expect(WASM_CORE_PROFILE_MAP[name], `missing core map for ${name}`).toBe(
        entry.wasmCore
      )
      const preset = WASM_PROFILE_PRESETS[name]
      expect(preset, `missing WASM preset for ${name}`).toBeDefined()
      if (preset === undefined) continue
      expect(preset.core).toBe(entry.wasmCore)
      for (const knob of ['tone', 'decay', 'color', 'space'] as const) {
        const base = preset.params[knob]
        expect(
          typeof base === 'number' && Number.isFinite(base),
          `${name} missing explicit ${knob} base`
        ).toBe(true)
        expect(base).toBeGreaterThanOrEqual(0)
        expect(base).toBeLessThanOrEqual(1)
      }
    }
  })

  it('builds dist/worklet.js with zero tone import for AudioWorkletGlobalScope safety', async () => {
    const workletPath = fileURLToPath(
      new URL('../dist/worklet.js', import.meta.url)
    )
    const source = await readFile(workletPath, 'utf8')
    expect(source).not.toMatch(/from\s+['"]tone['"]/)
    expect(source).not.toMatch(/import\s+['"]tone['"]/)
  })

  it('returns undefined from prepareWasmSynthEngine factory when worklet node creation fails instead of a silent zombie', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(new ArrayBuffer(8), { status: 200 }))
    const origNode = (globalThis as { AudioWorkletNode?: unknown })
      .AudioWorkletNode
    ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode =
      class FailingWorkletNode {
        constructor() {
          throw new TypeError("parameter 1 is not of type 'BaseAudioContext'")
        }
      }

    try {
      const mockCtx = {
        sampleRate: 44_100,
        audioWorklet: {
          addModule: vi.fn().mockResolvedValue(undefined),
        },
      } as unknown as BaseAudioContext

      const factory = await prepareWasmSynthEngine({
        workletUrl: 'https://example.com/tone-synth.worklet.js',
        wasmUrl: 'https://example.com/tone_synth.wasm',
        context: mockCtx,
      })
      expect(factory).toBeDefined()
      const inst = factory?.({ range: [36, 96], level: -6 }, 'warm-pad')
      expect(inst).toBeUndefined()
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      ;(globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode =
        origNode
      fetchSpy.mockRestore()
      errorSpy.mockRestore()
    }
  })
})
