import { type ClipNote, DRUM_NOTES } from '@heygrady/tone-midi'
import type { Pattern } from '../types.js'
import { isDropSection } from './effects.js'
import type { Place } from './findBar.js'

/** How much to duck `arp` velocity while `lead` is actively singing. */
export const ARP_DUCK_AMOUNT = 18
/** Soft `arp` off-16ths below this velocity drop out during active `lead` notes. */
export const ARP_DROP_BELOW = 70

const KICK_NOTE: number = DRUM_NOTES.kick
const POCKET_START = 12
const MIN_DROP_ENERGY = 0.7

/** Whether a fill pattern has any drum hits in the final beat (`steps 12..15`). */
export function fillCoversPocket(fill: Pattern | undefined): boolean {
  const lastBar = fill?.bars.at(-1)
  if (!lastBar) return false
  return Object.values(lastBar).some(
    (row) => row.slice(POCKET_START).replaceAll('.', '').length > 0
  )
}

/**
 * Whether this bar should apply a tight 1-beat pocket drop (`steps 12..15`) right
 * before a high-energy (`energy >= 0.70`) `lift`/`peak` section drop (skipped
 * when a fill covers the pocket).
 */
export function shouldPocketDrop(
  place: Place,
  nextSection: Place | undefined,
  fill: Pattern | undefined,
  preDropRollActive = false
): boolean {
  if (!nextSection) return false
  if (place.bar !== place.section.bars - 1) return false
  if (!isDropSection(nextSection.section, place.section)) return false
  if (nextSection.section.name === place.section.name) return false
  const rawEnergy = nextSection.section.moods?.energy
  const dropEnergy =
    typeof rawEnergy === 'number'
      ? rawEnergy
      : rawEnergy !== undefined
        ? Math.max(rawEnergy.from, rawEnergy.to)
        : 0
  if (dropEnergy < MIN_DROP_ENERGY) return false
  if (preDropRollActive) return true
  return !fillCoversPocket(fill)
}

/**
 * Duck `arp` notes beneath active `lead` phrases (and drop soft off-16th `arp`
 * notes) so the `arp` steps back while the lead sings and blooms in its rests.
 */
export function duckArpUnderLead(
  arpNotes: readonly ClipNote[],
  leadNotes: readonly ClipNote[]
): ClipNote[] {
  if (leadNotes.length === 0 || arpNotes.length === 0) return [...arpNotes]
  const out: ClipNote[] = []
  for (const arp of arpNotes) {
    const covered = leadNotes.some(
      (lead) => arp.step >= lead.step && arp.step < lead.step + lead.length
    )
    if (!covered) {
      out.push(arp)
      continue
    }
    const isOffSixteenth = Math.round(arp.step) % 2 === 1
    if (isOffSixteenth && arp.loudness < ARP_DROP_BELOW) continue
    out.push({
      ...arp,
      loudness: Math.max(1, arp.loudness - ARP_DUCK_AMOUNT),
    })
  }
  return out
}

/**
 * Mute `kick` and `bass` across the final beat (`steps 12..15`) of a bar so
 * beat 1 of the following drop hits harder.
 */
export function applyPocketDrop(
  part: 'drums' | 'bass',
  notes: readonly ClipNote[],
  barStart: number
): ClipNote[] {
  const cutAt = barStart + POCKET_START
  if (part === 'drums') {
    return notes.filter((n) => !(n.note === KICK_NOTE && n.step >= cutAt))
  }
  const kept: ClipNote[] = []
  for (const note of notes) {
    if (note.step >= cutAt) continue
    if (note.step + note.length > cutAt) {
      kept.push({ ...note, length: Math.max(1, cutAt - note.step) })
    } else {
      kept.push(note)
    }
  }
  return kept
}
