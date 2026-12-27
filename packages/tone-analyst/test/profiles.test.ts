import '../src/webAudio.js'
import { PROFILES } from '@heygrady/tone-rack/profiles'
import { readSession } from '@heygrady/tone-session'
import { expect, it } from 'vite-plus/test'
import { listen } from '../src/index.js'

it.each(Object.entries(PROFILES))(
  '%s is about as loud as every other sound',
  async (profile, { range: [low, high] }) => {
    // Low, middle and high, as in a melody.
    const steps = [0, 4, 8, 12]
    const { session } = readSession({
      tempo: 120,
      clips: [
        {
          part: 'lead',
          bars: 1,
          notes: steps.map((step) => ({
            step,
            length: 3,
            note: Math.round(low + ((high - low) * (step + 4)) / 20),
            loudness: 100,
          })),
        },
      ],
      rig: { parts: { lead: { profile } } },
    })
    if (!session) throw new Error(`${profile} cannot be used in a session`)
    const { mix } = await listen(session)

    expect(mix.loudness).toBeGreaterThan(-20)
    expect(mix.loudness).toBeLessThan(-16)
  }
)
