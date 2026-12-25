import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

import * as presets from '../../src/presets/index.js'

describe('package subpath exports', () => {
  it('declares presets as an explicit public entrypoint', () => {
    const packageJson = JSON.parse(
      readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8')
    ) as { exports: Record<string, unknown> }

    expect(packageJson.exports['./presets']).toEqual({
      types: './dist/presets/index.d.ts',
      default: './dist/presets/index.js',
    })
  })
})

describe('barrel export surface', () => {
  it('exports bass presets', () => {
    expect(presets.bassSub).toBeDefined()
    expect(presets.bassAcid).toBeDefined()
    expect(presets.bassJuno).toBeDefined()
    expect(presets.bassMoog).toBeDefined()
    expect(presets.bassDrone).toBeDefined()
    expect(presets.bassReese).toBeDefined()
    expect(presets.bassDx).toBeDefined()
    expect(presets.bassWub).toBeDefined()
    expect(presets.bassPluck).toBeDefined()
    expect(presets.bassSync).toBeDefined()
    expect(presets.bassClick).toBeDefined()
    expect(presets.bassSlap).toBeDefined()
  })

  it('exports pad presets', () => {
    expect(presets.padChoir).toBeDefined()
    expect(presets.padDark).toBeDefined()
    expect(presets.padDreamy).toBeDefined()
    expect(presets.padDrone).toBeDefined()
    expect(presets.padGlass).toBeDefined()
    expect(presets.padIce).toBeDefined()
    expect(presets.padJuno).toBeDefined()
    expect(presets.padRain).toBeDefined()
    expect(presets.padSpace).toBeDefined()
    expect(presets.padVangelis).toBeDefined()
    expect(presets.padVocal).toBeDefined()
  })

  it('exports lead presets', () => {
    expect(presets.leadAxel).toBeDefined()
    expect(presets.leadBells).toBeDefined()
    expect(presets.leadChiptune).toBeDefined()
    expect(presets.leadCrockett).toBeDefined()
    expect(presets.leadFlute).toBeDefined()
    expect(presets.leadPlucky).toBeDefined()
    expect(presets.leadPulse).toBeDefined()
    expect(presets.leadSawstack).toBeDefined()
    expect(presets.leadStabs).toBeDefined()
    expect(presets.leadSteel).toBeDefined()
    expect(presets.leadSync).toBeDefined()
    expect(presets.leadTheremin).toBeDefined()
  })

  it('exports resolveMacro', () => {
    expect(typeof presets.resolveMacro).toBe('function')
  })

  it('exports resolveMacroPath', () => {
    expect(typeof presets.resolveMacroPath).toBe('function')
  })

  it('exports validateMacroPaths', () => {
    expect(typeof presets.validateMacroPaths).toBe('function')
  })

  it('exports PRESET_REGISTRY', () => {
    expect(presets.PRESET_REGISTRY).toBeDefined()
  })

  it('exports registry lookup helpers', () => {
    expect(typeof presets.getPresetById).toBe('function')
    expect(typeof presets.getPresetsByCategory).toBe('function')
    expect(typeof presets.getAllPresetIds).toBe('function')
  })

  it('exports validatePreset', () => {
    expect(typeof presets.validatePreset).toBe('function')
  })

  it('exports validateSendKeys', () => {
    expect(typeof presets.validateSendKeys).toBe('function')
  })

  it('exports validateDrumKit', () => {
    expect(typeof presets.validateDrumKit).toBe('function')
  })

  it('exports VALID_SEND_KEYS', () => {
    expect(Array.isArray(presets.VALID_SEND_KEYS)).toBe(true)
  })

  it('exports getInstrumentOptions', () => {
    expect(typeof presets.getInstrumentOptions).toBe('function')
  })
})
