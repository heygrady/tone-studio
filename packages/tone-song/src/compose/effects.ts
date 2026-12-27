import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Place } from './findBar.js'

/** MIDI note numbers matching the `riser-fx` instrument profile. */
export const EFFECT_NOTES = {
  /** 2-bar filtered white-noise riser sweep leading into a drop. */
  riser: 60,
  /** 1-bar reverse-cymbal swell leading into a breakdown. */
  swell: 62,
  /** Deep cinematic sub-boom impact on the downbeat of a drop. */
  impact: 48,
} as const

const DROP_SECTIONS = new Set([
  'peak',
  'lift',
  'overdrive',
  'siege',
  'surge',
  'triumph',
  'overpass',
  'neon-peak',
  'flyover',
  'meridian',
  'chorus-a',
  'chorus-b',
  'drive',
  'cruise',
])

/** Whether a section name is treated as a major drop target. */
export function isDropSection(name: string): boolean {
  return DROP_SECTIONS.has(name)
}

const BREAK_SECTIONS = new Set([
  'breakdown',
  'rest',
  'tunnel',
  'breather',
  'void',
  'vista',
  'midnight-stop',
  'rain-glass',
  'streetlight',
  'coasting',
  'dark-mile',
  'quiet-curve',
  'drop-break',
  'drift-b',
])

/**
 * Emit automated riser, reverse-swell, and drop-impact `effects` notes for a
 * single bar (returned in section-local 16th-note steps).
 */
export function composeEffects(
  place: Place,
  nextSection: Place | undefined
): ClipNote[] {
  const notes: ClipNote[] = []
  const barStart = place.bar * STEPS_PER_BAR
  const barsLeft = place.section.bars - place.bar

  // Sub-boom drop impact on bar 1 beat 1 of peak/lift sections.
  if (place.bar === 0 && DROP_SECTIONS.has(place.section.name)) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR,
      note: EFFECT_NOTES.impact,
      loudness: 112,
    })
  }

  // 2-bar white-noise riser on the final 2 bars before a drop section.
  if (
    nextSection &&
    DROP_SECTIONS.has(nextSection.section.name) &&
    nextSection.section.name !== place.section.name &&
    barsLeft === 2
  ) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR * 2,
      note: EFFECT_NOTES.riser,
      loudness: 96,
    })
  }

  // 1-bar reverse-cymbal swell on the final bar before a breakdown section.
  if (
    nextSection &&
    BREAK_SECTIONS.has(nextSection.section.name) &&
    nextSection.section.name !== place.section.name &&
    barsLeft === 1
  ) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR,
      note: EFFECT_NOTES.swell,
      loudness: 90,
    })
  }

  return notes
}
