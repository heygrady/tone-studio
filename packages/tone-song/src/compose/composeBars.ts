import {
  type Clip,
  type ClipNote,
  DRUM_NOTES,
  type Part,
  PARTS,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { effectiveSectionKey } from '../harmony/key.js'
import { findPattern } from '../makeLibrary.js'
import { RANGES } from '../ranges.js'
import {
  type BarRange,
  isPeakRole,
  type Library,
  type Moods,
  type Pattern,
  type PatternPart,
} from '../types.js'
import { applyPocketDrop, shouldPocketDrop } from './breathe.js'
import { applyChordVoiceWeighting, composeChords } from './composeChords.js'
import {
  addFill,
  buildPreDropRoll,
  composeDrums,
  land,
} from './composeDrums.js'
import { applyArpArticulation, composeTune } from './composeTune.js'
import { composeEffects } from './effects.js'
import {
  coordinateArpWithLead,
  interlockChordsUnderLead,
  lockBassToKick,
} from './interlock.js'
import { barsOf, findPass } from './phrases.js'
import type { PhrasePlan, Planner } from './planPhrases.js'
import { makeDice } from './random.js'
import { findChange } from './varies.js'

/** The pattern that a part plays in a phrase. */
function usePattern(
  part: PatternPart,
  { picks, place }: PhrasePlan,
  library: Library
): Pattern | undefined {
  const name = picks[part]?.name
  if (name === undefined) return
  const pattern = findPattern(library, name, place.sheet)
  if (pattern?.part === part) return pattern
  throw new Error(
    `Section "${place.section.name}": there is no pattern "${name}" for ${part} in the library`
  )
}

/** The notes of a part in a bar and around it, in steps of the section. */
function composePart(
  part: Part,
  bar: number,
  plan: PhrasePlan,
  planner: Planner,
  library: Library,
  varies: boolean,
  effects: boolean,
  deferChordWeighting = false
): ClipNote[] {
  const { place, bars: phrase, picks } = plan
  if (part === 'effects') {
    if (!effects) return []
    const absBar = place.start + bar
    return composeEffects(
      { ...place, bar },
      planner.nextSection(place),
      planner.transitionAt(absBar)
    )
  }
  const { section, sheet, seed, round } = place
  const spans = planner.voice(plan)

  const playLayer = (): ClipNote[] => {
    const layer = section.layers[part]
    const pattern = usePattern(part, plan, library)
    if (!layer || !pattern) return []
    const heard = barsOf(section, layer)
    if (bar < heard.from || bar >= heard.to) return []
    const wasPlayed = picks[part]?.wasPlayed ?? false
    const { length } = pattern.bars
    const pass = findPass(phrase, length, heard, wasPlayed, bar)
    const change = varies
      ? findChange(part, pass, section, makeDice(seed, section.name, round))
      : undefined
    if (part === 'drums')
      return composeDrums(pattern, pass, section, change, effects)
    return part === 'chords'
      ? composeChords(
          pattern,
          pass,
          section,
          heard,
          spans,
          change,
          effects && !deferChordWeighting
        )
      : composeTune(
          part,
          pattern,
          pass,
          section,
          heard,
          spans,
          effectiveSectionKey(sheet, section),
          change,
          effects
        )
  }

  const notes = playLayer()
  if (part !== 'drums') return notes
  const fill = usePattern('fill', plan, library)
  const drumsLayer = section.layers.drums
  const inDrumBreath =
    drumsLayer !== undefined && bar >= barsOf(section, drumsLayer).to
  // For `build` sections on their final bar, fire a rising pre-drop snare/tom roll
  // when explicitly requested (`section.preDropRoll`) or when no fill covers a
  // non-breathing build. Intentional `drumBreathBars` silence is respected unless
  // `preDropRoll: true` opts into a roll.
  if (
    effects &&
    section.role === 'build' &&
    bar === section.bars - 1 &&
    (section.preDropRoll === true || (!inDrumBreath && !fill))
  ) {
    return buildPreDropRoll(bar)
  }
  if (effects && section.role === 'build' && inDrumBreath) return notes
  const withFill =
    fill && bar >= phrase.to - fill.bars.length
      ? addFill(notes, fill, phrase, section, effects)
      : notes
  return withFill
}

/** The hit that a fill in the bar before (or a fresh peak/chorus entry) leads to, in steps of the section. */
function findLanding(
  bar: number,
  { place }: PhrasePlan,
  planner: Planner,
  library: Library,
  guaranteePeakCrash = false
): ClipNote | undefined {
  const before = planner.findPlan(bar - 1)
  if (before && bar === before.place.start + before.bars.to) {
    const lands = usePattern('fill', before, library)?.lands
    if (lands) return land(lands, place.section, bar - place.start)
  }
  // Guarantee a crash/ride landing on bar 1 of peak/solo/reprise or final-chorus-lift sections.
  if (
    guaranteePeakCrash &&
    bar === place.start &&
    (isPeakRole(place.section.role) ||
      place.section.moment === 'final-chorus-lift')
  ) {
    const voice =
      place.sheet.style === 'dreamwave' ||
      place.sheet.style === 'ambient' ||
      place.sheet.style === 'space-prog'
        ? 'ride'
        : 'crash'
    return land(voice, place.section, 0)
  }
  return undefined
}

/**
 * Write the notes of some bars. Everything that has to be remembered from one call to
 * the next is in the planner.
 *
 * @param varies - Whether repeats may change. If not, the seed still picks the patterns
 * @param moods - What the game wants, for all phrases that nobody has asked for yet
 */
const KICK_NOTE: number = DRUM_NOTES.kick
const OPEN_HAT_NOTE: number = DRUM_NOTES.open

/**
 * When the chord root changes at the next barline, insert a quiet passing/5th
 * approach pickup at step 14 (clamped to `RANGES.bass`).
 */
export function addBassApproachNote(
  notes: readonly ClipNote[],
  barStart: number,
  currentRootPc: number,
  nextRootPc: number
): ClipNote[] {
  if (notes.length === 0 || currentRootPc === nextRootPc) return [...notes]
  const approachStep = barStart + 14
  const barEnd = barStart + STEPS_PER_BAR
  if (notes.some((n) => n.step >= approachStep && n.step < barEnd)) {
    return [...notes]
  }
  const anchor = notes.at(-1)
  if (!anchor) return [...notes]
  const fifthPc = (nextRootPc + 7) % 12
  const baseOct = Math.floor(anchor.note / 12) * 12
  let approachPitch = baseOct + fifthPc
  if (approachPitch > RANGES.bass.high) approachPitch -= 12
  if (approachPitch < RANGES.bass.low) approachPitch += 12
  const trimmed: ClipNote[] = notes.map((n) =>
    n.step + n.length > approachStep
      ? { ...n, length: Math.max(1, approachStep - n.step) }
      : n
  )
  trimmed.push({
    step: approachStep,
    length: 2,
    note: approachPitch,
    loudness: Math.max(36, Math.round(anchor.loudness * 0.72)),
    legato: true,
  })
  return trimmed
}

export function composeBars(
  planner: Planner,
  library: Library,
  { from, to }: BarRange,
  varies: boolean,
  moods?: Partial<Moods>,
  effects = false,
  breathe = false,
  interlock = false
): Clip[] {
  const needLeadEarly = breathe || interlock
  const notes = new Map<Part, ClipNote[]>()
  for (let bar = from; bar < to; bar++) {
    const plan = planner.findPlan(bar, from, moods)
    if (!plan) continue
    const inSection = bar - plan.place.start
    const barStart = inSection * STEPS_PER_BAR
    const tx = planner.transitionAt(bar)
    const txStyle = tx.style ?? 'riser-drop'
    const isPreSwitch =
      tx.barsToNext !== undefined && tx.barsToNext >= 1 && tx.barsToNext <= 2
    const landing = findLanding(bar, plan, planner, library, effects)
    const fill =
      breathe || effects ? usePattern('fill', plan, library) : undefined
    const drumsLayer = plan.place.section.layers.drums
    const drumsHeard = drumsLayer
      ? barsOf(plan.place.section, drumsLayer)
      : undefined
    const hasDrumBreath =
      drumsHeard !== undefined && drumsHeard.to < plan.place.section.bars
    const preDropRollActive =
      effects &&
      plan.place.section.role === 'build' &&
      inSection === plan.place.section.bars - 1 &&
      (plan.place.section.preDropRoll === true || (!hasDrumBreath && !fill))
    const pocketDrop =
      breathe &&
      shouldPocketDrop(
        { ...plan.place, bar: inSection },
        planner.nextSection(plan.place),
        fill,
        preDropRollActive
      )
    const leadAll = needLeadEarly
      ? composePart('lead', inSection, plan, planner, library, varies, effects)
      : []
    const leadInBar = leadAll.filter(
      ({ step }) => step >= barStart && step < barStart + STEPS_PER_BAR
    )
    // Cross-bar lead context includes ties overlapping from the previous bar
    // (including across phrase boundaries) so interlock & breathe see pickups.
    const leadContext = needLeadEarly
      ? (() => {
          const ctx = leadAll.filter(
            ({ step, length }) =>
              step + length > barStart && step < barStart + STEPS_PER_BAR
          )
          if (bar > 0) {
            const prevPlan = planner.findPlan(bar - 1, from, moods)
            if (prevPlan && prevPlan !== plan) {
              const prevInSection = bar - 1 - prevPlan.place.start
              const prevBarEnd = (prevInSection + 1) * STEPS_PER_BAR
              const prevLead = composePart(
                'lead',
                prevInSection,
                prevPlan,
                planner,
                library,
                varies,
                effects
              )
              for (const n of prevLead) {
                if (n.step + n.length > prevBarEnd) {
                  ctx.push({
                    ...n,
                    step: barStart - (prevBarEnd - n.step),
                  })
                }
              }
            }
          }
          return ctx
        })()
      : []

    const drumsAll = interlock
      ? composePart('drums', inSection, plan, planner, library, varies, effects)
      : []
    const drumsInBar = interlock
      ? (() => {
          const d = drumsAll.filter(
            ({ step }) => step >= barStart && step < barStart + STEPS_PER_BAR
          )
          if (landing) {
            const same = d.findIndex(
              ({ step, note }) => step === barStart && note === landing.note
            )
            d.splice(same === -1 ? 0 : same, same === -1 ? 0 : 1, landing)
          }
          return d
        })()
      : []
    // Cross-bar drums context includes next-bar beat-1 kicks so `lockBassToKick`
    // trims held bass tails and approach notes cleanly before the downbeat kick.
    const drumsContext = interlock
      ? (() => {
          const nextBarStart = barStart + STEPS_PER_BAR
          const ctx = [...drumsInBar]
          const nextInSame = drumsAll.filter(
            (n) => n.note === KICK_NOTE && n.step === nextBarStart
          )
          if (nextInSame.length > 0) {
            ctx.push(...nextInSame)
          } else {
            const nextPlan = planner.findPlan(bar + 1, from, moods)
            if (nextPlan) {
              const nextInSection = bar + 1 - nextPlan.place.start
              const nextSecBarStart = nextInSection * STEPS_PER_BAR
              const nextDrums = composePart(
                'drums',
                nextInSection,
                nextPlan,
                planner,
                library,
                varies,
                effects
              )
              for (const n of nextDrums) {
                if (n.note === KICK_NOTE && n.step === nextSecBarStart) {
                  ctx.push({ ...n, step: nextBarStart })
                }
              }
            }
          }
          return ctx
        })()
      : []

    for (const part of PARTS) {
      let inBar =
        needLeadEarly && part === 'lead'
          ? [...leadInBar]
          : interlock && part === 'drums'
            ? [...drumsInBar]
            : composePart(
                part,
                inSection,
                plan,
                planner,
                library,
                varies,
                effects,
                interlock
              ).filter(
                ({ step }) =>
                  step >= barStart && step < barStart + STEPS_PER_BAR
              )
      if (interlock && part === 'chords') {
        inBar = interlockChordsUnderLead(inBar, leadContext)
        if (effects) {
          inBar = applyChordVoiceWeighting(inBar)
        }
      }
      if ((interlock || breathe) && part === 'arp') {
        inBar = coordinateArpWithLead(inBar, leadContext, {
          interlock,
          breathe,
        })
        if (effects) {
          inBar = applyArpArticulation(inBar)
        }
      }
      // Run bass approach pickup BEFORE kick-locking so approach notes never
      // bleed into next-bar beat-1 kicks.
      if (effects && part === 'bass' && !pocketDrop) {
        const spans = planner.voice(plan)
        const currSpan = spans.find(
          (s) => s.from <= barStart && s.to > barStart
        )
        const nextSpan = spans.find(
          (s) =>
            s.from <= barStart + STEPS_PER_BAR &&
            s.to > barStart + STEPS_PER_BAR
        )
        if (
          currSpan &&
          nextSpan &&
          currSpan.chord.root !== nextSpan.chord.root
        ) {
          inBar = addBassApproachNote(
            inBar,
            barStart,
            currSpan.chord.root,
            nextSpan.chord.root
          )
        }
      }
      if (interlock && part === 'bass') {
        inBar = lockBassToKick(inBar, drumsContext)
      }
      if (pocketDrop && (part === 'drums' || part === 'bass')) {
        inBar = applyPocketDrop(part, inBar, barStart)
      }
      // Declarative `stop-time` moment: cleanly mute beats 3–4 (steps 8..15) across
      // drums/bass/chords/arp on the final bar so the band drops out dramatically
      // for 2 beats right before the chorus slams back in.
      if (
        plan.place.section.moment === 'stop-time' &&
        inSection === plan.place.section.bars - 1 &&
        (part === 'drums' ||
          part === 'bass' ||
          part === 'chords' ||
          part === 'arp')
      ) {
        const cutoff = barStart + 8
        inBar = inBar
          .filter((n) => n.step < cutoff)
          .map((n) =>
            n.step + n.length > cutoff
              ? { ...n, length: Math.max(1, cutoff - n.step) }
              : n
          )
      }
      // Declarative `final-chorus-lift` moment: octave-up lead (clamped inside
      // RANGES.lead), chord/lead velocity boost, and energetic offbeat open-hat drive.
      if (effects && plan.place.section.moment === 'final-chorus-lift') {
        if (part === 'lead') {
          inBar = inBar.map((n) => ({
            ...n,
            note: n.note + 12 <= RANGES.lead.high ? n.note + 12 : n.note,
            loudness: Math.min(127, n.loudness + 10),
          }))
        } else if (part === 'chords') {
          inBar = inBar.map((n) => ({
            ...n,
            loudness: Math.min(127, n.loudness + 8),
          }))
        } else if (part === 'arp') {
          inBar = inBar.map((n) => ({
            ...n,
            loudness: Math.min(127, n.loudness + 4),
          }))
        } else if (part === 'drums') {
          inBar = inBar.map((n) => ({
            ...n,
            loudness: Math.min(127, n.loudness + 4),
          }))
          const offbeats = [2, 6, 10, 14] as const
          for (const offset of offbeats) {
            const step = barStart + offset
            if (
              !inBar.some((n) => n.step === step && n.note === OPEN_HAT_NOTE)
            ) {
              inBar.push({
                step,
                length: 2,
                note: OPEN_HAT_NOTE,
                loudness: 78,
              })
            }
          }
        }
      }
      if (isPreSwitch) {
        if (txStyle === 'bass-swap') {
          if (part === 'bass') inBar = []
          else if (part === 'drums') {
            inBar = inBar.filter((n) => n.note !== KICK_NOTE)
          }
        } else if (txStyle === 'filter-wash' && part === 'lead') {
          inBar = []
        } else if (
          txStyle === 'ambient-bridge' &&
          (part === 'drums' || part === 'lead')
        ) {
          inBar = []
        }
      }
      if (part === 'drums' && landing && !interlock) {
        const same = inBar.findIndex(
          ({ step, note }) => step === barStart && note === landing.note
        )
        inBar.splice(same === -1 ? 0 : same, same === -1 ? 0 : 1, landing)
      }
      inBar.sort((a, b) => a.step - b.step || a.note - b.note)

      const all = notes.get(part) ?? []
      for (const note of inBar) {
        const step = note.step - barStart + (bar - from) * STEPS_PER_BAR
        all.push({ ...note, step })
      }
      notes.set(part, all)
    }
  }

  return PARTS.flatMap((part) => {
    const played = notes.get(part) ?? []
    return played.length > 0 ? [{ part, bars: to - from, notes: played }] : []
  })
}
