import { expect, it } from 'vite-plus/test'
import { readSession } from '../src/index.js'

const file = (change: object = {}) => ({
  tempo: 96,
  clips: [
    {
      part: 'bass',
      bars: 1,
      notes: [{ step: 0, length: 2, note: 33, loudness: 100 }],
    },
  ],
  rig: { parts: { bass: { profile: 'rolling-saw' } } },
  ...change,
})

it('fills in what a file leaves out', () => {
  const { session } = readSession(file())

  expect(session?.rig).toEqual({
    parts: {
      bass: {
        profile: 'rolling-saw',
        knobs: { tone: 0.5, decay: 0.5, color: 0, space: 0 },
        channel: { level: 0, pan: 0, mute: false, duck: 0, sends: {} },
      },
    },
    groups: {},
    returns: {
      reverb: { level: 0, decay: 2.5 },
      delay: { level: 0, steps: 3, feedback: 0.35, reverb: -12 },
    },
    master: { level: 0 },
  })
  expect(readSession(session).session).toEqual(session)
})

it.each([
  ['nothing', undefined, /^the file has to be Object/],
  ['no tempo', { clips: [], rig: { parts: {} } }, /^tempo is missing$/],
  [
    'a word as tempo',
    file({ tempo: 'fast' }),
    /^tempo has to be number, and is "fast"$/,
  ],
  [
    'a tempo of 500',
    file({ tempo: 500 }),
    /^tempo is more than 240, and is 500$/,
  ],
  [
    'a word that nobody knows',
    file({ volume: 3 }),
    /^volume is not known here$/,
  ],
  [
    'a part that nobody knows',
    file({ clips: [{ part: 'tuba', bars: 1, notes: [] }] }),
    /^clips\.0\.part has to be .*"bass".*, and is "tuba"$/,
  ],
  [
    'half a note number',
    file({
      clips: [
        {
          part: 'bass',
          bars: 1,
          notes: [{ step: 0, length: 1, note: 33.5, loudness: 100 }],
        },
      ],
    }),
    /^clips\.0\.notes\.0\.note is not a whole number, and is 33\.5$/,
  ],
  [
    'a sound that is not there',
    file({ rig: { parts: { bass: { profile: 'kazoo' } } } }),
    /^rig\.parts\.bass\.profile has to be one of "rolling-saw", .*, and is "kazoo"$/,
  ],
  [
    'a knob past its end',
    file({
      rig: { parts: { bass: { profile: 'rolling-saw', knobs: { tone: 2 } } } },
    }),
    /^rig\.parts\.bass\.knobs\.tone is more than 1, and is 2$/,
  ],
  [
    'a knob that is not there',
    file({
      rig: { parts: { bass: { profile: 'rolling-saw', knobs: { warm: 1 } } } },
    }),
    /^rig\.parts\.bass\.knobs\.warm is not known here$/,
  ],
])('says where the mistake is: %s', (_what, data, message) => {
  const { errors } = readSession(data)

  expect(errors).toEqual([expect.stringMatching(message)])
})
