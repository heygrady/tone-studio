import { createSignal } from 'solid-js'
import { expect, it } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import { CrossFade, renderOffline, Sound, Synth } from '../src/components.js'
import { play } from '../src/index.js'

const SHORT = { attack: 0.001, decay: 0.05, sustain: 0, release: 0.01 }
const Beep = (props: { id: string }) => (
  <Sound id={props.id}>{() => <Synth envelope={SHORT} />}</Sound>
)

it('fades from one sound to the other', async () => {
  const [fade, setFade] = createSignal(0)
  const samples = await renderOffline(
    1.2,
    () => <CrossFade fade={fade()} a={<Beep id="a" />} b={<Beep id="b" />} />,
    [
      [0.1, () => play('a')],
      [0.3, () => play('b')],
      [0.6, () => setFade(1)],
      [0.8, () => play('a')],
      [1, () => play('b')],
    ]
  )

  expect(peak(samples, 0.1, 0.2)).toBeGreaterThan(0.1)
  expect(peak(samples, 0.3, 0.5)).toBeLessThan(0.01)
  expect(peak(samples, 0.8, 0.95)).toBeLessThan(0.01)
  expect(peak(samples, 1, 1.1)).toBeGreaterThan(0.1)
})
