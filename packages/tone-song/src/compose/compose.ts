import {
  type Clip,
  type ClipNote,
  type Part,
  PARTS,
  STEPS_PER_BAR,
} from '@heygrady/tone-midi'
import { type Key, readKey } from '../harmony/key.js'
import { findPattern } from '../makeLibrary.js'
import type {
  BarRange,
  Library,
  Pattern,
  PatternPart,
  Seed,
  SongSheet,
} from '../types.js'
import { composeChords } from './composeChords.js'
import { addFill, composeDrums, land } from './composeDrums.js'
import { composeTune } from './composeTune.js'
import { findBar, type Spot } from './findBar.js'
import { barsOf, findPass, findPhrase } from './phrases.js'
import { type FindPick, pickPatterns } from './pickPatterns.js'
import { type Dice, makeDice } from './random.js'
import { findChange } from './varies.js'
import { type VoicedSpan, voiceSection } from './voiceSection.js'

/** Everything that the bars of one section have in common. */
interface Stage {
  sheet: SongSheet
  library: Library
  key: Key
  spans: VoicedSpan[]
  dice: Dice
  findPick: FindPick
  /** Whether repeats may change */
  varies: boolean
}

/** The pattern that a part plays in the phrase of a bar. */
function usePattern(
  part: PatternPart,
  spot: Spot,
  sheet: SongSheet,
  library: Library,
  findPick: FindPick
): { pattern: Pattern; phrase: BarRange; wasPlayed: boolean } | undefined {
  const phrase = findPhrase(spot.section, sheet.phrase, spot.bar)
  const pick = findPick(part, spot, phrase)
  if (!pick) return
  const { name, wasPlayed } = pick
  const pattern = findPattern(library, name)
  if (pattern?.part === part) return { pattern, phrase, wasPlayed }
  throw new Error(
    `Section "${spot.section.name}": there is no pattern "${name}" for ${part} in the library`
  )
}

/** The notes of a part that belong to a bar, in steps of the section. */
function composePart(part: Part, spot: Spot, stage: Stage): ClipNote[] {
  if (part === 'effects') return []
  const { section, bar } = spot
  const { sheet, library, findPick, spans, key, dice } = stage

  const playLayer = (): ClipNote[] => {
    const layer = section.layers[part]
    const used = layer && usePattern(part, spot, sheet, library, findPick)
    if (!used) return []
    const heard = barsOf(section, layer)
    if (bar < heard.from || bar >= heard.to) return []
    const { pattern, phrase, wasPlayed } = used
    const bars = pattern.bars.length
    const pass = findPass(phrase, bars, heard, wasPlayed, bar)
    const change = stage.varies
      ? findChange(part, pass, section, dice)
      : undefined
    if (part === 'drums') return composeDrums(pattern, pass, section, change)
    return part === 'chords'
      ? composeChords(pattern, pass, section, heard, spans, change)
      : composeTune(part, pattern, pass, section, heard, spans, key, change)
  }

  const notes = playLayer()
  if (part !== 'drums') return notes
  const fill = usePattern('fill', spot, sheet, library, findPick)
  return fill && bar >= fill.phrase.to - fill.pattern.bars.length
    ? addFill(notes, fill.pattern, fill.phrase, section)
    : notes
}

/** The hit that a fill in the bar before leads to, in steps of the section. */
function findLanding(
  sheet: SongSheet,
  library: Library,
  findPick: FindPick,
  bar: number,
  { section, bar: at }: Spot
): ClipNote | undefined {
  const before = findBar(sheet, bar - 1)
  const fill = before && usePattern('fill', before, sheet, library, findPick)
  if (!fill || before.bar !== fill.phrase.to - 1) return
  const { lands } = fill.pattern
  return lands && land(lands, section, at)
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
  bars: BarRange
): Clip[] {
  return composeTake(sheet, library, seed, bars, true)
}

/**
 * The same as `compose`, and it can leave out what the seed does to repeats. The seed
 * still picks the patterns.
 */
export function composeTake(
  sheet: SongSheet,
  library: Library,
  seed: Seed,
  { from, to }: BarRange,
  varies: boolean
): Clip[] {
  const key = readKey(sheet.key)
  if (!key) throw new Error(`"${sheet.key}" is not a key such as "A minor"`)

  const findPick = pickPatterns(sheet, seed, to - 1)
  const stages = new Map<string, Stage>()
  const stageOf = (spot: Spot): Stage => {
    const { section, round } = spot
    const id = `${section.name}/${round}`
    const known = stages.get(id)
    if (known) return known
    const stage: Stage = {
      sheet,
      library,
      key,
      spans: voiceSection(sheet, spot, key, library, seed),
      dice: makeDice(seed, section.name, round),
      findPick,
      varies,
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
    const landing = findLanding(sheet, library, findPick, bar, spot)

    for (const part of PARTS) {
      const inBar = composePart(part, spot, stage).filter(
        ({ step }) => step >= barStart && step < barStart + STEPS_PER_BAR
      )
      if (part === 'drums' && landing) {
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
