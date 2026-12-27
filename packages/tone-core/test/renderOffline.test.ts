import { Merge, Oscillator } from 'tone'
import { expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import { renderChannels } from '../src/nodes/index.js'

it('records every channel by itself, and waits for what is built', async () => {
  const oscillators: Oscillator[] = []
  const channels = await renderChannels(
    0.4,
    async (destination) => {
      const merge = new Merge(6).connect(destination)
      await new Promise((resolve) => setTimeout(resolve, 5))
      for (const channel of [0, 5]) {
        oscillators.push(new Oscillator(440).connect(merge, 0, channel))
      }
      return undefined
    },
    {
      channels: 6,
      events: [
        [0.1, () => oscillators[0]?.start()],
        [0.2, () => oscillators[1]?.start()],
      ],
    }
  )
  const levels = (from: number, to: number) =>
    channels.map((samples) => Math.round(peak(samples, from, to)))

  expect(levels(0, 0.09)).toEqual([0, 0, 0, 0, 0, 0])
  expect(levels(0.11, 0.19)).toEqual([1, 0, 0, 0, 0, 0])
  expect(levels(0.21, 0.4)).toEqual([1, 0, 0, 0, 0, 1])
})
