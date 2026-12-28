import { describe, expect, it } from 'vite-plus/test'
import {
  ENGINE_TIER_BUDGETS,
  resolvePlatformBudget,
  SYNTH_PLATFORM_NAMES,
  SYNTH_PLATFORMS,
} from '../src/platforms.js'

describe('classic synth hardware platforms', () => {
  it('defines all 10 iconic synth platforms with valid bounds', () => {
    expect(SYNTH_PLATFORM_NAMES).toEqual([
      'minimoog',
      'juno-60',
      'solina-74',
      'polysix',
      'prophet-5',
      'ob-xa',
      'jupiter-8',
      'cs-80',
      'jp-8000',
      'dx7',
    ])
    for (const name of SYNTH_PLATFORM_NAMES) {
      const platform = SYNTH_PLATFORMS[name]
      expect(platform.name).toBe(name)
      expect(platform.nativeVoices).toBeGreaterThanOrEqual(1)
      expect(platform.nativeOscillatorsPerVoice).toBeGreaterThanOrEqual(1)
      expect(platform.bestFor.length).toBeGreaterThan(0)
      expect(platform.budget.maxTotalOscillators).toBeGreaterThanOrEqual(
        platform.budget.maxOscillatorsPerVoice
      )
    }
  })

  it('preserves Minimoog mono 3-VCO and Juno-60 / Solina BBD ensemble identities', () => {
    const mini = resolvePlatformBudget('minimoog', 'web-audio-graph')
    expect(mini.plan.voices).toBe(1)
    expect(mini.plan.copies).toBe(3)
    expect(mini.plan.ensemble).toBeUndefined()
    expect(mini.platform.voiceStealing).toBe('last-note')

    const juno = resolvePlatformBudget('juno-60', 'web-audio-graph')
    expect(juno.plan.voices).toBe(6)
    expect(juno.plan.copies).toBe(1)
    expect(juno.plan.ensemble).toBe('juno')

    const solina = resolvePlatformBudget('solina-74', 'web-audio-graph')
    expect(solina.plan.voices).toBe(8)
    expect(solina.plan.copies).toBe(1)
    expect(solina.plan.ensemble).toBe('solina')
  })

  it('delivers full JP-8000 7-osc SuperSaw on WASM/baked tiers and degrades gracefully on Web Audio', () => {
    const wasm = resolvePlatformBudget('jp-8000', 'wasm-va-supersaw')
    expect(wasm.plan.voices).toBe(8)
    expect(wasm.plan.copies).toBe(7)
    expect(wasm.plan.totalOscillators).toBe(56)
    expect(wasm.plan.clamped).toBe(false)

    const baked = resolvePlatformBudget('jp-8000', 'multisample-baked')
    expect(baked.plan.voices).toBe(8)
    expect(baked.plan.copies).toBe(7)
    expect(baked.plan.clamped).toBe(false)

    const web = resolvePlatformBudget('jp-8000', 'web-audio-graph')
    expect(web.plan.clamped).toBe(true)
    expect(web.plan.totalOscillators).toBeLessThanOrEqual(
      ENGINE_TIER_BUDGETS['web-audio-graph'].maxTotalOscillators
    )
    expect(web.plan.ensemble).toBe('solina')
  })

  it('resolves DX7 full 16×6 FM on wasm-fm-dx and respects Web Audio caps', () => {
    const fm = resolvePlatformBudget('dx7')
    expect(fm.tier).toBe('wasm-fm-dx')
    expect(fm.plan.voices).toBe(16)
    expect(fm.plan.copies).toBe(6)
    expect(fm.plan.totalOscillators).toBe(96)
    expect(fm.plan.clamped).toBe(false)

    const fallback = resolvePlatformBudget('dx7', 'web-audio-graph')
    expect(fallback.plan.clamped).toBe(true)
    expect(fallback.plan.totalOscillators).toBeLessThanOrEqual(16)
  })
})
