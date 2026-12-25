import { expect, it, vi } from 'vite-plus/test'
import { peak } from '../../../test/levels.ts'
import {
  PolySynth,
  renderOffline,
  useInstrumentControl,
} from '../src/components.js'

const Pad = () => (
  <PolySynth
    id="pad"
    maxPolyphony={2}
    envelope={{ attack: 0.005, decay: 0.1, sustain: 1, release: 0.05 }}
  />
)
const pad = useInstrumentControl(() => 'pad')

it('plays a new note when all voices are busy, instead of dropping it', async () => {
  const warn = vi.spyOn(console, 'warn')
  const samples = await renderOffline(0.8, () => <Pad />, [
    [0.1, () => pad()?.triggerAttack('C3')],
    [0.1, () => pad()?.triggerAttack('E3')],
    [0.2, () => pad()?.triggerAttack('G3')],
    // Only the new note is left after this.
    [0.3, () => pad()?.triggerRelease('C3')],
    [0.3, () => pad()?.triggerRelease('E3')],
    [0.6, () => pad()?.triggerRelease('G3')],
  ])

  expect(peak(samples, 0.45, 0.6)).toBeGreaterThan(0.1)
  expect(peak(samples, 0.7, 0.8)).toBeLessThan(0.0001)
  expect(warn).not.toHaveBeenCalled()
})
