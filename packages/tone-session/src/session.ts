import { type Clip, type Part, PARTS } from '@heygrady/tone-midi'
import {
  DRUM_MACHINES,
  EFFECTS,
  resolveVoiceBudget,
  SYNTHS,
} from '@heygrady/tone-rack/profiles'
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
  bars: whole(1, 1024),
  notes: v.array(
    v.strictObject({
      step: between(0, 16_384),
      length: v.pipe(v.number(), v.gtValue(0, 'is not longer than 0')),
      note: whole(0, 127),
      loudness: whole(1, 127),
      legato: v.optional(v.boolean()),
      articulation: v.optional(
        v.picklist(['normal', 'staccato', 'tenuto', 'accent'])
      ),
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
  plate: v.optional(
    v.strictObject({
      level,
      decay: v.optional(between(0.1, 4), 1.1),
    })
  ),
  delay: v.optional(
    v.strictObject({
      level,
      /** From one echo to the next, in steps */
      steps: v.optional(between(0.5, 16), 3),
      /** How much of each echo is echoed again */
      feedback: v.optional(between(0, 0.9), 0.35),
      /** How much of the echoes goes into the reverb, in dB */
      reverb: v.optional(between(-60, 12), -12),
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

const ChannelInsertSchema = v.variant('type', [
  v.strictObject({
    type: v.literal('chorus'),
    frequency: v.optional(between(0.05, 20), 1.2),
    delayTime: v.optional(between(0.5, 20), 3.5),
    depth: v.optional(between(0, 1), 0.5),
    wet: v.optional(between(0, 1), 0.35),
  }),
  v.strictObject({
    type: v.literal('distortion'),
    mode: v.optional(v.picklist(['ts', 'muff'])),
    drive: v.optional(between(0, 1)),
    distortion: v.optional(between(0, 1), 0.25),
    tone: v.optional(between(0, 1)),
    wet: v.optional(between(0, 1), 0.4),
  }),
  v.strictObject({
    type: v.literal('overdrive'),
    mode: v.optional(v.picklist(['ts', 'muff']), 'ts'),
    drive: v.optional(between(0, 1), 0.35),
    tone: v.optional(between(0, 1), 0.5),
    wet: v.optional(between(0, 1), 0.4),
  }),
  v.strictObject({
    type: v.literal('phaser'),
    frequency: v.optional(between(0.05, 20), 0.4),
    octaves: v.optional(between(0.5, 6), 3),
    baseFrequency: v.optional(between(40, 4000), 350),
    feedback: v.optional(between(0, 0.72)),
    wet: v.optional(between(0, 1), 0.4),
  }),
  v.strictObject({
    type: v.literal('rotary'),
    speed: v.optional(v.picklist(['slow', 'fast', 'stop']), 'slow'),
    depth: v.optional(between(0, 1), 0.75),
    wet: v.optional(between(0, 1), 0.8),
  }),
  v.strictObject({
    type: v.literal('autowah'),
    mode: v.optional(v.picklist(['lowpass', 'bandpass']), 'bandpass'),
    baseFrequency: v.optional(between(100, 1200), 260),
    sensitivity: v.optional(between(0, 1), 0.65),
    Q: v.optional(between(0.7, 8), 3.2),
    wet: v.optional(between(0, 1), 0.6),
  }),
  v.strictObject({
    type: v.literal('tremolo'),
    frequency: v.optional(between(0.5, 16), 4.5),
    depth: v.optional(between(0, 1), 0.55),
    stereo: v.optional(v.boolean(), true),
    wet: v.optional(between(0, 1), 0.7),
  }),
  v.strictObject({
    type: v.literal('tapedelay'),
    steps: v.optional(between(1, 16), 3),
    subdivision: v.optional(v.picklist(['8n.', '4n', '8n']), '8n.'),
    feedback: v.optional(between(0, 0.85), 0.42),
    toneHz: v.optional(between(1200, 6000), 2800),
    wet: v.optional(between(0, 1), 0.35),
  }),
  v.strictObject({
    type: v.literal('highpass'),
    frequency: between(20, 20_000),
    Q: v.optional(between(0.1, 18), 0.7),
  }),
  v.strictObject({
    type: v.literal('lowpass'),
    frequency: between(20, 20_000),
    Q: v.optional(between(0.1, 18), 0.7),
  }),
])

/** A data-driven insert effect placed in a channel strip. */
export type ChannelInsert = v.InferOutput<typeof ChannelInsertSchema>

const ConsoleEqSchema = v.strictObject({
  lowDb: v.optional(between(-12, 12)),
  midDb: v.optional(between(-12, 12)),
  midHz: v.optional(between(300, 3000)),
  highDb: v.optional(between(-12, 12)),
})

/** Per-channel 3-band console EQ settings. */
export type ConsoleEq = v.InferOutput<typeof ConsoleEqSchema>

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
      /** Optional 3-band console EQ */
      eq: v.optional(ConsoleEqSchema),
      /** Optional parallel bass upper-harmonic saturation (`0..1`). */
      grit: v.optional(between(0, 1)),
      /** Optional parallel drum bus NY compression blend (`0..1`). */
      crush: v.optional(between(0, 1)),
      /** Optional insert effect chain placed before the channel fader */
      inserts: v.optional(v.array(ChannelInsertSchema)),
      /** How much goes to each return, in dB */
      sends: v.optional(
        v.strictObject({
          reverb: v.optional(between(-60, 12)),
          plate: v.optional(between(-60, 12)),
          delay: v.optional(between(-60, 12)),
        }),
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
const EffectsSchema = v.strictObject({
  profile: profile({ ...EFFECTS, ...SYNTHS }),
  ...settings,
})
const LayerTrackSchema = v.strictObject({
  /** Which musical part feeds MIDI to this layer (e.g. `'chords'`, `'lead'`, `'bass'`). */
  role: v.picklist(PARTS),
  /** Optional semitone transpose (`-24..24`) applied to incoming MIDI notes. */
  transpose: v.optional(whole(-24, 24), 0),
  profile: profile({ ...SYNTHS, ...DRUM_MACHINES, ...EFFECTS }),
  ...settings,
})

/** An extra role-based instrument layer routed from a musical part. */
export type LayerTrack = v.InferOutput<typeof LayerTrackSchema>

const MasterCompressorSchema = v.strictObject({
  thresholdDb: between(-60, 0),
  ratio: between(1, 20),
  attackSec: between(0.001, 1),
  releaseSec: between(0.01, 2),
})

const MasterProfileSchema = v.strictObject({
  tapeDrive: v.optional(between(0, 1)),
  warmthLowpassHz: v.optional(v.nullable(between(1000, 22_000))),
  compressor: v.optional(v.nullable(MasterCompressorSchema)),
  reverbHighpassHz: v.optional(between(20, 1000)),
  ceilingDb: v.optional(between(-12, 0)),
  limiter: v.optional(v.boolean()),
})

/** Per-rig mastering bus profile overriding synthwave defaults for new genres. */
export type MasterProfile = v.InferOutput<typeof MasterProfileSchema>

const MixPolicySchema = v.strictObject({
  allowBuildHpfSweep: v.optional(v.boolean()),
  allowTransitionFx: v.optional(v.boolean()),
  dryBass: v.optional(v.boolean()),
  counterPanArp: v.optional(v.boolean()),
})

/** Per-rig mix-automation and Timbral DNA policy flags. */
export type MixPolicy = v.InferOutput<typeof MixPolicySchema>

const RigSchema = v.strictObject({
  parts: v.strictObject({
    drums: v.optional(DrumsSchema),
    bass: v.optional(SynthSchema),
    chords: v.optional(SynthSchema),
    arp: v.optional(SynthSchema),
    lead: v.optional(EffectsSchema),
    effects: v.optional(EffectsSchema),
  }),
  /** Optional extra instrument layers routed by musical role (e.g. hybrid strings doubling chords). */
  layers: v.optional(v.record(v.string(), LayerTrackSchema)),
  groups: v.optional(v.record(v.string(), v.strictObject({ level })), {}),
  returns: v.optional(ReturnsSchema, {}),
  master: v.optional(v.strictObject({ level }), {}),
  /** Optional genre-specific master bus voicing (defaults to calibrated synthwave profile). */
  masterProfile: v.optional(MasterProfileSchema),
  /** Optional mix-engineer & Timbral DNA policy overrides (defaults to synthwave policies). */
  mixPolicy: v.optional(MixPolicySchema),
})

const mood = between(0, 1)

const SessionSchema = v.strictObject({
  tempo: between(40, 240),
  clips: v.array(ClipSchema),
  rig: RigSchema,
  /**
   * How it should feel, one for the start of each bar. The mix engineer turns
   * knobs by it. Without them, every knob stays where the rig has it
   */
  moods: v.optional(
    v.array(v.strictObject({ energy: mood, brightness: mood, space: mood }))
  ),
})

/** All that the studio needs to make music: the notes, and what plays them. */
export type Session = v.InferOutput<typeof SessionSchema>

/** What stands in the studio, and where every knob and fader is. */
export type Rig = Session['rig']

/** The moods that are heard in the sound, each from 0 to 1. */
export type SoundMoods = NonNullable<Session['moods']>[number]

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

/** How many bars a part has, with all its clips one after the other. */
export const barsOf = (clips: readonly Clip[], part: Part): number =>
  clips.reduce((bars, clip) => bars + (clip.part === part ? clip.bars : 0), 0)

/** How many bars the longest part has. */
export const longest = (clips: readonly Clip[]): number =>
  Math.max(...PARTS.map((part) => barsOf(clips, part)))

/** Warning threshold for estimated concurrent running oscillators/voice nodes per rig. */
export const RIG_BUDGET_WARN = 64

function estimateProfileOscillators(profileName: string): number {
  const synth = SYNTHS[profileName as keyof typeof SYNTHS]
  if (synth !== undefined) {
    const resolved = resolveVoiceBudget({
      voices: synth.voices ?? 1,
      copies: synth.oscillator.copies,
      ensemble: synth.ensemble,
    })
    const perVoice =
      resolved.copies +
      (synth.sub !== undefined ? 1 : 0) +
      (synth.shimmer !== undefined ? 1 : 0) +
      (synth.drift !== undefined ? 1 : 0) +
      (synth.vibrato !== undefined ? 1 : 0)
    const ensembleCost =
      resolved.ensemble === 'solina' ? 4 : resolved.ensemble === 'juno' ? 3 : 0
    return resolved.voices * perVoice + ensembleCost
  }
  return 2
}

/**
 * Estimate simultaneous running oscillators and voice nodes for a rig.
 * Used to warn when a custom rig exceeds `RIG_BUDGET_WARN`.
 */
export function estimateRigNodes(rig: Rig): number {
  let total = 0
  for (const part of Object.values(rig.parts)) {
    if (part === undefined) continue
    total += estimateProfileOscillators(part.profile)
    total += part.channel.inserts?.length ?? 0
  }
  for (const layer of Object.values(rig.layers ?? {})) {
    total += estimateProfileOscillators(layer.profile)
    total += layer.channel.inserts?.length ?? 0
  }
  return total
}
