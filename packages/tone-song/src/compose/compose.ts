import {
  type Clip,
  type ClipNote,
  type Part,
  PARTS,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { type Key, readKey } from '../harmony/key.js'
import { type ChordSpan, layChords } from '../harmony/layChords.js'
import { findPattern } from '../makeLibrary.js'
import type {
  BarRange,
  Library,
  Pattern,
  PatternPart,
  Section,
  Seed,
  SongSheet,
} from '../types.js'
import { composeChords } from './composeChords.js'
import { addFill, composeDrums, land } from './composeDrums.js'
import { composeTune } from './composeTune.js'
import { findBar, type Spot } from './findBar.js'
import { findPass, findPhrase } from './phrases.js'
import { type Dice, makeDice } from './random.js'

function usePattern(
  { name, patterns }: Section,
  part: PatternPart,
  library: Library
): Pattern | undefined {
  const wanted = patterns[part]
  if (wanted === undefined) return
  const pattern = findPattern(library, wanted)
  if (pattern?.part === part) return pattern
  throw new Error(
    `Section "${name}": there is no pattern "${wanted}" for ${part} in the library`
  )
}

/** Everything that the bars of one section have in common. */
interface Stage {
  section: Section
  key: Key
  phrase: number
  library: Library
  spans: ChordSpan[]
  dice: Dice
}

/** The notes of a part that belong to a bar, in steps of the section. */
function composePart(part: Part, bar: number, stage: Stage): ClipNote[] {
  const { section, key, library, spans, dice } = stage
  const phrase = findPhrase(section, stage.phrase, bar)

  if (part === 'drums') {
    const groove = usePattern(section, 'drums', library)
    const notes = groove
      ? composeDrums(groove, findPass(phrase, groove, bar), section.moods, dice)
      : []
    const fill = usePattern(section, 'fill', library)
    return fill && bar >= phrase.to - fill.bars.length
      ? addFill(notes, fill, phrase, section.moods)
      : notes
  }
  if (part === 'effects') return []

  const pattern = usePattern(section, part, library)
  if (!pattern) return []
  const pass = findPass(phrase, pattern, bar)
  return part === 'chords'
    ? composeChords(pattern, pass, section.moods, spans, dice)
    : composeTune(part, pattern, pass, section, spans, key, dice)
}

/** The hit that a fill in the bar before leads to. */
function findLanding(
  sheet: SongSheet,
  library: Library,
  bar: number,
  spot: Spot
): ClipNote | undefined {
  const before = findBar(sheet, bar - 1)
  if (!before) return
  const { to } = findPhrase(before.section, sheet.phrase, before.bar)
  if (before.bar !== to - 1) return
  const lands = usePattern(before.section, 'fill', library)?.lands
  return lands && land(lands, 0, spot.section.moods.energy)
}

/**
 * Write the notes for some bars of a song.
 *
 * The same sheet, library, seed and bars always give the same notes, whatever was
 * asked for before. There is one clip for each part that plays in these bars. A
 * note is in the clip in which it starts, and may ring on past its end.
 *
 * Of the six moods, it uses density, variation, tension and energy. Brightness and
 * space are not in the notes, but in the sound. `docs/composer.md` says what each
 * one does.
 *
 * @param sheet - The song
 * @param library - The patterns and progressions that the sheet names
 * @param seed - Another seed gives another take. `sheet.seed` is the one it was
 * written with
 * @param bars - Which bars, counted from 0, without the last one: from 0 to 4 are
 * the first four
 */
export function compose(
  sheet: SongSheet,
  library: Library,
  seed: Seed,
  { from, to }: BarRange
): Clip[] {
  const key = readKey(sheet.key)
  if (!key) throw new Error(`"${sheet.key}" is not a key such as "A minor"`)

  const stages = new Map<string, Stage>()
  const stageOf = ({ section, round }: Spot): Stage => {
    const id = `${section.name}/${round}`
    const known = stages.get(id)
    if (known) return known
    const stage: Stage = {
      section,
      key,
      phrase: sheet.phrase,
      library,
      spans: layChords(section, key, library),
      dice: makeDice(seed, section.name, round),
    }
    stages.set(id, stage)
    return stage
  }

  const notes = new Map<Part, ClipNote[]>()
  for (let bar = from; bar < to; bar++) {
    const spot = findBar(sheet, bar)
    if (!spot) continue
    const stage = stageOf(spot)
    const barStart = spot.bar * STEPS_PER_BAR
    const landing = findLanding(sheet, library, bar, spot)

    for (const part of PARTS) {
      const inBar = composePart(part, spot.bar, stage)
        .filter(
          ({ step }) => step >= barStart && step < barStart + STEPS_PER_BAR
        )
        .map((note) => ({ ...note, step: note.step - barStart }))
      if (part === 'drums' && landing) {
        const same = inBar.findIndex(
          (note) => note.step === 0 && note.note === landing.note
        )
        inBar.splice(same === -1 ? 0 : same, same === -1 ? 0 : 1, landing)
      }
      inBar.sort((a, b) => a.step - b.step || a.note - b.note)

      const all = notes.get(part) ?? []
      for (const note of inBar) {
        all.push({ ...note, step: note.step + (bar - from) * STEPS_PER_BAR })
      }
      notes.set(part, all)
    }
  }

  return PARTS.flatMap((part) => {
    const played = notes.get(part) ?? []
    return played.length > 0 ? [{ part, bars: to - from, notes: played }] : []
  })
}
