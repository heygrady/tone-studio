import '../src/webAudio.js'
import { DRUM_NOTES } from '@heygrady/tone-midi'
import { PROFILES } from '@heygrady/tone-rack/profiles'
import { readSession } from '@heygrady/tone-session'
import { expect, it } from 'vite-plus/test'
import { listen } from '../src/index.js'

it.each(Object.entries(PROFILES))(
  '%s is about as loud as every other sound',
  async (profile, { kind, range: [low, high] }) => {
    const part = kind === 'drums' ? 'drums' : 'lead'
    // Low, middle and high, as in a melody. Kick and snare, as in a beat.
    const steps = [0, 4, 8, 12]
    const pitch = (step: number) =>
      kind === 'drums'
        ? DRUM_NOTES[step % 8 === 0 ? 'kick' : 'snare']
        : Math.round(low + ((high - low) * (step + 4)) / 20)
    const { session } = readSession({
      tempo: 120,
      clips: [
        {
          part,
          bars: 1,
          notes: steps.map((step) => ({
            step,
            length: 3,
            note: pitch(step),
            loudness: 100,
          })),
        },
      ],
      rig: { parts: { [part]: { profile } } },
    })
    if (!session) throw new Error(`${profile} cannot be used in a session`)
    const { mix } = await listen(session)

    expect(mix.loudness).toBeGreaterThan(-20)
    expect(mix.loudness).toBeLessThan(-16)
  }
)
