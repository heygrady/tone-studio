import { type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Rig, SoundMoods } from './session.js'

/** How far `brightness` moves the knob `tone`, from one end to the other. */
const TONE_REACH = 0.4
/** How far `energy` moves the knob `color`. */
const COLOR_REACH = 0.2
/** How far `space` moves what goes to the reverb and the delay, in dB. */
const SEND_REACH = 10
/** Maximum 8-bar arp filter sweep opening, in knob units. */
const ARP_PHRASE_SWEEP = 0.1
/** Phrase-end reverb/delay throw boost on lead & chords, in dB. */
const PHRASE_END_THROW_DB = 2
/** Final bar threshold inside an 8-bar phrase (bar 8 = 7/8 = 0.875). */
const PHRASE_END_THRESHOLD = 0.875

/**
 * Normalized position (`0..1`) within a repeating phrase (default 8 bars),
 * for performed filter sweeps and phrase-end reverb/delay throws.
 */
export const phrasePhaseAt = (step: number, phraseBars = 8): number => {
  const span = phraseBars * STEPS_PER_BAR
  return (((step % span) + span) % span) / span
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))
const between0And1 = (value: number) => clamp(value, 0, 1)
const clampDb = (value: number) => clamp(value, -60, 12)

/** Piecewise-linear curve over `energy` in [0, 1], guaranteed 0 dB at 0.5. */
function curve(
  energy: number,
  at0: number,
  atMidLow: number,
  at1: number
): number {
  const e = between0And1(energy)
  if (e === 0.5) return 0
  if (e < 0.35) return at0 + ((atMidLow - at0) * e) / 0.35
  if (e < 0.5) return atMidLow * ((0.5 - e) / 0.15)
  return at1 * ((e - 0.5) / 0.5)
}

/**
 * Vertical stem layering in dB as a function of `energy` (0 dB at 0.5).
 *
 * - Low energy (0–0.35): withdraws heavy drums while keeping chords, sub-bass
 *   and gentle arp warm and present.
 * - Medium energy (0.35–0.65): brings arp and bass forward with rhythmic pulse.
 * - High energy (0.65–1.0): surges drums, lead and brass in full force.
 */
function stemOffsetDb(part: Part, energy: number): number {
  switch (part) {
    case 'drums':
      return curve(energy, -18, -7, 2.5)
    case 'lead':
      return curve(energy, -6, -2.5, 2)
    case 'arp':
      return curve(energy, -3, -1, 1.5)
    case 'bass':
      return curve(energy, -1.5, -0.5, 1)
    case 'chords':
      return curve(energy, 2.5, 1, 0.5)
    case 'effects':
      return 0
  }
}

/**
 * Loudness compensation on the master bus (0 dB at 0.5) so calm/ambient moods
 * remain cohesive with peak combat without clipping at high energy.
 */
function masterCompensationDb(energy: number): number {
  return curve(energy, 2.5, 1, -2)
}

/** What an instrument and its channel have in common, whatever plays. */
type Settings = Pick<
  NonNullable<Rig['parts'][keyof Rig['parts']]>,
  'knobs' | 'channel'
>

/**
 * The mix engineer: the only one who turns knobs while music plays. Moods of 0.5
 * leave everything as the rig has it. Optional `phrasePhase` (0..1 across an
 * 8-bar phrase) adds a subtle arp filter sweep and phrase-end send throw.
 */
export function turnKnobs(
  rig: Rig,
  moods: SoundMoods | undefined,
  phrasePhase?: number
): Rig {
  if (moods === undefined && phrasePhase === undefined) return rig
  const tone = moods === undefined ? 0 : (moods.brightness - 0.5) * TONE_REACH
  const color = moods === undefined ? 0 : (moods.energy - 0.5) * COLOR_REACH
  const space = moods === undefined ? 0 : (moods.space - 0.5) * SEND_REACH
  const masterDelta =
    moods === undefined ? 0 : masterCompensationDb(moods.energy)

  const phase =
    phrasePhase === undefined ? undefined : between0And1(phrasePhase)
  // Smooth 8-bar arp filter sweep: opens gently to +0.10 across bars 1..8 and
  // eases back to 0 right before beat 1 of the next phrase.
  const arpToneLift =
    phase === undefined
      ? 0
      : phase < 0.95
        ? (phase / 0.95) * ARP_PHRASE_SWEEP
        : ((1 - phase) / 0.05) * ARP_PHRASE_SWEEP
  // Final-bar reverb/delay throw on lead and chords.
  const throwSend =
    phase !== undefined && phase >= PHRASE_END_THRESHOLD
      ? PHRASE_END_THROW_DB
      : 0

  const turn = <T extends Settings>(
    part: Part,
    own: T | undefined
  ): T | undefined => {
    if (own === undefined) return undefined
    const { knobs, channel } = own
    const { reverb, delay } = channel.sends
    const levelDelta =
      moods === undefined ? 0 : stemOffsetDb(part, moods.energy)
    const partTone = tone + (part === 'arp' ? arpToneLift : 0)
    const partSend =
      space + (part === 'lead' || part === 'chords' ? throwSend : 0)
    return {
      ...own,
      knobs: {
        ...knobs,
        tone: between0And1(knobs.tone + partTone),
        color: between0And1(knobs.color + color),
      },
      channel: {
        ...channel,
        level:
          levelDelta === 0
            ? channel.level
            : clampDb(channel.level + levelDelta),
        sends: {
          ...(reverb !== undefined && {
            reverb: clampDb(reverb + partSend),
          }),
          ...(delay !== undefined && {
            delay: clampDb(delay + partSend),
          }),
        },
      },
    }
  }
  const { drums, bass, chords, arp, lead, effects } = rig.parts
  return {
    ...rig,
    parts: {
      drums: turn('drums', drums),
      bass: turn('bass', bass),
      chords: turn('chords', chords),
      arp: turn('arp', arp),
      lead: turn('lead', lead),
      effects: turn('effects', effects),
    },
    master: {
      ...rig.master,
      level:
        masterDelta === 0
          ? rig.master.level
          : clampDb(rig.master.level + masterDelta),
    },
  }
}

/** The moods at a step, on the way from one bar to the next. */
export function moodsAt(
  moods: readonly SoundMoods[] | undefined,
  step: number
): SoundMoods | undefined {
  const bar = step / STEPS_PER_BAR
  const from = moods?.[Math.min(Math.floor(bar), moods.length - 1)]
  const to = moods?.[Math.floor(bar) + 1] ?? from
  if (from === undefined || to === undefined) return undefined
  const mix = (mood: keyof SoundMoods) =>
    from[mood] + (to[mood] - from[mood]) * (bar % 1)
  return {
    energy: mix('energy'),
    brightness: mix('brightness'),
    space: mix('space'),
  }
}
