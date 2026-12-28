import { describe, expect, it, vi } from 'vite-plus/test'
import { DjSoundtrack } from '../src/DjSoundtrack.js'
import { getRigById } from '../src/rigs/index.js'

vi.mock('../src/Soundtrack.js', () => ({
  Soundtrack: () => null,
}))

describe('DjSoundtrack & getRigById', () => {
  it('returns built-in rigs via getRigById', () => {
    expect(getRigById('nightdrive').parts.bass?.profile).toBeDefined()
    expect(getRigById('tron').parts.chords?.profile).toBeDefined()
    expect(getRigById('dreamwave').parts.chords?.profile).toBeDefined()
    expect(getRigById('grid').parts.bass?.profile).toBeDefined()
    expect(getRigById('outrun').parts.lead?.profile).toBeDefined()
  })

  it('exports DjSoundtrack component', () => {
    expect(typeof DjSoundtrack).toBe('function')
  })
})
