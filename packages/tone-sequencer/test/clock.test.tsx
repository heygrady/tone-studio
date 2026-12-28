import { renderChannels } from '@heygrady/solid-tone/components'
import { createSignal, flush, onCleanup } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import { Clock, useClock } from '../src/Clock.js'

describe('Clock startAt getter', () => {
  it('reads the live step from startAt={() => step} across playing false -> true', async () => {
    const [playing, setPlaying] = createSignal(true)
    const steps: number[] = []
    let resumeStep = 0

    function Probe() {
      const clock = useClock()
      const leave = clock.listen({
        onStep({ index }) {
          steps.push(index)
          resumeStep = index + 1
        },
      })
      onCleanup(leave)
      return null
    }

    await renderChannels(
      1.6,
      () => (
        <Clock tempo={180} playing={playing()} startAt={() => resumeStep}>
          <Probe />
        </Clock>
      ),
      {
        channels: 2,
        events: [
          [
            0.5,
            () => {
              setPlaying(false)
              flush()
            },
          ],
          [
            0.9,
            () => {
              setPlaying(true)
              flush()
            },
          ],
        ],
      }
    )

    expect(steps.length).toBeGreaterThan(8)
    // Steps must advance monotonically without resetting back to 0 on resume.
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]).toBeGreaterThan(steps[i - 1] ?? -1)
    }
  })
})
