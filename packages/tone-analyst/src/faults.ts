import {
  clampMidiNote,
  type Clip,
  DRUM_NOTES,
  DRUM_VOICES,
  midiToNoteName,
  type Part,
  PARTS,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { canPlay, PROFILES } from '@heygrady/tone-rack/profiles'
import { barsOf, type Session, type Tape } from '@heygrady/tone-session'
import type { Measures } from './measure.js'

/** Parts are quieter than this when nobody can hear them, in dBFS. */
const INAUDIBLE = -60
/** The ceiling of the master, in dBFS. */
const CEILING = -1

export const noteName = (note: number) => midiToNoteName(clampMidiNote(note))

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`

/** Everything that the analyst knows about a piece. */
export interface Listening {
  session: Session
  tape: Tape
  mix: Measures
  /** The highest peak of the mix before the ceiling, in dBFS */
  pushed: number
  parts: Partial<Record<Part, Measures>>
}

/** The parts that are meant to be heard. */
export const partsWithNotes = ({ clips }: Session) =>
  PARTS.filter((part) =>
    clips.some((clip) => clip.part === part && clip.notes.length > 0)
  )

/** The errors that are in the file, whatever it sounds like. */
function errorsInNotes(session: Session): string[] {
  const { clips, rig } = session
  const inClip = ({ part, bars, notes }: Clip, index: number) => {
    const name = rig.parts[part]?.profile
    const profile = name && PROFILES[name]
    const end = bars * STEPS_PER_BAR
    return notes.flatMap(({ note, step }, i) => {
      const where = `clips.${index}.notes.${i}`
      const errors: string[] = []
      if (profile && !canPlay(profile, note)) {
        const [low, high] = profile.range
        errors.push(
          profile.kind === 'drums'
            ? `${where}.note is ${note}. ${name} has no such drum. It has ${DRUM_VOICES.map((drum) => `${DRUM_NOTES[drum]} (${drum})`).join(', ')}.`
            : `${where}.note is ${note} (${noteName(note)}). ${name} plays ${low} to ${high} (${noteName(low)} to ${noteName(high)}).`
        )
      }
      if (step >= end) {
        errors.push(
          `${where}.step is ${step}, after the end of its clip. ${plural(bars, 'bar')} ${bars === 1 ? 'has' : 'have'} the steps 0 to ${end - 1}.`
        )
      }
      return errors
    })
  }

  const lengths = PARTS.map((part) => ({ part, bars: barsOf(clips, part) }))
    .filter(({ bars }) => bars > 0)
    .map(({ part, bars }) => `${part} has ${plural(bars, 'bar')}`)
  const sameLength =
    new Set(lengths.map((length) => length.split(' has ')[1])).size <= 1

  return [
    ...clips.flatMap(inClip),
    ...(sameLength
      ? []
      : [`The parts are not of the same length: ${lengths.join(', ')}.`]),
    ...partsWithNotes(session)
      .filter((part) => rig.parts[part] === undefined)
      .map((part) => `${part} has notes, and rig.parts.${part} is missing.`),
    ...Object.entries(rig.parts).flatMap(([part, own]) => {
      const group = own?.channel.group
      return group === undefined || group in rig.groups
        ? []
        : [
            `rig.parts.${part}.channel.group is "${group}", and rig.groups has no such group.`,
          ]
    }),
    ...Object.entries(rig.layers ?? {}).flatMap(([name, layer]) => {
      const errors: string[] = []
      const group = layer.channel.group
      if (group !== undefined && !(group in rig.groups)) {
        errors.push(
          `rig.layers.${name}.channel.group is "${group}", and rig.groups has no such group.`
        )
      }
      if (!PARTS.includes(layer.role)) {
        errors.push(
          `rig.layers.${name}.role is "${layer.role}", which is not a known part.`
        )
      }
      return errors
    }),
  ]
}

/** What is broken in any style of music. */
export function findErrors({
  session,
  tape,
  mix,
  pushed,
  parts,
}: Listening): string[] {
  const errors = errorsInNotes(session)

  for (const part of partsWithNotes(session)) {
    const muted = session.rig.parts[part]?.channel.mute
    const measures = parts[part]
    if (measures && !muted && measures.peak < INAUDIBLE) {
      errors.push(`${part} has notes and cannot be heard.`)
    }
  }
  if (pushed > 0) {
    errors.push(
      `The mix clips. It is ${pushed} dB too loud before the ceiling: turn the master or the channels down.`
    )
  }
  const { left, right } = tape.mix
  const lastMoment = Math.round(tape.sampleRate * 0.1)
  const end = [left, right].some((side) =>
    side.subarray(-lastMoment).some((x) => Math.abs(x) > 10 ** (INAUDIBLE / 20))
  )
  if (end && mix.peak > INAUDIBLE) {
    const seconds = left.length / tape.sampleRate - tape.seconds
    errors.push(
      `Something still sounds ${seconds.toFixed(1)} seconds after the last bar.`
    )
  }
  return errors
}

/** What may be wrong, and may be just right. */
export function findObservations({
  session,
  mix,
  pushed,
}: Listening): string[] {
  const seen: string[] = []

  for (const [index, { part, notes }] of session.clips.entries()) {
    const name = session.rig.parts[part]?.profile
    const profile = name && PROFILES[name]
    if (profile?.kind !== 'synth') continue
    const steps = notes.map(({ step }) => step)
    const twice = [
      ...new Set(steps.filter((step, i) => steps.indexOf(step) !== i)),
    ]
    if (twice.length > 0 && (profile.voices ?? 1) === 1) {
      seen.push(
        `clips.${index} (${part}) starts more than one note on step ${twice.join(', ')}. ${name} plays one note at a time: only the last of them is heard.`
      )
    }
  }
  for (const part of partsWithNotes(session)) {
    if (session.rig.parts[part]?.channel.mute) seen.push(`${part} is muted.`)
  }
  if (pushed > CEILING && pushed <= 0) {
    seen.push(
      `The loudest peaks are ${(pushed - CEILING).toFixed(1)} dB over the ceiling, which rounds them off.`
    )
  }
  if (Math.abs(mix.lean) > 3) {
    seen.push(
      `The mix leans to the ${mix.lean > 0 ? 'right' : 'left'}, by ${Math.abs(mix.lean)} dB.`
    )
  }
  return seen
}
