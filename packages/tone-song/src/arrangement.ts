import type { Rng } from '@heygrady/tone-math'
import { makeDiscoSection } from './discoForms.js'
import {
  type FormBlueprint,
  type FormName,
  FORMS,
  type FormSectionSpec,
  pickFormForStyle,
} from './forms.js'
import { makeProgSection } from './progForms.js'
import type { StyleName } from './reinterpretSheet.js'
import {
  type ArrangementCueSheet,
  sectionRoleCategory,
  type SongSheet,
} from './types.js'

export interface BuildArrangementOptions {
  /** Override phrase length (`4` or `8` bars). Defaults to `4` for `<= 32` bars (non-spacious), else `8`. */
  readonly phrase?: 4 | 8
  /** Optional explicit macro-form blueprint to scale to `targetBars`. */
  readonly form?: FormName
}

/**
 * Derive Ableton/Rekordbox-style `ArrangementCueSheet` markers from any `SongSheet`.
 * Uses `sectionRoleCategory` so `overture`, `vamp`, `solo`, `reprise`, and `coda`
 * resolve cue-in, drop, mix-out, and loop markers accurately.
 */
export function deriveCueSheet(
  sheet: Pick<SongSheet, 'phrase' | 'loop' | 'sections'>
): ArrangementCueSheet {
  const phraseBars = Math.max(1, sheet.phrase)
  let cursor = 0
  let introEndBar = 0
  let dropBar: number | undefined
  let firstPeakCategoryBar: number | undefined
  let firstGrooveBar: number | undefined
  let outroStartBar: number | undefined
  let loopStartBar: number | undefined
  let seenNonOpening = false

  for (const section of sheet.sections) {
    if (sheet.loop !== undefined && section.name === sheet.loop) {
      loopStartBar = cursor
    }
    const category =
      section.role !== undefined ? sectionRoleCategory(section.role) : undefined
    if (!seenNonOpening && category === 'opening') {
      introEndBar = cursor + section.bars
    } else {
      seenNonOpening = true
    }
    if (dropBar === undefined && section.role === 'peak') {
      dropBar = cursor
    }
    if (firstPeakCategoryBar === undefined && category === 'peak') {
      firstPeakCategoryBar = cursor
    }
    if (firstGrooveBar === undefined && category === 'groove') {
      firstGrooveBar = cursor
    }
    if (category === 'closing') {
      outroStartBar = cursor
    }
    cursor += section.bars
  }

  const totalBars = cursor
  const resolvedDrop =
    dropBar ?? firstPeakCategoryBar ?? firstGrooveBar ?? introEndBar
  const mixOutStartBar =
    outroStartBar !== undefined
      ? outroStartBar
      : Math.max(introEndBar, Math.max(0, totalBars - phraseBars))

  return {
    totalBars,
    phraseBars,
    introEndBar,
    dropBar: resolvedDrop,
    mixOutStartBar,
    mixOutEndBar: totalBars,
    ...(loopStartBar !== undefined
      ? { loopRange: { from: loopStartBar, to: totalBars } }
      : {}),
  }
}

function totalBarsOf(sections: readonly FormSectionSpec[]): number {
  let sum = 0
  for (const s of sections) sum += s.bars
  return sum
}

/** Extend a section list in 8-bar increments until it reaches `target`. */
function padSectionsToTarget(
  sections: FormSectionSpec[],
  target: number,
  step: number
): FormSectionSpec[] {
  const result = sections.map((s) => ({ ...s }))
  let total = totalBarsOf(result)
  const prefer = ['solo', 'peak', 'vamp', 'verse', 'reprise'] as const
  let guard = 0
  while (total + step <= target && guard < 16) {
    guard++
    let bumped = false
    for (const role of prefer) {
      const idx = result.findIndex((s) => s.role === role)
      const sec = idx >= 0 ? result[idx] : undefined
      if (sec) {
        result[idx] = { ...sec, bars: sec.bars + step }
        total += step
        bumped = true
        break
      }
    }
    if (!bumped) break
  }
  return result
}

