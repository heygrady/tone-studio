import { createSignal, For } from 'solid-js'
import { expect, it } from 'vite-plus/test'
import { biggestStep, peak } from '../../../test/levels.ts'
import {
  Ceiling,
  MembraneSynth,
  renderOffline,
  SafeOutput,
  Sound,
  Synth,
} from '../src/components.js'
import { hold, play, release } from '../src/index.js'

/** The loudest sample a ceiling of -1 dBFS lets through. */
const MAX = 10 ** (-1 / 20)

it('never clips, however many loud sounds start at once', async () => {
  const ids = Array.from({ length: 8 }, (_, i) => `drum-${i}`)
  const samples = await renderOffline(
    0.5,
    () => (
      <SafeOutput>
        <For each={ids}>
          {(id) => (
            <Sound id={id} note={110}>
              {() => <MembraneSynth volume={6} />}
            </Sound>
          )}
        </For>
      </SafeOutput>
    ),
    ids.map((id) => [0.1, () => play(id)] as const)
  )

  expect(peak(samples, 0, 0.5)).toBeGreaterThan(0.5)
  expect(peak(samples, 0, 0.5)).toBeLessThanOrEqual(MAX)
})

it('leaves quiet sound as it is below the ceiling', async () => {
  const quiet = (Wrap: typeof Ceiling) =>
    renderOffline(
      0.3,
      () => (
        <Wrap>
          <Sound id="quiet">{() => <Synth volume={-12} />}</Sound>
        </Wrap>
      ),
      [[0, () => play('quiet')]]
    )

  const through = await quiet(Ceiling)
  const direct = await quiet((props) => <>{props.children}</>)
  expect(peak(through, 0, 0.3)).toBeCloseTo(peak(direct, 0, 0.3), 3)
})

it('mutes and unmutes without a click', async () => {
  const [muted, setMuted] = createSignal(false)
  const samples = await renderOffline(
    1,
    () => (
      <SafeOutput muted={muted()}>
        <Sound id="drone" note={220}>
          {() => (
            <Synth
              volume={-20}
              oscillator={{ type: 'sine' }}
              envelope={{ attack: 0.05, decay: 0, sustain: 1, release: 0.05 }}
            />
          )}
        </Sound>
      </SafeOutput>
    ),
    [
      [0, () => hold('drone')],
      [0.3, () => setMuted(true)],
      [0.7, () => setMuted(false)],
    ]
  )
  release('drone')

  expect(peak(samples, 0.2, 0.3)).toBeGreaterThan(0.01)
  expect(peak(samples, 0.45, 0.7)).toBeLessThan(0.0001)
  expect(peak(samples, 0.85, 1)).toBeGreaterThan(0.01)
  expect(biggestStep(samples, 0.25, 1)).toBeLessThan(
    1.1 * biggestStep(samples, 0.2, 0.3)
  )
})
