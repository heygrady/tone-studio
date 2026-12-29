import { createRoot, flush, untrack } from 'solid-js'
import { describe, expect, it, vi } from 'vite-plus/test'
import type { DjSnapshot } from '../src/dj/index.js'
import { DjSoundtrack } from '../src/DjSoundtrack.js'
import { getRigById } from '../src/rigs/index.js'
import type { SoundtrackStatus } from '../src/Soundtrack.js'

const mocked = vi.hoisted(() => {
  let listener: ((status: SoundtrackStatus) => void) | undefined
  return {
    set(fn: ((status: SoundtrackStatus) => void) | undefined) {
      listener = fn
    },
    get() {
      return listener
    },
  }
})

vi.mock('../src/Soundtrack.js', () => ({
  Soundtrack: (props: { onStatus?: (status: SoundtrackStatus) => void }) => {
    mocked.set(untrack(() => props.onStatus))
    return null
  },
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

  it('emits updated snapshots to onSnapshot on every advancing bar', () => {
    mocked.set(undefined)
    const seenBars: number[] = []
    let sheetName = ''
    let dispose: (() => void) | undefined

    createRoot((cleanup) => {
      dispose = cleanup
      return (
        <DjSoundtrack
          station="synthwave-fm"
          seed="progress-test"
          barsPerTrack={48}
          onSnapshot={(snap: DjSnapshot) => {
            sheetName = snap.current.sheet.name
            seenBars.push(snap.trackBarsPlayed)
          }}
        />
      )
    })
    flush()

    const emitStatus = mocked.get()
    expect(emitStatus).toBeDefined()
    for (const bar of [0, 1, 2, 3]) {
      emitStatus?.({ bar, activeSheet: sheetName })
    }
    dispose?.()

    expect(seenBars).toContain(1)
    expect(seenBars).toContain(2)
    expect(seenBars).toContain(3)
  })
})