function buildGenreNativeSections(
  formName: FormName,
  target: number
): FormSectionSpec[] | undefined {
  switch (formName) {
    case 'disco-groove': {
      const base =
        target <= 32
          ? [
              makeDiscoSection('vamp', 8),
              makeDiscoSection('breakdown', 8),
              makeDiscoSection('peak', 8, 'peak', true),
              makeDiscoSection('outro', 8),
            ]
          : target <= 40
            ? [
                makeDiscoSection('intro', 4),
                makeDiscoSection('vamp', 8),
                makeDiscoSection('breakdown', 4),
                makeDiscoSection('build', 8),
                makeDiscoSection('peak', 8, 'peak', true),
                makeDiscoSection('outro', 8),
              ]
            : target <= 48
              ? [
                  makeDiscoSection('intro', 8),
                  makeDiscoSection('vamp', 8),
                  makeDiscoSection('breakdown', 8),
                  makeDiscoSection('build', 8),
                  makeDiscoSection('peak', 8, 'peak', true),
                  makeDiscoSection('outro', 8),
                ]
              : target <= 56
                ? [
                    makeDiscoSection('intro', 8),
                    makeDiscoSection('vamp', 8, 'vamp-a'),
                    makeDiscoSection('vamp', 8, 'vamp-b'),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('build', 8),
                    makeDiscoSection('peak', 8, 'peak', true),
                    makeDiscoSection('outro', 8),
                  ]
                : [
                    makeDiscoSection('intro', 8),
                    makeDiscoSection('vamp', 8, 'vamp-a'),
                    makeDiscoSection('vamp', 8, 'vamp-b'),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('build', 8),
                    makeDiscoSection('peak', 8, 'peak', true),
                    makeDiscoSection('solo', 8),
                    makeDiscoSection('outro', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    case 'french-filter': {
      const base =
        target <= 32
          ? [
              makeDiscoSection('intro', 4),
              makeDiscoSection('vamp', 8),
              makeDiscoSection('build', 4),
              makeDiscoSection('peak', 8, 'peak', true),
              makeDiscoSection('outro', 8),
            ]
          : target <= 40
            ? [
                makeDiscoSection('intro', 8),
                makeDiscoSection('vamp', 8),
                makeDiscoSection('build', 8),
                makeDiscoSection('peak', 8, 'peak', true),
                makeDiscoSection('outro', 8),
              ]
            : target <= 48
              ? [
                  makeDiscoSection('intro', 8),
                  makeDiscoSection('vamp', 8, 'vamp-a'),
                  makeDiscoSection('vamp', 8, 'vamp-b'),
                  makeDiscoSection('build', 8),
                  makeDiscoSection('peak', 8, 'peak', true),
                  makeDiscoSection('outro', 8),
                ]
              : target <= 56
                ? [
                    makeDiscoSection('intro', 8),
                    makeDiscoSection('vamp', 8, 'vamp-a'),
                    makeDiscoSection('vamp', 8, 'vamp-b'),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('build', 8),
                    makeDiscoSection('peak', 8, 'peak', true),
                    makeDiscoSection('outro', 8),
                  ]
                : [
                    makeDiscoSection('intro', 8),
                    makeDiscoSection('vamp', 8, 'vamp-a'),
                    makeDiscoSection('vamp', 8, 'vamp-b'),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('build', 8),
                    makeDiscoSection('peak', 8, 'peak-a', false),
                    makeDiscoSection('peak', 8, 'peak-b', true),
                    makeDiscoSection('outro', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    case 'disco-anthem': {
      const base =
        target <= 32
          ? [
              makeDiscoSection('verse', 8),
              makeDiscoSection('pre-chorus', 4),
              makeDiscoSection('peak', 8, 'peak-a', false),
              makeDiscoSection('peak', 8, 'peak-b', true),
              makeDiscoSection('outro', 4),
            ]
          : target <= 40
            ? [
                makeDiscoSection('intro', 4),
                makeDiscoSection('verse', 8),
                makeDiscoSection('pre-chorus', 4),
                makeDiscoSection('peak', 8, 'peak', true),
                makeDiscoSection('breakdown', 8),
                makeDiscoSection('outro', 8),
              ]
            : target <= 48
              ? [
                  makeDiscoSection('intro', 4),
                  makeDiscoSection('verse', 8),
                  makeDiscoSection('pre-chorus', 4),
                  makeDiscoSection('peak', 8, 'peak-a', false),
                  makeDiscoSection('breakdown', 8),
                  makeDiscoSection('peak', 8, 'peak-b', true),
                  makeDiscoSection('outro', 8),
                ]
              : target <= 56
                ? [
                    makeDiscoSection('intro', 4),
                    makeDiscoSection('verse', 8),
                    makeDiscoSection('pre-chorus', 4),
                    makeDiscoSection('peak', 8, 'peak-a', false),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('bridge', 8),
                    makeDiscoSection('peak', 8, 'peak-b', true),
                    makeDiscoSection('outro', 8),
                  ]
                : [
                    makeDiscoSection('intro', 4),
                    makeDiscoSection('verse', 8),
                    makeDiscoSection('pre-chorus', 4),
                    makeDiscoSection('peak', 8, 'peak-a', false),
                    makeDiscoSection('solo', 8),
                    makeDiscoSection('breakdown', 8),
                    makeDiscoSection('bridge', 8),
                    makeDiscoSection('peak', 8, 'peak-b', true),
                    makeDiscoSection('outro', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    case 'prog-suite': {
      const base =
        target <= 32
          ? [
              makeProgSection('overture', 8),
              makeProgSection('verse', 8),
              makeProgSection('solo', 8),
              makeProgSection('coda', 8),
            ]
          : target <= 40
            ? [
                makeProgSection('overture', 8),
                makeProgSection('verse', 8),
                makeProgSection('solo', 8),
                makeProgSection('reprise', 8),
                makeProgSection('coda', 8),
              ]
            : target <= 48
              ? [
                  makeProgSection('overture', 8),
                  makeProgSection('verse', 8),
                  makeProgSection('bridge-dorian', 8),
                  makeProgSection('solo', 8),
                  makeProgSection('reprise', 8),
                  makeProgSection('coda', 8),
                ]
              : target <= 56
                ? [
                    makeProgSection('overture', 8),
                    makeProgSection('verse', 8),
                    makeProgSection('bridge-dorian', 8),
                    makeProgSection('solo', 16),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
                : [
                    makeProgSection('overture', 8),
                    makeProgSection('verse', 8),
                    makeProgSection('breakdown', 8),
                    makeProgSection('bridge-dorian', 8),
                    makeProgSection('solo', 16),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    case 'floyd-ballad': {
      const base =
        target <= 32
          ? [
              makeProgSection('intro', 4),
              makeProgSection('verse', 8),
              makeProgSection('solo', 8),
              makeProgSection('reprise', 8),
              makeProgSection('coda', 4),
            ]
          : target <= 40
            ? [
                makeProgSection('intro', 8),
                makeProgSection('verse', 8),
                makeProgSection('solo', 8),
                makeProgSection('reprise', 8),
                makeProgSection('coda', 8),
              ]
            : target <= 48
              ? [
                  makeProgSection('intro', 8),
                  makeProgSection('verse', 8),
                  makeProgSection('peak', 8),
                  makeProgSection('solo', 8),
                  makeProgSection('reprise', 8),
                  makeProgSection('coda', 8),
                ]
              : target <= 56
                ? [
                    makeProgSection('intro', 8),
                    makeProgSection('verse', 8),
                    makeProgSection('peak', 8),
                    makeProgSection('bridge-rel', 8),
                    makeProgSection('solo', 8),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
                : [
                    makeProgSection('intro', 8),
                    makeProgSection('verse', 8),
                    makeProgSection('peak', 8),
                    makeProgSection('bridge-rel', 8),
                    makeProgSection('solo', 16),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    case 'space-odyssey': {
      const base =
        target <= 32
          ? [
              makeProgSection('overture', 8),
              makeProgSection('vamp', 8),
              makeProgSection('solo', 8),
              makeProgSection('reprise', 8),
            ]
          : target <= 40
            ? [
                makeProgSection('overture', 8),
                makeProgSection('vamp', 8),
                makeProgSection('build', 8),
                makeProgSection('solo', 8),
                makeProgSection('reprise', 8),
              ]
            : target <= 48
              ? [
                  makeProgSection('overture', 8),
                  makeProgSection('vamp', 8),
                  makeProgSection('breakdown', 8),
                  makeProgSection('build', 8),
                  makeProgSection('solo', 8),
                  makeProgSection('reprise', 8),
                ]
              : target <= 56
                ? [
                    makeProgSection('overture', 8),
                    makeProgSection('vamp', 8),
                    makeProgSection('breakdown', 8),
                    makeProgSection('build', 8),
                    makeProgSection('solo', 8),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
                : [
                    makeProgSection('overture', 8),
                    makeProgSection('vamp', 8),
                    makeProgSection('breakdown', 8),
                    makeProgSection('build', 8),
                    makeProgSection('bridge-lydian', 8),
                    makeProgSection('solo', 8),
                    makeProgSection('reprise', 8),
                    makeProgSection('coda', 8),
                  ]
      return padSectionsToTarget(base, target, 8)
    }
    default:
      return undefined
  }
}

/**
 * Scale any Synthwave `FormBlueprint` cleanly to `targetBars` while preserving
 * its exact `FormName`, section roles, and phrase-aligned bar multiples.
 */
function scaleFormBlueprint(
  blueprint: FormBlueprint,
  target: number,
  unit: number
): FormSectionSpec[] {
  const sections = blueprint.sections.map((s) => ({ ...s }))
  let total = totalBarsOf(sections)
  // Ensure Synthwave variable-length arrangements always start with a real intro.
  const firstSec = sections[0]
  if (firstSec && sectionRoleCategory(firstSec.role) !== 'opening') {
    const introSpec: FormSectionSpec = {
      name: 'intro',
      role: 'intro',
      bars: unit,
      harmonyRole: 'resolve',
      drums: 'calm',
      fill: 'intro',
      bass: 'intro-late',
      chords: 'intro',
      arp: 'intro',
      lead: 'none',
      moods: {
        energy: [
          Math.max(0.32, firstSec.moods.energy[0] - 0.2),
          Math.max(0.42, firstSec.moods.energy[0] - 0.04),
        ],
        density: [0.46, 0.62],
        brightness: [0.42, 0.56],
        space: [0.8, 0.66],
        tensionDelta: 0,
        variation: 0.2,
      },
    }
    sections.unshift(introSpec)
    total += unit
  }
  // Ensure Synthwave variable-length arrangements always end with a DJ-friendly outro.
  const lastSec = sections.at(-1)
  if (lastSec && sectionRoleCategory(lastSec.role) !== 'closing') {
    const outroBars = unit
    const outroSpec: FormSectionSpec = {
      name: 'outro',
      role: 'outro',
      bars: outroBars,
      harmonyRole: 'slow',
      drums: 'none',
      fill: 'none',
      bass: 'intro',
      chords: 'intro',
      arp: 'intro-outro',
      lead: 'none',
      moods: {
        energy: [
          Math.max(0.45, lastSec.moods.energy[1] - 0.16),
          Math.max(0.28, lastSec.moods.energy[1] - 0.42),
        ],
        density: [0.6, 0.34],
        brightness: [0.56, 0.34],
        space: [0.66, 0.9],
        tensionDelta: 0,
        variation: 0.2,
      },
    }
    sections.push(outroSpec)
    total += outroBars
  }

  if (total === target) return sections

  // Grow: extend peak/verse/solo sections in `unit`-bar increments.
  if (total < target) {
    return padSectionsToTarget(sections, target, unit)
  }

  // Shrink phase 1: trim sections > unit down in `unit`-bar steps (longest first).
  let guard = 0
  while (total > target && guard < 32) {
    guard++
    let bestIdx = -1
    let bestBars = unit
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i]
      if (!s) continue
      if (s.bars - unit >= unit && s.bars > bestBars) {
        bestBars = s.bars
        bestIdx = i
      }
    }
    if (bestIdx === -1) break
    const targetSec = sections[bestIdx]
    if (!targetSec) break
    sections[bestIdx] = { ...targetSec, bars: targetSec.bars - unit }
    total -= unit
  }

  // Shrink phase 2: if still over target, drop optional interior sections while keeping >= 3 sections.
  guard = 0
  while (total > target && guard < 32) {
    guard++
    const diff = total - target
    if (sections.length > 3) {
      const dropIdx = sections.findIndex(
        (s, idx) =>
          idx > 0 &&
          idx < sections.length - 1 &&
          s.bars <= diff &&
          (s.role === 'breakdown' ||
            s.role === 'bridge' ||
            s.role === 'build' ||
            s.role === 'pre-chorus')
      )
      if (dropIdx !== -1) {
        const dropped = sections.splice(dropIdx, 1)[0]
        if (dropped) {
          total -= dropped.bars
          continue
        }
      }
    }
    // Otherwise trim the longest section > unit by unit bars.
    let longestIdx = -1
    let longestBars = unit
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i]
      if (s && s.bars > longestBars && s.bars - unit >= unit) {
        longestBars = s.bars
        longestIdx = i
      }
    }
    if (longestIdx === -1) break
    const sec = sections[longestIdx]
    if (!sec) break
    sections[longestIdx] = { ...sec, bars: sec.bars - unit }
    total -= unit
  }

  return sections
}

/**
 * Build a natural, phrase-aligned variable-length `FormBlueprint` targeting
 * `targetBars` (`32 | 40 | 48 | 56 | 64 | 80 | 96`, or any positive length).
 * Preserves the chosen genre-native `FormName` (for Synthwave, Disco, and Space Prog),
 * real section roles, harmonic modulations, and phrase alignment.
 */
export function buildArrangement(
  style: StyleName,
  targetBars: number,
  rng: Rng,
  options?: BuildArrangementOptions
): FormBlueprint {
  const formName: FormName = options?.form ?? pickFormForStyle(style, rng)
  const blueprint = FORMS[formName]
  const spacious =
    style === 'ambient' ||
    style === 'dreamwave' ||
    style === 'space-prog' ||
    style === 'disco'
  const clamped = Math.max(16, Math.min(128, Math.round(targetBars)))
  const snapped = Math.max(16, Math.round(clamped / 8) * 8)
  const hasFourBarSection = blueprint.sections.some((s) => s.bars % 8 !== 0)
  const phrase: 4 | 8 =
    options?.phrase ??
    (hasFourBarSection || (clamped <= 32 && !spacious) ? 4 : 8)

  const nativeSections = buildGenreNativeSections(formName, snapped)
  const sections =
    nativeSections ?? scaleFormBlueprint(blueprint, snapped, phrase)
  const effectivePhrase: 4 | 8 =
    options?.phrase ?? (sections.some((s) => s.bars % 8 !== 0) ? 4 : phrase)

  const hasOriginalLoop = sections.some((s) => s.name === blueprint.loop)
  const loopTarget = hasOriginalLoop
    ? blueprint.loop
    : (sections.find((s) => sectionRoleCategory(s.role) === 'groove')?.name ??
      sections.find((s) => sectionRoleCategory(s.role) === 'peak')?.name ??
      sections[0]?.name ??
      'intro')

  const actualBars = totalBarsOf(sections)
  return {
    name: formName,
    description: `Variable-length ${actualBars}-bar ${formName} (${style}, ${effectivePhrase}-bar phrase)`,
    phrase: effectivePhrase,
    loop: loopTarget,
    sections,
  }
}
