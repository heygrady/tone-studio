import { PARTS } from '@heygrady/tone-midi'
import { DRUM_MACHINES, SYNTHS } from '@heygrady/tone-rack/profiles'
import * as v from 'valibot'

/**
 * What a file with music looks like. The types below come from this, and so do
 * the messages for a file that is wrong.
 */

const between = (low: number, high: number) =>
  v.pipe(
    v.number(),
    v.minValue(low, `is less than ${low}`),
    v.maxValue(high, `is more than ${high}`)
  )
const whole = (low: number, high: number) =>
  v.pipe(between(low, high), v.integer('is not a whole number'))
/** In dB. -60 is as good as silent. */
const level = v.optional(between(-60, 12), 0)
const knob = (inTheMiddle: number) => v.optional(between(0, 1), inTheMiddle)

const ClipSchema = v.strictObject({
  part: v.picklist(PARTS),
  bars: whole(1, 64),
  notes: v.array(
    v.strictObject({
      step: between(0, 1024),
      length: v.pipe(v.number(), v.gtValue(0, 'is not longer than 0')),
      note: whole(0, 127),
      loudness: whole(1, 127),
    })
  ),
})

const ReturnsSchema = v.strictObject({
  reverb: v.optional(
    v.strictObject({
      level,
      /** Seconds until it is gone */
      decay: v.optional(between(0.1, 10), 2.5),
    }),
    {}
  ),
})

/** The name of one of some profiles. */
const profile = <Profiles extends object>(profiles: Profiles) => {
  const names = Object.keys(profiles)
  return v.custom<keyof Profiles>(
    (name) => typeof name === 'string' && names.includes(name),
    `has to be one of ${names.map((name) => `"${name}"`).join(', ')}`
  )
}

const settings = {
  knobs: v.optional(
    v.strictObject({
      tone: knob(0.5),
      decay: knob(0.5),
      color: knob(0),
      space: knob(0),
    }),
    {}
  ),
  channel: v.optional(
    v.strictObject({
      level,
      pan: v.optional(between(-1, 1), 0),
      mute: v.optional(v.boolean(), false),
      /** A name in `groups`. Without one it goes straight to the master */
      group: v.optional(v.string()),
      /** How far each kick pushes it down, in dB */
      duck: v.optional(between(0, 24), 0),
      /** How much goes to each return, in dB */
      sends: v.optional(
        v.strictObject({ reverb: v.optional(between(-60, 12)) }),
        {}
      ),
    }),
    {}
  ),
}
const SynthSchema = v.strictObject({ profile: profile(SYNTHS), ...settings })
const DrumsSchema = v.strictObject({
  profile: profile(DRUM_MACHINES),
  ...settings,
})

const RigSchema = v.strictObject({
  parts: v.strictObject({
    drums: v.optional(DrumsSchema),
    bass: v.optional(SynthSchema),
    chords: v.optional(SynthSchema),
    arp: v.optional(SynthSchema),
    lead: v.optional(SynthSchema),
    effects: v.optional(SynthSchema),
  }),
  groups: v.optional(v.record(v.string(), v.strictObject({ level })), {}),
  returns: v.optional(ReturnsSchema, {}),
  master: v.optional(v.strictObject({ level }), {}),
})

const SessionSchema = v.strictObject({
  tempo: between(40, 240),
  clips: v.array(ClipSchema),
  rig: RigSchema,
})

/** All that the studio needs to make music: the notes, and what plays them. */
export type Session = v.InferOutput<typeof SessionSchema>

/** What stands in the studio, and where every knob and fader is. */
export type Rig = Session['rig']

export type SessionResult =
  | { session: Session; errors?: undefined }
  | { session?: undefined; errors: string[] }

const describe = (issue: v.BaseIssue<unknown>) => {
  const where = v.getDotPath(issue) ?? 'the file'
  if (issue.type === 'strict_object' && issue.expected !== 'Object') {
    return `${where} is ${issue.expected === 'never' ? 'not known here' : 'missing'}`
  }
  const what = issue.message.startsWith('Invalid')
    ? `has to be ${issue.expected}`
    : issue.message
  return `${where} ${what}, and is ${issue.received}`
}

/**
 * Reads a session, and fills in what was left out. Every error says where it is
 * in the file.
 */
export function readSession(data: unknown): SessionResult {
  const result = v.safeParse(SessionSchema, data)
  return result.success
    ? { session: result.output }
    : { errors: result.issues.map(describe) }
}
