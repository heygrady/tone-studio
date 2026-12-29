import { type ClipNote, DRUM_NOTES } from '@heygrady/tone-midi'
import { RANGES } from '../ranges.js'
import { duckArpUnderLead } from './breathe.js'

const KICK_NOTE: number = DRUM_NOTES.kick
/** Keep interlocked chord tones strictly above the active bass ceiling (`G3` = 55). */
const CHORD_MIN_INTERLOCK_PITCH = RANGES.bass.high + 1
/** Boost applied to bass notes attacking in lockstep with a kick drum. */
export const KICK_BASS_BOOST = 8
/** Minimum semitone clearance kept between active lead notes and chord notes. */
export const MELODY_CHORD_CLEARANCE = 2

/**
 * Melody-aware chord voicing: whenever `lead` is active at a chord note's step,
 * transpose any chord note sitting within 2 semitones of (or above) the active
 * lead pitch down by octaves (clamped above `RANGES.bass.high` so chords never
 * muddy the bass register) so the chords frame the melody from underneath.
 */
export function interlockChordsUnderLead(
  chordNotes: readonly ClipNote[],
  leadNotes: readonly ClipNote[]
): ClipNote[] {
  if (leadNotes.length === 0 || chordNotes.length === 0) return [...chordNotes]
  return chordNotes.map((chord) => {
    let lowestLead = Infinity
    for (const lead of leadNotes) {
      if (chord.step >= lead.step && chord.step < lead.step + lead.length) {
        if (lead.note < lowestLead) lowestLead = lead.note
      }
    }
    if (lowestLead === Infinity) return chord
    let pitch = chord.note
    while (
      pitch >= lowestLead - MELODY_CHORD_CLEARANCE &&
      pitch - 12 >= CHORD_MIN_INTERLOCK_PITCH
    ) {
      pitch -= 12
    }
    const stillCrowded = pitch >= lowestLead - MELODY_CHORD_CLEARANCE
    const loudness = stillCrowded
      ? Math.max(1, Math.round(chord.loudness * 0.72))
      : chord.loudness
    if (pitch === chord.note && loudness === chord.loudness) return chord
    return { ...chord, note: pitch, loudness }
  })
}

/**
 * Lead-arp hocket (flowing rhythmic counterpoint): keeps the arpeggio's
 * hypnotic pulse intact by only dropping arp onsets that rub within `<= 2`
 * semitones of a simultaneous lead onset, and gently ducking arp loudness
 * (`* 0.72`, floored at `36`) when within `<= 7` semitones of an active lead.
 */
export function hocketArpAroundLead(
  arpNotes: readonly ClipNote[],
  leadNotes: readonly ClipNote[]
): ClipNote[] {
  if (leadNotes.length === 0 || arpNotes.length === 0) return [...arpNotes]
  const out: ClipNote[] = []
  for (const arp of arpNotes) {
    let minOnsetDist = Infinity
    let minActiveDist = Infinity
    for (const lead of leadNotes) {
      if (arp.step >= lead.step && arp.step < lead.step + lead.length) {
        const dist = Math.abs(arp.note - lead.note)
        if (dist < minActiveDist) minActiveDist = dist
        if (arp.step === lead.step && dist < minOnsetDist) minOnsetDist = dist
      }
    }
    if (minOnsetDist <= 2) continue
    if (minActiveDist <= 7) {
      const loudness = Math.max(36, Math.round(arp.loudness * 0.72))
      out.push(loudness === arp.loudness ? arp : { ...arp, loudness })
    } else {
      out.push(arp)
    }
  }
  return out
}

/**
 * Single coordinated lead-arp pass preventing double-ducking when both
 * `interlock` and `breathe` are enabled:
 * - When `interlock` is on: drops `<= 2` st simultaneous onset rubs, ducks
 *   `<= 7` st proximity by `* 0.72` (floored at `36`), and if `breathe` is
 *   also on, gently softens only far (`> 7` st) covered notes by `-8` without
 *   stacking a second cut or deleting already-ducked off-16ths.
 * - When only `breathe` is on: delegates to `duckArpUnderLead`.
 */
export function coordinateArpWithLead(
  arpNotes: readonly ClipNote[],
  leadNotes: readonly ClipNote[],
  options: { readonly interlock: boolean; readonly breathe: boolean }
): ClipNote[] {
  if (leadNotes.length === 0 || arpNotes.length === 0) return [...arpNotes]
  if (!options.interlock) {
    return options.breathe
      ? duckArpUnderLead(arpNotes, leadNotes)
      : [...arpNotes]
  }
  const out: ClipNote[] = []
  for (const arp of arpNotes) {
    let minOnsetDist = Infinity
    let minActiveDist = Infinity
    for (const lead of leadNotes) {
      if (arp.step >= lead.step && arp.step < lead.step + lead.length) {
        const dist = Math.abs(arp.note - lead.note)
        if (dist < minActiveDist) minActiveDist = dist
        if (arp.step === lead.step && dist < minOnsetDist) minOnsetDist = dist
      }
    }
    if (minOnsetDist <= 2) continue
    if (minActiveDist <= 7) {
      const loudness = Math.max(36, Math.round(arp.loudness * 0.72))
      out.push(loudness === arp.loudness ? arp : { ...arp, loudness })
    } else if (options.breathe && minActiveDist < Infinity) {
      const loudness = Math.max(36, arp.loudness - 8)
      out.push(loudness === arp.loudness ? arp : { ...arp, loudness })
    } else {
      out.push(arp)
    }
  }
  return out
}

/**
 * Kick-locked bass: boost bass velocity (`+8`) when attacking in unison with a
 * kick drum, and trim held bass tails that overlap into an upcoming kick hit so
 * the kick transient lands with crisp low-end clarity.
 */
export function lockBassToKick(
  bassNotes: readonly ClipNote[],
  drumNotes: readonly ClipNote[]
): ClipNote[] {
  if (drumNotes.length === 0 || bassNotes.length === 0) return [...bassNotes]
  const kickSteps = drumNotes
    .filter((d) => d.note === KICK_NOTE)
    .map((d) => d.step)
    .toSorted((a, b) => a - b)
  if (kickSteps.length === 0) return [...bassNotes]
  const kickSet = new Set(kickSteps)

  return bassNotes.map((bass) => {
    const nextKick = kickSteps.find(
      (k) => k > bass.step && k < bass.step + bass.length
    )
    const length =
      nextKick !== undefined ? Math.max(1, nextKick - bass.step) : bass.length
    const loudness = kickSet.has(bass.step)
      ? Math.min(127, bass.loudness + KICK_BASS_BOOST)
      : bass.loudness
    if (length === bass.length && loudness === bass.loudness) return bass
    return { ...bass, length, loudness }
  })
}
