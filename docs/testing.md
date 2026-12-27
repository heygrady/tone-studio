# Testing sound

Tests that check calls on a fake Tone.js pass while the sound is wrong. So the tests for sound render real audio and look at the samples.

## Listen to it

`renderOffline` plays a sound without speakers, faster than real time, and returns the samples. In Node it uses `node-web-audio-api`, which `test/webAudio.ts` sets up. `solid-tone` has the same function for components. Both also have `renderChannels`, for what is only heard in stereo.

```tsx
import { play } from '@heygrady/solid-tone'
import { renderOffline } from '@heygrady/solid-tone/components'
import { onset, peak, pitchAt } from '../../../test/levels.ts'

const samples = await renderOffline(1, () => <Sounds />, [
  [0.1, () => play('shot')],
])

expect(onset(samples)).toBeCloseTo(0.1, 2)
expect(peak(samples, 0, 1)).toBeLessThan(0.9)
expect(pitchAt(samples, 0.1)).toBeGreaterThan(500)
```

The list says what happens at which second. [`test/levels.ts`](../test/levels.ts) measures the result:

| Helper | Answers |
| --- | --- |
| `peak` | How loud does it get between two times? |
| `onset` | When is it first heard? |
| `pitchAt` | Which pitch does it have at this time? |
| `biggestStep` | Does it click? A click is a jump between two samples. |

`rms` and `dB` compare levels. Noise is random, so compare levels and times, not exact samples. After a change that must not be heard, render the sounds before and after, and compare the files.

A whole piece of music has [`studio check`](../packages/tone-analyst/README.md), which measures loudness, pitch ranges and width, and draws it.

## Mistakes in Solid code

`solid.config.ts` runs the tests with the development build of Solid. Any code that it reports, such as `[REACTIVE_WRITE_IN_OWNED_SCOPE]`, fails the test that caused it. `mount` in [`test/mount.ts`](../test/mount.ts) mounts components that draw nothing.

## Rules

- Tests are in the package's `test/` folder, in a file named after what they test.
- Name a test after what the user gets: "plays every hit", not "calls triggerAttack".
- Test the public API. Use a fake only where a real one cannot show the result, such as a browser that refuses to start audio.
- `entries.test.ts` reads the built files, so build first. The `test` scripts do that.
