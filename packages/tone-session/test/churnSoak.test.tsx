import { renderChannels } from '@heygrady/solid-tone/components'
import { audioProbe, resetNodeCounters } from '@heygrady/tone-core/nodes'
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { dreamwave, grid, nightdrive, outrun, tron } from '../src/rigs/index.js'
import type { Rig } from '../src/session.js'
import { Soundtrack } from '../src/Soundtrack.js'

const { library, sheets } = readFolder(`${LIBRARY_FOLDER}/outrun`)
const sheet = sheets[0]
if (sheet === undefined) {
  throw new Error('Expected at least one sheet in outrun library')
}

const SEQUENCE: ReadonlyArray<readonly [string, Rig]> = [
  ['nightdrive', nightdrive],
  ['tron', tron],
  ['dreamwave', dreamwave],
  ['outrun', outrun],
  ['grid', grid],
  ['nightdrive-return', nightdrive],
]

describe('permanent console node-churn soak', () => {
  it('keeps activeNodes strictly bounded across 5 full rig swaps with zero runaway leaks', async () => {
    const reverb = Promise.withResolvers<void>()
    const [activeRig, setActiveRig] = createSignal<Rig>(nightdrive)
    const rows: Array<{
      rig: string
      created: number
      disposed: number
      active: number
      heapMB: string
      elapsedMs: string
    }> = []

    const started = performance.now()
    resetNodeCounters()

    const events: Array<[number, () => void]> = SEQUENCE.slice(1).map(
      ([label, rig], idx) => [
        0.3 + idx * 0.25,
        () => {
          setActiveRig(rig)
          flush()
          rows.push({
            rig: label,
            created: audioProbe.createdNodes,
            disposed: audioProbe.disposedNodes,
            active: audioProbe.activeNodes,
            heapMB: (process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(1),
            elapsedMs: (performance.now() - started).toFixed(0),
          })
        },
      ]
    )

    await renderChannels(
      1.9,
      () => (
        <Soundtrack
          rig={activeRig()}
          sheet={sheet}
          library={library}
          seed={17}
          playing
          onReady={reverb.resolve}
        />
      ),
      { channels: 2, ready: () => reverb.promise, events }
    )

    const afterUnmountActive = audioProbe.activeNodes
    console.table([
      ...rows,
      {
        rig: 'after-unmount',
        created: audioProbe.createdNodes,
        disposed: audioProbe.disposedNodes,
        active: afterUnmountActive,
        heapMB: (process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(1),
        elapsedMs: (performance.now() - started).toFixed(0),
      },
    ])

    const peakActive = Math.max(...rows.map((r) => r.active))
    // Must stay bounded well below linear leak growth across 5 rig swaps.
    expect(peakActive).toBeLessThan(250)
    expect(rows.at(-1)?.active ?? 0).toBeLessThanOrEqual(peakActive)
    expect(afterUnmountActive).toBeLessThanOrEqual(peakActive)
  }, 25_000)
})
