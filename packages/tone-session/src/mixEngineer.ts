import { type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Rig, SoundMoods } from './session.js'

/** How far `brightness` moves the knob `tone`, from one end to the other. */
const TONE_REACH = 0.4
/** How far `energy` moves the knob `color`. */
const COLOR_REACH = 0.2
/** How far `space` moves what goes to the reverb and the delay, in dB. */
const SEND_REACH = 10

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
  return curve(energy, 3.5, 1.5, -1.5)
}

/** What an instrument and its channel have in common, whatever plays. */
type Settings = Pick<
  NonNullable<Rig['parts'][keyof Rig['parts']]>,
  'knobs' | 'channel'
>

/**
 * The mix engineer: the only one who turns knobs while music plays. Moods of 0.5
 * leave everything as the rig has it.
 */
export function turnKnobs(rig: Rig, moods: SoundMoods | undefined): Rig {
  if (moods === undefined) return rig
  const tone = (moods.brightness - 0.5) * TONE_REACH
  const color = (moods.energy - 0.5) * COLOR_REACH
  const space = (moods.space - 0.5) * SEND_REACH
  const masterDelta = masterCompensationDb(moods.energy)

  const turn = <T extends Settings>(
    part: Part,
    own: T | undefined
  ): T | undefined => {
    if (own === undefined) return undefined
    const { knobs, channel } = own
    const { reverb, delay } = channel.sends
    const levelDelta = stemOffsetDb(part, moods.energy)
    return {
      ...own,
      knobs: {
        ...knobs,
        tone: between0And1(knobs.tone + tone),
        color: between0And1(knobs.color + color),
      },
      channel: {
        ...channel,
        level:
          levelDelta === 0
            ? channel.level
            : clampDb(channel.level + levelDelta),
        sends: {
          ...(reverb !== undefined && { reverb: clampDb(reverb + space) }),
          ...(delay !== undefined && { delay: clampDb(delay + space) }),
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
