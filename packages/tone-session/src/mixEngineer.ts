import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Rig, SoundMoods } from './session.js'

/** How far `brightness` moves the knob `tone`, from one end to the other. */
const TONE_REACH = 0.4
/** How far `energy` moves the knob `color`. */
const COLOR_REACH = 0.2
/** How far `space` moves what goes to the reverb and the delay, in dB. */
const SEND_REACH = 10

const between0And1 = (value: number) => Math.min(1, Math.max(0, value))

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

  const turn = <T extends Settings>(own: T | undefined): T | undefined => {
    if (own === undefined) return undefined
    const { knobs, channel } = own
    const { reverb, delay } = channel.sends
    return {
      ...own,
      knobs: {
        ...knobs,
        tone: between0And1(knobs.tone + tone),
        color: between0And1(knobs.color + color),
      },
      channel: {
        ...channel,
        sends: {
          ...(reverb !== undefined && { reverb: reverb + space }),
          ...(delay !== undefined && { delay: delay + space }),
        },
      },
    }
  }
  const { drums, bass, chords, arp, lead, effects } = rig.parts
  return {
    ...rig,
    parts: {
      drums: turn(drums),
      bass: turn(bass),
      chords: turn(chords),
      arp: turn(arp),
      lead: turn(lead),
      effects: turn(effects),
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
