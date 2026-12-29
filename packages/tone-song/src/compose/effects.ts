import { type ClipNote, STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Section } from '../types.js'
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

/** Minimum energy shift between sections to trigger drop/break FX without an explicit `role`. */
const ENERGY_DELTA_THRESHOLD = 0.18

function avgEnergy(section: Section): number {
  const { energy } = section.moods
  return typeof energy === 'number' ? energy : (energy.from + energy.to) / 2
}

/** Whether a section is a drop target (driven by semantic `role`, energy jump, or drum entry). */
export function isDropSection(
  target: string | Section,
  from?: Section
): boolean {
  if (typeof target === 'string') return target === 'peak'
  if (target.role !== undefined) return target.role === 'peak'
  if (from) {
    if (avgEnergy(target) - avgEnergy(from) >= ENERGY_DELTA_THRESHOLD) {
      return true
    }
    if (!from.layers.drums && target.layers.drums !== undefined) return true
    if (avgEnergy(target) >= 0.7 && avgEnergy(from) < 0.7) return true
    return false
  }
  return avgEnergy(target) >= 0.75
}

/** Whether a section is a breakdown target (driven by semantic `role`, energy dip, or drum dropout). */
export function isBreakSection(
  target: string | Section,
  from?: Section
): boolean {
  if (typeof target === 'string') return target === 'breakdown'
  if (target.role !== undefined) return target.role === 'breakdown'
  if (from && avgEnergy(from) - avgEnergy(target) >= ENERGY_DELTA_THRESHOLD) {
    return true
  }
  if (from && from.layers.drums !== undefined && !target.layers.drums) {
    return true
  }
  return false
}

/** Available DJ-style transitions executed across the final 2 bars before a dynamic switch. */
export const DJ_TRANSITION_STYLES = [
  'riser-drop',
  'bass-swap',
  'filter-wash',
  'ambient-bridge',
] as const

export type DjTransitionStyle = (typeof DJ_TRANSITION_STYLES)[number]

export interface TransitionEffectInfo {
  /** Bars remaining until a dynamic `transitionTo` / `setSheets` switch bar. */
  barsToNext?: number
  /** Whether the current bar is the entry bar (bar 0) of a dynamic transition. */
  isEntry?: boolean
  /** DJ transition style active for the upcoming or just-entered switch. */
  style?: DjTransitionStyle
}

/**
 * Emit automated riser, reverse-swell, and drop-impact `effects` notes for a
 * single bar (returned in section-local 16th-note steps).
 */
export function composeEffects(
  place: Place,
  nextSection: Place | undefined,
  transition?: TransitionEffectInfo
): ClipNote[] {
  const notes: ClipNote[] = []
  const barStart = place.bar * STEPS_PER_BAR
  const barsLeft = place.section.bars - place.bar
  const txStyle: DjTransitionStyle = transition?.style ?? 'riser-drop'

  // Sub-boom drop impact on bar 1 beat 1 of peak/drop sections (never solo or coda)
  // or dynamic transition entries.
  const entryImpact =
    transition?.isEntry === true &&
    (txStyle === 'riser-drop' || txStyle === 'bass-swap')
  const isDropEntry =
    (place.bar === 0 && isDropSection(place.section)) || entryImpact
  if (isDropEntry) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR,
      note: EFFECT_NOTES.impact,
      loudness: 112,
    })
  }

  // 2-bar white-noise riser leading into a drop (`peak`) section OR a `riser-drop` transition.
  const riserForTransition =
    transition?.barsToNext === 2 && txStyle === 'riser-drop'
  const riserForSection =
    nextSection !== undefined &&
    isDropSection(nextSection.section, place.section) &&
    nextSection.section.name !== place.section.name &&
    barsLeft === 2
  if (riserForTransition || riserForSection) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR * 2,
      note: EFFECT_NOTES.riser,
      loudness: 96,
    })
  }

  // 1-bar reverse-cymbal swell before a breakdown, out of an overture/breakdown
  // into a groove/reprise, out of a bridge into peak/reprise, or on a `filter-wash` transition.
  const swellForTransition =
    transition?.barsToNext === 1 && txStyle === 'filter-wash'
  const nextRole = nextSection?.section.role
  const curRole = place.section.role
  const softBridgeSwell =
    nextSection !== undefined &&
    nextSection.section.name !== place.section.name &&
    barsLeft === 1 &&
    (((curRole === 'overture' || curRole === 'breakdown') &&
      (nextRole === 'verse' ||
        nextRole === 'vamp' ||
        nextRole === 'reprise')) ||
      (curRole === 'bridge' && (nextRole === 'peak' || nextRole === 'reprise')))
  const swellForSection =
    !riserForTransition &&
    nextSection !== undefined &&
    nextSection.section.name !== place.section.name &&
    barsLeft === 1 &&
    (isBreakSection(nextSection.section, place.section) || softBridgeSwell)
  if (swellForTransition || swellForSection) {
    notes.push({
      step: barStart,
      length: STEPS_PER_BAR,
      note: EFFECT_NOTES.swell,
      loudness: swellForTransition ? 92 : softBridgeSwell ? 82 : 90,
    })
  }

  return notes
}
