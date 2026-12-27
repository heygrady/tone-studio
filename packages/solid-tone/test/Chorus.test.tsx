import { expect, it } from 'vite-plus/test'
import { pitchAt } from '../../../test/levels.ts'
import { Chorus, renderChannels, Synth } from '../src/components.js'
import { InstrumentRegistry } from '../src/primitives/index.js'

const STEADY = { attack: 0.001, decay: 0, sustain: 1, release: 0.005 }

it('moves the pitch, and each side in its own way', async () => {
  const [left, right] = await renderChannels(
    1,
    () => (
      <Chorus frequency={2} depth={1} delayTime={3.5} wet={1}>
        <Synth id="a" oscillator={{ type: 'sine' }} envelope={STEADY} />
      </Chorus>
    ),
    { events: [[0, () => InstrumentRegistry.get('a')?.triggerAttack('A4')]] }
  )
  const times = Array.from({ length: 40 }, (_, i) => 0.2 + i * 0.02)
  const pitches = (samples: Float32Array | undefined) =>
    times.map((time) => pitchAt(samples ?? new Float32Array(), time))

  expect(Math.max(...pitches(left))).toBeGreaterThan(445)
  expect(Math.min(...pitches(left))).toBeLessThan(435)
  expect(pitches(left)).not.toEqual(pitches(right))
})
