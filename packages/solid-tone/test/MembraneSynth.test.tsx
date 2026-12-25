import { expect, it } from 'vite-plus/test'
import { pitchAt } from '../../../test/levels.ts'
import { MembraneSynth, renderOffline, Sound } from '../src/components.js'
import { play } from '../src/index.js'

const HOLD = { attack: 0.001, decay: 0.1, sustain: 1, release: 0.05 }

const drop = (note: string | number) =>
  renderOffline(
    1,
    () => (
      <Sound id="drop" note={note} duration={0.9}>
        {() => (
          <MembraneSynth
            fall={{ from: 600, to: 60 }}
            pitchDecay={0.3}
            octaves={3}
            envelope={HOLD}
          />
        )}
      </Sound>
    ),
    [[0.1, () => play('drop')]]
  )

it.each(['C3', 1000])(
  'falls from and to the given pitches, whatever the note (%s)',
  async (note) => {
    const samples = await drop(note)

    expect(pitchAt(samples, 0.1) / 600).toBeCloseTo(1, 1)
    // Halfway, an even fall has gone through half of the octaves.
    expect(pitchAt(samples, 0.25) / 190).toBeCloseTo(1, 1)
    expect(pitchAt(samples, 0.5) / 60).toBeCloseTo(1, 1)
  }
)

it('starts the given number of octaves above the note without a fall', async () => {
  const samples = await renderOffline(
    0.5,
    () => (
      <Sound id="drum" note={50} duration={0.4}>
        {() => <MembraneSynth octaves={4} pitchDecay={0.3} envelope={HOLD} />}
      </Sound>
    ),
    [[0.1, () => play('drum')]]
  )

  // 50 Hz up 4 octaves. Tone.js before 15.3.5 starts at 50 * 4 = 200 Hz.
  expect(pitchAt(samples, 0.1) / 800).toBeCloseTo(1, 1)
})
