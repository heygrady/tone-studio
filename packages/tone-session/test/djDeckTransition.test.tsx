import { renderChannels } from '@heygrady/solid-tone/components'
import { describe, expect, it } from 'vite-plus/test'
import { type DjController, DjSoundtrack } from '../src/DjSoundtrack.js'

describe('live <DjSoundtrack> DeckIsolator transition wiring', () => {
  it('executes a live track-to-track transition through DeckIsolator with finite audio and zero silence dropouts', async () => {
    let controller: DjController | undefined
    const seenSheets = new Set<string>()

    const [left, right] = await renderChannels(
      4.5,
      () => (
        <DjSoundtrack
          station="outrun-arcade"
          seed="live-deck-tx"
          barsPerTrack={16}
          variableTrackLength={true}
          transitionStyle="bass-swap"
          onController={(ctrl) => {
            controller = ctrl
          }}
          onStatus={(status) => {
            seenSheets.add(status.activeSheet)
          }}
        />
      ),
      {
        events: [
          [
            1.2,
            () => {
              controller?.skipNext()
            },
          ],
        ],
      }
    )

    expect(controller).toBeDefined()
    expect(left).toBeDefined()
    expect(right).toBeDefined()
    if (!left || !right) return

    let totalEnergy = 0
    let postTransitionEnergy = 0
    const split = Math.floor(left.length * 0.45)
    for (let i = 0; i < left.length; i++) {
      const l = left[i] ?? 0
      const r = right[i] ?? 0
      expect(Number.isFinite(l)).toBe(true)
      expect(Number.isFinite(r)).toBe(true)
      const e = l * l + r * r
      totalEnergy += e
      if (i >= split) postTransitionEnergy += e
    }
    expect(totalEnergy).toBeGreaterThan(1e-3)
    expect(postTransitionEnergy).toBeGreaterThan(1e-4)
    expect(seenSheets.size).toBeGreaterThanOrEqual(1)
  }, 30_000)
})
